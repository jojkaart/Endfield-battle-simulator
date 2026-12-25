// The unaided simulation's damage by operator, skill and hit (round 84, the round-74-c-typhoeus-signs report point 2):
// packages/logs unaidedbyhit.ts, UnaidedRun.byHit, and `zmdlogs unaided --by-hit`'s split of the gap into count, value
// and the check's own error, which must add up to the simulated less the logged damage.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { byHitGap, byHitLines, byHitRows, byHitSum, flatSum, hitKey, hitKeyParts, runMoveLines, runLandingMoves, UNPLACED_HIT, unaidedRun, type UnaidedByHit } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();
const ARCANE = "chr_0032_lizhiyan";

describe("a dive that hit nothing", () => {
  it("is made where the log shows what it set off (94e2 38.17 s: Tangtang's early rogue wave and its Riot Bringer Waterspouts), before a press held past it", () => {
    const landings = unaidedRun(data, "94e2", { ...devFixture("94e2") }, { landings: true }).landings ?? [];
    const of = (hit: string) => landings.filter((h) => h.operator === "chr_0027_tangtang" && h.hitId === hit).map((h) => h.frame);
    // As late as her ultimate, which waits 1.4 s for Last Rite's; the log's is at 38.33 s.
    expect(of("early_rogue_wave")).toEqual([Math.round((38.33 + 1.4) * 30)]);
    expect(of("rogue_wave")).toEqual([]);
    expect(of("riot_spout2").length).toBeGreaterThan(20);
  });
});

describe("the kept hits (UnaidedRun.byHit)", () => {
  it("hold every logged hit and every simulated landing of the fight (b7b3)", () => {
    const fx = devFixture("b7b3");
    const r = unaidedRun(data, "b7b3", { ...fx }, { landings: true });
    const hits = Object.entries(r.byHit ?? {});
    expect(hits.reduce((a, [, h]) => a + h.log[0], 0)).toBe(fx.hits.length);
    expect(hits.reduce((a, [, h]) => a + flatSum(h.sim).n, 0)).toBe(r.landings?.length);
    // Each landing's value rounded: the totals agree to half a point a landing.
    expect(Math.abs(hits.reduce((a, [, h]) => a + flatSum(h.sim).v, 0) - r.simulated.total)).toBeLessThan((r.landings?.length ?? 0) / 2 + 1);
    for (const [k, h] of hits) {
      expect(flatSum(h.check).n).toBe(hitKeyParts(k).skillId === UNPLACED_HIT ? 0 : h.log[0]);
      for (let i = 0; i < h.sim.length; i += 2) expect(h.sim[i]).toBeLessThanOrEqual(r.durationFrames);
      for (let i = 0; i < (h.past?.length ?? 0); i += 2) expect(h.past?.[i]).toBeGreaterThan(r.durationFrames);
    }
    const all = byHitSum("all", byHitRows([r]));
    expect(all.count + all.value + all.own).toBeCloseTo(byHitGap(all), 3);
    expect(Math.abs(byHitGap(all) - (r.simulated.total - r.logged.total))).toBeLessThan(fx.hits.length + (r.landings?.length ?? 0));
  });
});

// Round 84 (the round-74-b-stagger report point 3): 7e19's worse fight was one final hit pushed past the fight's end.
describe("two runs' landings (runLandingMoves)", () => {
  const key = hitKey(ARCANE, `${ARCANE}_attack1`, "hit");
  const run = (sim: number[], past?: number[]) => ({ log: "aaaa", several: false, byHit: { [key]: { log: [0, 0] as const, check: [], sim, ...(past ? { past } : {}) } } });

  it("pairs them nearest first, and marks a lost one the other run lands past the fight's end", () => {
    const [before, after] = [run([100, 10, 400, 20, 880, 500]), run([110, 10, 410, 25, 600, 30], [905, 500])];
    expect(runLandingMoves(before, after)).toEqual([
      { log: "aaaa", key, move: "lost", frame: 880, delta: -500, pastEnd: 905 },
      { log: "aaaa", key, move: "gained", frame: 600, delta: 30 },
      { log: "aaaa", key, move: "changed", frame: 410, from: 400, delta: 5 },
    ]);
    expect(runLandingMoves(before, before)).toEqual([]);
    const lines = runMoveLines(data, [before], [after]);
    expect(lines[0]).toBe("The simulation's landings over 1 fight(s), before → after: lost 1 (−0.00 M), gained 1 (+0.00 M), at another value 1 (+0.00 M); of the lost and gained, 1 (−0.00 M) land past the fight's end in the other run");
    expect(lines[1]).toMatch(/^ {4}29\.33 s {2}Arcane attack1:hit +lost {2}−0\.00 M {2}past the fight's end after \(30\.17 s\)$/);
    expect(runMoveLines(data, [{ log: "aaaa", several: false }], [after])).toEqual(["Landings: a side's runs were kept before round 84 and carry no hits (measure --unaided there again)"]);
    const other = { ...before, log: "bbbb" };
    expect(runMoveLines(data, [before, other], [after, other])[1]).toMatch(/^ {2}Arcane attack1:hit +−0\.00 M: lost 1 .*, gained 1 .*, at another value 1 /);
  });
});

describe("--by-hit", () => {
  const [a, b, lost] = [hitKey(ARCANE, `${ARCANE}_attack1`, "hit"), hitKey(ARCANE, `${ARCANE}_attack2`, "hit"), hitKey(ARCANE, UNPLACED_HIT, "some|event")];
  // attack1: the check's 4 landings of 100, the simulation's 2 of 80; attack2 only the simulation's; one logged hit unplaced.
  const byHit: UnaidedByHit = {
    [a]: { log: [4, 420], check: [10, 100, 20, 100, 30, 100, 40, 100], sim: [12, 80, 22, 80], past: [950, 80] },
    [b]: { log: [0, 0], check: [], sim: [50, 60] },
    [lost]: { log: [1, 30], check: [], sim: [] },
  };
  const run = { log: "aaaa", several: false, byHit };

  it("splits each key's gap into count, value and the check's own, a landing past the end in none", () => {
    const of = (k: string) => byHitRows([run, run, { ...run, several: true }]).find((r) => r.key === k);
    expect(of(a)).toEqual({ key: a, fights: 2, logged: 840, check: { n: 8, v: 800 }, sim: { n: 4, v: 320 }, count: -400, value: -80, own: -40 });
    expect(of(b)).toMatchObject({ count: 120, value: 0, own: 0 });
    expect(of(lost)).toMatchObject({ count: 0, value: 0, own: -60 });
    expect(hitKeyParts(lost)).toEqual({ operator: ARCANE, skillId: UNPLACED_HIT, hitId: "some|event" });
    expect(byHitRows([run], { operators: ["x"] })).toEqual([]);
  });

  it("prints the operator's split and the top keys, and says how many runs carry no hits", () => {
    const lines = byHitLines(data, [run, { log: "bbbb", several: false }, { log: "cccc", several: true }], { top: 1 });
    expect(lines[0]).toMatch(/^1 fight\(s\) against one target \(1 several-targets left out\); 1 left out, their runs kept before round 84 carry no hits/);
    expect(lines[2]).toMatch(/^ {2}Arcane .* −0\.00 −51\.1% .* −0\.00 −31\.1% .* −0\.00 −8\.9% .* −0\.00 −11\.1%$/);
    expect(lines[3]).toMatch(/^The 1 landing keys with the largest gap of 3/);
    expect(lines[4]).toMatch(/^ {2}Arcane attack1:hit +4 \/ 2 .* a hit +100 \/ 80 /);
  });
});
