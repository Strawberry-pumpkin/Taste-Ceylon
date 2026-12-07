-- Migration 10: Lower monthly scan allowances. Free: 10 scans a month. Plus: 50 scans a month.
-- lib/pricing.ts (SCANS_PER_MONTH) holds the same numbers for the UI: change both together.

create or replace function public.plan_scan_limit(p_plan text)
returns int
language sql
immutable
set search_path = ''
as $$
  select case p_plan when 'plus' then 50 else 10 end
$$;
