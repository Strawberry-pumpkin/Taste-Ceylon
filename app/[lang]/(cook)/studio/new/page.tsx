"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { RasaMark } from "@/components/layout/icons";
import { createClassAction } from "@/lib/actions/profile";

export default function CreateAClassPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priceUsd, setPriceUsd] = useState(28);
  const [spokenLang, setSpokenLang] = useState("si");
  const [startsAt, setStartsAt] = useState("2026-12-10T18:00");
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function saveClass(submitForReview: boolean, e?: FormEvent) {
    e?.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError("Enter a class title.");
      return;
    }
    setBusy(true);
    const res = await createClassAction({
      title,
      description,
      priceUsd,
      spokenLang,
      startsAt,
      durationMinutes,
      submitForReview,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? "Could not save class.");
      return;
    }
    router.push("/studio");
    router.refresh();
  }

  return (
    <div className="min-h-dvh flex-1 bg-sand">
      <header className="glass-header sticky top-0 z-30 border-b border-line px-gutter pb-3 pt-[calc(env(safe-area-inset-top)+12px)]">
        <div className="mx-auto flex max-w-content items-center justify-between">
          <Link href="/studio" className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-card px-4 text-sm font-semibold text-ink">
            <span aria-hidden="true">←</span> Studio
          </Link>
          <RasaMark className="size-8" />
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl px-gutter py-6 pb-12 desk:py-10">
        <h1 className="text-h1 text-ink desk:text-h1-desk">Create a class</h1>
        <p className="mt-1 text-base text-mute">
          Save a draft anytime or submit for review so Rasa staff can publish it.
        </p>

        <form onSubmit={(e) => saveClass(true, e)} className="mt-6 space-y-4 rounded-r3 border border-line bg-card p-5 shadow-card desk:p-6">
          <div>
            <label htmlFor="class-title" className="block text-sm font-semibold text-ink">
              Class title
            </label>
            <input
              id="class-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Clay-pot fish ambul thiyal"
              className="mt-1.5 h-13 w-full rounded-r1 border border-line bg-sand px-4 text-base text-ink placeholder:text-mute"
            />
          </div>

          <div>
            <label htmlFor="class-desc" className="block text-sm font-semibold text-ink">
              What you will cook &amp; allergens
            </label>
            <textarea
              id="class-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the dish, ingredients, and allergen notes…"
              className="mt-1.5 w-full rounded-r1 border border-line bg-sand p-3 text-base text-ink placeholder:text-mute"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 desk:grid-cols-2">
            <div>
              <label htmlFor="class-price" className="block text-sm font-semibold text-ink">
                Price (USD)
              </label>
              <input
                id="class-price"
                type="number"
                min={5}
                max={200}
                value={priceUsd}
                onChange={(e) => setPriceUsd(Number(e.target.value))}
                className="mt-1.5 h-13 w-full rounded-r1 border border-line bg-sand px-4 text-base tabular-nums text-ink"
              />
            </div>

            <div>
              <label htmlFor="class-lang" className="block text-sm font-semibold text-ink">
                Spoken language
              </label>
              <select
                id="class-lang"
                value={spokenLang}
                onChange={(e) => setSpokenLang(e.target.value)}
                className="mt-1.5 h-13 w-full rounded-r1 border border-line bg-sand px-3 text-base text-ink"
              >
                <option value="si">Sinhala</option>
                <option value="ta">Tamil</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 desk:grid-cols-2">
            <div>
              <label htmlFor="class-start" className="block text-sm font-semibold text-ink">
                Start date &amp; time
              </label>
              <input
                id="class-start"
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="mt-1.5 h-13 w-full rounded-r1 border border-line bg-sand px-4 text-base text-ink"
              />
            </div>

            <div>
              <label htmlFor="class-duration" className="block text-sm font-semibold text-ink">
                Duration (minutes)
              </label>
              <input
                id="class-duration"
                type="number"
                min={30}
                max={240}
                step={15}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="mt-1.5 h-13 w-full rounded-r1 border border-line bg-sand px-4 text-base tabular-nums text-ink"
              />
            </div>
          </div>

          {error ? (
            <p role="alert" className="rounded-r1 bg-red-tint px-3.5 py-2.5 text-sm font-semibold text-alert">
              {error}
            </p>
          ) : null}

          <div className="flex flex-col gap-2.5 pt-2 desk:flex-row">
            <button
              type="button"
              disabled={busy}
              onClick={() => saveClass(false)}
              className="inline-flex h-13 flex-1 items-center justify-center rounded-btn border border-line bg-card px-5 text-base font-semibold text-ink hover:bg-chip disabled:opacity-60"
            >
              Save draft
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-13 flex-1 items-center justify-center rounded-btn bg-leaf px-5 text-base font-semibold text-on-dark hover:bg-leaf-deep disabled:opacity-60"
            >
              {busy ? "Submitting…" : "Submit for review"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
