// Better decisions from a rule list's own fights (round 85; docs/design/rules.md "Rollouts from the list's own fight").
// The owner, 2026-12-21: "The tree search could find the rotations that improve the DPS and then the system could try
// to match what rules could produce that result or close to it." A tree on its own is strong over a short stretch and
// empties or hoards the resources at its horizon; here the tree's branch is one other decision (a rule held for a few
// seconds, another button pressed, a short sequence) at a state the list's own fight reaches, and **the list plays on**
// from it, so the end of the branch is worth what the list makes of it.
//
// - `traceList` plays the list once and keeps its decisions: each moment a rule fired and moments in between, with the
//   driver's state there (policy.ts PolicyFork), the buttons that could start, and the visible cues.
// - `rollout` goes on from a decision with a deviation (or none) for a horizon, on the fight's own seed or, with
//   another seed, on a future the list hasn't seen (the delays, crits and enemy attacks after it drawn afresh).
//
// A planning aid: nothing here is part of a fight's result.

import { apply, createContext, earliestStart, buttonSkill, buttonSkills, FPS, isStaggered, landedHits, maxEnergy, maxPoise, spAt, startsNow, activeAt, type GameData, type LandedHit, type RotationAction, type TimelineContext, type TimelineScenario, type TimelineState } from "../core.ts";
import { searchRotation, type SearchOptions } from "./search.ts";
import type { DeviationSample } from "./ruleproposals.ts";
import { playRules, stepsOf, type PolicyCue, type PolicyFork, type PolicyOptions, type PolicyRun, type PolicyStep, type RuleList } from "./policy.ts";

/** A moment of a list's run a rollout branches from. */
export interface Decision {
  readonly frame: number;
  /** The rule that fired there (its index), or null: a moment sampled between the firings. */
  readonly rule: number | null;
  readonly fork: PolicyFork;
  /** The battle, combo and ultimate buttons that could start there (each with the skill it showed where the button changes). */
  readonly startable: readonly PolicyStep[];
  /** The battle, combo and ultimate buttons pressed in the last RECENT_SECONDS (each as `startable`'s), the newest first. */
  readonly recent: readonly PolicyStep[];
  /** For each cue asked for (TraceOptions.cues), whether it held there. */
  readonly cues: readonly boolean[];
  /** What the state held that no cue reads whole: how long each buff and cooldown still runs (hiddenFeatures). */
  readonly hidden: Readonly<Record<string, number>>;
}

export interface TraceOptions {
  readonly cues?: readonly PolicyCue[];
  /** Frames between the sampled moments without a firing (0: none). Each is the first visited frame past it. */
  readonly sampleEvery?: number;
  /** Decisions from the opener's end only up to here (a branch needs its horizon before the fight's end). */
  readonly before?: number;
}

export interface TracedRun {
  readonly run: PolicyRun;
  readonly decisions: readonly Decision[];
  /** Damage landed up to and with a frame. */
  readonly damageAt: (frame: number) => number;
}

/** How long a press counts as just made (Decision.recent): what a rule's sequence ("combo A, then ultimate B") can follow. */
export const RECENT_SECONDS = 5;

/** The team's battle, combo and ultimate presses of the last RECENT_SECONDS, the newest first, each once (`shows` where the operator's button shows more than one skill). */
export function recentSteps(ctx: TimelineContext, st: TimelineState): PolicyStep[] {
  const out = new Map<string, PolicyStep>();
  for (let i = st.casts.length - 1; i >= 0; i--) {
    const c = st.casts[i] as TimelineState["casts"][number];
    if (st.frame - c.frame > RECENT_SECONDS * FPS) break;
    if (c.teammate) continue;
    for (const cast of ["battle", "combo", "ultimate"] as const) {
      const shown = buttonSkills(ctx, c.operator, cast);
      const skill = shown.find((k) => k.skillId === c.skill);
      if (!skill) continue;
      const key = `${c.operator}:${c.skill}`;
      if (!out.has(key)) out.set(key, { operator: c.operator, cast, ...(shown.length > 1 ? { shows: skill.label ?? skill.skillId } : {}) });
    }
  }
  return [...out.values()];
}

