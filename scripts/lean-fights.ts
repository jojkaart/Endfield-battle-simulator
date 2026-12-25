// The fights the lean core is tried on: an example team as `efsim rules` plays it, the same team in other builds, and every
// kit in it. Apart from scripts/lean.ts, so that a test of the core reads this and not all that the command can do.

import { readRules, readScenario } from "@efsim/cli";
import { loadGameData } from "@efsim/data";
import { rulesScenario, type Build, type GameData, type RuleList, type TimelineScenario } from "@efsim/engine";
import { Unsupported, compileFight, type Gap } from "@efsim/lean";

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
