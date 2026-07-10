-- syntalink-mailing — campagnes envoyées + destinataires + événements webhook.
-- Contiennent des e-mails (PII) → RLS deny-all (accès rôle serveur uniquement). Idempotent.

create table if not exists public.email_campaigns (
  id text primary key,
  slug text not null,            -- source ref : code:<slug> | tpl:<id>
  subject text not null,
  segment text not null default 'all_optin',
  status text not null default 'sending', -- scheduled | sending | sent | failed | canceled
  scheduled_at text,             -- ISO UTC (envoi programmé) ; null = immédiat
  rendered_html text,
  total_recipients integer not null default 0,
  created_by uuid,
  created_at text not null,
  sent_at text
);
create index if not exists email_campaigns_created_idx on public.email_campaigns (created_at);

create table if not exists public.campaign_sends (
  id text primary key,
  campaign_id text not null references public.email_campaigns(id) on delete cascade,
  user_id uuid not null,
  email text not null,
  resend_id text,
  status text not null default 'queued', -- queued|sent|delivered|bounced|complained|failed
  error text,
  opened_at text,
  clicked_at text,
  created_at text not null
);
create index if not exists campaign_sends_campaign_idx on public.campaign_sends (campaign_id);
create index if not exists campaign_sends_resend_idx on public.campaign_sends (resend_id);
create unique index if not exists campaign_sends_unique on public.campaign_sends (campaign_id, user_id);

create table if not exists public.email_events (
  id text primary key,           -- = svix-id (dédup des rejeux de webhook)
  resend_id text,
  campaign_id text,
  type text not null,
  meta text,
  created_at text not null
);
create index if not exists email_events_resend_idx on public.email_events (resend_id);
create index if not exists email_events_campaign_idx on public.email_events (campaign_id);

alter table public.email_campaigns enable row level security;
alter table public.campaign_sends  enable row level security;
alter table public.email_events    enable row level security;
