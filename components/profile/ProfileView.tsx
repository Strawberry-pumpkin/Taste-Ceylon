"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { ChefHatIcon } from "@/components/layout/icons";
import { CAPTION_LANGUAGES } from "@/content/languages";
import { RECIPES } from "@/content/recipes";
import { signOutAction } from "@/lib/actions/auth";
import { submitReportAction, updateProfileAction } from "@/lib/actions/profile";
import { formatPrice } from "@/lib/format";
import { useLang, useMessages } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/format";
import { PRO_CLASS_DISCOUNT, PRO_PRICE_USD, SCANS_PER_MONTH } from "@/lib/pricing";
import type { Session } from "@/lib/services/auth";
import type { ScanQuota } from "@/lib/services/dish-recognizer";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { friendlyAuthError } from "@/lib/supabase/errors";
import { evaluatePassword, isPasswordValid } from "@/lib/supabase/password";

type ProfileBooking = {
  id: string;
  classId: string;
  classTitle: string;
  startsAt: string;
  status: string;
  amountCents: number;
  isLive?: boolean;
};

type ProfileWarning = {
  id: string;
  summary: string;
  decidedAt: string | null;
};

type ProfileViewProps = {
  session: Session;
  /** Scans left this month; null when it couldn't be read. */
  scanQuota: ScanQuota | null;
  bookings: ProfileBooking[];
  savedSlugs: string[];
  warnings: ProfileWarning[];
  supabaseReady: boolean;
};

