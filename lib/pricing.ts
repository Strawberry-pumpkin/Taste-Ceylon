// Money rules from CLAUDE.md > Content and language. Change them here, nowhere else.
// The plan scan limits are repeated in SQL (plan_scan_limit, last set in
// supabase/migrations/20261209000001_rename_plus_to_pro.sql): change both together, in a new migration.

/** Share of the class price paid to the cook. */
export const COOK_SHARE = 0.85;

/** Service fee learners pay on top of the class price, at checkout. */
export const SERVICE_FEE = 0.05;

/** Sample class price used to explain the split on About. */
export const SAMPLE_CLASS_PRICE = 28;

export type Plan = "free" | "pro";

/**
 * Pro costs this much a month, in USD. Monthly billing only, no free trial, learners only.
 * After cancelling, Pro lasts until the end of the month already paid for; a failed renewal
 * ends it straight away.
 */
export const PRO_PRICE_USD = 20;

/** Scans a signed-in account gets each calendar month, by plan. */
export const SCANS_PER_MONTH: Record<Plan, number> = { free: 10, pro: 50 };

/** Pro members get this much off the class price. */
export const PRO_CLASS_DISCOUNT = 0.2;

/**
 * What a learner is charged to buy one class, in cents: the cook's class price plus the 5%
 * service fee. This is the price of the class's Dodo product. Pro members join without buying.
 */
export function classTotalCents(priceCents: number): number {
  return priceCents + Math.round(priceCents * SERVICE_FEE);
}

const cents = (n: number) => Math.round(n * 100) / 100;

/**
 * Split a class price into the cook's and Rasa's parts, plus the learner's service fee.
 * With Pro, the learner pays 20% less for the class; the cook still gets 85% of the full price
 * and Rasa's share covers the discount.
 */
// TODO(product): confirm the 20% applies to the class price only (the service fee is 5% of the
// discounted price) and that Rasa, not the cook, pays for the discount.
export function splitClassPrice(price: number, plan: Plan = "free") {
  const cook = cents(price * COOK_SHARE);
  const discount = plan === "pro" ? cents(price * PRO_CLASS_DISCOUNT) : 0;
  const learnerPrice = cents(price - discount);
  const serviceFee = cents(learnerPrice * SERVICE_FEE);
  return {
    cook,
    rasa: cents(learnerPrice - cook),
    discount,
    learnerPrice,
    serviceFee,
    total: cents(learnerPrice + serviceFee),
  };
}
