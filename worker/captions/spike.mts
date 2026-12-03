// Step 0 spike: is Gemini Live Translate good enough for Sinhala and Tamil kitchen speech?
// Streams a WAV file at real-time speed and saves the original and translated transcripts.
// Throwaway test tool, not app code. Needs GEMINI_API_KEY in .env.local.
//
//   node --env-file=.env.local worker/captions/spike.mts worker/captions/samples/sinhala.wav --to en
//
// Options
//   --to <code>          caption language, e.g. en, ta, fr, zh-Hans (default en)
//   --minutes <n>        repeat the file until n minutes of audio are sent (test long classes)
//   --resume             ask for session resumption and use the handle when reconnecting
//   --renew-every <sec>  reconnect on a timer, to test renewal without waiting for GoAway
//   --hint <codes>       source language hint(s), e.g. si-LK or si-LK,en-US
//   --vocab-file <path>  UTF-8 file with one dish or ingredient name per line
//   --dry-run            only read and convert the audio; nothing is sent anywhere
//
// Results go to worker/captions/out/<time>-<file>-<code>/ (git-ignored).

import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { parseArgs } from "node:util";
import {
  GoogleGenAI,
  Modality,
  type LiveConnectConfig,
  type LiveServerMessage,
  type Session,
} from "@google/genai";

const MODEL = process.env.GEMINI_LIVE_MODEL ?? "gemini-3.5-live-translate-preview";
const INPUT_RATE = 16_000;
const OUTPUT_BYTES_PER_SECOND = 24_000 * 2; // 24 kHz, 16-bit mono
const CHUNK_MS = 100;
const CHUNK_SAMPLES = (INPUT_RATE * CHUNK_MS) / 1000;
const TAIL_SILENCE_MS = 10_000; // lets the last words arrive
const SETUP_TIMEOUT_MS = 15_000;
const MAX_QUEUED_CHUNKS = 30_000 / CHUNK_MS; // 30 s of audio held while reconnecting
const SPEECH_RMS = 500; // rough "someone is talking" level, only used for delay estimates

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    to: { type: "string", default: "en" },
    minutes: { type: "string" },
    resume: { type: "boolean", default: false },
    "renew-every": { type: "string" },
    hint: { type: "string" },
    "vocab-file": { type: "string" },
    "dry-run": { type: "boolean", default: false },
  },
});

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function positiveNumber(name: string, raw: string | undefined) {
  if (raw === undefined) return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) fail(`--${name} must be a positive number, got "${raw}"`);
  return n;
}

/** Reads a 16-bit PCM WAV of any rate and channel count as 16 kHz mono. */
function readWav(path: string) {
  const file = readFileSync(path);
  if (file.toString("ascii", 0, 4) !== "RIFF" || file.toString("ascii", 8, 12) !== "WAVE") {
    fail(`${path} is not a WAV file. Export it as "WAV, 16-bit PCM".`);
  }

  let format: { tag: number; channels: number; rate: number; bits: number } | undefined;
  let data: Buffer | undefined;
  for (let at = 12; at + 8 <= file.length; ) {
    const id = file.toString("ascii", at, at + 4);
    const size = file.readUInt32LE(at + 4);
    const body = file.subarray(at + 8, at + 8 + size);
    if (id === "fmt ") {
      format = {
        tag: body.readUInt16LE(0),
        channels: body.readUInt16LE(2),
        rate: body.readUInt32LE(4),
        bits: body.readUInt16LE(14),
      };
    }
    if (id === "data") data = body;
    at += 8 + size + (size % 2); // chunks are padded to an even length
  }

  // 1 = PCM, 0xfffe = "extensible" PCM
  if (!format || !data || ![1, 0xfffe].includes(format.tag) || format.bits !== 16) {
    fail(`${path} must be 16-bit PCM. Export it as "WAV, 16-bit PCM".`);
  }

  const { channels, rate } = format;
  const frames = Math.floor(data.length / (2 * channels));
  const mono = new Float64Array(frames);
  for (let i = 0; i < frames; i++) {
    let sum = 0;
    for (let c = 0; c < channels; c++) sum += data.readInt16LE((i * channels + c) * 2);
    mono[i] = sum / channels;
  }

  const ratio = rate / INPUT_RATE;
  const out = new Int16Array(Math.floor(frames / ratio));
  for (let i = 0; i < out.length; i++) {
    const start = i * ratio;
    if (ratio > 1) {
      // Downsampling: average the source samples this output sample covers.
      const from = Math.floor(start);
      const to = Math.min(frames, Math.max(from + 1, Math.floor(start + ratio)));
      let sum = 0;
      for (let j = from; j < to; j++) sum += mono[j];
      out[i] = Math.round(sum / (to - from));
    } else {
      const left = Math.floor(start);
      const right = Math.min(frames - 1, left + 1);
      out[i] = Math.round(mono[left] + (mono[right] - mono[left]) * (start - left));
    }
  }
  return { samples: out, sourceRate: rate, sourceChannels: channels };
}

