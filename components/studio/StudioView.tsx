"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { CheckIcon, ChefHatIcon, RasaMark } from "@/components/layout/icons";
import { signOutAction } from "@/lib/actions/auth";
import { updateCookOnboardingAction } from "@/lib/actions/profile";
import { formatMoney } from "@/lib/format";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

type StudioCookProfile = {
  bio: string;
  region: string;
  speciality: string;
  teachLangs: string[];
  idChecked: boolean;
  foodSafetyChecked: boolean;
  kitchenVideoChecked: boolean;
  trialDone: boolean;
  idDocPath: string | null;
  foodSafetyDocPath: string | null;
  kitchenVideoPath: string | null;
  reviewStatus: "pending" | "approved" | "changes" | "rejected";
  reviewNote: string | null;
};

type StudioClass = {
  id: string;
  title: string;
  priceCents: number;
  startsAt: string;
  reviewStatus: string;
  fixNote: string | null;
  isLive?: boolean;
};

type StudioViewProps = {
  userId: string;
  cookName: string;
  cookProfile: StudioCookProfile;
  classes: StudioClass[];
  earningsUsd: number;
};

export function StudioView({
  userId,
  cookName,
  cookProfile,
  classes,
  earningsUsd,
}: StudioViewProps) {
  const router = useRouter();
  const [bio, setBio] = useState(cookProfile.bio);
  const [region, setRegion] = useState(cookProfile.region || "West");
  const [speciality, setSpeciality] = useState(cookProfile.speciality);
  const [teachLangs, setTeachLangs] = useState(cookProfile.teachLangs.join(", "));
  const [idDocPath, setIdDocPath] = useState(cookProfile.idDocPath);
  const [foodDocPath, setFoodDocPath] = useState(cookProfile.foodSafetyDocPath);
  const [videoPath, setVideoPath] = useState(cookProfile.kitchenVideoPath);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Refresh JWT once approved (PDF p.7)
  useEffect(() => {
    if (cookProfile.reviewStatus === "approved") {
      const supabase = createBrowserSupabaseClient();
      void supabase?.auth.refreshSession();
    }
  }, [cookProfile.reviewStatus]);

  async function handleDocUpload(
    kind: "id" | "food" | "video",
    e: ChangeEvent<HTMLInputElement>,
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setNotice(null);

    const supabase = createBrowserSupabaseClient();
    const path = `${userId}/${kind}-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

    if (!supabase) {
      if (kind === "id") setIdDocPath(path);
      if (kind === "food") setFoodDocPath(path);
      if (kind === "video") setVideoPath(path);
      setNotice("Preview mode: document path recorded. Connect Supabase Storage to upload files.");
      return;
    }

    setUploading(kind);
    const { error: upErr } = await supabase.storage
      .from("cook-docs")
      .upload(path, file, { upsert: true });
    setUploading(null);

    if (upErr) {
      setError("Could not upload document. Check file size and try again.");
      return;
    }

    if (kind === "id") setIdDocPath(path);
    if (kind === "food") setFoodDocPath(path);
    if (kind === "video") setVideoPath(path);

    await updateCookOnboardingAction({
      bio,
      region,
      speciality,
      teachLangs: teachLangs
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
      idDocPath: kind === "id" ? path : idDocPath,
      foodSafetyDocPath: kind === "food" ? path : foodDocPath,
      kitchenVideoPath: kind === "video" ? path : videoPath,
    });
    setNotice("Document uploaded and ready for staff review.");
    router.refresh();
  }

  async function handleSaveDetails(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);

    const res = await updateCookOnboardingAction({
      bio,
      region,
      speciality,
      teachLangs: teachLangs
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
      idDocPath,
      foodSafetyDocPath: foodDocPath,
      kitchenVideoPath: videoPath,
    });
    setSaving(false);

    if (!res.ok) {
      setError(res.error ?? "Could not save cook profile.");
      return;
    }
    setNotice("Cook profile saved.");
    router.refresh();
  }

  const isApproved = cookProfile.reviewStatus === "approved";

  const checks = [
    { label: "ID uploaded & checked", done: cookProfile.idChecked || Boolean(idDocPath) },
    {
      label: "Food-safety certificate",
      done: cookProfile.foodSafetyChecked || Boolean(foodDocPath),
    },
    {
      label: "Kitchen walkthrough video",
      done: cookProfile.kitchenVideoChecked || Boolean(videoPath),
    },
    { label: "Trial class with Rasa", done: cookProfile.trialDone },
  ];

  return (
    <div className="min-h-dvh flex-1 bg-sand">
      <header className="glass-header sticky top-0 z-30 border-b border-line px-gutter pb-3 pt-[calc(env(safe-area-inset-top)+12px)]">
        <div className="mx-auto flex max-w-content items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2.5 rounded-full">
            <RasaMark className="size-8" />
            <span className="text-h2 text-ink">Chef studio</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/profile"
              className="inline-flex h-11 items-center rounded-full border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-chip"
            >
              Profile
            </Link>
            <form action={async () => { await signOutAction("/"); }}>
              <button
                type="submit"
                className="inline-flex h-11 items-center rounded-full border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-chip"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-content min-w-0 space-y-6 px-gutter py-6 pb-12 desk:py-8">
        <div>
          <span className="inline-flex h-7 items-center gap-1.5 rounded-tag bg-chip px-2.5 text-cap font-semibold text-ink">
            <ChefHatIcon className="size-4" />
            {cookName}
          </span>
          <h1 className="mt-2 text-h1 text-ink desk:text-h1-desk">
            {isApproved ? "Your kitchen studio" : "Finish your cook onboarding"}
          </h1>
          <p className="mt-1 text-base text-mute">
            {isApproved
              ? "Manage upcoming classes, go live, and track your 85% cook payout."
              : "Upload your ID and food-safety certificate so our team can approve your profile."}
          </p>
        </div>

        {notice ? (
          <p role="status" className="rounded-r1 border border-line bg-card px-4 py-3 text-sm font-semibold text-leaf-done">
            {notice}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="rounded-r1 bg-red-tint px-4 py-3 text-sm font-semibold text-alert">
            {error}
          </p>
        ) : null}

        {!isApproved ? (
          <section className="shadow-card rounded-r3 border border-line bg-card p-5 desk:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-h2 text-ink">Onboarding checklist</h2>
              <span
                className={`inline-flex h-7 items-center rounded-tag px-2.5 text-cap font-semibold capitalize ${
                  cookProfile.reviewStatus === "rejected"
                    ? "bg-red-tint text-alert"
                    : "bg-amber-tint text-amber"
                }`}
              >
                {cookProfile.reviewStatus === "changes"
                  ? "Changes requested"
                  : cookProfile.reviewStatus}
              </span>
            </div>

            {cookProfile.reviewNote ? (
              <div className="rounded-r2 border border-note-line bg-note p-3.5 text-sm text-note-ink">
                <p className="font-semibold">Staff note</p>
                <p className="mt-0.5">{cookProfile.reviewNote}</p>
              </div>
            ) : null}

            <ul className="grid gap-3 desk:grid-cols-2">
              {checks.map((chk) => (
                <li
                  key={chk.label}
                  className={`flex items-center gap-3 rounded-r2 border p-3.5 text-base ${
                    chk.done
                      ? "border-leaf-done/30 bg-sand font-semibold text-leaf-done"
                      : "border-line bg-sand text-ink"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-flex size-6 shrink-0 items-center justify-center rounded-tag ${
                      chk.done ? "bg-leaf-done text-on-dark" : "border border-line bg-card"
                    }`}
                  >
                    {chk.done ? <CheckIcon className="size-4" /> : null}
                  </span>
                  <span>{chk.label}</span>
                </li>
              ))}
            </ul>

            <div className="grid gap-3 desk:grid-cols-3">
              <label className="flex h-13 cursor-pointer items-center justify-center rounded-btn border border-line bg-sand px-4 text-sm font-semibold text-ink hover:bg-chip">
                {uploading === "id" ? "Uploading ID…" : idDocPath ? "Replace ID" : "Upload ID"}
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => handleDocUpload("id", e)}
                  className="sr-only"
                />
              </label>

              <label className="flex h-13 cursor-pointer items-center justify-center rounded-btn border border-line bg-sand px-4 text-sm font-semibold text-ink hover:bg-chip">
                {uploading === "food"
                  ? "Uploading certificate…"
                  : foodDocPath
                    ? "Replace food-safety cert"
                    : "Upload food-safety cert"}
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => handleDocUpload("food", e)}
                  className="sr-only"
                />
              </label>

              <label className="flex h-13 cursor-pointer items-center justify-center rounded-btn border border-line bg-sand px-4 text-sm font-semibold text-ink hover:bg-chip">
                {uploading === "video"
                  ? "Uploading video…"
                  : videoPath
                    ? "Replace kitchen video"
                    : "Upload kitchen video"}
                <input
                  type="file"
                  accept="video/*,image/*"
                  onChange={(e) => handleDocUpload("video", e)}
                  className="sr-only"
                />
              </label>
            </div>
          </section>
        ) : (
          <section className="shadow-card rounded-r3 border border-line bg-card p-5 desk:p-6">
            <div className="flex flex-col gap-4 desk:flex-row desk:items-center desk:justify-between">
              <div>
                <p className="text-cap font-semibold text-mute">Your earnings (85% share)</p>
                <p className="mt-1 text-h1 tabular-nums text-ink">{formatMoney(earningsUsd)}</p>
              </div>
              <Link
                href="/studio/new"
                className="inline-flex h-13 items-center justify-center rounded-btn bg-leaf px-6 text-base font-semibold text-on-dark hover:bg-leaf-deep"
              >
                Create a class
              </Link>
            </div>
          </section>
        )}

        <div className="grid gap-6 desk:grid-cols-2 desk:items-start">
          {/* Cook public details */}
          <section className="shadow-card rounded-r2 border border-line bg-card p-5">
            <h2 className="text-h2 text-ink">Cook profile details</h2>
            <form onSubmit={handleSaveDetails} className="mt-4 space-y-4">
              <div>
                <label htmlFor="cook-region" className="block text-sm font-semibold text-ink">
                  Sri Lankan region
                </label>
                <select
                  id="cook-region"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="mt-1.5 h-13 w-full rounded-r1 border border-line bg-sand px-3 text-base text-ink"
                >
                  <option value="West">West (Colombo / Negombo)</option>
                  <option value="Central">Central (Kandy / Matale)</option>
                  <option value="South">South (Galle / Matara)</option>
                  <option value="North">North (Jaffna)</option>
                  <option value="East">East (Batticaloa / Trincomalee)</option>
                </select>
              </div>

              <div>
                <label htmlFor="cook-speciality" className="block text-sm font-semibold text-ink">
                  Speciality
                </label>
                <input
                  id="cook-speciality"
                  type="text"
                  value={speciality}
                  onChange={(e) => setSpeciality(e.target.value)}
                  placeholder="Hoppers, clay-pot curries, festival sweets"
                  className="mt-1.5 h-13 w-full rounded-r1 border border-line bg-sand px-4 text-base text-ink placeholder:text-mute"
                />
              </div>

              <div>
                <label htmlFor="cook-langs" className="block text-sm font-semibold text-ink">
                  Teaching languages (comma-separated codes)
                </label>
                <input
                  id="cook-langs"
                  type="text"
                  value={teachLangs}
                  onChange={(e) => setTeachLangs(e.target.value)}
                  placeholder="si, en"
                  className="mt-1.5 h-13 w-full rounded-r1 border border-line bg-sand px-4 text-base text-ink"
                />
              </div>

              <div>
                <label htmlFor="cook-bio" className="block text-sm font-semibold text-ink">
                  Short bio
                </label>
                <textarea
                  id="cook-bio"
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell learners where you learned to cook and what your kitchen is like."
                  className="mt-1.5 w-full rounded-r1 border border-line bg-sand p-3 text-base text-ink placeholder:text-mute"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-12 w-full items-center justify-center rounded-btn bg-leaf px-5 text-base font-semibold text-on-dark hover:bg-leaf-deep disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save cook profile"}
              </button>
            </form>
          </section>

          {/* Classes list */}
          <section className="shadow-card rounded-r2 border border-line bg-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-h2 text-ink">Your classes</h2>
              <Link href="/studio/new" className="text-sm font-semibold text-leaf underline underline-offset-2">
                New class
              </Link>
            </div>

            {classes.length === 0 ? (
              <p className="text-sm text-mute">
                No classes created yet. Submit a class for review once you are ready.
              </p>
            ) : (
              <ul className="space-y-3">
                {classes.map((cls) => {
                  const canGoLive =
                    cls.reviewStatus === "published" ||
                    cls.reviewStatus === "approved" ||
                    cls.isLive;
                  return (
                    <li key={cls.id} className="rounded-r2 border border-line bg-sand p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex h-6 items-center rounded-tag bg-card px-2 text-cap font-semibold capitalize text-ink">
                            {cls.reviewStatus.replace("_", " ")}
                          </span>
                          {cls.isLive ? (
                            <span className="inline-flex h-6 items-center gap-1.5 rounded-badge bg-alert px-2 text-cap font-semibold text-on-dark">
                              <span aria-hidden="true" className="size-1.5 rounded-full bg-on-dark" />
                              LIVE
                            </span>
                          ) : null}
                        </div>
                        <span className="text-sm font-bold tabular-nums text-ink">
                          {formatMoney(Math.round(cls.priceCents / 100))}
                        </span>
                      </div>
                      <p className="mt-2 text-base font-semibold text-ink">{cls.title}</p>
                      <p className="text-sm text-mute">
                        {new Date(cls.startsAt).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                      {cls.fixNote ? (
                        <p className="mt-2 rounded-r1 bg-note px-3 py-2 text-sm text-note-ink">
                          Fix note: {cls.fixNote}
                        </p>
                      ) : null}
                      {canGoLive ? (
                        <div className="mt-3">
                          <Link
                            href={`/studio/live/${cls.id}`}
                            className="inline-flex h-11 items-center justify-center rounded-btn bg-leaf px-4 text-sm font-semibold text-on-dark hover:bg-leaf-deep"
                          >
                            {cls.isLive ? "Return to live class" : "Go live"}
                          </Link>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
