// Whether two versions of the kit compiler make the same of every team (`node scripts/lean.ts models --against <ref>`):
// the compiled fight and its names as the same text, or the same refusal. For a change of the compiler that is to change
// nothing.
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { readScenario } from "@efsim/cli";
import { rulesScenario, type Build, type GameData } from "@efsim/engine";
import type * as Lean from "@efsim/lean";
import { drawsFrom, oneOf } from "./lean-random.ts";
import { compareSorts, madeUpFights, told } from "./lean-same.ts";
import { everyKit, otherBuilds, type Fight, type NamedBuild } from "./lean-fights.ts";

interface Team extends NamedBuild {
  readonly data: GameData;
}

type Compiler = Pick<typeof Lean, "compileFight">;


function* examples(data: GameData): Generator<Team> {
  for (const file of readdirSync("examples", { recursive: true, encoding: "utf8" }).filter((x) => x.endsWith(".scenario.json")).sort()) {
    const scenario = rulesScenario(data, readScenario(join("examples", file)));
    yield { name: file, data, scenario };
    yield { name: `${file}, expected crits`, data, scenario: { ...scenario, options: { ...scenario.options, crit: "expected" } } };
  }
}

/** Four operators in any weapon and gear set, at any potential, one of them controlled. */
function* randomTeams(fight: Fight, count: number): Generator<Team> {
  const { data, scenario } = fight;
  const worn = everyKit(fight).map(({ scenario: { team } }) => team[0] as Build);
  const operators = Object.keys(data.kits.operators);
  for (let seed = 1; seed <= count; seed++) {
    const draw = drawsFrom(seed);
    const ids = new Set<string>();
    while (ids.size < 4) ids.add(oneOf(operators, draw));
    const team = [...ids].map((operator): Build => ({ ...oneOf(worn, draw), operator, potential: draw(6), gear: oneOf(worn, draw).gear }));
    yield { name: `random team ${seed}`, data, scenario: { ...scenario, team, controlled: oneOf(team, draw).operator } };
  }
}


/** One thing changed at random in a random team's kits: most often something the compiler refuses. */
function* oddKits(fight: Fight, count: number): Generator<Team> {
  const teams = [...randomTeams(fight, count)];
  for (const [i, { data, scenario }] of teams.entries()) {
    const draw = drawsFrom(1000 + i);
    const { operator } = oneOf(scenario.team, draw);
    const kit = structuredClone(data.kits.operators[operator]) as object;
    const [objects, others] = [kit, oneOf(Object.values(data.kits.operators), draw)].map((of) => objectsIn(of).filter((x) => !Array.isArray(x))) as [Record<string, unknown>[], Record<string, unknown>[]];
    const [changed, other] = [oneOf(objects, draw), oneOf(others, draw)];
    const field = oneOf([...Object.keys(other), "odd"], draw);
    changed[field] = other[field] ?? 1;
    yield { name: `odd kit ${i + 1} (${operator} ${field})`, data: { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [operator]: kit } } } as GameData, scenario };
  }
}

function objectsIn(value: unknown): object[] {
  return typeof value === "object" && value !== null ? [value, ...Object.values(value).flatMap(objectsIn)] : [];
}

/** Says how many teams of each sort are the same; the first that differ, with the first place where they do. */
export function sameModels(fight: Fight, [theirs, ours]: readonly [Compiler, Compiler], count: number, say: (line: string) => void): boolean {
  const { data, scenario } = fight;
  const sorts: readonly (readonly [string, Iterable<NamedBuild & Partial<Team>>])[] = [
    ["example scenarios", examples(data)],
    ["the census' teams", everyKit(fight)],
    ["other builds", otherBuilds(data, scenario)],
    ["random teams", randomTeams(fight, count)],
    ["made-up kits", madeUpFights(count)],
    ["odd kits", oddKits(fight, count)],
  ];
  const compiling = ({ compileFight }: Compiler) => (team: NamedBuild & Partial<Team>) => told(() => compileFight(team.data ?? data, team.scenario));
  return compareSorts(sorts, [compiling(theirs), compiling(ours)], say);
}
