// What other decisions along a list's own fight would have brought (docs/design/rules.md "Rollouts on the lean core"): the
// fight once for its presses and its damage, then again with other decisions tried at some of its moments, the list playing
// on from each (core/src/tries.rs). Read for the edits they speak for by engine planning/ruleproposals.ts.
import { FPS, buttonSkills, stepsOf, type DeviationSample, type PlayerProfile, type PolicyCue, type PolicyStep, type RuleList } from "@efsim/engine";
import { energyAtStart, type CompiledFight, type Start } from "./compiler/compile.ts";
import { compileRules } from "./compiler/rules.ts";
import { toBranch, toPlay, type FightRecord, type LeanCore, type MadePress, type Moment, type Other, type Run, type Statistics, type Tries } from "./core.ts";

/** A gain is the mean over these: a taper, less of the last seconds' noise. */
const HORIZONS = [20, 30, 45].map((seconds) => seconds * FPS);
/** How long the rule that was followed is held back instead. */
const HELD = 10;
/** Between the moments on which no rule was followed. */
const EVERY = 6 * FPS;
/** Moments a rule and fight, evenly thinned. */
const MOST_OF_A_RULE = 12;
/** How long a press counts as just made: what a rule's sequence can go on from. */
const RECENT = 5 * FPS;

/**
 * The share of a fight's frames whose decisions are tried: the last ones have no time left to show what they bring. In
 * one that ends with the Stagger all are, each branch played to its own end.
 */
export const sampledShare = (frames: number, toStagger = false): number => (toStagger ? 1 : 1 - (HORIZONS.at(-1) as number) / frames);

/** A frame of the list's own fight. */
export interface Decision {
  readonly frame: number;
  /** The rule followed there; null: none was. */
  readonly rule: number | null;
  /** How many moments of its kind it stands for. */
  readonly weight: number;
}

/** What came of one, but for the fight it was in. */
export type Tried = Omit<DeviationSample, "fight">;

/** What to do instead there, as the core and as the proposals have it. */
interface Instead {
  readonly other: Other;
  readonly said: Pick<DeviationSample, "hold" | "press">;
}

/** A fight of the list and what to try along it. */
interface OwnFight {
  readonly end: number;
  readonly statistics: Statistics;
  readonly run: Run;
  readonly decisions: readonly Decision[];
  /** By decision. */
  readonly insteads: readonly (readonly Instead[])[];
  readonly tries: Tries;
}

export class Rollouts {
  /** Every button of the team that isn't an attack, once for each thing it can show. */
  private readonly steps: readonly PolicyStep[];
  /** By skill, the step that presses it. */
  private readonly stepOf: ReadonlyMap<number, PolicyStep>;
  private readonly core: LeanCore;
  private readonly frames: number;
  /** Whether the fights end with the first Stagger: then a decision can bring that forward, and what counts is the DPS up to it. */
  private readonly toStagger: boolean;
  private readonly energy: readonly number[];
  private readonly list: RuleList;
  private readonly rules: object;
  /** The list with a rule for each step that its cue never lets him follow. */
  private readonly longer: object;
  /** A rule for each cue, whose needs are looked at and which nobody follows. */
  private readonly cues: object;

  constructor(core: LeanCore, { names, ctx }: CompiledFight, list: RuleList, start: Start, player: PlayerProfile | null, reactionSeconds: number, cues: readonly PolicyCue[], toStagger = false) {
    const buttons = names.operators.flatMap((operator) => (["battle", "combo", "ultimate"] as const).map((cast) => ({ operator, cast, skills: buttonSkills(ctx, operator, cast) })));
    const labelOf = (skill: { readonly label?: string; readonly skillId: string }) => skill.label ?? skill.skillId;
    const shown = buttons.flatMap(({ operator, cast, skills }) => {
      const labels = [...new Set(skills.map(labelOf))];
      return labels.map((shows) => ({ step: { operator, cast, ...(labels.length > 1 && { shows }) }, ids: skills.filter((skill) => labelOf(skill) === shows).map(({ skillId }) => skillId) }));
    });
    const placeOf = (operator: string, id: string) => names.skills.findIndex((skill) => names.operators[skill.operator] === operator && skill.id === id);
    this.steps = shown.map(({ step }) => step);
    this.stepOf = new Map(shown.flatMap(({ step, ids }) => ids.map((id) => [placeOf(step.operator, id), step] as const)));
    this.core = core;
    this.frames = ctx.scenario.durationFrames;
    this.toStagger = toStagger;
    this.energy = energyAtStart(names, start);
    this.list = list;
    const played = (rules: RuleList["rules"]) => compileRules(names, { ...list, rules }, player, reactionSeconds);
    this.rules = played(list.rules);
    this.longer = played([...list.rules, ...this.steps.map((step) => ({ when: { any: [] }, do: step }))]);
    const attack: PolicyStep = { operator: names.operators[names.controlled] as string, cast: "basic" };
    this.cues = compileRules(names, { opener: [], rules: cues.map((when) => ({ when, do: attack })) }, null);
    refuseCounted(this.cues);
  }

