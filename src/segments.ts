import type { Recipient } from "./types";

export type OptInRow = {
  id: string;
  email: string | null;
  displayName?: string | null;
  marketingOptIn: boolean;
  suspendedAt: string | null;
};

/**
 * Filtre pur des destinataires éligibles : opt-in explicite + e-mail présent +
 * non suspendu. `firstName` (nom d'affichage) → personnalisation `{prénom}`.
 */
export function filterOptIn(rows: OptInRow[]): Recipient[] {
  return rows
    .filter((r) => r.marketingOptIn && !!r.email && !r.suspendedAt)
    .map((r) => ({
      userId: r.id,
      email: r.email as string,
      firstName: r.displayName?.trim() || undefined,
    }));
}