/** The team's buttons that can start now, as steps a rule could press (`shows` where the operator's button shows more than one skill). */
export function startableSteps(ctx: TimelineContext, st: TimelineState): PolicyStep[] {
  const out: PolicyStep[] = [];
  for (const { operator } of ctx.scenario.team) {
    for (const cast of ["battle", "combo", "ultimate"] as const) {
      const shown = buttonSkills(ctx, operator, cast);
      if (shown.length === 0) continue;
      const skill = buttonSkill(ctx, st, operator, cast, st.frame);
      if (skill === null || !startsNow(ctx, st, { operator, skill })) continue;
      const label = shown.find((k) => k.skillId === skill)?.label ?? skill;
      out.push({ operator, cast, ...(shown.length > 1 ? { shows: label } : {}) });
    }
  }
  return out;
}

/**
 * What a state holds in numbers, for the question which cue is missing (docs/design/rules.md round 85): each operator's
 * energy (percent), team SP, the Stagger bar (percent), the enemy's stacks, and the seconds left on each kit buff, status
 * and combo or ultimate cooldown. The buffs' and statuses' times are what no cue says.
 */
export function hiddenFeatures(ctx: TimelineContext, st: TimelineState): Record<string, number> {
  const f = st.frame;
  const out: Record<string, number> = {};
  const left = (until: number) => Math.max(0, Math.min(60, (until - f) / FPS));
  out["sp"] = spAt(st, f);
  out["stagger %"] = isStaggered(st, f) ? 100 : (100 * (maxPoise(ctx) - st.stagger.poise)) / Math.max(1, maxPoise(ctx));
  out["Vulnerable stacks"] = st.enemy.vulnerable && st.enemy.vulnerable.expiresAt > f ? st.enemy.vulnerable.stacks : 0;
  if (st.enemy.infliction && st.enemy.infliction.expiresAt > f) out[`infliction ${st.enemy.infliction.element}`] = st.enemy.infliction.stacks;
  for (const s of [...st.enemy.statuses, ...st.enemy.physical]) if (s.expiresAt > f) out[`left: ${s.status}`] = left(s.expiresAt);
  for (const { operator } of ctx.scenario.team) {
    out[`energy % ${operator}`] = (100 * (st.energy[operator] ?? 0)) / Math.max(1, maxEnergy(ctx, operator));
    for (const [stack, n] of Object.entries(st.stacks[operator] ?? {})) out[`stack ${operator}:${stack}`] = n;
    const combo = buttonSkill(ctx, st, operator, "combo", f);
    if (combo !== null) out[`cooldown combo ${operator}`] = left(st.readyAt[combo] ?? 0);
  }
  for (const b of st.buffs) if (activeAt(b, f)) out[`left: ${b.owner}:${b.id}`] = Math.max(out[`left: ${b.owner}:${b.id}`] ?? 0, left(b.expiresAt));
  return out;
}

/** The hits' damage up to each of the frames (ascending), from after `from`. */
function damageBy(hits: readonly LandedHit[], from: number, frames: readonly number[]): number[] {
  const out = frames.map(() => 0);
  const last = frames.at(-1) ?? from;
  for (let i = hits.length - 1; i >= 0; i--) {
    const h = hits[i] as LandedHit;
    if (h.frame <= from) break;
    if (h.frame > last) continue;
    for (let j = frames.length - 1; j >= 0 && h.frame <= (frames[j] as number); j--) out[j] = (out[j] as number) + h.exact;
  }
  return out;
}

