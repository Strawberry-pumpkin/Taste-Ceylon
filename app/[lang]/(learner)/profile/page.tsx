import { Suspense } from "react";
import { RequireSession, loginHref } from "@/components/auth/RequireSession";
import { ProfileView } from "@/components/profile/ProfileView";
import { getMessages } from "@/lib/i18n/server";
import { auth } from "@/lib/services";
import type { ScanQuota } from "@/lib/services/dish-recognizer";
import { userScansLeft } from "@/lib/services/scan-quota";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export default function ProfilePage() {
  return (
    <Suspense fallback={null}>
      <RequireSession signInHref={loginHref("/profile")}>
        <ProfileContent />
      </RequireSession>
    </Suspense>
  );
}

async function ProfileContent() {
  const [session, t] = await Promise.all([auth.getSession(), getMessages()]);
  if (!session) return null;

  let bookings: Array<{
    id: string;
    classId: string;
    classTitle: string;
    startsAt: string;
    status: string;
    amountCents: number;
    isLive: boolean;
  }> = [];
  let savedSlugs: string[] = [];
  let warnings: Array<{
    id: string;
    summary: string;
    decidedAt: string | null;
  }> = [];

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const [bookingsRes, savedRes, warningsRes] = await Promise.all([
        supabase
          .from("bookings")
          .select("id, class_id, status, amount_cents, classes(title, starts_at, is_live)")
          .eq("learner_id", session.userId)
          .order("created_at", { ascending: false }),
        supabase
          .from("saved_recipes")
          .select("recipe_slug")
          .eq("user_id", session.userId),
        supabase
          .from("reports")
          .select("id, summary, decided_at")
          .eq("subject_user_id", session.userId)
          .eq("status", "done")
          .eq("decision", "warn")
          .order("decided_at", { ascending: false }),
      ]);

      bookings = (bookingsRes.data ?? []).map((b) => {
        const cls = b.classes as { title?: string; starts_at?: string; is_live?: boolean } | null;
        return {
          id: b.id,
          classId: b.class_id,
          classTitle: cls?.title ?? t.profile.liveClass,
          startsAt: cls?.starts_at ?? new Date().toISOString(),
          status: b.status,
          amountCents: b.amount_cents,
          isLive: Boolean(cls?.is_live),
        };
      });
      savedSlugs = (savedRes.data ?? []).map((s) => s.recipe_slug);
      warnings = (warningsRes.data ?? []).map((w) => ({
        id: w.id,
        summary: w.summary,
        decidedAt: w.decided_at ?? null,
      }));
    }
  } else {
    bookings = [
      {
        id: "sample-booking-1",
        classId: "sour-fish-curry",
        classTitle: "Southern sour fish curry",
        startsAt: "2026-12-01T16:00:00+05:30",
        status: "paid",
        amountCents: 2940,
        isLive: false,
      },
    ];
    savedSlugs = ["kiribath", "ambul-thiyal"];
  }

  let scanQuota: ScanQuota | null = null;
  try {
    scanQuota = await userScansLeft(session);
  } catch (error) {
    // The plan card still shows; only the "scans used" line is missing.
    console.error("[profile] could not read the scan allowance", error);
  }

  return (
    <ProfileView
      session={session}
      scanQuota={scanQuota}
      bookings={bookings}
      savedSlugs={savedSlugs}
      warnings={warnings}
      supabaseReady={isSupabaseConfigured()}
    />
  );
}
