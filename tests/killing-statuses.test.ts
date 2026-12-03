// castsFromKillingStatuses: a physical status that killed the enemy, its skill's own hit unlogged (the status's damage
// runs first), stands for its cast.
import { describe, expect, it } from "vitest";
import { effectiveKit, FPS, type OperatorKit } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { castsFromKillingStatuses, logBuffReplay, readLogFixture, replayedCasts, type LogHit } from "@efsim/logs";
import { placeHits } from "../packages/logs/src/logcasts.ts";

const data = loadGameData();
const fixture = (id: string) => readLogFixture(new URL(`../fixtures/pending/zmdlogs-${id}.json`, import.meta.url).pathname);
const added = (id: string) => {
  const fx = fixture(id);
  const kits = fx.team.map((b) => effectiveKit(data, b) as OperatorKit);
  const base = replayedCasts(placeHits(data, fx), fx);
  return castsFromKillingStatuses(data, fx, kits, base)
    .filter((c) => !base.some((b) => b.operator === c.operator && b.skillId === c.skillId && b.start === c.start))
    .map((c) => [c.skillId, Math.round(c.start)]);
};

describe("castsFromKillingStatuses", () => {
  it("casts the Endministrator's battle skill (one hit, its Crush) the hit's frame before the killing Crush (c703 132.58 s)", () => {
    expect(added("c703bd6824e1")).toEqual([["chr_0002_endminm_normal_skill", Math.round(132581 - (11 * 1000) / FPS)]]);
  });

  it("casts Rossi's sequence 2 on its shortest path (late: frame 227 past the jump 0 → 212), not her battle skill whose charges come first (d572 158.90 s)", () => {
    expect(added("d5720d9ceb94")).toEqual([["chr_0028_wulfa_combo_3_skill", Math.round(158903 - (15 * 1000) / FPS)]]);
  });

  it("adds nothing where the killing hit's own cast is placed (b657 39.50 s: Rossi's sequence 2 hit capped beside its Lift)", () => {
    expect(added("b657519d18a8")).toEqual([]);
  });

  it("lands the killing status at its logged ms, the cast's own hit after the kill", () => {
    const fx = fixture("c703bd6824e1");
    const crush = fx.hits.find((h) => h.t === 132581 && h.event === "buff_physical_do_crushed") as LogHit;
    const r = logBuffReplay(data, fx).replay;
    const l = r.hits.find((x) => x.skillId === "reaction:crush" && Math.abs((x.frame * 1000) / FPS - crush.t) <= 50);
    expect(l?.operator).toBe(crush.operator);
  });
});
