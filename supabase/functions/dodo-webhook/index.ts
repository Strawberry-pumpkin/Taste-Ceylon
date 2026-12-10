// Supabase Edge Function: Dodo Payments webhook for the Pro plan and for single class purchases.
//
// Dodo calls https://<project-ref>.supabase.co/functions/v1/dodo-webhook for each event. This
// checks the signature, then reads the current state from Dodo rather than trusting the event:
//   subscription.*     the subscription: works out the plan (CLAUDE.md > Plans) and stores it with
//                      apply_billing_event() (migration 20261209000002_billing.sql);
//   payment.succeeded  a class payment (checkout metadata kind = "class"): adds the booking with
//                      apply_class_payment() (migration 20261210000001_class_purchases.sql);
//   refund.succeeded   a fully refunded class payment: marks the booking refunded with
//                      apply_class_refund().
// Subscribe the endpoint to subscription.*, payment.succeeded and refund.succeeded.
//
// Deploy with JWT verification OFF: Dodo signs its requests itself and sends no Supabase token.
//   supabase functions deploy dodo-webhook --no-verify-jwt
//   (or, in the dashboard editor: Edge Functions > dodo-webhook > Details > "Verify JWT" off)
//
// Secrets (Edge Functions > Secrets, or `supabase secrets set`):
//   DODO_PAYMENTS_API_KEY        test or live API key (needs Subscriptions: Read and Payments: Read)
//   DODO_PAYMENTS_WEBHOOK_KEY    the endpoint's signing secret (whsec_…)
//   DODO_PRO_PRODUCT_ID          the $20 monthly Pro product (pdt_…)
//   DODO_PAYMENTS_ENVIRONMENT    "test_mode" (default) or "live_mode"
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically.
//
// Answer 2xx once handled. Anything else makes Dodo retry (up to 8 times over about two days),
// so a temporary failure (database or Dodo API down) returns 500 and is tried again.

import { createClient } from "npm:@supabase/supabase-js@2";

// ---------------------------------------------------------------------------------------------
// Signature check (Standard Webhooks)
// ---------------------------------------------------------------------------------------------

/** Reject deliveries signed more than 5 minutes from now (replays), like the Standard Webhooks libraries. */
const TOLERANCE_SECONDS = 5 * 60;

function base64ToBytes(value: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
}

/**
 * Checks `webhook-signature` against the raw body. Signed content is
 * `{webhook-id}.{webhook-timestamp}.{body}`, HMAC-SHA256 with the base64 secret after its `whsec_`
 * prefix. The header may hold several space-separated `v1,<base64>` entries (during a secret
 * rotation); one match is enough. crypto.subtle.verify compares in constant time.
 */
