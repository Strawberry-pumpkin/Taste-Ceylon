import { setTimeout as sleep } from "node:timers/promises";
import {
  GoogleGenAI,
  Modality,
  type LiveConnectConfig,
  type LiveServerMessage,
  type Session,
} from "@google/genai";

export const GEMINI_INPUT_RATE = 16_000;
export const GEMINI_CHUNK_MS = 100;
export const GEMINI_CHUNK_SAMPLES = (GEMINI_INPUT_RATE * GEMINI_CHUNK_MS) / 1000;

const DEFAULT_MODEL = process.env.GEMINI_LIVE_MODEL ?? "gemini-3.5-live-translate-preview";
const SETUP_TIMEOUT_MS = 15_000;
const MAX_QUEUED_CHUNKS = 30_000 / GEMINI_CHUNK_MS; // 30 s of audio held while reconnecting
const SOFT_SEGMENT_CHARS = 90;
const HARD_SEGMENT_CHARS = 130;

export interface GeminiCaptionEvent {
  id: string;
  track: "original" | "translation";
  lang: string;
  text: string;
  final: boolean;
}

export interface GeminiSessionOptions {
  apiKey: string;
  targetLang: string;
  /** Optional BCP-47 hints for the cook's spoken language (e.g. ["si-LK", "en-US"]). */
  hints?: string[];
  /** Optional custom vocabulary (dish names, ingredients, allergens). */
  vocabulary?: string[];
  /** Fallback language code when inputTranscription omits languageCode. */
  sourceLangFallback?: string;
  /** Set false on secondary target-language sessions so original captions aren't duplicated. */
  emitOriginal?: boolean;
  model?: string;
  onCaption: (event: GeminiCaptionEvent) => void;
  onLog?: (message: string) => void;
}

/**
 * Manages a single Gemini Live Translate WebSocket session for one target language,
 * handling 16 kHz PCM streaming, session resumption, and reconnect queueing.
 */
export class GeminiCaptionSession {
  private readonly options: GeminiSessionOptions;
  private readonly ai: GoogleGenAI;
  private readonly model: string;
  private readonly emitOriginal: boolean;
  private readonly queue: string[] = [];

  private current: Session | undefined;
  private generation = 0;
  private handle: string | undefined;
  private renewing: Promise<void> | undefined;
  private closed = false;

  private origSeq = 0;
  private origBuffer = "";
  private origLang: string;

  private trSeq = 0;
  private trBuffer = "";
  private driftCount = 0;

  constructor(options: GeminiSessionOptions) {
    this.options = options;
    // v1beta is required: this SDK version otherwise opens Live sessions on "v1" (404).
    this.ai = new GoogleGenAI({ apiKey: options.apiKey, httpOptions: { apiVersion: "v1beta" } });
    this.model = options.model ?? DEFAULT_MODEL;
    this.emitOriginal = options.emitOriginal ?? true;
    this.origLang = options.sourceLangFallback ?? "si";
  }

  private log(message: string) {
    this.options.onLog?.(`[gemini:${this.options.targetLang}] ${message}`);
  }

  async start(): Promise<void> {
    await this.open();
  }

