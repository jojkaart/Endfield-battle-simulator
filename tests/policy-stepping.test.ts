// The rule driver's event stepping against its frame-by-frame reference (engine policy.ts playRules; docs/design/rules.md
// "Rule-based rotations"). The checks on a rules run: tests/policy-checks.test.ts. The example teams are rules.ts
// exampleTeams (round 71): a new examples/ team is checked by being there.
// scans: examples/
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { framesOf, playRules, resolveRuleList } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { exampleTeams, readRuleList } from "../packages/cli/src/rules.ts";
import { fixedRules } from "./helpers/rule-lists.ts";

const data = loadGameData();
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const EXAMPLE_TEAMS = exampleTeams();
const example = (t: string, zero = false) => {
  const sc = readScenario(join(ROOT, "examples", `${t}${zero ? "-zero" : ""}.scenario.json`));
  return { sc, list: resolveRuleList(data, sc.team.map((b) => b.operator), readRuleList(join(ROOT, "examples", `${t}.rules.json`))) };
};

describe("event stepping", () => {
  it.each(EXAMPLE_TEAMS)("%s: the same run as stepping frame by frame (several seeds, full energy and from zero)", (t) => {
    for (const [zero, seed] of [[false, 1], [false, 2], [false, 3], [true, 4]] as const) {
      const { sc, list: l } = example(t, zero);
      const fight90 = { ...sc, durationFrames: 90 * 30, rotation: [] };
      const a = playRules(data, fight90, l, { seed });
      const b = playRules(data, fight90, l, { seed, stepping: "frames" });
      expect(a.rotation).toEqual(b.rotation);
      expect(a.sustainedDps).toBe(b.sustainedDps);
      expect(a.fired).toEqual(b.fired);
    }
  });
});

describe("event stepping with rule sets and the cues of 2026-11-22", () => {
  it("a Corrosion setup set, the ultimates-ready count and the ultimate gauge: the same run frame by frame", () => {
    // A list of a fixed shape (no sets of its own): the example's own sets would clash with the ones written here.
    const { sc } = example("typhoeus-arcane-liino-perlica", true);
    const base = fixedRules("perlica-flat");
    const l = resolveRuleList(data, sc.team.map((b) => b.operator), {
      ...base,
      sets: [{ name: "corrosion setup", when: { statusLevel: { status: "corrosion", below: 4 } } }],
      rules: [
        { when: { all: [{ ultimates: { atLeast: 2 } }, { ultimate: "Arcane" }] }, do: { operator: "Arcane", cast: "ultimate" } },
        { when: { energy: { operator: "Liino", atLeast: 60 } }, do: { operator: "Liino", cast: "combo" } },
        { when: { infliction: { element: "electric", atLeast: 2 } }, do: { operator: "Arcane", cast: "battle" }, set: "corrosion setup" },
        { when: { sp: { atLeast: 100 } }, do: { operator: "Perlica", cast: "battle" }, set: "corrosion setup" },
        ...base.rules,
      ],
    });
    const fight90 = { ...sc, durationFrames: framesOf(90), rotation: [] };
    const a = playRules(data, fight90, l, { seed: 5 });
    const b = playRules(data, fight90, l, { seed: 5, stepping: "frames" });
    expect(a.rotation).toEqual(b.rotation);
    expect(a.fired).toEqual(b.fired);
    expect(a.fired[2]).toBeGreaterThan(0);
  });
});
