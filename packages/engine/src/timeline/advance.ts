// Running the fight forward: everything scheduled up to a frame, in the order of docs/design/timeline.md "Order within a frame" (advance).

import type { Build } from "../build.ts";
import { decide, evalContext } from "../damage.ts";
import { EngineError } from "../errors.ts";
import type { BattleEvent } from "../events.ts";
import { type ActiveBuff, buffEndedEvent } from "../buffs.ts";
import { expireStatus, nextTick, tickStatus } from "../status.ts";
import type { Cast, PendingEnemyAction, Scheduled, TimelineContext, TimelineState } from "./state.ts";
import { DIVE, DODGE } from "./rules.ts";
import { comboReadyFrame, cooldownEndCombos, kitSkill, panelAt, timingOf } from "./context.ts";
import { breakHold, holdWorld, notBurst, pauseHold, shiftOperator, slowDown } from "./clock.ts";
import { gainEnergy, gainSp, interruptPoise, levelRevivalAnswer, rebaseCooldowns, refillPoise, reviveTeam, spAt } from "./resources.ts";
import { breakPhaseStart, enrageCast } from "./stagerules.ts";
import { counters, skillFrameAt } from "./timing.ts";
import { attackerSide, retakeTickSnapshots, situationAt } from "./situation.ts";
import { engineReading } from "../assumptions.ts";
import { runActions, runTriggers } from "./actions.ts";
import { asEvents, draw, landBurst, landHit, recordStatus, type StatusCrits } from "./landing.ts";
import { castSkill, endCurrentSkill, settleCastBuffs, takeJump } from "./casting.ts";
import { consumerOperators, dueBefore, IN_FRAME_RANK, ofCast, schedule, stepOf, unschedule, type OrderAt } from "./schedule.ts";
import { teammateAttack } from "./teammates.ts";
import { nextTypical } from "./enemyattacks.ts";
import { otherTargetTick, withTarget } from "./targets.ts";

/**
 * The earliest periodic tick of an active buff at or before `frame`. A tick
 * on the buff's end frame happens (before the buff ends): Rossi's 25 s bleed
 * ticking every 1 s from its application logs 26 ticks (zmdlogs-4e5e), as
 * the enemy's statuses tick on their end frame too (status.ts nextTick);
 * not a buff's with ActiveBuff.noTickAtEnd.
 */
function nextBuffTick(buffs: readonly ActiveBuff[], frame: number): { readonly b: ActiveBuff; readonly frame: number } | null {
  const tick = buffDueOf(buffs).tick;
  return tick !== null && tick.frame <= frame ? tick : null;
}

/**
 * What a buffs list makes due, whatever the frame (nextBuffTick, nextExpiry): its earliest periodic tick still due by
 * its buff's end (the first such buff in the list's order on a tie), and the earliest end of a buff with no tick still
 * due (Infinity: none). The frame only bounds them: the earliest at or before it is the earliest, or there is none.
 */
interface BuffDue {
  readonly tick: { readonly b: ActiveBuff; readonly frame: number } | null;
  readonly end: number;
}

/**
 * The last BUFF_DUE_KEPT lists' BuffDue, by list (TimelineState.buffs: a list is never changed in place, a change is a
 * new list; nothing goes stale). nextDue reads one list again at each step of an advance that changes no buff (round
 * 83: each read was two passes over the buffs, and a megamorphic read of a buff's time allocates a HeapNumber).
 */
const BUFF_DUE_KEPT = 4;
const buffDueKept: { readonly buffs: readonly ActiveBuff[]; readonly due: BuffDue }[] = [];
let buffDueNext = 0;

function buffDueOf(buffs: readonly ActiveBuff[]): BuffDue {
  for (const k of buffDueKept) if (k.buffs === buffs) return k.due;
  let tick: { b: ActiveBuff; frame: number } | null = null;
  let end = Infinity;
  for (const b of buffs) {
    const t = b.nextTick;
    if (t !== undefined && tickDueBeforeEnd(b)) {
      if (tick === null || t < tick.frame) tick = { b, frame: t };
    } else if (b.expiresAt < end) end = b.expiresAt;
  }
  const due: BuffDue = { tick, end };
  buffDueKept[buffDueNext] = { buffs, due };
  buffDueNext = (buffDueNext + 1) % BUFF_DUE_KEPT;
  return due;
}

