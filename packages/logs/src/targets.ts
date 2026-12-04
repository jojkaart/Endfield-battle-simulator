// Per-target state for a fight against several targets under one enemy id (the fixture's severalTargets), on the log
// check's side only (engine assumption several-targets `targets`; docs/design/data.md "Several targets"): the
// simulation and the replay keep one enemy, and this module says which target each logged hit is on and which of the
// replay's enemy-side instances each target carries, so the check reads a hit with its own target's debuffs. The log
// has no target per hit and lists every target's debuffs under the one id (7b54: two slugs' hits under one listing,
// ×1.198 apart), so the hits' values are the evidence, as they are for a crit the log leaves out: a target's state is
// read from its hits and then held to (an instance it got is kept to its expiry, one it was read without is never
// had later), a kill ends its target only. enginecheck.ts fightTargets builds the inputs (each hit's primary reading)
// and memoizes the assignment per replay; readingBasis drops a hit's units its target lacks, fightTotals counts a
// landing once per target, replayrun.ts and buffreplay.ts read the replay's side (kill gaps with targets left, no
// purge at a kill). The placement (logcasts.ts placeWith) reads batchTargets for which logged hits of a batch are one
// landing's twins; the assignment takes those as one landing reaching each of its targets once.

import { allActions, FPS, readingOf, type KitHit, type LandedHit, type LandingTarget, type Modifier, type OperatorKit, type TimelineState } from "@efsim/engine";
import { NUMBER_SHIELD_ENEMIES } from "@efsim/data";
import type { LogCast, LogFixture, LogHit } from "./zmdlogs.ts";
import type { PurgeSpare } from "./holdinputs.ts";

/** Targets alive at once where the fixture doesn't say (severalTargets.atOnce): two, the least that is several. */
export const DEFAULT_AT_ONCE = 2;
/** The most subsets of a hit's open units tried (2^6); past it, none and each one alone. */
const MAX_OPEN_SUBSETS = 64;

/** Whether the check reads the fixture per target: it is marked severalTargets and several-targets reads `targets` (or a variant of it). */
export function readsTargets(fx: Pick<LogFixture, "severalTargets">, assume: Readonly<Record<string, string>> | undefined): boolean {
  return fx.severalTargets !== undefined && readingOf(assume, "several-targets") !== "one";
}

/** Whether the totals count a landing once per target its logged hits are on (several-targets `targets`, not `targets-once`). */
export function landingPerTarget(fx: Pick<LogFixture, "severalTargets">, assume: Readonly<Record<string, string>> | undefined): boolean {
  return readsTargets(fx, assume) && readingOf(assume, "several-targets") !== "targets-once";
}

/**
 * Whether the totals count a landing for a twin on another target whose value fits no target's state (several-targets
 * `targets` since round 37; not `targets-gated`, the default until then): the landing reached that target, and its
 * reading there is the replay's estimate of what it dealt, however that target's state differs (aff7 22.47 s and 9c6e
 * 94.32 s: Typhoeus's burst on the second enemy ×1.17 and ×1.30 below the reading, a debuff or the infliction it
 * consumed on the first enemy only; f574 20.70 s, Chen Qianyu's battle skill on three slugs, each its own state).
 */
export function landingPerTargetUngated(fx: Pick<LogFixture, "severalTargets">, assume: Readonly<Record<string, string>> | undefined): boolean {
  return landingPerTarget(fx, assume) && readingOf(assume, "several-targets") !== "targets-gated";
}

/** Whether the replay keeps the enemy's statuses per target (target-statuses `per-target`, in a fight read per target): a second pass (logcheck.ts logBuffReplay). */
export function statusesPerTarget(fx: Pick<LogFixture, "severalTargets">, assume: Readonly<Record<string, string>> | undefined): boolean {
  return readsTargets(fx, assume) && readingOf(assume, "target-statuses") === "per-target";
}

/**
 * What the second replay of a fight read per target takes from the first one's assignment (target-statuses
 * `per-target`; enginecheck.ts replayTargets builds it): each kit-hit landing's targets (TimelineScenario
 * .landingTargets: its logged hits' targets, its own hit's first), each logged kill's target (a death of that target:
 * targetDeaths), and the assignment itself, which the check keeps (the replay's target ids are its).
 */
export interface ReplayTargets {
  readonly landings: readonly LandingTarget[];
  readonly kills: ReadonlyMap<LogHit, number>;
  readonly assignment: TargetAssignment;
}

/** Whether a kill gap with targets left keeps the replay's enemy there (several-targets `targets`, not `targets-gaps-away`). */
export function keepsKillGaps(fx: Pick<LogFixture, "severalTargets">, assume: Readonly<Record<string, string>> | undefined): boolean {
  return readsTargets(fx, assume) && readingOf(assume, "several-targets") !== "targets-gaps-away";
}

/** How far apart (of the larger) two values of one target's alike landings at one ms may be (the log rounds each hit; at least 1). */
const SAME_TARGET_VALUE = 0.002;
/** How far (×, either way) a crit's value over a non-crit's on one target may be from the operator's crit factor. */
const SAME_TARGET_CRIT = 1.02;

/** A logged hit of a batch (one operator's key at one ms), as batchTargets reads it: its value (uncapped where capped) and crit. */
export interface BatchHit {
  readonly value: number;
  readonly crit: boolean | null;
}

/**
 * Whether two logged hits of landings alike in multiplier, at one ms, can be on one target by their values: one target's
 * state is one at one ms, so two non-crits (or two crits) on it have one value, a crit and a non-crit values the
 * operator's crit factor apart (the crit's the larger); a hit of unknown crit either.
 */
export function oneTargetByValue(a: BatchHit, b: BatchHit, critFactor: number): boolean {
  const [lo, hi] = a.value <= b.value ? [a, b] : [b, a];
  const equal = hi.value - lo.value <= Math.max(1, SAME_TARGET_VALUE * hi.value);
  const crit = lo.value > 0 && Math.abs(Math.log(hi.value / lo.value / critFactor)) <= Math.log(SAME_TARGET_CRIT);
  if (a.crit !== null && b.crit !== null) return a.crit === b.crit ? equal : crit && hi.crit === true;
  // One of unknown crit: the same state as the other, or the crit of it (the higher one the crit, unless it is the known non-crit).
  return equal || (crit && hi.crit !== false && lo.crit !== true);
}

