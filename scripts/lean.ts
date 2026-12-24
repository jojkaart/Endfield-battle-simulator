// The lean core (@efsim/lean, docs/design/lean-core.md) beside the engine: the comparison over more seeds and builds than
// the tests play, what the kit compiler lacks, and the core's speed.
//
// Usage: node scripts/lean.ts <what> [--team <scenario>] [--seeds n]
//   match    the engine's rule run against the core's, by its presses and by its rules: every landing, the state at the
//            end and every 10 s, and the run's own numbers; for the first seed that differs, the frame from which the
//            states do, what differs there and what was pressed and landed in the second before
//   builds   match again in other builds: each operator with every weapon and gear set, the first with those nobody can
//            wear too, or another one controlled; one seed each
//   random   fights of a minute nobody wrote, on both: the team with rule lists made at random; every seed that differs, the
//            first three with their team and list; and what the fights had, from combos to Staggers: a rule none of them
//            met is not tested by them
//   --player tight|logs|casual   match, builds, random, same, speed: who follows the list (default logs)
//   --teams  random: teams made at random too, of the operators, weapons and gear sets that play
//   --kits <name>,…   random --teams: only teams with all of these in them ("Rossi,Long Heritage")
//   --made-up   random: instead of teams, kits made up at random, and what their hits do to the enemy; the first three that
//            differ are made as small as they can be, and one that is meant to differ (lean-made-up.ts `MEANT`) is no
//            failure. --applying: their triggers apply something to the enemy too. --paths: instead of that, jumps, stops,
//            triggers, cooldowns, combo windows and chains. --control: or whom the player controls and what their attack
//            button is
//   --lists n, --seed n   random: how many fights (default 60), from which seed on (default 1); --seed n,m,…: these alone
//   census   the kit features the compiler lacks, over every operator's, weapon's and gear set's kit
//   --with <feature>,…   census: the kits that would play had it these too, and which feature would then free which
//   models   --against <ref>: whether that commit's compiler makes the same of every team, byte by byte: the examples, the
//            census' teams, `builds`' ones, and --lists n random teams, kits with one thing changed and made-up kits
//   same     --against <ref>: whether that commit's compiler, player and core play the same fights, every landing, gain and
//            press exactly: the example teams (--seeds n), `builds`' ones, --lists n random lists and n made-up kits of
//            each kind; else which fights differ and in what. It ends with what the fights had, as `random`
//   sizes    the core's lines, kinds and state fields, each against its ceiling
//   break <file.rs>:<a line's number or a text of it>… [--with <new text>]   is there a test that holds this rule? Each
//            place broken by itself, on a copy of the working tree (the line or text left out, or the new one there), the
//            tests/lean-*.test.ts that notice, and what holds it: a rule's test, a comparison only (what the example teams
//            happen to do) or nothing; exit 0 where a rule's test holds each. The tests run once with nothing broken first,
//            and have to pass
//   --tests <file>,…   break: only these test files, seconds a place in place of a minute or two
//   build    the core's WebAssembly (--checked: with its own checks on); whatever loads the core builds it too when its
//            files changed
//   lint     rustfmt and clippy on the core (npm run lint runs it)
//   speed    --against <ref>,…: CPU of compiling the team, a rule run and its presses alone at those commits and in this
//            tree, in turn, each against all before it with the 95% interval, and what each played (a copy of each in
//            scratch/at/); a copy's folder does too (node scripts/at-commit.ts <ref> --patch <diff> prints it). Like `same` it
//            takes a commit since round 103 (c247ab4d). To quote it: node scripts/with-lock.ts --kind single --expect 3
//            node scripts/lean.ts speed --against <ref>
//   --pairs n   speed --against: how often each side plays its eight seeds (default 40)
//   --team   a scenario without .scenario.json, its rules beside it (default examples/si-mimino-rossi-akekuri)
// What compares, breaks or times ends with `EFSIM-DONE lean-<what> pass|fail`, so that `node scripts/runstate.ts wait
// <its output> lean-<what>` can wait for it.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { readRules, readScenario } from "@efsim/cli";
import { loadGameData } from "@efsim/data";
import { PLAYER_PROFILES, rulesScenario, type Build, type GameData, type PlayerProfile, type RuleList, type TimelineScenario } from "@efsim/engine";
import * as lean from "@efsim/lean";
import { ComparedFight, USUAL_PLAYER, Unsupported, builtCore, compileFight, lintCore, type Gap } from "@efsim/lean";
import { atCommit, atDir } from "./at-commit.ts";
import { doneLine } from "./done-line.ts";
import { breakRules } from "./lean-break.ts";
import { playRandom, randomLists, randomTeams } from "./lean-random.ts";
import { sizeLines } from "./lean-sizes.ts";
import { speedAgainst, type Side } from "./lean-speed.ts";
import { printHelp } from "./usage.ts";

