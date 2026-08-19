import type { Brand, LibellesGabarit } from "../types";

// Layout de marque pour les e-mails. HTML e-mail-safe (tables, CSS inline, serif).
// Les couleurs/nom viennent de la `Brand` (défauts « or » de Syntalink).

const DEF = { accent: "#b8860b", ink: "#2b2b2b", cream: "#faf7f0", muted: "#8a8378" };

/** Échappe le HTML (contenu venant de données : prénom, texte d'un bloc, etc.). */
export function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/*
  🔴 LES DÉFAUTS RESTENT LE FRANÇAIS, ET C'EST VOULU. Une app déjà en service ne passe pas
  `libelles` : son rendu doit être identique au caractère près, sinon la mise à jour du socle
  devient une régression silencieuse pour tout le monde. Le nouveau comportement se demande.
*/
const LIBELLES_PAR_DEFAUT = {
  lang: "fr",
  desinscription: "Se désinscrire",
  contact: "Nous contacter",
} as const;

export function emailLayout(
  brand: Brand,
  opts: {
    title: string;
    bodyHtml: string;
    unsubscribeUrl: string;
    preheader?: string;
    libelles?: LibellesGabarit;
  },
): string {
  const accent = brand.accent ?? DEF.accent;
  const ink = brand.ink ?? DEF.ink;
  const cream = brand.cream ?? DEF.cream;
  const muted = brand.muted ?? DEF.muted;
  const contact = `${brand.siteUrl}${brand.contactPath ?? "/contact"}`;
  const { title, bodyHtml, unsubscribeUrl, preheader, libelles } = opts;
  const lang = libelles?.lang ?? LIBELLES_PAR_DEFAUT.lang;
  const desinscription = libelles?.desinscription ?? LIBELLES_PAR_DEFAUT.desinscription;
  const libelleContact = libelles?.contact ?? LIBELLES_PAR_DEFAUT.contact;
  const raisonEnvoi =
    libelles?.raisonEnvoi ??
    `Vous recevez cet e-mail car vous êtes inscrit·e aux actualités de ${esc(brand.productName)}.`;
  return `<!doctype html>
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${esc(title)}</title>
</head>
<body style="margin:0;padding:0;background:${cream};">
${preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${cream};">
  <tr><td align="center" style="padding:32px 16px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #ece6da;border-radius:12px;overflow:hidden;">
      <tr><td style="padding:28px 32px 8px;">
        <div style="font-family:Georgia,'Times New Roman',serif;font-size:20px;color:${accent};font-weight:bold;">${esc(brand.productName)}<span style="color:${ink};font-weight:normal;">${brand.emoji ? " " + esc(brand.emoji) : ""}</span></div>
      </td></tr>
      <tr><td style="padding:8px 32px 24px;font-family:Georgia,'Times New Roman',serif;color:${ink};font-size:16px;line-height:1.65;">
${bodyHtml}
      </td></tr>
      <tr><td style="padding:20px 32px 28px;border-top:1px solid #ece6da;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:${muted};line-height:1.6;">
        <p style="margin:0 0 8px;">${raisonEnvoi}</p>
        <p style="margin:0;">
          <a href="${esc(unsubscribeUrl)}" style="color:${muted};text-decoration:underline;">${esc(desinscription)}</a>
          &nbsp;·&nbsp;
          <a href="${esc(contact)}" style="color:${muted};text-decoration:underline;">${esc(libelleContact)}</a>
        </p>
        ${brand.tagline ? `<p style="margin:10px 0 0;color:#b8b2a6;">${esc(brand.productName)} — ${esc(brand.tagline)}.</p>` : ""}
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

/** Bouton d'appel à l'action (CTA), e-mail-safe. */
export function ctaButton(brand: Brand, label: string, url: string): string {
  const accent = brand.accent ?? DEF.accent;
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0;"><tr><td style="border-radius:8px;background:${accent};">
    <a href="${esc(url)}" style="display:inline-block;padding:12px 26px;font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#ffffff;text-decoration:none;font-weight:bold;">${esc(label)}</a>
  </td></tr></table>`;
}
