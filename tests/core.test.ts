import { describe, it, expect } from "vitest";
import { createHmac } from "node:crypto";
import {
  chunk,
  buildRecipientEmail,
  verifySvix,
  eventSideEffects,
  computeStats,
  unsubscribeToken,
  verifyUnsubscribe,
  buildUnsubscribeUrl,
  filterOptIn,
} from "../src/index";

describe("chunk", () => {
  it("découpe en lots de taille n", () => {
    expect(chunk(Array.from({ length: 250 }, (_, i) => i), 100).map((c) => c.length)).toEqual([100, 100, 50]);
    expect(chunk([], 100)).toEqual([]);
  });
});

describe("buildRecipientEmail", () => {
  it("ajoute les en-têtes List-Unsubscribe 1-clic", () => {
    const e = buildRecipientEmail({ from: "F", to: "a@x.fr", subject: "S", html: "<h/>", unsubscribeUrl: "https://x/u" });
    expect(e.to).toEqual(["a@x.fr"]);
    expect(e.headers?.["List-Unsubscribe"]).toBe("<https://x/u>");
    expect(e.headers?.["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
  });
});

describe("verifySvix", () => {
  const RAW = Buffer.from("supersecretkey-1234567890").toString("base64");
  const SECRET = `whsec_${RAW}`;
  const sign = (id: string, ts: string, payload: string) =>
    `v1,${createHmac("sha256", Buffer.from(RAW, "base64")).update(`${id}.${ts}.${payload}`).digest("base64")}`;

  it("accepte une signature valide, rejette un payload altéré", () => {
    const p = JSON.stringify({ type: "email.opened" });
    expect(verifySvix(p, { id: "m", timestamp: "1", signature: sign("m", "1", p) }, SECRET)).toBe(true);
    expect(verifySvix(p + "x", { id: "m", timestamp: "1", signature: sign("m", "1", p) }, SECRET)).toBe(false);
    expect(verifySvix(p, { id: "m", timestamp: "1", signature: "" }, SECRET)).toBe(false);
  });
});

describe("eventSideEffects", () => {
  it("mappe chaque type", () => {
    expect(eventSideEffects({ type: "email.delivered", data: { email_id: "r" } })).toEqual([{ op: "setStatus", resendId: "r", status: "delivered" }]);
    expect(eventSideEffects({ type: "email.opened", data: { email_id: "r" } })).toEqual([{ op: "setOpened", resendId: "r" }]);
    expect(eventSideEffects({ type: "email.complained", data: { email_id: "r" } })).toEqual([
      { op: "setStatus", resendId: "r", status: "complained" },
      { op: "optOutByResendId", resendId: "r" },
    ]);
    expect(eventSideEffects({ type: "email.opened", data: {} })).toEqual([]);
  });
});

describe("computeStats", () => {
  it("ouvertures/clics uniques + taux, pas de NaN", () => {
    const s = computeStats(
      [
        { status: "delivered", openedAt: "t", clickedAt: null },
        { status: "delivered", openedAt: "t", clickedAt: "t" },
        { status: "delivered", openedAt: null, clickedAt: null },
        { status: "sent", openedAt: null, clickedAt: null },
      ],
      1,
    );
    expect(s.delivered).toBe(3);
    expect(s.opened).toBe(2);
    expect(s.openRate).toBe(66.7);
    expect(s.unsubscribed).toBe(1);
    expect(computeStats([], 0).openRate).toBe(0);
  });
});

describe("optin", () => {
  const SECRET = "test-secret";
  it("signe, vérifie et construit l'URL (avec attribution campagne)", () => {
    const t = unsubscribeToken("u1", SECRET);
    expect(verifyUnsubscribe("u1", t, SECRET)).toBe(true);
    expect(verifyUnsubscribe("u1", t + "x", SECRET)).toBe(false);
    const url = buildUnsubscribeUrl("u1", { secret: SECRET, baseUrl: "https://x", campaignId: "c1" });
    expect(url).toContain("u=u1");
    expect(url).toContain("c=c1");
    expect(buildUnsubscribeUrl("u1", { secret: SECRET, baseUrl: "https://x" })).not.toContain("c=");
  });
});

describe("filterOptIn", () => {
  it("ne garde que opt-in + email + non suspendu, avec firstName", () => {
    expect(
      filterOptIn([
        { id: "a", email: "a@x.fr", displayName: "Alice", marketingOptIn: true, suspendedAt: null },
        { id: "b", email: "b@x.fr", marketingOptIn: false, suspendedAt: null },
        { id: "c", email: null, marketingOptIn: true, suspendedAt: null },
        { id: "d", email: "d@x.fr", marketingOptIn: true, suspendedAt: "2026-01-01" },
      ]),
    ).toEqual([{ userId: "a", email: "a@x.fr", firstName: "Alice" }]);
  });
});
