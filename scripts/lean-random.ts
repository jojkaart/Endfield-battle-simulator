// Fights nobody wrote, for the lean core against the engine: rule lists made of what the rule search picks from
// (rulePool), and teams made of the kits that play, each as far as the core knows them. A feature that lets it read
// another cue, press another button or play another kit is in them from then on. tests/slow/lean-random-lists.test.ts
// plays lists of them, `node scripts/lean.ts random` as many as wanted, and teams.
import { Attr, nextRandom, rulePool, type Build, type GameData, type PlayerProfile, type PolicyCue, type PolicyRule, type PolicyStep, type RuleList, type TimelineScenario } from "@efsim/engine";
import { ComparedFight, USUAL_PLAYER, Unsupported, compileFight, compileRules, type Names } from "@efsim/lean";
import { everyKit, supported, type Fight } from "./lean.ts";

const FRAMES = 1800;

/** Teams drawn before named kits count as ones that no team of four has together. */
const TRIES = 100_000;

/** A whole number below another, drawn. */
export type Draw = (end: number) => number;

export function drawsFrom(seed: number): Draw {
  let state = seed;
  return (end) => {
    const drawn = nextRandom(state);
    state = drawn.seed;
    return Math.floor(drawn.value * end);
  };
}

export const oneOf = <T>(from: readonly T[], draw: Draw): T => from[draw(from.length)] as T;
const several = <T>(from: readonly T[], most: number, draw: Draw): T[] => Array.from({ length: 1 + draw(most) }, () => oneOf(from, draw));

function knows(names: Names, rule: PolicyRule): boolean {
  try {
    compileRules(names, { opener: [], rules: [rule] }, USUAL_PLAYER);
    return true;
  } catch (error) {
    if (error instanceof Unsupported) return false;
    throw error;
  }
}

/** Lists for a team, each of up to eight rules, a rule of one to three cues and presses. */
function listsFor(data: GameData, scenario: TimelineScenario): (draw: Draw) => RuleList {
  const { names } = compileFight(data, scenario);
  const pool = rulePool(data, scenario.team.map((build) => build.operator), scenario.controlled ?? "");
  const steps = pool.steps.filter((step) => knows(names, { when: { staggered: true }, do: step }));
  const sinces = steps.map((step): PolicyCue => ({ since: { operator: step.operator, cast: step.cast, atLeast: 4 } }));
  const cues = [...pool.cues.filter((cue) => knows(names, { when: cue, do: steps[0] as PolicyStep })), ...sinces];
  return (draw) => {
    /** The search's own steps are coarse; the player's lists ask for any percent. */
    const anyPercent = (cue: PolicyCue): PolicyCue => {
      const range = draw(2) === 0 ? { atLeast: 5 * draw(21) } : { below: 5 * draw(21) };
      if ("stagger" in cue) return { stagger: range };
      return "energy" in cue ? { energy: { operator: cue.energy.operator, ...range } } : cue;
    };
    const cue = (): PolicyCue => {
      const parts = several(cues, 3, draw).map(anyPercent).map((part) => (draw(4) === 0 ? { not: part } : part));
      return parts.length === 1 ? (parts[0] as PolicyCue) : draw(2) === 0 ? { all: parts } : { any: parts };
    };
    return { opener: several(steps, 4, draw), rules: Array.from({ length: 3 + draw(6) }, () => ({ when: cue(), do: several(steps, 3, draw) })) };
  };
}

export interface RandomFight extends Fight {
  readonly fight: ComparedFight;
}

/** A team's fights by seed, a minute long, each with a list of its own; the same for the same seed. */
export function randomLists({ data, scenario }: Fight, player?: PlayerProfile | null): (seed: number) => RandomFight {
  const short = { ...scenario, durationFrames: FRAMES };
  const make = listsFor(data, short);
  return (seed) => {
    const list = make(drawsFrom(seed));
    return { data, scenario: short, list, fight: new ComparedFight(data, short, list, player) };
  };
}

