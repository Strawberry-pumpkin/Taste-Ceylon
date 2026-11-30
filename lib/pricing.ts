// Money rules from CLAUDE.md > Content and language. Change them here, nowhere else.

/** Share of the class price paid to the cook. */
export const COOK_SHARE = 0.85;

/** Service fee learners pay on top of the class price, at checkout. */
export const SERVICE_FEE = 0.05;

/** Sample class price used to explain the split on About. */
export const SAMPLE_CLASS_PRICE = 28;

/** Split a class price into the cook's and Rasa's parts, plus the learner's service fee. */
export function splitClassPrice(price: number) {
  const cook = Math.round(price * COOK_SHARE * 100) / 100;
  return {
    cook,
    rasa: Math.round((price - cook) * 100) / 100,
    serviceFee: Math.round(price * SERVICE_FEE * 100) / 100,
  };
}
