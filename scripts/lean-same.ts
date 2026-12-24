// Do two versions of the lean core play the same fights (`node scripts/lean.ts same --against <ref>`)? Each with its own
// kit compiler, player and core, all they tell of a fight exactly equal. For a change that is to change nothing, as a round
// that removes or makes faster; a changed rule sees which fights it reaches and in what. The compiled fights alone, over
// more teams: lean-models.ts.
import type { PlayerProfile } from "@efsim/engine";
import type * as Lean from "@efsim/lean";
import { exampleTeams } from "../packages/cli/src/rules.ts";
import { randomLists } from "./lean-random.ts";
import { otherBuilds, readFight, type Fight } from "./lean.ts";

export type Player = Pick<typeof Lean, "LeanCore" | "compileFight" | "compileRules">;

interface Played extends Fight {
  readonly name: string;
  readonly seed: number;
}

const MOST_SHOWN = 5;

/** The parts of what a version tells of a fight, each as text, or why it refuses the fight. */
function told({ LeanCore, compileFight, compileRules }: Player, { data, scenario, list, seed }: Played, player: PlayerProfile | null): Map<string, string> {
  try {
    const { model, names } = compileFight(data, scenario);
    const { statistics, run } = new LeanCore(model).playOne(seed, { rules: compileRules(names, list, player) }, { record: true, looks: true });
    const { record, ...sums } = statistics;
    return new Map(Object.entries({ ...sums, ...record, ...run }).map(([part, what]) => [part, JSON.stringify(what)]));
  } catch (error) {
    // Each commit has its own class of refusal.
    if (error instanceof Error && "gaps" in error) return new Map([["refused", error.message]]);
    throw error;
  }
}

function* exampleFights(seeds: number): Generator<Played> {
  for (const team of exampleTeams().flatMap((name) => [name, `${name}-zero`])) {
    const fight = readFight(`examples/${team}`);
    for (let seed = 1001; seed < 1001 + seeds; seed++) yield { ...fight, name: `${team} ${seed}`, seed };
  }
}

function* randomFights(fight: Fight, count: number): Generator<Played> {
  const make = randomLists(fight);
  for (let seed = 1; seed <= count; seed++) yield { ...make(seed), name: `random list ${seed}`, seed };
}

/** Plays the example teams, the team's other builds and random lists of it on both; says which differ, in which parts. */
export function sameFights(fight: Fight, [theirs, ours]: readonly [Player, Player], { seeds, lists, player }: { readonly seeds: number; readonly lists: number; readonly player: PlayerProfile | null }, say: (line: string) => void): boolean {
  const sorts: readonly (readonly [string, Iterable<Played>])[] = [
    ["example teams", exampleFights(seeds)],
    ["other builds", otherBuilds(fight.data, fight.scenario).map((build) => ({ ...fight, ...build, seed: 1001 }))],
    ["random lists", randomFights(fight, lists)],
  ];
  const oneSided = new Set<string>();
  const isSame = sorts.map(([sort, fights]) => {
    const [counts, inParts] = [{ same: 0, refused: 0, different: 0 }, new Map<string, number>()];
    for (const played of fights) {
      const [then, now] = [theirs, ours].map((version) => told(version, played, player)) as [Map<string, string>, Map<string, string>];
      const isRefused = then.has("refused") || now.has("refused");
      // A part only one of them tells is a change of the report, not of the fight.
      const differing = [...new Set([...then.keys(), ...now.keys()])].filter((part) => {
        if (isRefused || (then.has(part) && now.has(part))) return then.get(part) !== now.get(part);
        oneSided.add(`${part} (${then.has(part) ? "there" : "here"} alone)`);
        return false;
      });
      differing.forEach((part) => inParts.set(part, (inParts.get(part) ?? 0) + 1));
      if (differing.length > 0 && counts.different++ < MOST_SHOWN) say(`  ${played.name} DIFFERS in ${differing.join(", ")}`);
      else if (differing.length === 0) counts[isRefused ? "refused" : "same"]++;
    }
    const reach = [...inParts].map(([part, times]) => `${part} in ${times}`).join(", ");
    say(`${sort}: ${counts.same} the same, ${counts.refused} refused by both, ${counts.different} different${reach && ` (${reach})`}`);
    return counts.different === 0;
  }).every(Boolean);
  if (oneSided.size > 0) say(`not compared: ${[...oneSided].join(", ")}`);
  return isSame;
}
