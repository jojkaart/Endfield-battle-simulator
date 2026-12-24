// Rule lists played for a report or a table: every one of them on the lean core (docs/design/lean-core.md), or every one on
// the old engine where the core can't play one, so that no two numbers beside each other come from two engines. A search
// has the core alone, and is refused what that can't play.

import {
  POLICY_REACTION_SECONDS,
  distributionCritMode,
  replayStates,
  rulesFight,
  simulate,
  type ContributionReport,
  type CutUltimate,
  type GameData,
  type PlayerProfile,
  type PolicyCue,
  type RuleList,
  type TimelineScenario,
} from "@efsim/engine";
import { LeanCore, RuleFight, Unsupported, compileFight, pressesOf, type Gap, type RuleRun, type Tried } from "@efsim/lean";
import { runRulesJobs } from "./rulespool.ts";

export type Engine = "lean core" | "old engine";

/** Fights of a list, one a seed. */
export interface Asked {
  readonly scenario: TimelineScenario;
  readonly list: RuleList;
  /** Seeds firstSeed, firstSeed + 1, … */
  readonly seeds: number;
  readonly firstSeed: number;
  /** The player without a profile, and what he takes to react. */
  readonly reactionSeconds: number;
  readonly player?: PlayerProfile | undefined;
  /** With the damage by minute and its spread by crits (ListRun.recorded). */
  readonly record?: boolean;
  /** With what the list leaves on the table (ListRun.diagnosis), where the core plays. */
  readonly diagnose?: boolean;
  /** How many of the first runs are looked through for ListRun.cuts, where the core plays. */
  readonly checked?: number;
}

export interface ListRun extends Omit<RuleRun, "seed" | "presses"> {
  /** The example checks: what its presses cut short (docs/design/rules.md "Checks on a run"). Not on the old engine. */
  readonly cuts?: readonly CutUltimate[];
  /** Only on the old engine, where the report asks for it. */
  readonly contribution?: ContributionReport;
}

/** Whoever plays every list of a report. */
export interface ListPlayer {
  readonly engine: Engine;
  /** What the core lacks for them; empty where it plays. */
  readonly lacks: readonly string[];
  /** Each asked list's runs, in the order of its seeds. */
  play(asked: readonly Asked[]): Promise<ListRun[][]>;
  /** The damage of a scenario's own rotation. */
  rotationDamage(scenario: TimelineScenario): number;
}

/** What a report will play: each scenario with its lists. */
export interface Planned {
  readonly scenario: TimelineScenario;
  readonly lists: readonly RuleList[];
}

export interface PlayerOptions {
  readonly player?: PlayerProfile | undefined;
  /** What the core has no statistic for, which the report wants all the same: it then plays on the old engine. */
  readonly contribution?: boolean;
  /** Worker threads of the old engine; the core plays in the command's own. */
  readonly workers: number;
}

/** Compiles everything a report will play, before its first fight. */
export function listPlayer(data: GameData, planned: readonly Planned[], options: PlayerOptions): ListPlayer {
  const core = new CorePlayer(data);
  const lacks = new Set(options.contribution ? ["the contribution report"] : []);
  for (const { scenario, lists } of options.contribution ? [] : planned) {
    for (const list of lists) core.gaps(scenario, list, options.player).forEach((gap) => lacks.add(gapWords(gap)));
  }
  return lacks.size === 0 ? new CoreReport(core) : new OldPlayer(data, [...lacks], options);
}

const gapWords = ({ feature, where }: Gap): string => `${feature} (${where})`;

export type Fight = Omit<TimelineScenario, "rotation">;

/** How a search plays every one of its lists. */
export interface SearchSettings {
  readonly seconds: number;
  readonly reaction: number;
  readonly player?: PlayerProfile | undefined;
}

/** Lists played for a search, in the command's own thread. */
export class SearchRuns {
  /** Fights so far. */
  count = 0;
  readonly settings: SearchSettings;
  private readonly core: CorePlayer;

  constructor(data: GameData, settings: SearchSettings) {
    this.core = new CorePlayer(data);
    this.settings = settings;
  }