function isSpeech(chunk: Int16Array) {
  let sum = 0;
  for (const s of chunk) sum += s * s;
  return Math.sqrt(sum / chunk.length) > SPEECH_RMS;
}

/** The file (repeated for --minutes, with a 1 s gap), then trailing silence. */
function* audioChunks(samples: Int16Array, minutes: number | undefined) {
  const silence = new Int16Array(CHUNK_SAMPLES);
  const wanted = minutes ? Math.ceil((minutes * 60_000) / CHUNK_MS) : 0;
  let sent = 0;
  do {
    for (let at = 0; at < samples.length; at += CHUNK_SAMPLES) {
      const chunk = new Int16Array(CHUNK_SAMPLES);
      chunk.set(samples.subarray(at, at + CHUNK_SAMPLES));
      yield chunk;
      sent++;
      if (wanted && sent >= wanted) break;
    }
    if (wanted && sent < wanted) {
      for (let i = 0; i < 1000 / CHUNK_MS; i++, sent++) yield silence;
    }
  } while (sent < wanted);
  for (let i = 0; i < TAIL_SILENCE_MS / CHUNK_MS; i++) yield silence;
}

const input = positionals[0];
if (!input) fail("Usage: node --env-file=.env.local worker/captions/spike.mts <file.wav> --to en");

const minutes = positiveNumber("minutes", values.minutes);
const renewEvery = positiveNumber("renew-every", values["renew-every"]);
const wav = readWav(input);
const fileSeconds = wav.samples.length / INPUT_RATE;
console.log(
  `${basename(input)}: ${fileSeconds.toFixed(1)} s, ${wav.sourceRate} Hz, ${wav.sourceChannels} channel(s)`,
);
if (fileSeconds === 0) fail("The file has no audio.");
if (values["dry-run"]) {
  let chunks = 0;
  let speech = 0;
  for (const chunk of audioChunks(wav.samples, minutes)) {
    chunks++;
    if (isSpeech(chunk)) speech++;
  }
  console.log(
    `Dry run: would send ${((chunks * CHUNK_MS) / 1000).toFixed(1)} s of audio ` +
      `(${((speech * CHUNK_MS) / 1000).toFixed(1)} s above the speech level).`,
  );
  process.exit(0);
}

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) fail("GEMINI_API_KEY is not set. Add it to .env.local and pass --env-file=.env.local.");
// v1beta is required: this SDK version otherwise opens Live sessions on "v1", which answers 404.
const ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: "v1beta" } });

const vocabulary = values["vocab-file"]
  ? readFileSync(values["vocab-file"], "utf8")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
  : undefined;
const hints = values.hint?.split(",").map((code) => code.trim());

const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const outDir = join(
  import.meta.dirname,
  "out",
  `${stamp}-${basename(input, extname(input))}-${values.to}`,
);
mkdirSync(outDir, { recursive: true });

