"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CheckIcon, ChefHatIcon, UserIcon } from "@/components/layout/icons";
import { CAPTION_LANGUAGES } from "@/content/languages";
import { becomeCookAction, mockUserSessionAction } from "@/lib/actions/auth";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { safeNextPath } from "@/lib/supabase/config";
import { friendlyAuthError } from "@/lib/supabase/errors";
import { evaluatePassword, isPasswordValid } from "@/lib/supabase/password";
import { useLang, useMessages } from "@/lib/i18n/client";

type SignupFormProps = {
  initialWants: "learn" | "teach";
  nextPath: string;
  completeOAuth: boolean;
  supabaseReady: boolean;
};

export function SignupForm({
  initialWants,
  nextPath,
  completeOAuth,
  supabaseReady,
}: SignupFormProps) {
  const messages = useMessages();
  const t = messages.auth.signup;
  const login = messages.auth.login;
  const uiLang = useLang();
  const router = useRouter();
  const safeNext = safeNextPath(nextPath, "/");

  const [wants, setWants] = useState<"learn" | "teach">(initialWants);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  // Captions start in the interface language; people can pick another.
  const [lang, setLang] = useState<string>(uiLang);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const passwordRules = evaluatePassword(password);
  const passwordOk = isPasswordValid(password);

  async function handleCompleteOAuth() {
    setBusy(true);
    setError(null);
    if (wants === "teach") {
      const res = await becomeCookAction("/studio");
      if (!res.ok) {
        setError(res.error ?? t.setupFailed);
        setBusy(false);
      }
      return;
    }
    router.push(safeNext);
    router.refresh();
  }

  async function handleOAuth(provider: "google" | "apple") {
    setError(null);
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setBusy(true);
      await mockUserSessionAction({
        role: wants === "teach" ? "cook" : "learner",
        name: fullName.trim() || undefined,
        city: city.trim() || undefined,
        lang,
      });
      router.push(wants === "teach" ? "/studio" : safeNext);
      router.refresh();
      return;
    }

    setBusy(true);
    const destination = wants === "teach" ? "/studio" : safeNext;
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(destination)}`;
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo },
    });
    if (oauthErr) {
      setError(friendlyAuthError(oauthErr.message, messages.authErrors));
      setBusy(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError(t.enterName);
      return;
    }
    if (!email.trim()) {
      setError(t.enterEmail);
      return;
    }
    if (!passwordOk) {
      setError(t.passwordRules);
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setBusy(true);
      const res = await mockUserSessionAction({
        role: wants === "teach" ? "cook" : "learner",
        name: fullName.trim(),
        city: city.trim(),
        lang,
      });
      if (!res.ok) {
        setError(res.error ?? t.failed);
        setBusy(false);
        return;
      }
      const verifyParams = new URLSearchParams({
        email: email.trim(),
        wants,
        name: fullName.trim(),
      });
      if (safeNext !== "/") verifyParams.set("next", safeNext);
      router.push(`/verify?${verifyParams.toString()}`);
      return;
    }

    setBusy(true);
    const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          wants,
          lang,
          city: city.trim(),
        },
      },
    });

    if (signUpErr) {
      setError(friendlyAuthError(signUpErr.message, messages.authErrors));
      setBusy(false);
      return;
    }

    if (signUpData.session) {
      router.push(safeNext);
      router.refresh();
      return;
    }

    const verifyParams = new URLSearchParams({
      email: email.trim(),
      wants,
      name: fullName.trim(),
    });
    if (safeNext !== "/") verifyParams.set("next", safeNext);
    router.push(`/verify?${verifyParams.toString()}`);
  }

  const roleCards = (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold text-ink">{t.howUse}</legend>
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          aria-pressed={wants === "learn"}
          onClick={() => setWants("learn")}
          className={`flex min-h-20 flex-col items-start gap-1.5 rounded-r2 border p-3.5 text-start transition-colors duration-150 ${
            wants === "learn"
              ? "border-leaf bg-card ring-2 ring-leaf"
              : "border-line bg-card hover:border-mute"
          }`}
        >
          <UserIcon className={`size-5 ${wants === "learn" ? "text-leaf" : "text-mute"}`} />
          <span className="text-base font-semibold text-ink">{t.learnTitle}</span>
          <span className="text-cap text-mute">{t.learnBody}</span>
        </button>

        <button
          type="button"
          aria-pressed={wants === "teach"}
          onClick={() => setWants("teach")}
          className={`flex min-h-20 flex-col items-start gap-1.5 rounded-r2 border p-3.5 text-start transition-colors duration-150 ${
            wants === "teach"
              ? "border-leaf bg-card ring-2 ring-leaf"
              : "border-line bg-card hover:border-mute"
          }`}
        >
          <ChefHatIcon className={`size-5 ${wants === "teach" ? "text-leaf" : "text-mute"}`} />
          <span className="text-base font-semibold text-ink">{t.teachTitle}</span>
          <span className="text-cap text-mute">{t.teachBody}</span>
        </button>
      </div>
    </fieldset>
  );

  // Short step after Google/Apple OAuth for new users (PDF p.9)
  if (completeOAuth) {
    return (
      <div className="space-y-5">
        {roleCards}
        {error ? (
          <p role="alert" className="rounded-r1 bg-red-tint px-3.5 py-2.5 text-sm font-semibold text-alert">
            {error}
          </p>
        ) : null}
        <button
          type="button"
          disabled={busy}
          onClick={handleCompleteOAuth}
          className="inline-flex h-13 w-full items-center justify-center rounded-btn bg-leaf px-6 text-base font-semibold text-on-dark transition-colors duration-150 hover:bg-leaf-deep disabled:opacity-60"
        >
          {busy ? t.saving : wants === "teach" ? t.continueStudio : t.startExploring}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {!supabaseReady ? (
        <div role="note" className="rounded-r2 border border-note-line bg-note p-3.5 text-sm text-note-ink">
          {t.previewNote}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => handleOAuth("google")}
          className="inline-flex h-13 items-center justify-center gap-2 rounded-btn border border-line bg-card px-4 text-base font-semibold text-ink transition-colors duration-150 hover:bg-chip disabled:opacity-60"
        >
          <svg viewBox="0 0 24 24" className="size-5 shrink-0" aria-hidden="true">
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.17v2.98h5.27c-.23 1.38-1.58 4.04-5.27 4.04-3.17 0-5.76-2.63-5.76-5.87s2.59-5.87 5.76-5.87c1.81 0 3.02.77 3.71 1.44l2.53-2.44C16.81 3.86 14.7 3 12.18 3 7.1 3 3 7.13 3 12.25s4.1 9.25 9.18 9.25c5.3 0 8.82-3.73 8.82-8.98 0-.6-.07-1.06-.15-1.42Z"
            />
          </svg>
          Google
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => handleOAuth("apple")}
          className="inline-flex h-13 items-center justify-center gap-2 rounded-btn border border-line bg-card px-4 text-base font-semibold text-ink transition-colors duration-150 hover:bg-chip disabled:opacity-60"
        >
          <svg viewBox="0 0 24 24" className="size-5 shrink-0" aria-hidden="true">
            <path
              fill="currentColor"
              d="M16.36 12.83c.02 2.27 1.99 3.02 2.01 3.03-.02.05-.31 1.07-1.03 2.12-.62.91-1.27 1.81-2.29 1.83-1 .02-1.32-.59-2.46-.59s-1.5.57-2.45.61c-.98.04-1.73-.98-2.36-1.89-1.28-1.85-2.26-5.23-.95-7.51.65-1.13 1.82-1.85 3.09-1.87.96-.02 1.87.65 2.46.65.58 0 1.69-.8 2.85-.68.49.02 1.85.2 2.72 1.48-.07.04-1.62.95-1.6 2.82Zm-1.88-5.48c.52-.63.87-1.51.78-2.39-.75.03-1.66.5-2.19 1.13-.48.55-.9 1.45-.79 2.31.84.07 1.69-.43 2.2-1.05Z"
            />
          </svg>
          Apple
        </button>
      </div>

      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-line" />
        <span className="text-cap text-mute">{t.orEmail}</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {roleCards}

        <div>
          <label htmlFor="signup-name" className="block text-sm font-semibold text-ink">
            {t.fullName}
          </label>
          <input
            id="signup-name"
            type="text"
            autoComplete="name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={t.namePlaceholder}
            className="mt-1.5 h-13 w-full rounded-r1 border border-line bg-card px-4 text-base text-ink placeholder:text-mute"
          />
        </div>

        <div>
          <label htmlFor="signup-email" className="block text-sm font-semibold text-ink">
            {login.email}
          </label>
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={login.emailPlaceholder}
            className="mt-1.5 h-13 w-full rounded-r1 border border-line bg-card px-4 text-base text-ink placeholder:text-mute"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 desk:grid-cols-2">
          <div>
            <label htmlFor="signup-lang" className="block text-sm font-semibold text-ink">
              {t.captionLanguage}
            </label>
            <select
              id="signup-lang"
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="mt-1.5 h-13 w-full rounded-r1 border border-line bg-card px-3 text-base text-ink"
            >
              {CAPTION_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="signup-city" className="block text-sm font-semibold text-ink">
              {t.city} <span className="font-normal text-mute">{t.optional}</span>
            </label>
            <input
              id="signup-city"
              type="text"
              autoComplete="address-level2"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder={wants === "teach" ? t.cityTeach : t.cityLearn}
              className="mt-1.5 h-13 w-full rounded-r1 border border-line bg-card px-4 text-base text-ink placeholder:text-mute"
            />
          </div>
        </div>

        <div>
          <label htmlFor="signup-password" className="block text-sm font-semibold text-ink">
            {login.password}
          </label>
          <div className="relative mt-1.5">
            <input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.passwordPlaceholder}
              className="h-13 w-full rounded-r1 border border-line bg-card ps-4 pe-16 text-base text-ink placeholder:text-mute"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute end-2 top-1/2 inline-flex h-9 -translate-y-1/2 items-center rounded-r1 px-2.5 text-sm font-semibold text-mute hover:text-ink"
            >
              {showPassword ? login.hide : login.show}
            </button>
          </div>

          <ul aria-label={t.passwordRulesLabel} className="mt-2.5 space-y-1.5">
            {passwordRules.map((rule) => (
              <li
                key={rule.id}
                className={`flex items-center gap-2 text-cap ${
                  rule.met ? "font-semibold text-leaf-done" : "text-mute"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`inline-flex size-4.5 items-center justify-center rounded-full border ${
                    rule.met ? "border-leaf-done bg-leaf-done text-on-dark" : "border-line bg-card"
                  }`}
                >
                  {rule.met ? <CheckIcon className="size-3" /> : null}
                </span>
                <span>{messages.passwordRules[rule.id]}</span>
              </li>
            ))}
          </ul>
        </div>

        {error ? (
          <p role="alert" className="rounded-r1 bg-red-tint px-3.5 py-2.5 text-sm font-semibold text-alert">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-13 w-full items-center justify-center rounded-btn bg-leaf px-6 text-base font-semibold text-on-dark transition-colors duration-150 hover:bg-leaf-deep disabled:opacity-60"
        >
          {busy ? t.creating : wants === "teach" ? t.createCook : t.createLearner}
        </button>
      </form>

      <p className="border-t border-line pt-4 text-sm text-mute">
        {t.haveAccount}{" "}
        <Link href="/login" className="font-semibold text-leaf underline underline-offset-2 hover:no-underline">
          {t.logIn}
        </Link>
      </p>
    </div>
  );
}
