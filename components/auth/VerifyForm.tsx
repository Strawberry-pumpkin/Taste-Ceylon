"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { safeNextPath } from "@/lib/supabase/config";
import { friendlyAuthError } from "@/lib/supabase/errors";
import { useMessages } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/format";
import { rich } from "@/lib/i18n/rich";

type VerifyFormProps = {
  email: string;
  wants: "learn" | "teach";
  name: string;
  nextPath: string;
  supabaseReady: boolean;
};

export function VerifyForm({
  email,
  wants,
  name,
  nextPath,
  supabaseReady,
}: VerifyFormProps) {
  const messages = useMessages();
  const t = messages.auth.verify;
  const router = useRouter();
  const safeNext = safeNextPath(nextPath, "/");
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);

  const token = digits.join("");
  const firstName = name.trim().split(/\s+/)[0] || t.friend;

  function handleDigitChange(index: number, raw: string) {
    const clean = raw.replace(/\D/g, "");
    if (!clean) {
      setDigits((prev) => prev.map((d, i) => (i === index ? "" : d)));
      return;
    }

    const next = [...digits];
    if (clean.length === 1) {
      next[index] = clean;
      setDigits(next);
      if (index < 5) inputsRef.current[index + 1]?.focus();
      return;
    }

    // Handle multi-digit paste or autofill into a single box
    for (let i = 0; i < 6 && index + i < 6; i++) {
      next[index + i] = clean[i] ?? "";
    }
    setDigits(next);
    const focusIndex = Math.min(5, index + clean.length);
    inputsRef.current[focusIndex]?.focus();
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const text = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!text) return;
    event.preventDefault();
    const next = Array.from({ length: 6 }, (_, i) => text[i] ?? "");
    setDigits(next);
    inputsRef.current[Math.min(5, text.length)]?.focus();
  }

  async function handleResend() {
    setError(null);
    setNotice(null);
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setNotice(t.previewResend);
      return;
    }
    if (!email) {
      setError(t.missingEmail);
      return;
    }
    setResending(true);
    const { error: resendErr } = await supabase.auth.resend({
      type: "signup",
      email,
    });
    setResending(false);
    if (resendErr) {
      setError(friendlyAuthError(resendErr.message, messages.authErrors));
      return;
    }
    setNotice(t.resent);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (token.length !== 6) {
      setError(t.enterAll);
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (supabase) {
      if (!email) {
        setError(t.missingEmail);
        return;
      }
      setBusy(true);
      const { error: verifyErr } = await supabase.auth.verifyOtp({
        email,
        token,
        type: "email",
      });
      if (verifyErr) {
        setError(friendlyAuthError(verifyErr.message, messages.authErrors));
        setBusy(false);
        return;
      }
    }

    if (wants === "teach") {
      router.push("/studio?onboarding=1");
    } else if (safeNext !== "/") {
      router.push(safeNext);
    } else {
      router.push(`/?welcome=${encodeURIComponent(firstName)}`);
    }
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {!supabaseReady ? (
        <div role="note" className="rounded-r2 border border-note-line bg-note p-3.5 text-sm text-note-ink">
          {rich(t.previewNote, { b: (c) => <span className="font-semibold">{c}</span> })}
        </div>
      ) : null}

      <div>
        <span className="block text-sm font-semibold text-ink">{t.code}</span>
        <div className="mt-2 grid grid-cols-6 gap-2">
          {digits.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                inputsRef.current[index] = el;
              }}
              type="text"
              inputMode="numeric"
              autoComplete={index === 0 ? "one-time-code" : "off"}
              maxLength={6}
              aria-label={fill(t.digit, { number: index + 1 })}
              value={digit}
              onChange={(e) => handleDigitChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={handlePaste}
              className="h-13 w-full min-w-0 rounded-r1 border border-line bg-card text-center text-h2 tabular-nums text-ink"
            />
          ))}
        </div>
      </div>

      {error ? (
        <p role="alert" className="rounded-r1 bg-red-tint px-3.5 py-2.5 text-sm font-semibold text-alert">
          {error}
        </p>
      ) : null}

      {notice ? (
        <p role="status" className="rounded-r1 border border-line bg-card px-3.5 py-2.5 text-sm text-ink">
          {notice}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={busy}
        className="inline-flex h-13 w-full items-center justify-center rounded-btn bg-leaf px-6 text-base font-semibold text-on-dark transition-colors duration-150 hover:bg-leaf-deep disabled:opacity-60"
      >
        {busy ? t.checking : t.submit}
      </button>

      <div className="flex items-center justify-between pt-2 text-sm">
        <span className="text-mute">{t.noEmail}</span>
        <button
          type="button"
          disabled={resending}
          onClick={handleResend}
          className="min-h-11 font-semibold text-leaf underline underline-offset-2 hover:no-underline disabled:opacity-60"
        >
          {resending ? t.sending : t.resend}
        </button>
      </div>
    </form>
  );
}