const stats = {
  model: MODEL,
  to: values.to,
  options: {
    resume: values.resume,
    renewEverySeconds: renewEvery,
    hints,
    vocabularyTerms: vocabulary?.length,
  },
  audioSentSeconds: 0,
  /** From the first speech in the file to the first text of each kind. */
  firstOriginalDelaySeconds: undefined as number | undefined,
  firstTranslationDelaySeconds: undefined as number | undefined,
  /** From the last speech sent to the last text received. */
  tailDelaySeconds: undefined as number | undefined,
  detectedLanguages: [] as string[],
  translatedAudioSeconds: 0,
  connections: 0,
  goAways: 0,
  resumptionHandles: 0,
  failedResumes: 0,
  droppedAudioSeconds: 0,
  lastTotalTokens: undefined as number | undefined,
  problems: [] as string[],
};

let startedAt = 0;
let firstSpeechAt: number | undefined;
let lastSpeechAt: number | undefined;
let lastTextAt: number | undefined;
let originalPieces = 0;

let current: Session | undefined;
let generation = 0; // close events from replaced connections are ignored
let openedAt = 0;
let handle: string | undefined;
let renewing: Promise<void> | undefined;
let finished = false;
let stopRequested = false;
const queue: string[] = [];

const elapsed = () => (startedAt ? (Date.now() - startedAt) / 1000 : 0);
const round = (n: number) => Math.round(n * 100) / 100;

function note(problem: string) {
  const line = `[${elapsed().toFixed(1)}s] ${problem}`;
  stats.problems.push(line);
  console.warn(line);
}

function record(kind: "original" | "translation", text: string, language: string | undefined) {
  const now = Date.now();
  lastTextAt = now;
  if (kind === "original") originalPieces++;
  const key =
    kind === "original" ? "firstOriginalDelaySeconds" : "firstTranslationDelaySeconds";
  if (stats[key] === undefined && firstSpeechAt) stats[key] = round((now - firstSpeechAt) / 1000);
  if (language && !stats.detectedLanguages.includes(`${kind}:${language}`)) {
    stats.detectedLanguages.push(`${kind}:${language}`);
  }
  const at = round(elapsed());
  appendFileSync(join(outDir, `${kind}.txt`), text, "utf8");
  appendFileSync(
    join(outDir, "events.jsonl"),
    `${JSON.stringify({ at, kind, language, text })}\n`,
    "utf8",
  );
  console.log(`[${at.toFixed(1)}s] ${kind === "original" ? "heard" : "  -> "} ${text}`);
}

function onMessage(message: LiveServerMessage) {
  const content = message.serverContent;
  const heard = content?.inputTranscription;
  if (heard?.text) record("original", heard.text, heard.languageCode);
  const translated = content?.outputTranscription;
  if (translated?.text) record("translation", translated.text, translated.languageCode);
  for (const part of content?.modelTurn?.parts ?? []) {
    // The translated speech is not used for captions; only its length is counted (it is billed).
    const bytes = Buffer.from(part.inlineData?.data ?? "", "base64").length;
    stats.translatedAudioSeconds += bytes / OUTPUT_BYTES_PER_SECOND;
  }
  const update = message.sessionResumptionUpdate;
  if (update?.resumable && update.newHandle) {
    handle = update.newHandle;
    stats.resumptionHandles++;
  }
  if (message.usageMetadata?.totalTokenCount) {
    stats.lastTotalTokens = message.usageMetadata.totalTokenCount;
  }
  if (message.goAway) {
    stats.goAways++;
    note(`GoAway, time left: ${message.goAway.timeLeft ?? "not given"}`);
    void renew();
  }
}