/**
 * How many targets a batch of one operator's key at one ms stands on (the placement's twins, logcasts.ts placeWith: in a
 * fight against several targets, ZMDLogs logs each landing once per target it reached, the landings of a stop's batch
 * one after another, each with its targets in one order, 7b54 15.60 s: 6040 6569 6040 9853* … = 4 slashes × 2 slugs).
 * The batch is then `targets` hits per landing: hit i and hit i + targets of one target (oneTargetByValue) for every
 * i. `before`: the count an earlier batch of the cast's key read from its values (≥ 2); where it (or the batch's size,
 * if fewer) fits, it holds (a fewer-target batch of equal values: 7b54 47.62 s, two slugs alike in debuffs after three).
 * Else the least count that fits with each target's hits compared at least once (the batch at least two landings
 * long: `values` where above 1), up to atOnce; none fitting, one (`none fits`). A batch of a landing's length alone
 * says nothing by itself: two hits of differing values may be one target's two landings with a debuff between
 * (9c6e 76.36 s: Ardelia's attack 3, 224 and 259, then 259 and a crit 389), so it is one target unless `before` says.
 */
export function batchTargets(hits: readonly BatchHit[], critFactor: number, atOnce: number, before?: number): { readonly targets: number; readonly by: "values" | "before" | "one" | "none fits" } {
  const fits = (k: number) => hits.every((h, i) => i + k >= hits.length || oneTargetByValue(h, hits[i + k] as BatchHit, critFactor));
  if (before !== undefined && before >= 2) {
    const k = Math.min(before, hits.length);
    if (k >= 2 && fits(k)) return { targets: k, by: "before" };
  }
  for (let k = 1; k <= Math.min(atOnce, Math.floor(hits.length / 2)); k++) if (fits(k)) return { targets: k, by: k === 1 ? "one" : "values" };
  return { targets: 1, by: "none fits" };
}

/** How long before a death move's logged landing a logged kill may be and be its death (ms): 6339's and 7b54's come 0.23–0.54 s after one. */
export const MOVE_AFTER_KILL_MS = 1000;

/** A logged landing of a kit trigger's hit on a target's death (TriggerOn `targetDeath`), and the death the replay makes for it. */
export interface DeathMove {
  readonly operator: string;
  readonly trigger: string;
  /** The kit hit's id (its `hits` action's). */
  readonly hitId: string;
  readonly hit: LogHit;
  /** The logged landing's frame, where the replay pins the trigger's landing (engine targetDies `landings`). */
  readonly landing: number;
  /**
   * The death's frame: the logged kill's (a capped hit within MOVE_AFTER_KILL_MS before the landing, and at least the
   * trigger's lead before it: the projectile's travel between, which the data doesn't give), else the landing's less
   * the lead (the trigger's delay and the hit's kit frame).
   */
  readonly frame: number;
  /** The logged kill it follows, if any. */
  readonly kill?: LogHit;
}

/** The hits of a kit's targetDeath triggers, each with its trigger and the frames from the death to its landing. */
function deathHits(kit: OperatorKit): { readonly trigger: string; readonly hit: KitHit; readonly lead: number }[] {
  return kit.triggers.flatMap((t) =>
    t.on.event !== "targetDeath" ? [] : allActions(t.do).flatMap((a) => (a.kind === "hits" ? a.hits.map((hit) => ({ trigger: t.id, hit, lead: (t.delay ?? 0) + Math.min(...(hit.frames ?? [0])) })) : [])),
  );
}

/**
 * The deaths the log shows by what a kit does at them: each logged landing of a targetDeath trigger's hit (its key, its
 * operator) is one, at the logged kill before it (DeathMove.frame) or `lead` frames before it (deathHits); the replay
 * pins the landing at its logged frame. Camille's Vesperwings moving to the next target
 * (vesperwings_move: normal_skill_abilityrange, the battle skill's damage, Heat and debuff on the next slug): 6339 at
 * 19.68, 20.60, 24.56, 29.67 and 32.16 s, 7b54 at 16.59 s; five of the six 0.23–0.54 s after a logged kill (the
 * projectile's travel, which the data doesn't give), 6339's 19.68 s after none (all eight slugs' kills are logged:
 * what ended its target there, a burrow?, is open). A move onto a shielded slug deals 0 and isn't logged, so it isn't
 * read here (7b54's normal_skill event at 19.90 s, 0.31 s after the 19.59 s kill, with no hit).
 */
export function deathMoves(fx: Pick<LogFixture, "hits">, kits: readonly OperatorKit[]): DeathMove[] {
  const out: DeathMove[] = [];
  const frameOf = (ms: number) => Math.round((ms * FPS) / 1000);
  for (const kit of kits) {
    for (const d of deathHits(kit)) {
      for (const h of fx.hits) {
        if (h.operator !== kit.operator || !d.hit.events.includes(h.event)) continue;
        const landing = frameOf(h.t);
        const latest = Math.max(0, landing - d.lead);
        const kill = fx.hits.filter((k) => killed(k) && k.t >= h.t - MOVE_AFTER_KILL_MS && frameOf(k.t) <= latest).at(-1);
        out.push({ operator: kit.operator, trigger: d.trigger, hitId: d.hit.id, hit: h, landing, frame: kill ? frameOf(kill.t) : latest, ...(kill ? { kill } : {}) });
      }
    }
  }
  return out.sort((a, b) => a.frame - b.frame);
}

/** A target's death the replay makes (replayrun.ts, engine targetDies), with the triggers that don't run at it. */
export interface TargetDeath {
  readonly frame: number;
  /** For a trace: the logged kill or move it stands for. */
  readonly why: string;
  /** The death moves landing from it (their logged landings pinned). */
  readonly moves: readonly DeathMove[];
  /** Kit triggers (`owner:triggerId`) that don't run at it (TargetDeathOptions.except). */
  readonly except: ReadonlySet<string>;
  /** The dead target's statuses end with it (target-deaths `statuses`). */
  readonly endsStatuses: boolean;
  /**
   * With the statuses per target (target-statuses `per-target`, ReplayTargets.kills): the target that dies (engine
   * TargetDeathOptions.target: its triggers run on its statuses, which then end). Two kills at one ms are two deaths
   * at one frame, the second running no trigger that lands a hit.
   */
  readonly target?: number;
}

/**
 * The deaths the replay makes (replay assumption target-deaths). `moves` (or a fight not read per target): one at each
 * death move (deathMoves), as the replay made them from 2026-11-27. `kills` and `statuses`, in a fight read per target
 * (readsTargets): one at each logged kill before the log's last ms (two kills at one ms one death: the replay's one
 * enemy), and one at each move no kill is the death of (6339 19.68 s), every kit's targetDeath triggers running there
 * (Laevatain's passive_enemy absorbing the dead target's Heat as Melting Flame), but an operator whose trigger lands a
 * hit (Camille's move) runs its targetDeath triggers only at the deaths its landing is logged from: elsewhere its
 * listener was on another target, or it moved onto a shielded slug, which deals 0 and isn't logged. `statuses`: the dead
 * target's statuses end with it (6339: each Vesperwings move put Heat on a fresh slug, the replay's one enemy holding
 * the dead one's and bursting at 21.60, 25.57 and 33.17 s, which the log never shows).
 */
