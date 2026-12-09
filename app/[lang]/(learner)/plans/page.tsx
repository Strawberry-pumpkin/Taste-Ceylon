import Link from "next/link";
import { Suspense } from "react";
import { loginHref } from "@/components/auth/RequireSession";
import { PlanCards } from "@/components/plans/PlanCards";
import { getMessages } from "@/lib/i18n/server";
import type { Messages } from "@/lib/i18n/messages";
import { type Plan } from "@/lib/pricing";
import { auth } from "@/lib/services";
import type { Session } from "@/lib/services/auth";

const BUTTON =
  "inline-flex h-13 w-full items-center justify-center gap-2 rounded-btn px-4 text-base font-semibold";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata() {
  return { title: (await getMessages()).plans.title };
}

export default async function PlansPage({ searchParams }: { searchParams: SearchParams }) {
  const t = (await getMessages()).plans;
  return (
    <main className="mx-auto w-full max-w-content min-w-0 flex-1 px-gutter py-6">
      <h1 className="text-h1 desk:text-h1-desk">{t.title}</h1>
      <p className="mt-2 text-base text-mute">{t.intro}</p>
      <Suspense fallback={<Cards session={null} t={t} />}>
        <CurrentPlan t={t} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

type T = Messages["plans"];

async function CurrentPlan({ t, searchParams }: { t: T; searchParams: SearchParams }) {
  const [session, query] = await Promise.all([auth.getSession(), searchParams]);
  const notice = noticeFor(t, session, query);
  return (
    <>
      {notice ? (
        <p
          role="status"
          className="mt-6 rounded-r2 border border-line bg-card p-4 text-base text-ink shadow-card"
        >
          {notice}
        </p>
      ) : null}
      <Cards session={session} t={t} />
    </>
  );
}

/** What to say after coming back from checkout, or when a billing request didn't work. */
function noticeFor(
  t: T,
  session: Session | null,
  query: Record<string, string | string[] | undefined>,
): string | null {
  switch (query.checkout ?? query.billing) {
    case "done":
      // The webhook may not have arrived yet; the plan only changes once it has.
      return session?.plan === "pro" ? t.status.welcome : t.status.confirming;
    case "already_pro":
      return t.status.alreadyPro;
    case "learners_only":
      return t.learnersOnly;
    case "not_connected":
      return t.paymentsNotConnected;
    case "no_subscription":
      return t.status.noSubscription;
    case "error":
      return query.billing ? t.status.billingError : t.status.checkoutError;
    default:
      return null;
  }
}

function Cards({ session, t }: { session: Session | null; t: T }) {
  const current: Plan | null = session ? (session.plan ?? "free") : null;
  return (
    <div className="mt-6">
      <PlanCards
        current={current}
        footer={(plan) => {
          if (plan !== "pro") return null;
          if (!session) {
            return (
              <Link
                href={loginHref("/plans")}
                className={`${BUTTON} bg-leaf text-on-dark hover:bg-leaf-deep active:bg-leaf-deep`}
              >
                {t.signInToUpgrade}
              </Link>
            );
          }
          if (current === "pro") {
            return (
              <form method="post" action="/api/billing/portal">
                <button
                  type="submit"
                  className={`${BUTTON} border border-line bg-card text-ink hover:bg-chip`}
                >
                  {t.manage}
                </button>
              </form>
            );
          }
          if (session.role !== "learner") {
            return <p className="text-sm text-mute">{t.learnersOnly}</p>;
          }
          return (
            // A plain form post: the server starts a Dodo checkout and redirects there.
            <form method="post" action="/api/billing/checkout">
              <button
                type="submit"
                className={`${BUTTON} bg-cinnamon text-on-dark hover:opacity-90`}
              >
                {t.upgrade}
              </button>
            </form>
          );
        }}
      />
    </div>
  );
}
