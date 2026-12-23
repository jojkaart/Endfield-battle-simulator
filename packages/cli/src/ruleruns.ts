// Rule lists played for a report or a table: every one of them on the lean core (docs/design/lean-core.md), or every one on
// the old engine where the core can't play one, so that no two numbers beside each other come from two engines.

import {
  distributionCritMode,
  replayStates,
  simulate,
  type ContributionReport,
  type GameData,
  type PlayerProfile,
  type RuleList,
  type RuleRunChecks,
  type TimelineScenario,
} from "@efsim/engine";
import { LeanCore, RuleFight, Unsupported, compileFight, pressesOf, type RuleRun } from "@efsim/lean";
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
  /** How many of the first runs get the example checks, where the core plays. */
  readonly checked?: number;
}

export interface ListRun extends Omit<RuleRun, "seed" | "presses"> {
  /** Not on the old engine. */
  readonly checks?: RuleRunChecks;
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
    for (const list of lists) {
      try {
        core.fightOf(scenario).list(list, options.player ?? null);
      } catch (error) {
        if (!(error instanceof Unsupported)) throw error;
        for (const { where, feature } of error.gaps) lacks.add(`${feature} (${where})`);
      }
    }
  }
  return lacks.size === 0 ? core : new OldPlayer(data, [...lacks], options);
}

/** "played on the lean core", as a report's first line has it. */
export const playedOn = ({ engine, lacks }: Pick<ListPlayer, "engine" | "lacks">): string =>
  `played on the ${engine}${lacks.length > 0 ? `: the core lacks ${lacks.join(", ")}` : ""}`;

/** The scenario as a rule list's report plays it: crits decided by chance alone where a kit reads them. */
const withReportCrits = (data: GameData, scenario: TimelineScenario): TimelineScenario => ({
  ...scenario,
  options: { ...scenario.options, crit: distributionCritMode(data, scenario) },
});

class CorePlayer implements ListPlayer {
  readonly engine = "lean core";
  readonly lacks: readonly string[] = [];
  private readonly data: GameData;
  /** By what a scenario says: the cases of a table have many alike. */
  private readonly fights = new Map<string, RuleFight>();

  constructor(data: GameData) {
    this.data = data;
  }

  fightOf(scenario: TimelineScenario): RuleFight {
    const key = JSON.stringify(scenario);
    const fight = this.fights.get(key) ?? new RuleFight(this.data, withReportCrits(this.data, scenario));
    this.fights.set(key, fight);
    return fight;
  }

  play(asked: readonly Asked[]): Promise<ListRun[][]> {
    return Promise.resolve(
      asked.map(({ scenario, list, seeds, firstSeed, reactionSeconds, player, record, checked = 0 }) => {
        const fight = this.fightOf(scenario);
        const played = fight.list(list, player ?? null, reactionSeconds);
        return Array.from({ length: seeds }, (_, i): ListRun => {
          const run = fight.play(played, firstSeed + i, record);
          // The other two checks hold by how the core is built (docs/design/rules.md "Checks on a run").
          return i < checked ? { ...run, checks: { wrongSkill: [], replays: true, cutsOwnUltimate: fight.cutsOwnUltimate(run) } } : run;
        });
      }),
    );
  }

  rotationDamage(scenario: TimelineScenario): number {
    // The old engine says when each press of a rotation starts; what they come to is the core's.
    const rotation = replayStates(this.data, scenario).presses.map(({ action, after }) => ({ ...action, at: after.frame }));
    const { model, names } = compileFight(this.data, { ...scenario, rotation: [] });
    const seed = scenario.options.seed ?? 1;
    return new LeanCore(model).playOne(seed, { presses: pressesOf(names, rotation) }).statistics.damage;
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
