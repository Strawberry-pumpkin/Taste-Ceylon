import "server-only";

// Calls the external caption worker supervisor (local HTTP in dev, HTTPS on a VM in production).
// Uses fetch() only so it runs identically on Cloudflare Workers and local Node.

const WORKER_TIMEOUT_MS = 4000;

function getWorkerConfig() {
  const url = process.env.CAPTION_WORKER_URL?.trim().replace(/\/+$/, "");
  if (!url) return null;
  const secret = process.env.CAPTION_WORKER_SECRET?.trim();
  return { url, secret };
}

async function postWorker(path: "/start" | "/stop", body: Record<string, unknown>) {
  const config = getWorkerConfig();
  if (!config) {
    console.warn(`[captions] skipped ${path}: CAPTION_WORKER_URL is not set`);
    return;
  }

  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (config.secret) headers.Authorization = `Bearer ${config.secret}`;

    const res = await fetch(`${config.url}${path}`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(WORKER_TIMEOUT_MS),
    });
    if (!res.ok) {
      console.error(`[captions] worker ${path} returned ${res.status}`);
    } else {
      console.log(`[captions] worker ${path} ok for ${String(body.classId ?? "")}`);
    }
  } catch (error) {
    // Caption worker failure must never prevent a cook from starting or ending a class.
    console.error(`[captions] worker ${path} failed:`, error);
  }
}

export function startCaptionWorker(classId: string, spokenLanguage: string) {
  return postWorker("/start", {
    classId,
    spokenLanguage,
    targetLanguages: ["en"],
  });
}

export function stopCaptionWorker(classId: string) {
  return postWorker("/stop", { classId });
}