export function ProfileView({
  session,
  scanQuota,
  bookings,
  savedSlugs,
  warnings,
  supabaseReady,
}: ProfileViewProps) {
  const messages = useMessages();
  const t = messages.profile;
  const lang = useLang();
  const router = useRouter();
  const [fullName, setFullName] = useState(session.name);
  const [city, setCity] = useState(session.city ?? "");
  const [captionLang, setCaptionLang] = useState(session.captionLang ?? "en");
  const [avatarUrl, setAvatarUrl] = useState(session.avatarUrl ?? null);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState<string | null>(null);

  const [reportText, setReportText] = useState("");
  const [reportBusy, setReportBusy] = useState(false);

  const savedList = RECIPES.filter((r) => savedSlugs.includes(r.slug));
  const initials = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  async function handleSaveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotice(null);
    setError(null);
    setSaving(true);
    const res = await updateProfileAction({
      fullName,
      city,
      captionLang,
      avatarUrl,
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.error ?? t.saveFailed);
      return;
    }
    setNotice(t.saved);
    router.refresh();
  }

  async function handleAvatarChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setNotice(null);

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setNotice(t.avatarPreview);
      return;
    }

    setUploadingAvatar(true);
    const path = `${session.userId}.jpg`;
    const { error: uploadErr } = await supabase.storage
      .from("avatars")
      .upload(path, file, { upsert: true, contentType: file.type });

    if (uploadErr) {
      setUploadingAvatar(false);
      setError(t.avatarFailed);
      return;
    }

    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    setAvatarUrl(data.publicUrl);
    await updateProfileAction({
      fullName,
      city,
      captionLang,
      avatarUrl: data.publicUrl,
    });
    setUploadingAvatar(false);
    setNotice(t.avatarUpdated);
    router.refresh();
  }

  async function handleChangePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPwMsg(null);
    if (!isPasswordValid(newPassword)) {
      setPwMsg(t.passwordRulesUnmet);
      return;
    }
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setPwMsg(t.passwordPreview);
      return;
    }
    setPwBusy(true);
    const { error: pwErr } = await supabase.auth.updateUser({ password: newPassword });
    setPwBusy(false);
    if (pwErr) {
      setPwMsg(friendlyAuthError(pwErr.message, messages.authErrors));
      return;
    }
    setNewPassword("");
    setPwMsg(t.passwordUpdated);
  }

  async function handleReportSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!reportText.trim()) return;
    setReportBusy(true);
    const res = await submitReportAction({ type: "content", summary: reportText });
    setReportBusy(false);
    if (res.ok) {
      setReportText("");
      setNotice(t.reportSent);
    } else {
      setError(res.error ?? t.reportFailed);
    }
  }

  return (
    <main className="mx-auto w-full max-w-content min-w-0 flex-1 space-y-6 px-gutter py-6 pb-12 desk:py-10">
      {/* Header block */}
      <section className="shadow-card rounded-r3 border border-line bg-card p-5 desk:p-6">
        <div className="flex flex-col gap-4 desk:flex-row desk:items-center desk:justify-between">
          <div className="flex items-center gap-4">
            {avatarUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={avatarUrl}
                alt={fullName}
                className="size-16 shrink-0 rounded-full border border-line object-cover"
              />
            ) : (
              <span className="inline-flex size-16 shrink-0 items-center justify-center rounded-full bg-avatar text-h2 text-ink">
                {initials || "R"}
              </span>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-h1 text-ink">{fullName || t.fallbackTitle}</h1>
                <span className="inline-flex h-7 items-center rounded-tag bg-chip px-2.5 text-cap font-semibold text-ink">
                  {t.roles[session.role as keyof typeof t.roles] ?? session.role}
                </span>
              </div>
              <p className="truncate text-sm text-mute">
                {session.email ?? t.signedIn}
                {city ? ` · ${city}` : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {session.role === "cook" ? (
              <Link
                href="/studio"
                className="inline-flex h-11 items-center gap-2 rounded-btn bg-leaf px-4 text-sm font-semibold text-on-dark hover:bg-leaf-deep"
              >
                <ChefHatIcon className="size-4" />
                {t.openStudio}
              </Link>
            ) : null}
            <label className="inline-flex h-11 cursor-pointer items-center rounded-btn border border-line bg-sand px-4 text-sm font-semibold text-ink hover:bg-chip">
              {uploadingAvatar ? t.uploading : t.changePhoto}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarChange}
                className="sr-only"
              />
            </label>
          </div>
        </div>
      </section>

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

      {warnings.length > 0 ? (
        <section
          aria-label="Account warnings"
          className="shadow-card rounded-r2 border border-amber/40 bg-amber-tint p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-h2 text-ink">Account warnings</h2>
            <span className="rounded-tag bg-card px-2.5 py-0.5 text-cap font-semibold tabular-nums text-amber">
              {warnings.length}
            </span>
          </div>
          <p className="mt-1 text-sm text-mute">
            Please review these moderator notices to keep your account in good standing.
          </p>
          <ul className="mt-3 space-y-2">
            {warnings.map((w) => (
              <li
                key={w.id}
                className="rounded-r1 border border-line bg-card px-4 py-3"
              >
                <p className="text-sm font-semibold text-ink">{w.summary}</p>
                {w.decidedAt ? (
                  <p className="mt-0.5 text-cap text-mute">
                    Issued {new Date(w.decidedAt).toLocaleDateString()}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="grid gap-6 desk:grid-cols-2 desk:items-start">
        {/* Profile details & caption settings */}
        <section className="shadow-card rounded-r2 border border-line bg-card p-5">
          <h2 className="text-h2 text-ink">{t.detailsSettings}</h2>
          <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
            <div>
              <label htmlFor="profile-name" className="block text-sm font-semibold text-ink">
                {t.fullName}
              </label>
              <input
                id="profile-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 h-13 w-full rounded-r1 border border-line bg-sand px-4 text-base text-ink"
              />
            </div>

            <div>
              <label htmlFor="profile-city" className="block text-sm font-semibold text-ink">
                {t.city}
              </label>
              <input
                id="profile-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={t.cityPlaceholder}
                className="mt-1.5 h-13 w-full rounded-r1 border border-line bg-sand px-4 text-base text-ink placeholder:text-mute"
              />
            </div>

            <div>
              <label htmlFor="profile-lang" className="block text-sm font-semibold text-ink">
                {t.captionLanguage}
              </label>
              <select
                id="profile-lang"
                value={captionLang}
                onChange={(e) => setCaptionLang(e.target.value)}
                className="mt-1.5 h-13 w-full rounded-r1 border border-line bg-sand px-3 text-base text-ink"
              >
                {CAPTION_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            {session.email ? (
              <div>
                <span className="block text-sm font-semibold text-ink">{t.email}</span>
                <p className="mt-1 text-base text-mute">{session.email}</p>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-12 w-full items-center justify-center rounded-btn bg-leaf px-5 text-base font-semibold text-on-dark hover:bg-leaf-deep disabled:opacity-60"
            >
              {saving ? t.saving : t.saveChanges}
            </button>
          </form>

          <form onSubmit={handleChangePassword} className="mt-6 border-t border-line pt-5 space-y-3">
            <h3 className="text-base font-semibold text-ink">{t.changePassword}</h3>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={t.newPassword}
              aria-label={t.newPassword}
              className="h-13 w-full rounded-r1 border border-line bg-sand px-4 text-base text-ink placeholder:text-mute"
            />
            {newPassword ? (
              <p className="text-cap text-mute">
                {evaluatePassword(newPassword)
                  .map((r) => `${r.met ? "✓" : "○"} ${messages.passwordRules[r.id]}`)
                  .join(" · ")}
              </p>
            ) : null}
            {pwMsg ? <p className="text-sm font-semibold text-ink">{pwMsg}</p> : null}
            <button
              type="submit"
              disabled={pwBusy}
              className="inline-flex h-11 items-center rounded-btn border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-chip disabled:opacity-60"
            >
              {pwBusy ? t.updating : t.updatePassword}
            </button>
          </form>

          <form
            action={async () => {
              await signOutAction("/");
            }}
            className="mt-5 border-t border-line pt-4"
          >
            <button
              type="submit"
              className="inline-flex h-11 w-full items-center justify-center rounded-btn border border-line bg-sand px-4 text-sm font-semibold text-ink hover:bg-chip"
            >
              {t.signOut}
            </button>
          </form>
        </section>

        {/* My classes, Saved recipes, Help */}
        <div className="space-y-6">
          <PlanSection session={session} scanQuota={scanQuota} />

          <section id="my-classes" className="shadow-card rounded-r2 border border-line bg-card p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-h2 text-ink">{t.myClasses}</h2>
              <Link href="/classes" className="text-sm font-semibold text-leaf underline underline-offset-2">
                {t.browseClasses}
              </Link>
            </div>
            {bookings.length === 0 ? (
              <p className="mt-3 text-sm text-mute">{t.noBookings}</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {bookings.map((b) => (
                  <li key={b.id} className="rounded-r1 border border-line bg-sand p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-base font-semibold text-ink">{b.classTitle}</p>
                      {b.isLive ? (
                        <span className="inline-flex h-6 items-center gap-1.5 rounded-badge bg-alert px-2 text-cap font-semibold text-on-dark">
                          <span aria-hidden="true" className="size-1.5 rounded-full bg-on-dark" />
                          LIVE
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-sm text-mute">
                      {new Date(b.startsAt).toLocaleString(lang, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      · <span>{t.statuses[b.status as keyof typeof t.statuses] ?? b.status}</span>
                    </p>
                    <div className="mt-3">
                      <Link
                        href={`/live/${b.classId}`}
                        className="inline-flex h-11 items-center justify-center rounded-btn bg-cinnamon px-4 text-sm font-semibold text-on-dark hover:opacity-95"
                      >
                        {b.isLive ? "Join live class now" : "Join live class"}
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="shadow-card rounded-r2 border border-line bg-card p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-h2 text-ink">{t.savedRecipes}</h2>
              <Link href="/recipes" className="text-sm font-semibold text-leaf underline underline-offset-2">
                {t.allRecipes}
              </Link>
            </div>
            {savedList.length === 0 ? (
              <p className="mt-3 text-sm text-mute">{t.noSaved}</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {savedList.map((recipe) => (
                  <li key={recipe.slug}>
                    <Link
                      href={`/recipes/${recipe.slug}`}
                      className="flex items-center justify-between rounded-r1 border border-line bg-sand px-3.5 py-2.5 text-sm font-semibold text-ink hover:bg-chip"
                    >
                      <span>{recipe.name}</span>
                      <span className="font-si text-mute">{recipe.nameSi}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="shadow-card rounded-r2 border border-line bg-card p-5 space-y-4">
            <h2 className="text-h2 text-ink">{t.helpPolicies}</h2>
            <form onSubmit={handleReportSubmit} className="space-y-2.5">
              <label htmlFor="report-problem" className="block text-sm font-semibold text-ink">
                {t.reportProblem}
              </label>
              <textarea
                id="report-problem"
                rows={2}
                value={reportText}
                onChange={(e) => setReportText(e.target.value)}
                placeholder={t.reportPlaceholder}
                className="w-full rounded-r1 border border-line bg-sand p-3 text-base text-ink placeholder:text-mute"
              />
              <button
                type="submit"
                disabled={reportBusy || !reportText.trim()}
                className="inline-flex h-11 items-center rounded-btn border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-chip disabled:opacity-60"
              >
                {reportBusy ? t.sending : t.sendReport}
              </button>
            </form>

            <div className="flex flex-wrap gap-3 border-t border-line pt-3 text-sm">
              <Link href="/legal/refunds" className="font-semibold text-leaf underline underline-offset-2">
                {t.refundPolicy}
              </Link>
              <Link href="/legal/privacy" className="font-semibold text-leaf underline underline-offset-2">
                {t.privacy}
              </Link>
              <Link href="/staff/login" className="font-semibold text-mute underline underline-offset-2 hover:text-ink">
                {t.staffSignIn}
              </Link>
            </div>

            {!supabaseReady ? (
              <p className="text-cap text-mute">{t.previewMode}</p>
            ) : null}
          </section>
        </div>
      </div>
    </main>
  );
}

/** "Your plan": plan name, renewal, scans used this month, and the next step. */
function PlanSection({ session, scanQuota }: { session: Session; scanQuota: ScanQuota | null }) {
  const messages = useMessages();
  const t = messages.profile.plan;
  const lang = useLang();
  const plan = session.plan ?? "free";
  // A renewal failed: Pro ended straight away, and updating the card brings it back.
  const paymentFailed = plan === "free" && session.planStatus === "on_hold";
  const limit = scanQuota?.limit ?? SCANS_PER_MONTH[plan];
  const used = scanQuota ? Math.max(0, limit - scanQuota.remaining) : null;
  const discount = new Intl.NumberFormat(lang, { style: "percent" }).format(PRO_CLASS_DISCOUNT);
  const renews = session.planRenewsAt
    ? new Date(session.planRenewsAt).toLocaleDateString(lang, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

  return (
    <section
      id="plan"
      aria-labelledby="plan-title"
      className="shadow-card rounded-r2 border border-line bg-card p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="plan-title" className="text-h2 text-ink">
          {t.title}
        </h2>
        <span className="inline-flex h-7 items-center rounded-tag bg-chip px-2.5 text-cap font-semibold text-ink">
          {messages.plans.names[plan]}
        </span>
      </div>

      <p className="mt-2 text-sm text-mute">
        {fill(plan === "pro" ? t.proSummary : t.freeSummary, {
          price: formatPrice(PRO_PRICE_USD),
          freeScans: SCANS_PER_MONTH.free,
          proScans: SCANS_PER_MONTH.pro,
          discount,
        })}
        {plan === "pro" && renews
          ? ` ${fill(session.planCancelAtPeriodEnd ? t.ends : t.renews, { date: renews })}`
          : ""}
      </p>
      {paymentFailed ? (
        <p role="status" className="mt-2 text-sm text-alert">
          {t.paymentFailed}
        </p>
      ) : null}

      {used !== null ? (
        <div className="mt-4">
          <p className="flex justify-between gap-4 text-sm text-ink">
            <span>{t.scansThisMonth}</span>
            <span className="tabular-nums">{fill(t.usedOf, { used, limit })}</span>
          </p>
          {/* The figures above carry the value; the bar is decoration. */}
          <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-chip">
            <div
              className="h-full rounded-full bg-leaf-done"
              style={{ width: `${Math.min(100, (used / limit) * 100)}%` }}
            />
          </div>
          <p className="mt-2 text-cap text-mute">{t.scansReturn}</p>
        </div>
      ) : null}

      <div className="mt-4">
        {plan === "pro" || paymentFailed ? (
          // Dodo's billing page: change card (which also brings back an on-hold plan), invoices, cancel.
          <form method="post" action="/api/billing/portal">
            <button
              type="submit"
              className="inline-flex h-11 items-center rounded-btn border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-chip"
            >
              {paymentFailed ? t.updateCard : t.manage}
            </button>
          </form>
        ) : session.role !== "learner" ? null : (
          <Link
            href="/plans"
            className="inline-flex h-11 items-center rounded-btn bg-leaf px-4 text-sm font-semibold text-on-dark hover:bg-leaf-deep"
          >
            {t.seePro}
          </Link>
        )}
      </div>
    </section>
  );
}