  /** By seed, what came of each other decision of its fight. */
  samples(seeds: readonly number[]): Tried[][] {
    const { energy } = this;
    const own = [{ rules: this.rules }, { energy, record: true }] as const;
    this.core.ahead(seeds.map((seed) => toPlay([seed], ...own)));
    const fights = seeds.map((seed): OwnFight => {
      const { end, statistics, run } = this.core.playOne(seed, ...own);
      const decisions = decisionsOf(run as Run, this.toStagger ? end : this.frames - (HORIZONS.at(-1) as number));
      const insteads = decisions.map(({ rule }) => this.insteadOf(rule));
      const moments = decisions.map(({ frame }, i) => [frame, (insteads[i] as Instead[]).map(({ other }) => other)] as const);
      const tries: Tries = { seed, energy, list: this.longer, cues: this.cues, moments, horizons: this.toStagger ? [this.frames] : HORIZONS };
      return { end, statistics, run: run as Run, decisions, insteads, tries };
    });
    this.core.ahead(fights.map(({ tries }) => toBranch(tries)));
    return fights.map((fight) => this.comparedWith(fight, this.core.branch(fight.tries)));
  }

  /** What each other decision brought more than the list's own. */
  private comparedWith(own: Omit<OwnFight, "tries">, told: readonly Moment[]): Tried[] {
    const { run: { presses }, decisions, insteads } = own;
    return decisions.flatMap(({ frame, rule, weight }, i): Tried[] => {
      const { cues, damages } = told[i] as Moment;
      const recent = this.recentTo(presses, frame);
      const gainOf = this.toStagger ? dpsAgainst(own) : damageAgainst(own, frame);
      return (insteads[i] as Instead[]).flatMap(({ said }, k) => {
        const done = damages[k];
        return done ? [{ frame, rule, cues, recent, ...said, gain: gainOf(done), weight }] : [];
      });
    });
  }

  /** The rule that was followed held back, and each button pressed but the rule's own. */
  private insteadOf(rule: number | null): Instead[] {
    const own = rule === null ? undefined : stepsOf(this.list.rules[rule] as RuleList["rules"][number])[0];
    const presses = this.steps.flatMap((press, i): Instead[] => (press.operator === own?.operator && press.cast === own.cast ? [] : [{ other: { follow: this.list.rules.length + i }, said: { press } }]));
    return rule === null ? presses : [{ other: { holdBack: [rule, HELD * FPS] }, said: { hold: HELD } }, ...presses];
  }

  /** The buttons pressed just before a frame, each once, the last first. */
  private recentTo(presses: readonly MadePress[], frame: number): PolicyStep[] {
    const recent = presses.filter(([at]) => at < frame && at >= frame - RECENT);
    return [...new Set(recent.reverse().flatMap(([, skill]) => (skill === null ? [] : (this.stepOf.get(skill) ?? []))))];
  }
}

/** A cue's list plays nothing, so it can't count what the player pressed (tries.rs `cues`). */
function refuseCounted(cues: object): void {
  const { things } = cues as { readonly things: readonly { readonly cue: object }[] };
  const [counted] = things.flatMap(({ cue }) => Object.keys(cue).filter((kind) => kind === "since" || kind === "finalStrikes"));
  if (counted !== undefined) throw new Error(`a rollout can't tell the cue ${counted}: it counts what the player has pressed`);
}

/**
 * The frames after the opener up to another on which a rule was followed, by the first one there, each rule's evenly
 * thinned; and some between them.
 */
export function decisionsOf({ openerEnd, presses }: Pick<Run, "openerEnd" | "presses">, to: number): Decision[] {
  const from = openerEnd ?? to;
  const isWithin = (frame: number) => frame > from && frame <= to;
  /** By frame, the first press that wasn't an attack in between or taking control back. */
  const first = new Map<number, readonly [rule: number, place: number]>();
  for (const [frame, , step] of presses) if (step && isWithin(frame) && !first.has(frame)) first.set(frame, step);
  const followed = [...first].flatMap(([frame, [rule, place]]) => (place === 0 ? [{ frame, rule }] : []));
  const thinned = [...new Set(followed.map(({ rule }) => rule))].flatMap((rule) => {
    const its = followed.filter((x) => x.rule === rule);
    const kept = Math.min(its.length, MOST_OF_A_RULE);
    return Array.from({ length: kept }, (_, i): Decision => ({ ...(its[Math.ceil(((i + 1) * its.length) / kept) - 1] as (typeof its)[number]), weight: its.length / kept }));
  });
  const between = Array.from({ length: Math.ceil((to - from) / EVERY) }, (_, i): Decision => ({ frame: from + 1 + i * EVERY, rule: null, weight: 1 }));
  return [...thinned, ...between.filter(({ frame }) => !first.has(frame))].sort((a, b) => a.frame - b.frame);
}

type Dealt = Exclude<Moment["damages"][number], null>;

/** The DPS of a fight played to its own end, against the list's own. */
function dpsAgainst({ statistics, end }: Pick<OwnFight, "statistics" | "end">): (dealt: Dealt) => number {
  return (dealt) => {
    const [[damage, its]] = dealt as [readonly [number, number]];
    return (damage * end) / (its * statistics.damage) - 1;
  };
}

/** What was dealt more by each horizon after a frame, as a share of the list's whole fight. */
function damageAgainst({ statistics }: Pick<OwnFight, "statistics">, frame: number): (dealt: Dealt) => number {
  const { landings } = statistics.record as FightRecord;
  const own = sum(HORIZONS.map((horizon) => sum(landings.filter((landing) => landing.frame <= frame + horizon).map(({ damage }) => damage))));
  return (dealt) => (sum(dealt.map(([damage]) => damage)) - own) / HORIZONS.length / statistics.damage;
}

const sum = (xs: readonly number[]): number => xs.reduce((a, x) => a + x, 0);
