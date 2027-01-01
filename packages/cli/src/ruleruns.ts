// Rule lists played on the lean core (docs/design/lean-core.md), for a report, a table or a search. What it can't play is
// refused in one line before the first fight, with what to do instead.

import {
  POLICY_REACTION_SECONDS,
  distributionCritMode,
  replayStates,
  rulesFight,
  spStart,
  type CutUltimate,
  type GameData,
  type PlayerProfile,
  type PolicyCue,
  type ResolvedRuleList,
  type TimelineScenario,
} from "@efsim/engine";
import { LeanCore, RuleFight, Unsupported, compileFight, energyAtStart, pressesOf, threadsToPlayOn, type AlsoTold, type Gap, type PlayedList, type RuleRun, type Tried } from "@efsim/lean";

/** Fights of a list, one a seed. */
export interface Asked {
  readonly scenario: TimelineScenario;
  readonly list: ResolvedRuleList;
  /** Seeds firstSeed, firstSeed + 1, … */
  readonly seeds: number;
  readonly firstSeed: number;
  /** The player without a profile, and what he takes to react. */
  readonly reactionSeconds: number;
  readonly player?: PlayerProfile | undefined;
  /** With the damage by minute and its spread by crits (ListRun.recorded). */
  readonly record?: boolean;
  /** With what the list leaves on the table (ListRun.diagnosis). */
  readonly diagnose?: boolean;
  /** With who is responsible for the damage (ListRun.contribution). */
  readonly contribution?: boolean;
  /** How many of the first runs are looked through for ListRun.cuts. */
  readonly checked?: number;
}

export interface ListRun extends Omit<RuleRun, "seed" | "energy" | "presses"> {
  /** The example checks of a run that was looked through: what its presses cut short (docs/design/rules.md "Checks on a run"). */
  readonly cuts?: readonly CutUltimate[];
}

type Told = Pick<Asked, "record" | "diagnose" | "contribution">;

/** How many fights are played before the first is looked at; fewer where each tells of every landing, up to 1 MB: they all wait in memory. */
const atOnce = ({ record, diagnose, contribution }: Told): number => (record || diagnose || contribution ? 16 : 256);

/** In order, what is played at once, of `most` teams at most. A list with more seeds than that is alone. */
function batches<T extends Told & Pick<Asked, "seeds">>(asked: readonly T[], most: number, fightOf: (one: T) => string): T[][] {
  const all: T[][] = [];
  let left = 0;
  let fights = new Set<string>();
  for (const one of asked) {
    const share = one.seeds / atOnce(one);
    const fight = fightOf(one);
    if (all.length === 0 || share > left || (fights.size === most && !fights.has(fight))) {
      all.push([]);
      left = 1;
      fights = new Set();
    }
    (all.at(-1) as T[]).push(one);
    left -= share;
    fights.add(fight);
  }
  return all;
}

/** What a scenario says but for its start: one compiled fight's. */
function fightKey({ startEnergy: _start, ...scenario }: TimelineScenario): string {
  return JSON.stringify(scenario);
}

/** One fight of a list, as its compiled fight is asked for it. */
interface Play {
  readonly fight: RuleFight;
  readonly list: PlayedList;
  readonly start: TimelineScenario;
  readonly seed: number;
  readonly also: AlsoTold;
}

/**
 * The SP a fight up to the first Stagger begins with, more or less than the ordinary 200, seed after seed. It is over after
 * one line-up of skills and Stagger, and a list judged on one start is tuned to that start's frames (docs/design/rules.md "A
 * fight with one Stagger").
 */
export const STAGGER_STARTS = [0, -20, 20] as const;

/** Which of them a seed's is. */
export const startOf = (seed: number): number => seed % STAGGER_STARTS.length;

const withMoreSp = (scenario: TimelineScenario, sp: number): TimelineScenario => (sp === 0 ? scenario : { ...scenario, stageSp: { ...scenario.stageSp, start: Math.max(0, spStart({ scenario }) + sp) } });

/** A list that will be played on a scenario. */
export interface Planned {
  readonly scenario: TimelineScenario;
  readonly list: ResolvedRuleList;
  /** Which of several it is, for a refusal. */
  readonly named?: string;
}

