import { describe, it, expect } from "vitest";
import {
  localToIso,
  runDueScheduledCampaigns,
  processDrip,
  type ScheduleDeps,
  type DripDeps,
  type DueEnrollment,
} from "../src/index";

describe("localToIso", () => {
  it("convertit un datetime-local valide, null sinon", () => {
    expect(localToIso("2099-01-01T09:00")).toContain("2099-01-01");
    expect(localToIso("pas-une-date")).toBeNull();
    expect(localToIso("")).toBeNull();
  });
});

describe("runDueScheduledCampaigns", () => {
  function deps(over: Partial<ScheduleDeps> = {}): { d: ScheduleDeps; dispatched: string[] } {
    const dispatched: string[] = [];
    return {
      dispatched,
      d: {
        listDue: async () => [
          { id: "c1", slug: "code:x", subject: "S", segment: "all_optin" },
          { id: "c2", slug: "code:x", subject: "S", segment: "all_optin" },
        ],
        claim: async (id) => id === "c1",
        dispatch: async (c) => {
          dispatched.push(c.id);
          return { sent: 1, failed: 0 };
        },
        ...over,
      },
    };
  }
  it("ne dispatche que les campagnes claimées", async () => {
    const { d, dispatched } = deps();
    const r = await runDueScheduledCampaigns("2099-01-01T00:00:00.000Z", d);
    expect(dispatched).toEqual(["c1"]);
    expect(r.processed).toBe(1);
  });
});

describe("processDrip", () => {
  const SEQ = { key: "reprise", steps: [{ delayDays: 3, campaignSlug: "reprendre-son-roman" }] };
  const due = (userId: string): DueEnrollment => ({ id: `e-${userId}`, userId, email: `${userId}@x.fr`, sequenceKey: "reprise", stepIndex: 0 });

  function makeDeps(over: Partial<DripDeps> = {}) {
    const calls = { enroll: [] as string[], sendStep: [] as string[][], advance: [] as string[], cancel: [] as string[] };
    const d: DripDeps = {
      sequences: [SEQ],
      findEligible: async () => [],
      enroll: async (_s, u) => void calls.enroll.push(u.userId),
      listDue: async () => [],
      stillEligible: async () => true,
      sendStep: async (_s, _i, recips) => void calls.sendStep.push(recips.map((r) => r.userId)),
      advance: async (e) => void calls.advance.push(e.userId),
      cancel: async (e) => void calls.cancel.push(e.userId),
      ...over,
    };
    return { d, calls };
  }

  it("enrôle les éligibles", async () => {
    const { d, calls } = makeDeps({ findEligible: async () => [{ userId: "u1", signupAt: "" }, { userId: "u2", signupAt: "" }] });
    const r = await processDrip("2099-01-01T00:00:00.000Z", d);
    expect(r.enrolled).toBe(2);
    expect(calls.enroll).toEqual(["u1", "u2"]);
  });

  it("envoie aux éligibles, annule les autres, avance", async () => {
    const { d, calls } = makeDeps({ listDue: async () => [due("u1"), due("u2")], stillEligible: async (e) => e.userId !== "u2" });
    const r = await processDrip("2099-01-01T00:00:00.000Z", d);
    expect(calls.sendStep).toEqual([["u1"]]);
    expect(calls.advance).toEqual(["u1"]);
    expect(calls.cancel).toEqual(["u2"]);
    expect(r.sent).toBe(1);
    expect(r.canceled).toBe(1);
  });

  it("un échec d'envoi de groupe n'avance pas", async () => {
    const { d, calls } = makeDeps({ listDue: async () => [due("u1")], sendStep: async () => { throw new Error("down"); } });
    const r = await processDrip("2099-01-01T00:00:00.000Z", d);
    expect(calls.advance).toEqual([]);
    expect(r.sent).toBe(0);
  });
});
