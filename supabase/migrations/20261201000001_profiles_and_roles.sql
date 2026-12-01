-- Migration 1: User roles enum, profiles (learners & cooks), staff user_roles,
-- cook_profiles, and auth.users sign-up trigger.

create extension if not exists pgcrypto;

create type public.app_role as enum (
  'learner',
  'cook',
  'moderator',
  'support',
  'admin'
);

-- One row per user. Stores user details and whether the person is a learner or cook.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  avatar_url text,
  role public.app_role not null default 'learner',
  caption_lang text not null default 'en',
  city text,
  status text not null default 'active' check (status in ('active', 'suspended')),
  suspended_reason text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- Staff roles live apart from profiles so nobody can promote themselves.
create table public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null check (role in ('moderator', 'support', 'admin')),
  created_at timestamptz not null default now()
);
alter table public.user_roles enable row level security;

-- Extra onboarding and verification fields for cooks.
create table public.cook_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  bio text not null default '',
  region text not null default '',
  speciality text not null default '',
  teach_langs text[] not null default array['si']::text[],
  id_checked boolean not null default false,
  food_safety_checked boolean not null default false,
  kitchen_video_checked boolean not null default false,
  trial_done boolean not null default false,
  id_doc_path text,
  food_safety_doc_path text,
  kitchen_video_path text,
  review_status text not null default 'pending'
    check (review_status in ('pending', 'approved', 'changes', 'rejected')),
  review_note text,
  rating numeric(2, 1) not null default 5.0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.cook_profiles enable row level security;

-- New sign-ups get a profile. Sign-up can only ever ask for learner or cook.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role public.app_role;
begin
  requested_role := case
    when new.raw_user_meta_data->>'wants' = 'teach' then 'cook'::public.app_role
    else 'learner'::public.app_role
  end;

  insert into public.profiles (id, full_name, role, caption_lang, city)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    requested_role,
    coalesce(nullif(new.raw_user_meta_data->>'lang', ''), 'en'),
    nullif(new.raw_user_meta_data->>'city', '')
  );

  if requested_role = 'cook'::public.app_role then
    insert into public.cook_profiles (user_id)
    values (new.id)
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
