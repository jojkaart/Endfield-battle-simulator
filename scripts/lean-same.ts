// Do two versions of the lean core play the same fights (`node scripts/lean.ts same --against <ref>`)? Each with its own
// kit compiler, player and core, all they tell of a fight exactly equal, its state at the end too: a timer that runs longer
// may reach no landing in the fights at hand. For a change that is to change nothing, as a round
// that removes or makes faster; a changed rule sees which fights it reaches and in what. A field only one of them tells
// is named, not a difference. The compiled fights alone, over more teams: lean-models.ts.
import type { PlayerProfile, RotationAction } from "@efsim/engine";
import { energyAtStart } from "@efsim/lean";
import type * as Lean from "@efsim/lean";
import { exampleTeams } from "../packages/cli/src/exampleteams.ts";
import { rotationOf } from "./lean-kits.ts";
import { ABOUTS, fightIn, madeUp, openerOf } from "./lean-made-up.ts";
import { countIn, hadWords, randomLists } from "./lean-random.ts";
import { otherBuilds, readFight, type Fight } from "./lean-fights.ts";

export type Player = Pick<typeof Lean, "LeanCore" | "compileFight" | "compileRules" | "pressesOf">;

/** By part, what a version tells of something, as text; or why it has nothing to tell: `refused` by name, or `stopped`. */
type Told = ReadonlyMap<string, string>;

const MOST_SHOWN = 3;

/** What a version tells, each part as text: a field left undefined is seen too. */
export function told(tell: () => object): Told {
  const words = (_: string, value: unknown) => (value === undefined || Number.isNaN(value) ? String(value) : value);
  try {
    return new Map(Object.entries(tell()).map(([part, what]) => [part, JSON.stringify(what, words)]));
  } catch (error) {
    // Each commit has its own class of refusal.
    return new Map([[error instanceof Error && "gaps" in error ? "refused" : "stopped", JSON.stringify(String(error))]]);
  }
}

/**
 * Says how many of each sort two versions tell the same of, and the first that differ, in which parts; whether all are the
 * same and any was told. `mayLack`: a part of which that is so, or a field in any part, that only one version tells is a
 * change of what it tells then, not a difference; it is named with the number of those it was found in, and of those where
 * it isn't empty. Else the same is the same text.
 */
export function compareSorts<T extends { readonly name: string }>(
  sorts: readonly (readonly [string, Iterable<T>])[],
  versions: readonly [(of: T) => Told, (of: T) => Told],
  say: (line: string) => void,
  mayLack?: (part: string) => boolean,
): boolean {
  const lacking = new Map<string, { in: number; filled: number }>();
  let compared = 0;
  const isSame = sorts.map(([sort, all]) => {
    const [counts, inParts] = [{ same: 0, different: 0, refused: 0, stopped: 0 }, new Map<string, number>()];
    for (const one of all) {
      const [then, now] = versions.map((version) => version(one)) as [Told, Told];
      const alone: Alone = new Map();
      const differing = [...new Set([...then.keys(), ...now.keys()])].flatMap((part): Difference[] => {
        const [before, after] = [then.get(part), now.get(part)];
        if (before === after) return [];
        if (before !== undefined && after !== undefined) {
          const found = mayLack ? difference(JSON.parse(before), JSON.parse(after), part, alone) : { part, before, after };
          return found ? [{ ...found, part, place: found.part }] : [];
        }
        if (!mayLack?.(part)) return [{ part, before, after }];
        addAlone(alone, `${part} (${before === undefined ? "here" : "there"} alone)`, JSON.parse((before ?? after) as string));
        return [];
      });
      for (const [what, filled] of alone) {
        const so = lacking.get(what) ?? { in: 0, filled: 0 };
        lacking.set(what, { in: so.in + 1, filled: so.filled + (filled ? 1 : 0) });
      }
      if (now.has("refused")) counts.refused++;
      else if (now.has("stopped")) counts.stopped++;
      else compared++;
      for (const { part } of differing) inParts.set(part, (inParts.get(part) ?? 0) + 1);
      const [first] = differing;
      if (first === undefined) counts.same++;
      else if (counts.different++ < MOST_SHOWN) say(`  ${one.name} DIFFERS in ${differing.map(({ part }) => part).join(", ")}: ${first.place && first.place !== first.part ? `at ${first.place}` : ""}${firstDifference(first.before, first.after)}`);
    }
    const reach = [...inParts].map(([part, times]) => `${part} in ${times}`).join(", ");
    say(`${sort}: ${counts.same} the same, ${counts.different} different${reach && ` (${reach})`}; ${counts.refused} refused by name, ${counts.stopped} stopped by an error`);
    return counts.different === 0;
  }).every(Boolean);
  if (lacking.size > 0) say(`not compared: ${[...lacking].map(([what, times]) => `${what} in ${times.in}${times.filled === times.in ? "" : times.filled === 0 ? ", always empty" : `, not empty in ${times.filled}`}`).join("; ")}`);
  if (compared === 0) say("nothing was compared");
  return isSame && compared > 0;
}