export function targetDeaths(fx: Pick<LogFixture, "hits" | "severalTargets">, kits: readonly OperatorKit[], assume: Readonly<Record<string, string>> | undefined, killTargets?: ReadonlyMap<LogHit, number>): TargetDeath[] {
  const moves = deathMoves(fx, kits);
  const moveWhy = (m: DeathMove) => `${m.trigger}: its landing logged at ${(m.hit.t / 1000).toFixed(2)} s${m.kill ? `, after the kill at ${(m.kill.t / 1000).toFixed(2)} s` : ""}`;
  const reading = readingOf(assume, "target-deaths");
  if (reading === "moves" || !readsTargets(fx, assume)) return moves.map((m) => ({ frame: m.frame, why: moveWhy(m), moves: moves.filter((x) => x.frame === m.frame), except: new Set<string>(), endsStatuses: false }));
  const frameOf = (ms: number) => Math.round((ms * FPS) / 1000);
  const lastMs = Math.max(...fx.hits.map((h) => h.t));
  const kills = new Map<number, LogHit>();
  for (const h of fx.hits) if (killed(h) && h.t < lastMs && !kills.has(frameOf(h.t))) kills.set(frameOf(h.t), h);
  const frames = [...new Set([...kills.keys(), ...moves.map((m) => m.frame)])].sort((a, b) => a - b);
  // The operators whose targetDeath triggers land a hit, and those triggers' keys.
  const movers = new Map<string, string[]>();
  for (const kit of kits) if (deathHits(kit).length) movers.set(kit.operator, kit.triggers.filter((t) => t.on.event === "targetDeath").map((t) => `${kit.operator}:${t.id}`));
  const allMovers = new Set([...movers.values()].flat());
  return frames.flatMap((frame): TargetDeath[] => {
    const here = moves.filter((m) => m.frame === frame);
    const except = new Set([...movers].flatMap(([op, keys]) => (here.some((m) => m.operator === op) ? [] : keys)));
    const kill = kills.get(frame);
    const why = [...(kill ? [`the kill at ${(kill.t / 1000).toFixed(2)} s`] : []), ...here.map(moveWhy)].join("; ");
    const death: TargetDeath = { frame, why, moves: here, except, endsStatuses: reading === "statuses" };
    // With the statuses per target: one death per target killed at this frame (its target), the moves at the last.
    const dead = killTargets ? [...new Set(fx.hits.filter((h) => killed(h) && h.t < lastMs && frameOf(h.t) === frame).flatMap((h) => (killTargets.has(h) ? [killTargets.get(h) as number] : [])))] : [];
    if (dead.length === 0) return [death];
    return dead.map((target, i) => (i === dead.length - 1 ? { ...death, target } : { ...death, moves: [], except: new Set([...except, ...allMovers]), target }));
  });
}

/**
 * Whether a logged cast event is the log's record of a death move (deathMoves), not a press: at the ms (±1) of one of
 * its operator's moves whose key is the event's skill id with a suffix (the entity's CastSkill logged under the skill:
 * ZMDLogs logs a normal_skill event at four of Camille's six moves, 6339 19.68, 24.55, 29.67 s and 7b54 16.59 s; none
 * of the battle skill's own landings, 0.5–1.0 s after their press, is logged at its event). Made as presses, each gave
 * a replay-only battle-skill landing 0.4 s on (6339 20.10, 24.97, 30.07 s) standing in for the move.
 */
export function moveEvent(moves: readonly DeathMove[], lc: Pick<LogCast, "operator" | "skill" | "t">): DeathMove | undefined {
  return moves.find((m) => m.operator === lc.operator && Math.abs(m.hit.t - lc.t) <= 1 && m.hit.event.startsWith(`${lc.skill}_`));
}

/** The enemy statuses whose modifiers sit on a target (engine status.ts statusModifiers' sources), by kind. */
const STATUS_SOURCE = /^(Corrosion|Electrification|Breach) level /;

/** Whether a modifier is an enemy status's (statusModifiers': Corrosion, Electrification, Breach), not a kit buff's. */
export function isStatusModifier(m: Modifier): boolean {
  return !m.kitBuff && STATUS_SOURCE.test(m.source);
}

/**
 * A modifier's enemy-side unit, or null: a kit buff the team's kits put on the enemy (`owner:id`, its def's target
 * "enemy": Camille's Vesperwings, Si's Jade Vessel, Arcane's Doubles Susceptibility), or an enemy status
 * (`status:corrosion`, `status:electrification`, `status:breach`). The unit is on or off a target whole, its layers
 * and level the replay's.
 */
export function enemyUnit(m: Modifier, enemyKitBuffs: ReadonlySet<string>): string | null {
  if (m.kitBuff) {
    const k = `${m.kitBuff.owner}:${m.kitBuff.id}`;
    return enemyKitBuffs.has(k) ? k : null;
  }
  const s = STATUS_SOURCE.exec(m.source);
  return s ? `status:${(s[1] as string).toLowerCase()}` : null;
}

/**
 * An enemy-side unit of a hit's reading as the replay has it at the landing: its latest live instance's start and its
 * latest end (frames). The latest, not the earliest (until round 34): a target read without an earlier instance (its
 * application went to another target) may have a newer one, which the earliest's start hid as decided off. 9c6e:
 * Arcane's 58.90 s Nature burst (on the slug killed at 63.34 s) made Detonation Unit's Arts DMG Taken from 58.97 to
 * 80.20 s in the first replay; the 70–77 s slugs' hits read without it decided it off on both, so her 77.46 s bursts
 * and Ardelia's 78.46 s sheep, ×1.225 with the 76.53 s instance, fitted no target, went to the one hit last, and the
 * slug killed at 63.34 s was read as two targets (its hits sum to one HP only together: scripts/probes/targets/target-hp.ts).
 */
export interface TargetUnit {
  readonly key: string;
  readonly appliedAt: number;
  readonly expiresAt: number;
}

