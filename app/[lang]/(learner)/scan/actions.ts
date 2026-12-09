"use server";

import { getActionMessages } from "@/lib/i18n/server";
import { SCANS_PER_MONTH } from "@/lib/pricing";
import { auth, dishRecognizer } from "@/lib/services";
import type { ScanQuota, ScanResponse } from "@/lib/services/dish-recognizer";
import { claimUserScan } from "@/lib/services/scan-quota";

/** The page shrinks photos to about 200 KB; this is a guard, not the expected size. */
const MAX_BYTES = 1024 * 1024;

/** Image types Gemini accepts. */
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

export async function scanDish(formData: FormData): Promise<ScanResponse> {
  const photo = formData.get("photo");
  const t = (await getActionMessages()).scan.errors;

  if (!(photo instanceof File) || photo.size === 0) {
    return { error: t.choosePhoto };
  }
  if (!ACCEPTED_TYPES.includes(photo.type)) {
    return { error: t.fileType };
  }
  if (photo.size > MAX_BYTES) {
    return { error: t.tooLarge };
  }

  // Scanning calls a paid AI API: it needs an account, with a monthly allowance by plan.
  const session = await auth.getSession();
  if (!session) {
    return { error: t.signIn };
  }
  if (session.status === "suspended") {
    return { error: t.suspended };
  }

  let quota: ScanQuota | null;
  try {
    quota = await claimUserScan(session);
  } catch (error) {
    console.error("[scanDish] could not check the scan allowance", error);
    return { error: t.unavailable };
  }

  if (!quota) {
    const plan = session.plan === "plus" ? "plus" : "free";
    return {
      error: plan === "plus" ? t.plusUsed : t.freeUsed,
      code: "plan-limit",
      quota: { remaining: 0, limit: SCANS_PER_MONTH[plan], tier: plan },
    };
  }

  try {
    const data = new Uint8Array(await photo.arrayBuffer());
    const result = await dishRecognizer.identify({ data, mimeType: photo.type });
    return result
      ? { result, quota }
      : {
          // Also shown when the photo isn't food at all (the model answers isFood: false).
          error: t.notRecognised,
          quota,
        };
  } catch {
    // The recognizer already logged the details on the server.
    return {
      error: t.unavailable,
      quota,
    };
  }
}