/** What only one version tells of a fight, and whether anywhere in it more than nothing. */
type Alone = Map<string, boolean>;

function addAlone(alone: Alone, what: string, value: unknown): void {
  const empty = value === null || value === false || (typeof value === "object" && Object.keys(value).length === 0);
  alone.set(what, (alone.get(what) ?? false) || !empty);
}

/** What two versions tell otherwise, as text; undefined: nothing. */
interface Difference {
  readonly part: string;
  /** Where in the part. */
  readonly place?: string;
  readonly before: string | undefined;
  readonly after: string | undefined;
}

/**
 * The first place in a part where two versions' values differ. An object that has all the other's fields and more isn't
 * another: those are added to `alone`. Where each has one the other lacks, it is another kind of thing.
 */
function difference(before: unknown, after: unknown, part: string, alone: Alone): Difference | undefined {
  const other = { part, before: JSON.stringify(before), after: JSON.stringify(after) };
  if (other.before === other.after) return undefined;
  if (Array.isArray(before) && Array.isArray(after)) return before.length === after.length ? firstOf(before.map((x, i) => () => difference(x, after[i], `${part}[]`, alone))) : other;
  if (!isObject(before) || !isObject(after)) return other;
  const [there, here, both] = [Object.keys(before).filter((key) => !(key in after)), Object.keys(after).filter((key) => !(key in before)), Object.keys(before).filter((key) => key in after)];
  if (both.length === 0 || (there.length > 0 && here.length > 0)) return other;
  for (const key of there) addAlone(alone, `${part}.${key} (there alone)`, before[key]);
  for (const key of here) addAlone(alone, `${part}.${key} (here alone)`, after[key]);
  return firstOf(both.map((key) => () => difference(before[key], after[key], `${part}.${key}`, alone)));
}

const isObject = (value: unknown): value is Readonly<Record<string, unknown>> => typeof value === "object" && value !== null && !Array.isArray(value);

function firstOf(tries: readonly (() => Difference | undefined)[]): Difference | undefined {
  for (const tried of tries) {
    const found = tried();
    if (found) return found;
  }
  return undefined;
}

function firstDifference(then = "nothing", now = "nothing"): string {
  let at = 0;
  while (then[at] === now[at]) at++;
  const around = (text: string) => text.slice(Math.max(0, at - 80), at + 80);
  return `\n    then …${around(then)}…\n    now  …${around(now)}…`;
}

interface Played extends Fight {
  readonly name: string;
  readonly seed: number;
  /** Played by these presses, not by the list. */
  readonly rotation?: readonly RotationAction[];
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

/** So many of each kind: they meet the rules that no example team has. */
export function* madeUpFights(count: number): Generator<Played> {
  for (const about of ABOUTS) {
    for (let seed = 1; seed <= count; seed++) {
      const made = madeUp(seed, about);
      const by = made.inTurn ? { list: { opener: openerOf(made), rules: [] } } : { list: { opener: [], rules: [] }, rotation: rotationOf(made.presses) };
      yield { name: `made-up kits (${about}) ${seed}`, ...fightIn(made), ...by, seed: 1 };
    }
  }
}

/** Without one of these a version hasn't told the fight. */
const NEEDED = new Set(["damage", "landings", "suffered", "sp", "energy", "presses", "refused", "stopped"]);

/** Plays the example teams, the team's other builds, random lists of it and made-up kits on both. */
export function sameFights(fight: Fight, [theirs, ours]: readonly [Player, Player], { seeds, lists, player }: { readonly seeds: number; readonly lists: number; readonly player: PlayerProfile | null }, say: (line: string) => void): boolean {
  const had = new Map<string, number>();
  const telling = ({ LeanCore, compileFight, compileRules, pressesOf }: Player, counts?: Map<string, number>) => ({ data, scenario, list, rotation, seed }: Played) =>
    told(() => {
      const { model, names } = compileFight(data, scenario);
      const by = rotation ? { presses: pressesOf(names, rotation) } : { rules: compileRules(names, list, player) };
      const report = new LeanCore(model).playOne(seed, by, { energy: energyAtStart(names, scenario), record: true, looks: true, endState: true });
      const { record, ...sums } = report.statistics;
      const presses = report.run?.presses ?? by.presses ?? [];
      if (counts) countIn(counts, { data, names, presses, report });
      const atTheEnd = Object.entries(report.endState ?? {}).map(([part, state]) => [`${part} at the end`, state as unknown]);
      return { ...sums, ...record, ...report.run, presses, ...Object.fromEntries(atTheEnd) };
    });
  const sorts: readonly (readonly [string, Iterable<Played>])[] = [
    ["example teams", exampleFights(seeds)],
    ["other builds", otherBuilds(fight.data, fight.scenario).map((build) => ({ ...fight, ...build, seed: 1001 }))],
    ["random lists", randomFights(fight, lists)],
    ["made-up kits", madeUpFights(lists)],
  ];
  const isSame = compareSorts(sorts, [telling(theirs), telling(ours, had)], say, (part) => !NEEDED.has(part));
  say(hadWords(had));
  return isSame;
}