/** The units of `keys` in the replay's state at a frame (the instances live there; a key without one is taken as applied at the frame). */
export function unitsAt(st: TimelineState | null, frame: number, keys: readonly string[]): TargetUnit[] {
  return keys.map((key) => {
    const live = key.startsWith("status:")
      ? [...(st?.enemy.statuses ?? []), ...(st?.enemy.physical ?? [])].filter((x) => x.status === key.slice("status:".length) && x.expiresAt > frame)
      : (st?.buffs ?? []).filter((x) => x.target === "enemy" && `${x.owner}:${x.id}` === key && x.expiresAt > frame);
    return { key, appliedAt: Math.min(frame, live.length ? Math.max(...live.map((x) => x.appliedAt)) : frame), expiresAt: Math.max(frame + 1, ...live.map((x) => x.expiresAt)) };
  });
}

/** What the assignment reads of one logged hit. */
export interface TargetHitInput {
  readonly hit: LogHit;
  /** Its landing in the replay (twins: two logged hits it stands for at one ms are on two targets), or null: none. */
  readonly landing: LandedHit | null;
  /** Its frame (the landing's, else the logged ms's). */
  readonly frame: number;
  readonly units: readonly TargetUnit[];
  /**
   * Whether its primary reading without these units' modifiers fits its value (±1; the uncapped value where capped), on
   * target `target` (the second replay of the statuses per target reads each candidate at its own statuses).
   */
  readonly fits: (drop: ReadonlySet<string>, target: number) => boolean;
}

/** A logged hit's target: its index (in order of first hit), the units its reading leaves out, and how it was chosen. */
export interface HitTarget {
  readonly target: number;
  readonly drop: ReadonlySet<string>;
  /**
   * `fits`: its value fits this target's state (an open unit decided by it, or none); `none fits`: no alive target's
   * state fits it, so it is on the one hit last, read with what that target is known to lack.
   */
  readonly how: "fits" | "none fits";
  /** It killed its target (a capped hit). */
  readonly kills: boolean;
  /**
   * The target the assignment put it on before appliedHitTargets moved it here (its landing applied an enemy-side kit
   * buff the later hits show this target had): a record only, `zmdlogs targets` and `hits --targets` print it (round
   * 35, the backlog-after-round-34 point 3: what the applier rule moved took an env-gated stderr line inside it).
   */
  readonly applied?: { readonly from: number };
}

export interface TargetAssignment {
  readonly of: ReadonlyMap<LogHit, HitTarget>;
  /** How many targets the fight's hits were put on. */
  readonly count: number;
}

interface Target {
  readonly id: number;
  alive: boolean;
  last: number;
  /** Per unit, the latest instance it got and the frame its hit decided it. */
  readonly got: Map<string, { appliedAt: number; expiresAt: number; at: number }>;
  /** Per unit, the instances (appliedAt) a hit read it without, and the frame of that hit. */
  readonly missed: Map<string, Map<number, number>>;
  /** Every instance a hit decided it got (`key@appliedAt`), with that hit's frame (appliedHitTargets). */
  readonly had: Map<string, number>;
}

const killed = (h: LogHit) => h.uncapped !== undefined && h.uncapped !== null && h.uncapped > h.value;

/**
 * How assignTargets numbers and pins targets. `fixed`: each hit's target given (the first assignment's). `ids`:
 * `order` (the default), a new target numbered in order of first hit; `landings` (the second replay of the statuses
 * per target, whose landings carry the first assignment's target ids: LandedHit.target and otherTargets), a new target
 * one of the targets its first hit's landing reached that no target has yet (the first that fits, in the landing's
 * order), else an id past every one a landing names: the second assignment's ids are then the replay's, which
 * enginecheck.ts atItsTarget reads a candidate's statuses at (7b54: numbered in order, 147 of 210 hits with both had a
 * target their landing wasn't on, read at another slug's statuses).
 */
export interface AssignOptions {
  readonly fixed?: ReadonlyMap<LogHit, number>;
  readonly ids?: "order" | "landings";
}

/** The targets a landing reached in a replay with the statuses per target (its own first), or none. */
export function landingIds(l: Pick<LandedHit, "target" | "otherTargets"> | null): number[] {
  if (!l || l.target === undefined) return [];
  return [l.target, ...(l.otherTargets ?? []).map((x) => x.target).filter((t) => t !== l.target)];
}

/**
 * Each logged hit's target, in time order. Two logged hits one landing stands for at one ms are on two targets while
 * there are targets for both (one landing reaches each target once); a capped hit kills its target. Otherwise a hit
 * goes to the alive target whose state its value fits: a unit its target got is on to its expiry, one its target was
 * read without (that instance) is off, an open one (an instance the target wasn't read under yet) may be either, and
 * the hit decides each open unit that is on in every fitting choice, or off in every one. The preference: a target
 * that fits with every open unit on, then one that fits by leaving some off, then a new target (while atOnce allows,
 * and with fromStart no more than atOnce in all); among equals the one hit last. Where nothing fits, the one hit last
 * (a new one if none is alive), read with what it is known to lack, decided by nothing. With `fixed` (the second replay
 * of the statuses per target: the first assignment's target of each hit, whose ids the replay's targets have), each hit
 * goes to that target, its units decided there as above, `none fits` where no choice of them fits. With ids `landings`
 * (the second replay's assignment, free), a new target takes the id of a target its landing reached in the replay
 * (AssignOptions.ids), so a candidate's id is the replay's target its statuses are read at. Then (not with `fixed`) a
 * hit that applied an enemy-side kit buff goes to the target that had it (appliedHitTargets).
 */
