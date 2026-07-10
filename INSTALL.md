# Adopter syntalink-mailing dans une app

Guide d'intégration du système de mailing dans une app **Next.js + Supabase + Drizzle**.
Prérequis : une table utilisateurs (ex. `profiles`) avec un `user_id`, un compte Resend,
un domaine d'envoi vérifié.

## 1. Installer + configurer

```bash
npm install github:joe-gzz/syntalink-mailing
npx syntalink-mailing init      # dépose mailing.config.json + les migrations SQL
```

- Adapter **`mailing.config.json`** : `optInTable`/`optInColumn` (votre table users), `productName`,
  `registrePath` (fiche registre QG, optionnel), `cronPath`.
- Dans `next.config.ts` : `transpilePackages: ["syntalink-mailing"]`.

## 2. Base de données

Appliquer les migrations `lib/db/sql/{1_campaigns,2_templates,3_sequences,4_optin}.sql`
en **dev ET en prod** (adapter `4_optin.sql` au nom de votre table users). Ajouter les tables
correspondantes à votre `schema.ts` Drizzle.

## 3. Variables d'environnement (dev + prod)

| Variable | Rôle |
|---|---|
| `RESEND_API_KEY` | envoi Resend |
| `UNSUBSCRIBE_SECRET` | signature HMAC des liens de désinscription (**requis**) |
| `RESEND_WEBHOOK_SECRET` | vérif signature du webhook Resend (stats) |
| `NEXT_PUBLIC_SITE_URL` | domaine (liens de désinscription, aperçus) |
| `DRIP_ENABLED` | `true` pour activer les séquences drip (dormant sinon) |

## 4. Glue applicative

Câbler les modules `lib/marketing/*` (brand, source, campaigns, sequences, wrappers +
requêtes DB), les routes `app/api/webhooks/resend` et `app/api/cron/marketing`, la page
`/unsubscribe`, et l'admin `/admin/newsletter`. **La référence est `generateur-roman`** —
copiez ces fichiers et adaptez les imports (`@/lib/db`, garde admin, table users).
Ajouter le cron à `vercel.json` : `{ "path": "/api/cron/marketing", "schedule": "*/15 * * * *" }`.

## 5. Webhook Resend

Dashboard Resend → Webhooks → URL `https://<domaine>/api/webhooks/resend`, events `email.*`,
copier le signing secret dans `RESEND_WEBHOOK_SECRET`. Rendre `/api/webhooks` et `/api/cron`
publics dans le middleware d'auth (serveur-à-serveur, auto-protégés par signature / CRON_SECRET).

## 6. Vérifier

```bash
npx syntalink-mailing check
```

Doit afficher **tout vert**. Le résultat est écrit dans `mailing.status.json` et (si configuré)
dans la fiche registre QG (`mailing_preflight`, `mailing_checked_at`).
