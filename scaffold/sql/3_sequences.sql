-- syntalink-mailing — séquences drip : inscriptions (1 ligne par user+séquence).
-- PII indirecte (user_id) → RLS deny-all. Idempotent.

create table if not exists public.sequence_enrollments (
  id text primary key,
  user_id uuid not null,
  sequence_key text not null,
  step_index integer not null default 0,
  status text not null default 'active', -- active | completed | canceled
  next_run_at text not null,
  created_at text not null
);
create index if not exists sequence_enrollments_due_idx on public.sequence_enrollments (status, next_run_at);
create unique index if not exists sequence_enrollments_unique on public.sequence_enrollments (user_id, sequence_key);

alter table public.sequence_enrollments enable row level security;