/** What to do about something the core lacks. */
function instead({ feature, where }: Gap, scenario: TimelineScenario): string {
  if (where === scenario.target.enemy) return "fight another enemy";
  if (feature.startsWith("engine reading")) return "leave it out (whoever reopens that reading builds it for rule lists)";
  if (feature.startsWith("food")) return "play a shorter fight (--duration), or leave the food out";
  if (where === "the scenario") return "leave it out, or play the scenario's rotation with efsim simulate";
  if (/^(?:rule \d|the opener|the rule list)/.test(where)) return "change it";
  return "take another operator, weapon or gear set";
}

/** The compiler's words with the game's names for its ids: "chr_… buff wpn_….dream" is Arclight's Farsight. */
function named(data: GameData, words: string): string {
  const gear = (id: string) => (data.weapons[id] ?? data.gearSets[id])?.name;
  const skill = (id: string) => Object.values(data.kits.operators).flatMap((kit) => kit.skills).find(({ skillId }) => skillId === id)?.label;
  const partOf = (operator: string, kind: string, id: string) => {
    const worn = gear(id.split(".")[0] as string);
    const { buffs = [], stacks = [] } = data.kits.operators[operator] ?? {};
    const label = kind === "skill" ? skill(id) : [...buffs, ...stacks].find((part) => part.id === id)?.label;
    // Up to what it does: "Cosmovoice Stance (ultimate): team ATK".
    return worn ?? label?.split(":")[0] ?? "kit";
  };
  return words
    .replace(/\b(chr_\w+) (skill|buff|stack|trigger) (\S+)(?: hit \S+)?/g, (_all, operator: string, kind: string, id: string) => `${data.operators[operator]?.name ?? operator}'s ${partOf(operator, kind, id)}`)
    .replace(/\b(?:chr|wpn|suit)_\w+/g, (id) => data.operators[id]?.name ?? gear(id) ?? skill(id) ?? id);
}

/** Something the core lacks, in the words of whoever asked for it. */
function inWords(data: GameData, { feature }: Gap): string {
  return named(data, feature.replace(/^(enemy|scenario)\./, "the $1's ").replace(/^option\./, "the option ").replace(/^engine/, "the engine").replace(/,$/, ""));
}

/** Where it is; none for the scenario itself. Some enemies have no name but their id. */
function placeOf(data: GameData, { where }: Gap): readonly string[] {
  const enemy = data.enemies[where];
  if (enemy) return [enemy.name.startsWith("eny_") ? where : `${enemy.name}, ${where}`];
  return where === "the scenario" ? [] : [named(data, where)];
}

export type Fight = Omit<TimelineScenario, "rotation">;

export const RULES_SECONDS = 300;
/** How long a fight by rules lasts where nobody says: one that ends with the first Stagger has its end some 50 to 70 s in, or never. */
export const usualSeconds = (toStagger = false): number => (toStagger ? 120 : RULES_SECONDS);

/** A fight and its length in words. */
export const fightWords = ({ seconds, toStagger }: Pick<SearchSettings, "seconds" | "toStagger">): string =>
  toStagger ? `fight up to the end of the first Stagger (${seconds} s without one; begun with 20 SP less, 20 more and as many as usual in turn)` : `${seconds} s fight`;

/** How a search plays every one of its lists. */
export interface SearchSettings {
  readonly seconds: number;
  /** A fight is over with the enemy's first Stagger, where that is sooner (docs/design/rules.md "A fight with one Stagger"). */
  readonly toStagger?: boolean | undefined;
  readonly reaction: number;
  /** Instead of the one, several in turn, seed after seed: a list judged at one alone can be tuned to its rhythm. */
  readonly reactions?: readonly number[] | undefined;
  readonly player?: PlayerProfile | undefined;
}

/** A list's fights a search asks for: seeds first, first + 1, … */
export interface Wanted extends Pick<Asked, "record" | "diagnose" | "checked"> {
  readonly scenario: Fight;
  readonly list: ResolvedRuleList;
  readonly seeds: number;
  readonly first: number;
}