export function assignTargets(fx: Pick<LogFixture, "severalTargets">, inputs: readonly TargetHitInput[], opts: AssignOptions = {}): TargetAssignment {
  const { fixed, ids } = opts;
  const atOnce = fx.severalTargets?.atOnce ?? DEFAULT_AT_ONCE;
  const fromStart = fx.severalTargets?.fromStart === true;
  const targets: Target[] = [];
  const of = new Map<LogHit, HitTarget>();
  // The targets each landing's logged hits are on, per logged ms.
  const twins = new Map<LandedHit, Map<number, Set<number>>>();
  const order = inputs.map((x, i) => ({ x, i })).sort((a, b) => a.x.hit.t - b.x.hit.t || a.i - b.i);
  // With ids `landings`: past every id a landing names (the replay's targets), for a new target none of its landing's ids is free for.
  let unnamed = ids === "landings" ? Math.max(-1, ...inputs.flatMap((x) => landingIds(x.landing))) + 1 : 0;
  for (const { x } of order) {
    const { hit, landing, frame, units } = x;
    // A landing reaches each target once: its logged hits at other ms too (a twin the placement took a flush or a
    // projectile's flight later: logcasts.ts placeWith `later`; e2dbb1c97dd6 11.86 / 12.25 s, Typhoeus's Power Shot on
    // both Heavy Rams, both read on one).
    const used = landing ? new Set([...(twins.get(landing)?.values() ?? [])].flatMap((s) => [...s])) : new Set<number>();
    const alive = targets.filter((t) => t.alive).sort((a, b) => b.last - a.last);
    const canNew = alive.length < atOnce && (!fromStart || targets.length < atOnce);
    const pinned = fixed?.get(hit);
    const newTarget = (id: number): Target => ({ id, alive: true, last: -1, got: new Map(), missed: new Map(), had: new Map() });
    // A new target: in order of first hit; with ids `landings`, one per id of its landing's targets no target has yet
    // (each a candidate, read at that target's statuses), else an id no landing names (a target the replay never hit).
    const held = new Set(targets.map((t) => t.id));
    const named = ids === "landings" ? landingIds(landing).filter((id) => !held.has(id)) : [];
    const freshOnes = pinned !== undefined ? [newTarget(pinned)] : ids === "landings" ? (named.length ? named : [unnamed]).map(newTarget) : [newTarget(targets.length)];
    const fresh = freshOnes[0] as Target;
    const own = pinned !== undefined ? targets.find((t) => t.id === pinned) : undefined;
    const candidates = pinned !== undefined ? [own ?? fresh] : [...alive.filter((t) => !used.has(t.id)), ...(canNew ? freshOnes : [])];
    const state = (t: Target) => {
      const off: string[] = [];
      const open: string[] = [];
      for (const u of units) {
        const g = t.got.get(u.key);
        if (g && g.at < frame && (g.appliedAt === u.appliedAt || g.expiresAt > frame)) continue;
        const m = t.missed.get(u.key)?.get(u.appliedAt);
        if (m !== undefined && m < frame) off.push(u.key);
        else open.push(u.key);
      }
      return { off, open };
    };
    let chosen: { t: Target; drop: Set<string>; decided: Map<string, boolean>; cost: number } | null = null;
    for (const t of candidates) {
      const { off, open } = state(t);
      const masks = 1 << open.length <= MAX_OPEN_SUBSETS ? Array.from({ length: 1 << open.length }, (_, m) => m) : [0, ...open.map((_, i) => 1 << i)];
      const fitting = masks.map((m) => new Set([...off, ...open.filter((_, i) => m & (1 << i))])).filter((d) => x.fits(d, t.id)).sort((a, b) => a.size - b.size);
      const best = fitting[0];
      if (!best) continue;
      const decided = new Map<string, boolean>();
      for (const k of open) {
        const n = fitting.filter((d) => d.has(k)).length;
        if (n === 0) decided.set(k, true);
        else if (n === fitting.length) decided.set(k, false);
      }
      const cost = (freshOnes.includes(t) ? 2 : 0) + (best.size > off.length ? 1 : 0);
      if (!chosen || cost < chosen.cost) chosen = { t, drop: best, decided, cost };
    }
    let how: HitTarget["how"] = "fits";
    if (!chosen) {
      how = "none fits";
      const t = candidates.length === 1 && pinned !== undefined ? (candidates[0] as Target) : (alive.find((y) => !used.has(y.id)) ?? (canNew ? fresh : (alive[0] ?? fresh)));
      chosen = { t, drop: new Set(state(t).off), decided: new Map(), cost: Infinity };
    }
    const t = chosen.t;
    if (freshOnes.includes(t)) {
      targets.push(t);
      if (t.id === unnamed) unnamed++;
    }
    for (const u of units) {
      const d = chosen.decided.get(u.key);
      if (d === true) {
        const g = t.got.get(u.key);
        t.got.set(u.key, g && g.appliedAt === u.appliedAt ? { ...g, expiresAt: Math.max(g.expiresAt, u.expiresAt) } : { appliedAt: u.appliedAt, expiresAt: u.expiresAt, at: frame });
        if (!t.had.has(`${u.key}@${u.appliedAt}`)) t.had.set(`${u.key}@${u.appliedAt}`, frame);
      } else if (d === false) {
        const m = t.missed.get(u.key) ?? new Map<number, number>();
        if (!m.has(u.appliedAt)) m.set(u.appliedAt, frame);
        t.missed.set(u.key, m);
      }
    }
    t.last = frame;
    if (landing) {
      const byMs = twins.get(landing) ?? new Map<number, Set<number>>();
      byMs.set(hit.t, new Set([...(byMs.get(hit.t) ?? []), t.id]));
      twins.set(landing, byMs);
    }
    const kills = killed(hit);
    if (kills) t.alive = false;
    of.set(hit, { target: t.id, drop: chosen.drop, how, kills });
  }
  if (!fixed) appliedHitTargets(order.map((o) => o.x), of, targets);
  return { of, count: new Set(targets.map((t) => t.id)).size };
}

/** The most a target's first other logged hit may come after a buff's applying hit for that hit to move there (appliedHitTargets, ms). */
export const APPLIED_OPENS_MS = 1000;

/**
 * Round 35: a logged hit whose landing applied an enemy-side kit buff of its operator (an instance starting at the
 * landing's frame) goes to the target the later hits show had that instance, where the assignment (which reads hits
 * in time order, before the hits that decide whom the buff went to) put it on another: the buff is on the hit's own
 * target (Jade Vessel's DMG taken on the target of Si's Immobilization). Only where the evidence is one-sided: its own
 * target was read without that instance afterwards (Target.missed), exactly one other had it (Target.had), that other's
 * first logged hit comes after it within APPLIED_OPENS_MS (the target it opened), no other logged hit of its key shares
 * its ms (a hit on one target, not one of an area's: 9c6e's 57.96 s Arcane ultimate and her talent's Susceptibility,
 * moved without this, wrecked the next slug's HP sum), it isn't a kill nor a twin whose landing has a hit there, and its
 * value fits there as read. 7b54: Si's 29.50 s battle skill went to the slug hit last (T4) while its Jade Vessel
 * instance was read on the slug killed at 32.94 s (the slug of her Artful Intent: Si's death_linkline), so the second
 * replay put its Heat on T4; on its own slug Laevatain's 31.05 s Final Strike absorbs it as her fourth Melting Flame,
 * her 34.47 s battle skill is the empowered one and its 36.84 s extra hit (87,261) lands, log-only before.
 */
