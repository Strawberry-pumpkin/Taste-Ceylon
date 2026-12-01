"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CheckIcon } from "@/components/layout/icons";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { friendlyAuthError } from "@/lib/supabase/errors";
import { evaluatePassword, isPasswordValid } from "@/lib/supabase/password";

export function ResetRequestForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError("Enter your email address.");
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
      setError(friendlyAuthError(resetErr.message));
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <div className="space-y-4 rounded-r2 border border-line bg-card p-5 shadow-card">
        <h2 className="text-h2 text-ink">Check your inbox</h2>
        <p className="text-base text-mute">
          If an account exists for <span className="font-semibold text-ink">{email}</span>, we sent a password reset link.
        </p>
        <Link
          href="/login"
          className="inline-flex h-11 w-full items-center justify-center rounded-btn border border-line bg-sand px-4 text-base font-semibold text-ink hover:bg-chip"
        >
          Back to log in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <label htmlFor="reset-email" className="block text-sm font-semibold text-ink">
          Email address
        </label>
        <input
          id="reset-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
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
        {busy ? "Sending link…" : "Send reset link"}
      </button>
    </form>
  );
}

export function NewPasswordForm() {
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
      setError("Make sure your new password meets all three rules below.");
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
      setError(friendlyAuthError(updateErr.message));
      return;
    }

    router.push("/profile");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <label htmlFor="new-password" className="block text-sm font-semibold text-ink">
          New password
        </label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Choose a new password"
          className="mt-1.5 h-13 w-full rounded-r1 border border-line bg-card px-4 text-base text-ink placeholder:text-mute"
        />
        <ul aria-label="Password rules" className="mt-2.5 space-y-1.5">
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
              <span>{rule.label}</span>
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
        {busy ? "Saving password…" : "Save new password"}
      </button>
    </form>
  );
}
