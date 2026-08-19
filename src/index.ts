// syntalink-mailing — cœur réutilisable du système de mailing Syntalink.
// Logique pure/portable. La couche base de données est fournie par l'app (injection).

export type { Brand, LibellesGabarit, Recipient, CampaignProps, RenderableCampaign } from "./types";

// Rendu
export { esc, emailLayout, ctaButton } from "./render/layout";
export { blockSchema, blocksSchema, renderBlocks, type Block } from "./render/blocks";

// Envoi
export { chunk, buildRecipientEmail, resendBatchSend, type ResendEmail } from "./send/batch";

// Webhook + stats
export { verifySvix, eventSideEffects, type SideEffect, type ResendEvent } from "./webhook";
export { computeStats, type CampaignStats } from "./stats";

// Désinscription + segments
export { unsubscribeToken, verifyUnsubscribe, buildUnsubscribeUrl } from "./optin";
export { filterOptIn, type OptInRow } from "./segments";

// Programmation + drip (orchestrations pures, deps injectées)
export { localToIso, runDueScheduledCampaigns, type DueCampaign, type ScheduleDeps } from "./schedule";
export { processDrip, type DripSequence, type DueEnrollment, type DripDeps } from "./drip";