export const TEAM = "examples/si-mimino-rossi-akekuri";

export interface Fight {
  readonly data: GameData;
  readonly scenario: TimelineScenario;
  readonly list: RuleList;
}

/** An example team's fight as `efsim rules` plays it. */
export function readFight(team = TEAM): Fight {
  const data = loadGameData();
  const scenario = rulesScenario(data, readScenario(`${team}.scenario.json`));
  return { data, scenario, list: readRules(`${team.replace(/-zero$/, "")}.rules.json`, data, scenario.team) };
}

const say = (line: string) => process.stdout.write(`${line}\n`);

function match({ data, scenario, list }: Fight, seeds: number, player: PlayerProfile | null): boolean {
  const fight = new ComparedFight(data, scenario, list, player);
  const frames = Array.from({ length: Math.floor(scenario.durationFrames / 300) - 1 }, (_, i) => (i + 1) * 300);
  let ok = true;
  for (let seed = 1001; seed < 1001 + seeds; seed++) {
    const { landings, worst, problems } = fight.compare(seed);
    const all = [...problems, ...fight.compareAt(seed, frames)];
    say(`seed ${seed}: ${landings} landings, worst relative difference ${worst.toExponential(1)}: ${all.length ? "DIFFERS" : "equal"}`);
    const first = all.length === 0 || !ok ? [] : fight.firstDifference(seed);
    for (const problem of [...all.slice(0, 5), ...first]) say(`  ${problem}`);
    ok &&= all.length === 0;
  }
  return ok;
}

export interface NamedBuild {
  readonly name: string;
  readonly scenario: TimelineScenario;
}

/**
 * A team in other builds: one operator with another weapon or gear set, or another one controlled. A weapon nobody in the
 * team can wear is the first operator's.
 */
export function otherBuilds(data: GameData, scenario: TimelineScenario): NamedBuild[] {
  const typeOf = (build: Build) => data.operators[build.operator]?.weaponType;
  return scenario.team.flatMap((build, i) => {
    const operator = data.operators[build.operator];
    const wearing = (change: Partial<Build>) => ({ ...scenario, team: scenario.team.map((x, j) => (j === i ? { ...x, ...change } : x)) });
    const controlled = { name: `${operator?.name} controlled`, scenario: { ...scenario, controlled: build.operator } };
    const isOther = (weapon: string) => weapon !== build.weapon?.id && data.kits.equipment[weapon] !== undefined;
    const isTheirs = (type: number) => type === typeOf(build) || (i === 0 && !scenario.team.some((x) => typeOf(x) === type));
    const weapons = Object.values(data.weapons).filter((x) => isTheirs(x.weaponType) && isOther(x.id));
    const sets = Object.values(data.gearSets).filter((x) => data.kits.equipment[x.id]);
    return [
      ...(build.operator === scenario.controlled ? [] : [controlled]),
      ...weapons.map((x) => ({ name: `${operator?.name} with ${x.name}`, scenario: wearing({ weapon: weaponOf(data, x.id, build) }) })),
      ...sets.map((x) => ({ name: `${operator?.name} in ${x.name}`, scenario: wearing({ gear: inSet(data, x.id, build) }) })),
    ];
  });
}

function weaponOf(data: GameData, id: string, build: Build): NonNullable<Build["weapon"]> {
  const skills = data.weapons[id]?.skills ?? [];
  return { id, level: build.weapon?.level ?? 90, skillLevels: skills.map((_, i) => build.weapon?.skillLevels[i] ?? 1) };
}

/** Three pieces of a set in place of the ones an operator wears there. */
function inSet(data: GameData, set: string, build: Build): Build["gear"] {
  const pieces = Object.values(data.gear).filter((x) => x.setId === set);
  return build.gear.map((worn, i) => ({ ...worn, id: (i < 3 && pieces.find((x) => x.part === data.gear[worn.id]?.part)?.id) || worn.id }));
}

function builds({ data, scenario, list }: Fight, player: PlayerProfile | null): boolean {
  const all = otherBuilds(data, scenario);
  const counts = { equal: 0, refused: 0 };
  for (const build of all) {
    try {
      const { problems } = new ComparedFight(data, build.scenario, list, player).compare(1001);
      if (problems.length === 0) counts.equal++;
      else say([`${build.name}: DIFFERS`, ...problems.slice(0, 4)].join("\n  "));
    } catch (error) {
      if (!(error instanceof Unsupported)) throw error;
      counts.refused++;
    }
  }
  say(`${counts.equal} builds equal, ${counts.refused} refused, of ${all.length}`);
  return counts.equal > 0 && counts.equal + counts.refused === all.length;
}

