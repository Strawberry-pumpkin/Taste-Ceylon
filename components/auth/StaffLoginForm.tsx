"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { mockStaffSessionAction, validateStaffEmailAction } from "@/lib/actions/auth";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { isStaffEmail, STAFF_EMAIL_DOMAIN } from "@/lib/supabase/config";
import { friendlyAuthError } from "@/lib/supabase/errors";

type StaffStep =
  | { stage: "credentials" }
  | { stage: "enroll"; factorId: string; qrCode: string; secret: string }
  | { stage: "verify"; factorId: string };

type StaffLoginFormProps = {
  supabaseReady: boolean;
};

/**
 * Staff / Admin two-step sign-in (PDF p.8):
 * 1. Work email (@rasa.example only, checked on form + server) and password.
 * 2. TOTP authenticator code (enroll QR code on first sign-in, challenge + verify thereafter) -> aal2.
 */
export function StaffLoginForm({ supabaseReady }: StaffLoginFormProps) {
  const router = useRouter();
  const [step, setStep] = useState<StaffStep>({ stage: "credentials" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!isStaffEmail(email)) {
      setError(`Work email must end with ${STAFF_EMAIL_DOMAIN}.`);
      return;
    }
    if (!password) {
      setError("Enter your password.");
      return;
    }

    setBusy(true);
    // Server-side domain verification
    const domainCheck = await validateStaffEmailAction(email);
    if (!domainCheck.ok) {
      setError(domainCheck.error ?? "Invalid staff email.");
      setBusy(false);
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      // Local preview mode: proceed straight to step 2 (TOTP challenge)
      setBusy(false);
      setStep({ stage: "verify", factorId: "mock-totp" });
      return;
    }

    const { error: signInErr } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (signInErr) {
      setError(friendlyAuthError(signInErr.message));
      setBusy(false);
      return;
    }

    // Check existing TOTP factors
    const { data: factorsData, error: listErr } = await supabase.auth.mfa.listFactors();
    if (listErr) {
      setError(friendlyAuthError(listErr.message));
      setBusy(false);
      return;
    }

    const verifiedTotp = factorsData.totp.find(
      (f: { id: string; status: string }) => f.status === "verified",
    );
    if (verifiedTotp) {
      setBusy(false);
      setStep({ stage: "verify", factorId: verifiedTotp.id });
      return;
    }

    // First time: enroll a TOTP factor and show QR code
    const { data: enrollData, error: enrollErr } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "Rasa Staff Authenticator",
    });
    setBusy(false);

    if (enrollErr || !enrollData) {
      setError(friendlyAuthError(enrollErr?.message));
      return;
    }

    setStep({
      stage: "enroll",
      factorId: enrollData.id,
      qrCode: enrollData.totp.qr_code,
      secret: enrollData.totp.secret,
    });
  }

  async function handleTotpVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const cleanCode = code.replace(/\s+/g, "");
    if (!/^\d{6}$/.test(cleanCode)) {
      setError("Enter the 6-digit code from your authenticator app.");
      return;
    }

    setBusy(true);
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      const res = await mockStaffSessionAction({ email, code: cleanCode });
      if (!res.ok) {
        setError(res.error ?? "Verification failed.");
        setBusy(false);
        return;
      }
      router.push("/admin");
      router.refresh();
      return;
    }

    if (step.stage === "credentials") return;

    const { data: challengeData, error: challengeErr } = await supabase.auth.mfa.challenge({
      factorId: step.factorId,
    });
    if (challengeErr || !challengeData) {
      setError(friendlyAuthError(challengeErr?.message));
      setBusy(false);
      return;
    }

    const { error: verifyErr } = await supabase.auth.mfa.verify({
      factorId: step.factorId,
      challengeId: challengeData.id,
      code: cleanCode,
    });
    if (verifyErr) {
      setError(friendlyAuthError(verifyErr.message));
      setBusy(false);
      return;
    }

    await supabase.auth.refreshSession();
    router.push("/admin");
    router.refresh();
  }

  if (step.stage === "enroll" || step.stage === "verify") {
    return (
      <form onSubmit={handleTotpVerify} noValidate className="space-y-5">
        <div className="rounded-r2 border border-line bg-card p-5 shadow-card">
          <p className="text-cap font-semibold text-leaf">Step 2 of 2 · Two-factor check (aal2)</p>
          <h2 className="mt-1 text-h2 text-ink">
            {step.stage === "enroll" ? "Set up your authenticator" : "Enter your 6-digit code"}
          </h2>

          {step.stage === "enroll" ? (
            <div className="mt-3 space-y-3">
              <p className="text-sm text-mute">
                Scan this QR code in Google Authenticator, 1Password, or Authy, then enter the 6-digit code below.
              </p>
              <div className="flex justify-center rounded-r1 border border-line bg-sand p-4">
                {/* Supabase returns an inline SVG data URI for totp.qr_code */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={step.qrCode}
                  alt="TOTP authenticator QR code"
                  className="size-44 rounded-r1 bg-card p-2"
                />
              </div>
              <p className="break-all text-cap text-mute">
                Manual key: <code className="font-semibold text-ink">{step.secret}</code>
              </p>
            </div>
          ) : (
            <p className="mt-2 text-sm text-mute">
              {supabaseReady
                ? "Open your authenticator app and enter the 6-digit code for Rasa."
                : "Local preview mode: enter any 6 digits (for example 123456) to complete the two-step check."}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="staff-totp" className="block text-sm font-semibold text-ink">
            6-digit authenticator code
          </label>
          <input
            id="staff-totp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            placeholder="000000"
            className="mt-1.5 h-13 w-full rounded-r1 border border-line bg-card px-4 text-center text-h2 tracking-[0.25em] tabular-nums text-ink placeholder:tracking-normal placeholder:text-mute"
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
          {busy ? "Verifying…" : "Open Admin console"}
        </button>

        <button
          type="button"
          onClick={() => {
            setStep({ stage: "credentials" });
            setCode("");
            setError(null);
          }}
          className="inline-flex h-11 w-full items-center justify-center rounded-btn border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-chip"
        >
          Use a different staff account
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleCredentials} noValidate className="space-y-4">
      {!supabaseReady ? (
        <div role="note" className="rounded-r2 border border-note-line bg-note p-3.5 text-sm text-note-ink">
          Local preview mode: sign in with <span className="font-semibold">admin@rasa.example</span> or{" "}
          <span className="font-semibold">moderator@rasa.example</span> and any password, then complete the 6-digit check.
        </div>
      ) : null}

      <div>
        <label htmlFor="staff-email" className="block text-sm font-semibold text-ink">
          Work email
        </label>
        <input
          id="staff-email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@rasa.example"
          className="mt-1.5 h-13 w-full rounded-r1 border border-line bg-card px-4 text-base text-ink placeholder:text-mute"
        />
        <p className="mt-1 text-cap text-mute">Must end with {STAFF_EMAIL_DOMAIN}</p>
      </div>

      <div>
        <label htmlFor="staff-password" className="block text-sm font-semibold text-ink">
          Password
        </label>
        <input
          id="staff-password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your staff password"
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
        {busy ? "Checking credentials…" : "Continue to 2-step check"}
      </button>

      <p className="border-t border-line pt-4 text-sm text-mute">
        Staff accounts are added by hand in the database. Looking to learn or teach?{" "}
        <Link href="/login" className="font-semibold text-leaf underline underline-offset-2 hover:no-underline">
          Learner &amp; cook log in
        </Link>
      </p>
    </form>
  );
}
