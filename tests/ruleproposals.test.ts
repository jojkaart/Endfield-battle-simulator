// The rule edits that explain what other decisions gained (engine planning/ruleproposals.ts; docs/design/rules.md
// "Rollouts from the list's own fight", round 85): they name the cue that tells the gaining moments from the losing ones.
import { describe, expect, it } from "vitest";
import { nearbyEdits, proposeRules, type DeviationSample, type PolicyCue, type RuleList } from "@efsim/engine";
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

describe("every list a step away", () => {
  const list: RuleList = {
    opener: [],
    rules: [
      { when: { all: [{ ultimate: "A" }, { sp: { atLeast: 100 } }] }, do: { operator: "A", cast: "ultimate" } },
      { when: { combo: "B" }, do: { operator: "B", cast: "combo" } },
      { when: { sp: { atLeast: 100 } }, do: { operator: "B", cast: "battle" } },
    ],
  };
  const cues: PolicyCue[] = [{ staggered: true }, { sp: { atLeast: 200 } }, { comboCooldown: "A" }];
  const sample = (rule: number, ...holds: boolean[]): DeviationSample => ({ fight: "f", frame: 0, cues: holds, rule, gain: 0 });
  /** The Stagger comes and goes at the first rule's presses and is up at the third's; the SP are never at 200. */
  const samples = [sample(0, true, false, true), sample(0, false, false, false), sample(2, true, false, false)];
  const edits = nearbyEdits(data, ["A", "B"], list, cues, samples);
  const whens = (rule: number) => edits.filter((edit) => edit.list.rules.length === 3 && edit.list.rules.every((r, i) => i === rule || r === list.rules[i])).map((edit) => edit.list.rules[rule]).filter((r) => r !== list.rules[rule] && r?.do === list.rules[rule]?.do).map((r) => r?.when);
  const [staggered, not] = [{ staggered: true }, { staggered: false }];

  it("has each rule in every other place", () => {
    const orders = edits.filter((edit) => edit.list.rules.every((rule) => list.rules.includes(rule)) && edit.list.opener.length === 0).map((edit) => edit.list.rules.map((rule) => list.rules.indexOf(rule)).join(""));
    expect([...new Set(orders)].sort()).toEqual(["021", "102", "120", "201"]);
  });

  it("asks a rule for one more sign, or for that instead of one it has but its own button's: of the easy ones that come and go, what holds it back", () => {
    const [own, sp] = [{ ultimate: "A" }, { sp: { atLeast: 100 } }];
    expect(whens(0)).toEqual([{ all: [own, sp, staggered] }, { all: [own, staggered] }, { all: [own, sp, not] }, { all: [own, not] }]);
    // The third's presses all have the Stagger: asking for it changes nothing.
    expect(whens(2)).toEqual([staggered, { all: [sp, not] }, not]);
  });

  it("puts another press after a rule's own, a battle skill before it, and one press before everything", () => {
    const steps = (rule: number) => edits.map((edit) => edit.list.rules[rule]?.do).filter(Array.isArray).map((presses) => (presses as { operator: string; cast: string }[]).map(({ operator, cast }) => `${operator} ${cast}`).join(", "));
    expect(steps(2)).toEqual(["A battle", "A combo", "A ultimate", "B combo", "B ultimate"].map((press) => `B battle, ${press}`));
    expect(steps(1)).toEqual(["B combo, A battle", "A battle, B combo", "B combo, A combo", "B combo, A ultimate", "B combo, B battle", "B battle, B combo", "B combo, B ultimate"]);
    expect(edits.flatMap((edit) => edit.list.opener)).toEqual(["A", "B"].flatMap((operator) => ["battle", "ultimate"].map((cast) => ({ operator, cast }))));
  });
});
