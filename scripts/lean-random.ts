// Fights nobody wrote, for the lean core against the engine: rule lists made of a team's cues and
// presses (rulePool), and teams made of the kits that play, each as far as the core knows them. A feature that lets it read
// another cue, press another button or play another kit is in them from then on. tests/slow/lean-random-lists.test.ts
// plays lists of them, `node scripts/lean.ts random` as many as wanted, and teams.
import { createHash } from "node:crypto";
import { Attr, nextRandom, readsEnemyAttacks, visibleBuffs, visibleStacks, type Build, type GameData, type PlayerProfile, type PolicyCue, type PolicyRule, type PolicyStep, type RuleList, type SkillTiming, type SkillType, type TimelineScenario } from "@efsim/engine";
import { ComparedFight, USUAL_PLAYER, Unsupported, compileFight, compileRules, type FightRecord, type Names, type Report, type Run } from "@efsim/lean";
import { everyKit, supported, type Fight } from "./lean-fights.ts";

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

/** The cues and presses a made-up rule draws from: each operator's buttons, what the UI shows, no timers. */
function rulePool(data: GameData, team: readonly string[], controlled: string): { readonly cues: readonly PolicyCue[]; readonly steps: readonly PolicyStep[] } {
  const has = (op: string, kind: string) => (data.kits.operators[op]?.skills ?? []).some((s) => s.kind === kind && !s.followUpOnly);
  const cues: PolicyCue[] = [];
  const steps: PolicyStep[] = [];
  for (const op of team) {
    if (has(op, "combo")) cues.push({ combo: op }, { comboCooldown: op });
    if (has(op, "ultimate")) cues.push({ ultimate: op }, { energy: { operator: op, atLeast: 50 } }, { energy: { operator: op, below: 50 } });
    for (const stack of visibleStacks(data, op)) {
      const max = data.kits.operators[op]?.stacks?.find((s) => s.id === stack)?.max ?? 1;
      for (const n of new Set([1, Math.ceil(max / 2), max])) cues.push({ stacks: { operator: op, stack, atLeast: n } });
    }
    for (const buff of visibleBuffs(data, op)) cues.push({ buff: { operator: op, buff } }, { not: { buff: { operator: op, buff } } });
    for (const cast of ["battle", "combo", "ultimate"] as const) if (has(op, cast)) steps.push({ operator: op, cast });
  }
  if (data.operators[controlled]?.dive?.end !== undefined) steps.push({ operator: controlled, cast: "dive" });
  steps.push({ operator: controlled, cast: "basic" });
  if ((data.kits.operators[controlled]?.skills ?? []).some((s) => s.kind === "basic" && data.skills[s.skillId]?.timing?.specification === 8)) steps.push({ operator: controlled, cast: "finisher" });
  for (const n of [100, 200, 300]) cues.push({ sp: { atLeast: n } });
  cues.push({ sp: { below: 100 } });
  for (const element of ["heat", "electric", "cryo", "nature"]) cues.push({ infliction: { element } });
  cues.push({ infliction: {} }, { not: { infliction: {} } });
  for (const status of ["solidification", "corrosion", "combustion", "electrification", "breach"]) cues.push({ status });
  cues.push({ vulnerable: { atLeast: 1 } }, { staggered: true }, { staggered: false }, { finalStrikes: { atLeast: 1 } }, { finalStrikes: { atLeast: 2 } });
  for (const n of [50, 70, 85]) cues.push({ stagger: { atLeast: n } });
  cues.push({ stagger: { below: 50 } });
  cues.push({ ultimates: { atLeast: 2 } }, { ultimates: { below: 2 } });
  // An enemy attack coming (round 82): only in a team whose kits read one (a shield to raise for its bash).
  if (team.some((op) => readsEnemyAttacks(data.kits.operators[op]))) cues.push({ attack: { within: 1 } }, { attack: { within: 2 } }, { rhythm: { within: 2 } });
  return { cues, steps };
}

