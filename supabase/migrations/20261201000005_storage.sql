-- Migration 5: Storage buckets (avatars public, cook-docs private).

insert into storage.buckets (id, name, public)
values
  ('avatars', 'avatars', true),
  ('cook-docs', 'cook-docs', false)
on conflict (id) do nothing;

-- Avatars: anyone can read, authenticated user can upload/update/delete their own (<uid>.jpg)
create policy "avatars public read"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'avatars');

create policy "avatars owner upload"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (name = auth.uid()::text || '.jpg' or (storage.foldername(name))[1] = auth.uid()::text)
  );

create policy "avatars owner update"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatars'
    and (name = auth.uid()::text || '.jpg' or (storage.foldername(name))[1] = auth.uid()::text)
  );

-- Cook docs: private to owner (<uid>/<file>) and staff (aal2)
create policy "cook-docs owner read"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'cook-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "cook-docs owner upload"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'cook-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "cook-docs staff read"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'cook-docs'
    and public.is_staff()
  );
