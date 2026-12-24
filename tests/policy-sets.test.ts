// Rule sets, the cues of 2026-11-22 and the objective across starts (engine policy.ts, policysearch.ts, ruleedits.ts;
// docs/design/rules.md "Rule sets", "The objective across starts"): a set's rules are read only while its condition
// holds (the same run as the condition written into each rule), its condition counts once in the learnability, flat
// lists are unchanged; the ultimates-ready count, the ultimate gauge and a status's level read the state; the search's
// set moves and Corrosion setups give valid lists; the objective is the starts' mean.
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import {
  cueCost,
  describeCue,
  describeRule,
  editSets,
  effectiveRules,
  framesOf,
  learnability,
  pairedGain,
  playRules,
  reactionSetupEdits,
  resolveRuleList,
  rulePool,
  setMoveEdits,
  startsObjective,
  type PolicyCue,
  type RuleList,
  type TimelineScenario,
} from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { fixedRules } from "./helpers/rule-lists.ts";

const data = loadGameData();
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const owner = readScenario(join(ROOT, "examples/estella-si-akekuri-arcane.scenario.json"));
const zero = readScenario(join(ROOT, "examples/estella-si-akekuri-arcane-zero.scenario.json"));
const typhoeus = readScenario(join(ROOT, "examples/typhoeus-arcane-liino-perlica.scenario.json"));
const team = owner.team.map((b) => b.operator);
const fight = (sc: TimelineScenario, seconds: number): TimelineScenario => ({ ...sc, durationFrames: framesOf(seconds), rotation: [] });
const list = (raw: RuleList) => resolveRuleList(data, team, raw);
// The owner's list without its setup set (the flat list it was until 2026-11-22): a fixed copy, not the example.
const ownerList: RuleList = list(fixedRules("estella-flat"));

