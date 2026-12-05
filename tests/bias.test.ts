// An operator's signed bias on the hits it matches (packages/logs bias.ts, round 43) and the totals parts' own facts it
// reads (round 44, the round-43-bias report points 1 and 3: TotalPart.totalsCrit, TotalPart.twin).
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { composeCheck, engineReport, operatorBias, readLogFixture, type LogHit, type TotalPart } from "@efsim/logs";
import { ROOT } from "./logverdicts.ts";

const data = loadGameData();

describe("operatorBias", () => {
  it("counts a part's matched damage against its logged hit, leaving out by the part's own crit reading, a cap and a twin", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/zmdlogs-0eef2474a26f.json"));
    const op = fx.team[0]?.operator as string;
    const hit = (value: number, extra: Partial<LogHit> = {}) => ({ ...(fx.hits.find((h) => h.operator === op) as LogHit), value, ...extra });
    const part = (logged: LogHit, damage: number, extra: Partial<TotalPart> = {}): TotalPart => ({ operator: op, skillId: "s", hitId: "h", frame: 10, damage, logged, ...extra });
    const parts: TotalPart[] = [
      part(hit(100), 110),
      part(hit(100), 90, { totalsCrit: "exact" }),
      part(hit(100), 300, { totalsCrit: "expected" }),
      part(hit(100, { uncapped: 500 }), 400),
      // One landing counted on two targets (TotalPart.twin): twins.
      part(hit(100), 100, { frame: 15, target: 0, twin: true }),
      part(hit(100), 140, { frame: 15, target: 0, twin: true }),
      // Distinct landings sharing a key on two targets (a volley's projectiles): each matched, no twin (round 45).
      part(hit(100), 100, { frame: 20, target: 0 }),
      part(hit(100), 100, { frame: 20, target: 1 }),
    ];
    const b = operatorBias(data, fx, { parts, recordedShifts: [] })[op];
    expect(b?.all).toEqual({ counted: 400, logged: 400, hits: 4 });
    expect(b?.leftOut).toEqual({ crit: 1, cap: 1, twin: 2, assumed: 0 });
    // No part carries a verdict: neither the assumed matches nor the largest parts.
    expect(b?.otherKitHit).toBeUndefined();
    expect(b?.largest).toBeUndefined();
  });

  // Round 46 (the round-45-bias report point 3): a match "assumed" as another kit hit of its key is left out and shown
  // apart (OperatorBias.otherKitHit), with the operator-fight's largest counted parts by |counted − logged|.
  it("leaves out the matches assumed as another kit hit, shown apart, and keeps the largest counted parts", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/zmdlogs-0eef2474a26f.json"));
    const op = fx.team[0]?.operator as string;
    const hit = (value: number, t: number) => ({ ...(fx.hits.find((h) => h.operator === op) as LogHit), value, t });
    const part = (logged: LogHit, damage: number, extra: Partial<TotalPart> = {}): TotalPart => ({ operator: op, skillId: "s", hitId: "h", frame: 10, damage, logged, ...extra });
    const parts: TotalPart[] = [
      part(hit(100, 1000), 101, { verdict: "plain" }),
      part(hit(2752, 2000), 229, { verdict: "assumed", otherKitHit: true }),
      part(hit(298, 3000), 596, { verdict: "assumed", otherKitHit: true }),
      part(hit(100, 4000), 120, { verdict: "assumed" }),
      part(hit(100, 5000), 90, { verdict: "fallback", otherKitHit: true }),
    ];
    const b = operatorBias(data, fx, { parts, recordedShifts: [] })[op];
    expect(b?.all).toEqual({ counted: 311, logged: 300, hits: 3 });
    expect(b?.leftOut.assumed).toBe(2);
    expect(b?.otherKitHit).toEqual({ counted: 825, logged: 3050, hits: 2 });
    expect(b?.largest?.map((p) => [p.t, p.verdict, p.otherKitHit, p.counted, p.logged])).toEqual([
      [4000, "assumed", false, 120, 100],
      [5000, "fallback", true, 90, 100],
      [1000, "plain", false, 101, 100],
    ]);
  });
});

describe("the totals parts' own facts (round 44)", () => {
  // f574 (several targets): a landing counted on its logged hits' other targets marks each of its parts a twin; a
  // part's crit reading is its logged hit's engineReadings totalsCrit wherever a reading counted it.
  it("f574: TotalPart.twin on every part of a landing counted more than once, TotalPart.totalsCrit as the hit's reading", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-f57452bc1f02.json"));
    const c = composeCheck(data, fx);
    const { parts } = engineReport(c.data, fx, c.replay, c.byHit, c.verdicts).totals;
    for (const p of parts) if (p.logged) expect(p.totalsCrit).toBe(c.byHit.get(p.logged)?.totalsCrit);
    // Round 46: each part with a logged hit carries that hit's verdict.
    const verdictOf = new Map(c.verdicts.map((v) => [v.hit, v.kind === "match" ? v.class : v.kind]));
    for (const p of parts) if (p.logged && verdictOf.has(p.logged)) expect(p.verdict).toBe(verdictOf.get(p.logged));
    const twins = parts.filter((p) => p.twin);
    expect(twins.length).toBeGreaterThan(10);
    // Each twin shares its landing (key and target) with another twin part.
    const key = (p: TotalPart) => `${p.operator}|${p.skillId}|${p.hitId}|${p.frame}|${p.target}`;
    for (const t of twins) expect(twins.filter((x) => key(x) === key(t)).length).toBeGreaterThan(1);
  });
});

describe("the totals' reading of a layered kit buff the replay can't judge (round 45)", () => {
  // 7e19 28.60 s: Ember's combo under Pay the Ferric Price, which the log lists once whatever its layers (its layers
  // come from enemy hits the log doesn't record): the primary reading counts the listing's one layer (30,833), the
  // verdict assumes the layers that fit; the totals take those (32,241, the logged value), not the one.
  it("7e19 28.60 s: Ember's combo counted at the layer count nearest the logged value", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-7e19489ae503.json"));
    const c = composeCheck(data, fx);
    const hit = fx.hits.find((h) => h.t === 28603 && h.event === "chr_0009_azrila_combo_skill") as LogHit;
    const r = c.byHit.get(hit);
    expect(r?.primary).toBe(30833);
    expect(r?.expected).toBe(32241);
    expect(r?.readings.find((x) => x.predicted === 32241)?.assumptions.map((a) => a.kind)).toEqual(["layers"]);
  });
});
