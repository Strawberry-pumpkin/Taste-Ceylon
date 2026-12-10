import type { Caption } from "@/lib/services/live-translation";

/** LiveKit data-channel topic used by the caption worker to broadcast live captions. */
export const CAPTION_TOPIC = "rasa.captions";
/** LiveKit data-channel topic used by the caption worker to announce active target languages. */
export const CAPTION_STATUS_TOPIC = "rasa.captions.status";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function encodeCaption(caption: Caption): Uint8Array {
  return encoder.encode(JSON.stringify(caption));
}

export function encodeCaptionStatus(languages: readonly string[]): Uint8Array {
  return encoder.encode(JSON.stringify({ languages }));
}

export function decodeCaptionStatus(payload: Uint8Array): string[] | null {
  try {
    const parsed = JSON.parse(decoder.decode(payload)) as { languages?: unknown };
    if (!Array.isArray(parsed.languages)) return null;
    return parsed.languages.filter((v): v is string => typeof v === "string");
  } catch {
    return null;
  }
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