/** Plays the list (playRules with these options, the run unchanged) and keeps its decisions. */
export function traceList(data: GameData, scenario: Omit<TimelineScenario, "rotation">, list: RuleList, options: PolicyOptions, t: TraceOptions = {}): TracedRun {
  const decisions: Decision[] = [];
  const cues = t.cues ?? [];
  const before = t.before ?? Infinity;
  let at: Omit<Decision, "rule"> | null = null;
  let nextSample = 0;
  let final: { readonly hits: readonly LandedHit[] } = { hits: [] };
  let fired = false;
  const flush = () => {
    // The last visited moment without a firing: kept when a sample is due.
    if (at && !fired && t.sampleEvery && at.frame >= nextSample) {
      decisions.push({ ...at, rule: null });
      nextSample = at.frame + t.sampleEvery;
    }
  };
  const run = playRules(data, scenario, list, {
    ...options,
    observer: {
      visit: (v) => {
        flush();
        fired = false;
        at = null;
        if (v.frame >= before) return;
        const fork = v.take();
        // Nothing is a decision before the opener is over or while a rule's sequence is playing.
        if (fork.openerEnd < 0 || fork.queue.length > 0) return;
        let made: Omit<Decision, "rule" | "frame" | "fork"> | null = null;
        const look = () => (made ??= { startable: startableSteps(v.ctx, v.st), recent: recentSteps(v.ctx, v.st), cues: cues.map(v.cueHolds), hidden: hiddenFeatures(v.ctx, v.st) });
        const later = { frame: v.frame, fork, get startable() { return look().startable; }, get recent() { return look().recent; }, get cues() { return look().cues; }, get hidden() { return look().hidden; } };
        at = later;
      },
      press: (_a, frame, _step, rule, p) => {
        // The first firing at a visited frame is its decision (the frame's other presses follow from it).
        if (!p.starts || fired || at === null || at.frame !== frame) return;
        fired = true;
        decisions.push({ ...at, rule });
      },
      end: (_ctx, st) => (final = { hits: landedHits(st) }),
    },
  });
  const cum: { frame: number; sum: number }[] = [];
  let sum = 0;
  for (const h of final.hits) {
    sum += h.exact;
    cum.push({ frame: h.frame, sum });
  }
  const damageAt = (frame: number): number => {
    let lo = 0;
    let hi = cum.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if ((cum[mid] as { frame: number }).frame <= frame) lo = mid + 1;
      else hi = mid;
    }
    return lo === 0 ? 0 : (cum[lo - 1] as { sum: number }).sum;
  };
  return { run, decisions, damageAt };
}

/** Another decision than the list's at a moment: presses made there first, and rules kept from firing for a while. */
export interface Deviation {
  /** Pressed there, in order (each as soon as it can start), before any rule fires. */
  readonly press?: readonly PolicyStep[];
  /** Rules (by index) that don't fire for so many frames from the moment. */
  readonly hold?: readonly { readonly rule: number; readonly frames: number }[];
  /**
   * A fixed rotation played from there, each action at its frame (treeBranch's: absolute frames), the list going on
   * after its last action. On another future than the tree saw an action that can't start at its frame starts as soon
   * as it can within a second, else is left out.
   */
  readonly rotation?: readonly RotationAction[];
}

/**
 * What the tree plays from a decision (planning/search.ts's beam over exact timelines, on the traced run's own future,
 * its crits and enemy attacks seen): the actions of its best rotation over `seconds`, after the run's own up to the
 * decision's frame.
 */
export function treeBranch(data: GameData, scenario: Omit<TimelineScenario, "rotation">, run: PolicyRun, frame: number, seconds: number, options: SearchOptions = {}): readonly RotationAction[] {
  const prefix = run.rotation.filter((a) => (a.at as number) < frame);
  const r = searchRotation(data, { ...scenario, durationFrames: frame + Math.round(seconds * FPS) }, { beamWidth: 6, seeds: 1, runs: 0, maxExpansions: 1500, ...options }, { prefix, fromFrame: frame, hitsFrom: frame });
  return r.rotation.slice(prefix.length);
}

/** What sampleDeviations plays at each decision, and how many. */
export interface SampleOptions {
  /** Seconds a rule that fired is held (default 10: beside it, 2 and 5 s ranked the edits no better, round 85). */
  readonly holds?: readonly number[];
  /** Seconds after the moment the gain is read at, their mean taken (default 20, 30, 45: a taper, less of the last seconds' noise; to 60 s ranked no better for a third more CPU). */
  readonly horizons?: readonly number[];
  /** Seconds between the moments sampled where no rule fired (default 6). */
  readonly sample?: number;
  /** At most so many firings of one rule a fight, evenly thinned (default 12), each standing for its share. */
  readonly perRule?: number;
}

export const SAMPLE_DEFAULTS: Required<SampleOptions> = { holds: [10], horizons: [20, 30, 45], sample: 6, perRule: 12 };

/** The deviations tried at a decision: the rule that fired held, and each button that could start pressed first (but the rule's own). */
export function deviationsAt(list: RuleList, d: Pick<Decision, "rule" | "startable">, holds: readonly number[]): { readonly hold?: number; readonly press?: PolicyStep; readonly dev: Deviation }[] {
  const own = d.rule === null ? undefined : stepsOf(list.rules[d.rule] as RuleList["rules"][number])[0];
  return [
    ...(d.rule === null ? [] : holds.map((hold) => ({ hold, dev: { hold: [{ rule: d.rule as number, frames: Math.round(hold * FPS) }] } }))),
    ...d.startable.filter((s) => !(own && own.operator === s.operator && own.cast === s.cast)).map((press) => ({ press, dev: { press: [press] } })),
  ];
}

