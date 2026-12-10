// LiveKit -> Gemini Live Translate -> LiveKit Data Channel caption worker.
// Must run under x64 Node on Windows ARM64 (no ARM64 build of @livekit/rtc-node):
//
//   node --env-file=.env.local worker/captions/room-worker.mts sour-fish-curry --to en --hint si-LK --vocab-file worker/captions/test-kit/vocab-si.txt

import { createWriteStream, readFileSync, type WriteStream } from "node:fs";
import { parseArgs } from "node:util";
import {
  AudioStream,
  Room,
  RoomEvent,
  TrackKind,
  dispose,
  type RemoteTrack,
} from "@livekit/rtc-node";
import { AccessToken } from "livekit-server-sdk";
import {
  CAPTION_STATUS_TOPIC,
  CAPTION_TOPIC,
  encodeCaption,
  encodeCaptionStatus,
} from "../../lib/livekit/captions.ts";
import {
  GEMINI_CHUNK_MS,
  GEMINI_CHUNK_SAMPLES,
  GEMINI_INPUT_RATE,
  GeminiCaptionSession,
  type GeminiCaptionEvent,
} from "./gemini-session.mts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    to: { type: "string", default: "en" },
    hint: { type: "string" },
    "vocab-file": { type: "string" },
    "save-wav": { type: "string" },
  },
});

const classId = positionals[0];
if (!classId) {
  console.error(
    "Usage: node --env-file=.env.local worker/captions/room-worker.mts <classId> [--to en,fr] [--hint si-LK] [--vocab-file path] [--save-wav out.wav]",
  );
  process.exit(1);
}

const livekitUrl = process.env.LIVEKIT_URL?.trim();
const livekitKey = process.env.LIVEKIT_API_KEY?.trim();
const livekitSecret = process.env.LIVEKIT_API_SECRET?.trim();
const geminiKey = process.env.GEMINI_API_KEY?.trim();

if (!livekitUrl || !livekitKey || !livekitSecret) {
  console.error("LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET must be set.");
  process.exit(1);
}
if (!geminiKey) {
  console.error("GEMINI_API_KEY must be set.");
  process.exit(1);
}

const targetLanguages = values.to
  .split(",")
  .map((code) => code.trim())
  .filter(Boolean);
if (targetLanguages.length === 0) {
  console.error("--to must include at least one language code.");
  process.exit(1);
}

const hints = values.hint
  ?.split(",")
  .map((code) => code.trim())
  .filter(Boolean);

const vocabulary = values["vocab-file"]
  ? readFileSync(values["vocab-file"], "utf8")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
  : undefined;

const token = new AccessToken(livekitKey, livekitSecret, {
  identity: `caption-worker-${classId}`,
  ttl: "4h",
});
token.addGrant({
  roomJoin: true,
  room: classId,
  canSubscribe: true,
  canPublish: false,
  canPublishData: true,
  hidden: true,
});

const room = new Room();
const startedAt = Date.now();
let shuttingDown = false;
let activeStream: AudioStream | undefined;

let wavStream: WriteStream | undefined;
let wavDataBytes = 0;
if (values["save-wav"]) {
  wavStream = createWriteStream(values["save-wav"]);
  // Reserve 44-byte WAV header; patched on shutdown.
  wavStream.write(Buffer.alloc(44));
  console.log(`[worker] recording exact Gemini input audio to ${values["save-wav"]}`);
}

function finalizeWav() {
  if (!wavStream || !values["save-wav"]) return Promise.resolve();
  const path = values["save-wav"];
  const stream = wavStream;
  wavStream = undefined;
  return new Promise<void>((resolve) => {
    stream.end(() => {
      import("node:fs").then(({ openSync, writeSync, closeSync }) => {
        const header = Buffer.alloc(44);
        header.write("RIFF", 0, "ascii");
        header.writeUInt32LE(36 + wavDataBytes, 4);
        header.write("WAVE", 8, "ascii");
        header.write("fmt ", 12, "ascii");
        header.writeUInt32LE(16, 16);
        header.writeUInt16LE(1, 20); // PCM
        header.writeUInt16LE(1, 22); // mono
        header.writeUInt32LE(GEMINI_INPUT_RATE, 24);
        header.writeUInt32LE(GEMINI_INPUT_RATE * 2, 28);
        header.writeUInt16LE(2, 32);
        header.writeUInt16LE(16, 34);
        header.write("data", 36, "ascii");
        header.writeUInt32LE(wavDataBytes, 40);
        const fd = openSync(path, "r+");
        writeSync(fd, header, 0, 44, 0);
        closeSync(fd);
        console.log(`[worker] saved ${path} (${(wavDataBytes / (GEMINI_INPUT_RATE * 2)).toFixed(1)} s)`);
        resolve();
      });
    });
  });
}

function publishStatus() {
  if (shuttingDown || !room.isConnected || !room.localParticipant) return;
  void room.localParticipant
    .publishData(encodeCaptionStatus(targetLanguages), {
      reliable: true,
      topic: CAPTION_STATUS_TOPIC,
    })
    .catch((error: unknown) => {
      console.error("[worker] failed to publish caption status:", error);
    });
}

function publishCaption(event: GeminiCaptionEvent) {
  if (shuttingDown || !room.isConnected || !room.localParticipant) return;
  const payload = encodeCaption({
    ...event,
    tMs: Math.max(0, Date.now() - startedAt),
  });
  void room.localParticipant
    .publishData(payload, { reliable: true, topic: CAPTION_TOPIC })
    .catch((error: unknown) => {
      console.error("[worker] failed to publish caption:", error);
    });
  if (event.final) {
    console.log(`[${event.track}:${event.lang}] ${event.text}`);
  }
}

