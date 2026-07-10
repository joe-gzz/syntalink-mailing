-- syntalink-mailing — consentement marketing sur la table utilisateurs.
-- ⚠️ ADAPTER le nom de table (`public.profiles`) à VOTRE table utilisateurs.
-- Opt-in explicite requis (default false → aucun envoi sans consentement) + preuve horodatée.

alter table public.profiles
  add column if not exists marketing_opt_in boolean not null default false,
  add column if not exists marketing_consent_at text;
