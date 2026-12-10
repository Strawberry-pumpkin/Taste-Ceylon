"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState, type ChangeEvent } from "react";
import {
  BookIcon,
  CameraIcon,
  ChevronRightIcon,
  SparkleIcon,
  UploadIcon,
} from "@/components/layout/icons";
import { SpiceMeter } from "@/components/SpiceMeter";
import { Tag } from "@/components/ui/Tag";
import { getRecipeDetail } from "@/content/recipe-details";
import { getRecipeForDish } from "@/content/recipes";
import { useLang, useMessages } from "@/lib/i18n/client";
import { fill, plural } from "@/lib/i18n/format";
import { rich } from "@/lib/i18n/rich";
import { onPendingScan, takePendingScan } from "@/lib/pending-scan";
import { scanHistory } from "@/lib/services/client";
import { SCANS_PER_MONTH } from "@/lib/pricing";
import type { DishRecognition, ScanQuota, ScanResponse } from "@/lib/services/dish-recognizer";

/** Photos are shrunk before upload: phone photos are 3-8 MB, server actions accept 1 MB. */
const MAX_SIDE = 1280;
const JPEG_QUALITY = 0.85;

const SAMPLES = [
  { src: "/rice.jpg", label: "rice" },
  { src: "/fishambul.jpg", label: "fishAmbul" },
  { src: "/dhal.jpg", label: "dhal" },
  { src: "/string.jpg", label: "stringHoppers" },
] as const;

const CORNERS = [
  "start-5 top-5 rounded-ss-r1 border-s-2 border-t-2",
  "end-5 top-5 rounded-se-r1 border-e-2 border-t-2",
  "bottom-5 start-5 rounded-es-r1 border-b-2 border-s-2",
  "bottom-5 end-5 rounded-ee-r1 border-b-2 border-e-2",
];

const BUTTON =
  "inline-flex h-13 min-w-0 items-center justify-center gap-2 rounded-btn px-4 text-base font-semibold transition-colors duration-150 disabled:opacity-60";

type ScanState =
  | { status: "idle" }
  | { status: "scanning"; preview: string }
  | { status: "error"; preview: string | null; message: string }
  | { status: "done"; preview: string; result: DishRecognition };

type DishScannerProps = {
  /** Page title, drawn here so the phone layout can put "New scan" beside it. */
  title: string;
  /** The scan server action. Until it is passed in, scans end with a "not connected" message. */
  scan?: (photo: FormData) => Promise<ScanResponse>;
  /** Scans left this month. null/undefined when unknown. */
  quota?: ScanQuota | null;
};

const PLANS_HREF = "/plans";
const LINK = "font-semibold text-leaf underline-offset-2 hover:underline";

