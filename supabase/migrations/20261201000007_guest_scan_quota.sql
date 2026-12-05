-- Migration 7: Free scans for guests (3 a day). Scanning calls a paid AI API, so people who
-- are not signed in get a small daily allowance; signed-in accounts are not limited here.
-- Guests are counted by a salted hash of their network address (no raw IPs are stored).
-- The day is the database's current_date (UTC on Supabase).

create table public.guest_scan_quota (
  key text not null,  -- sha256 hex of salt + IP, made on the server
  day date not null default current_date,
  used int not null default 0,
  primary key (key, day)
);
-- RLS on with no policies: only the functions below can read or write it.
alter table public.guest_scan_quota enable row level security;

-- Uses one free scan. Returns how many are left today, or -1 when none were left.
-- Called by the scan server action BEFORE the AI request. There is deliberately no way to
-- give a scan back: anyone can call these functions, and a refund could be abused.
create or replace function public.claim_guest_scan(p_key text, p_limit int)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_used int;
begin
  if p_key is null or p_key !~ '^[0-9a-f]{64}$' or p_limit is null or p_limit < 1 then
    raise exception 'invalid guest scan request';
  end if;

  insert into public.guest_scan_quota as q (key, day, used)
  values (p_key, current_date, 1)
  on conflict (key, day) do update
    set used = q.used + 1
    where q.used < p_limit
  returning used into v_used;

  if v_used is null then
    return -1;
  end if;
  return p_limit - v_used;
end;
$$;

-- How many free scans are left today, without using one (for the Scan page).
create or replace function public.guest_scans_left(p_key text, p_limit int)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select greatest(
    0,
    p_limit - coalesce(
      (select used from public.guest_scan_quota where key = p_key and day = current_date),
      0
    )
  )
$$;

revoke all on function public.claim_guest_scan(text, int) from public;
revoke all on function public.guest_scans_left(text, int) from public;
grant execute on function public.claim_guest_scan(text, int) to anon, authenticated;
grant execute on function public.guest_scans_left(text, int) to anon, authenticated;

-- Old counters are useless after their day: clear them nightly (pg_cron, see migration 6).
create extension if not exists pg_cron;

select cron.schedule(
  'purge-guest-scan-quota',
  '23 3 * * *',
  $$delete from public.guest_scan_quota where day < current_date - 1$$
);