/**
 * Fights by seed of one to four operators in weapons and gear sets that play, at any potential, some with a food, one of
 * them controlled, all with their ultimates ready (a minute would bring few of them), with crits rolled or expected, the enemy and the levels the given team's. Where kits are named, by name, all are in it.
 */
export function randomTeams(from: Fight, named: readonly string[], player?: PlayerProfile | null): (seed: number) => RandomFight {
  const { data, scenario } = from;
  const playing = everyKit(from).filter((kit) => supported(data, kit.scenario));
  const missing = named.filter((name) => !playing.some((kit) => kit.name === name));
  if (missing.length > 0) throw new Error(`no kit of that name plays: ${missing.join(", ")} (census says what it lacks)`);
  const worn = playing.map(({ name, scenario: { team } }) => ({ name, build: team[0] as Build }));
  const operators = worn.filter(({ name, build }) => name === data.operators[build.operator]?.name);
  const weapons = worn.filter(({ name, build }) => name === data.weapons[build.weapon?.id ?? ""]?.name);
  const sets = worn.filter(({ build }) => build.gear.length > 0);
  // How a food's DEF counts isn't known (engine stats.ts `lineValue`), and a kit may read it.
  const foods = Object.values(data.foods ?? {}).filter(({ buffs }) => buffs.every((x) => x.modifiers.every(({ attr }) => attr !== Attr.Def))).map(({ id }) => id);
  const teamOf = (draw: Draw) => {
    const chosen = several(operators, 4, draw).filter((x, i, all) => all.indexOf(x) === i);
    const wearing = chosen.map(({ name, build }) => {
      const weapon = oneOf(weapons.filter((x) => data.weapons[x.build.weapon?.id ?? ""]?.weaponType === data.operators[build.operator]?.weaponType), draw);
      const set = oneOf(sets, draw);
      return { names: [name, weapon.name, set.name], build: { ...build, potential: draw(6), weapon: weapon.build.weapon, gear: set.build.gear } };
    });
    return { names: wearing.flatMap((x) => x.names), team: wearing.map((x) => x.build) };
  };
  return (seed) => {
    const draw = drawsFrom(seed);
    for (let i = 0; i < TRIES; i++) {
      const { names, team } = teamOf(draw);
      const crit = draw(2) === 0 ? "rolled" : "expected";
      const startEnergy = Object.fromEntries(team.map(({ operator }) => [operator, "full" as const]));
      const made = { ...scenario, team, startEnergy, controlled: oneOf(team, draw).operator, options: { ...scenario.options, crit }, durationFrames: FRAMES } as const;
      if (!named.every((name) => names.includes(name)) || !supported(data, made)) continue;
      const list = listsFor(data, made)(draw);
      const fed = { ...made, team: team.map((build) => (draw(2) === 0 ? { ...build, food: oneOf(foods, draw) } : build)) };
      return { data, scenario: fed, list, fight: new ComparedFight(data, fed, list, player) };
    }
    throw new Error(`no team of four that plays has all of ${named.join(", ")}`);
  };
}

/** Plays so many of them; the first that differs in words, its team and list with it. */
export function playRandom(make: (seed: number) => RandomFight, from: number, count: number, say: (line: string) => void): boolean {
  for (let seed = from; seed < from + count; seed++) {
    const { data, scenario, list, fight } = make(seed);
    const { problems } = fight.compare(seed);
    if (problems.length === 0) continue;
    say(`seed ${seed} DIFFERS, after ${seed - from} equal ones (alone: --seed ${seed} --lists 1)`);
    for (const { operator, potential, weapon, gear } of scenario.team) {
      say(`  ${data.operators[operator]?.name} P${potential}, ${data.weapons[weapon?.id ?? ""]?.name}, ${gear.map(({ id }) => data.gear[id]?.name).join(", ")}${operator === scenario.controlled ? ": controlled" : ""}`);
    }
    say(`  crits ${scenario.options.crit}; the list: ${JSON.stringify(list)}`);
    for (const problem of [...problems.slice(0, 5), ...fight.firstDifference(seed)]) say(`  ${problem}`);
    return false;
  }
  say(`${count} fights equal, seeds ${from} to ${from + count - 1}`);
  return true;
}