export function DishScanner({ title, scan, quota: initialQuota }: DishScannerProps) {
  const t = useMessages().scan;
  const [state, setState] = useState<ScanState>({ status: "idle" });
  // Starts from the page's count; each scan response brings the new count.
  const [quota, setQuota] = useState<ScanQuota | null>(initialQuota ?? null);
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
  const done = state.status === "done";
  /** No scans left this month: capture is turned off. */
  const outOfScans = quota !== null && quota.remaining <= 0;
  const disabled = busy || outOfScans;
  const preview = state.status === "idle" ? null : state.preview;

  /** Phones: back to the empty viewfinder with Take photo, Upload and samples. */
  function reset() {
    runId.current++;
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = null;
    lastPhoto.current = null;
    setState({ status: "idle" });
  }

  async function send(photo: Blob) {
    const id = ++runId.current;
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    const url = URL.createObjectURL(photo);
    previewUrl.current = url;
    setState({ status: "scanning", preview: url });

    let next: ScanState;
    if (!scan) {
      next = {
        status: "error",
        preview: url,
        message: t.errors.notConnected,
      };
    } else {
      try {
        const form = new FormData();
        form.append("photo", photo, "photo.jpg");
        const response = await scan(form);
        if (response.quota && id === runId.current) setQuota(response.quota);
        if ("result" in response) {
          next = { status: "done", preview: url, result: response.result };
          // Keep it in "Scanned dishes" on the Recipes page. A failed save must not hide the result.
          scanHistory.add({ photo, result: response.result }).catch((error: unknown) => {
            console.error("[DishScanner] could not save scan", error);
          });
        } else if (response.code === "plan-limit") {
          // The card below explains it; no "Try again" for a scan that can't run.
          next = { status: "idle" };
        } else {
          next = { status: "error", preview: url, message: response.error };
        }
      } catch {
        next = {
          status: "error",
          preview: url,
          message: t.errors.generic,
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
        message: t.errors.unreadable,
      });
    }
  }

  // Phones: the TabBar's Scan button opens the camera before this page exists. Scan the photo it
  // took on arrival, and any later one taken while this page is already open.
  const scanPendingPhoto = useEffectEvent(() => {
    const photo = takePendingScan();
    if (photo) void scanPhoto(photo);
  });
  useEffect(() => onPendingScan(scanPendingPhoto), []);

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
      setState({
        status: "error",
        preview: null,
        message: t.errors.sample,
      });
    }
  }

  return (
    <>
      <div className="flex min-w-0 items-center justify-between gap-4">
        <h1 className="min-w-0 text-h1 desk:text-h1-desk">{title}</h1>
        {/* Phones hide the capture controls after a result, so this is the way back. */}
        {done ? (
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-11 shrink-0 items-center rounded-r1 border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-chip active:bg-chip desk:hidden"
          >
            {t.newScan}
          </button>
        ) : null}
      </div>
      <div className="mt-4 grid min-w-0 grid-cols-1 gap-6 text-ink desk:grid-cols-2 desk:gap-10">
        {/* Viewfinder */}
        <div className="relative aspect-square w-full min-w-0 overflow-hidden rounded-r3 bg-viewfinder">
          {preview ? (
            <Image src={preview} alt={t.yourPhoto} fill unoptimized className="object-cover" />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
              <CameraIcon className="size-12 text-on-dark-mute" />
              <p className="mt-6 text-h2 font-semibold text-on-dark">{t.pointAtPlate}</p>
              <p className="mt-1 text-sm text-on-dark-mute">
                {t.goodLight}
              </p>
            </div>
          )}

          {busy ? (
            <div className="absolute inset-0 flex items-center justify-center bg-viewfinder/60">
              <p className="text-h2 font-semibold text-on-dark">{t.scanning}</p>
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
          {/* Phones: replaced by "New scan" once there is a result. Desktop keeps them. */}
          <div className={done ? "hidden desk:block" : undefined}>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                disabled={disabled}
                onClick={() => cameraInput.current?.click()}
                className={`${BUTTON} bg-leaf text-on-dark hover:bg-leaf-deep active:bg-leaf-deep`}
              >
                <CameraIcon className="size-5 shrink-0" />
                {t.takePhoto}
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => uploadInput.current?.click()}
                className={`${BUTTON} border border-line text-ink hover:bg-card active:bg-card`}
              >
                <UploadIcon className="size-5 shrink-0" />
                {t.upload}
              </button>
            </div>

            {quota && !outOfScans ? <QuotaLine quota={quota} /> : null}

            {/* capture opens the rear camera on phones; desktops fall back to a file picker. */}
            <input
              ref={cameraInput}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={onFile}
              className="hidden"
            />
            <input
              ref={uploadInput}
              type="file"
              accept="image/*"
              onChange={onFile}
              className="hidden"
            />

            <p className="mt-6 text-base">{t.noPhoto}</p>
            <ul className="mt-3 grid grid-cols-4 gap-2">
              {SAMPLES.map((sample) => (
                <li key={sample.src}>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => void onSample(sample.src)}
                    aria-label={fill(t.scanSample, { dish: t.samples[sample.label] })}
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
          </div>

          <p className="sr-only" aria-live="polite">
            {busy
              ? t.scanningYourPhoto
              : state.status === "done"
                ? fill(t.found, { name: state.result.name })
                : ""}
          </p>

          <div className={done ? "desk:mt-6" : "mt-6"}>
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
                    {t.tryAgain}
                  </button>
                ) : null}
              </div>
            ) : outOfScans ? (
              <OutOfScans quota={quota} />
            ) : (
              <div className="flex gap-4 rounded-r2 border border-line bg-card p-5 shadow-card">
                <SparkleIcon className="mt-0.5 size-5 shrink-0 text-ink" />
                <p className="text-sm text-mute">
                  {t.hint}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

/** "2 of 10 scans left this month", with the next step for each plan. */
function QuotaLine({ quota }: { quota: ScanQuota }) {
  const t = useMessages().scan;
  const lang = useLang();
  const forms = quota.tier === "free" ? t.freeLeft : t.proLeft;
  const template = plural(lang, quota.remaining, forms, { proLimit: SCANS_PER_MONTH.pro });
  return (
    <p className="mt-3 text-sm text-mute">
      {rich(template, {
        count: (
          <span className="tabular-nums">
            {fill(t.countOf, { remaining: quota.remaining, limit: quota.limit })}
          </span>
        ),
        pro: (c) => (
          <Link href={PLANS_HREF} className={LINK}>
            {c}
          </Link>
        ),
      })}
    </p>
  );
}

/** Shown instead of the hint card once the allowance is used up. */
function OutOfScans({ quota }: { quota: ScanQuota }) {
  const t = useMessages().scan;
  const copy =
    quota.tier === "free"
      ? {
          title: fill(t.freeUsedTitle, { limit: quota.limit }),
          body: fill(t.freeUsedBody, { proLimit: SCANS_PER_MONTH.pro }),
          href: PLANS_HREF,
          action: t.seePro,
        }
      : {
          title: fill(t.proUsedTitle, { limit: quota.limit }),
          body: t.proUsedBody,
          href: null,
          action: null,
        };
  return (
    <div role="status" className="rounded-r2 border border-line bg-card p-5 shadow-card">
      <p className="text-base font-semibold text-ink">{copy.title}</p>
      <p className="mt-1 text-sm text-mute">{copy.body}</p>
      {copy.href ? (
        <Link
          href={copy.href}
          className={`${BUTTON} mt-4 w-full bg-leaf text-on-dark hover:bg-leaf-deep active:bg-leaf-deep`}
        >
          {copy.action}
        </Link>
      ) : null}
    </div>
  );
}

function ResultCard({ result }: { result: DishRecognition }) {
  // Subtitle and spice come from our recipe content; the recognizer doesn't return them.
  const t = useMessages().scan;
  const lang = useLang();
  const recipe = getRecipeForDish(result.dishId);
  const description = recipe ? getRecipeDetail(recipe.slug)?.description : undefined;
  const match = percent(result.confidence, lang);
  return (
    <section
      aria-labelledby="scan-result-name"
      className="rounded-r2 border border-line bg-card p-5 shadow-card"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-leaf">{t.looksLike}</p>
          <h2 id="scan-result-name" className="mt-1 text-h1 wrap-break-word">
            {result.name}
          </h2>
          {result.sinhalaName || recipe ? (
            <p className="mt-1 text-sm text-mute">
              {result.sinhalaName ? (
                <span lang="si" className="font-si">
                  {result.sinhalaName}
                </span>
              ) : null}
              {result.sinhalaName && recipe ? " · " : null}
              {recipe?.subtitle}
            </p>
          ) : null}
        </div>
        <p className="shrink-0 text-end">
          <span className="block text-h1 font-semibold tabular-nums">{match}</span>
          <span className="block text-sm text-mute">{t.match}</span>
        </p>
      </div>

      {/* The figure above carries the value; the bar is decoration. */}
      <div aria-hidden="true" className="mt-4 h-1.5 overflow-hidden rounded-full bg-chip">
        <div className="h-full rounded-full bg-leaf-done" style={{ width: `${Math.round(Math.min(1, Math.max(0, result.confidence)) * 100)}%` }} />
      </div>

      {result.ingredients.length > 0 ? (
        <>
          <h3 className="mt-6 text-h2">{t.whatsInIt}</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {result.ingredients.map((ingredient) => (
              <li key={ingredient}>
                <Tag>{sentenceCase(ingredient)}</Tag>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      <ul aria-label={t.allergensAndSpice} className="mt-4 flex flex-wrap gap-2">
        {result.allergens.length > 0 ? (
          result.allergens.map((allergen) => (
            <li key={allergen}>
              <Tag tone="allergen">{fill(t.contains, { allergen: allergen.toLowerCase() })}</Tag>
            </li>
          ))
        ) : (
          <li>
            <Tag>{t.noAllergens}</Tag>
          </li>
        )}
        {recipe ? (
          <li>
            <Tag>
              <span className="sr-only">{t.spiceLevel} </span>
              <SpiceMeter level={recipe.spice} />
            </Tag>
          </li>
        ) : null}
      </ul>

      {result.alternatives.length > 0 ? (
        <>
          <h3 className="mt-6 text-sm font-semibold">{t.couldAlsoBe}</h3>
          <ul className="mt-1 text-sm text-mute">
            {result.alternatives.map((alt) => (
              <li key={alt.dishId} className="flex justify-between gap-4 py-1">
                <span className="min-w-0 truncate">{alt.name}</span>
                <span className="tabular-nums">{percent(alt.confidence, lang)}</span>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {description ? <p className="mt-5 text-base text-mute">{description}</p> : null}

      {/* Only for dishes we have a recipe for. No Save button: every scan is kept automatically. */}
      {recipe ? (
        <Link
          href={`/recipes/${recipe.slug}`}
          className="mt-5 inline-flex h-13 w-full min-w-0 items-center justify-center gap-2 rounded-btn bg-leaf px-5 text-base font-semibold text-on-dark transition-colors duration-150 hover:bg-leaf-deep active:bg-leaf-deep"
        >
          <BookIcon className="size-5 shrink-0" />
          {t.howToMake}
        </Link>
      ) : null}

      <Link
        href="/recipes?view=scanned"
        className="mt-4 flex min-h-11 items-center gap-3 rounded-r1 bg-chip px-4 py-3 text-sm text-ink transition-colors duration-150 hover:bg-line active:bg-line"
      >
        <CameraIcon className="size-5 shrink-0 text-mute" />
        <span className="min-w-0 flex-1">
          {rich(t.addedToScanned, {
            b: (c) => <span className="font-semibold text-leaf">{c}</span>,
          })}
        </span>
        <ChevronRightIcon className="size-5 shrink-0 text-mute rtl:rotate-180" />
      </Link>

      <p className="mt-5 border-t border-line pt-4 text-cap text-mute">
        {t.aiWarning}
      </p>
    </section>
  );
}

/** "godhamba roti" -> "Godhamba roti" (the model returns lower case). */
function sentenceCase(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** 0.92 -> "92%" (or "92 %", "٩٢٪"…) in the interface language. */
function percent(confidence: number, lang: string) {
  const value = Math.round(Math.min(1, Math.max(0, confidence)) * 100) / 100;
  return new Intl.NumberFormat(lang, { style: "percent" }).format(value);
}

/** Downscale to MAX_SIDE and re-encode as JPEG. Also fixes phone EXIF rotation. */
async function shrink(source: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(source, {
    imageOrientation: "from-image",
  });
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