/** What the compiler lacks for a team. */
function gapsOf(data: GameData, scenario: TimelineScenario): readonly Gap[] {
  try {
    compileFight(data, scenario);
    return [];
  } catch (error) {
    if (error instanceof Unsupported) return error.gaps;
    throw error;
  }
}

export function supported(data: GameData, scenario: TimelineScenario): boolean {
  return gapsOf(data, scenario).length === 0;
}

/**
 * Every kit in the team, whose others all play: an operator in the first one's place, a weapon or a set worn by the first.
 * Alone it would seem to play where its triggers wait for what only a teammate does, a heal say: the compiler leaves out
 * what nobody can set off.
 */
export function everyKit({ data, scenario }: Fight): NamedBuild[] {
  const [first, ...others] = scenario.team as readonly [Build, ...Build[]];
  const plain = { ...first, potential: 5, gear: [] };
  const among = (name: string, change: Partial<Build>) => {
    const build = { ...plain, ...change };
    return { name, scenario: { ...scenario, controlled: build.operator, team: [build, ...others.filter((x) => x.operator !== build.operator)] } };
  };
  return [
    ...Object.keys(data.kits.operators).map((id) => among(data.operators[id]?.name ?? id, { operator: id })),
    ...Object.values(data.weapons).filter((x) => data.kits.equipment[x.id]).map((x) => among(x.name, { weapon: weaponOf(data, x.id, first) })),
    ...Object.values(data.gearSets).filter((x) => data.kits.equipment[x.id]).map((x) => among(x.name, { gear: inSet(data, x.id, first) })),
  ];
}

/** By kit, the features the compiler lacks. */
export function census(fight: Fight): Map<string, ReadonlySet<string>> {
  return new Map(everyKit(fight).map(({ name, scenario }) => [name, new Set(gapsOf(fight.data, scenario).map((gap) => gap.feature))]));
}

function printCensus(fight: Fight, had: readonly string[]): void {
  const all = census(fight);
  const words = new Set([...all.values()].flatMap((lacks) => [...lacks]));
  const unknown = had.filter((feature) => !words.has(feature));
  if (unknown.length > 0) throw new Error(`no kit lacks ${unknown.join(", ")}: the census has the words`);
  const kits = [...all].map(([kit, lacks]) => ({ kit, lacks: [...lacks].filter((feature) => !had.includes(feature)) }));
  const names = (of: typeof kits) => of.map(({ kit }) => kit).join(", ");
  const played = kits.filter(({ lacks }) => lacks.length === 0);
  say(`plays ${played.length} of ${kits.length} kits: ${names(had.length > 0 ? played.filter(({ kit }) => all.get(kit)?.size !== 0) : played)}`);
  const lackedBy = (feature: string) => kits.filter(({ lacks }) => lacks.includes(feature));
  // What a feature alone frees tells which comes next.
  const listed = had.length > 0 ? (feature: string) => lackedBy(feature).filter(({ lacks }) => lacks.length === 1) : lackedBy;
  const features = [...words].map((feature) => ({ feature, who: listed(feature) })).filter(({ who }) => who.length > 0);
  say(had.length > 0 ? "each of these alone would then free:" : `lacks ${features.length} features:`);
  for (const { feature, who } of features.sort((a, b) => b.who.length - a.who.length)) say(`${String(who.length).padStart(5)}  ${feature}: ${names(who)}`);
}

/** The package as a commit has it, or the copy in a folder (node scripts/at-commit.ts <ref> --patch <diff> prints one). */
async function leanAt(name: string | undefined): Promise<typeof lean> {
  if (!name) throw new Error("--against <ref>: against which commit?");
  const load = async (tree: string) => (await import(join(tree, "packages/lean/src/index.ts"))) as typeof lean;
  if (existsSync(join(name, "packages/lean"))) return load(resolve(name));
  const commit = execFileSync("git", ["rev-parse", "--verify", `${name}^{commit}`], { encoding: "utf8" }).trim();
  const copy = atDir(commit.slice(0, 9));
  atCommit(commit, copy);
  return load(copy);
}