/** Opens one connection and resolves once the server accepts the setup. */
async function open() {
  const mine = ++generation;
  const config: LiveConnectConfig = {
    responseModalities: [Modality.AUDIO],
    translationConfig: { targetLanguageCode: values.to, echoTargetLanguage: true },
    inputAudioTranscription: { languageCodes: hints, customVocabulary: vocabulary },
    outputAudioTranscription: {},
    sessionResumption: values.resume ? { handle } : undefined,
  };

  const ready = Promise.withResolvers<void>();
  let accepted = false;
  const timer = setTimeout(
    () => ready.reject(new Error("no answer from the server in time")),
    SETUP_TIMEOUT_MS,
  );
  const connecting = ai.live.connect({
    model: MODEL,
    config,
    callbacks: {
      onmessage: (message) => {
        if (message.setupComplete) {
          accepted = true;
          ready.resolve();
        }
        onMessage(message);
      },
      onerror: (event) => note(`socket error: ${event.message || "unknown"}`),
      onclose: (event) => {
        const reason = `${event.code} ${event.reason}`.trim();
        if (!accepted) {
          ready.reject(new Error(`closed during setup: ${reason}`));
        } else if (mine === generation && !finished) {
          note(`connection closed by the server: ${reason}`);
          current = undefined;
          void renew();
        }
      },
    },
  });
  connecting.catch((error: unknown) => ready.reject(error));

  try {
    await ready.promise;
    current = await connecting;
    openedAt = Date.now();
    stats.connections++;
  } catch (error) {
    void connecting.then((session) => session.close()).catch(() => {});
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/** Replaces the connection. Audio produced meanwhile is queued and sent afterwards. */
function renew() {
  renewing ??= (async () => {
    const old = current;
    current = undefined;
    generation++;
    old?.close();
    for (let attempt = 1; !finished; attempt++) {
      try {
        await open();
        console.log(`[${elapsed().toFixed(1)}s] reconnected`);
        return;
      } catch (error) {
        note(`reconnect ${attempt} failed: ${(error as Error).message}`);
        if (handle) {
          stats.failedResumes++;
          handle = undefined; // next try starts a fresh session
        }
        if (attempt === 3) {
          stopRequested = true;
          return;
        }
        await sleep(attempt * 1000);
      }
    }
  })().finally(() => {
    renewing = undefined;
  });
  return renewing;
}

function send(chunk: Int16Array) {
  queue.push(Buffer.from(chunk.buffer, chunk.byteOffset, chunk.byteLength).toString("base64"));
  if (queue.length > MAX_QUEUED_CHUNKS) {
    queue.shift();
    stats.droppedAudioSeconds += CHUNK_MS / 1000;
  }
  while (current && queue.length) {
    try {
      current.sendRealtimeInput({
        audio: { data: queue[0], mimeType: `audio/pcm;rate=${INPUT_RATE}` },
      });
    } catch (error) {
      note(`send failed: ${(error as Error).message}`);
      void renew();
      return;
    }
    queue.shift();
    stats.audioSentSeconds += CHUNK_MS / 1000;
  }
}

try {
  await open();
} catch (error) {
  fail(
    `Could not start a session with ${MODEL}: ${(error as Error).message}\n` +
      "Check the API key, and try again without --hint, --vocab-file or --resume.",
  );
}

process.once("SIGINT", () => {
  console.log("\nStopping and saving results (press Ctrl+C again to quit now)...");
  stopRequested = true;
});

startedAt = Date.now();
let index = 0;
for (const chunk of audioChunks(wav.samples, minutes)) {
  if (stopRequested) break;
  // Schedule against the start time so small timer errors do not add up.
  await sleep(Math.max(0, startedAt + index++ * CHUNK_MS - Date.now()));
  if (isSpeech(chunk)) {
    lastSpeechAt = Date.now();
    firstSpeechAt ??= lastSpeechAt;
  }
  if (renewEvery && current && Date.now() - openedAt >= renewEvery * 1000) void renew();
  send(chunk);
}

finished = true;
current?.close();

// Left empty when no text arrived after the last speech: that is a gap, not a zero delay.
if (lastSpeechAt && lastTextAt && lastTextAt >= lastSpeechAt) {
  stats.tailDelaySeconds = round((lastTextAt - lastSpeechAt) / 1000);
}
stats.audioSentSeconds = round(stats.audioSentSeconds);
stats.translatedAudioSeconds = round(stats.translatedAudioSeconds);
stats.droppedAudioSeconds = round(stats.droppedAudioSeconds);
writeFileSync(join(outDir, "summary.json"), `${JSON.stringify(stats, null, 2)}\n`, "utf8");
console.log(`\n${JSON.stringify(stats, null, 2)}\nSaved to ${outDir}`);
process.exit(originalPieces > 0 ? 0 : 1);
