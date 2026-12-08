-- Remove the aal2 (2-step verification) requirement for staff access.
create or replace function public.is_staff()
returns boolean
language sql
stable
as $$
  select public.my_role() in ('moderator', 'support', 'admin')
$$;

drop policy if exists "admin reads user_roles" on public.user_roles;
create policy "admin reads user_roles"
  on public.user_roles for select to authenticated
  using (public.my_role() = 'admin');