async function main(argv: readonly string[]): Promise<number> {
  const options = {
    against: { type: "string" },
    applying: { type: "boolean", default: false },
    checked: { type: "boolean", default: false },
    control: { type: "boolean", default: false },
    kits: { type: "string", default: "" },
    lists: { type: "string", default: "60" },
    "made-up": { type: "boolean", default: false },
    pairs: { type: "string", default: "40" },
    paths: { type: "boolean", default: false },
    player: { type: "string", default: USUAL_PLAYER.name },
    seed: { type: "string", default: "1" },
    seeds: { type: "string", default: "4" },
    team: { type: "string", default: TEAM },
    teams: { type: "boolean", default: false },
    tests: { type: "string", default: "" },
    with: { type: "string", default: "" },
  } as const;
  const { values, positionals } = parseArgs({ args: [...argv], allowPositionals: true, options });
  switch (positionals[0]) {
    case "break":
      return ended("break", () => (breakRules(positionals.slice(1), values.with, named(values.tests), say) ? 0 : 1));
    case "build":
      say(builtCore(values.checked ? "checked" : "release"));
      return 0;
    case "lint": {
      const found = lintCore();
      if (found) say(found);
      return found ? 1 : 0;
    }
    case "sizes":
      sizeLines().forEach(say);
      return 0;
    case "census":
      printCensus(readFight(values.team), named(values.with));
      return 0;
    case "match":
    case "builds":
    case "random":
    case "models":
    case "same":
    case "speed":
      return ended(positionals[0], () => onTeam(positionals[0] as OnTeam, values));
    default:
      process.stderr.write("node scripts/lean.ts match | builds | random | census | models | same | speed | sizes | break | build | lint (its header has the options)\n");
      return 1;
  }
}

/** Runs what may take minutes, and says at its end that it is over, an error's too. */
async function ended(what: string, run: () => number | Promise<number>): Promise<number> {
  let code = 1;
  try {
    code = await run();
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`);
  }
  say(doneLine(`lean-${what}`, code === 0 ? "pass" : "fail"));
  return code;
}

type OnTeam = "match" | "builds" | "random" | "models" | "same" | "speed";

interface Options {
  readonly against?: string | undefined;
  readonly applying: boolean;
  readonly control: boolean;
  readonly kits: string;
  readonly lists: string;
  readonly "made-up": boolean;
  readonly pairs: string;
  readonly paths: boolean;
  readonly player: string;
  readonly seed: string;
  readonly seeds: string;
  readonly team: string;
  readonly teams: boolean;
  readonly with: string;
}

const named = (list: string) => list.split(",").map((name) => name.trim()).filter(Boolean);

/** The options that count something. None of it, or a word, would compare nothing and find that equal. */
function countsIn({ lists, pairs, seed, seeds }: Options) {
  const whole = (option: string, text: string) => {
    const count = Number(text);
    if (!Number.isSafeInteger(count) || count < 1) throw new Error(`--${option} ${text}: a whole number from 1 on`);
    return count;
  };
  const from = seed.split(",").map((text) => whole("seed", text));
  const count = whole("lists", lists);
  const each = from.length > 1 ? from : Array.from({ length: count }, (_, i) => (from[0] as number) + i);
  return { lists: count, pairs: whole("pairs", pairs), seeds: whole("seeds", seeds), each };
}

async function onTeam(what: OnTeam, values: Options): Promise<number> {
  const { lists, pairs, seeds, each } = countsIn(values);
  const fight = readFight(values.team);
  const player = values.player === "tight" ? null : PLAYER_PROFILES[values.player];
  if (player === undefined) throw new Error(`no player ${values.player}: tight, ${Object.keys(PLAYER_PROFILES).join(", ")}`);
  switch (what) {
    case "match":
      return match(fight, seeds, player) ? 0 : 1;
    case "builds":
      return builds(fight, player) ? 0 : 1;
    case "random": {
      if (values["made-up"]) {
        // It reads the example fight as it loads, which this module has to be there for.
        const { playMadeUp } = await import("./lean-made-up.ts");
        const about = (["control", "paths", "applying"] as const).find((x) => values[x]) ?? "hits";
        return playMadeUp(each, about, say) ? 0 : 1;
      }
      const make = values.teams || values.kits ? randomTeams(fight, named(values.kits), player) : randomLists(fight, player);
      return playRandom(make, each, say) ? 0 : 1;
    }
    case "models": {
      // It reads the example fight as it loads, as lean-made-up.ts does.
      const { sameModels } = await import("./lean-models.ts");
      return sameModels(fight, [await leanAt(values.against), lean], lists, say) ? 0 : 1;
    }
    case "same": {
      const { sameFights } = await import("./lean-same.ts");
      return sameFights(fight, [await leanAt(values.against), lean], { seeds, lists, player }, say) ? 0 : 1;
    }
    case "speed": {
      const sides: Side[] = [];
      for (const name of (values.against ?? "").split(",")) sides.push({ name, lean: await leanAt(name.trim()) });
      speedAgainst(fight, [...sides, { name: "this tree", lean }], player, pairs, say);
      return 0;
    }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  // Whoever reads it may stop early (head).
  process.stdout.on("error", () => process.exit(0));
  void main(process.argv.slice(2)).then((code) => (process.exitCode = code));
}
