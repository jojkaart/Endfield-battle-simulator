// The lean core's player against the engine's on rule lists nobody wrote: rules made of what the rule search picks from
// (rulePool), as far as the core knows it. A feature that lets the core read another cue or press another button is in
// the lists from then on.
// Since round 98, until the core's player notices things, both play the engine's presses: the core's player isn't checked.
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import { nextRandom, rulePool, type PolicyCue, type PolicyRule, type PolicyStep, type RuleList } from "@efsim/engine";
import { ComparedFight, Unsupported, builtCore, compileRules } from "@efsim/lean";
import { readFight } from "../../scripts/lean.ts";

const LISTS = 60;

builtCore();
const { data, scenario, list } = readFight();
const short = { ...scenario, durationFrames: 1800 };
const team = short.team.map((build) => build.operator);
const { names } = new ComparedFight(data, short, list).compiled;

const known = (rule: PolicyRule): boolean => {
  try {
    compileRules(names, { opener: [], rules: [rule] });
    return true;
  } catch (error) {
    if (error instanceof Unsupported) return false;
    throw error;
  }
};
const pool = rulePool(data, team, short.controlled ?? "");
const steps = pool.steps.filter((step) => known({ when: { staggered: true }, do: step }));
const sinces = steps.map((step): PolicyCue => ({ since: { operator: step.operator, cast: step.cast, atLeast: 4 } }));
const cues = [...pool.cues.filter((cue) => known({ when: cue, do: steps[0] as PolicyStep })), ...sinces];

/** One list of so many rules, each of one to three cues and presses; the same for the same seed. */
function randomList(seed: number): RuleList {
  let state = seed;
  const below = (end: number): number => {
    const drawn = nextRandom(state);
    state = drawn.seed;
    return Math.floor(drawn.value * end);
  };
  const several = <T>(from: readonly T[], most: number): T[] => Array.from({ length: 1 + below(most) }, () => from[below(from.length)] as T);
  /** The search's own steps are coarse; the player's lists ask for any percent. */
  const anyPercent = (cue: PolicyCue): PolicyCue => {
    const range = below(2) === 0 ? { atLeast: 5 * below(21) } : { below: 5 * below(21) };
    if ("stagger" in cue) return { stagger: range };
    return "energy" in cue ? { energy: { operator: cue.energy.operator, ...range } } : cue;
  };
  const cue = (): PolicyCue => {
    const parts = several(cues, 3).map(anyPercent).map((part) => (below(4) === 0 ? { not: part } : part));
    return parts.length === 1 ? (parts[0] as PolicyCue) : below(2) === 0 ? { all: parts } : { any: parts };
  };
  return { opener: several(steps, 4), rules: Array.from({ length: 3 + below(6) }, () => ({ when: cue(), do: several(steps, 3) })) };
}

describe("a rule list made at random", () => {
  it.each(Array.from({ length: LISTS }, (_, i) => i + 1))("%i is played as the engine plays it", (seed) => {
    const made = randomList(seed);
    expect(new ComparedFight(data, short, made).compare(seed).problems, JSON.stringify(made)).toEqual([]);
  });
});
