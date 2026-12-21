// Rollouts from a rule list's own fight (engine planning/rollout.ts, ruleproposals.ts; docs/design/rules.md "Rollouts
// from the list's own fight", round 85): a fork gone on with unchanged is the run it was taken from, a deviation is
// played there, and the proposals name the cue that tells the gaining moments from the losing ones.
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { FPS, playRules, proposeRules, resolveRuleList, rollout, rulesScenario, traceList, treeBranch, type DeviationSample, type PolicyCue, type RotationAction, type RuleList } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { fixedRules } from "./helpers/rule-lists.ts";

const data = loadGameData();
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const base = rulesScenario(data, readScenario(join(ROOT, "examples/estella-si-akekuri-arcane.scenario.json")), 40);
const list = resolveRuleList(data, base.team.map((b) => b.operator), fixedRules("estella-flat"));
const scenario = { ...base, options: { ...base.options, seed: 7 } };
const cues: PolicyCue[] = [{ sp: { atLeast: 200 } }, { staggered: true }];
const traced = traceList(data, scenario, list, { seed: 7 }, { cues, sampleEvery: 3 * FPS });

describe("rollouts", () => {
  it("traces the run without changing it", () => {
    const plain = playRules(data, scenario, list, { seed: 7 });
    expect(traced.run.total).toBe(plain.total);
    expect(traced.run.rotation).toEqual(plain.rotation);
    expect(traced.decisions.some((d) => d.rule !== null)).toBe(true);
    expect(traced.decisions.some((d) => d.rule === null)).toBe(true);
    expect(traced.damageAt(40 * FPS)).toBeCloseTo(plain.total, 3);
  });

  it("goes on from a fork to the same damage as the run it was taken from", () => {
    const h = [5 * FPS, 10 * FPS];
    for (const d of traced.decisions.filter((x, i) => i % 6 === 0 && x.frame < 30 * FPS)) {
      const got = rollout(data, scenario, list, { seed: 7 }, d.fork, null, h);
      h.forEach((x, j) => expect(got[j]).toBeCloseTo(traced.damageAt(d.frame + x) - traced.damageAt(d.frame), 3));
    }
  });

  it("holds a rule and presses another button at the moment", () => {
    const d = traced.decisions.find((x) => x.rule !== null && x.frame < 30 * FPS);
    if (!d) throw new Error("no firing");
    const presses: { frame: number; rule: number | null }[] = [];
    const watch = (from: typeof d.fork) => {
      presses.length = 0;
      playRules(data, scenario, list, { seed: 7, from, until: d.frame + 2 * FPS, observer: { press: (_a, frame, _s, rule) => presses.push({ frame, rule }) } });
      return [...presses];
    };
    expect(watch(d.fork)[0]).toEqual({ frame: d.frame, rule: d.rule });
    const held = watch({ ...d.fork, heldUntil: list.rules.map((_, i) => (i === d.rule ? d.frame + FPS : 0)) });
    expect(held.filter((p) => p.rule === d.rule && p.frame < d.frame + FPS)).toEqual([]);
    const other = traced.decisions.find((x) => x.frame < 30 * FPS && x.startable.length > 0);
    if (!other) throw new Error("nothing could start");
    const step = other.startable[0] as (typeof other.startable)[number];
    const out: string[] = [];
    playRules(data, scenario, list, { seed: 7, from: { ...other.fork, queue: [{ step, rule: null, since: other.frame }] }, until: other.frame + FPS, observer: { press: (_a, frame, s) => s && out.push(`${frame} ${s.operator} ${s.cast}`) } });
    expect(out[0]).toBe(`${other.frame} ${step.operator} ${step.cast}`);
  });

  it("branches the tree from the decision's own state", () => {
    const d = traced.decisions.find((x) => x.frame > 5 * FPS);
    if (!d) throw new Error("no decision");
    const branch = treeBranch(data, scenario, traced.run, d.frame, 3, { beamWidth: 2 });
    expect(branch.length).toBeGreaterThan(0);
    expect(branch.every((a: RotationAction) => (a.at as number) >= d.frame)).toBe(true);
    const got = rollout(data, scenario, list, { seed: 7 }, d.fork, { rotation: branch }, [3 * FPS]);
    expect(got[0]).toBeGreaterThan(0);
  });
});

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
