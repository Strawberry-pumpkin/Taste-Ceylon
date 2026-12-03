-- Migration 6: let a cook mark their own published class live or not live.
--
-- RLS only lets cooks update classes that are draft or sent back, so a published class cannot
-- be touched directly. This function is the one safe way to flip `is_live`: it checks that the
-- caller is an active cook and owns the class, and changes nothing else.

create or replace function public.set_class_live(p_class_id uuid, p_live boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if not public.is_active() then
    raise exception 'Account is not active';
  end if;

  update public.classes
  set is_live = p_live, updated_at = now()
  where id = p_class_id
    and cook_id = auth.uid()
    and review_status = 'published';

  if not found then
    raise exception 'Class not found, not published, or not yours to run';
  end if;
end;
$$;

revoke execute on function public.set_class_live(uuid, boolean) from public, anon;
grant execute on function public.set_class_live(uuid, boolean) to authenticated;
