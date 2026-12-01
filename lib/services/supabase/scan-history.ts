import type { AuthChangeEvent, RealtimeChannel } from "@supabase/supabase-js";
import type { DishRecognition } from "../dish-recognizer";
import { mockScanHistory } from "../mock/scan-history";
import { SCAN_RETENTION_DAYS, type ScanHistory, type ScanRecord } from "../scan-history";
import { toThumbnail } from "../scan-thumbnail";
import { currentUserId, supabase } from "./session";

// Scan history in Supabase (table public.scans + private bucket scan-photos; see
// supabase/migrations/20261201000006_scans.sql). Browser only.
// Signed in: scans are saved to the person's account and follow them across devices.
// Signed out: scans are kept on this device (the localStorage version), so scanning still works.

const TABLE = "scans";
const BUCKET = "scan-photos";
const COLUMNS = "id, scanned_at, photo_path, result";
const RETENTION_MS = SCAN_RETENTION_DAYS * 24 * 60 * 60 * 1000;
/** Signed photo URLs last an hour and are reused until 5 minutes before they expire. */
const SIGNED_URL_SECONDS = 60 * 60;
const SIGNED_URL_MARGIN_MS = 5 * 60 * 1000;

type ScanRow = {
  id: string;
  scanned_at: string;
  photo_path: string;
  result: DishRecognition;
};

/** Changes made in this tab (the Realtime feed covers other tabs and devices). */
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

/** Reused so photos don't reload every time the list is read. */
const signedUrls = new Map<string, { url: string; expiresAt: number }>();

async function photoUrls(paths: string[]): Promise<Map<string, string>> {
  const now = Date.now();
  const urls = new Map<string, string>();
  const missing: string[] = [];
  for (const path of paths) {
    const cached = signedUrls.get(path);
    if (cached && cached.expiresAt - SIGNED_URL_MARGIN_MS > now) urls.set(path, cached.url);
    else missing.push(path);
  }
  if (missing.length > 0) {
    const { data, error } = await supabase()
      .storage.from(BUCKET)
      .createSignedUrls(missing, SIGNED_URL_SECONDS);
    if (error) throw error;
    const expiresAt = now + SIGNED_URL_SECONDS * 1000;
    for (const item of data) {
      if (item.path && item.signedUrl) {
        urls.set(item.path, item.signedUrl);
        signedUrls.set(item.path, { url: item.signedUrl, expiresAt });
      }
    }
  }
  return urls;
}

/** Deletes this person's scans older than 30 days, photo first then row. Best effort. */
async function purgeExpired(cutoff: string) {
  const db = supabase();
  const { data } = await db.from(TABLE).select("id, photo_path").lt("scanned_at", cutoff);
  const expired = (data ?? []) as Pick<ScanRow, "id" | "photo_path">[];
  if (expired.length === 0) return;
  await db.storage.from(BUCKET).remove(expired.map((s) => s.photo_path));
  await db
    .from(TABLE)
    .delete()
    .in(
      "id",
      expired.map((s) => s.id),
    );
}

function toRecord(row: ScanRow, photoUrl: string): ScanRecord {
  return { id: row.id, scannedAt: row.scanned_at, photoUrl, result: row.result };
}

export const supabaseScanHistory: ScanHistory = {
  async list() {
    const userId = await currentUserId();
    if (!userId) return mockScanHistory.list();

    const cutoff = new Date(Date.now() - RETENTION_MS).toISOString();
    purgeExpired(cutoff).catch((error: unknown) => {
      console.error("[scanHistory] could not delete expired scans", error);
    });

    const { data, error } = await supabase()
      .from(TABLE)
      .select(COLUMNS)
      .gte("scanned_at", cutoff)
      .order("scanned_at", { ascending: false });
    if (error) throw error;

    const rows = (data ?? []) as ScanRow[];
    const urls = await photoUrls(rows.map((r) => r.photo_path));
    // A scan whose photo is missing can't be shown as a card: leave it out.
    return rows.flatMap((row) => {
      const url = urls.get(row.photo_path);
      return url ? [toRecord(row, url)] : [];
    });
  },

  async add({ photo, result }: { photo: Blob; result: DishRecognition }) {
    const userId = await currentUserId();
    if (!userId) return mockScanHistory.add({ photo, result });

    const db = supabase();
    const id = crypto.randomUUID();
    const path = `${userId}/${id}.jpg`;

    const { error: uploadError } = await db.storage
      .from(BUCKET)
      .upload(path, await toThumbnail(photo), { contentType: "image/jpeg" });
    if (uploadError) throw uploadError;

    const { data, error } = await db
      .from(TABLE)
      .insert({ id, user_id: userId, photo_path: path, dish_id: result.dishId, result })
      .select(COLUMNS)
      .single();
    if (error) {
      // Don't leave a photo with no scan behind.
      await db.storage.from(BUCKET).remove([path]);
      throw error;
    }

    const row = data as ScanRow;
    const urls = await photoUrls([row.photo_path]);
    notify();
    return toRecord(row, urls.get(row.photo_path) ?? "");
  },

  async remove(id: string) {
    const userId = await currentUserId();
    if (!userId) return mockScanHistory.remove(id);

    const db = supabase();
    // Row first: if the photo delete then fails, the card is already gone for the person.
    const { data, error } = await db.from(TABLE).delete().eq("id", id).select("photo_path");
    if (error) throw error;
    const paths = ((data ?? []) as Pick<ScanRow, "photo_path">[]).map((r) => r.photo_path);
    if (paths.length > 0) {
      paths.forEach((p) => signedUrls.delete(p));
      const { error: storageError } = await db.storage.from(BUCKET).remove(paths);
      if (storageError) console.error("[scanHistory] could not delete scan photo", storageError);
    }
    notify();
  },

  subscribe(onChange: () => void) {
    const db = supabase();
    listeners.add(onChange);
    // Signed-out scans live on this device; hear those changes too.
    const unsubscribeLocal = mockScanHistory.subscribe(onChange);

    // New scans from the person's other tabs and devices.
    let channel: RealtimeChannel | null = null;
    let generation = 0;
    let stopped = false;
    const watchUser = async () => {
      const mine = ++generation;
      if (channel) {
        void db.removeChannel(channel);
        channel = null;
      }
      const userId = await currentUserId();
      if (stopped || mine !== generation || !userId) return;
      channel = db
        .channel(`scans:${userId}:${crypto.randomUUID()}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: TABLE, filter: `user_id=eq.${userId}` },
          () => onChange(),
        )
        .subscribe();
    };
    void watchUser();

    // Signing in or out switches between account scans and device scans.
    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((event: AuthChangeEvent) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT") return;
      // Supabase asks that other Supabase calls are not awaited inside this callback.
      setTimeout(() => {
        if (stopped) return;
        onChange();
        void watchUser();
      }, 0);
    });

    return () => {
      stopped = true;
      generation++;
      listeners.delete(onChange);
      unsubscribeLocal();
      subscription.unsubscribe();
      if (channel) void db.removeChannel(channel);
    };
  },
};