/** Lists played for a search. */
export class SearchRuns {
  /** Fights so far. */
  count = 0;
  readonly settings: SearchSettings;
  private readonly data: GameData;
  private readonly core: CorePlayer;

  constructor(data: GameData, settings: SearchSettings) {
    this.data = data;
    this.core = new CorePlayer(data, settings);
    this.settings = settings;
  }

  /** What the core lacks to play a list there. */
  lacks(scenario: Fight, list: ResolvedRuleList): string[] {
    return this.core.gaps(this.fightFrom(scenario), list, this.settings.player).map((gap) => inWords(this.data, gap));
  }

  /** Throws what of a list can't be played on one of the scenarios. */
  refuse(scenarios: readonly Fight[], list: ResolvedRuleList): void {
    this.core.refuse(scenarios.map((scenario) => ({ scenario: this.fightFrom(scenario), list })), this.settings.player);
  }

  /** Seeds first, first + 1, … */
  play(scenario: Fight, list: ResolvedRuleList, seeds: number, first = 1, also: Pick<Asked, "record" | "diagnose" | "checked"> = {}): ListRun[] {
    this.count += seeds;
    const asked = this.askedFor({ scenario, list, seeds, first, ...also });
    if (asked.length > 1) this.core.ahead(asked);
    return asked.flatMap((one) => this.core.runs(one));
  }

  /** What `play` says of each, on all the machine's threads: many lists' few seeds at once take a fraction of the time. */
  each(wanted: readonly Wanted[]): ListRun[][] {
    return batches(wanted, this.core.teamsKept, ({ scenario }) => fightKey(this.fightFrom(scenario))).flatMap((batch) => {
      const asked = batch.flatMap((one) => this.askedFor(one));
      if (asked.length > 1) this.core.ahead(asked);
      return batch.map(({ scenario, list, seeds, first, ...also }) => this.play(scenario, list, seeds, first, also));
    });
  }

  /** At several reactions, one a seed. */
  private askedFor({ scenario, list, seeds, first, ...also }: Wanted): Asked[] {
    const { player, reaction, reactions } = this.settings;
    const one = { scenario: this.fightFrom(scenario), list, player, ...also };
    if (reactions === undefined) return [{ ...one, seeds, firstSeed: first, reactionSeconds: reaction }];
    return Array.from({ length: seeds }, (_, i) => ({ ...one, seeds: 1, firstSeed: first + i, reactionSeconds: this.reactionAt(first + i), checked: (also.checked ?? 0) - i }));
  }

  /** The reaction delay a seed is played at. */
  private reactionAt(seed: number): number {
    const { reaction, reactions } = this.settings;
    return reactions?.[seed % reactions.length] ?? reaction;
  }

  dps(scenario: Fight, list: ResolvedRuleList, seeds: number, first = 1): number[] {
    return this.play(scenario, list, seeds, first).map((run) => run.dps);
  }

  /** By seed, what other decisions along the list's fight would have brought, and which of these cues held there. */
  rollouts(scenario: Fight, list: ResolvedRuleList, cues: readonly PolicyCue[], seeds: number, first: number): Tried[][] {
    this.count += seeds;
    const all = Array.from({ length: seeds }, (_, i) => first + i);
    const { player = null, reactions, toStagger } = this.settings;
    const samples = (of: readonly [number, ...number[]]) => this.core.fightOn(this.fightFrom(scenario), of[0]).rollouts(list, scenario, player, this.reactionAt(of[0]), cues).samples(of);
    return reactions === undefined && !toStagger ? samples(all as [number, ...number[]]) : all.flatMap((seed) => samples([seed]));
  }

  private fightFrom(scenario: Fight): TimelineScenario {
    return rulesFight({ ...scenario, rotation: [] }, this.settings.seconds);
  }
}

/** On the given start with seeds 1 and 2, on the second one with seed 3. */
export const EXAMPLE_CHECK_RUNS: readonly { readonly start: 0 | 1; readonly seed: number }[] = [
  { start: 0, seed: 1 },
  { start: 0, seed: 2 },
  { start: 1, seed: 3 },
];

