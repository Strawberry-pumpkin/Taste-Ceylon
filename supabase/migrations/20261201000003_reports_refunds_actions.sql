-- Migration 3: Reports (cases), refund_requests, and insert-only admin_actions.

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  type text not null
    check (type in ('chat', 'noshow', 'payment', 'translation', 'content', 'profile')),
  priority text not null default 'soon'
    check (priority in ('urgent', 'soon', 'later')),
  source text not null default 'users'
    check (source in ('auto', 'users')),
  report_count integer not null default 1 check (report_count >= 1),
  reporter_id uuid references public.profiles(id) on delete set null,
  subject_user_id uuid references public.profiles(id) on delete set null,
  class_id uuid references public.classes(id) on delete set null,
  summary text not null,
  evidence jsonb not null default '{}'::jsonb,
  suggested_action text not null default 'warn'
    check (suggested_action in ('dismiss', 'warn', 'remove_content', 'refund', 'suspend')),
  status text not null default 'open'
    check (status in ('open', 'done')),
  decision text,
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;

create index idx_reports_status_priority on public.reports(status, priority, created_at desc);
create index idx_reports_subject_user on public.reports(subject_user_id);

create table public.refund_requests (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  learner_id uuid not null references public.profiles(id) on delete cascade,
  amount_cents integer not null check (amount_cents >= 0),
  reason text not null,
  meets_policy boolean not null default false,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'declined')),
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.refund_requests enable row level security;

create index idx_refund_requests_status on public.refund_requests(status, created_at desc);

create table public.admin_actions (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references public.profiles(id) on delete restrict,
  action text not null,
  target_type text not null,
  target_id text not null,
  reason text not null,
  note text,
  created_at timestamptz not null default now(),
  undone_at timestamptz
);
alter table public.admin_actions enable row level security;

create index idx_admin_actions_created on public.admin_actions(created_at desc);
create index idx_admin_actions_actor on public.admin_actions(actor_id);
