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

/**
 * Le CHROME du gabarit — tout ce que l'enveloppe dit d'elle-même, hors contenu de l'e-mail.
 *
 * 🔴 POURQUOI CE TYPE EXISTE. Ces phrases étaient écrites en français dans le gabarit, donc
 * une app servant DEUX langues envoyait un corps anglais dans une enveloppe française :
 * `lang="fr"`, « Vous recevez cet e-mail car… », « Se désinscrire · Nous contacter ». Le
 * défaut le plus visible se trouvait dans la partie que personne ne relit.
 *
 * Tout est optionnel et les défauts restent le français : une app qui ne passe rien n'a rien
 * à changer. `raisonEnvoi` reçoit la phrase COMPLÈTE, nom du produit compris — le socle ne
 * fabrique pas de phrases, il place ce qu'on lui donne.
 */
export type LibellesGabarit = {
  /** Attribut `lang` du document (déf. "fr"). Les lecteurs d'écran s'en servent. */
  lang?: string;
  /** « Vous recevez cet e-mail car vous êtes inscrit·e aux actualités de X. » */
  raisonEnvoi?: string;
  /** Libellé du lien de désinscription (déf. « Se désinscrire »). */
  desinscription?: string;
  /** Libellé du lien de contact (déf. « Nous contacter »). */
  contact?: string;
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
