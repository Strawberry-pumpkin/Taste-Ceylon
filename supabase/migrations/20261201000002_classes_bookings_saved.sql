-- Migration 2: Classes, bookings, and saved_recipes.

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  cook_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null default '',
  price_cents integer not null check (price_cents >= 0),
  spoken_lang text not null default 'si',
  starts_at timestamptz not null,
  duration_minutes integer not null default 90 check (duration_minutes > 0),
  image_url text,
  review_status text not null default 'draft'
    check (review_status in ('draft', 'pending', 'published', 'sent_back')),
  fix_note text,
  is_live boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.classes enable row level security;

create index idx_classes_cook_id on public.classes(cook_id);
create index idx_classes_review_status on public.classes(review_status);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.profiles(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  guests integer not null default 1 check (guests >= 1),
  amount_cents integer not null check (amount_cents >= 0),
  status text not null default 'paid'
    check (status in ('paid', 'cancelled', 'refunded', 'attended')),
  created_at timestamptz not null default now()
);
alter table public.bookings enable row level security;

create index idx_bookings_learner_id on public.bookings(learner_id);
create index idx_bookings_class_id on public.bookings(class_id);

create table public.saved_recipes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  recipe_slug text not null,
  saved_at timestamptz not null default now(),
  primary key (user_id, recipe_slug)
);
alter table public.saved_recipes enable row level security;
