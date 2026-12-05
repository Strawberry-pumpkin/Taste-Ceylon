import "server-only";
import { LiveKitAPI } from "livekit-server-sdk";

// Server-side LiveKit settings, all from .env.local (never committed):
//   LIVEKIT_URL         ws://localhost:7880 for `livekit-server --dev`, wss://... when deployed
//   LIVEKIT_API_KEY     `devkey` for --dev
//   LIVEKIT_API_SECRET  `secret` for --dev

export function getLivekitConfig() {
  const url = process.env.LIVEKIT_URL?.trim();
  const apiKey = process.env.LIVEKIT_API_KEY?.trim();
  const secret = process.env.LIVEKIT_API_SECRET?.trim();
  if (!url || !apiKey || !secret) return null;
  return { url, apiKey, secret };
}

/** Admin calls (remove people, close a room) go over http(s), not ws(s). */
export function livekitApi(config: NonNullable<ReturnType<typeof getLivekitConfig>>) {
  return new LiveKitAPI({
    host: config.url.replace(/^ws/, "http"),
    apiKey: config.apiKey,
    secret: config.secret,
  });
}
