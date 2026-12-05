import type { Caption } from "@/lib/services/live-translation";

/** LiveKit data-channel topic used by the caption worker to broadcast live captions. */
export const CAPTION_TOPIC = "rasa.captions";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function encodeCaption(caption: Caption): Uint8Array {
  return encoder.encode(JSON.stringify(caption));
}

export function decodeCaption(payload: Uint8Array): Caption | null {
  try {
    const parsed = JSON.parse(decoder.decode(payload)) as Partial<Caption>;
    if (
      typeof parsed.id !== "string" ||
      (parsed.track !== "original" && parsed.track !== "translation") ||
      typeof parsed.lang !== "string" ||
      typeof parsed.text !== "string" ||
      typeof parsed.final !== "boolean" ||
      typeof parsed.tMs !== "number"
    ) {
      return null;
    }
    return parsed as Caption;
  } catch {
    return null;
  }
}