  /** What the core lacks to play a list there. */
  lacks(scenario: Fight, list: RuleList): string[] {
    return this.core.gaps(this.fightFrom(scenario), list, this.settings.player).map(({ feature }) => feature);
  }

  /** Throws what the core lacks for a list, by name: a search has no other engine to go on with. */
  refuse(scenarios: readonly Fight[], list: RuleList): void {
    const lacks = new Set(scenarios.flatMap((scenario) => this.core.gaps(this.fightFrom(scenario), list, this.settings.player)).map(gapWords));
    if (lacks.size > 0) throw new Error(`searches play on the lean core alone, which lacks ${[...lacks].join(", ")}; efsim rules reports on the list all the same`);
  }

  /** Seeds first, first + 1, … */
  play(scenario: Fight, list: RuleList, seeds: number, first = 1, also: Pick<Asked, "record" | "diagnose" | "checked"> = {}): ListRun[] {
    const { reaction, player } = this.settings;
    this.count += seeds;
    return this.core.runs({ scenario: this.fightFrom(scenario), list, seeds, firstSeed: first, reactionSeconds: reaction, player, ...also });
  }

  dps(scenario: Fight, list: RuleList, seeds: number, first = 1): number[] {
    return this.play(scenario, list, seeds, first).map((run) => run.sustainedDps);
  }

  /** By seed, what other decisions along the list's fight would have brought, and which of these cues held there. */
  rollouts(scenario: Fight, list: RuleList, cues: readonly PolicyCue[], seeds: number, first: number): Tried[][] {
    const { reaction, player } = this.settings;
    this.count += seeds;
    const rollouts = this.core.fightOf(this.fightFrom(scenario)).rollouts(list, player ?? null, reaction, cues);
    return Array.from({ length: seeds }, (_, i) => rollouts.sample(first + i));
  }

  private fightFrom(scenario: Fight): TimelineScenario {
    return rulesFight({ ...scenario, rotation: [] }, this.settings.seconds);
  }
}

/** The example checks' fights: the lists' own length, since a cut can come late (round 72). */
export const EXAMPLE_CHECK_SECONDS = 300;
/** On the given start with seeds 1 and 2, on the second one with seed 3. */
export const EXAMPLE_CHECK_RUNS: readonly { readonly start: 0 | 1; readonly seed: number }[] = [
  { start: 0, seed: 1 },
  { start: 0, seed: 2 },
  { start: 1, seed: 3 },
];

/** The checks every example list passes (docs/design/rules.md "Checks on a run"): each run's cuts. Without a `second` start its run plays the given one; without a player's profile the player who has none does. */
export function exampleChecks(data: GameData, given: Fight, second: Fight | undefined, list: RuleList, player?: PlayerProfile): (readonly CutUltimate[])[] {
  const runs = new SearchRuns(data, { seconds: EXAMPLE_CHECK_SECONDS, reaction: POLICY_REACTION_SECONDS, player });
  return EXAMPLE_CHECK_RUNS.flatMap(({ start, seed }) => runs.play((start === 1 && second) || given, list, 1, seed, { checked: 1 })).map(cutsOf);
}

/** What a run that was looked through cut short. */
export function cutsOf({ cuts }: ListRun): readonly CutUltimate[] {
  if (cuts === undefined) throw new Error("the example checks of this run weren't made");
  return cuts;
}

/** "played on the lean core", as a report's first line has it. */
export const playedOn = ({ engine, lacks }: Pick<ListPlayer, "engine" | "lacks">): string =>
  `played on the ${engine}${lacks.length > 0 ? `: the core lacks ${lacks.join(", ")}` : ""}`;

/** The scenario as a rule list's report plays it: crits decided by chance alone where a kit reads them. */
const withReportCrits = (data: GameData, scenario: TimelineScenario): TimelineScenario => ({
  ...scenario,
  options: { ...scenario.options, crit: distributionCritMode(data, scenario) },
});

/** Compiled fights kept, some 2 MB each: a gear search has hundreds of teams, and plays one at a time. */
const MOST_FIGHTS = 50;

