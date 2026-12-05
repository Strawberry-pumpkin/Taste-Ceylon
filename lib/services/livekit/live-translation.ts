import type { LiveTranslation } from "../live-translation";
import { subscribeRoomCaptions } from "./caption-bus";

/** LiveKit-backed captions: receives worker broadcasts via the room's data channel. */
export const livekitLiveTranslation: LiveTranslation = {
  subscribe(classId, lang, onCaption) {
    return subscribeRoomCaptions(classId, (caption) => {
      if (
        caption.track === "original" ||
        caption.lang === lang ||
        caption.lang.startsWith(`${lang}-`)
      ) {
        onCaption(caption);
      }
    });
  },
  async translateQuestion(text) {
    // TODO: wire question translation server action
    return text;
  },
};
