/**
 * Payments for the Pro subscription and for buying a single class. The provider's hosted pages take the card details; this app
 * never sees them. The plan itself only changes when the provider's webhook says so
 * (see app/api/webhooks/dodo/route.ts), never because someone came back from checkout.
 */
export interface Payments {
  /** True when the real provider is set up (keys and product in env vars). */
  readonly connected: boolean;
  /** Starts a monthly Pro checkout. Resolves with the page to send the person to. */
  createProCheckout(input: {
    userId: string;
    email: string | null;
    name: string;
    /** The provider's customer id from an earlier subscription, so their history stays together. */
    customerId: string | null;
    /** Where the provider sends the person afterwards (success or failure). */
    returnUrl: string;
  }): Promise<{ url: string }>;
  /** A short-lived link to the provider's billing page: card, invoices, cancel. */
  createPortalLink(input: { customerId: string; returnUrl: string }): Promise<{ url: string }>;
  /**
   * Creates the provider's product for one class, priced at `totalCents` (class price plus the
   * service fee). Each class has its own product because the provider has no one-off prices.
   */
  createClassProduct(input: { classId: string; title: string; totalCents: number }): Promise<{ productId: string }>;
  /** Starts a one-time checkout for a class product. The booking is added by the webhook. */
  createClassCheckout(input: {
    productId: string;
    classId: string;
    userId: string;
    email: string | null;
    name: string;
    customerId: string | null;
    returnUrl: string;
  }): Promise<{ url: string }>;
}
