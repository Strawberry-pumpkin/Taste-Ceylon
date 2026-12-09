import "server-only";
import type { Payments } from "../payments";
import { dodoFetch, getDodoConfig } from "./client";

export const dodoPayments: Payments = {
  connected: true,

  async createProCheckout({ userId, email, name, customerId, returnUrl }) {
    const config = getDodoConfig();
    if (!config) throw new Error("Dodo Payments is not configured");
    const session = await dodoFetch<{ session_id: string; checkout_url: string | null }>("/checkouts", {
      method: "POST",
      body: {
        product_cart: [{ product_id: config.productId, quantity: 1 }],
        customer: customerId ? { customer_id: customerId } : { email, name },
        return_url: returnUrl,
        // The webhook reads this back to find the account. Dodo keeps it on the subscription.
        metadata: { user_id: userId },
      },
    });
    if (!session.checkout_url) throw new Error("Dodo returned no checkout_url");
    return { url: session.checkout_url };
  },

  async createPortalLink({ customerId, returnUrl }) {
    const query = new URLSearchParams({ return_url: returnUrl });
    const portal = await dodoFetch<{ link: string }>(
      `/customers/${encodeURIComponent(customerId)}/customer-portal/session?${query}`,
      { method: "POST" },
    );
    return { url: portal.link };
  },
};