/** Whether a buff still has a periodic tick due before its end, or at it (it ends after that tick; not with noTickAtEnd). */
function tickDueBeforeEnd(b: ActiveBuff): boolean {
  return b.nextTick !== undefined && (b.noTickAtEnd ? b.nextTick < b.expiresAt : b.nextTick <= b.expiresAt);
}

/** Earliest frame at or before `frame` when an active buff ends (one with a tick still due by then waits for it), or null. */
function nextExpiry(buffs: readonly ActiveBuff[], frame: number): number | null {
  const end = buffDueOf(buffs).end;
  return end <= frame ? end : null;
}

/**
 * An enemy action and what it sets off. With dodging on, the controlled
 * operator dashes at an attack on it (not during an ultimate's exclusive
 * frames): perfect with the scenario's chance. A perfect dodge ends its
 * current action, gives SP, slows the world (not cooldowns) while the
 * dodger is exempt, freezes the dodger for its own while, and replaces the
 * attack on it with a perfectDodge event.
 */
function enemyAct(ctx: TimelineContext, state: TimelineState, a: PendingEnemyAction): TimelineState {
  if (a.act === "recover") return refillPoise(ctx, state);
  if (a.act === "enrage") return enrageCast(ctx, state, a.frame);
  if (a.act === "breakPhase") return breakPhaseStart(ctx, state, a.frame);
  if (a.act === "interrupt") {
    // Its Stagger (resources.ts interruptPoise); a break holds every clock, as a hit's (engine assumption break-hold).
    const r = interruptPoise(ctx, state, a.poise ?? 0, a.frame);
    const st = r.events.some((e) => e.type === "staggered") ? breakHold(ctx, r.state, a.frame) : r.state;
    return r.events.length ? runTriggers(ctx, st, r.events, null) : st;
  }
  // A simulation's revival: the level's answer (its cutscene's exit: combos reset, SP set) and the bars' refill at once.
  if (a.act === "revival") return reviveTeam(ctx, levelRevivalAnswer(ctx, state, a.frame), a.frame);
  const events = enemyActionEvents(ctx, state, a);
  const dodge = ctx.scenario.options.dodge;
  const op = state.controlled;
  if (!dodge || !events.some((e) => e.type === "attacked" && e.operator === op)) return runTriggers(ctx, state, events, null);
  // createContext checked that dodging has its settings.
  const pd = ctx.data.constants.perfectDodge;
  if (!pd) throw new EngineError("dodging needs the perfect dodge settings (BattleConstants perfectDodge), which the data doesn't have");
  const cur = state.acting[op];
  if (cur) {
    const t = timingOf(ctx, cur.skill);
    if (t.specification === 5 && skillFrameAt(state, op, cur, a.frame) < t.exclusiveFrames) return runTriggers(ctx, state, events, null);
    // Nor in the air (a dive whose landing is still to come; assumed: no dash in mid-air).
    if (state.scheduled.some((j) => j.kind === "jump" && ofCast(j, op, cur.cast) && j.then !== undefined)) return runTriggers(ctx, state, events, null);
  }
  // No dash at an attack the current skill would counter (a kit's `attacked` trigger that jumps this skill from where its playhead is).
  if (cur && counters(ctx, state, op, cur, a.frame)) return runTriggers(ctx, state, events, null);
  const roll = draw(ctx, state, "dodge");
  if (roll.value >= dodge.chance) return runTriggers(ctx, roll.state, events, null);
  const ended = endCurrentSkill(roll.state, op, a.frame);
  // It's in the cast list as the skill "dodge" (no cast event: nothing listens to the perfect-dodge skill's cast). Its SP is
  // natural (it gives ultimate energy when spent), through gainSp as every other grant.
  const gained = gainSp(ended.state, pd.sp, a.frame, "natural", { operator: op, source: "dodge" });
  const cast: Cast = { frame: a.frame, operator: op, skill: DODGE, spAfter: spAt(gained, a.frame), energyAfter: ended.state.energy[op] ?? 0 };
  let st: TimelineState = rebaseCooldowns(ctx, roll.state, { ...gained, acting: { ...ended.state.acting, [op]: { skill: DODGE, frame: a.frame, cast: ended.state.casts.length } }, casts: [...ended.state.casts, cast] }, a.frame);
  st = slowDown(ctx, st, op, { ...timingOf(ctx, DODGE), slowdowns: [{ from: 0, scales: pd.slowdown }] }, a.frame);
  // The dodger's own slow-down holds its actions, not its Arts Bursts on the enemy (on its clock only for others' stops).
  st = shiftOperator(st, op, a.frame, Math.round(pd.dodgerSlowdown.reduce((t, x) => t + (1 - x), 0)), notBurst);
  const others = events.filter((e) => !(e.type === "attacked" && e.operator === op));
  return runTriggers(ctx, st, [...ended.events, { type: "perfectDodge", frame: a.frame, operator: op }, ...others], null);
}

