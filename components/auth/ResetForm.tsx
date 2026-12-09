"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CheckIcon } from "@/components/layout/icons";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { friendlyAuthError } from "@/lib/supabase/errors";
import { evaluatePassword, isPasswordValid } from "@/lib/supabase/password";
import { useMessages } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/format";
import { rich } from "@/lib/i18n/rich";

export function ResetRequestForm() {
  const messages = useMessages();
  const t = messages.auth.reset;
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError(t.enterEmail);
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setSent(true);
      return;
    }

    setBusy(true);
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset/new`,
    });
    setBusy(false);

    if (resetErr) {
      setError(friendlyAuthError(resetErr.message, messages.authErrors));
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <div className="space-y-4 rounded-r2 border border-line bg-card p-5 shadow-card">
        <h2 className="text-h2 text-ink">{t.inboxTitle}</h2>
        <p className="text-base text-mute">
          {rich(fill(t.inboxBody, { email }), {
            b: (c) => <span className="font-semibold text-ink">{c}</span>,
          })}
        </p>
        <Link
          href="/login"
          className="inline-flex h-11 w-full items-center justify-center rounded-btn border border-line bg-sand px-4 text-base font-semibold text-ink hover:bg-chip"
        >
          {t.back}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <label htmlFor="reset-email" className="block text-sm font-semibold text-ink">
          {messages.auth.login.email}
        </label>
        <input
          id="reset-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={messages.auth.login.emailPlaceholder}
          className="mt-1.5 h-13 w-full rounded-r1 border border-line bg-card px-4 text-base text-ink placeholder:text-mute"
        />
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
        {busy ? t.sendingLink : t.sendLink}
      </button>
    </form>
  );
}

export function NewPasswordForm() {
  const messages = useMessages();
  const t = messages.auth.reset;
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rules = evaluatePassword(password);
  const valid = isPasswordValid(password);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!valid) {
      setError(t.rulesUnmet);
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      router.push("/login");
      return;
    }

    setBusy(true);
    const { error: updateErr } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateErr) {
      setError(friendlyAuthError(updateErr.message, messages.authErrors));
      return;
    }

    router.push("/profile");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <label htmlFor="new-password" className="block text-sm font-semibold text-ink">
          {t.newPassword}
        </label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={t.newPlaceholder}
          className="mt-1.5 h-13 w-full rounded-r1 border border-line bg-card px-4 text-base text-ink placeholder:text-mute"
        />
        <ul aria-label={messages.auth.signup.passwordRulesLabel} className="mt-2.5 space-y-1.5">
          {rules.map((rule) => (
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
        {busy ? t.savingPassword : t.saveNew}
      </button>
    </form>
  );
}
