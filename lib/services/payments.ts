/**
 * Payments for the Pro subscription. The provider's hosted pages take the card details; this app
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
}