/**
 * One fight of the list and what other decisions along it gain, as proposeRules reads them: each on the fight's own
 * future (one draw a moment: an edit is judged over many moments by what a player sees there, never picked per moment,
 * so the future isn't seen by the choice).
 */
export function sampleDeviations(data: GameData, scenario: Omit<TimelineScenario, "rotation">, list: RuleList, options: PolicyOptions, cues: readonly PolicyCue[], fight: string, o: SampleOptions = {}): { readonly samples: readonly DeviationSample[]; readonly rollouts: number } {
  const s = { ...SAMPLE_DEFAULTS, ...o };
  const frames = s.horizons.map((h) => Math.round(h * FPS));
  const t = traceList(data, scenario, list, options, { cues, sampleEvery: Math.round(s.sample * FPS), before: scenario.durationFrames - (frames.at(-1) as number) });
  const whole = t.run.total;
  const of = new Map<number | null, number>();
  for (const d of t.decisions) of.set(d.rule, (of.get(d.rule) ?? 0) + 1);
  const nth = new Map<number | null, number>();
  const samples: DeviationSample[] = [];
  let rollouts = 0;
  for (const d of t.decisions) {
    const i = nth.get(d.rule) ?? 0;
    nth.set(d.rule, i + 1);
    const n = of.get(d.rule) as number;
    const keep = d.rule === null ? n : Math.min(n, s.perRule);
    // The i-th of n is kept when it crosses a multiple of n / keep.
    if (Math.floor(((i + 1) * keep) / n) === Math.floor((i * keep) / n)) continue;
    const base = frames.map((h) => t.damageAt(d.frame + h) - t.damageAt(d.frame));
    for (const { dev, ...what } of deviationsAt(list, d, s.holds)) {
      rollouts++;
      const r = rollout(data, scenario, list, options, d.fork, dev, frames);
      const gain = r.reduce((a, x, j) => a + x - (base[j] as number), 0) / frames.length / whole;
      samples.push({ fight, frame: d.frame, rule: d.rule, cues: d.cues, recent: d.recent, ...what, gain, weight: n / keep });
    }
  }
  return { samples, rollouts };
}

/** The fork with a deviation's presses queued and its rules held (its `rotation` isn't played here: rollout). */
export function deviate(fork: PolicyFork, dev: Deviation | null): PolicyFork {
  if (!dev?.press?.length && !dev?.hold?.length) return fork;
  const held = fork.strikesSince.map((_, i) => Math.max(fork.heldUntil?.[i] ?? 0, ...(dev.hold ?? []).filter((h) => h.rule === i).map((h) => fork.frame + h.frames)));
  return {
    ...fork,
    queue: [...(dev.press ?? []).map((step) => ({ step, rule: null, since: fork.frame })), ...fork.queue],
    ...(dev.hold?.length ? { heldUntil: held } : {}),
  };
}

/**
 * Goes on from a decision with a deviation (none: the list itself): the damage landed after the decision's frame up to
 * each of `horizons` (frames after it, ascending). `seed`: the run's own (the same future as the traced run's), or
 * another (`fresh`: the reaction delays, the crits and the enemy's later attacks drawn from it; what the state has
 * already scheduled stays).
 */
export function rollout(data: GameData, scenario: Omit<TimelineScenario, "rotation">, list: RuleList, options: PolicyOptions, fork: PolicyFork, dev: Deviation | null, horizons: readonly number[], fresh?: number): number[] {
  const seeded = fresh === undefined ? scenario : { ...scenario, options: { ...scenario.options, seed: fresh } };
  let st: TimelineState = fresh === undefined ? fork.st : { ...fork.st, rng: {} };
  if (dev?.rotation?.length) {
    const ctx = createContext(data, { ...seeded, rotation: [] });
    for (const a of dev.rotation) {
      const s = earliestStart(ctx, st, a);
      if (!("error" in s) && s.frame <= (a.at as number) + FPS) st = apply(ctx, st, { ...a, at: s.frame });
    }
  }
  const from = deviate({ ...fork, frame: st.frame, st }, dev);
  const frames = horizons.map((h) => fork.frame + h);
  let out: number[] = frames.map(() => 0);
  playRules(data, seeded, list, {
    ...options,
    ...(fresh === undefined ? {} : { seed: fresh }),
    from,
    until: frames.at(-1) as number,
    observer: { end: (_ctx, st) => (out = damageBy(landedHits(st), fork.frame, frames)) },
  });
  return out;
}
