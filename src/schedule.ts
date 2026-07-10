// Envoi programmé : orchestration pure (deps injectées → la persistance vit dans l'app).

/**
 * Convertit une valeur d'input `datetime-local` (heure locale) en ISO UTC.
 * Retourne null si invalide. La validation « futur » se fait côté app.
 */
export function localToIso(local: string): string | null {
  if (!local) return null;
  const d = new Date(local);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

export type DueCampaign = { id: string; slug: string; subject: string; segment: string };

export type ScheduleDeps = {
  listDue: (nowIso: string) => Promise<DueCampaign[]>;
  claim: (id: string) => Promise<boolean>; // scheduled→sending atomique ; false si déjà pris
  dispatch: (c: DueCampaign) => Promise<{ sent: number; failed: number }>;
};

/**
 * Traite les campagnes programmées échues : pour chacune, tente le « claim »
 * (transition atomique) puis dispatche. Best-effort par campagne.
 */
export async function runDueScheduledCampaigns(
  nowIso: string,
  deps: ScheduleDeps,
): Promise<{ processed: number }> {
  const due = await deps.listDue(nowIso);
  let processed = 0;
  for (const c of due) {
    let claimed = false;
    try {
      claimed = await deps.claim(c.id);
    } catch {
      continue;
    }
    if (!claimed) continue;
    try {
      await deps.dispatch(c);
      processed++;
    } catch {
      // dispatch gère ses échecs en interne ; on continue le lot.
    }
  }
  return { processed };
}
