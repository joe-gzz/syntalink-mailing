export type ResendEmail = {
  from: string;
  to: string[];
  subject: string;
  html: string;
  headers?: Record<string, string>;
};

const RESEND_BATCH_ENDPOINT = "https://api.resend.com/emails/batch";

/** Découpe un tableau en lots de taille n. */
export function chunk<T>(arr: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

/** Construit un e-mail Resend pour un destinataire, avec les en-têtes de désinscription 1-clic. */
export function buildRecipientEmail(opts: {
  from: string;
  to: string;
  subject: string;
  html: string;
  unsubscribeUrl: string;
}): ResendEmail {
  return {
    from: opts.from,
    to: [opts.to],
    subject: opts.subject,
    html: opts.html,
    headers: {
      "List-Unsubscribe": `<${opts.unsubscribeUrl}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Envoi réel par lots via l'API Resend (batch ≤ 100). Back-off simple sur 429. */
export async function resendBatchSend(apiKey: string, emails: ResendEmail[]): Promise<{ id: string }[]> {
  if (!apiKey) throw new Error("RESEND_API_KEY absent");
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(RESEND_BATCH_ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
      body: JSON.stringify(emails),
    });
    if (res.status === 429) {
      await sleep(600 * (attempt + 1));
      continue;
    }
    if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text().catch(() => "")}`);
    const json = (await res.json()) as { data?: { id: string }[] };
    return (json.data ?? []).map((d) => ({ id: d.id }));
  }
  throw new Error("Resend 429 après plusieurs tentatives");
}
