"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { mockUserSessionAction } from "@/lib/actions/auth";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { safeNextPath } from "@/lib/supabase/config";
import { friendlyAuthError } from "@/lib/supabase/errors";

type LoginFormProps = {
  nextPath: string;
  initialError?: string;
  supabaseReady: boolean;
};

export function LoginForm({ nextPath, initialError, supabaseReady }: LoginFormProps) {
  const router = useRouter();
  const safeNext = safeNextPath(nextPath, "/profile");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(
    initialError ? "Could not finish signing in. Please try again." : null,
  );
  const [demoRole, setDemoRole] = useState<"learner" | "cook">("learner");

  async function handleOAuth(provider: "google" | "apple") {
    setError(null);
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setBusy(true);
      await mockUserSessionAction({ role: demoRole });
      router.push(demoRole === "cook" && safeNext === "/profile" ? "/studio" : safeNext);
      router.refresh();
      return;
    }

    setBusy(true);
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo },
    });
    if (oauthErr) {
      setError(friendlyAuthError(oauthErr.message));
      setBusy(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setBusy(true);
      const inferredRole = email.toLowerCase().includes("cook") ? "cook" : demoRole;
      const res = await mockUserSessionAction({ role: inferredRole });
      if (!res.ok) {
        setError(res.error ?? "Could not log in.");
        setBusy(false);
        return;
      }
      router.push(inferredRole === "cook" && safeNext === "/profile" ? "/studio" : safeNext);
      router.refresh();
      return;
    }

    setBusy(true);
    const { data, error: signInErr } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (signInErr) {
      setError(friendlyAuthError(signInErr.message));
      setBusy(false);
      return;
    }

    // Check role in profiles to send cooks to /studio when logging in directly
    let destination = safeNext;
    if (data.user && safeNext === "/profile") {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();
      if (profile?.role === "cook") destination = "/studio";
    }

    router.push(destination);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {!supabaseReady ? (
        <div role="note" className="rounded-r2 border border-note-line bg-note p-3.5 text-sm text-note-ink">
          <p className="font-semibold">Local preview mode</p>
          <p className="mt-1">
            Supabase environment keys are not set yet. Pick a role below or submit any email to preview the signed-in experience.
          </p>
          <div className="mt-2.5 flex gap-2">
            {(["learner", "cook"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setDemoRole(r)}
                className={`inline-flex h-9 items-center rounded-full border px-3.5 text-sm font-semibold transition-colors ${
                  demoRole === r
                    ? "border-ink bg-ink text-on-dark"
                    : "border-note-line bg-card text-ink"
                }`}
              >
                {r === "learner" ? "Learner" : "Cook"}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Social OAuth */}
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
        <span className="text-cap text-mute">or with email</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="login-email" className="block text-sm font-semibold text-ink">
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-1.5 h-13 w-full rounded-r1 border border-line bg-card px-4 text-base text-ink placeholder:text-mute"
          />
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="login-password" className="block text-sm font-semibold text-ink">
              Password
            </label>
            <Link
              href="/reset"
              className="text-sm font-semibold text-leaf underline underline-offset-2 hover:no-underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative mt-1.5">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="h-13 w-full rounded-r1 border border-line bg-card pl-4 pr-16 text-base text-ink placeholder:text-mute"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-2 top-1/2 inline-flex h-9 -translate-y-1/2 items-center rounded-r1 px-2.5 text-sm font-semibold text-mute hover:text-ink"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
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
          {busy ? "Logging in…" : "Log in"}
        </button>
      </form>

      <div className="flex flex-col gap-2 border-t border-line pt-4 text-sm text-mute">
        <p>
          New to Rasa?{" "}
          <Link
            href={safeNext !== "/profile" ? `/signup?next=${encodeURIComponent(safeNext)}` : "/signup"}
            className="font-semibold text-leaf underline underline-offset-2 hover:no-underline"
          >
            Create an account
          </Link>
        </p>
        <p>
          Rasa team member?{" "}
          <Link
            href="/staff/login"
            className="font-semibold text-ink underline underline-offset-2 hover:no-underline"
          >
            Staff sign-in
          </Link>
        </p>
      </div>
    </div>
  );
}
