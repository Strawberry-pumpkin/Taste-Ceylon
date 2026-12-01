"use server";

import { dishRecognizer } from "@/lib/services";
import type { ScanResponse } from "@/lib/services/dish-recognizer";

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

  try {
    const data = new Uint8Array(await photo.arrayBuffer());
    const result = await dishRecognizer.identify({ data, mimeType: photo.type });
    return result
      ? { result }
      : { error: "We couldn't recognise this dish. Try a closer photo in good light." };
  } catch {
    // The recognizer already logged the details on the server.
    return { error: "Scanning isn't working right now. Please try again in a moment." };
  }
}
