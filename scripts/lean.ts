// The lean core (@efsim/lean, docs/design/lean-core.md) beside the engine: the comparison over more seeds and builds than
// the tests play, what the kit compiler lacks, and the core's speed.
//
// Usage: node scripts/lean.ts <what> [--team <scenario>] [--seeds n]
//   match    the engine's rule run against the core's, by its presses and by its rules: every landing, the state at the
//            end and every 10 s, and the run's own numbers; for the first seed that differs, the frame from which the
//            states do, what differs there and what was pressed and landed in the second before
//   builds   match again in other builds: each operator with every weapon and gear set, or controlled; one seed each
//   census   the kit features the compiler lacks, over every operator's, weapon's and gear set's kit
//   --with <feature>,…   census: the kits that would play had it these too, and which feature would then free which
//   --json   census: a line a kit, {kit, lacks}
//   build    the core's WebAssembly; whatever loads the core builds it too when its files changed
//   lint     rustfmt and clippy on the core (npm run lint runs it)
//   speed    CPU of a rule run: ms a run and µs a landing for one team and for four builds of it in turn, and what a
//            team costs before its first fight
//   --against <ref>   speed: one team's rule runs with that commit's compiler and core and with this tree's, in turn,
//            and whether the difference is more than the noise (a copy of it in scratch/at/, its core built once)
//   --team   a scenario without .scenario.json, its rules beside it (default examples/si-mimino-rossi-akekuri)
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { readRules, readScenario } from "@efsim/cli";
import { loadGameData } from "@efsim/data";
import { rulesScenario, type Build, type GameData, type RuleList, type TimelineScenario } from "@efsim/engine";
import * as lean from "@efsim/lean";
import { ComparedFight, Unsupported, builtCore, compileFight, lintCore, type Gap, type Statistics } from "@efsim/lean";
import { atCommit, atDir } from "./at-commit.ts";
import { pairWords, pairedRatio, verdictWords } from "./bench-noise.ts";
import { printHelp } from "./usage.ts";

export const TEAM = "examples/si-mimino-rossi-akekuri";

/**
 * The teams played by another list than their example's, whose cues the core doesn't have yet: rules.ts compileRules
 * refuses an infliction, the Stagger bar and a partly full ultimate gauge, which the example's list reads since round 88.
 */
const LISTS: Readonly<Record<string, string>> = { [TEAM]: "tests/helpers/rules/akekuri-plain.rules.json" };

export interface Fight {
  readonly data: GameData;
  readonly scenario: TimelineScenario;
  readonly list: RuleList;
}

/** An example team's fight as `efsim rules` plays it. */
export function readFight(team = TEAM): Fight {
  const data = loadGameData();
  const scenario = rulesScenario(data, readScenario(`${team}.scenario.json`));
  const example = team.replace(/-zero$/, "");
  return { data, scenario, list: readRules(LISTS[example] ?? `${example}.rules.json`, data, scenario.team) };
}

const say = (line: string) => process.stdout.write(`${line}\n`);

