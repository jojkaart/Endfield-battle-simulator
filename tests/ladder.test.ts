// The ladder of plainer lists under a search's (packages/cli/src/ladder.ts), on fights whose DPS is made up by what a
// list has: what goes first, what is told of it, and where it ends.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { learnability, resolveRuleList, type PolicyCue, type RuleList } from "@efsim/engine";
import { ladderLines } from "../packages/cli/src/guided.ts";
import { ladderFrom, LADDER_SEED } from "../packages/cli/src/ladder.ts";

const data = loadGameData();
const [SI, ROSSI] = ["chr_0036_jsspsi", "chr_0028_wulfa"];
const [staggered, heat, combo]: PolicyCue[] = [{ staggered: true }, { infliction: { element: "heat" } }, { combo: SI }];
const list = resolveRuleList(data, [SI, ROSSI], {
  opener: [],
  rules: [
    { when: { all: [{ ultimate: SI }, staggered as PolicyCue, heat as PolicyCue, combo as PolicyCue] }, do: { operator: SI, cast: "ultimate" } },
    { when: { ultimate: ROSSI }, do: { operator: ROSSI, cast: "ultimate" } },
  ],
});
const has = (l: RuleList, cue: PolicyCue) => JSON.stringify(l.rules).includes(JSON.stringify(cue));
const pressesSi = (l: RuleList) => JSON.stringify(l.rules).includes('"ultimate":"chr_0036_jsspsi"');

/** Of 100 DPS, what a list loses for each thing it lacks: on the seeds it is chosen on, and on the others. */
const LOST = { staggered: [0.6, 0.9], heat: [0.3, 1.2], combo: [0.5, 0.4], other: [9, 2] } as const;
const lost = (l: RuleList, on: 0 | 1) =>
  (l.rules.length < 2 || !pressesSi(l) ? LOST.other[on] : 0) + (has(l, staggered as PolicyCue) ? 0 : LOST.staggered[on]) + (has(l, heat as PolicyCue) ? 0 : LOST.heat[on]) + (has(l, combo as PolicyCue) ? 0 : LOST.combo[on]);
const dps = (l: RuleList, seeds: number, first: number) => Array.from({ length: seeds }, () => 100 - lost(l, first >= LADDER_SEED ? 1 : 0));
const climb = (most: number, more: Partial<Parameters<typeof ladderFrom>[4]> = {}) => ladderFrom(data, [SI, ROSSI], list, most, { dps, failing: () => 0, playable: () => true, ...more });
const without = (text: string) => /"(.*)"$/.exec(text)?.[1];