/**
 * The checks every example list passes (docs/design/rules.md "Checks on a run"): each run's cuts. Without a `second` start
 * its run plays the given one; without a player's profile the player who has none does. The fights have the lists' own
 * length, since a cut can come late (round 72), and only those up to the first Stagger are the search's own (`fight`).
 */
export function exampleChecks(data: GameData, given: Fight, second: Fight | undefined, list: ResolvedRuleList, { player, fight }: { readonly player?: PlayerProfile | undefined; readonly fight?: Pick<SearchSettings, "seconds" | "toStagger"> } = {}): (readonly CutUltimate[])[] {
  const runs = new SearchRuns(data, { ...checksFight(fight), reaction: POLICY_REACTION_SECONDS, player });
  return EXAMPLE_CHECK_RUNS.flatMap(({ start, seed }) => runs.play((start === 1 && second) || given, list, 1, seed, { checked: 1 })).map(cutsOf);
}

/** The fight the example checks of a search's lists play. */
export const checksFight = (fight?: Pick<SearchSettings, "seconds" | "toStagger">): Pick<SearchSettings, "seconds" | "toStagger"> =>
  fight?.toStagger ? { seconds: fight.seconds, toStagger: true } : { seconds: RULES_SECONDS };

/** What a run that was looked through cut short. */
export function cutsOf({ cuts }: ListRun): readonly CutUltimate[] {
  if (cuts === undefined) throw new Error("the example checks of this run weren't made");
  return cuts;
}

/** One fight's rolled crits are a rotation's: over a list's seeds they come to the expected ones. */
const overSeeds = (scenario: TimelineScenario): TimelineScenario =>
  scenario.options.crit === "rolled" ? { ...scenario, options: { ...scenario.options, crit: "expected" } } : scenario;

/** The scenario as a rule list's report plays it: crits decided by chance alone where a kit reads them. */
export function withReportCrits(data: GameData, asked: TimelineScenario): TimelineScenario {
  const scenario = overSeeds(asked);
  return { ...scenario, options: { ...scenario.options, crit: distributionCritMode(data, scenario) } };
}

/** Compiled fights kept, some 2 MB each: a gear search has hundreds of teams, and plays one at a time. */
const MOST_FIGHTS = 50;

/** Each compiled fight's together, on the other threads. */
function playAhead(plays: readonly Play[]): void {
  if (threadsToPlayOn() === 1) return;
  const byFight = new Map<RuleFight, Play[]>();
  for (const play of plays) byFight.set(play.fight, [...(byFight.get(play.fight) ?? []), play]);
  for (const [fight, next] of byFight) fight.ahead(next);
}

/** Plays lists on the core, each team compiled once. */
export class CorePlayer {
  private readonly data: GameData;
  /** By what a scenario says but for its start: the cases of a table have many alike. The one asked for longest ago comes first. */
  private readonly fights = new Map<string, RuleFight>();
  readonly toStagger: boolean;

  /** `toStagger`: of all its fights (SearchSettings.toStagger). */
  constructor(data: GameData, { toStagger = false }: Pick<SearchSettings, "toStagger"> = {}) {
    this.data = data;
    this.toStagger = toStagger;
  }

  fightOf(asked: TimelineScenario): RuleFight {
    const { startEnergy: _start, ...scenario } = asked;
    const key = fightKey(asked);
    const fight = this.fights.get(key) ?? new RuleFight(this.data, withReportCrits(this.data, scenario), { toStagger: this.toStagger });
    this.fights.delete(key);
    this.fights.set(key, fight);
    const [oldest] = this.fights.keys();
    if (this.fights.size > MOST_FIGHTS) this.fights.delete(oldest as string);
    return fight;
  }

  /** The fight a seed is played in. */
  fightOn(asked: TimelineScenario, seed: number): RuleFight {
    return this.fightOf(this.toStagger ? withMoreSp(asked, STAGGER_STARTS[startOf(seed)] as number) : asked);
  }

  /** So many teams' fights are kept. */
  get teamsKept(): number {
    return this.toStagger ? Math.floor(MOST_FIGHTS / STAGGER_STARTS.length) : MOST_FIGHTS;
  }

