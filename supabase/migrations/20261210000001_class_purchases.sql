-- Buying a single class (Dodo Payments). Run after 20261209000002_billing.sql.
--
-- Rules (CLAUDE.md > Plans and Content): a cook sets the class price; a learner pays that price
-- plus the 5% service fee; Pro members and admins may join any class without buying.
--
-- How a purchase works:
--   1. The app creates one Dodo product per class (price = class price + fee) the first time
--      someone buys it, and stores its id on the class (the 3 dodo_* columns below).
--   2. The learner pays on Dodo's hosted page. The checkout carries metadata
--      {kind: "class", user_id, class_id}.
--   3. Dodo's webhook (supabase/functions/dodo-webhook) calls apply_class_payment(), which adds
--      the booking. Only that function creates paid bookings; coming back from checkout never does.

-- 1. The Dodo product behind each class. Written only by the server (service role).
alter table public.classes
  add column dodo_product_id text,
  -- Dodo's test and live modes have separate products, so remember which one made this id.
  add column dodo_product_mode text check (dodo_product_mode in ('test_mode', 'live_mode')),
  -- What the product charges, in cents (class price + service fee), to notice a price change.
  add column dodo_product_total_cents integer check (dodo_product_total_cents >= 0);

-- A cook must never be able to point their class at some other product (for example a cheaper
-- one), so cooks may write only the columns they fill in on the class form. Migration 4 does the
-- same for profiles. Security-definer functions (decide_content, set_class_live...) are not affected.
revoke insert, update on public.classes from authenticated, anon;
grant insert (cook_id, title, description, price_cents, spoken_lang, starts_at, duration_minutes, image_url, review_status)
  on public.classes to authenticated;
grant update (title, description, price_cents, spoken_lang, starts_at, duration_minutes, image_url, review_status)
  on public.classes to authenticated;

-- 2. Dodo's payment id on the booking: stops one payment creating two bookings.
alter table public.bookings add column payment_id text;
create unique index bookings_payment_id_key on public.bookings (payment_id) where payment_id is not null;

-- 3. A paid booking from one Dodo payment. Called by the webhook (service role) once per event.
--    Returns what it did, which is also stored in billing_events.outcome:
--      applied            booking created
--      duplicate          this webhook-id was handled before
--      no_user / no_class the payment names an account or class that does not exist
--      product_mismatch   the payment was for a different product than the class has now
--                         (the price changed during checkout): support needs to look
--      already_booked     the learner already had a paid booking: support needs to refund one
create or replace function public.apply_class_payment(
  p_webhook_id text,
  p_event_at timestamptz,
  p_payment_id text,
  p_user_id uuid,
  p_class_id uuid,
  p_product_id text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_class public.classes%rowtype;
  v_class_found boolean;
  v_user uuid;
  v_outcome text;
begin
  -- Claim the webhook-id first: a second delivery of the same event stops here.
  insert into public.billing_events (webhook_id, event_type, event_at, outcome)
  values (p_webhook_id, 'payment.succeeded', p_event_at, 'pending')
  on conflict (webhook_id) do nothing;
  if not found then
    return 'duplicate';
  end if;

  select * into v_class from public.classes where id = p_class_id for update;
  v_class_found := found;
  -- billing_events.user_id is a foreign key, so only keep the id when the account exists.
  select id into v_user from public.profiles where id = p_user_id;

  if v_user is null then
    v_outcome := 'no_user';
  elsif not v_class_found then
    v_outcome := 'no_class';
  elsif v_class.dodo_product_id is distinct from p_product_id then
    v_outcome := 'product_mismatch';
  elsif exists (select 1 from public.bookings where payment_id = p_payment_id) then
    v_outcome := 'duplicate';
  elsif exists (
    select 1 from public.bookings
    where learner_id = v_user and class_id = p_class_id and status in ('paid', 'attended')
  ) then
    v_outcome := 'already_booked';
  else
    -- amount_cents is the cook's class price; the service fee is not part of it.
    insert into public.bookings (learner_id, class_id, guests, amount_cents, status, payment_id)
    values (v_user, p_class_id, 1, v_class.price_cents, 'paid', p_payment_id);
    v_outcome := 'applied';
  end if;

  update public.billing_events
     set outcome = v_outcome, user_id = v_user
   where webhook_id = p_webhook_id;
  return v_outcome;
end;
$$;

-- 4. A full refund of a class payment: the booking stops giving access.
--      applied      booking marked refunded
--      duplicate    this webhook-id was handled before
--      no_booking   no booking for that payment (or already refunded)
create or replace function public.apply_class_refund(
  p_webhook_id text,
  p_event_at timestamptz,
  p_payment_id text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_outcome text;
begin
  insert into public.billing_events (webhook_id, event_type, event_at, outcome)
  values (p_webhook_id, 'refund.succeeded', p_event_at, 'pending')
  on conflict (webhook_id) do nothing;
  if not found then
    return 'duplicate';
  end if;

  update public.bookings
     set status = 'refunded'
   where payment_id = p_payment_id and status in ('paid', 'attended')
  returning learner_id into v_user;

  v_outcome := case when found then 'applied' else 'no_booking' end;

  update public.billing_events
     set outcome = v_outcome, user_id = v_user
   where webhook_id = p_webhook_id;
  return v_outcome;
end;
$$;

revoke all on function public.apply_class_payment(text, timestamptz, text, uuid, uuid, text)
  from public, anon, authenticated;
grant execute on function public.apply_class_payment(text, timestamptz, text, uuid, uuid, text)
  to service_role;
revoke all on function public.apply_class_refund(text, timestamptz, text)
  from public, anon, authenticated;
grant execute on function public.apply_class_refund(text, timestamptz, text) to service_role;
