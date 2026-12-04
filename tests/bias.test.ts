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
    expect(b?.leftOut).toEqual({ crit: 1, cap: 1, twin: 2 });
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
    const twins = parts.filter((p) => p.twin);
    expect(twins.length).toBeGreaterThan(10);
    // Each twin shares its landing (key and target) with another twin part.
    const key = (p: TotalPart) => `${p.operator}|${p.skillId}|${p.hitId}|${p.frame}|${p.target}`;
    for (const t of twins) expect(twins.filter((x) => key(x) === key(t)).length).toBeGreaterThan(1);
  });
});
