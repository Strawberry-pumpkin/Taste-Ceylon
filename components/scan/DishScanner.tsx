"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { CameraIcon, SparkleIcon, UploadIcon } from "@/components/layout/icons";
import type { DishRecognition, ScanResponse } from "@/lib/services/dish-recognizer";

// TODO(i18n): strings go through the i18n layer once it exists.

/** Photos are shrunk before upload: phone photos are 3-8 MB, server actions accept 1 MB. */
const MAX_SIDE = 1280;
const JPEG_QUALITY = 0.85;

const SAMPLES = [
  { src: "/rice.jpg", label: "rice and curry" },
  { src: "/fishambul.jpg", label: "fish ambul thiyal" },
  { src: "/dhal.jpg", label: "dhal curry" },
  { src: "/string.jpg", label: "string hoppers" },
];

const CORNERS = [
  "left-5 top-5 rounded-tl-r1 border-l-2 border-t-2",
  "right-5 top-5 rounded-tr-r1 border-r-2 border-t-2",
  "bottom-5 left-5 rounded-bl-r1 border-b-2 border-l-2",
  "bottom-5 right-5 rounded-br-r1 border-b-2 border-r-2",
];

const BUTTON =
  "inline-flex h-13 min-w-0 items-center justify-center gap-2 rounded-btn px-4 text-base font-semibold transition-colors duration-150 disabled:opacity-60";

type ScanState =
  | { status: "idle" }
  | { status: "scanning"; preview: string }
  | { status: "error"; preview: string | null; message: string }
  | { status: "done"; preview: string; result: DishRecognition };

type DishScannerProps = {
  /** The scan server action. Until it is passed in, scans end with a "not connected" message. */
  scan?: (photo: FormData) => Promise<ScanResponse>;
};

