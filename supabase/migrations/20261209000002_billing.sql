-- Billing for the Pro plan (Dodo Payments). Run after 20261209000001_rename_plus_to_pro.sql.
--
-- Rules (CLAUDE.md > Plans): Pro is for learners only. After cancelling, Pro lasts until the end
-- of the month already paid for; a failed renewal ends it straight away.
--
-- The payments webhook (service role) calls apply_billing_event() once per Dodo event. It:
--   1. records the event's webhook-id, so a retried delivery is ignored (Dodo retries up to 8x);
--   2. ignores events older than the last one applied (Dodo may deliver out of order);
--   3. ignores downgrades from an old subscription once the person has a newer one;
--   4. only grants Pro to learners;
--   5. writes the plan state the webhook worked out from the event.
-- All in one transaction, so two deliveries of the same event can't both apply.

-- 1. Subscription state on the profile. People can read their own row but not change these:
--    migration 4 grants `authenticated` update on (full_name, avatar_url, caption_lang, city) only.
alter table public.profiles
  add column billing_subscription_id text,
  -- Dodo's subscription status, for the UI ("Payment failed, update your card"). null = never subscribed.
  add column plan_status text
    check (plan_status in ('pending', 'active', 'on_hold', 'paused', 'cancelled', 'failed', 'expired')),
  -- true once the person cancels: Pro stays until plan_renews_at, then does not renew.
  add column plan_cancel_at_period_end boolean not null default false,
  -- Timestamp of the last Dodo event applied, to drop older events that arrive late.
  add column plan_updated_at timestamptz;

create unique index profiles_billing_subscription_id_key
  on public.profiles (billing_subscription_id)
  where billing_subscription_id is not null;

create index profiles_billing_customer_id_idx
  on public.profiles (billing_customer_id)
  where billing_customer_id is not null;

-- 2. Every webhook delivery we have handled, keyed by Dodo's `webhook-id` header.
--    Only what support needs to trace an event: no payload, emails or card details.
create table public.billing_events (
  webhook_id text primary key,
  event_type text not null,
  event_at timestamptz not null,
  subscription_id text,
  user_id uuid references public.profiles(id) on delete set null,
  -- What apply_billing_event() did: applied, duplicate, stale, other_subscription, no_user, not_learner.
  outcome text not null,
  received_at timestamptz not null default now()
);
-- RLS on with no policies: only the service role (webhook) and security-definer functions use it.
alter table public.billing_events enable row level security;
revoke all on public.billing_events from public, anon, authenticated;

create index billing_events_user_id_idx on public.billing_events (user_id, received_at desc);

-- 3. Apply one Dodo event. Returns the outcome (see billing_events.outcome).
--    p_user_id comes from the checkout's metadata.user_id; when it is missing, the person is found
--    by subscription id, then by Dodo customer id.
create or replace function public.apply_billing_event(
  p_webhook_id text,
  p_event_type text,
  p_event_at timestamptz,
  p_user_id uuid,
  p_customer_id text,
  p_subscription_id text,
  p_plan text,
  p_plan_status text,
  p_renews_at timestamptz,
  p_cancel_at_period_end boolean
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_profile public.profiles%rowtype;
  v_outcome text;
begin
  if p_plan not in ('free', 'pro') then
    raise exception 'invalid plan';
  end if;

  -- Claim the webhook-id first: a second delivery of the same event stops here.
  insert into public.billing_events (webhook_id, event_type, event_at, subscription_id, outcome)
  values (p_webhook_id, p_event_type, p_event_at, p_subscription_id, 'pending')
  on conflict (webhook_id) do nothing;
  if not found then
    return 'duplicate';
  end if;

  v_user := coalesce(
    p_user_id,
    (select id from public.profiles where billing_subscription_id = p_subscription_id),
    (select id from public.profiles where billing_customer_id = p_customer_id)
  );

  -- Lock the row so two different events for one person apply one after the other.
  select * into v_profile from public.profiles where id = v_user for update;

  if not found then
    v_outcome := 'no_user';
  elsif v_profile.plan_updated_at is not null and p_event_at < v_profile.plan_updated_at then
    v_outcome := 'stale';
  elsif v_profile.billing_subscription_id is not null
    and p_subscription_id is distinct from v_profile.billing_subscription_id
    and p_plan <> 'pro' then
    -- An old subscription ending must not take away a newer one.
    v_outcome := 'other_subscription';
  elsif p_plan = 'pro' and (
    v_profile.role <> 'learner'::public.app_role
    or exists (select 1 from public.user_roles r where r.user_id = v_user)
  ) then
    v_outcome := 'not_learner';
  else
    update public.profiles
       set plan = p_plan,
           plan_status = p_plan_status,
           plan_renews_at = p_renews_at,
           plan_cancel_at_period_end = coalesce(p_cancel_at_period_end, false),
           billing_customer_id = coalesce(p_customer_id, billing_customer_id),
           billing_subscription_id = coalesce(p_subscription_id, billing_subscription_id),
           plan_updated_at = p_event_at
     where id = v_user;
    v_outcome := 'applied';
  end if;

  update public.billing_events
     set outcome = v_outcome, user_id = v_user
   where webhook_id = p_webhook_id;
  return v_outcome;
end;
$$;

revoke all on function public.apply_billing_event(
  text, text, timestamptz, uuid, text, text, text, text, timestamptz, boolean
) from public, anon, authenticated;
grant execute on function public.apply_billing_event(
  text, text, timestamptz, uuid, text, text, text, text, timestamptz, boolean
) to service_role;

-- 4. Drop handled events after 90 days. Dodo stops retrying within about two days, so this only
--    keeps a trail for support questions.
-- TODO(product): confirm how long billing event records are kept (90 days assumed).
create extension if not exists pg_cron;

select cron.schedule(
  'purge-billing-events',
  '41 3 * * *',
  $$delete from public.billing_events where received_at < now() - interval '90 days'$$
);
