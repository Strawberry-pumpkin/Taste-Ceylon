-- Migration 9: Scanning needs an account, so guest scans (migration 7) are gone.
-- Drops the guest counter table, its functions and its nightly cleanup job.

-- The cleanup job only exists if pg_cron is installed; skip it otherwise.
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'cron') then
    execute $q$
      select cron.unschedule(jobid) from cron.job where jobname = 'purge-guest-scan-quota'
    $q$;
  end if;
end;
$$;

drop function if exists public.claim_guest_scan(text, int);
drop function if exists public.guest_scans_left(text, int);
drop table if exists public.guest_scan_quota;