/** The events an enemy action makes: an attack on each operator it hits, or the start of a charge. */
function enemyActionEvents(ctx: TimelineContext, st: TimelineState, a: PendingEnemyAction): BattleEvent[] {
  if (a.act === "charge") return [{ type: "enemyCharge", frame: a.frame, operator: st.controlled }];
  const targets = a.target === "controlled" ? [st.controlled] : a.target === "team" ? ctx.scenario.team.map((b) => b.operator) : [a.target];
  return targets.map((operator) => ({ type: "attacked", frame: a.frame, operator, element: a.element, controlled: operator === st.controlled }));
}

/** What runs next (nextDue): a scheduled item, or what the state's own times make due. */
type Due =
  | { readonly step: "buffExpiry"; readonly frame: number }
  /** `target`: another target's tick (TimelineScenario.landingTargets: timeline/targets.ts), run on it. */
  | { readonly step: "statusTick"; readonly frame: number; readonly target?: number }
  | { readonly step: "buffTick"; readonly frame: number; readonly buff: ActiveBuff }
  /** An operator's combo comes off cooldown (TimelineState.comboCooling): the event `comboCooldownEnded`. */
  | { readonly step: "cooldownEnd"; readonly frame: number; readonly operator: string }
  | { readonly step: "scheduled"; readonly frame: number; readonly item: Scheduled };

/**
 * The first thing due by a frame, in the in-frame order (schedule.ts IN_FRAME, dueBefore): of what's scheduled, and of
 * what the state's own times make due (the enemy's status ticks, buffs' ends and periodic ticks, a combo's cooldown's
 * end); null when nothing is.
 */
function nextDue(ctx: TimelineContext, st: TimelineState, frame: number, orderAt?: OrderAt): Due | null {
  let item: Scheduled | null = null;
  // The consumers are read only where two operators' hits at one frame are compared (dueBefore), built once per call
  // then (LazyConsumers). No arrow in this function: one over its variables made V8 allocate its context and the
  // closures at every call (round 83: 2.6 calls a landing).
  const consumers = new LazyConsumers(ctx, st.scheduled, frame);
  for (const x of st.scheduled) if (x.frame <= frame && (!item || dueBefore(x, item, orderAt, consumers))) item = x;
  let due: Due | null = item ? { step: "scheduled", frame: item.frame, item } : null;
  const tick = nextTick(st.enemy);
  if (tick !== null && tick <= frame) due = earlierDue(due, { step: "statusTick", frame: tick });
  const other = otherTargetTick(st);
  if (other !== null && other.frame <= frame) due = earlierDue(due, { step: "statusTick", frame: other.frame, target: other.target });
  const expiry = nextExpiry(st.buffs, frame);
  if (expiry !== null) due = earlierDue(due, { step: "buffExpiry", frame: expiry });
  const buffTick = nextBuffTick(st.buffs, frame);
  if (buffTick) due = earlierDue(due, { step: "buffTick", frame: buffTick.frame, buff: buffTick.b });
  for (const operator in st.comboCooling) {
    const end = comboReadyFrame(st, cooldownEndCombos(ctx, operator));
    if (end <= frame) due = earlierDue(due, { step: "cooldownEnd", frame: end, operator });
  }
  return due;
}

/** A Due's place in the in-frame order (IN_FRAME_RANK). */
function dueRank(d: Due): number {
  return IN_FRAME_RANK[d.step === "scheduled" ? stepOf(d.item) : d.step];
}

