import type { DishRecognition } from "../dish-recognizer";
import { SCAN_RETENTION_DAYS, type ScanHistory, type ScanRecord } from "../scan-history";

// In-browser stand-in until scans are stored in Supabase. Starts empty: only real scans
// made on this device appear. Photos are kept as small JPEG thumbnails (about 15-30 KB).

const KEY = "rasa:scan-history";
const MAX_ENTRIES = 60; // keeps localStorage well under its ~5 MB quota
const THUMB_SIDE = 360;
const THUMB_QUALITY = 0.72;
const RETENTION_MS = SCAN_RETENTION_DAYS * 24 * 60 * 60 * 1000;

const listeners = new Set<() => void>();

function isRecord(value: unknown): value is ScanRecord {
  if (!value || typeof value !== "object") return false;
  const r = value as Partial<ScanRecord>;
  return (
    typeof r.id === "string" &&
    typeof r.scannedAt === "string" &&
    typeof r.photoUrl === "string" &&
    !!r.result &&
    typeof r.result.name === "string" &&
    typeof r.result.dishId === "string"
  );
}

function readAll(): ScanRecord[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    const cutoff = Date.now() - RETENTION_MS;
    return parsed
      .filter(isRecord)
      .filter((r) => Date.parse(r.scannedAt) >= cutoff)
      .sort((a, b) => Date.parse(b.scannedAt) - Date.parse(a.scannedAt));
  } catch {
    return [];
  }
}

function writeAll(records: ScanRecord[]) {
  let list = records.slice(0, MAX_ENTRIES);
  // If storage is full, drop the oldest scans until it fits.
  while (list.length > 0) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(list));
      break;
    } catch {
      list = list.slice(0, -1);
    }
  }
  listeners.forEach((l) => l());
}

/** Downscale to a square-ish thumbnail and encode as a JPEG data URL. */
async function toThumbnail(photo: Blob): Promise<string> {
  const bitmap = await createImageBitmap(photo, { imageOrientation: "from-image" });
  const scale = Math.min(1, THUMB_SIDE / Math.min(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", THUMB_QUALITY);
}

export const mockScanHistory: ScanHistory = {
  async list() {
    return readAll();
  },

  async add({ photo, result }: { photo: Blob; result: DishRecognition }) {
    const record: ScanRecord = {
      id: crypto.randomUUID(),
      scannedAt: new Date().toISOString(),
      photoUrl: await toThumbnail(photo),
      result,
    };
    writeAll([record, ...readAll()]);
    return record;
  },

  async remove(id: string) {
    writeAll(readAll().filter((r) => r.id !== id));
  },

  subscribe(onChange: () => void) {
    listeners.add(onChange);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) onChange(); // changed in another tab
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(onChange);
      window.removeEventListener("storage", onStorage);
    };
  },
};
