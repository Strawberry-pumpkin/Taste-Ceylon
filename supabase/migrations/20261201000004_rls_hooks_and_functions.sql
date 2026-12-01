-- Migration 4: Custom Access Token Hook, RLS policies, column grants,
-- and security definer functions for cook onboarding and admin decisions.

-- 1. Custom Access Token Hook (turn on under Authentication -> Hooks in Supabase Dashboard)
create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  r text;
begin
  select coalesce(
    (select role::text from public.user_roles where user_id = (event->>'user_id')::uuid),
    (select role::text from public.profiles where id = (event->>'user_id')::uuid),
    'learner'
  ) into r;

  return jsonb_set(event, '{claims,user_role}', to_jsonb(r));
end;
$$;

grant usage on schema public to supabase_auth_admin;
grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;
revoke execute on function public.custom_access_token_hook(jsonb) from authenticated, anon, public;
grant select on public.user_roles, public.profiles to supabase_auth_admin;

-- 2. Policy helpers
create or replace function public.my_role()
returns text
language sql
stable
as $$
  select coalesce(auth.jwt()->>'user_role', 'learner')
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
as $$
  select public.my_role() in ('moderator', 'support', 'admin')
    and (auth.jwt()->>'aal') = 'aal2'
$$;

create or replace function public.is_active()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and status = 'active'
  )
$$;

-- 3. Column grants (prevent users from modifying their own role or status)
revoke update on public.profiles from authenticated;
grant update (full_name, avatar_url, caption_lang, city) on public.profiles to authenticated;

revoke update on public.cook_profiles from authenticated;
grant update (bio, region, speciality, teach_langs, id_doc_path, food_safety_doc_path, kitchen_video_path)
  on public.cook_profiles to authenticated;

revoke insert, update, delete on public.admin_actions from authenticated, anon;

-- 4. RLS Policies

-- profiles
create policy "auth hook reads profiles"
  on public.profiles for select to supabase_auth_admin using (true);

create policy "read own profile"
  on public.profiles for select to authenticated
  using (id = auth.uid());

create policy "update own profile"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "public reads approved cook profiles"
  on public.profiles for select to anon, authenticated
  using (
    role = 'cook'
    and status = 'active'
    and exists (
      select 1 from public.cook_profiles cp
      where cp.user_id = profiles.id and cp.review_status = 'approved'
    )
  );

create policy "staff reads all profiles"
  on public.profiles for select to authenticated
  using (public.is_staff());

-- user_roles
create policy "auth hook reads roles"
  on public.user_roles for select to supabase_auth_admin using (true);

create policy "admin reads user_roles"
  on public.user_roles for select to authenticated
  using (public.my_role() = 'admin' and (auth.jwt()->>'aal') = 'aal2');

-- cook_profiles
create policy "everyone reads approved cooks"
  on public.cook_profiles for select to anon, authenticated
  using (review_status = 'approved');

create policy "cook reads own cook_profile"
  on public.cook_profiles for select to authenticated
  using (user_id = auth.uid());

create policy "cook updates own cook_profile"
  on public.cook_profiles for update to authenticated
  using (user_id = auth.uid() and public.is_active())
  with check (user_id = auth.uid());

create policy "staff reads all cook_profiles"
  on public.cook_profiles for select to authenticated
  using (public.is_staff());

-- classes
create policy "everyone reads published classes"
  on public.classes for select to anon, authenticated
  using (review_status = 'published');

create policy "cook reads own classes"
  on public.classes for select to authenticated
  using (cook_id = auth.uid());

create policy "cook inserts own classes"
  on public.classes for insert to authenticated
  with check (
    cook_id = auth.uid()
    and public.is_active()
    and review_status in ('draft', 'pending')
  );

create policy "cook updates own editable classes"
  on public.classes for update to authenticated
  using (cook_id = auth.uid() and review_status in ('draft', 'sent_back') and public.is_active())
  with check (cook_id = auth.uid() and review_status in ('draft', 'pending'));

create policy "staff reads all classes"
  on public.classes for select to authenticated
  using (public.is_staff());

-- bookings
create policy "learner reads own bookings"
  on public.bookings for select to authenticated
  using (learner_id = auth.uid());

create policy "cook reads bookings for own classes"
  on public.bookings for select to authenticated
  using (
    exists (
      select 1 from public.classes c
      where c.id = bookings.class_id and c.cook_id = auth.uid()
    )
  );

create policy "staff reads all bookings"
  on public.bookings for select to authenticated
  using (public.is_staff());

-- saved_recipes
create policy "own saved_recipes select"
  on public.saved_recipes for select to authenticated
  using (user_id = auth.uid());

create policy "own saved_recipes insert"
  on public.saved_recipes for insert to authenticated
  with check (user_id = auth.uid() and public.is_active());

