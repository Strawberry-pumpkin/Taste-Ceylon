import type { Payments } from "../payments";

/**
 * Used when Dodo isn't configured. Without Supabase (local preview), the billing routes switch
 * the mock user's plan with the mock_plan cookie so both plans can be tried offline: checkout
 * turns Pro on, the billing page turns it off again. With Supabase but no Dodo, they report
 * "Payments aren't connected yet."
 */
export const mockPayments: Payments = {
  connected: false,
  async createProCheckout({ returnUrl }) {
    return { url: returnUrl };
  },
  async createPortalLink({ returnUrl }) {
    return { url: returnUrl };
  },
  async createClassProduct() {
    throw new Error("Payments are not connected");
  },
  async createClassCheckout() {
    throw new Error("Payments are not connected");
  },
};
