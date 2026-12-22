// The lean core (@efsim/lean, docs/design/lean-core.md) beside the engine: the comparison over more seeds and builds than
// the tests play, what the kit compiler lacks, and the core's speed.
//
// Usage: node scripts/lean.ts <what> [--team <scenario>] [--seeds n]
//   match    the engine's rule run against the core's, by its presses and by its rules: every landing, the state at the
//            end and every 10 s, and the run's own numbers
//   builds   match again in other builds: each operator with every weapon and gear set, or controlled; one seed each
//   census   the kit features the compiler lacks, over every operator's, weapon's and gear set's kit
//   build    the core's WebAssembly; whatever loads the core builds it too when its files changed
//   lint     rustfmt and clippy on the core (npm run lint runs it)
//   speed    CPU of a rule run: ms a run and µs a landing for one team and for four builds of it in turn, and what a
//            team costs before its first fight
//   --team   a scenario without .scenario.json, its rules beside it (default examples/si-mimino-rossi-akekuri, by its list
//            until round 88: LISTS)
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { readRules, readScenario } from "@efsim/cli";
import { loadGameData } from "@efsim/data";
import { rulesScenario, type Build, type GameData, type RuleList, type TimelineScenario } from "@efsim/engine";
import { ComparedFight, LeanCore, Unsupported, builtCore, compileFight, compileRules, lintCore, type Gap, type Statistics } from "@efsim/lean";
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
    ok &&= all.length === 0;
    say(`seed ${seed}: ${landings} landings, worst relative difference ${worst.toExponential(1)}: ${all.length ? "DIFFERS" : "equal"}`);
    for (const problem of all.slice(0, 10)) say(`  ${problem}`);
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

function printCensus(fight: Fight): void {
  const kits = census(fight);
  const played = [...kits].filter(([, lacks]) => lacks.size === 0).map(([name]) => name);
  say(`plays ${played.length} of ${kits.size} kits: ${played.join(", ")}`);
  const users = new Map<string, string[]>();
  for (const [name, lacks] of kits) for (const feature of lacks) users.set(feature, [...(users.get(feature) ?? []), name]);
  say(`lacks ${users.size} features:`);
  for (const [feature, who] of [...users].sort((a, b) => b[1].length - a[1].length)) say(`${String(who.length).padStart(5)}  ${feature}: ${who.join(", ")}`);
}

function cpuMs(run: () => void): number {
  const before = process.cpuUsage();
  run();
  const { user, system } = process.cpuUsage(before);
  return (user + system) / 1000;
}

const middle = (numbers: readonly number[]) => [...numbers].sort((a, b) => a - b)[numbers.length >> 1] as number;

function speed({ data, scenario, list }: Fight): void {
  const seeds = Array.from({ length: 16 }, (_, i) => 1001 + i);
  const taught = (build: Build, less: number) => ({ ...build, weapon: { ...build.weapon as NonNullable<Build["weapon"]>, skillLevels: [9 - less, 9, 4] } });
  const teams = [0, 1, 2, 3].map((less) => ({ ...scenario, team: scenario.team.map((build) => taught(build, less)) }));
  const cores = teams.map((team, i) => {
    let ready = { play: () => 0 };
    const first = cpuMs(() => {
      const { model, names } = compileFight(data, team);
      const [core, rules] = [new LeanCore(model), compileRules(names, list)];
      core.play([1000], { rules });
      const landings = ({ hits, statuses }: Statistics) => [...hits, ...statuses].reduce((sum, x) => sum + x.landings, 0);
      ready = { play: () => landings(core.play(seeds, { rules }).statistics) };
    });
    say(`team ${i + 1}: ${first.toFixed(0)} ms from its scenario to the end of its first fight`);
    return ready;
  });
  for (const [what, played] of [["one team", cores.slice(0, 1)], ["four teams in turn", cores]] as const) {
    const costs = Array.from({ length: 40 }, () => {
      let landings = 0;
      const ms = cpuMs(() => played.forEach((team) => (landings += team.play())));
      return { run: ms / played.length / seeds.length, landing: (ms * 1000) / landings };
    });
    say(`${what}: ${middle(costs.map((x) => x.run)).toFixed(2)} ms a rule run, ${middle(costs.map((x) => x.landing)).toFixed(2)} µs a landing (CPU, median of 40)`);
  }
}

function main(argv: readonly string[]): number {
  const options = { seeds: { type: "string", default: "4" }, team: { type: "string", default: TEAM } } as const;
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

function onTeam(what: string | undefined, values: { readonly team: string; readonly seeds: string }): number {
  const fight = readFight(values.team);
  switch (what) {
    case "match":
      return match(fight, Number(values.seeds)) ? 0 : 1;
    case "builds":
      return builds(fight) ? 0 : 1;
    case "census":
      printCensus(fight);
      return 0;
    case "speed":
      speed(fight);
      return 0;
    default:
      process.stderr.write("node scripts/lean.ts match | builds | census | speed | build | lint (its header has the options)\n");
      return 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
