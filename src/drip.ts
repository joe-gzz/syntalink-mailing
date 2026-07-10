// Séquences drip : orchestration pure (deps injectées). `SeqDef` est fourni par l'app
// (le registre de séquences vit côté app car il référence ses campagnes).

export type DripSequence = { key: string; steps: { delayDays: number; campaignSlug: string }[] };

export type DueEnrollment = {
  id: string;
  userId: string;
  email: string;
  sequenceKey: string;
  stepIndex: number;
};

export type DripDeps = {
  sequences: DripSequence[];
  findEligible: (seq: DripSequence) => Promise<{ userId: string; signupAt: string }[]>;
  enroll: (seq: DripSequence, u: { userId: string; signupAt: string }) => Promise<void>;
  listDue: (nowIso: string) => Promise<DueEnrollment[]>;
  stillEligible: (e: DueEnrollment) => Promise<boolean>;
  sendStep: (seq: DripSequence, stepIndex: number, recipients: { userId: string; email: string }[]) => Promise<void>;
  advance: (e: DueEnrollment, seq: DripSequence) => Promise<void>;
  cancel: (e: DueEnrollment) => Promise<void>;
  onError?: (context: string, err: unknown) => void;
};

/**
 * Un tick de traitement drip : enrôle les éligibles, puis déclenche les étapes échues
 * (re-vérifie l'éligibilité → annule les inéligibles, envoie aux autres, avance).
 * Best-effort partout.
 */
export async function processDrip(
  nowIso: string,
  deps: DripDeps,
): Promise<{ enrolled: number; sent: number; canceled: number }> {
  let enrolled = 0;
  let sent = 0;
  let canceled = 0;
  const log = (ctx: string, err: unknown) => deps.onError?.(ctx, err);
  const getSeq = (key: string) => deps.sequences.find((s) => s.key === key);

  // 1. Enrôlement
  for (const seq of deps.sequences) {
    let eligible: { userId: string; signupAt: string }[] = [];
    try {
      eligible = await deps.findEligible(seq);
    } catch (err) {
      log("drip_find", err);
      continue;
    }
    for (const u of eligible) {
      try {
        await deps.enroll(seq, u);
        enrolled++;
      } catch {
        // conflit d'unicité (déjà inscrit) → ignore.
      }
    }
  }

  // 2. Déclenchement des enrôlements échus, groupés par (séquence, étape).
  let due: DueEnrollment[] = [];
  try {
    due = await deps.listDue(nowIso);
  } catch (err) {
    log("drip_due", err);
    return { enrolled, sent, canceled };
  }

  const groups = new Map<string, DueEnrollment[]>();
  for (const e of due) {
    const key = `${e.sequenceKey}:${e.stepIndex}`;
    const list = groups.get(key) ?? [];
    list.push(e);
    groups.set(key, list);
  }

  for (const list of groups.values()) {
    const seq = getSeq(list[0]!.sequenceKey);
    if (!seq) continue;
    const stepIndex = list[0]!.stepIndex;

    const eligible: DueEnrollment[] = [];
    for (const e of list) {
      let ok = false;
      try {
        ok = await deps.stillEligible(e);
      } catch {
        ok = false;
      }
      if (ok) {
        eligible.push(e);
      } else {
        try {
          await deps.cancel(e);
          canceled++;
        } catch {
          /* best-effort */
        }
      }
    }
    if (eligible.length === 0) continue;

    try {
      await deps.sendStep(seq, stepIndex, eligible.map((e) => ({ userId: e.userId, email: e.email })));
    } catch (err) {
      log("drip_send", err);
      continue;
    }

    for (const e of eligible) {
      try {
        await deps.advance(e, seq);
        sent++;
      } catch {
        /* best-effort */
      }
    }
  }

  return { enrolled, sent, canceled };
}