describe("the ladder", () => {
  it("takes away what costs least a point, and tells each rung's DPS against the top on seeds it wasn't chosen on", () => {
    // By the choice's seeds: heat 0.3 for 3 points, staggered 0.6 for 3, the combo 0.5 for 1.
    const { rungs, top, ends } = climb(9);
    expect(top).toEqual({ complexity: learnability(list).complexity, dps: 100 });
    expect(rungs.map(({ text }) => without(text))).toEqual(["the enemy has a Heat infliction", "the enemy is Staggered", "Si's combo lights up"]);
    expect(rungs.map(({ complexity }) => top.complexity - complexity)).toEqual([3, 6, 7]);
    expect(rungs.map(({ gain }) => Math.round(1000 * gain))).toEqual([-12, -21, -25]);
    expect(rungs.map((rung) => rung.dps)).toEqual([98.8, 97.9, 97.5].map((x) => expect.closeTo(x, 6) as number));
    expect(ends).toMatch(/^the next, "Without rule [12] .*", would cost 4\.5%$/);
    // Against the rung below, not the top one: 98.8 → 100, 97.9 → 98.8, 97.5 → 97.9.
    expect(rungs.map(({ step }) => Math.round(1e4 * step.gain))).toEqual([121, 92, 41]);
  });

  it("names the version worth most at 0.4% a point: here the last that costs less, and the top one where every step costs more", () => {
    // 1.2 for 3 points is worth 0, 0.9 for 3 more +0.3, 0.5 for the last one -0.1.
    const costing = (combos: number) => (l: RuleList, seeds: number, first: number) => dps(l, seeds, first).map((x) => x - (has(l, combo as PolicyCue) ? 0 : combos));
    expect(climb(9, { dps: costing(0.1) }).play).toBe(2);
    const dear = (l: RuleList, seeds: number, first: number) => dps(l, seeds, first).map((x) => 100 - 1.4 * (100 - x));
    expect(climb(1, { dps: dear })).toMatchObject({ play: 0, rungs: { length: 1 } });
  });

  it("is printed from the plainest up, with what each version gains on the one before and has more, and the one to play", () => {
    const rung = (complexity: number, gain: number, se: number, text: string) => ({ text, list, complexity, gain: 0, se: 0, dps: 90, step: { gain, se } });
    const lines = ladderLines({ of: "final", seeds: 384, top: { complexity: 9, dps: 100 }, rungs: [rung(6, 0.0002, 0.0024, "A without b"), rung(4, 0.017, 0.003, "C without d")], play: 1, ends: null }, "the input list").join("\n");
    const at = (words: string | RegExp) => lines.search(words);
    expect([at(/rung 2 +4 +90 *\n/), at(/play +rung 1 +6 +90 +\+1\.70% ± 0\.30 +rung 2 is this: C without d/), at(/the list --out writes +9 +100 +not measurable \(\+0\.02% ± 0\.24\) +rung 1 is this: A without b/)].every((x, i, xs) => x > (xs[i - 1] ?? 0))).toBe(true);
    expect(lines).toContain("To play: rung 1, worth most where a point of complexity costs 0.4%");
  });

  it("passes over what costs over 3% on the seeds it is told on, and says what that was where nothing else is left", () => {
    const heatCosts = (l: RuleList, seeds: number, first: number) => dps(l, seeds, first).map((x) => x - (first >= LADDER_SEED && !has(l, heat as PolicyCue) ? 2 : 0));
    const { rungs, ends } = climb(9, { dps: heatCosts });
    expect(rungs.map(({ text }) => without(text))).toEqual(["the enemy is Staggered", "Si's combo lights up"]);
    expect(ends).toMatch(/^the next, ".* without "the enemy has a Heat infliction"", would cost 4\.5%$/);
  });

  it("plays each rung on all the seeds once, and only the first quarter of them where a list clearly costs too much", () => {
    const seen: [boolean, number, number][] = [];
    climb(1, { dps: (l, seeds, first) => (first >= LADDER_SEED ? seen.push([l === list, seeds, first]) : 0, dps(l, seeds, first).map((x) => x - (first >= LADDER_SEED && !has(l, heat as PolicyCue) ? 2 : 0))) });
    expect(seen).toEqual([[true, 384, 7001], [false, 96, 7001], [false, 96, 7001], [false, 288, 7097]]);
  });

  it("has as many rungs as asked for at most", () => {
    expect(climb(2)).toMatchObject({ rungs: { length: 2 }, ends: null });
  });

  it("has none that cuts more ultimates short than the top does, but the next cheapest", () => {
    const failing = (l: RuleList) => (has(l, heat as PolicyCue) ? 1 : 2);
    expect(climb(9, { failing }).rungs.map(({ text }) => without(text))).toEqual(["the enemy is Staggered", "Si's combo lights up"]);
  });

  it("has none that can't be played", () => {
    expect(climb(9, { playable: (l) => has(l, heat as PolicyCue) }).rungs.map(({ text }) => without(text))).toEqual(["the enemy is Staggered", "Si's combo lights up"]);
  });

  it("says so where nothing is left to take away", () => {
    const bare = resolveRuleList(data, [SI], { opener: [], rules: [{ when: { ultimate: SI }, do: { operator: SI, cast: "ultimate" } }] });
    expect(ladderFrom(data, [SI], bare, 9, { dps, failing: () => 0, playable: () => true })).toMatchObject({ rungs: [], ends: "there is nothing left to take away" });
  });
});
