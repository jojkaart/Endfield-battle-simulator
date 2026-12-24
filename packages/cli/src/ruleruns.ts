// Rule lists played on the lean core (docs/design/lean-core.md), for a report, a table or a search. What it can't play is
// refused in one line before the first fight, with what to do instead.

import {
  POLICY_REACTION_SECONDS,
  distributionCritMode,
  replayStates,
  rulesFight,
  type CutUltimate,
  type GameData,
  type PlayerProfile,
  type PolicyCue,
  type RuleList,
  type TimelineScenario,
} from "@efsim/engine";
import { LeanCore, RuleFight, Unsupported, compileFight, energyAtStart, pressesOf, type Gap, type RuleRun, type Tried } from "@efsim/lean";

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

/** A list that will be played on a scenario. */
export interface Planned {
  readonly scenario: TimelineScenario;
  readonly list: RuleList;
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

/** Something the core lacks in the words of whoever asked for it, as "the enemy's teamBuff (Bonekrusher Ballista, eny_…)". */
function inWords(data: GameData, { feature, where }: Gap): string {
  const enemy = data.enemies[where];
  const what = feature.replace(/^(enemy|scenario)\./, "the $1's ").replace(/^option\./, "the option ").replace(/^engine/, "the engine").replace(/,$/, "");
  const at = where === "the scenario" ? "" : ` (${enemy ? `${enemy.name}, ${where}` : where})`;
  return `${what}${at}`.replace(/\b(?:chr|wpn|suit)_\w+/g, (id) => data.operators[id]?.name ?? data.weapons[id]?.name ?? data.gearSets[id]?.name ?? id);
}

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

  /** Throws what of a list can't be played on one of the scenarios. */
  refuse(scenarios: readonly Fight[], list: RuleList): void {
    this.core.refuse(scenarios.map((scenario) => ({ scenario: this.fightFrom(scenario), list })), this.settings.player);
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
    const rollouts = this.core.fightOf(this.fightFrom(scenario)).rollouts(list, scenario, player ?? null, reaction, cues);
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

/** The scenario as a rule list's report plays it: crits decided by chance alone where a kit reads them. */
const withReportCrits = (data: GameData, scenario: TimelineScenario): TimelineScenario => ({
  ...scenario,
  options: { ...scenario.options, crit: distributionCritMode(data, scenario) },
});

/** Compiled fights kept, some 2 MB each: a gear search has hundreds of teams, and plays one at a time. */
const MOST_FIGHTS = 50;

/** Plays lists on the core, each team compiled once. */
export class CorePlayer {
  private readonly data: GameData;
  /** By what a scenario says but for its start: the cases of a table have many alike. The one asked for longest ago comes first. */
  private readonly fights = new Map<string, RuleFight>();

  constructor(data: GameData) {
    this.data = data;
  }

  fightOf({ startEnergy: _start, ...scenario }: TimelineScenario): RuleFight {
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

  /** Throws, in one line, whatever of all that will be played the core can't, and what to do instead. */
  refuse(planned: readonly Planned[], player: PlayerProfile | undefined): void {
    /** What to do instead: what for, and in which of the planned. */
    const refused = new Map<string, { readonly what: Set<string>; readonly of: Set<Planned> }>();
    for (const one of planned) {
      for (const gap of this.gaps(one.scenario, one.list, player)) {
        const remedy = instead(gap, one.scenario);
        const { what, of } = refused.get(remedy) ?? { what: new Set(), of: new Set() };
        refused.set(remedy, { what: what.add(inWords(this.data, gap)), of: of.add(one) });
      }
    }
    if (refused.size === 0) return;
    const each = [...refused].map(([remedy, { what, of }]) => {
      const names = new Set(of.size < planned.length ? [...of].flatMap(({ named }) => named ?? []) : []);
      return `with ${[...what].join(", ")}${names.size > 0 ? ` [${[...names].join(", ")}]` : ""}: ${remedy}`;
    });
    throw new Error(`a rule list can't be played ${each.join("; nor ")}`);
  }

  runs({ scenario, list, seeds, firstSeed, reactionSeconds, player, record = false, diagnose = false, contribution = false, checked = 0 }: Asked): ListRun[] {
    const fight = this.fightOf(scenario);
    const played = fight.list(list, player ?? null, reactionSeconds);
    return Array.from({ length: seeds }, (_, i): ListRun => {
      const run = fight.play(played, scenario, firstSeed + i, { record, diagnose, contribution });
      return i < checked ? { ...run, cuts: fight.cutsOwnUltimate(run) } : run;
    });
  }

  rotationDamage(scenario: TimelineScenario): number {
    // The old engine says when each press of a rotation starts; what they come to is the core's.
    const rotation = replayStates(this.data, scenario).presses.map(({ action, after }) => ({ ...action, at: after.frame }));
    const { model, names } = compileFight(this.data, { ...scenario, rotation: [] });
    const seed = scenario.options.seed ?? 1;
    return new LeanCore(model).playOne(seed, { presses: pressesOf(names, rotation) }, { energy: energyAtStart(names, scenario) }).statistics.damage;
  }
}