  /** A list's fights. */
  private playsOf({ scenario, list, seeds, firstSeed, reactionSeconds, player, record = false, diagnose = false, contribution = false }: Asked): Play[] {
    const lists = new Map<RuleFight, PlayedList>();
    return Array.from({ length: seeds }, (_, i): Play => {
      const seed = firstSeed + i;
      const fight = this.fightOn(scenario, seed);
      const played = lists.get(fight) ?? fight.list(list, player ?? null, reactionSeconds);
      lists.set(fight, played);
      return { fight, list: played, start: scenario, seed, also: { record, diagnose, contribution } };
    });
  }

  /** What the core can't play of a list there. */
  gaps(scenario: TimelineScenario, list: ResolvedRuleList, player: PlayerProfile | undefined): readonly Gap[] {
    try {
      this.fightOf(scenario).list(list, player ?? null);
      return [];
    } catch (error) {
      if (!(error instanceof Unsupported)) throw error;
      return error.gaps;
    }
  }

  /**
   * Throws, in one line, what of all that will be played the core can't, and what to do instead. What of a list it can't
   * shows only once its scenario and team can be played.
   */
  refuse(planned: readonly Planned[], player: PlayerProfile | undefined): void {
    /** What to do instead: what for with its places, and in which of the planned. */
    const refused = new Map<string, { readonly what: Map<string, Set<string>>; readonly of: Set<Planned> }>();
    for (const one of planned) {
      for (const gap of this.gaps(one.scenario, one.list, player)) {
        const [remedy, words] = [instead(gap, one.scenario), inWords(this.data, gap)];
        const { what, of } = refused.get(remedy) ?? { what: new Map<string, Set<string>>(), of: new Set() };
        what.set(words, new Set([...(what.get(words) ?? []), ...placeOf(this.data, gap)]));
        refused.set(remedy, { what, of: of.add(one) });
      }
    }
    if (refused.size === 0) return;
    const each = [...refused].map(([remedy, { what, of }]) => {
      const names = new Set(of.size < planned.length ? [...of].flatMap(({ named }) => named ?? []) : []);
      const things = [...what].map(([words, places]) => `${words}${places.size > 0 ? ` (${[...places].join(", ")})` : ""}`);
      return `with ${things.join(", ")}${names.size > 0 ? ` [${[...names].join(", ")}]` : ""}: ${remedy}`;
    });
    throw new Error(`a rule list can't be played ${each.join("; nor ")}`);
  }

  runs({ checked = 0, ...asked }: Asked): ListRun[] {
    const plays = this.playsOf(asked);
    const most = atOnce(asked);
    return plays.map(({ fight, list, start, seed, also }, i): ListRun => {
      if (i % most === 0) playAhead(plays.slice(i, i + most));
      const run = fight.play(list, start, seed, also);
      return i < checked ? { ...run, cuts: fight.cutsOwnUltimate(run) } : run;
    });
  }

  /** What `runs` says of each, on all the machine's threads. */
  each(asked: readonly Asked[]): ListRun[][] {
    return batches(asked, this.teamsKept, ({ scenario }) => fightKey(scenario)).flatMap((batch) => {
      if (batch.length > 1) this.ahead(batch);
      return batch.map((one) => this.runs(one));
    });
  }

  /** Plays what `runs` will be asked for next on the machine's other threads (packages/lean pool.ts); where a search has but one it does nothing. */
  ahead(asked: readonly Asked[]): void {
    if (threadsToPlayOn() > 1) playAhead(asked.flatMap((one) => this.playsOf(one)));
  }

  rotationDamage(asked: TimelineScenario): number {
    const scenario = overSeeds(asked);
    // The old engine says when each press of a rotation starts; what they come to is the core's.
    const rotation = replayStates(this.data, scenario).presses.map(({ action, after }) => ({ ...action, at: after.frame }));
    const { model, names } = compileFight(this.data, { ...scenario, rotation: [] });
    const seed = scenario.options.seed ?? 1;
    return new LeanCore(model).playOne(seed, { presses: pressesOf(names, rotation) }, { energy: energyAtStart(names, scenario) }).statistics.damage;
  }
}
