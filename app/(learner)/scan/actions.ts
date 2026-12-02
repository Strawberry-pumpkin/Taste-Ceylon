"use server";

import { SCANS_PER_MONTH } from "@/lib/pricing";
import { auth, dishRecognizer } from "@/lib/services";
import type { ScanQuota, ScanResponse } from "@/lib/services/dish-recognizer";
import {
  claimGuestScan,
  claimUserScan,
  GUEST_SCANS_PER_DAY,
} from "@/lib/services/scan-quota";

// TODO(i18n): error messages go through the i18n layer once it exists.

/** The page shrinks photos to about 200 KB; this is a guard, not the expected size. */
const MAX_BYTES = 1024 * 1024;

/** Image types Gemini accepts. */
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

export async function scanDish(formData: FormData): Promise<ScanResponse> {
  const photo = formData.get("photo");

  if (!(photo instanceof File) || photo.size === 0) {
    return { error: "Please choose a photo." };
  }
  if (!ACCEPTED_TYPES.includes(photo.type)) {
    return { error: "That file type isn't supported. Try a JPEG or PNG." };
  }
  if (photo.size > MAX_BYTES) {
    return { error: "That photo is too large. Try a smaller one." };
  }

  // Scanning calls a paid AI API: guests get a few a day, accounts a monthly allowance by plan.
  const session = await auth.getSession();
  if (session?.status === "suspended") {
    return { error: "Your account is suspended, so scanning is turned off." };
  }

  let quota: ScanQuota | null;
  try {
    quota = session ? await claimUserScan(session) : await claimGuestScan();
  } catch (error) {
    console.error("[scanDish] could not check the scan allowance", error);
    return { error: "Scanning isn't working right now. Please try again in a moment." };
  }

  if (!quota) {
    if (!session) {
      return {
        error: `You've used your ${GUEST_SCANS_PER_DAY} free scans for today. Sign in to keep scanning.`,
        code: "guest-limit",
        quota: { remaining: 0, limit: GUEST_SCANS_PER_DAY, tier: "guest" },
      };
    }
    const plan = session.plan === "plus" ? "plus" : "free";
    return {
      error:
        plan === "plus"
          ? "You've used this month's Plus scans. They come back on the 1st."
          : "You've used this month's free scans. Upgrade to Plus for more.",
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
          error: "We couldn't recognise this dish. Try a closer photo in good light.",
          quota,
        };
  } catch {
    // The recognizer already logged the details on the server.
    return {
      error: "Scanning isn't working right now. Please try again in a moment.",
      quota,
    };
  }
}
