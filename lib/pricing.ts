// Money rules from CLAUDE.md > Content and language. Change them here, nowhere else.
// The plan numbers are repeated in supabase/migrations/20261201000008_plans.sql
// (plan_scan_limit): change both together.

/** Share of the class price paid to the cook. */
export const COOK_SHARE = 0.85;

/** Service fee learners pay on top of the class price, at checkout. */
export const SERVICE_FEE = 0.05;

/** Sample class price used to explain the split on About. */
export const SAMPLE_CLASS_PRICE = 28;

export type Plan = "free" | "plus";

/** Plus costs this much a month, in USD. */
export const PLUS_PRICE_USD = 20;
// TODO(product): yearly price, free trial, and whether Plus benefits last until the end of the
// paid month after cancelling are not decided yet.

/** Scans someone who is not signed in gets each day (counted per network address). */
export const GUEST_SCANS_PER_DAY = 3;

/** Scans a signed-in account gets each calendar month, by plan. */
export const SCANS_PER_MONTH: Record<Plan, number> = { free: 30, plus: 500 };

/** Plus members get this much off the class price. */
export const PLUS_CLASS_DISCOUNT = 0.2;

const cents = (n: number) => Math.round(n * 100) / 100;

/**
 * Split a class price into the cook's and Rasa's parts, plus the learner's service fee.
 * With Plus, the learner pays 20% less for the class; the cook still gets 85% of the full price
 * and Rasa's share covers the discount.
 */
// TODO(product): confirm the 20% applies to the class price only (the service fee is 5% of the
// discounted price) and that Rasa, not the cook, pays for the discount.
export function splitClassPrice(price: number, plan: Plan = "free") {
  const cook = cents(price * COOK_SHARE);
  const discount = plan === "plus" ? cents(price * PLUS_CLASS_DISCOUNT) : 0;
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