/** The one of two that runs first (the one held on a tie of frame and rank). */
function earlierDue(due: Due | null, d: Due): Due {
  return !due || d.frame < due.frame || (d.frame === due.frame && dueRank(d) < dueRank(due)) ? d : due;
}

/** consumerOperators of a scheduled list up to a frame, worked out on the first read (nextDue: most calls read none). */
class LazyConsumers {
  private byFrame: ReturnType<typeof consumerOperators> | undefined;
  private readonly ctx: TimelineContext;
  private readonly scheduled: TimelineState["scheduled"];
  private readonly frame: number;
  constructor(ctx: TimelineContext, scheduled: TimelineState["scheduled"], frame: number) {
    this.ctx = ctx;
    this.scheduled = scheduled;
    this.frame = frame;
  }
  get(f: number): ReadonlyMap<string, number> | undefined {
    return (this.byFrame ??= consumerOperators(this.ctx, this.scheduled, this.frame)).get(f);
  }
}

/**
 * The first frame after `frame` at which anything is due (nextDue's sources: what's scheduled, of every kind; the enemy's
 * status ticks; buffs' ends and periodic ticks; a combo's cooldown's end that is an event), or null: the frames at which a
 * state can change on its own.
 */
export function nextEventAfter(ctx: TimelineContext, st: TimelineState, frame: number): number | null {
  // No arrow over `next` and `frame` (round 83: its context and closure at every call): each time through laterOf.
  let next: number | null = null;
  for (const x of st.scheduled) next = laterOf(next, frame, x.frame);
  for (const x of st.enemy.statuses) if (x.nextTickAt !== undefined && x.nextTickAt <= x.expiresAt) next = laterOf(next, frame, x.nextTickAt);
  next = laterOf(next, frame, otherTargetTick(st)?.frame);
  for (const b of st.buffs) {
    next = laterOf(next, frame, b.expiresAt);
    if (tickDueBeforeEnd(b)) next = laterOf(next, frame, b.nextTick);
  }
  for (const operator in st.comboCooling) next = laterOf(next, frame, comboReadyFrame(st, cooldownEndCombos(ctx, operator)));
  return next;
}

/** nextEventAfter's earliest frame so far after `frame`, with another time (none: null, undefined or not finite). */
function laterOf(next: number | null, frame: number, f: number | null | undefined): number | null {
  return f !== null && f !== undefined && Number.isFinite(f) && f > frame && (next === null || f < next) ? f : next;
}

/**
 * Runs everything due up to (and including) a frame, in order (advanceFrom), and the scenario's clock holds after the
 * state's frame and by `frame` (TimelineScenario.clockHolds), each after what is due at its frame: a state has
 * applied every hold up to its own frame, so a press at a hold's frame starts on the held clocks, as the log replay's
 * steps rank a pause before a cast (packages/logs replaysteps.ts stepRank).
 */
function advanceHeld(ctx: TimelineContext, state: TimelineState, frame: number): TimelineState {
  const holds = ctx.scenario.clockHolds;
  if (!holds) return advanceFrom(ctx, state, frame);
  let st = state;
  for (const h of holds) {
    if (h.frame <= state.frame) continue;
    if (h.frame > frame) break;
    if (st.frame < h.frame) st = advanceFrom(ctx, st, h.frame);
    st = h.clocks === "all" ? pauseHold(ctx, st, h.frame, h.frames) : holdWorld(st, h.frame, h.frames);
  }
  return advanceFrom(ctx, st, frame);
}

