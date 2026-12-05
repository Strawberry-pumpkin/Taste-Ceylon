import Link from "next/link";
import { Suspense } from "react";
import { loginHref } from "@/components/auth/RequireSession";
import { PlanCards } from "@/components/plans/PlanCards";
import { getMessages } from "@/lib/i18n/server";
import type { Messages } from "@/lib/i18n/messages";
import { type Plan } from "@/lib/pricing";
import { auth } from "@/lib/services";

const BUTTON =
  "inline-flex h-13 w-full items-center justify-center gap-2 rounded-btn px-4 text-base font-semibold";

export async function generateMetadata() {
  return { title: (await getMessages()).plans.title };
}

export default async function PlansPage() {
  const t = (await getMessages()).plans;
  return (
    <main className="mx-auto w-full max-w-content min-w-0 flex-1 px-gutter py-6">
      <h1 className="text-h1 desk:text-h1-desk">{t.title}</h1>
      <p className="mt-2 text-base text-mute">{t.intro}</p>
      <div className="mt-6">
        <Suspense fallback={<Cards current={null} signedIn={false} t={t} />}>
          <CurrentPlan t={t} />
        </Suspense>
      </div>
    </main>
  );
}

type T = Messages["plans"];

async function CurrentPlan({ t }: { t: T }) {
  const session = await auth.getSession();
  return <Cards current={session ? (session.plan ?? "free") : null} signedIn={!!session} t={t} />;
}

function Cards({ current, signedIn, t }: { current: Plan | null; signedIn: boolean; t: T }) {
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
              {t.upgrade}
            </button>
            <p className="mt-2 text-cap text-mute">{t.paymentsNotConnected}</p>
          </>
        ) : (
          <Link
            href={loginHref("/plans")}
            className={`${BUTTON} bg-leaf text-on-dark hover:bg-leaf-deep active:bg-leaf-deep`}
          >
            {t.signInToUpgrade}
          </Link>
        )
      }
    />
  );
}