export function DishScanner({ scan }: DishScannerProps) {
  const [state, setState] = useState<ScanState>({ status: "idle" });
  const cameraInput = useRef<HTMLInputElement>(null);
  const uploadInput = useRef<HTMLInputElement>(null);
  const previewUrl = useRef<string | null>(null);
  const lastPhoto = useRef<Blob | null>(null);
  const runId = useRef(0);

  useEffect(
    () => () => {
      if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    },
    [],
  );

  const busy = state.status === "scanning";
  const preview = state.status === "idle" ? null : state.preview;

  async function send(photo: Blob) {
    const id = ++runId.current;
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    const url = URL.createObjectURL(photo);
    previewUrl.current = url;
    setState({ status: "scanning", preview: url });

    let next: ScanState;
    if (!scan) {
      next = { status: "error", preview: url, message: "Scanning isn't connected yet." };
    } else {
      try {
        const form = new FormData();
        form.append("photo", photo, "photo.jpg");
        const response = await scan(form);
        next =
          "result" in response
            ? { status: "done", preview: url, result: response.result }
            : { status: "error", preview: url, message: response.error };
      } catch {
        next = {
          status: "error",
          preview: url,
          message: "Something went wrong. Check your connection and try again.",
        };
      }
    }
    // A newer photo was picked while this one was scanning: drop this result.
    if (id === runId.current) setState(next);
  }

  async function scanPhoto(source: Blob) {
    try {
      const photo = await shrink(source);
      lastPhoto.current = photo;
      await send(photo);
    } catch {
      setState({
        status: "error",
        preview: null,
        message: "We couldn't read that photo. Try a JPEG or PNG.",
      });
    }
  }

  function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // so picking the same file again still fires
    if (file) void scanPhoto(file);
  }

  async function onSample(src: string) {
    try {
      const response = await fetch(src);
      await scanPhoto(await response.blob());
    } catch {
      setState({ status: "error", preview: null, message: "We couldn't load that sample." });
    }
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-6 text-ink desk:grid-cols-2 desk:gap-10">
      {/* Viewfinder */}
      <div className="relative aspect-square w-full min-w-0 overflow-hidden rounded-r3 bg-viewfinder">
        {preview ? (
          <Image src={preview} alt="Your dish photo" fill unoptimized className="object-cover" />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
            <CameraIcon className="size-12 text-on-dark-mute" />
            <p className="mt-6 text-h2 font-semibold text-on-dark">Point at a plate</p>
            <p className="mt-1 text-sm text-on-dark-mute">
              Good light and the whole dish in frame work best
            </p>
          </div>
        )}

        {busy ? (
          <div className="absolute inset-0 flex items-center justify-center bg-viewfinder/60">
            <p className="text-h2 font-semibold text-on-dark">Scanning…</p>
          </div>
        ) : null}

        {CORNERS.map((corner) => (
          <span
            key={corner}
            aria-hidden="true"
            className={`pointer-events-none absolute size-9 border-on-dark ${corner}`}
          />
        ))}
      </div>

      {/* Controls and result */}
      <div className="min-w-0">
        <div className="grid grid-cols-2 gap-4">
          <button
            type="button"
            disabled={busy}
            onClick={() => cameraInput.current?.click()}
            className={`${BUTTON} bg-leaf text-on-dark hover:bg-leaf-deep active:bg-leaf-deep`}
          >
            <CameraIcon className="size-5 shrink-0" />
            Take photo
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => uploadInput.current?.click()}
            className={`${BUTTON} border border-line text-ink hover:bg-card active:bg-card`}
          >
            <UploadIcon className="size-5 shrink-0" />
            Upload
          </button>
        </div>

        {/* capture opens the rear camera on phones; desktops fall back to a file picker. */}
        <input
          ref={cameraInput}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={onFile}
          className="hidden"
        />
        <input ref={uploadInput} type="file" accept="image/*" onChange={onFile} className="hidden" />

        <p className="mt-6 text-base">No photo handy? Try one of these</p>
        <ul className="mt-3 grid grid-cols-4 gap-2">
          {SAMPLES.map((sample) => (
            <li key={sample.src}>
              <button
                type="button"
                disabled={busy}
                onClick={() => void onSample(sample.src)}
                aria-label={`Scan a sample photo of ${sample.label}`}
                className="relative block aspect-square w-full overflow-hidden rounded-r1 disabled:opacity-60"
              >
                <Image
                  src={sample.src}
                  alt=""
                  fill
                  sizes="(min-width: 900px) 140px, 25vw"
                  className="object-cover"
                />
              </button>
            </li>
          ))}
        </ul>

        <p className="sr-only" aria-live="polite">
          {busy ? "Scanning your photo" : state.status === "done" ? `Found ${state.result.name}` : ""}
        </p>

        <div className="mt-6">
          {state.status === "done" ? (
            <ResultCard result={state.result} />
          ) : state.status === "error" ? (
            <div role="alert" className="rounded-r2 border border-line bg-card p-5 shadow-card">
              <p className="text-sm text-alert">{state.message}</p>
              {state.preview ? (
                <button
                  type="button"
                  onClick={() => lastPhoto.current && void send(lastPhoto.current)}
                  className="mt-3 inline-flex h-11 items-center rounded-r1 border border-line px-4 text-sm font-semibold text-ink hover:bg-sand active:bg-sand"
                >
                  Try again
                </button>
              ) : null}
            </div>
          ) : (
            <div className="flex gap-4 rounded-r2 border border-line bg-card p-5 shadow-card">
              <SparkleIcon className="mt-0.5 size-5 shrink-0 text-ink" />
              <p className="text-sm text-mute">
                Rasa&rsquo;s model recognises Sri Lankan dishes and their regional versions, then
                lists likely ingredients and allergens.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ResultCard({ result }: { result: DishRecognition }) {
  return (
    <section
      aria-labelledby="scan-result-name"
      className="rounded-r2 border border-line bg-card p-5 shadow-card"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-cap text-mute">Best match</p>
          <h2 id="scan-result-name" className="mt-1 text-h2">
            {result.name}
          </h2>
          {result.sinhalaName ? (
            <p lang="si" className="font-si text-base text-mute">
              {result.sinhalaName}
            </p>
          ) : null}
        </div>
        <span className="inline-flex h-6.5 shrink-0 items-center rounded-tag bg-chip px-2 text-cap font-semibold">
          {percent(result.confidence)} match
        </span>
      </div>

      {result.ingredients.length > 0 ? (
        <>
          <h3 className="mt-5 text-sm font-semibold">Likely ingredients</h3>
          <p className="mt-1 text-sm text-mute">{result.ingredients.join(", ")}</p>
        </>
      ) : null}

      <h3 className="mt-5 text-sm font-semibold">Allergens</h3>
      {result.allergens.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-2">
          {result.allergens.map((allergen) => (
            <li
              key={allergen}
              className="inline-flex h-6.5 items-center rounded-tag bg-chip px-2 text-cap font-semibold"
            >
              {allergen}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-mute">No common allergens spotted</p>
      )}

      {result.alternatives.length > 0 ? (
        <>
          <h3 className="mt-5 text-sm font-semibold">Could also be</h3>
          <ul className="mt-1 text-sm text-mute">
            {result.alternatives.map((alt) => (
              <li key={alt.dishId} className="flex justify-between gap-4 py-1">
                <span className="min-w-0 truncate">{alt.name}</span>
                <span className="tabular-nums">{percent(alt.confidence)}</span>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      <p className="mt-5 border-t border-line pt-4 text-cap text-mute">
        AI results can be wrong. Check allergens before you eat.
      </p>
    </section>
  );
}

function percent(confidence: number) {
  return `${Math.round(Math.min(1, Math.max(0, confidence)) * 100)}%`;
}

/** Downscale to MAX_SIDE and re-encode as JPEG. Also fixes phone EXIF rotation. */
async function shrink(source: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(source, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not encode photo"))),
      "image/jpeg",
      JPEG_QUALITY,
    ),
  );
}
