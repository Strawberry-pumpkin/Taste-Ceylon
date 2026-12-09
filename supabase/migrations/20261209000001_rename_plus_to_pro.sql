-- Rename the paid plan from "plus" to "pro". Price and allowances stay the same:
-- Pro is $20 a month, 50 scans a month, 20% off live classes (see lib/pricing.ts).
-- Run this before deploying the app code that uses 'pro'.

-- profiles.plan
alter table public.profiles drop constraint if exists profiles_plan_check;
update public.profiles set plan = 'pro' where plan = 'plus';
alter table public.profiles
  add constraint profiles_plan_check check (plan in ('free', 'pro'));

-- bookings.plan_at_booking (history of which plan a booking was discounted under)
alter table public.bookings drop constraint if exists bookings_plan_at_booking_check;
update public.bookings set plan_at_booking = 'pro' where plan_at_booking = 'plus';
alter table public.bookings
  add constraint bookings_plan_at_booking_check check (plan_at_booking in ('free', 'pro'));

-- Used by the payments webhook (service role). Same signature, so migration 8's grants still apply.
create or replace function public.set_plan(
  p_user_id uuid,
  p_plan text,
  p_renews_at timestamptz,
  p_customer_id text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_plan not in ('free', 'pro') then
    raise exception 'invalid plan';
  end if;
  update public.profiles
     set plan = p_plan,
         plan_renews_at = p_renews_at,
         billing_customer_id = coalesce(p_customer_id, billing_customer_id)
   where id = p_user_id;
end;
$$;

-- What a plan allows. lib/pricing.ts (SCANS_PER_MONTH) holds the same numbers for the UI.
create or replace function public.plan_scan_limit(p_plan text)
returns int
language sql
immutable
set search_path = ''
as $$
  select case p_plan when 'pro' then 50 else 10 end
$$;

-- Pro counts only while it is paid up; a lapsed renewal falls back to Free limits.
create or replace function public.current_plan(p_user_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p.plan = 'pro' and (p.plan_renews_at is null or p.plan_renews_at > now()) then 'pro'
    else 'free'
  end
  from public.profiles p
  where p.id = p_user_id
$$;
