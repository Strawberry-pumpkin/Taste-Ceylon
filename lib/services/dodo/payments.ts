import "server-only";
import type { Payments } from "../payments";
import { dodoFetch, getDodoConfig } from "./client";

export const dodoPayments: Payments = {
  connected: true,

  async createProCheckout({ userId, email, name, customerId, returnUrl }) {
    const config = getDodoConfig();
    if (!config) throw new Error("Dodo Payments is not configured: DODO_PRO_PRODUCT_ID is missing");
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

  async createClassProduct({ classId, title, totalCents }) {
    const product = await dodoFetch<{ product_id: string }>("/products", {
      method: "POST",
      body: {
        name: title.trim().slice(0, 100) || "Live cooking class",
        // TODO(product): "saas" is a demo setting for test payments. Pick the real tax category for
        // live classes ("live_tutoring" or "edtech") with whoever handles tax before going live.
        tax_category: "saas",
        price: { type: "one_time_price", currency: "USD", price: totalCents },
        metadata: { class_id: classId },
      },
    });
    if (!product.product_id) throw new Error("Dodo returned no product_id");
    return { productId: product.product_id };
  },

  async createClassCheckout({ productId, classId, userId, email, name, customerId, returnUrl }) {
    const session = await dodoFetch<{ session_id: string; checkout_url: string | null }>("/checkouts", {
      method: "POST",
      body: {
        product_cart: [{ product_id: productId, quantity: 1 }],
        customer: customerId ? { customer_id: customerId } : { email, name },
        return_url: returnUrl,
        // The webhook reads this back to add the booking. It is set here on the server, so a
        // learner cannot change which class or account the payment is for.
        metadata: { kind: "class", user_id: userId, class_id: classId },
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
