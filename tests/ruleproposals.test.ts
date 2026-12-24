// The rule edits that explain what other decisions gained (engine planning/ruleproposals.ts; docs/design/rules.md
// "Rollouts from the list's own fight", round 85): they name the cue that tells the gaining moments from the losing ones.
import { describe, expect, it } from "vitest";
import { proposeRules, type DeviationSample, type PolicyCue, type RuleList } from "@efsim/engine";
import { loadGameData } from "@efsim/data";

const data = loadGameData();

describe("rule proposals", () => {
  const rules: RuleList = {
    opener: [],
    rules: [
      { when: { ultimate: "A" }, do: { operator: "A", cast: "ultimate" } },
      { when: { sp: { atLeast: 100 } }, do: { operator: "B", cast: "battle" } },
    ],
  };
  const pool: PolicyCue[] = [{ staggered: true }, { sp: { atLeast: 200 } }];
  const wobble = (i: number) => (i % 2 ? 0.001 : -0.001);
  const at = (i: number) => ({ fight: `f${i % 4}`, frame: i * 100, cues: [i % 2 === 0, i % 3 === 0] });

  it("guards a rule with the cue its gaining holds share", () => {
    const samples: DeviationSample[] = Array.from({ length: 48 }, (_, i) => ({ ...at(i), rule: 0, hold: 5, gain: (i % 2 === 0 ? -0.01 : 0.01) + wobble(i >> 1) }));
    const [best] = proposeRules(data, rules, pool, samples);
    expect(best?.kind).toBe("guard");
    expect(best?.list.rules[0]?.when).toEqual({ all: [{ ultimate: "A" }, { staggered: true }] });
    expect(best?.support).toBe(24);
  });

  it("makes a sequence of a rule whose hold gains unless another button was just pressed", () => {
    const list2: RuleList = { opener: [], rules: [...rules.rules, { when: { combo: "C" }, do: { operator: "C", cast: "combo" } }] };
    const first = { operator: "C", cast: "combo", shows: "sequence 2" } as const;
    const samples: DeviationSample[] = Array.from({ length: 48 }, (_, i) => ({ ...at(i), cues: [false, false], recent: i % 4 === 0 ? [first] : [], rule: 0, hold: 5, gain: (i % 4 === 0 ? -0.03 : 0.01) + wobble(i) }));
    const [best] = proposeRules(data, list2, pool, samples);
    expect(best?.kind).toBe("sequence");
    expect(best?.list.rules).toEqual([
      rules.rules[1],
      { when: { all: [{ combo: "C" }, { ultimate: "A" }] }, do: [first, { operator: "A", cast: "ultimate" }] },
      list2.rules[2],
    ]);
  });

  it("turns a press that gains under a cue into a rule before the one it went before, and says nothing of a losing one", () => {
    const press = { operator: "C", cast: "battle" } as const;
    const samples: DeviationSample[] = Array.from({ length: 48 }, (_, i) => ({ ...at(i), rule: 1, press, gain: (i % 3 === 0 ? 0.02 : -0.02) + wobble(i) }));
    const [best] = proposeRules(data, rules, pool, samples);
    expect(best?.kind).toBe("press");
    expect(best?.list.rules[1]).toEqual({ when: { sp: { atLeast: 200 } }, do: press });
    expect(proposeRules(data, rules, pool, samples.map((s) => ({ ...s, gain: -Math.abs(s.gain) })))).toEqual([]);
  });
});
