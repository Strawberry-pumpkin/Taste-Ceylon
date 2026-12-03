export type CaptionTrack = "original" | "translation";

export interface Caption {
  /** Line id. The original and its translation share it when the service can pair them. */
  id: string;
  track: CaptionTrack;
  /** Language of `text`. */
  lang: string;
  text: string;
  /** False while the line is still being spoken; a later update replaces it. */
  final: boolean;
  /** Milliseconds since the class started. */
  tMs: number;
}

export interface LiveTranslation {
  /**
   * Streams the cook's words: the original track, plus the translation into `lang` when it
   * differs from the spoken language. Lines already spoken are delivered first.
   */
  subscribe(classId: string, lang: string, onCaption: (caption: Caption) => void): () => void;
  translateQuestion(text: string, to: string): Promise<string>;
}