class CorePlayer {
  private readonly data: GameData;
  /** By what a scenario says: the cases of a table have many alike. The one asked for longest ago comes first. */
  private readonly fights = new Map<string, RuleFight>();

  constructor(data: GameData) {
    this.data = data;
  }

  fightOf(scenario: TimelineScenario): RuleFight {
    const key = JSON.stringify(scenario);
    const fight = this.fights.get(key) ?? new RuleFight(this.data, withReportCrits(this.data, scenario));
    this.fights.delete(key);
    this.fights.set(key, fight);
    const [oldest] = this.fights.keys();
    if (this.fights.size > MOST_FIGHTS) this.fights.delete(oldest as string);
    return fight;
  }

  /** What the core can't play of a list there. */
  gaps(scenario: TimelineScenario, list: RuleList, player: PlayerProfile | undefined): readonly Gap[] {
    try {
      this.fightOf(scenario).list(list, player ?? null);
      return [];
    } catch (error) {
      if (!(error instanceof Unsupported)) throw error;
      return error.gaps;
    }
  }

  runs({ scenario, list, seeds, firstSeed, reactionSeconds, player, record = false, diagnose = false, checked = 0 }: Asked): ListRun[] {
    const fight = this.fightOf(scenario);
    const played = fight.list(list, player ?? null, reactionSeconds);
    return Array.from({ length: seeds }, (_, i): ListRun => {
      const run = fight.play(played, firstSeed + i, { record, diagnose });
      return i < checked ? { ...run, cuts: fight.cutsOwnUltimate(run) } : run;
    });
  }

  rotationDamage(scenario: TimelineScenario): number {
    // The old engine says when each press of a rotation starts; what they come to is the core's.
    const rotation = replayStates(this.data, scenario).presses.map(({ action, after }) => ({ ...action, at: after.frame }));
    const { model, names } = compileFight(this.data, { ...scenario, rotation: [] });
    const seed = scenario.options.seed ?? 1;
    return new LeanCore(model).playOne(seed, { presses: pressesOf(names, rotation) }).statistics.damage;
  }
}

class CoreReport implements ListPlayer {
  readonly engine = "lean core";
  readonly lacks: readonly string[] = [];
  private readonly core: CorePlayer;

  constructor(core: CorePlayer) {
    this.core = core;
  }

  play(asked: readonly Asked[]): Promise<ListRun[][]> {
    return Promise.resolve(asked.map((one) => this.core.runs(one)));
  }

  rotationDamage(scenario: TimelineScenario): number {
    return this.core.rotationDamage(scenario);
  }
}

class OldPlayer implements ListPlayer {
  readonly engine = "old engine";
  readonly lacks: readonly string[];
  private readonly data: GameData;
  private readonly options: PlayerOptions;

  constructor(data: GameData, lacks: readonly string[], options: PlayerOptions) {
    this.data = data;
    this.lacks = lacks;
    this.options = options;
  }

  async play(asked: readonly Asked[]): Promise<ListRun[][]> {
    const { contribution = false, workers } = this.options;
    const jobs = asked.map(({ scenario, list, seeds, firstSeed, reactionSeconds, player }) => {
      const fight = withReportCrits(this.data, scenario);
      return Array.from({ length: seeds }, (_, i) => {
        const seed = firstSeed + i;
        const options = { reactionSeconds, seed, contribution, ...(player && { player }) };
        return { scenario: { ...fight, options: { ...fight.options, seed } }, list, options, detail: true };
      });
    });
    const results = await runRulesJobs(this.data, jobs.flat(), workers);
    const runs = results.map(({ first60, moments, detail, ...run }): ListRun => {
      const { byMinute, givenUp, openerEnd } = detail as NonNullable<typeof detail>;
      return { ...run, givenUp, openerEnd, recorded: { first60, byMinute, moments } };
    });
    let from = 0;
    return jobs.map(({ length }) => runs.slice(from, (from += length)));
  }

  rotationDamage(scenario: TimelineScenario): number {
    return simulate(this.data, scenario).total;
  }
}