create policy "own saved_recipes delete"
  on public.saved_recipes for delete to authenticated
  using (user_id = auth.uid());

-- reports
create policy "users file reports"
  on public.reports for insert to authenticated
  with check (reporter_id = auth.uid() and source = 'users' and public.is_active());

create policy "staff reads all reports"
  on public.reports for select to authenticated
  using (public.is_staff());

-- refund_requests
create policy "learner reads own refund_requests"
  on public.refund_requests for select to authenticated
  using (learner_id = auth.uid());

create policy "learner inserts own refund_requests"
  on public.refund_requests for insert to authenticated
  with check (learner_id = auth.uid() and public.is_active());

create policy "staff reads all refund_requests"
  on public.refund_requests for select to authenticated
  using (public.is_staff());

-- admin_actions
create policy "staff reads admin_actions"
  on public.admin_actions for select to authenticated
  using (public.is_staff());

-- 5. Security definer functions

-- Allows a newly signed-up OAuth learner to choose "teach"
create or replace function public.become_cook()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  current_role public.app_role;
begin
  if uid is null then
    raise exception 'Authentication required';
  end if;

  if exists (select 1 from public.user_roles where user_id = uid) then
    raise exception 'Staff accounts cannot switch to cook';
  end if;

  select role into current_role from public.profiles where id = uid;
  if current_role is null then
    raise exception 'Profile not found';
  end if;

  update public.profiles
  set role = 'cook'::public.app_role
  where id = uid and status = 'active';

  insert into public.cook_profiles (user_id)
  values (uid)
  on conflict (user_id) do nothing;
end;
$$;

grant execute on function public.become_cook() to authenticated;