describe("rule sets", () => {
  const corrosionUp = { statusLevel: { status: "corrosion", atLeast: 4 } } as const;
  const withSet: RuleList = list({
    opener: [{ operator: "Si", cast: "battle" }],
    sets: [{ name: "setup", when: { not: corrosionUp } }],
    rules: [
      { when: { ultimate: "Si" }, do: { operator: "Si", cast: "ultimate" } },
      { when: { infliction: { element: "heat", atLeast: 2 } }, do: { operator: "Arcane", cast: "battle" }, set: "setup" },
      { when: { sp: { atLeast: 100 } }, do: { operator: "Akekuri", cast: "battle" }, set: "setup" },
      { when: { combo: "Arcane" }, do: { operator: "Arcane", cast: "combo" } },
    ],
  });

  it("reads a set's rules only while its condition holds: the same run as the condition written into each rule", () => {
    const { sets: _sets, ...noSets } = withSet;
    const inline: RuleList = { ...noSets, rules: withSet.rules.map(({ set, ...r }) => (set ? { ...r, when: { all: [{ not: corrosionUp }, r.when] } } : r)) };
    const a = playRules(data, fight(owner, 40), withSet, { seed: 3 });
    const b = playRules(data, fight(owner, 40), list(inline), { seed: 3 });
    expect(a.rotation).toEqual(b.rotation);
    expect(a.fired).toEqual(b.fired);
    expect(a.fired[1]).toBeGreaterThan(0);
    expect(effectiveRules(withSet).rules[1]?.when).toEqual({ all: [{ not: corrosionUp }, { infliction: { element: "heat", atLeast: 2 } }] });
  });

  it("counts a set's condition once, however many rules it has; a flat list is unchanged", () => {
    const l = learnability(withSet);
    const { sets: _sets, ...noSets } = withSet;
    const flat = learnability({ ...noSets, rules: withSet.rules.map(({ set: _s, ...r }) => r) });
    expect(l.cueCost).toBe(flat.cueCost + cueCost({ not: corrosionUp }).cost);
    expect(effectiveRules(ownerList)).toBe(ownerList);
    expect(describeRule(data, withSet.rules[1] as never, withSet.sets)).toMatch(/^\[setup: while the enemy hasn't Corrosion at level 4 or more\] When/);
  });

  it("refuses a rule naming a set the list doesn't define, and two sets of one name", () => {
    expect(() => list({ opener: [], rules: [{ when: { combo: "Si" }, do: { operator: "Si", cast: "combo" }, set: "x" }] })).toThrow(/set x/);
    expect(() => list({ opener: [], sets: [{ name: "a", when: { staggered: true } }, { name: "a", when: { staggered: false } }], rules: [] })).toThrow(/name of its own/);
  });

  it("the search's set moves give lists the team can play", () => {
    const pool = rulePool(data, team, owner.controlled as string);
    let rng = 7;
    const r = () => ((rng = (rng * 16807) % 2147483647) / 2147483647);
    let l = ownerList;
    for (let i = 0; i < 30; i++) {
      l = list(editSets(r, pool, l));
      const used = new Set(l.rules.flatMap((x) => (x.set ? [x.set] : [])));
      expect((l.sets ?? []).every((s) => used.has(s.name))).toBe(true);
    }
    for (const c of setMoveEdits(data, withSet)) list(c.list);
  });
});

describe("setups in the guided search", () => {
  const corrosion = (l: RuleList) => reactionSetupEdits(data, l).filter((c) => c.list.sets?.some((s) => s.name === "corrosion setup"));
  it("proposes a Corrosion setup set for Arcane with a non-Nature inflicter (Akekuri's Heat, Perlica's Electric)", () => {
    const own = corrosion(ownerList);
    expect(own.some((c) => /Akekuri's battle skill/.test(c.text) && /Arcane's battle skill/.test(c.text))).toBe(true);
    for (const c of own) {
      const l = list(c.list);
      expect(l.sets?.find((s) => s.name === "corrosion setup")?.when).toEqual({ statusLevel: { status: "corrosion", below: 4 } });
    }
    const tTeam = typhoeus.team.map((b) => b.operator);
    // The list without its own Corrosion setup (round 57's guided search added it to the example): a fixed copy.
    const tList = resolveRuleList(data, tTeam, fixedRules("perlica-flat"));
    const t = corrosion(tList);
    expect(t.some((c) => /Perlica's battle skill/.test(c.text))).toBe(true);
    // The list's own guard on Akekuri's battle skill (not in her ultimate, which it would end) stays on the setup's press.
    const ake = own.find((c) => /Akekuri's battle skill/.test(c.text));
    expect(JSON.stringify(ake?.list.rules.find((r) => r.set === "corrosion setup" && JSON.stringify(r.do).includes("chr_0019_karin"))?.when)).toContain("zone_hold");
    // The variant holding the list's own Arcane battle skills for the "up" set.
    expect(t.some((c) => c.list.rules.some((r) => r.set === "corrosion up"))).toBe(true);
  });
});

describe("the cues of 2026-11-22", () => {
  /** Whether a player without a delay presses on each cue as the fight begins. */
  const atTheStart = (sc: TimelineScenario, cues: readonly PolicyCue[]) =>
    cues.map((when) => {
      const [first] = playRules(data, fight(sc, 1), list({ opener: [], rules: [{ when, do: { operator: "Si", cast: "battle" } }] }), { reactionSeconds: 0 }).rotation;
      return first?.at === 0 && first.skill === "chr_0036_jsspsi_normal_skill";
    });
  it("counts the ultimates ready and reads the gauge: all four full at a full-energy start, none from zero", () => {
    const cues = [{ ultimates: { atLeast: 4 } }, { ultimates: { below: 1 } }, { energy: { operator: "chr_0036_jsspsi", atLeast: 100 } }, { energy: { operator: "chr_0036_jsspsi", below: 1 } }] as const;
    expect(atTheStart(owner, cues)).toEqual([true, false, true, false]);
    expect(atTheStart(zero, cues)).toEqual([false, true, false, true]);
    expect(describeCue(data, { ultimates: { atLeast: 2 } })).toBe("2 or more ultimates are ready");
    expect(describeCue(data, { energy: { operator: "chr_0036_jsspsi", below: 50 } })).toBe("Si's ultimate gauge is below 50% full");
  });
  it("reads a status's level, 0 while it isn't on, and ranks the new cues", () => {
    expect(atTheStart(owner, [{ statusLevel: { status: "corrosion", below: 1 } }, { statusLevel: { status: "corrosion", atLeast: 1 } }])).toEqual([true, false]);
    expect(cueCost({ statusLevel: { status: "corrosion", atLeast: 4 } }).rank).toBe(3);
    expect(cueCost({ ultimates: { atLeast: 2 } }).rank).toBe(4);
    expect(cueCost({ energy: { operator: "x", atLeast: 50 } }).rank).toBe(5);
    expect(() => list({ opener: [], rules: [{ when: { ultimates: { atLeast: 1.5 } }, do: { operator: "Si", cast: "combo" } }] })).toThrow(/whole number/);
  });
});

describe("the objective across starts", () => {
  it("is the starts' mean per seed, so a paired gain over it weighs each start by its DPS", () => {
    expect(startsObjective([[10, 20, 30], [30, 40]])).toEqual([20, 30]);
    expect(startsObjective([[10], [30]], [3, 1])).toEqual([15]);
    expect(() => startsObjective([])).toThrow();
    // +10% on one start, −10% on the other at the same level: no gain over both.
    const a = [startsObjective([[100, 100], [100, 100]]), startsObjective([[110, 111], [90, 89]])];
    expect(pairedGain(a[0] as number[], a[1] as number[]).gain).toBeCloseTo(0, 10);
  });
});
