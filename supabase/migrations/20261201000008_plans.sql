-- Migration 8: Plans (Free and Plus) and monthly scan allowances for signed-in accounts.
-- Free: 30 scans a month. Plus ($20 a month): 500 scans a month and 20% off live classes.
-- Keep these numbers in step with lib/pricing.ts.
-- TODO(product): yearly billing, free trial, and what happens on cancel are not decided yet.

-- The plan lives on the profile. People can read it but never write it: migration 4 grants
-- `authenticated` update on (full_name, avatar_url, caption_lang, city) only, so these new
-- columns are read-only to them. Only the payments webhook (service role) changes them,
-- through set_plan() below.
alter table public.profiles
  add column plan text not null default 'free' check (plan in ('free', 'plus')),
  add column plan_renews_at timestamptz,
  add column billing_customer_id text;

-- Used by the payments webhook (service role). Not callable by learners.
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
  if p_plan not in ('free', 'plus') then
    raise exception 'invalid plan';
  end if;
  update public.profiles
     set plan = p_plan,
         plan_renews_at = p_renews_at,
         billing_customer_id = coalesce(p_customer_id, billing_customer_id)
   where id = p_user_id;
end;
$$;

revoke all on function public.set_plan(uuid, text, timestamptz, text) from public, anon, authenticated;
grant execute on function public.set_plan(uuid, text, timestamptz, text) to service_role;

-- What a plan allows. One place in SQL; lib/pricing.ts holds the same numbers for the UI.
create or replace function public.plan_scan_limit(p_plan text)
returns int
language sql
immutable
set search_path = ''
as $$
  select case p_plan when 'plus' then 500 else 30 end
$$;

-- Plus counts only while it is paid up; a lapsed renewal falls back to Free limits.
create or replace function public.current_plan(p_user_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p.plan = 'plus' and (p.plan_renews_at is null or p.plan_renews_at > now()) then 'plus'
    else 'free'
  end
  from public.profiles p
  where p.id = p_user_id
$$;

-- Scans used per account per calendar month (UTC).
create table public.user_scan_usage (
  user_id uuid not null references public.profiles(id) on delete cascade,
  month date not null default date_trunc('month', current_date)::date,
  used int not null default 0,
  primary key (user_id, month)
);
-- RLS on with no policies: only the functions below can read or write it.
alter table public.user_scan_usage enable row level security;

-- Uses one scan for the signed-in person. Returns how many are left this month, or -1 when
-- none were left. The limit comes from their plan here, never from the caller.
create or replace function public.claim_user_scan()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_limit int;
  v_used int;
begin
  if v_uid is null then
    raise exception 'not signed in';
  end if;
  v_limit := public.plan_scan_limit(public.current_plan(v_uid));

  insert into public.user_scan_usage as u (user_id, month, used)
  values (v_uid, date_trunc('month', current_date)::date, 1)
  on conflict (user_id, month) do update
    set used = u.used + 1
    where u.used < v_limit
  returning used into v_used;

  if v_used is null then
    return -1;
  end if;
  return v_limit - v_used;
end;
$$;

-- Plan, limit and scans left this month for the signed-in person (for the Scan page).
create or replace function public.user_scans_left()
returns table (plan text, scan_limit int, remaining int)
language sql
stable
security definer
set search_path = ''
as $$
  with p as (select public.current_plan(auth.uid()) as plan)
  select
    p.plan,
    public.plan_scan_limit(p.plan),
    greatest(0, public.plan_scan_limit(p.plan) - coalesce((
      select used from public.user_scan_usage
       where user_id = auth.uid() and month = date_trunc('month', current_date)::date
    ), 0))
  from p
  where auth.uid() is not null
$$;

revoke all on function public.claim_user_scan() from public, anon;
revoke all on function public.user_scans_left() from public, anon;
grant execute on function public.claim_user_scan() to authenticated;
grant execute on function public.user_scans_left() to authenticated;

-- Bookings remember the discount they got, so refunds and cook payouts stay right after a
-- person leaves Plus.
alter table public.bookings
  add column plan_at_booking text not null default 'free' check (plan_at_booking in ('free', 'plus')),
  add column discount_cents integer not null default 0 check (discount_cents >= 0);

-- Old monthly counters: keep last month (for support questions), drop anything older.
create extension if not exists pg_cron;

select cron.schedule(
  'purge-user-scan-usage',
  '29 3 2 * *',
  $$delete from public.user_scan_usage where month < (date_trunc('month', current_date) - interval '1 month')::date$$
);
