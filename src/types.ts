// Types partagés du cœur mailing.

/** Identité de marque d'une app (couleurs, nom, domaine) injectée dans le rendu. */
export type Brand = {
  productName: string; // ex. "Le Romancier"
  siteUrl: string; // ex. "https://leromancier.fr"
  emoji?: string; // ex. "✍️"
  tagline?: string; // pied de page, ex. "un service Syntalink"
  accent?: string; // couleur d'accent (def. #b8860b)
  ink?: string; // couleur du texte (def. #2b2b2b)
  cream?: string; // fond (def. #faf7f0)
  muted?: string; // gris discret (def. #8a8378)
  contactPath?: string; // chemin de contact (def. /contact)
};

/** Un destinataire résolu. `firstName` sert à la personnalisation `{prénom}`. */
export type Recipient = { userId: string; email: string; firstName?: string };

/** Props de rendu d'un e-mail pour UN destinataire. */
export type CampaignProps = { firstName?: string; unsubscribeUrl: string };

/** Une campagne prête à rendre (source résolue : modèle codé ou éditable). */
export type RenderableCampaign = {
  subject: string;
  render: (props: CampaignProps) => string; // HTML complet
};
