import "server-only";
import { classTotalCents } from "@/lib/pricing";
import { entitlements, payments } from "@/lib/services";
import { getDodoApi } from "@/lib/services/dodo/client";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Session } from "@/lib/services/auth";

export type ClassCheckoutResult =
  | { url: string }
  | {
      error:
        | "not_available" // no such class, or not published
        | "free_class" // price is $0: there is nothing to pay
        | "already_access" // already booked, Pro, admin, or the class's own cook
        | "not_connected" // Dodo or the service-role key is not set up
        | "failed";
    };

/**
 * Starts a one-time checkout for one class.
 *
 * Each class has its own Dodo product, because Dodo has no one-off prices. It is created here the
 * first time someone buys the class (a draft's price can still change, so nothing is created
 * earlier) and remembered on the class row. If the price (or Dodo's test/live mode) has changed
 * since, a new product replaces it.
 *
 * The booking itself is added by the Dodo webhook (supabase/functions/dodo-webhook), never here.
 */
export async function startClassCheckout(
  session: Session,
  classId: string,
  returnUrl: string,
): Promise<ClassCheckoutResult> {
  const api = getDodoApi();
  const admin = createAdminSupabaseClient();
  if (!payments.connected || !api || !admin) return { error: "not_connected" };

  const { data: row } = await admin
    .from("classes")
    .select("id, cook_id, title, price_cents, review_status, dodo_product_id, dodo_product_mode, dodo_product_total_cents")
    .eq("id", classId)
    .maybeSingle();
  if (!row || row.review_status !== "published") return { error: "not_available" };
  // TODO(product): should a class that has already ended still be sold? Allowed for now.
  if (row.price_cents <= 0) return { error: "free_class" };
  if (row.cook_id === session.userId || (await entitlements.canJoin(session.userId, classId))) {
    return { error: "already_access" };
  }

  const totalCents = classTotalCents(row.price_cents);
  let productId: string | null = row.dodo_product_id;
  const current =
    productId && row.dodo_product_mode === api.mode && row.dodo_product_total_cents === totalCents;

  if (!current) {
    const created = await payments.createClassProduct({ classId, title: row.title, totalCents });
    // Compare-and-set, so two first purchases at the same moment do not end up with two products:
    // the loser reads back the winner's product. A payment is only booked when its product is the
    // one stored here (see apply_class_payment), so the stored id must be the one charged.
    let update = admin
      .from("classes")
      .update({
        dodo_product_id: created.productId,
        dodo_product_mode: api.mode,
        dodo_product_total_cents: totalCents,
      })
      .eq("id", classId);
    update = row.dodo_product_id
      ? update.eq("dodo_product_id", row.dodo_product_id)
      : update.is("dodo_product_id", null);
    const { error } = await update;
    if (error) throw new Error(`could not save the Dodo product on class ${classId}: ${error.message}`);

    const { data: fresh } = await admin.from("classes").select("dodo_product_id").eq("id", classId).maybeSingle();
    productId = fresh?.dodo_product_id ?? null;
  }
  if (!productId) throw new Error(`class ${classId} has no Dodo product`);

  const { data: profile } = await admin
    .from("profiles")
    .select("billing_customer_id")
    .eq("id", session.userId)
    .maybeSingle();

  return payments.createClassCheckout({
    productId,
    classId,
    userId: session.userId,
    email: session.email ?? null,
    name: session.name,
    customerId: profile?.billing_customer_id ?? null,
    returnUrl,
  });
}
