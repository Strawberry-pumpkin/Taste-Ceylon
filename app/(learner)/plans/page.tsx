import Link from "next/link";
import { Suspense } from "react";
import { loginHref } from "@/components/auth/RequireSession";
import { PlanCards } from "@/components/plans/PlanCards";
import { GUEST_SCANS_PER_DAY, type Plan } from "@/lib/pricing";
import { auth } from "@/lib/services";

// TODO(i18n): strings go through the i18n layer once it exists.

const BUTTON =
  "inline-flex h-13 w-full items-center justify-center gap-2 rounded-btn px-4 text-base font-semibold";

export default function PlansPage() {
  return (
    <main className="mx-auto w-full max-w-content min-w-0 flex-1 px-gutter py-6">
      <h1 className="text-h1 desk:text-h1-desk">Plans</h1>
      <p className="mt-2 text-base text-mute">
        Not signed in? You get {GUEST_SCANS_PER_DAY} free scans a day.
      </p>
      <div className="mt-6">
        <Suspense fallback={<Cards current={null} signedIn={false} />}>
          <CurrentPlan />
        </Suspense>
      </div>
    </main>
  );
}

async function CurrentPlan() {
  const session = await auth.getSession();
  return <Cards current={session ? (session.plan ?? "free") : null} signedIn={!!session} />;
}

function Cards({ current, signedIn }: { current: Plan | null; signedIn: boolean }) {
  return (
    <PlanCards
      current={current}
      footer={(plan) =>
        plan !== "plus" || current === "plus" ? null : signedIn ? (
          <>
            {/* TODO(payments): start a subscription checkout through a Payments service once
                a provider is chosen; its webhook calls set_plan(). */}
            <button
              type="button"
              disabled
              className={`${BUTTON} bg-cinnamon text-on-dark disabled:opacity-60`}
            >
              Upgrade to Plus
            </button>
            <p className="mt-2 text-cap text-mute">Payments aren&rsquo;t connected yet.</p>
          </>
        ) : (
          <Link
            href={loginHref("/plans")}
            className={`${BUTTON} bg-leaf text-on-dark hover:bg-leaf-deep active:bg-leaf-deep`}
          >
            Sign in to upgrade
          </Link>
        )
      }
    />
  );
}