  /** Sends one 16 kHz mono 16-bit PCM chunk, queueing briefly if reconnecting. */
  sendPcm(samples: Int16Array) {
    if (this.closed) return;
    const base64 = Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength).toString(
      "base64",
    );
    this.queue.push(base64);
    if (this.queue.length > MAX_QUEUED_CHUNKS) {
      this.queue.shift();
    }
    this.flush();
  }

  close() {
    this.closed = true;
    this.flushTurn("original", true);
    this.flushTurn("translation", true);
    this.current?.close();
    this.current = undefined;
    this.queue.length = 0;
  }

  private flush() {
    while (this.current && this.queue.length > 0) {
      try {
        this.current.sendRealtimeInput({
          audio: { data: this.queue[0], mimeType: `audio/pcm;rate=${GEMINI_INPUT_RATE}` },
        });
      } catch (error) {
        this.log(`send failed: ${(error as Error).message}`);
        void this.renew();
        return;
      }
      this.queue.shift();
    }
  }

  private buildSystemInstruction(): string {
    const hints = this.options.hints?.length ? this.options.hints : ["si-LK", "en-US"];
    return (
      `You are a live translator for a Sri Lankan cooking class. ` +
      `The speaker only speaks ${hints.join(" or ")}. ` +
      `Transcribe and translate only those languages into ${this.options.targetLang}. ` +
      `Never switch to or transcribe any other language, and ignore background kitchen noise or silence.`
    );
  }

  private isAllowedSourceLang(code: string | undefined): boolean {
    if (!code || !this.options.hints?.length) return true;
    const base = code.split("-")[0].toLowerCase();
    // Allow configured hints plus occasional English cooking terms.
    const allowed = new Set([
      ...this.options.hints.map((h) => h.split("-")[0].toLowerCase()),
      "en",
    ]);
    return allowed.has(base);
  }

  private async open(): Promise<void> {
    const mine = ++this.generation;
    const config: LiveConnectConfig = {
      responseModalities: [Modality.AUDIO],
      systemInstruction: this.buildSystemInstruction(),
      translationConfig: {
        targetLanguageCode: this.options.targetLang,
        echoTargetLanguage: true,
      },
      inputAudioTranscription: {
        languageCodes: this.options.hints,
        customVocabulary: this.options.vocabulary,
      },
      outputAudioTranscription: {},
      sessionResumption: this.handle ? { handle: this.handle } : {},
    };

    const ready = Promise.withResolvers<void>();
    let accepted = false;
    const timer = setTimeout(
      () => ready.reject(new Error("no answer from Gemini Live in time")),
      SETUP_TIMEOUT_MS,
    );

    const connecting = this.ai.live.connect({
      model: this.model,
      config,
      callbacks: {
        onmessage: (message) => {
          if (message.setupComplete) {
            accepted = true;
            ready.resolve();
          }
          this.onMessage(message);
        },
        onerror: (event) => this.log(`socket error: ${event.message || "unknown"}`),
        onclose: (event) => {
          const reason = `${event.code} ${event.reason}`.trim();
          if (!accepted) {
            ready.reject(new Error(`closed during setup: ${reason}`));
          } else if (mine === this.generation && !this.closed) {
            this.log(`connection closed: ${reason}`);
            this.current = undefined;
            void this.renew();
          }
        },
      },
    });
    connecting.catch((error: unknown) => ready.reject(error));

    try {
      await ready.promise;
      this.current = await connecting;
      this.log("connected");
      this.flush();
    } catch (error) {
      void connecting.then((session) => session.close()).catch(() => {});
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  private renew(): Promise<void> {
    if (this.closed) return Promise.resolve();
    this.renewing ??= (async () => {
      const old = this.current;
      this.current = undefined;
      this.generation++;
      old?.close();

      for (let attempt = 1; !this.closed; attempt++) {
        try {
          await this.open();
          this.log("reconnected");
          return;
        } catch (error) {
          this.log(`reconnect ${attempt} failed: ${(error as Error).message}`);
          if (this.handle) this.handle = undefined; // fall back to a fresh session
          await sleep(Math.min(attempt * 1000, 10_000));
        }
      }
    })().finally(() => {
      this.renewing = undefined;
    });
    return this.renewing;
  }

  private onMessage(message: LiveServerMessage) {
    const content = message.serverContent;

    const heard = content?.inputTranscription;
    if (heard?.languageCode && !this.isAllowedSourceLang(heard.languageCode)) {
      this.driftCount++;
      if (this.driftCount >= 2 && !this.renewing) {
        this.log(
          `language drift detected (${heard.languageCode}), resetting session without resumption`,
        );
        this.driftCount = 0;
        this.handle = undefined;
        this.origBuffer = "";
        this.trBuffer = "";
        void this.renew();
      }
      return;
    }
    if (heard?.languageCode) this.driftCount = 0;

    if (this.emitOriginal && heard?.text) {
      if (heard.languageCode) this.origLang = heard.languageCode;
      this.origBuffer += heard.text;
      this.emitOrRoll("original", this.origLang);
    }

    const translated = content?.outputTranscription;
    if (translated?.text) {
      this.trBuffer += translated.text;
      this.emitOrRoll("translation", this.options.targetLang);
    }

    if (content?.turnComplete || content?.generationComplete || content?.interrupted) {
      this.flushTurn("original", false);
      this.flushTurn("translation", false);
    }

    const update = message.sessionResumptionUpdate;
    if (update?.resumable && update.newHandle) {
      this.handle = update.newHandle;
    }

    if (message.goAway) {
      this.log(`GoAway received (timeLeft: ${message.goAway.timeLeft ?? "unknown"}), renewing`);
      void this.renew();
    }
  }

  /**
   * Emits the current in-progress segment and rolls to a new segment ID if it grows past
   * a sentence boundary or character budget, so continuous speech keeps moving on screen.
   */
  private emitOrRoll(track: "original" | "translation", lang: string) {
    const raw = track === "original" ? this.origBuffer.trimStart() : this.trBuffer.trimStart();
    if (!raw) return;

    const id =
      track === "original" ? `orig-${this.origSeq}` : `tr-${this.options.targetLang}-${this.trSeq}`;

    // Check for sentence-ending punctuation once the line has enough content.
    const sentenceEnd =
      raw.length >= SOFT_SEGMENT_CHARS ? raw.search(/[.!?।]\s+/) : -1;

    if (sentenceEnd !== -1) {
      const cut = sentenceEnd + 1;
      const doneText = raw.slice(0, cut).trim();
      const rest = raw.slice(cut).trimStart();
      if (doneText) {
        this.options.onCaption({ id, track, lang, text: doneText, final: true });
      }
      if (track === "original") {
        this.origSeq++;
        this.origBuffer = rest;
      } else {
        this.trSeq++;
        this.trBuffer = rest;
      }
      if (rest) {
        const nextId =
          track === "original"
            ? `orig-${this.origSeq}`
            : `tr-${this.options.targetLang}-${this.trSeq}`;
        this.options.onCaption({ id: nextId, track, lang, text: rest, final: false });
      }
      return;
    }

    // No punctuation yet: roll at the last space if the buffer exceeds HARD_SEGMENT_CHARS.
    if (raw.length >= HARD_SEGMENT_CHARS) {
      const lastSpace = raw.lastIndexOf(" ", HARD_SEGMENT_CHARS);
      if (lastSpace > 20) {
        const doneText = raw.slice(0, lastSpace).trim();
        const rest = raw.slice(lastSpace + 1).trimStart();
        if (doneText) {
          this.options.onCaption({ id, track, lang, text: doneText, final: true });
        }
        if (track === "original") {
          this.origSeq++;
          this.origBuffer = rest;
        } else {
          this.trSeq++;
          this.trBuffer = rest;
        }
        if (rest) {
          const nextId =
            track === "original"
              ? `orig-${this.origSeq}`
              : `tr-${this.options.targetLang}-${this.trSeq}`;
          this.options.onCaption({ id: nextId, track, lang, text: rest, final: false });
        }
        return;
      }
    }

    this.options.onCaption({ id, track, lang, text: raw, final: false });
  }

  private flushTurn(track: "original" | "translation", closing: boolean) {
    if (track === "original") {
      const text = this.origBuffer.trim();
      if (this.emitOriginal && text) {
        this.options.onCaption({
          id: `orig-${this.origSeq}`,
          track: "original",
          lang: this.origLang,
          text,
          final: true,
        });
      }
      this.origBuffer = "";
      if (!closing) this.origSeq++;
      return;
    }

    const text = this.trBuffer.trim();
    if (text) {
      this.options.onCaption({
        id: `tr-${this.options.targetLang}-${this.trSeq}`,
        track: "translation",
        lang: this.options.targetLang,
        text,
        final: true,
      });
    }
    this.trBuffer = "";
    if (!closing) this.trSeq++;
  }
}