function appliedHitTargets(inputs: readonly TargetHitInput[], of: Map<LogHit, HitTarget>, targets: readonly Target[]): void {
  for (const x of inputs) {
    const at = of.get(x.hit);
    if (!x.landing || !at || at.kills) continue;
    const { frame, operator } = x.landing;
    const own = targets.find((t) => t.id === at.target);
    if (!own) continue;
    // The instances it started: a kit buff of its operator whose instance starts at its frame, decided on by a later hit.
    const started = (t: Target) => [...t.had].filter(([k, decidedAt]) => k.startsWith(`${operator}:`) && k.endsWith(`@${frame}`) && decidedAt > frame).map(([k]) => k.slice(0, k.lastIndexOf("@")));
    if (started(own).length) continue;
    const holders = targets.filter((t) => t !== own && started(t).length);
    const to = holders.length === 1 ? (holders[0] as Target) : undefined;
    if (!to || !started(to).some((k) => own.missed.get(k)?.has(frame))) continue;
    const firstThere = Math.min(...inputs.filter((y) => y !== x && of.get(y.hit)?.target === to.id).map((y) => y.hit.t));
    if (!(firstThere >= x.hit.t && firstThere - x.hit.t <= APPLIED_OPENS_MS)) continue;
    if (inputs.some((y) => y !== x && y.hit.t === x.hit.t && y.hit.operator === x.hit.operator && y.hit.event === x.hit.event)) continue;
    if (inputs.some((y) => y !== x && y.landing === x.landing && y.hit.t === x.hit.t && of.get(y.hit)?.target === to.id)) continue;
    if (!x.fits(at.drop, to.id)) continue;
    of.set(x.hit, { ...at, target: to.id, applied: { from: at.target } });
  }
}

/**
 * The target id the replay of a fight against number-shielded targets puts its shielded landings on (replay assumption
 * shielded-targets): past any the assignment numbers (a target per logged kill and per alive one, a few dozen at most).
 */
export const SHIELDED_TARGET = 1000;

/**
 * How the replay of this fight puts landings on a shielded target (replay assumption shielded-targets), or null: none.
 * Only a fight read per target with the statuses per target (statusesPerTarget), against an enemy whose shield takes
 * whole hits (@efsim/data NUMBER_SHIELD_ENEMIES: Hard 33's slugs).
 */
export function shieldedTargets(fx: Pick<LogFixture, "severalTargets" | "enemy">, assume: Readonly<Record<string, string>> | undefined): "casts" | "landings" | null {
  if (!statusesPerTarget(fx, assume) || !(fx.enemy.id in NUMBER_SHIELD_ENEMIES)) return null;
  const r = readingOf(assume, "shielded-targets");
  return r === "casts" || r === "landings" ? r : null;
}

/**
 * The landings of a replay of a fight against number-shielded targets that landed on a shielded target (replay
 * assumption shielded-targets), as TimelineScenario.landingTargets entries for the next replay (on SHIELDED_TARGET):
 * a shielded target's hit deals 0 and the log records only hits that deal damage, so a landing no logged hit stands
 * for may be on one, and nothing in the log tells it from a landing the game didn't make. `casts`: each kit landing of
 * a cast none of whose kit landings stands for a logged hit (`logged`), the log showing the cast only by its event or
 * its effects (7b54dc249bcd: Camille's and Si's battle skills at 2.67 and 2.90 s, before any logged hit; Laevatain's
 * combo pressed at 36.84 s, no hit of it while Arcane's land); `landings`: every kit landing no logged hit stands for.
 * Not a cast made from the listing alone (`inferred`: its effects were on the hit target). Its statuses there are its
 * own (an Arts Burst of two shielded landings' inflictions lands on it); its team-side effects stay. A landing whose
 * `if` reads its target's statuses may not land there at all (Laevatain's combo hit, Combustion or Corrosion on its
 * target: 7b54's 38.20 s), so the entries the replay was made with (`previous`) stay: else the next replay would put it
 * back on the target hit last, and the one after on the shielded target again.
 */
export function shieldedLandings(mode: "casts" | "landings", hits: readonly LandedHit[], logged: ReadonlySet<LandedHit>, inferred: { readonly has: (cast: number) => boolean }, previous: readonly LandingTarget[] = []): LandingTarget[] {
  const kit = hits.filter((l) => l.inputs?.kind === "hit" && l.exact > 0 && !(l.cast !== undefined && inferred.has(l.cast)));
  const shown = new Set(kit.filter((l) => logged.has(l) && l.cast !== undefined).map((l) => l.cast as number));
  const out: LandingTarget[] = previous.filter((e) => e.targets[0] === SHIELDED_TARGET);
  const have = new Set(out.map((e) => `${e.operator}|${e.event}|${e.frame}`));
  for (const l of kit) {
    if (logged.has(l)) continue;
    if (mode === "casts" && (l.cast === undefined || shown.has(l.cast))) continue;
    const event = l.inputs?.kind === "hit" ? l.inputs.hit.events[0] : undefined;
    if (event === undefined || have.has(`${l.operator}|${event}|${l.frame}`)) continue;
    have.add(`${l.operator}|${event}|${l.frame}`);
    out.push({ operator: l.operator, event, frame: l.frame, targets: [SHIELDED_TARGET] });
  }
  return out;
}

/**
 * Enemy-side kit buffs (`owner:id`) the game carries past their target's death, each with the data's evidence: in a
 * fight read per target, a purge at a logged kill (holdinputs.ts loggedPurges: the dead target's debuffs listed no more)
 * doesn't end them (carriedPastKill). A kit fact read only by the log check's replay (several targets die only there);
 * a second one would make it a kit field.
 */
export const CARRIED_PAST_DEATH: ReadonlyMap<string, string> = new Map([
  [
    "chr_0036_jsspsi:artful_intent",
    "BuffData buff_chr_0036_jsspsi_xianjing_inkhurteffect, abilityEvent 1 (owner's HP reaches 0): SaveBuffLifeTime, then (no Inksoul yet) an ink phantom spawned with that lifetime, her Inksoul's linkline on it and the battle skill's slot moved on (EntityBB_normal_skill_id 2): the Artful Intent runs on. pending/zmdlogs-63398339803e.json: her 4.53 s hit's slug killed at 10.35 s, her presses at 10.91, 14.67, 18.40 s and the Inksoul burst logged at 19.91 s on two slugs",
  ],
]);

/**
 * The purges' spare rule (holdinputs.ts purgedByLog's `spare`): an instance of a CARRIED_PAST_DEATH buff whose first
 * due purge is a logged kill's keeps its own end, in a fight read per target (readsTargets); undefined elsewhere (no
 * buff spared). A logged kill's purge frame is the one after a ms with a capped hit before the fight's last (as
 * loggedPurges and enginecheck.ts killPurges count frames). Round 27 (the shielded-slugs report point 2): it was a
 * before/after diff of the buff arrays (carriedPastKills, then), relying on purgedByLog mapping them one to one.
 */