export async function verifyDodoSignature(
  rawBody: string,
  headers: Headers,
  secret: string,
  nowMs = Date.now(),
): Promise<boolean> {
  const id = headers.get("webhook-id");
  const timestamp = headers.get("webhook-timestamp");
  const signatures = headers.get("webhook-signature");
  if (!id || !timestamp || !signatures) return false;

  const seconds = Number(timestamp);
  if (!Number.isInteger(seconds) || Math.abs(nowMs / 1000 - seconds) > TOLERANCE_SECONDS) return false;

  let key: CryptoKey;
  try {
    key = await crypto.subtle.importKey(
      "raw",
      base64ToBytes(secret.startsWith("whsec_") ? secret.slice("whsec_".length) : secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
  } catch {
    return false;
  }
  const signed = new TextEncoder().encode(`${id}.${timestamp}.${rawBody}`);

  for (const entry of signatures.split(" ")) {
    const [version, signature] = entry.split(",", 2);
    if (version !== "v1" || !signature) continue;
    let bytes: Uint8Array<ArrayBuffer>;
    try {
      bytes = base64ToBytes(signature);
    } catch {
      continue;
    }
    if (await crypto.subtle.verify("HMAC", key, bytes, signed)) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------------------------
// Plan rules
// ---------------------------------------------------------------------------------------------

/** The parts of Dodo's Subscription object (GET /subscriptions/{id}) used here. */
export interface DodoSubscription {
  subscription_id: string;
  product_id: string;
  status: "pending" | "active" | "on_hold" | "paused" | "cancelled" | "failed" | "expired" | "past_due";
  /** ISO 8601. While active: when the next charge is due, i.e. the end of the paid period. */
  next_billing_date: string | null;
  cancel_at_next_billing_date: boolean;
  customer: { customer_id: string; email: string; name: string };
  metadata: Record<string, string>;
}

/** What apply_billing_event() should store for one subscription. */
export interface PlanState {
  plan: "free" | "pro";
  /** profiles.plan_status. Its check constraint has no past_due (see below). */
  status: "active" | "on_hold" | "paused" | "cancelled" | "failed" | "expired";
  /** Pro lasts until this moment (current_plan() in SQL checks it). null when Free. */
  renewsAt: string | null;
  cancelAtPeriodEnd: boolean;
}

/**
 * The plan rules for a subscription's current state:
 * - active: Pro until the next billing date. If the person cancelled, it simply won't renew.
 * - cancelled: Pro until the end of the month already paid for, then Free.
 * - on_hold, past_due, failed: a payment failed, so Pro ends straight away.
 * - paused, expired: Free.
 * Returns null for `pending` (checkout not finished): nothing to change yet.
 */
export function planStateFor(subscription: DodoSubscription): PlanState | null {
  const paidUntil = subscription.next_billing_date;
  switch (subscription.status) {
    case "pending":
      return null;
    case "active":
      if (!paidUntil) throw new Error(`active subscription ${subscription.subscription_id} has no next_billing_date`);
      return {
        plan: "pro",
        status: "active",
        renewsAt: paidUntil,
        cancelAtPeriodEnd: subscription.cancel_at_next_billing_date,
      };
    case "cancelled":
      // Keep Pro until the paid period ends; with no date, end it now rather than never.
      return { plan: paidUntil ? "pro" : "free", status: "cancelled", renewsAt: paidUntil, cancelAtPeriodEnd: true };
    case "past_due":
      // Only happens with a grace period, which Rasa keeps off. Same rule as on_hold.
      return { plan: "free", status: "on_hold", renewsAt: null, cancelAtPeriodEnd: false };
    case "on_hold":
    case "failed":
    case "paused":
    case "expired":
      return { plan: "free", status: subscription.status, renewsAt: null, cancelAtPeriodEnd: false };
    default:
      throw new Error(`unknown subscription status ${String((subscription as { status: unknown }).status)}`);
  }
}

/**
 * Projects on Supabase's newer API keys may provide SUPABASE_SECRET_KEYS (JSON, name -> sb_secret_…)
 * instead of the legacy SUPABASE_SERVICE_ROLE_KEY. Uses the "default" key, else the first one.
 */
function defaultSecretKey(json: string | undefined): string | undefined {
  if (!json) return undefined;
  try {
    const keys = JSON.parse(json) as Record<string, string>;
    return keys.default ?? Object.values(keys)[0];
  } catch {
    return undefined;
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ---------------------------------------------------------------------------------------------
// Class purchases
// ---------------------------------------------------------------------------------------------

/** The parts of Dodo's Payment object (GET /payments/{id}) used here. */
export interface DodoPayment {
  payment_id: string;
  status: string | null;
  /** Set by the app when it creates the checkout (lib/services/dodo/payments.ts). */
  metadata: Record<string, unknown> | null;
  product_cart: { product_id: string; quantity: number }[] | null;
  /** "full" once the whole payment has been refunded. */
  refund_status?: "partial" | "full" | null;
}

/** Who bought which class, if this is a finished class payment; null for anything else. */
export function classPurchaseFrom(
  payment: DodoPayment,
): { userId: string; classId: string; productId: string } | null {
  const metadata = payment.metadata ?? {};
  if (metadata.kind !== "class") return null; // Pro subscription payments and others
  if (payment.status !== "succeeded") return null;
  const userId = String(metadata.user_id ?? "");
  const classId = String(metadata.class_id ?? "");
  const cart = payment.product_cart ?? [];
  if (!UUID.test(userId) || !UUID.test(classId) || cart.length !== 1 || cart[0].quantity !== 1 || !cart[0].product_id) {
    throw new Error(`payment ${payment.payment_id} looks like a class payment but is malformed`);
  }
  return { userId, classId, productId: cart[0].product_id };
}

async function fetchPayment(baseUrl: string, apiKey: string, paymentId: string): Promise<DodoPayment | null> {
  const response = await fetch(`${baseUrl}/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  if (response.status === 404) return null; // another mode, or the dashboard's example event
  if (!response.ok) {
    throw new Error(`GET /payments failed: ${response.status} ${(await response.text()).slice(0, 300)}`);
  }
  return (await response.json()) as DodoPayment;
}

// ---------------------------------------------------------------------------------------------
// Handler
// ---------------------------------------------------------------------------------------------

async function handle(request: Request): Promise<Response> {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });

  const env = (name: string) => Deno.env.get(name)?.trim() || undefined;
  const secret = env("DODO_PAYMENTS_WEBHOOK_KEY");
  const apiKey = env("DODO_PAYMENTS_API_KEY");
  const productId = env("DODO_PRO_PRODUCT_ID");
  const supabaseUrl = env("SUPABASE_URL");
  const serviceRoleKey = env("SUPABASE_SERVICE_ROLE_KEY") ?? defaultSecretKey(env("SUPABASE_SECRET_KEYS"));
  const missing = Object.entries({
    DODO_PAYMENTS_WEBHOOK_KEY: secret,
    DODO_PAYMENTS_API_KEY: apiKey,
    DODO_PRO_PRODUCT_ID: productId,
    SUPABASE_URL: supabaseUrl,
    "SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEYS)": serviceRoleKey,
  })
    .filter(([, value]) => !value)
    .map(([name]) => name);
  if (missing.length) {
    // Names only, never values.
    console.error(`[dodo-webhook] missing secrets: ${missing.join(", ")}`);
    return new Response(`Not configured. Missing: ${missing.join(", ")}`, { status: 500 });
  }
  // Test mode unless live is asked for explicitly, so a missing setting never touches live data.
  const baseUrl =
    env("DODO_PAYMENTS_ENVIRONMENT") === "live_mode"
      ? "https://live.dodopayments.com"
      : "https://test.dodopayments.com";

  // The signature covers the exact bytes sent, so read the raw body before parsing it.
  const rawBody = await request.text();
  if (!(await verifyDodoSignature(rawBody, request.headers, secret))) {
    return new Response("Invalid signature", { status: 401 });
  }

  let event: { type?: string; timestamp?: string; data?: { subscription_id?: string; payment_id?: string } };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }

  const type = event.type ?? "";
  const eventAt =
    event.timestamp && !Number.isNaN(Date.parse(event.timestamp))
      ? event.timestamp
      : new Date(Number(request.headers.get("webhook-timestamp")) * 1000).toISOString();
  const webhookId = request.headers.get("webhook-id");

  // Class purchases: a finished payment adds the booking, a full refund removes the access.
  if (type === "payment.succeeded" || type === "refund.succeeded") {
    const paymentId = event.data?.payment_id;
    if (!paymentId) return new Response(null, { status: 204 });
    try {
      const payment = await fetchPayment(baseUrl, apiKey, paymentId);
      if (!payment) {
        console.warn(`[dodo-webhook] ${type} ${paymentId}: payment not found in Dodo, skipped`);
        return new Response(null, { status: 204 });
      }
      if ((payment.metadata ?? {}).kind !== "class") {
        // Pro payments land here too. If a class purchase does, Dodo did not pass the checkout's
        // metadata on to the payment: the key names below show what it did send (no values).
        console.log(`[dodo-webhook] ${type} ${paymentId}: not a class payment (metadata keys: ${Object.keys(payment.metadata ?? {}).join(", ") || "none"})`);
        return new Response(null, { status: 204 });
      }

      const supabase = createClient(supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      let outcome: string;
      if (type === "payment.succeeded") {
        const purchase = classPurchaseFrom(payment);
        if (!purchase) return new Response(null, { status: 204 }); // not succeeded (yet)
        const { data, error } = await supabase.rpc("apply_class_payment", {
          p_webhook_id: webhookId,
          p_event_at: eventAt,
          p_payment_id: paymentId,
          p_user_id: purchase.userId,
          p_class_id: purchase.classId,
          p_product_id: purchase.productId,
        });
        if (error) throw error;
        outcome = data as string;
      } else {
        if (payment.refund_status === "partial") {
          // TODO(product): what a partial refund of a class means for access. Nothing changes for now.
          console.warn(`[dodo-webhook] ${type} ${paymentId}: partial refund, booking left as it is`);
          return new Response(null, { status: 204 });
        }
        // The payment's refund state can lag the event by a moment: retry until it says "full".
        if (payment.refund_status !== "full") throw new Error(`payment ${paymentId} not marked fully refunded yet`);
        const { data, error } = await supabase.rpc("apply_class_refund", {
          p_webhook_id: webhookId,
          p_event_at: eventAt,
          p_payment_id: paymentId,
        });
        if (error) throw error;
        outcome = data as string;
      }

      console.log(`[dodo-webhook] ${type} ${paymentId}: ${outcome}`);
      if (["no_user", "no_class", "product_mismatch", "already_booked", "no_booking"].includes(outcome)) {
        // Money moved without a matching booking, or twice: support needs to look (billing_events has it).
        console.error(`[dodo-webhook] ${type} ${paymentId} needs a look: ${outcome}`);
      }
      return new Response(null, { status: 204 });
    } catch (error) {
      console.error(`[dodo-webhook] ${type} ${paymentId} failed`, error);
      return new Response("Try again", { status: 500 });
    }
  }

  // Only subscription events change the plan. Payment events for Pro always come with a
  // subscription event that carries the same news, so they are acknowledged and skipped.
  const subscriptionId = event.data?.subscription_id;
  if (!type.startsWith("subscription.") || !subscriptionId) {
    return new Response(null, { status: 204 });
  }

  try {
    // Read the subscription's current state from Dodo rather than trusting the event's copy:
    // it is always up to date, even when events arrive out of order.
    const response = await fetch(`${baseUrl}/subscriptions/${encodeURIComponent(subscriptionId)}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (response.status === 404) {
      // No such subscription in this mode (e.g. the dashboard's "Send example" event, or a
      // live/test mismatch). Retrying can't help, so acknowledge it.
      console.warn(`[dodo-webhook] ${type} ${subscriptionId}: subscription not found in Dodo, skipped`);
      return new Response(null, { status: 204 });
    }
    if (!response.ok) {
      throw new Error(`GET /subscriptions failed: ${response.status} ${(await response.text()).slice(0, 300)}`);
    }
    const subscription = (await response.json()) as DodoSubscription;
    if (subscription.product_id !== productId) {
      return new Response(null, { status: 204 }); // some other product, not Pro
    }

    const state = planStateFor(subscription);
    if (!state) return new Response(null, { status: 204 }); // still pending

    const userId = subscription.metadata?.user_id;
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: outcome, error } = await supabase.rpc("apply_billing_event", {
      p_webhook_id: webhookId,
      p_event_type: type,
      p_event_at: eventAt,
      p_user_id: userId && UUID.test(userId) ? userId : null,
      p_customer_id: subscription.customer?.customer_id ?? null,
      p_subscription_id: subscription.subscription_id,
      p_plan: state.plan,
      p_plan_status: state.status,
      p_renews_at: state.renewsAt,
      p_cancel_at_period_end: state.cancelAtPeriodEnd,
    });
    if (error) throw error;

    console.log(`[dodo-webhook] ${type} ${subscriptionId}: ${outcome}`);
    if (outcome === "no_user" || outcome === "not_learner") {
      // Paid, but not matched to a learner account: support needs to look (billing_events has it).
      console.error(`[dodo-webhook] ${type} ${subscriptionId} needs a look: ${outcome}`);
    }
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error(`[dodo-webhook] ${type} ${subscriptionId} failed`, error);
    return new Response("Try again", { status: 500 });
  }
}

Deno.serve(handle);
