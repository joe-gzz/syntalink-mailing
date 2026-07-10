-- syntalink-mailing — modèles de campagne éditables (éditeur par blocs). `blocks` = JSON.
-- Accès admin/serveur uniquement → RLS deny-all. Idempotent.

create table if not exists public.campaign_templates (
  id text primary key,
  name text not null,
  subject text not null,
  blocks text not null,
  created_at text not null,
  updated_at text not null
);
create index if not exists campaign_templates_updated_idx on public.campaign_templates (updated_at);

alter table public.campaign_templates enable row level security;