export function carriedPastKill(fx: Pick<LogFixture, "severalTargets" | "hits">, assume: Readonly<Record<string, string>> | undefined, purges: readonly number[]): PurgeSpare | undefined {
  if (!readsTargets(fx, assume) || !fx.hits.length) return undefined;
  const frameOf = (ms: number) => Math.round((ms * FPS) / 1000);
  const last = Math.max(...fx.hits.map((h) => h.t));
  const kills = new Set(fx.hits.filter((h) => killed(h) && h.t !== last).map((h) => frameOf(h.t) + 1));
  const atKills = new Set(purges.filter((p) => kills.has(p)));
  if (atKills.size === 0) return undefined;
  return (b, purge) => atKills.has(purge) && CARRIED_PAST_DEATH.has(`${b.owner}:${b.id}`);
}

/**
 * The kill gaps (enginecheck.ts killGaps) after which targets are left: in a fight whose targets are all there from
 * its start (severalTargets.fromStart), each gap whose kills so far (capped hits up to its kill's ms, two at one ms
 * two) are fewer than atOnce. The others there were hit unlogged (Hard 33: a shielded slug's hit deals 0), so the
 * replay's enemy stays (a landing applies its debuffs: 6339 14.09 s, Camille's Susceptibility on the next slug) and
 * the totals leave its landings out (the log records every hit that deals damage).
 *
 * Round 39: in another fight read per target, with an assignment (`assignment`: the second replay's, ReplayTargets),
 * each gap a target of it spans: logged hits before the gap's kill and at or after its end, no kill of its own inside
 * it. 9c6e 63.34–67.64 s: the Wanderer hit from 58.90 s to its kill at 79.85 s was there, and Typhoeus's hover went on
 * at it unlogged: her weapon's Arts DMG (buff_wpn_funnel_0019_spelldmgup, a layer per Arts Burst of hers while Windform
 * holds) is listed from 64.71, 65.65, 66.28 and 67.53 s, her set's Arts Intensity from the last three (the owner's
 * per-hit test: effects of hers present, so the shots landed, at no damage the log records).
 */
export function gapsWithTargetsLeft<G extends { readonly from: number; readonly to: number }>(fx: Pick<LogFixture, "severalTargets" | "hits">, gaps: readonly G[], assignment?: Pick<TargetAssignment, "of">): G[] {
  const s = fx.severalTargets;
  if (!s?.fromStart) {
    if (!s || !assignment) return [];
    const spans = targetSpans(assignment);
    return gaps.filter((g) => spans.some((u) => u.first < g.from && u.last >= g.to && (u.kill === null || u.kill >= g.to)));
  }
  const atOnce = s.atOnce ?? DEFAULT_AT_ONCE;
  return gaps.filter((g) => fx.hits.filter((h) => h.t <= g.from && killed(h)).length < atOnce);
}

/** One target of a fight read per target as a span (targetSpans): its logged hits' first and last ms, its kill, how many. */
export interface TargetSpan {
  readonly target: number;
  readonly first: number;
  readonly last: number;
  /** The ms of the first logged hit that killed it (a capped hit), or null: no logged kill. */
  readonly kill: number | null;
  readonly hits: number;
}

/**
 * Each target of an assignment as a span in time, in order of first hit (round 31, the round-32-stages report point 3:
 * when each slug's shield broke took two scratch scripts, one on `replay --targets`' landing labels, which aren't the
 * check's assignment). `zmdlogs targets` prints them; shieldBreaks reads them.
 */
export function targetSpans(assignment: Pick<TargetAssignment, "of">): TargetSpan[] {
  const spans = new Map<number, { first: number; last: number; kill: number; hits: number }>();
  for (const [h, x] of assignment.of) {
    const s = spans.get(x.target) ?? { first: Infinity, last: -Infinity, kill: Infinity, hits: 0 };
    s.first = Math.min(s.first, h.t);
    s.last = Math.max(s.last, h.t);
    if (x.kills) s.kill = Math.min(s.kill, h.t);
    s.hits++;
    spans.set(x.target, s);
  }
  return [...spans.entries()].sort((a, b) => a[1].first - b[1].first || a[0] - b[0]).map(([target, s]) => ({ target, first: s.first, last: s.last, kill: Number.isFinite(s.kill) ? s.kill : null, hits: s.hits }));
}

/**
 * An enemy-side kit buff instance and the targets that carry it (enemyBuffCarriers): those its applying landing
 * reached. The replay keeps one enemy, its debuffs on it through a target's death (drivers.ts TargetDeathOptions:
 * which target carries them is the log check's to read); this is that reading.
 */
export interface BuffCarrier {
  /** `owner:id`. */
  readonly buff: string;
  readonly appliedAt: number;
  /** Its expiry as the replay last had it (frames; Infinity: none). */
  readonly expiresAt: number;
  /** The landing at its application (the buff's owner's first, else any), or null: none at that frame (a trigger's own). */
  readonly landing: { readonly operator: string; readonly frame: number; readonly ref?: string } | null;
  /** The targets that landing reached in the replay (landingIds: with the statuses per target, the second replay's ids), its own first. */
  readonly targets: readonly number[];
  /** The targets of the logged hits that landing stands for (ReplayTargets.landings: the first assignment's), its own hit's first. */
  readonly logged: readonly number[];
}

/**
 * Every enemy-side kit buff instance (an ActiveBuff whose target is the enemy) of a replay, with the targets that
 * carry it (BuffCarrier), by application (round 36 of the friction rounds, the round-38-several-targets report point
 * 3: a rule reading "the dying target carries the Artful Intent" had to guess the carrier from the last logged
 * applying hit, docs/tried/2026-12-03-debuff-reader-death-target.diff). The instances are read from the replay's state
 * at each landing's frame and the next one. A reader only: nothing decides from it.
 */
