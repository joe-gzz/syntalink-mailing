# syntalink-mailing

Cœur réutilisable du **système de mailing Syntalink** : blocs éditables, rendu HTML
e-mail brandé, envoi par lots (Resend), webhook (ouvertures/clics/plaintes), stats,
désinscription signée, campagnes programmées et séquences drip.

**Logique pure / portable.** La persistance (base de données) est fournie par l'app hôte
via **injection de dépendances** — le package ne connaît ni Next.js, ni Drizzle, ni Supabase.

## Installation (app Next.js + Supabase)

```bash
npm install github:joe-gzz/syntalink-mailing
```

Puis dans `next.config.ts` :

```ts
const nextConfig = { transpilePackages: ["syntalink-mailing"] };
```

## Ce que fournit le package

| Domaine | Exports |
|---|---|
| Rendu | `esc`, `emailLayout(brand, …)`, `ctaButton(brand, …)`, `blocksSchema`, `renderBlocks(blocks, props, brand)`, `Block` |
| Envoi | `chunk`, `buildRecipientEmail`, `resendBatchSend(apiKey, emails)` |
| Webhook | `verifySvix`, `eventSideEffects` |
| Stats | `computeStats` |
| Désinscription | `unsubscribeToken`, `verifyUnsubscribe`, `buildUnsubscribeUrl` |
| Segments | `filterOptIn` |
| Programmation | `localToIso`, `runDueScheduledCampaigns` |
| Drip | `processDrip` |

## Ce que fournit l'app hôte (la « glue »)

- Les tables (`email_campaigns`, `campaign_sends`, `email_events`, `campaign_templates`,
  `sequence_enrollments`) + un flag opt-in sur sa table utilisateurs.
- Le câblage des dépendances (requêtes DB) passé aux orchestrations.
- Les routes (webhook, cron) et l'admin (éditeur, envoi).
- Une `Brand` (nom, domaine, couleurs).

## Prérequis d'une app

`RESEND_API_KEY`, `UNSUBSCRIBE_SECRET`, `RESEND_WEBHOOK_SECRET` (webhook Resend enregistré),
un domaine d'envoi vérifié, un cron (`*/15`) pour la programmation + le drip.

## Référence

`generateur-roman` (leromancier.fr) est l'implémentation de référence.

## Tests

```bash
npm test
```

Licence MIT.