function match({ data, scenario, list }: Fight, seeds: number): boolean {
  const fight = new ComparedFight(data, scenario, list);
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

/** A team in other builds: one operator with another weapon or gear set, or another one controlled. */
export function otherBuilds(data: GameData, scenario: TimelineScenario): NamedBuild[] {
  return scenario.team.flatMap((build, i) => {
    const operator = data.operators[build.operator];
    const wearing = (change: Partial<Build>) => ({ ...scenario, team: scenario.team.map((x, j) => (j === i ? { ...x, ...change } : x)) });
    const controlled = { name: `${operator?.name} controlled`, scenario: { ...scenario, controlled: build.operator } };
    const isOther = (weapon: string) => weapon !== build.weapon?.id && data.kits.equipment[weapon] !== undefined;
    const weapons = Object.values(data.weapons).filter((x) => x.weaponType === operator?.weaponType && isOther(x.id));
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

function builds({ data, scenario, list }: Fight): boolean {
  const all = otherBuilds(data, scenario);
  const counts = { equal: 0, refused: 0 };
  for (const build of all) {
    try {
      const { problems } = new ComparedFight(data, build.scenario, list).compare(1001);
      if (problems.length === 0) counts.equal++;
      else say([`${build.name}: DIFFERS`, ...problems.slice(0, 4)].join("\n  "));
    } catch (error) {
      if (!(error instanceof Unsupported)) throw error;
      counts.refused++;
    }
  }
  say(`${counts.equal} builds equal, ${counts.refused} refused, of ${all.length}`);
  return counts.equal + counts.refused === all.length;
}

/** What the compiler lacks for a kit, worn by or as an operator alone in their team. */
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

/** Every kit in a fight of its own: an operator's alone, a weapon's and a set's worn by the team's first operator. */
export function everyKit({ data, scenario }: Fight): NamedBuild[] {
  const [wearer] = scenario.team as readonly [Build, ...Build[]];
  const { target, durationFrames, rotation, options } = scenario;
  const plain = { ...wearer, potential: 5, gear: [] };
  const alone = (name: string, change: Partial<Build>) => ({ name, scenario: { target, durationFrames, rotation, options, team: [{ ...plain, ...change }] } });
  return [
    ...Object.keys(data.kits.operators).map((id) => alone(data.operators[id]?.name ?? id, { operator: id })),
    ...Object.values(data.weapons).filter((x) => data.kits.equipment[x.id]).map((x) => alone(x.name, { weapon: weaponOf(data, x.id, wearer) })),
    ...Object.values(data.gearSets).filter((x) => data.kits.equipment[x.id]).map((x) => alone(x.name, { gear: inSet(data, x.id, wearer) })),
  ];
}

/** By kit, the features the compiler lacks. */
export function census(fight: Fight): Map<string, ReadonlySet<string>> {
  return new Map(everyKit(fight).map(({ name, scenario }) => [name, new Set(gapsOf(fight.data, scenario).map((gap) => gap.feature))]));
}

function printCensus(fight: Fight, had: readonly string[], json: boolean): void {
  const all = census(fight);
  const words = new Set([...all.values()].flatMap((lacks) => [...lacks]));
  const unknown = had.filter((feature) => !words.has(feature));
  if (unknown.length > 0) throw new Error(`no kit lacks ${unknown.join(", ")}: the census has the words`);
  const kits = [...all].map(([kit, lacks]) => ({ kit, lacks: [...lacks].filter((feature) => !had.includes(feature)) }));
  if (json) return kits.forEach((kit) => say(JSON.stringify(kit)));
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

function cpuMs(run: () => void): number {
  const before = process.cpuUsage();
  run();
  const { user, system } = process.cpuUsage(before);
  return (user + system) / 1000;
}

const middle = (numbers: readonly number[]) => [...numbers].sort((a, b) => a - b)[numbers.length >> 1] as number;

const TIMED_SEEDS = Array.from({ length: 16 }, (_, i) => 1001 + i);

/** Plays the timed fights each time it is called; how many landings they had. Its first fight is behind it. */
function timed({ data, scenario, list }: Fight, { LeanCore, compileFight, compileRules }: typeof lean): () => number {
  const { model, names } = compileFight(data, scenario);
  const [core, rules] = [new LeanCore(model), compileRules(names, list)];
  core.play([1000], { rules });
  const landings = ({ hits, statuses }: Statistics) => [...hits, ...statuses].reduce((sum, x) => sum + x.landings, 0);
  return () => landings(core.play(TIMED_SEEDS, { rules }).statistics);
}

async function speedAgainst(fight: Fight, ref: string): Promise<void> {
  const commit = execFileSync("git", ["rev-parse", "--verify", `${ref}^{commit}`], { encoding: "utf8" }).trim();
  const copy = atDir(commit.slice(0, 9));
  atCommit(commit, copy);
  const theirs = (await import(join(copy, "packages/lean/src/index.ts"))) as typeof lean;
  const sides = [timed(fight, theirs), timed(fight, lean)];
  const pairs = Array.from({ length: 40 }, () => sides.map((play) => cpuMs(play)));
  const [then, now] = [0, 1].map((side) => pairs.map((pair) => pair[side] as number)) as [number[], number[]];
  const perRun = (all: readonly number[]) => (middle(all) / TIMED_SEEDS.length).toFixed(2);
  const ratio = pairedRatio(then, now);
  say(`a rule run (CPU, median of ${pairs.length}, in turn): ${perRun(then)} ms at ${ref}, ${perRun(now)} ms here`);
  say(`${pairWords(ratio)}; ${verdictWords(ratio)}`);
}

function speed(fight: Fight): void {
  const taught = (build: Build, less: number) => ({ ...build, weapon: { ...build.weapon as NonNullable<Build["weapon"]>, skillLevels: [9 - less, 9, 4] } });
  const teams = [0, 1, 2, 3].map((less) => ({ ...fight, scenario: { ...fight.scenario, team: fight.scenario.team.map((build) => taught(build, less)) } }));
  const cores = teams.map((team, i) => {
    let play = () => 0;
    const first = cpuMs(() => {
      play = timed(team, lean);
    });
    say(`team ${i + 1}: ${first.toFixed(0)} ms from its scenario to the end of its first fight`);
    return play;
  });
  for (const [what, played] of [["one team", cores.slice(0, 1)], ["four teams in turn", cores]] as const) {
    const costs = Array.from({ length: 40 }, () => {
      let landings = 0;
      const ms = cpuMs(() => played.forEach((play) => (landings += play())));
      return { run: ms / played.length / TIMED_SEEDS.length, landing: (ms * 1000) / landings };
    });
    say(`${what}: ${middle(costs.map((x) => x.run)).toFixed(2)} ms a rule run, ${middle(costs.map((x) => x.landing)).toFixed(2)} µs a landing (CPU, median of 40)`);
  }
}

async function main(argv: readonly string[]): Promise<number> {
  const options = {
    against: { type: "string" },
    json: { type: "boolean", default: false },
    seeds: { type: "string", default: "4" },
    team: { type: "string", default: TEAM },
    with: { type: "string", default: "" },
  } as const;
  const { values, positionals } = parseArgs({ args: [...argv], allowPositionals: true, options });
  switch (positionals[0]) {
    case "build":
      say(builtCore());
      return 0;
    case "lint": {
      const found = lintCore();
      if (found) say(found);
      return found ? 1 : 0;
    }
    default:
      return onTeam(positionals[0], values);
  }
}

interface Options {
  readonly against?: string | undefined;
  readonly json: boolean;
  readonly seeds: string;
  readonly team: string;
  readonly with: string;
}

async function onTeam(what: string | undefined, values: Options): Promise<number> {
  const fight = readFight(values.team);
  switch (what) {
    case "match":
      return match(fight, Number(values.seeds)) ? 0 : 1;
    case "builds":
      return builds(fight) ? 0 : 1;
    case "census":
      printCensus(fight, values.with.split(",").filter(Boolean).map((feature) => feature.trim()), values.json);
      return 0;
    case "speed":
      if (values.against) await speedAgainst(fight, values.against);
      else speed(fight);
      return 0;
    default:
      process.stderr.write("node scripts/lean.ts match | builds | census | speed | build | lint (its header has the options)\n");
      return 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  // Whoever reads it may stop early (head).
  process.stdout.on("error", () => process.exit(0));
  void main(process.argv.slice(2)).then((code) => (process.exitCode = code));
}