/** Lists for a team, each of up to eight rules, a rule of one to three cues and presses. */
function listsFor(data: GameData, scenario: TimelineScenario): (draw: Draw) => RuleList {
  const { names } = compileFight(data, scenario);
  const pool = rulePool(data, scenario.team.map((build) => build.operator), scenario.controlled ?? "");
  const steps = pool.steps.filter((step) => knows(names, { when: { staggered: true }, do: step }));
  const sinces = steps.map((step): PolicyCue => ({ since: { operator: step.operator, cast: step.cast, atLeast: 4 } }));
  const cues = [...pool.cues.filter((cue) => knows(names, { when: cue, do: steps[0] as PolicyStep })), ...sinces];
  return (draw) => {
    /** The pool's steps are coarse; the player's lists ask for any percent. */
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

/** A fight both engines played: where they differ, and what the core says of it. */
export interface PlayedFight {
  readonly data: GameData;
  readonly names: Names;
  readonly presses: readonly (readonly [frame: number, skill: number | null, ...rest: unknown[]])[];
  readonly report: Report;
  readonly problems: readonly string[];
}

const PRESSES: Readonly<Record<SkillType, string>> = { basic: "attacks", battle: "battle skills", combo: "combos", ultimate: "ultimates" };
const TAKEN_BACK = "control taken back";
/** What a pressed skill's course has, which a fight about who acts when is there to try. */
const COURSES: Readonly<Record<string, (timing: SkillTiming | null | undefined) => boolean>> = {
  "presses with a jump": (timing) => (timing?.jumps.length ?? 0) > 0,
  "with a channel": (timing) => timing?.channels.some((c) => c.cantCastSkill) ?? false,
  "with a stop": (timing) => (timing?.slowdowns.length ?? 0) > 0,
};

/** Counts what a fight had, and what of it never came: equal fights that never met a rule say nothing of it. */
export function countIn(counts: Map<string, number>, { data, names, presses, report: { statistics } }: Omit<PlayedFight, "problems">): void {
  const wordOf = (skill: number) => {
    const { operator, id } = names.skills[skill] as Names["skills"][number];
    const kind = data.kits.operators[names.operators[operator] as string]?.skills.find((x) => x.skillId === id)?.kind;
    return PRESSES[kind as SkillType];
  };
  const { suffered } = statistics.record as FightRecord;
  const had = [
    ...[...Object.values(PRESSES), TAKEN_BACK].map((what) => [what, 0] as const),
    ...presses.map(([, skill]) => [skill === null ? TAKEN_BACK : wordOf(skill), 1] as const),
    ...Object.entries(COURSES).map(([what, has]) => [what, presses.filter(([, skill]) => skill !== null && has(data.skills[names.skills[skill]?.id ?? ""]?.timing)).length] as const),
    ["Staggers", suffered.filter(([, what]) => "stagger" in what && what.stagger.broke).length],
    ...names.classes.flatMap(({ ofStatus, kind }, i) => (ofStatus ? [[`${kind} damage`, statistics.statuses[i]?.landings ?? 0] as const] : [])),
  ] as const;
  for (const [what, times] of had) counts.set(what, (counts.get(what) ?? 0) + times);
}

export const hadWords = (counts: ReadonlyMap<string, number>) => `they had: ${[...counts].map(([what, times]) => `${what} ${times}`).join(", ")}`;

/** By seed, why it differs, and `keyOf` how. */
export type Meant = Readonly<Record<number, readonly [why: string, key: string]>>;

/** Names a fight's differences. */
export const keyOf = (problems: readonly string[]) => createHash("sha256").update(problems.join("\n")).digest("hex").slice(0, 8);

/** Of the fights that differ, those shown whole; the others with their first difference. */
const MOST_SHOWN = 3;

interface ManyFights {
  /** Undefined: the compiler refuses it. */
  readonly play: (seed: number) => PlayedFight | undefined;
  /** What a fight that differs is made of. */
  readonly show: (seed: number) => void;
  /** The known difference without which it is equal, if there is one: such a fight isn't shown, but still has to be judged. */
  readonly known?: (seed: number) => string | undefined;
  readonly meant?: Meant | undefined;
}

/** Plays each seed, and says at the end which differ and what the fights had; whether only the meant ones do, as meant, and all of them. */
export function playSeeds(seeds: readonly number[], { play, show, known, meant = {} }: ManyFights, say: (line: string) => void): boolean {
  const counts = new Map<string, number>();
  const [differing, unmeant]: [number[], number[]] = [[], []];
  let [refused, shown] = [0, 0];
  for (const seed of seeds) {
    const played = play(seed);
    if (!played) {
      refused++;
      continue;
    }
    countIn(counts, played);
    const [first] = played.problems;
    if (first === undefined) continue;
    differing.push(seed);
    const [why, key] = meant[seed] ?? [];
    const now = keyOf(played.problems);
    if (key === now) {
      say(`seed ${seed} differs as meant: ${why}`);
      continue;
    }
    unmeant.push(seed);
    const cause = known?.(seed);
    const isShown = cause === undefined && ++shown <= MOST_SHOWN;
    say(`seed ${seed} DIFFERS, key ${now}${why ? `, and not as meant (${why}, ${key})` : ""}${cause ? `, but not without what a known difference needs: ${cause}` : isShown ? "" : `: ${first.slice(0, 200)}`}`);
    if (isShown) show(seed);
  }
  const equalNow = seeds.filter((seed) => seed in meant && !differing.includes(seed));
  say(`${seeds.length} fights, seeds ${seeds[0]} to ${seeds.at(-1)}: ${seeds.length - refused - differing.length} equal, ${refused} refused, ${differing.length} different${unmeant.length > 0 ? ` (again: --seed ${unmeant.join(",")})` : ""}`);
  say(hadWords(counts));
  if (equalNow.length > 0) say(`equal though meant to differ, a list to shorten: ${equalNow.join(", ")}`);
  return refused < seeds.length && unmeant.length === 0 && equalNow.length === 0;
}

/** Plays a random list or team by each seed; one that differs in words, its team and list with it. */
export function playRandom(make: (seed: number) => RandomFight, seeds: readonly number[], say: (line: string) => void): boolean {
  const play = (seed: number): PlayedFight => {
    const { data, fight } = make(seed);
    const { report, problems } = fight.compare(seed);
    return { data, names: fight.compiled.names, presses: (report.run as Run).presses, report, problems };
  };
  const show = (seed: number) => {
    const { data, scenario, list, fight } = make(seed);
    for (const { operator, potential, weapon, gear } of scenario.team) {
      say(`  ${data.operators[operator]?.name} P${potential}, ${data.weapons[weapon?.id ?? ""]?.name}, ${gear.map(({ id }) => data.gear[id]?.name).join(", ")}${operator === scenario.controlled ? ": controlled" : ""}`);
    }
    say(`  crits ${scenario.options.crit}; the list: ${JSON.stringify(list)}`);
    for (const problem of [...fight.compare(seed).problems.slice(0, 5), ...fight.firstDifference(seed)]) say(`  ${problem}`);
  };
  return playSeeds(seeds, { play, show }, say);
}