const sessions = targetLanguages.map(
  (targetLang, index) =>
    new GeminiCaptionSession({
      apiKey: geminiKey,
      targetLang,
      hints,
      vocabulary,
      emitOriginal: index === 0,
      onCaption: publishCaption,
      onLog: (msg) => console.log(msg),
    }),
);

async function pumpAudio(track: RemoteTrack) {
  await activeStream?.cancel().catch(() => {});
  const stream = new AudioStream(track, {
    sampleRate: GEMINI_INPUT_RATE,
    numChannels: 1,
    frameSizeMs: GEMINI_CHUNK_MS,
  });
  activeStream = stream;
  console.log(`[worker] streaming audio from track ${track.sid ?? "unknown"}`);

  // Accumulate into exact 100 ms (1600-sample) chunks so Gemini receives consistent cadence
  // regardless of the frame size LiveKit's FFI emits.
  const SPEECH_RMS_THRESHOLD = 220;
  const HANGOVER_CHUNKS = 15; // 1.5 s tail after speech drops
  const TRAILING_SILENCE_CHUNKS = 5; // 0.5 s clean silence so Gemini VAD closes the turn
  const SILENCE_CHUNK = new Int16Array(GEMINI_CHUNK_SAMPLES);

  const pending = new Int16Array(GEMINI_CHUNK_SAMPLES);
  let filled = 0;
  let loggedFormat = false;
  let chunksSent = 0;
  let peakRms = 0;
  let hangover = 0;
  let trailingSilence = 0;

  const emitChunk = (chunk: Int16Array) => {
    let sumSq = 0;
    for (let i = 0; i < chunk.length; i++) sumSq += chunk[i] * chunk[i];
    const rms = Math.sqrt(sumSq / chunk.length);
    if (rms > peakRms) peakRms = rms;
    chunksSent++;
    if (chunksSent % 50 === 0) {
      console.log(`[worker] 5s audio check: peak RMS=${Math.round(peakRms)} (silence < 200)`);
      peakRms = 0;
    }

    if (wavStream) {
      const buf = Buffer.from(chunk.buffer, chunk.byteOffset, chunk.byteLength);
      wavStream.write(buf);
      wavDataBytes += buf.byteLength;
    }

    let toSend: Int16Array | undefined;
    if (rms >= SPEECH_RMS_THRESHOLD) {
      hangover = HANGOVER_CHUNKS;
      trailingSilence = TRAILING_SILENCE_CHUNKS;
      toSend = chunk;
    } else if (hangover > 0) {
      hangover--;
      toSend = chunk;
    } else if (trailingSilence > 0) {
      trailingSilence--;
      toSend = SILENCE_CHUNK;
    }

    if (toSend) {
      for (const session of sessions) {
        session.sendPcm(toSend);
      }
    }
  };

  const reader = stream.getReader();
  try {
    while (!shuttingDown) {
      const { value: frame, done } = await reader.read();
      if (done || !frame) break;
      if (!loggedFormat) {
        loggedFormat = true;
        console.log(
          `[worker] AudioStream format: ${frame.sampleRate} Hz, ${frame.channels} ch, ${frame.samplesPerChannel} samples/frame`,
        );
      }

      const samples = frame.data;
      let offset = 0;
      while (offset < samples.length) {
        const take = Math.min(GEMINI_CHUNK_SAMPLES - filled, samples.length - offset);
        pending.set(samples.subarray(offset, offset + take), filled);
        filled += take;
        offset += take;
        if (filled === GEMINI_CHUNK_SAMPLES) {
          emitChunk(new Int16Array(pending));
          filled = 0;
        }
      }
    }
  } catch (error) {
    if (!shuttingDown) {
      console.error("[worker] audio stream error:", error);
    }
  } finally {
    reader.releaseLock();
    if (activeStream === stream) activeStream = undefined;
  }
}

async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log("\n[worker] shutting down...");
  await activeStream?.cancel().catch(() => {});
  for (const session of sessions) session.close();
  await finalizeWav();
  await room.disconnect().catch(() => {});
  await dispose();
  process.exit(0);
}

process.once("SIGINT", () => void shutdown());
process.once("SIGTERM", () => void shutdown());

room
  .on(RoomEvent.ParticipantConnected, () => {
    publishStatus();
  })
  .on(RoomEvent.TrackSubscribed, (track) => {
    if (track.kind === TrackKind.KIND_AUDIO) {
      void pumpAudio(track);
    }
  })
  .on(RoomEvent.TrackUnsubscribed, (track) => {
    if (track.kind === TrackKind.KIND_AUDIO) {
      console.log("[worker] cook audio unsubscribed");
      void activeStream?.cancel().catch(() => {});
    }
  })
  .on(RoomEvent.Disconnected, () => {
    console.log("[worker] disconnected from room");
    void shutdown();
  });

console.log(
  `[worker] starting Gemini Live Translate for room "${classId}" -> [${targetLanguages.join(", ")}]`,
);
await Promise.all(sessions.map((s) => s.start()));
await room.connect(livekitUrl, await token.toJwt(), { autoSubscribe: true, dynacast: false });
publishStatus();
console.log(`[worker] connected to ${classId}, waiting for cook audio...`);
