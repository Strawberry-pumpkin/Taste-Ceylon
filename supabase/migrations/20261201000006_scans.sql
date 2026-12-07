-- Migration 6: Scanned dishes (Recipes > "Scanned dishes").
-- One row per scan: the person's photo (private bucket "scan-photos") plus the recognition result.
-- Scans are kept for 30 days (CLAUDE.md > Services).

create table public.scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  scanned_at timestamptz not null default now(),
  -- "<user_id>/<scan id>.jpg" in the scan-photos bucket
  photo_path text not null,
  -- Recipe slug the scan matched (content/recipes.ts); also inside result, kept here for queries.
  dish_id text not null,
  -- DishRecognition as returned by the recognizer: name, sinhalaName, confidence,
  -- ingredients, allergens, alternatives.
  result jsonb not null
);
create index idx_scans_user_scanned_at on public.scans(user_id, scanned_at desc);
alter table public.scans enable row level security;

create policy "own scans select"
  on public.scans for select to authenticated
  using (user_id = auth.uid());

create policy "own scans insert"
  on public.scans for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.is_active()
    and photo_path like auth.uid()::text || '/%'
  );

create policy "own scans delete"
  on public.scans for delete to authenticated
  using (user_id = auth.uid());

-- No update policy: a scan is never edited.

-- Realtime: a scan made on one device appears on the person's other devices.
alter publication supabase_realtime add table public.scans;

-- Photos: private, owner folder only, small JPEG thumbnails (the app uploads about 15-30 KB).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('scan-photos', 'scan-photos', false, 1048576, array['image/jpeg'])
on conflict (id) do nothing;

create policy "scan-photos owner read"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'scan-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "scan-photos owner upload"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'scan-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "scan-photos owner delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'scan-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 30-day retention.
-- The app deletes a person's expired scans (row and photo) each time it loads their list.
-- This nightly job is the backstop for people who never come back: it removes the rows.
-- TODO: their photos stay in the bucket (deleting storage.objects with SQL does not delete
-- the file). Add a scheduled Edge Function that removes photos with no matching scan row.
create extension if not exists pg_cron;

select cron.schedule(
  'purge-expired-scans',
  '17 3 * * *',
  $$delete from public.scans where scanned_at < now() - interval '30 days'$$
);