/** Runs everything due up to (and including) a frame, in order (nextDue). */
function advanceFrom(ctx: TimelineContext, state: TimelineState, frame: number): TimelineState {
  if (frame < state.frame) throw new EngineError(`can't go back from frame ${state.frame} to ${frame}`);
  // Round 89: a gate without an end gave Infinity, and the teammates' attacks towards it never ended.
  if (!Number.isFinite(frame)) throw new EngineError(`can't advance from frame ${state.frame} to ${frame}: a start or an end that never comes`);
  let st = state;
  const orderAt = ctx.scenario.orderAt;
  for (let due = nextDue(ctx, st, frame, orderAt); due; due = nextDue(ctx, st, frame, orderAt)) {
    const at = due.frame;
    switch (due.step) {
      case "statusTick": {
        // Another target's tick (several targets) runs on it, the target hit last current again after.
        st = withTarget(st, due.target, (s0) => {
          const before = s0.enemy;
          const t = tickStatus(s0.enemy, at);
          const crits: StatusCrits = new Map();
          let s = recordStatus(ctx, { ...s0, enemy: t.state }, t.events, before, undefined, undefined, crits);
          s = runTriggers(ctx, s, asEvents(t.events, "none", undefined, crits), null);
          // Each tick takes the attacker side the next one deals with (engine assumption combustion-snapshot, `last-tick`).
          if (engineReading(ctx.scenario, "combustion-snapshot") === "last-tick") s = retakeTickSnapshots(s, t.events);
          return s;
        });
        break;
      }
      case "buffExpiry": {
        // A buff a cast consumed already ended when it was consumed.
        // A buff that keeps instances (KitBuff.instances) ends with its last one.
        // One with its last tick still due at this frame ends after that tick (nextBuffTick).
        const ends = (b: ActiveBuff) => b.expiresAt === at && !tickDueBeforeEnd(b);
        const ended = st.buffs.filter((b) => ends(b) && b.cast === undefined).filter((b, i, all) => b.maxInstances === undefined || (all.findIndex((x) => x.id === b.id && x.owner === b.owner) === i && !st.buffs.some((x) => x.id === b.id && x.owner === b.owner && x.cast === undefined && (x.expiresAt > at || (x.expiresAt === at && !ends(x))))));
        st = { ...st, buffs: st.buffs.filter((b) => !ends(b)) };
        // Run out: nothing left, but what its cast's jumps took from it.
        // Each instance its own event (layers ending together each end).
        st = runTriggers(ctx, st, ended.map((b) => buffEndedEvent([b], at, false)), null);
        break;
      }
      case "buffTick": {
        const b = due.buff;
        const every = b.every as number;
        st = { ...st, buffs: st.buffs.map((x) => (x === b ? { ...b, nextTick: at + every } : x)) };
        st = runTriggers(ctx, st, [{ type: "buffTick", frame: at, operator: b.owner, buff: b.id, ...(b.snapshot ? { snapshot: b.snapshot } : {}), ...(at === b.appliedAt ? { first: true as const } : {}) }], null);
        // A tick hit with an ATK snapshot takes its owner's ATK again for the next tick (engine assumption tick-snapshot).
        if (b.snapshot && engineReading(ctx.scenario, "tick-snapshot") === "last-tick") {
          const side = attackerSide(st, b.owner, at);
          st = { ...st, buffs: st.buffs.map((x) => (x.id === b.id && x.owner === b.owner && x.appliedAt === b.appliedAt && x.snapshot ? { ...x, snapshot: side } : x)) };
        }
        break;
      }
      case "cooldownEnd": {
        const { [due.operator]: _over, ...cooling } = st.comboCooling ?? {};
        st = runTriggers(ctx, { ...st, comboCooling: cooling }, [{ type: "comboCooldownEnded", frame: at, operator: due.operator }], null);
        break;
      }
      case "scheduled":
        st = settleCastBuffs(runScheduled(ctx, unschedule(st, due.item), due.item), at);
        break;
    }
  }
  // A trigger may have cut a cast short since (actions.ts): the buffs it used up wait for nothing more.
  st = settleCastBuffs(st, frame);
  return {
    ...st,
    sp: spAt(st, frame),
    frame,
    enemy: expireStatus(st.enemy, frame),
  };
}

