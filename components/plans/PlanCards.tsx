import type { ReactNode } from "react";
import { CheckIcon } from "@/components/layout/icons";
import { formatPrice } from "@/lib/format";
import { fill } from "@/lib/i18n/format";
import type { Messages } from "@/lib/i18n/messages";
import { getLang, getMessages } from "@/lib/i18n/server";
import { PLUS_CLASS_DISCOUNT, PLUS_PRICE_USD, SCANS_PER_MONTH, type Plan } from "@/lib/pricing";

function plans(t: Messages["plans"], lang: string): { id: Plan; price: string; perks: string[] }[] {
  const discount = new Intl.NumberFormat(lang, { style: "percent" }).format(PLUS_CLASS_DISCOUNT);
  return [
    {
      id: "free",
      price: "$0",
      perks: [
        fill(t.scansPerMonth, { count: SCANS_PER_MONTH.free }),
        t.everyRecipe,
        t.fullPrice,
      ],
    },
    {
      id: "plus",
      price: fill(t.perMonth, { price: formatPrice(PLUS_PRICE_USD) }),
      perks: [
        fill(t.scansPerMonth, { count: SCANS_PER_MONTH.plus }),
        t.everyRecipe,
        fill(t.discount, { percent: discount }),
      ],
    },
  ];
}

type PlanCardsProps = {
  /** The signed-in person's plan, marked "Your plan". null when signed out or unknown. */
  current?: Plan | null;
  /** Optional action under a card (upgrade button, sign-in link). */
  footer?: (plan: Plan) => ReactNode;
  /** Prefix for heading ids, so two sets on one page don't clash. */
  idPrefix?: string;
};

/** Free and Plus side by side (stacked on phones). Used on /plans and About. */
export async function PlanCards({ current = null, footer, idPrefix = "plan" }: PlanCardsProps) {
  const [lang, messages] = await Promise.all([getLang(), getMessages()]);
  const t = messages.plans;
  return (
    <ul className="grid grid-cols-1 gap-4 desk:grid-cols-2 desk:gap-6">
      {plans(t, lang).map((plan) => {
        const headingId = `${idPrefix}-${plan.id}`;
        const action = footer?.(plan.id);
        return (
          <li
            key={plan.id}
            aria-labelledby={headingId}
            className="flex min-w-0 flex-col rounded-r2 border border-line bg-card p-5 shadow-card"
          >
            <div className="flex items-baseline justify-between gap-4">
              <h3 id={headingId} className="text-h2 text-ink">
                {t.names[plan.id]}
              </h3>
              {current === plan.id ? (
                <span className="rounded-tag bg-chip px-2 py-1 text-cap font-semibold text-ink">
                  {t.yourPlan}
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-h1 font-semibold tabular-nums text-ink">{plan.price}</p>
            <ul className="mt-4 flex-1 space-y-2 text-base text-ink">
              {plan.perks.map((perk) => (
                <li key={perk} className="flex gap-2">
                  <CheckIcon className="mt-0.5 size-5 shrink-0 text-leaf-done" />
                  <span className="min-w-0">{perk}</span>
                </li>
              ))}
            </ul>
            {action ? <div className="mt-5">{action}</div> : null}
          </li>
        );
      })}
    </ul>
  );
}
