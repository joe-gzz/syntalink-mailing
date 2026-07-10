import { createHmac, timingSafeEqual } from "node:crypto";

// Désinscription signée : un e-mail marketing doit contenir un lien permettant de se
// désabonner SANS se connecter. On signe l'UID par HMAC (le secret vient de l'app).

function sign(userId: string, key: string): string {
  return createHmac("sha256", key).update(userId).digest("base64url");
}

/** Jeton de désinscription pour un utilisateur. */
export function unsubscribeToken(userId: string, secret: string): string {
  return sign(userId, secret);
}

/** Vérifie un jeton de désinscription (comparaison à temps constant). */
export function verifyUnsubscribe(userId: string, token: string, secret: string): boolean {
  if (!secret || !userId || !token) return false;
  const expected = sign(userId, secret);
  const a = Buffer.from(expected);
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * URL complète de désinscription. `campaignId` (optionnel) attribue la désinscription
 * à une campagne : ajouté en clair (`c=`), NON signé (seul l'userId l'est).
 */
export function buildUnsubscribeUrl(
  userId: string,
  opts: { secret: string; baseUrl: string; campaignId?: string },
): string {
  const token = sign(userId, opts.secret);
  const c = opts.campaignId ? `&c=${encodeURIComponent(opts.campaignId)}` : "";
  return `${opts.baseUrl}/unsubscribe?u=${encodeURIComponent(userId)}&t=${encodeURIComponent(token)}${c}`;
}
