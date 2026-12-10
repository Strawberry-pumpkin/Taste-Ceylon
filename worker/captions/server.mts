// Persistent HTTP supervisor for the LiveKit -> Gemini caption worker.
// Works on both local dev (Windows x64 Node) and a Linux VM behind HTTPS.
//
//   node --env-file=.env.local worker/captions/server.mts

import { spawn, type ChildProcess } from "node:child_process";
import { timingSafeEqual } from "node:crypto";
import { existsSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { join } from "node:path";

const PORT = Number(process.env.CAPTION_WORKER_PORT ?? 4001);
const HOST = process.env.CAPTION_WORKER_HOST ?? "0.0.0.0";
const SECRET = process.env.CAPTION_WORKER_SECRET?.trim();

const WORKER_SCRIPT = join(import.meta.dirname, "room-worker.mts");
const SI_VOCAB = join(import.meta.dirname, "test-kit", "vocab-si.txt");
const ENV_FILE = join(process.cwd(), ".env.local");

const active = new Map<string, ChildProcess>();

function hintForLanguage(spokenLanguage?: string): string | undefined {
  if (spokenLanguage === "si") return "si-LK";
  if (spokenLanguage === "ta") return "ta-LK";
  if (spokenLanguage === "en") return "en-US";
  return undefined;
}

function isAuthorized(req: IncomingMessage): boolean {
  if (!SECRET) return true;
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return false;
  const token = header.slice("Bearer ".length);
  const a = Buffer.from(token);
  const b = Buffer.from(SECRET);
  return a.length === b.length && timingSafeEqual(a, b);
}

function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
}

function startWorker(classId: string, spokenLanguage?: string, targetLanguages?: string[]) {
  if (active.has(classId)) return "already-running" as const;

  const args: string[] = [];
  if (existsSync(ENV_FILE)) args.push(`--env-file=${ENV_FILE}`);
  args.push(WORKER_SCRIPT, classId);

  const targets = targetLanguages?.filter(Boolean);
  if (targets && targets.length > 0) {
    args.push("--to", targets.join(","));
  }

  const hint = hintForLanguage(spokenLanguage);
  if (hint) {
    args.push("--hint", hint);
  }
  if (spokenLanguage === "si" && existsSync(SI_VOCAB)) {
    args.push("--vocab-file", SI_VOCAB);
  }

  const child = spawn(process.execPath, args, {
    stdio: ["ignore", "inherit", "inherit"],
    env: process.env,
  });

  active.set(classId, child);
  child.once("exit", (code, signal) => {
    if (active.get(classId) === child) active.delete(classId);
    console.log(`[supervisor] worker for "${classId}" exited (code=${code}, signal=${signal})`);
  });

  console.log(`[supervisor] started worker for "${classId}" (pid=${child.pid})`);
  return "started" as const;
}

function stopWorker(classId: string) {
  const child = active.get(classId);
  if (!child) return "not-running" as const;
  active.delete(classId);
  child.kill("SIGTERM");
  return "stopped" as const;
}

const server = createServer(async (req, res) => {
  if (!isAuthorized(req)) {
    sendJson(res, 401, { ok: false, error: "unauthorized" });
    return;
  }

  const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);

  if (req.method === "GET" && url.pathname === "/health") {
    sendJson(res, 200, { ok: true, activeRooms: [...active.keys()] });
    return;
  }

  if (req.method === "POST" && url.pathname === "/start") {
    try {
      const body = await readJson(req);
      const classId = typeof body.classId === "string" ? body.classId.trim() : "";
      if (!classId) {
        sendJson(res, 400, { ok: false, error: "classId is required" });
        return;
      }
      const spokenLanguage =
        typeof body.spokenLanguage === "string" ? body.spokenLanguage : undefined;
      const targetLanguages = Array.isArray(body.targetLanguages)
        ? body.targetLanguages.filter((v): v is string => typeof v === "string")
        : undefined;

      const status = startWorker(classId, spokenLanguage, targetLanguages);
      sendJson(res, 200, { ok: true, status });
    } catch {
      sendJson(res, 400, { ok: false, error: "invalid json" });
    }
    return;
  }

  if (req.method === "POST" && url.pathname === "/stop") {
    try {
      const body = await readJson(req);
      const classId = typeof body.classId === "string" ? body.classId.trim() : "";
      if (!classId) {
        sendJson(res, 400, { ok: false, error: "classId is required" });
        return;
      }
      const status = stopWorker(classId);
      sendJson(res, 200, { ok: true, status });
    } catch {
      sendJson(res, 400, { ok: false, error: "invalid json" });
    }
    return;
  }

  sendJson(res, 404, { ok: false, error: "not found" });
});

function shutdown() {
  console.log("\n[supervisor] stopping all workers...");
  for (const classId of [...active.keys()]) {
    stopWorker(classId);
  }
  server.close(() => process.exit(0));
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);

if (!SECRET) {
  console.warn("[supervisor] WARNING: CAPTION_WORKER_SECRET is not set; endpoints are unauthenticated.");
}

server.listen(PORT, HOST, () => {
  console.log(`[supervisor] listening on http://${HOST}:${PORT}`);
});
