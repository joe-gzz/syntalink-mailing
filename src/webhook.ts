import { createHmac, timingSafeEqual } from "node:crypto";

// ── Vérification de signature Svix (format des webhooks Resend) ────────────────
// Contenu signé = `${svix-id}.${svix-timestamp}.${payload brut}`. Secret = `whsec_<base64>`.

function safeEqualB64(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export function verifySvix(
  payload: string,
  headers: { id: string; timestamp: string; signature: string },
  secret: string,
): boolean {
  const { id, timestamp, signature } = headers;
  if (!id || !timestamp || !signature || !secret) return false;
  const raw = secret.startsWith("whsec_") ? secret.slice(6) : secret;
  const secretBytes = Buffer.from(raw, "base64");
  const expected = createHmac("sha256", secretBytes).update(`${id}.${timestamp}.${payload}`).digest("base64");
  for (const part of signature.split(" ")) {
    const sig = part.split(",")[1];
    if (sig && safeEqualB64(sig, expected)) return true;
  }
  return false;
}

// ── Mapping événement Resend → effets de bord (pur, testable) ──────────────────

export type SideEffect =
  | { op: "setStatus"; resendId: string; status: string }
  | { op: "setOpened"; resendId: string }
  | { op: "setClicked"; resendId: string; link?: string }
  | { op: "optOutByResendId"; resendId: string };

export type ResendEvent = {
  type?: string;
  data?: { email_id?: string; click?: { link?: string } };
};

export function eventSideEffects(event: ResendEvent): SideEffect[] {
  const resendId = event?.data?.email_id;
  if (!resendId) return [];
  switch (event.type) {
    case "email.delivered":
      return [{ op: "setStatus", resendId, status: "delivered" }];
    case "email.opened":
      return [{ op: "setOpened", resendId }];
    case "email.clicked":
      return [{ op: "setClicked", resendId, link: event.data?.click?.link }];
    case "email.bounced":
      return [{ op: "setStatus", resendId, status: "bounced" }];
    case "email.complained":
      return [
        { op: "setStatus", resendId, status: "complained" },
        { op: "optOutByResendId", resendId },
      ];
    default:
      return [];
  }
}