export function enemyBuffCarriers(replay: { readonly hits: readonly LandedHit[]; stateAt(frame: number): TimelineState | null; readonly targets?: { readonly landings: readonly LandingTarget[] } }): BuffCarrier[] {
  const seen = new Map<string, { buff: string; appliedAt: number; expiresAt: number }>();
  const frames = [...new Set(replay.hits.flatMap((l) => [l.frame, l.frame + 1]))].sort((a, b) => a - b);
  for (const f of frames) {
    for (const b of replay.stateAt(f)?.buffs ?? []) {
      if (b.target !== "enemy") continue;
      const buff = `${b.owner}:${b.id}`;
      // The latest frame's expiry (frames run forward).
      seen.set(`${buff}@${b.appliedAt}`, { buff, appliedAt: b.appliedAt, expiresAt: b.expiresAt });
    }
  }
  const atFrame = new Map<number, LandedHit[]>();
  for (const l of replay.hits) atFrame.set(l.frame, [...(atFrame.get(l.frame) ?? []), l]);
  const logged = replay.targets?.landings ?? [];
  return [...seen.values()]
    .sort((a, b) => a.appliedAt - b.appliedAt || a.buff.localeCompare(b.buff))
    .map((x) => {
      const owner = x.buff.slice(0, x.buff.indexOf(":"));
      const here = atFrame.get(x.appliedAt) ?? [];
      const l = here.find((h) => h.operator === owner) ?? here[0] ?? null;
      const entry = l ? logged.find((e) => e.operator === l.operator && e.frame === l.frame && (l.ref === undefined || e.ref === l.ref)) : undefined;
      return { ...x, landing: l ? { operator: l.operator, frame: l.frame, ...(l.ref !== undefined ? { ref: l.ref } : {}) } : null, targets: landingIds(l), logged: entry ? entry.targets : [] };
    });
}

/**
 * Round 39: the landings of a recorded burst's record (recordedburst.ts replayRecordRun's run, in landing order) that
 * its recording buff's carrier took, in a fight read per target (the replay's record sums every landing: one enemy).
 * The game records per carrier: Si's Artful Intent (BuffData xianjing_inkhurteffect, abilityEvent 12 on the buff's
 * owner) adds the damage its own target takes to Si's EntityBB_ink_damage, one sum for every target that carries it
 * (6339's 19.91 s burst logged on two slugs at one value). Its first carriers are the targets its applying landing
 * reached (`carriers`: enemyBuffCarriers' `targets`); when every one has died, the mark moves on to one living enemy
 * (at the carrier's death the ink phantom spawns, and xianjing_linkline then creates xianjing_inkhurteffect on the
 * nearest enemy, soul_target1, maxNum 1, for the time left): read as the target of the first landing after the death
 * on a living target the log hits (not SHIELDED_TARGET: which shielded slug is nearest, the log can't say). A shielded
 * carrier (SHIELDED_TARGET) never dies here, and its landings deal 0: 7b54's 3.40 s mark on a shielded slug gives the
 * 25.77 s burst nothing, which the log, recording only hits that deal damage, doesn't show. 6339: the mark on T0 (4.53 s,
 * its kill at 10.35 s), then T1 (10.91 s, killed at 11.31 s), then T3 (14.57 s): the log's hits on those three up to
 * the record's end sum to 312,552 against the burst's 304,700 (60,940 ÷ 0.2), the log's window over every target 461,576.
 * Unchanged without carriers (a run whose applying landing the replay doesn't show).
 */
export function onRecordCarriers(run: readonly LandedHit[], carriers: readonly number[], deaths: readonly { readonly frame: number; readonly target?: number }[]): LandedHit[] {
  if (carriers.length === 0) return [...run];
  let on = new Set(carriers);
  const dead = new Set<number>();
  const byFrame = [...deaths].filter((d) => d.target !== undefined).sort((a, b) => a.frame - b.frame);
  let next = 0;
  let moving = false;
  const out: LandedHit[] = [];
  for (const l of run) {
    // A death at a landing's own frame comes after it (the killing landing is the carrier's).
    while (next < byFrame.length && (byFrame[next] as { frame: number }).frame < l.frame) {
      dead.add(byFrame[next]?.target as number);
      next++;
    }
    if (!moving && [...on].every((t) => dead.has(t))) moving = true;
    const ids = landingIds(l);
    if (moving) {
      const to = ids.find((t) => t !== SHIELDED_TARGET && !dead.has(t));
      if (to === undefined) continue;
      on = new Set([to]);
      moving = false;
    }
    if (ids.some((t) => on.has(t))) out.push(l);
  }
  return out;
}

/** A number shield the team's hits broke (shieldBreaks): its target and the ms of its first logged hit, by when it broke. */
export interface ShieldBreak {
  readonly target: number;
  readonly t: number;
}

/**
 * The number shields the team's hits broke in a fight against number-shielded targets (round 32, Hard 33's slugs:
 * EnemyData.numberShield). The slug's own buffs (round 33, packages/data stageRules.ts loadNumberShieldRules; in-game
 * test 119 decided by the data): each slug starts with 3 stacks, the team's qualifying hits take 1 each, and at 0
 * buff_common_enemy_numshield_zero gives 20 team SP; a burrow restores the 3; the stage unshields one random slug for
 * good at the start and, at that slug's death only, another living slug (shielded or already broken), finishing its
 * count with no SP. A shielded slug's hits deal 0 and aren't logged, so a break shows only as a target's first logged
 * hit while another target the log has hit is still alive (its kill later, or none logged): the stage's one slug was
 * that other, so this one's shield was the hits'. Each such target's first logged hit, in the assignment's targets
 * (`of`); a target whose first hit is at the ms another dies is the stage's next. Two misses: a slug broken again after
 * a burrow (the burrow's timing is the slug's SkillData, not fetched), and the stage's next picked among unhit slugs
 * and first hit while a broken one lives (counted as a break). Neither shows in the three Hard 33 logs
 * (scripts/probes/stages/slug-chain.ts: 6339's and f574's "stage" targets are the chain exactly; 7b54's first slug
 * died no earlier than 37.19 s by the logged damage, after every other's first hit: seven breaks). The evidence for
 * the SP's place: each Hard 33 log's one TOPUP (6339 Laevatain's 32.23 s battle skill 28.0 SP short, 7b54 Camille's
 * 11.03 s 17.6, f574 Lifeng's 32.60 s 29.7) follows enough such breaks to pay it (6339 two by 29.37 s, 7b54 one at
 * 11.00 s, f574 two by 20.70 s).
 */
export function shieldBreaks(assignment: Pick<TargetAssignment, "of">): ShieldBreak[] {
  // A target is open from its first logged hit to its kill, or, with no logged kill, to its last hit (it burrowed and
  // its shield came back, or it died unlogged: 7b54's first slug, three hits at 5.27–14.50 s).
  const end = (u: TargetSpan) => u.kill ?? u.last;
  const order = targetSpans(assignment);
  const out: ShieldBreak[] = [];
  for (const [i, s] of order.entries()) {
    // At the ms another dies, a target is the stage's next unless that first hit kills it too (its HP was taken
    // before, under the assignment's other target: 6339's two kills at 11.31 s by Si's one combo final).
    const firstKills = s.kill === s.first;
    if (order.slice(0, i).some((u) => end(u) > s.first || (firstKills && end(u) === s.first))) out.push({ target: s.target, t: s.first });
  }
  return out;
}