/** Runs a scheduled item at its frame (the state without it). */
function runScheduled(ctx: TimelineContext, st: TimelineState, x: Scheduled): TimelineState {
  switch (x.kind) {
    case "burst":
      return landBurst(ctx, st, x);
    case "action": {
      const t = ctx.kits.get(x.owner)?.triggers.find((y) => y.id === x.trigger);
      if (!t) throw new EngineError(`${x.owner} has no trigger ${x.trigger}`);
      const r = runActions(ctx, st, t, x.owner, { ...x.event, frame: x.frame }, x.origin);
      return runTriggers(ctx, r.state, r.events, x.origin);
    }
    case "energy": {
      const caster = x.cast.operator;
      const holds = !x.if || decide(x.if, evalContext(ctx.data, ctx.builds.get(caster) as Build, panelAt(ctx, caster, x.frame), "", situationAt(ctx, caster, st, x.frame)));
      return holds ? gainEnergy(ctx, st, x.operator, x.amount, x.frame, { source: "sp" }) : st;
    }
    case "enemyAction": {
      // A typical attack or charge schedules the next of its kind as it acts (enemyattacks.ts nextTypical, round 82).
      const next = nextTypical(ctx, x);
      return enemyAct(ctx, next ? schedule(st, [next]) : st, x);
    }
    case "auto":
      return teammateAttack(ctx, st, x);
    case "hit":
      return landHit(ctx, st, x);
    case "stop":
      // Its cast's resets acted as it started.
      return slowDown(ctx, st, x.operator, { ...timingOf(ctx, x.skill), resets: [], slowdowns: [{ ...x.slowdown, from: 0 }] }, x.frame, kitSkill(ctx, x.operator, x.skill).kind);
    case "jump": {
      // Only while that cast is still the operator's current action.
      if (st.acting[x.operator]?.cast !== x.cast.index) return st;
      if (x.then !== undefined) {
        // A dive's fall or landing (jumpToDive): cast now; after the fall, the landing.
        const r = castSkill(ctx, st, x.operator, x.then, x.frame, false);
        const cast = r.state.acting[x.operator]?.cast;
        const op = x.operator;
        const next = x.landing === undefined || cast === undefined ? r.state : schedule(r.state, [{ kind: "jump", frame: x.frame + DIVE.fall, clock: { operator: op }, cast: { operator: op, index: cast }, operator: op, from: 0, to: 0, then: x.landing }]);
        return runTriggers(ctx, next, r.events, r.origin);
      }
      if (x.end) {
        // A replay's tail cut (replayCast endsAt, the one pinned end): none of the cast's later landings is in the log, its
        // detached ones too. drivers.ts drops those due past the end at the cast; a hold since may have moved one there
        // (c83c75d02a85: Si's combo placed at 54.81 s, its final due at 56.44 s, held to 56.90 s past the 56.70 s cut).
        const cut = x.pinned ? { ...st, scheduled: st.scheduled.filter((h) => !(h.kind === "hit" && !h.pinned && ofCast(h, x.operator, x.cast.index) && h.frame > x.frame)) } : st;
        const r = endCurrentSkill(cut, x.operator, x.frame);
        const ended = rebaseCooldowns(ctx, st, { ...r.state, acting: Object.fromEntries(Object.entries(r.state.acting).filter(([k]) => k !== x.operator)) }, x.frame);
        return runTriggers(ctx, ended, r.events, null);
      }
      const r = takeJump(st, x);
      return runTriggers(ctx, rebaseCooldowns(ctx, st, r.state, x.frame), r.events, null);
    }
  }
}

// Memoised advance (memoised): `advance` is a pure function of (context,
// state, frame) and states are never changed in place, so with a context
// from `memoised` a repeated call with the same state object and frame
// returns the first call's result. The rotation search needs it: judging
// each candidate action from one state advances that state to the same
// frames many times over (earliestStart's search for when the current
// action ends, combo windows, finishers). The cache is the one piece of
// mutable state the engine keeps, and it lives on the context the search
// makes (TimelineContext.advanceMemo), not in the module: other contexts
// and other callers never see it.

/** Processes every pending hit, status tick and buff expiry up to (and including) a frame, in frame order, and the scenario's clock holds (advanceHeld; memoised with a context from `memoised`). */
export function advance(ctx: TimelineContext, state: TimelineState, frame: number): TimelineState {
  const memo = ctx.advanceMemo;
  if (!memo) return advanceHeld(ctx, state, frame);
  let byFrame = memo.get(state);
  if (!byFrame) memo.set(state, (byFrame = new Map()));
  let r = byFrame.get(frame);
  if (!r) byFrame.set(frame, (r = advanceHeld(ctx, state, frame)));
  return r;
}

/** The context with `advance` (and the search's committed damage) memoised per state object and frame (the caches live as long as this context and its states). */
export function memoised(ctx: TimelineContext): TimelineContext {
  return ctx.advanceMemo ? ctx : { ...ctx, advanceMemo: new WeakMap(), committedMemo: new WeakMap() };
}
