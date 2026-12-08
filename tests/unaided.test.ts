// `zmdlogs unaided` (round 65, agent A; packages/logs/src/unaided.ts): the logged presses played as a simulation's
// rotation, each no earlier than its logged frame, everything else the engine's.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { createContext, init } from "@efsim/engine";
import { chainPresses, gateCounts, unaidedFightLines, unaidedOperatorLines, unaidedRun, unaidedScenario, type UnaidedPress, type UnaidedRun } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();
const LAEVATAIN = "chr_0016_laevat";

describe("unaidedRun", () => {
  // 40d9: a short verified fight (19 s, 17 presses).
  const fx = devFixture("40d9");
  const run = unaidedRun(data, "40d9", { ...fx });

  it("starts every press no earlier than its logged frame, or drops it with its gate", () => {
    expect(run.presses.length).toBeGreaterThan(10);
    for (const p of run.presses) {
      if (p.start === null) expect(p.gate && p.dropped).toBeTruthy();
      else expect(p.start).toBeGreaterThanOrEqual(p.logged);
      if (p.own > 0) expect(p.gate).toBeDefined();
    }
  });

  it("leaves the logged teammates' own attacks to the engine's, and compares both sides' damage per operator and kind", () => {
    expect(run.notPressed["teammate attack"]).toBeGreaterThan(0);
    for (const op of run.team) {
      expect(run.logged.perOperator[op]).toBeGreaterThan(0);
      const kinds = Object.entries(run.logged.perKind).filter(([k]) => k.startsWith(`${op}:`)).reduce((a, [, v]) => a + v, 0);
      expect(kinds).toBeCloseTo(run.logged.perOperator[op] as number, 3);
    }
    expect(run.simulated.total).toBeGreaterThan(0);
    // Gilberta's four logged attacks while Laevatain is controlled; the engine's own beside them.
    expect(run.teammates["chr_0013_aglina"]?.logged.casts).toBe(4);
    expect(run.teammates["chr_0013_aglina"]?.simulated.casts).toBeGreaterThan(0);
  });

  it("prints a fight's lines and an operator table", () => {
    const lines = unaidedFightLines(data, run, { presses: true });
    expect(lines[0]).toMatch(/^40d9: 18\.87 s, \d+ presses/);
    expect(lines.join("\n")).toContain("Laevatain:");
    const table = unaidedOperatorLines(data, [run, { ...run, log: "copy", several: true }]);
    expect(table[0]).toMatch(/^1 fights against one target \(1 several-targets fights left out\)/);
  });
});

describe("unaidedScenario", () => {
  it("plays the log's length with expected crits and teammates' own attacks", () => {
    const fx = devFixture("40d9");
    const s = unaidedScenario(data, fx, LAEVATAIN);
    expect(s.options.crit).toBe("expected");
    expect(s.options.teammateAttacks).toBe(true);
    expect(s.controlled).toBe(LAEVATAIN);
    expect(s.durationFrames).toBe(Math.round((Math.max(...fx.hits.map((h) => h.t)) * 30) / 1000) + 1);
  });
});

describe("chainPresses", () => {
  it("reaches a chain step from the chain's head, each press with its lead to the step", () => {
    const fx = devFixture("40d9");
    const ctx = createContext(data, unaidedScenario(data, fx, LAEVATAIN));
    const path = chainPresses(ctx, init(ctx), LAEVATAIN, `${LAEVATAIN}_attack3`);
    expect(path.map((p) => p.skill)).toEqual([`${LAEVATAIN}_attack1`, `${LAEVATAIN}_attack2`, `${LAEVATAIN}_attack3`]);
    // attack1's window for attack2 opens at its frame 10, attack2's for attack3 at 16.
    expect(path.map((p) => p.lead)).toEqual([26, 16, 0]);
    expect(chainPresses(ctx, init(ctx), LAEVATAIN, `${LAEVATAIN}_attack1`)).toEqual([{ skill: `${LAEVATAIN}_attack1`, lead: 0 }]);
  });
});

describe("gateCounts", () => {
  it("counts held presses with their frames and dropped ones per gate", () => {
    const p = (x: Partial<UnaidedPress>): UnaidedPress => ({ operator: "a", skillId: "s", kind: "battle", logged: 0, start: 0, own: 0, ...x });
    const c = gateCounts([p({ own: 30, start: 30, gate: "sp" }), p({ own: 15, start: 15, gate: "sp" }), p({ start: null, gate: "window", dropped: "x" }), p({})]);
    expect(c.sp).toEqual({ held: 2, frames: 45, dropped: 0 });
    expect(c.window).toEqual({ held: 0, frames: 0, dropped: 1 });
  });

  it("is what the operator table sums (a run without presses: none held)", () => {
    const empty: UnaidedRun = { log: "x", team: [], several: false, durationFrames: 30, presses: [], notPressed: {}, teammates: {}, simulated: { total: 0, perOperator: {}, perKind: {} }, logged: { total: 0, perOperator: {}, perKind: {} } };
    expect(unaidedOperatorLines(data, [empty])[0]).toContain("none held");
  });
});