-- Admin: decide a report case
create or replace function public.decide_case(
  p_id uuid,
  p_decision text,
  p_reason text,
  p_note text default null,
  p_undo boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_report public.reports%rowtype;
begin
  if not public.is_staff() then
    raise exception 'Staff aal2 authentication required';
  end if;
  if length(trim(coalesce(p_reason, ''))) = 0 then
    raise exception 'Reason is required';
  end if;
  if p_decision not in ('dismiss', 'warn', 'remove_content', 'refund', 'suspend') then
    raise exception 'Invalid case decision';
  end if;

  select * into v_report from public.reports where id = p_id for update;
  if not found then
    raise exception 'Case not found';
  end if;

  if p_undo then
    update public.reports
    set status = 'open', decision = null, decided_by = null, decided_at = null
    where id = p_id;

    if p_decision = 'suspend' and v_report.subject_user_id is not null then
      update public.profiles
      set status = 'active', suspended_reason = null
      where id = v_report.subject_user_id;
    elsif p_decision = 'remove_content' and v_report.class_id is not null then
      update public.classes
      set review_status = 'pending', fix_note = null
      where id = v_report.class_id;
    elsif p_decision = 'refund' and v_report.class_id is not null then
      update public.refund_requests rr
      set status = 'pending', decided_by = null, decided_at = null
      from public.bookings b
      where rr.booking_id = b.id
        and b.class_id = v_report.class_id
        and rr.status = 'approved';
    end if;

    update public.admin_actions
    set undone_at = now()
    where id = (
      select id from public.admin_actions
      where target_type = 'report'
        and target_id = p_id::text
        and undone_at is null
      order by created_at desc
      limit 1
    );

    insert into public.admin_actions (actor_id, action, target_type, target_id, reason, note)
    values (v_actor, 'undo_' || p_decision, 'report', p_id::text, p_reason, p_note);
    return;
  end if;

  update public.reports
  set status = 'done',
      decision = p_decision,
      decided_by = v_actor,
      decided_at = now()
  where id = p_id;

  if p_decision = 'suspend' and v_report.subject_user_id is not null then
    update public.profiles
    set status = 'suspended', suspended_reason = p_reason
    where id = v_report.subject_user_id;
  elsif p_decision = 'remove_content' and v_report.class_id is not null then
    update public.classes
    set review_status = 'sent_back', fix_note = p_reason
    where id = v_report.class_id;
  elsif p_decision = 'refund' and v_report.class_id is not null then
    update public.refund_requests rr
    set status = 'approved', decided_by = v_actor, decided_at = now()
    from public.bookings b
    where rr.booking_id = b.id
      and b.class_id = v_report.class_id
      and rr.status = 'pending';

    update public.bookings
    set status = 'refunded'
    where class_id = v_report.class_id
      and (v_report.reporter_id is null or learner_id = v_report.reporter_id);
  end if;

  insert into public.admin_actions (actor_id, action, target_type, target_id, reason, note)
  values (v_actor, 'case_' || p_decision, 'report', p_id::text, p_reason, p_note);
end;
$$;

grant execute on function public.decide_case(uuid, text, text, text, boolean) to authenticated;

-- Admin: decide a cook application
create or replace function public.decide_cook(
  p_user_id uuid,
  p_decision text,
  p_reason text,
  p_undo boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_next_status text;
begin
  if not public.is_staff() then
    raise exception 'Staff aal2 authentication required';
  end if;
  if length(trim(coalesce(p_reason, ''))) = 0 then
    raise exception 'Reason is required';
  end if;
  if p_decision not in ('approve', 'changes', 'reject') then
    raise exception 'Invalid cook decision';
  end if;

  if p_undo then
    update public.cook_profiles
    set review_status = 'pending', review_note = null, updated_at = now()
    where user_id = p_user_id;

    update public.admin_actions
    set undone_at = now()
    where id = (
      select id from public.admin_actions
      where target_type = 'cook_profile'
        and target_id = p_user_id::text
        and undone_at is null
      order by created_at desc
      limit 1
    );

    insert into public.admin_actions (actor_id, action, target_type, target_id, reason)
    values (v_actor, 'undo_cook_' || p_decision, 'cook_profile', p_user_id::text, p_reason);
    return;
  end if;

  v_next_status := case p_decision
    when 'approve' then 'approved'
    when 'changes' then 'changes'
    else 'rejected'
  end;

  update public.cook_profiles
  set review_status = v_next_status,
      review_note = p_reason,
      id_checked = case when p_decision = 'approve' then true else id_checked end,
      food_safety_checked = case when p_decision = 'approve' then true else food_safety_checked end,
      kitchen_video_checked = case when p_decision = 'approve' then true else kitchen_video_checked end,
      trial_done = case when p_decision = 'approve' then true else trial_done end,
      updated_at = now()
  where user_id = p_user_id;

  insert into public.admin_actions (actor_id, action, target_type, target_id, reason)
  values (v_actor, 'cook_' || p_decision, 'cook_profile', p_user_id::text, p_reason);
end;
$$;

grant execute on function public.decide_cook(uuid, text, text, boolean) to authenticated;

-- Admin: decide class content
create or replace function public.decide_content(
  p_class_id uuid,
  p_decision text,
  p_fix_note text,
  p_undo boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_reason text := coalesce(nullif(trim(p_fix_note), ''), 'Content review decision');
begin
  if not public.is_staff() then
    raise exception 'Staff aal2 authentication required';
  end if;
  if p_decision not in ('publish', 'send_back') then
    raise exception 'Invalid content decision';
  end if;
  if p_decision = 'send_back' and length(trim(coalesce(p_fix_note, ''))) = 0 then
    raise exception 'Fix note is required when sending back';
  end if;

  if p_undo then
    update public.classes
    set review_status = 'pending', updated_at = now()
    where id = p_class_id;

    update public.admin_actions
    set undone_at = now()
    where id = (
      select id from public.admin_actions
      where target_type = 'class'
        and target_id = p_class_id::text
        and undone_at is null
      order by created_at desc
      limit 1
    );

    insert into public.admin_actions (actor_id, action, target_type, target_id, reason)
    values (v_actor, 'undo_content_' || p_decision, 'class', p_class_id::text, v_reason);
    return;
  end if;

  update public.classes
  set review_status = case when p_decision = 'publish' then 'published' else 'sent_back' end,
      fix_note = case when p_decision = 'publish' then null else p_fix_note end,
      updated_at = now()
  where id = p_class_id;

  insert into public.admin_actions (actor_id, action, target_type, target_id, reason)
  values (v_actor, 'content_' || p_decision, 'class', p_class_id::text, v_reason);
end;
$$;

grant execute on function public.decide_content(uuid, text, text, boolean) to authenticated;

-- Admin: decide refund request
create or replace function public.decide_refund(
  p_id uuid,
  p_decision text,
  p_reason text,
  p_undo boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_refund public.refund_requests%rowtype;
begin
  if not public.is_staff() then
    raise exception 'Staff aal2 authentication required';
  end if;
  if length(trim(coalesce(p_reason, ''))) = 0 then
    raise exception 'Reason is required';
  end if;
  if p_decision not in ('approve', 'decline') then
    raise exception 'Invalid refund decision';
  end if;

  select * into v_refund from public.refund_requests where id = p_id for update;
  if not found then
    raise exception 'Refund request not found';
  end if;

  if p_undo then
    update public.refund_requests
    set status = 'pending', decided_by = null, decided_at = null
    where id = p_id;

    update public.bookings
    set status = 'paid'
    where id = v_refund.booking_id and status = 'refunded';

    update public.admin_actions
    set undone_at = now()
    where id = (
      select id from public.admin_actions
      where target_type = 'refund_request'
        and target_id = p_id::text
        and undone_at is null
      order by created_at desc
      limit 1
    );

    insert into public.admin_actions (actor_id, action, target_type, target_id, reason)
    values (v_actor, 'undo_refund_' || p_decision, 'refund_request', p_id::text, p_reason);
    return;
  end if;

  update public.refund_requests
  set status = case when p_decision = 'approve' then 'approved' else 'declined' end,
      decided_by = v_actor,
      decided_at = now()
  where id = p_id;

  if p_decision = 'approve' then
    update public.bookings set status = 'refunded' where id = v_refund.booking_id;
  end if;

  insert into public.admin_actions (actor_id, action, target_type, target_id, reason)
  values (v_actor, 'refund_' || p_decision, 'refund_request', p_id::text, p_reason);
end;
$$;

grant execute on function public.decide_refund(uuid, text, text, boolean) to authenticated;

-- Admin: suspend or reactivate a user
create or replace function public.set_user_status(
  p_user_id uuid,
  p_status text,
  p_reason text,
  p_undo boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_next_status text;
begin
  if not public.is_staff() then
    raise exception 'Staff aal2 authentication required';
  end if;
  if length(trim(coalesce(p_reason, ''))) = 0 then
    raise exception 'Reason is required';
  end if;
  if p_status not in ('active', 'suspended') then
    raise exception 'Invalid status';
  end if;

  if p_undo then
    v_next_status := case when p_status = 'suspended' then 'active' else 'suspended' end;
    update public.profiles
    set status = v_next_status,
        suspended_reason = case when v_next_status = 'suspended' then p_reason else null end
    where id = p_user_id;

    update public.admin_actions
    set undone_at = now()
    where id = (
      select id from public.admin_actions
      where target_type = 'profile'
        and target_id = p_user_id::text
        and undone_at is null
      order by created_at desc
      limit 1
    );

    insert into public.admin_actions (actor_id, action, target_type, target_id, reason)
    values (v_actor, 'undo_user_' || p_status, 'profile', p_user_id::text, p_reason);
    return;
  end if;

  update public.profiles
  set status = p_status,
      suspended_reason = case when p_status = 'suspended' then p_reason else null end
  where id = p_user_id;

  insert into public.admin_actions (actor_id, action, target_type, target_id, reason)
  values (v_actor, 'user_' || p_status, 'profile', p_user_id::text, p_reason);
end;
$$;

grant execute on function public.set_user_status(uuid, text, text, boolean) to authenticated;

-- Admin: live class moderation actions (logged to admin_actions)
create or replace function public.admin_log_live_action(
  p_class_id uuid,
  p_action text,
  p_reason text,
  p_target_user_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
begin
  if not public.is_staff() then
    raise exception 'Staff aal2 authentication required';
  end if;
  if length(trim(coalesce(p_reason, ''))) = 0 then
    raise exception 'Reason is required';
  end if;
  if p_action not in ('remove_participant', 'end_class', 'message_cook') then
    raise exception 'Invalid live action';
  end if;

  if p_action = 'end_class' then
    update public.classes set is_live = false, updated_at = now() where id = p_class_id;
  end if;

  insert into public.admin_actions (actor_id, action, target_type, target_id, reason, note)
  values (
    v_actor,
    'live_' || p_action,
    'class',
    p_class_id::text,
    p_reason,
    case when p_target_user_id is not null then 'participant:' || p_target_user_id::text else null end
  );
end;
$$;

grant execute on function public.admin_log_live_action(uuid, text, text, uuid) to authenticated;

-- Admin: search people by name or email (emails live in auth.users)
create or replace function public.admin_search_people(p_query text default '')
returns table (
  id uuid,
  full_name text,
  masked_email text,
  role public.app_role,
  status text,
  suspended_reason text,
  city text,
  report_count bigint,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_q text := lower(trim(coalesce(p_query, '')));
begin
  if not public.is_staff() then
    raise exception 'Staff aal2 authentication required';
  end if;

  return query
  select
    p.id,
    p.full_name,
    case
      when u.email is null then ''
      when position('@' in u.email) <= 2 then '•••' || substring(u.email from position('@' in u.email))
      else left(u.email, 2) || '•••' || substring(u.email from position('@' in u.email))
    end as masked_email,
    coalesce(ur.role, p.role) as role,
    p.status,
    p.suspended_reason,
    p.city,
    (select count(*) from public.reports r where r.subject_user_id = p.id) as report_count,
    p.created_at
  from public.profiles p
  left join auth.users u on u.id = p.id
  left join public.user_roles ur on ur.user_id = p.id
  where v_q = ''
     or lower(p.full_name) like '%' || v_q || '%'
     or lower(coalesce(u.email, '')) like '%' || v_q || '%'
  order by p.created_at desc
  limit 50;
end;
$$;

grant execute on function public.admin_search_people(text) to authenticated;
