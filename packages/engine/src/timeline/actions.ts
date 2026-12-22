// Kit triggers and the actions they run (KitTrigger, events.ts), and the buffs and stacks they give.

import type { SkillType } from "../attributes.ts";
import type { Build } from "../build.ts";
import { decide, evalContext, type Situation, skillValue } from "../damage.ts";
import { EngineError } from "../errors.ts";
import { type KitBuff, landingFrames, resolveApplication, type StackGain } from "../model.ts";
import { allActions, type BattleEvent, type BuffCategory, causeMatches, eventMatches, type KitTrigger, onEventTypes, triggerSkillId } from "../events.ts";
import { type EvalContext, evaluate, failingLeaf } from "../expr.ts";
import { type ActiveBuff, applyBuff, buffEndedEvent, buffReach, endBuff, endBuffFor, extendBuff, reaches, withBuff } from "../buffs.ts";
import { applyToEnemy, expireStatus } from "../status.ts";
import { FPS } from "../units.ts";
import { type Clock, type LandedHit, type Origin, type PendingHit, type Stacks, type TimelineContext, type TimelineState, type TriggerRefusal, type WindowOpener, windowBefore, withWindowEvent } from "./state.ts";
import { COMBO_WINDOW_FRAMES, DODGE, JUMP, LINK_FRAMES } from "./rules.ts";
import { enemyAwayAt, panelAt, skillCosts, timingOf } from "./context.ts";
import { dilateClocks, endControl, freezeEnemy, heldFromNow, holdNewStatuses, spareOf } from "./clock.ts";
import { engineReading } from "../assumptions.ts";
import { cooldownEnd, gainEnergy, gainSp, maxEnergy, rateProgress, rateReady, readySettings, rebaseCooldowns, spGrantOf } from "./resources.ts";
import { actionFrame, ownWindowSkills, playheadOf } from "./timing.ts";
import { artsIntensity, attackerSide, eventCountOf, eventSourceOf, healEvents, retakeCombustionSnapshots, situationAt, statusTweaks, triggerCheckContext, triggerSituation } from "./situation.ts";
import { asEvents, delayBursts, draw, landHit, recordStatus, type StatusCrits, withLoggedReactionLevel } from "./landing.ts";
import { castSkill, endCurrentSkill, takeJump, ultimateChannelHold } from "./casting.ts";
import { ofCast, schedule } from "./schedule.ts";
import { hitAt, hitCount } from "./hitlog.ts";
import { withStageCast, withStageRules } from "./stagerules.ts";

/**
 * A kit buff applied: what it is for triggers on buff categories (buffReach: categories and the elements each
 * reaches) and whom it reaches (the operators of its last applied instance; none for an enemy buff).
 */
export function buffAppliedEvent(ctx: TimelineContext, frame: number, operator: string, def: KitBuff, fromKind: SkillType | "none", applied: ActiveBuff | null): BattleEvent {
  const reach = buffReach(def);
  const recipients = !applied || applied.target === "enemy" ? [] : ctx.scenario.team.map((b) => b.operator).filter((m) => reaches(applied, m));
  return { type: "buffApplied", frame, operator, buff: def.id, categories: Object.keys(reach) as BuffCategory[], reach, recipients, fromKind, ...(def.gameBuff ? { gameBuff: def.gameBuff } : {}) };
}

/**
 * Applies one of an owner's kit buffs (values for `skillId`); a filtered
 * team buff reaches the members its `recipients` holds for. Returns the
 * state and whether it was applied (a 0 s buff isn't).
 */
export function addBuff(ctx: TimelineContext, st: TimelineState, owner: string, skillId: string, def: KitBuff, frame: number, situation: Situation, only?: readonly string[], untilFrame?: number): { state: TimelineState; applied: boolean; buff: ActiveBuff | null } {
  const build = ctx.builds.get(owner) as Build;
  const panel = panelAt(ctx, owner, frame);
  let recipients: readonly string[] | undefined = only;
  if (only && def.target !== "team") throw new EngineError(`${owner} buff ${def.id}: only a team buff can go to one operator`);
  if (def.recipients && def.target === "team") {
    const filter = def.recipients;
    recipients = ctx.scenario.team
      .filter((m) => !only || only.includes(m.operator))
      .filter((m) => decide(filter, evalContext(ctx.data, m, panelAt(ctx, m.operator, frame), skillId, { ...situationAt(ctx, m.operator, st, frame), owner })))
      .map((m) => m.operator);
  }
  let b = applyBuff(ctx.data, build, panel, skillId, def, frame, situation, recipients);
  if (b && (def.endsWithCast || untilFrame !== undefined)) {
    // It ends with its owner's current skill: at the skill's end (or at its frame `untilFrame`), or earlier if the owner starts another.
    const cur = st.acting[owner];
    const index = st.casts.findLastIndex((c) => c.operator === owner);
    const end = cur ? actionFrame(cur, Math.min(timingOf(ctx, cur.skill).durationFrames, untilFrame ?? Infinity)) : -1;
    b = cur && index >= 0 && end > frame ? { ...b, expiresAt: Math.min(b.expiresAt, end), endsWithCast: index } : null;
  }
  if (!b) return { state: st, applied: false, buff: null };
  // Created inside a running time stop or slow-down: held by the rest of it, as the buffs already running were when it
  // began (shiftWorld); one that ends with its owner's skill keeps that end (engine assumption buff-in-stop). Its
  // owner's own slow-downs don't hold a self buff (own-slowdown: Rossi's crit buff at her combo's frame 0).
  const inStop = engineReading(ctx.scenario, "buff-in-stop");
  const held = b.endsWithCast === undefined && inStop !== "runs" ? heldFromNow(st, frame, inStop === "ultimates", spareOf(ctx, b)) : 0;
  if (held > 0) b = { ...b, expiresAt: b.expiresAt + held, ...(b.nextTick !== undefined && b.nextTick > frame ? { nextTick: b.nextTick + held } : {}) };
  // What made it (ActiveBuff.createdBy): the skill, and its owner's latest cast of it.
  const made = castableSkill(ctx, owner, skillId) ? st.casts.findLastIndex((c) => c.operator === owner && c.skill === skillId) : -1;
  b = { ...b, createdBy: { skill: skillId, ...(made >= 0 ? { cast: made } : {}) } };
  // A ticking buff whose tick hits keep an ATK snapshot (KitHit.atkSnapshot) takes its owner's attacker side now.
  if (b.every !== undefined && snapshotTicks(ctx, owner, def.id)) b = { ...b, snapshot: attackerSide(st, owner, frame) };
  const buffs = withBuff(st.buffs, b);
  // An instance weaker than the ones a buff keeps isn't applied (KitBuff.instances).
  return { state: rebaseCooldowns(ctx, st, { ...st, buffs }, frame), applied: buffs.includes(b), buff: b };
}

/**
 * Whether a cast of the operator's can be of this skill: a kit skill of hers, a dodge or a jump (the skills
 * TimelineState.casts holds: casting.ts castSkill takes a kit skill, advance.ts and casting.ts add dodges and jumps). A
 * buff a weapon, gear set or talent skill makes is of none, and addBuff's search of every cast for one found nothing
 * (round 78: a search of the whole fight's casts at every such buff, 1% of a rule run). Per context and operator.
 */
const castableCache = new WeakMap<TimelineContext, Map<string, ReadonlySet<string>>>();

function castableSkill(ctx: TimelineContext, operator: string, skillId: string): boolean {
  let byOperator = castableCache.get(ctx);
  if (!byOperator) castableCache.set(ctx, (byOperator = new Map()));
  let skills = byOperator.get(operator);
  if (!skills) byOperator.set(operator, (skills = new Set([...(ctx.kits.get(operator)?.skills ?? []).map((s) => s.skillId), DODGE, JUMP])));
  return skills.has(skillId);
}

/** Whether one of an owner's buffTick triggers on a buff lands a hit with an ATK snapshot (KitHit.atkSnapshot). */
function snapshotTicks(ctx: TimelineContext, owner: string, buff: string): boolean {
  return (ctx.kits.get(owner)?.triggers ?? []).some((t) => t.on.event === "buffTick" && "buff" in t.on && t.on.buff === buff && allActions(t.do).some((a) => a.kind === "hits" && a.hits.some((h) => h.atkSnapshot)));
}

/** The stacks whose count differs between two snapshots of an operator's stacks. */
export function changedStacks(was: Readonly<Record<string, number>>, now: Readonly<Record<string, number>>): string[] {
  return [...new Set([...Object.keys(was), ...Object.keys(now)])].filter((k) => (was[k] ?? 0) !== (now[k] ?? 0));
}

export function gainStacks(ctx: TimelineContext, stacks: Stacks, owner: string, gains: readonly StackGain[], ec: EvalContext): Stacks {
  let out = stacks;
  for (const g of gains) {
    if (g.if && !decide(g.if, ec)) continue;
    const def = ctx.kits.get(owner)?.stacks.find((x) => x.id === g.stack);
    if (!def) throw new EngineError(`${owner} has no stack ${g.stack}`);
    const own = out[owner] ?? {};
    const amount = evaluate(g.amount, ec);
    // Negative gains use stacks up, down to 0.
    out = { ...out, [owner]: { ...own, [g.stack]: Math.max(0, Math.min(def.max, (own[g.stack] ?? 0) + amount)) } };
  }
  return out;
}

/** Per context and operator: its kit's triggers by the event types their `on` can match (events.ts onEventTypes), in kit order. */
const triggerIndex = new WeakMap<TimelineContext, Map<string, Map<BattleEvent["type"], readonly KitTrigger[]>>>();

/** An operator's kit triggers that may match an event of this type (round 57: runTriggers asked every trigger about every event). */
function triggersOn(ctx: TimelineContext, owner: string, type: BattleEvent["type"]): readonly KitTrigger[] {
  let byOwner = triggerIndex.get(ctx);
  if (!byOwner) triggerIndex.set(ctx, (byOwner = new Map()));
  let byType = byOwner.get(owner);
  if (!byType) {
    byType = new Map();
    for (const t of ctx.kits.get(owner)?.triggers ?? []) for (const x of onEventTypes(t.on)) byType.set(x, [...(byType.get(x) ?? []), t]);
    byOwner.set(owner, byType);
  }
  return byType.get(type) ?? NO_TRIGGERS;
}

const NO_TRIGGERS: readonly KitTrigger[] = [];

/** An operator's stacks where the state has none of hers (eventMatches reads it, never changes it). */
const NO_STACKS: Readonly<Record<string, number>> = Object.freeze({});

/** The state with a watched trigger's refusal of an event recorded (TimelineState.triggerRefusals). */
function withRefusal(st: TimelineState, e: BattleEvent, owner: string, t: KitTrigger, reason: TriggerRefusal["reason"], detail: string): TimelineState {
  return { ...st, triggerRefusals: [...(st.triggerRefusals ?? []), { frame: e.frame, owner, trigger: t.id, event: firingLabel(e), reason, detail }] };
}

/** At most this many events in one chain of triggers (a loop in kit data is an error, not a hang). */
const MAX_CHAIN = 500;

/** Whether a probe watches the trigger (TimelineScenario.watchTriggers). */
function isWatched(watching: readonly string[], owner: string, id: string): boolean {
  for (const w of watching) if (w === `${owner}:${id}` || w === `${owner}:*`) return true;
  return false;
}

/** Whether any combo window lasts while the buff is active (and so closes at its end). */
function windowsWhile(windows: TimelineState["comboWindow"], buff: string): boolean {
  for (const k in windows) if (windows[k]?.whileBuff === buff) return true;
  return false;
}

/** Whether a window that lasts while a buff is active is one of the event operator's own (`op` or `op>…`) that ends now. */
function endsWithBuff(k: string, w: TimelineState["comboWindow"][string], e: Extract<BattleEvent, { type: "buffEnded" }>): boolean {
  return w.whileBuff === e.buff && (k === e.operator || k.startsWith(`${e.operator}>`));
}

/**
 * Runs every team member's triggers on a chain of events, in order; what
 * they do can add events to the chain. `only` limits which triggers the
 * initial events run (a hit's own status events: KitTrigger.beforeDamage);
 * `reactOnInitial: false` leaves the engine's own reactions to them
 * (freezes, Lift stagger) to a later run.
 */
export function runTriggers(ctx: TimelineContext, state: TimelineState, initial: readonly BattleEvent[], origin: Origin | null, only?: (t: KitTrigger) => boolean, reactOnInitial = true): TimelineState {
  let st = state;
  // The events in the order they run: the initial ones, then what their triggers emit (read from `next`, never shifted).
  // No closure in this function: a closure over its loops' variables makes V8 allocate their contexts at every
  // iteration, for every trigger looked at (round 83: about 100 bytes a trigger, 15 triggers a landing).
  const queue: BattleEvent[] = initial.length ? [...initial] : [];
  const watching = ctx.scenario.watchTriggers;
  for (let n = 0; n < queue.length; n++) {
    if (n > MAX_CHAIN) throw new EngineError(`more than ${MAX_CHAIN} chained events at frame ${queue[n]?.frame}: a trigger loop in the kits?`);
    const e = queue[n] as BattleEvent;
    // One of the initial events (the queue's first ones, in order; an initial event repeated later counts as one too).
    const isFirst = n < initial.length || initial.includes(e);
    // The engine's own reactions to an event (freezes, Lift stagger) happen once: for a hit's own status events
    // after its damage, not in the before-damage run, so buffs the hit applies are frozen with the enemy too.
    const engine = reactOnInitial || !isFirst;
    // A control status that freezes the enemy stops its clock and every debuff on it (clock.ts freezeEnemy: the
    // control-immune, the evidence, the record an early end gives back from).
    if (engine && e.type === "status" && e.event.kind === "control" && e.event.freezes) st = freezeEnemy(ctx, st, e.event);
    // Lift and Knock Down deal no Stagger of their own beside the hit that applies them: the logs list one event on
    // both, its value the hit's (155 of 156 cases in 40 logs, 2026-11-11; Rossi's Lifts at 5, below any
    // 10 × (1 + AI/200)). The one exception (4e5e1390085e at 12219 ms: Estella's Lift 10 apart from her ultimate's 24)
    // is open (accuracy plan).
    // A combo window that lasts while a buff is active closes when it ends (and doesn't reopen with a new instance).
    if (e.type === "buffEnded" && windowsWhile(st.comboWindow, e.buff)) {
      const windows = st.comboWindow;
      for (const [k, w] of Object.entries(windows)) if (endsWithBuff(k, w, e)) st = withWindowEvent(ctx, st, { frame: e.frame, key: k, kind: "closed", ...windowBefore(w) });
      const left: Record<string, TimelineState["comboWindow"][string]> = {};
      for (const [k, w] of Object.entries(windows)) if (!endsWithBuff(k, w, e)) left[k] = w;
      st = { ...st, comboWindow: left };
    }
    // A stage team buff's listener on casts (EnemyData.teamBuff.onCast: Tower 25's SP and cooldown layer per combo),
    // before the kits' triggers on the cast.
    if (e.type === "cast") st = withStageCast(ctx, st, e);
    // Every trigger on this event judges its condition on the situation at the event, before any of them acts
    // (the game raises the event for all its listeners at once: an equipment set still sees what its owner's trigger consumes).
    // Its match, cooldown and counts read the state as the earlier triggers left it; the events its actions emit go to
    // the queue's end, after every trigger on this event (docs/design/timeline.md "Which triggers see a trigger's events").
    const atEvent = st;
    for (const b of ctx.scenario.team) {
      const owner = b.operator;
      // Only the triggers whose `on` can match an event of its type (eventMatches would refuse the others), in kit order.
      for (const t of triggersOn(ctx, owner, e.type)) {
        if (only && isFirst && !only(t)) continue;
        if (!eventMatches(t.on, e, owner, st.stacks[owner] ?? NO_STACKS)) continue;
        // A watched trigger's refusal of an event its `on` matched (TimelineScenario.watchTriggers: a probe's record);
        // its detail is worked out only for a watched trigger (round 65: a refused `if`'s failingLeaf and JSON for every
        // refusal of a simulation that watches none).
        const watched = watching !== undefined && isWatched(watching, owner, t.id);
        if (!causeMatches(t.by, e, owner, t.on)) {
          if (watched) {
            const who = t.by === "self" ? `the event is ${e.operator}'s, not ${owner}'s` : t.by === "teammate" ? `the event is ${owner}'s own` : "controlled" in e ? `${e.operator} wasn't the controlled one (${st.controlled} was)` : `a ${e.type} event has no controlled operator`;
            st = withRefusal(st, e, owner, t, "by", `by ${t.by ?? "controlled"}: ${who}`);
          }
          continue;
        }
        const subject = e.type === "heal" ? e.target : e.operator;
        const key = t.cooldownPer === "eventSubject" ? `${owner}:${t.id}:${subject}` : `${owner}:${t.id}`;
        const ts = st.triggerState[key];
        if (ts && ((ts.readyAt ?? 0) > e.frame || (t.maxCount !== undefined && ts.count >= t.maxCount))) {
          if (watched) st = (ts.readyAt ?? 0) > e.frame ? withRefusal(st, e, owner, t, "cooldown", `ready at frame ${ts.readyAt}`) : withRefusal(st, e, owner, t, "count", `${ts.count} of at most ${t.maxCount}`);
          continue;
        }
        // Per cast: counted for the cast whose hit caused the event.
        const cast = e.type === "hit" || e.type === "status" ? e.cast : undefined;
        const castKey = t.maxPerCast !== undefined && cast !== undefined ? `${owner}:${t.id}@${cast}` : undefined;
        if (castKey && (st.triggerState[castKey]?.count ?? 0) >= (t.maxPerCast as number)) {
          if (watched) st = withRefusal(st, e, owner, t, "perCast", `${st.triggerState[castKey]?.count ?? 0} of at most ${t.maxPerCast} for cast ${cast}`);
          continue;
        }
        // Its condition, chance and cooldown read the situation at the event; a trigger with none of them doesn't
        // work it out (round 57: most don't, and two situations per firing were a tenth of this function). Its fields
        // computed as the condition reads them (triggerCheckContext: it never leaves this loop).
        let atEventEc: EvalContext | undefined;
        if (t.if && !decide(t.if, (atEventEc ??= triggerCheckContext(ctx, owner, atEvent, e, triggerSkillId(owner, t))))) {
          if (watched) st = withRefusal(st, e, owner, t, "if", JSON.stringify(failingLeaf(t.if, atEventEc)));
          continue;
        }
        if (t.chance !== undefined) {
          const roll = draw(ctx, st, "chance");
          st = roll.state;
          const passed = roll.value < evaluate(t.chance, (atEventEc ??= triggerCheckContext(ctx, owner, atEvent, e, triggerSkillId(owner, t))));
          if (ctx.replayed) st = { ...st, rolls: [...(st.rolls ?? []), { frame: e.frame, owner, trigger: t.id, kind: "chance", outcome: passed ? 1 : 0 }] };
          if (!passed) {
            if (watched) st = withRefusal(st, e, owner, t, "chance", `rolled ${roll.value.toFixed(3)}`);
            continue;
          }
        }
        if (watched) st = { ...st, triggerFirings: [...(st.triggerFirings ?? []), { frame: e.frame, owner, trigger: t.id, event: firingLabel(e) }] };
        const cooldown = t.cooldown === undefined ? 0 : Math.round(evaluate(t.cooldown, (atEventEc ??= triggerCheckContext(ctx, owner, atEvent, e, triggerSkillId(owner, t)))) * FPS);
        // A cooldown on the world's clock (KitTrigger.cooldownClock; engine assumption trigger-cooldowns) is held by
        // every later stop and hold (clock.ts shiftTriggerCooldowns) and, started inside a running one, by the rest of
        // it, as a buff created then is (buff-in-stop).
        const clocks = engineReading(ctx.scenario, "trigger-cooldowns");
        const world = cooldown > 0 && (clocks === "world" || (clocks === "kit" && t.cooldownClock === "world"));
        const inStop = world ? engineReading(ctx.scenario, "buff-in-stop") : "runs";
        const heldNow = inStop !== "runs" ? heldFromNow(st, e.frame, inStop === "ultimates") : 0;
        st = { ...st, triggerState: { ...st.triggerState, [key]: { readyAt: e.frame + cooldown + heldNow, count: (ts?.count ?? 0) + 1, ...(world ? { world: true as const } : {}) } } };
        if (castKey) st = { ...st, triggerState: { ...st.triggerState, [castKey]: { readyAt: 0, count: (st.triggerState[castKey]?.count ?? 0) + 1 } } };
        // Delayed, or at the event's frame after that frame's hits (afterHits with delay 0).
        if (t.delay || t.afterHits) {
          // A detached trigger's actions are the cast's own until their launch.
          const cast = e.type === "cast" && e.cast !== undefined && (!t.detached || t.launch !== undefined) ? { cast: { operator: e.operator, index: e.cast } } : undefined;
          const launch = t.detached && t.launch !== undefined && cast ? { detached: true as const, launchAt: e.frame + t.launch } : {};
          // On its cast's operator's clock (as the cast's hits), else its owner's.
          st = schedule(st, [{ kind: "action", frame: e.frame + (t.delay ?? 0), clock: { operator: cast?.cast.operator ?? owner }, owner, trigger: t.id, event: e, origin, ...cast, ...launch, ...(t.awaited ? { awaited: true } : {}), ...(t.afterHits ? { afterHits: true } : {}) }]);
          continue;
        }
        const r = runActions(ctx, st, t, owner, e, origin, atEvent);
        st = r.state;
        for (const x of r.events) queue.push(x);
      }
    }
  }
  return st;
}

/**
 * Does what a trigger says, as its owner, at the event's frame: its actions, in order; returns the events they
 * caused. `atEvent`: the state at its event, before
 * any trigger on it acted: a buff takes its values from it, as the
 * trigger's `if` does (Grizzled Edge sees the crystals its owner's Crush
 * consumes); delayed actions read the state when they run.
 */
export function runActions(ctx: TimelineContext, state: TimelineState, t: KitTrigger, owner: string, e: BattleEvent, origin: Origin | null, atEvent?: TimelineState): { state: TimelineState; events: BattleEvent[] } {
  let st = state;
  const events: BattleEvent[] = [];
  const frame = e.frame;
  const build = ctx.builds.get(owner) as Build;
  const panel = panelAt(ctx, owner, frame);
  let consumed = 0;
  // Worked out again only once an action has changed the state or what was consumed (round 65: once per read before).
  let ecOf: { readonly st: TimelineState; readonly consumed: number; readonly ec: EvalContext } | undefined;
  const ec = (): EvalContext => {
    if (ecOf === undefined || ecOf.st !== st || ecOf.consumed !== consumed) ecOf = { st, consumed, ec: evalContext(ctx.data, build, panel, triggerSkillId(owner, t), triggerSituation(ctx, owner, st, e, consumed)) };
    return ecOf.ec;
  };
  // Each action with its place in the trigger (triggerActionAt): a chosen option's actions run next, in place.
  const work = t.do.map((a, i) => ({ a, place: [i] }));
  for (let next = work.shift(); next; next = work.shift()) {
    const { a, place } = next;
    // An action of another reading of its kit's assumption (TriggerAction.reading: context.ts underReadings marks it).
    if (a.off) continue;
    if (a.if && !decide(a.if, ec())) {
      // A watched trigger's window it fired without (TriggerRefusal `openCombo`: the probe's record).
      if (a.kind === "openCombo" && ctx.scenario.watchTriggers?.some((w) => w === `${owner}:${t.id}` || w === `${owner}:*`)) {
        st = { ...st, triggerRefusals: [...(st.triggerRefusals ?? []), { frame, owner, trigger: t.id, event: firingLabel(e), reason: "openCombo", detail: JSON.stringify(failingLeaf(a.if, ec())) }] };
      }
      continue;
    }
    switch (a.kind) {
      case "openCombo": {
        // An operator's own combo doesn't open its window, except a window of its own skills (its next sequence).
        if (!a.skills && origin && origin.operator === owner && origin.kind === "combo") break;
        // While every combo the window is for is on cooldown (the regular window: those without one of their own, and
        // cast with one), the engine assumption `combo-window-cooldown` (in-game test 60, decided by the logs in round
        // 47: the trigger is kept): the window opens from the trigger, or from the cooldown's end, or not at all.
        const own = ownWindowSkills(ctx, owner);
        const combos = (ctx.kits.get(owner)?.skills ?? []).filter((s) => s.kind === "combo" && (a.skills ? a.skills.includes(s.skillId) : s.comboWindow !== false && !own.has(s.skillId)));
        // What the trigger saw, and when, whether the window opens or the cooldown keeps it shut (element "window").
        // A reaction's element for the window: the infliction it consumed, or (engine assumption window-reaction) its own.
        const seen = windowSourceOf(ctx, e);
        // …and the battle event itself (WindowOpener: a record for the views, round 60).
        const event = windowOpenerOf(e);
        if (seen) for (const key of a.skills ? a.skills.map((id) => `${owner}>${id}`) : [owner]) st = { ...st, comboTrigger: { ...st.comboTrigger, [key]: { source: seen, frame } } };
        const ready = combos.length > 0 ? Math.min(...combos.map((s) => st.readyAt[s.skillId] ?? 0)) : 0;
        const blocked = ready > frame;
        // …or the action's own (TriggerAction openCombo `onCooldown`: a kit reading, round 53's typhoeus-combo-kept).
        const onCooldown = a.onCooldown ?? engineReading(ctx.scenario, "combo-window-cooldown");
        if (blocked && onCooldown === "shut") {
          for (const key of a.skills ? a.skills.map((id) => `${owner}>${id}`) : [owner]) st = withWindowEvent(ctx, st, { frame, key, kind: "shut", by: t.id, ready, ...(seen ? { source: seen } : {}), event, ...windowBefore(st.comboWindow[key]) });
          break;
        }
        // …its timer paused while its operator's ultimate holds her channel (engine assumption combo-window-ultimate `held`).
        const until = (blocked && onCooldown === "ready" ? ready : frame) + (a.seconds === undefined ? (a.whileBuff ? Infinity : COMBO_WINDOW_FRAMES) : Math.round(evaluate(a.seconds, ec()) * FPS)) + ultimateChannelHold(ctx, st, owner, frame);
        for (const key of a.skills ? a.skills.map((id) => `${owner}>${id}`) : [owner]) {
          // The window keeps the largest count of the events that opened it (Si's finisher reads it; the engine
          // assumption `combo-window-count`, test 10: or the latest).
          // A window the cooldown kept (opened before the combo was ready) is replaced by an event after it, not
          // merged with it (round 47: 9c0b's and f4d7's Si, whose finisher read a count kept from inside the cooldown).
          // So is one a press ran in (combo-window-press `kept`: its count was used).
          const kept = st.comboWindow[key];
          const open = kept && (kept.pressed || (!blocked && kept.from < ready)) ? undefined : kept;
          const count = engineReading(ctx.scenario, "combo-window-count") === "latest" ? eventCountOf(e) : Math.max(eventCountOf(e), open && open.until >= frame ? open.count : 0);
          // …and what the latest event that opened or refreshed it was (Antal's combo repeats it: assumed, the data overwrites it).
          const source = seen ?? (open && open.until >= frame ? open.source : undefined);
          // …and, where that event was a reaction read by its own element, the infliction it consumed (casting.ts: a
          // press at the reaction's instant reads that one).
          const consumedSource = seen ? eventSourceOf(e) : undefined;
          const differs = consumedSource !== undefined && JSON.stringify(consumedSource) !== JSON.stringify(seen);
          st = { ...st, comboWindow: { ...st.comboWindow, [key]: { from: frame, until, count, ...(source ? { source } : {}), ...(differs ? { consumedSource } : {}), ...(a.whileBuff ? { whileBuff: a.whileBuff } : {}), by: t.id, event } } };
          // Its history (TimelineState.windowEvents): opened where none was open, refreshed where it merged with the open
          // one, replaced where it took the place of an open one it doesn't merge with.
          const kind = !kept || kept.until < frame ? "opened" : open === kept ? "refreshed" : "replaced";
          st = withWindowEvent(ctx, st, { frame, key, kind, until, count, by: t.id, ...(seen ? { source: seen } : {}), event, ...(a.whileBuff ? { whileBuff: a.whileBuff } : {}), ...windowBefore(kept) });
        }
        break;
      }
      case "apply": {
        const ai = artsIntensity(ctx, st, owner, frame);
        for (const app of a.applies) {
          if (app.if && !decide(app.if, ec())) continue;
          const resolved = resolveApplication(app, (v) => evaluate(v, ec()), eventSourceOf(e), st.comboTrigger[owner]?.source);
          if (!resolved) continue;
          const side = st;
          // A stage's status rules on what it did (EnemyData.statusRules), its SP on the team: as a hit's (landing.ts).
          const staged = withStageRules(ctx, st, applyToEnemy(withLoggedReactionLevel(ctx, expireStatus(st.enemy, frame), resolved, frame, owner), resolved, frame, owner, ai, (key) => skillValue(ctx.data, panel, build, triggerSkillId(owner, t), key), statusTweaks(ctx, st, owner, frame), () => attackerSide(side, owner, frame)), frame, owner, ai);
          st = staged.st;
          const r = staged.r;
          const fromKind = origin && origin.operator === owner ? origin.kind : "none";
          const d = delayBursts(ctx, { ...st, enemy: holdNewStatuses(ctx, st, st.enemy, r.state, frame) }, r.events, fromKind);
          for (const x of r.events) if (x.kind === "consumed") consumed += x.stacks;
          if (ctx.beforeDamage && d.now.some((x) => x.kind === "reaction" && x.status === "combustion")) {
            // A Combustion keeps the attacker side with what the triggers on its application give (retakeCombustionSnapshots):
            // those acting before damage run first, as for a hit's (landing.ts landHit), then its damage, then the others.
            const now = asEvents(d.now, fromKind);
            st = retakeCombustionSnapshots(runTriggers(ctx, d.state, now, origin, (x) => x.beforeDamage === true, false), d.now);
            const crits: StatusCrits = new Map();
            st = recordStatus(ctx, st, d.now, r.state, undefined, d.state, crits);
            st = runTriggers(ctx, st, asEvents(d.now, fromKind, undefined, crits), origin, (x) => !x.beforeDamage);
            continue;
          }
          const crits: StatusCrits = new Map();
          st = recordStatus(ctx, d.state, d.now, r.state, undefined, undefined, crits);
          events.push(...asEvents(d.now, fromKind, undefined, crits));
        }
        break;
      }
      case "gain":
      {
        const was = st.stacks[owner] ?? {};
        st = { ...st, stacks: gainStacks(ctx, st.stacks, owner, a.gains, ec()) };
        events.push({ type: "stacks", frame, operator: owner, changed: changedStacks(was, st.stacks[owner] ?? {}) });
      }
        break;
      case "energy": {
        const v = evaluate(a.value, ec());
        st = gainEnergy(ctx, st, owner, a.percentOfMax ? v * maxEnergy(ctx, owner) : v, frame, { ...(a.ignoreEfficiency ? { ignoreEfficiency: true } : {}), ...(a.ignoreBlock ? { ignoreBlock: true } : {}), source: `kit:${t.id}` });
        break;
      }
      case "clearEnergy":
        st = { ...st, energy: { ...st.energy, [owner]: 0 }, energySpent: { ...st.energySpent, [owner]: (st.energySpent[owner] ?? 0) + (st.energy[owner] ?? 0) } };
        break;
      case "sp":
        {
          const amount = evaluate(a.value, ec());
          const grant = spGrantOf(ctx, triggerSkillId(owner, t), a.value, a.spKind);
          // Who obtains it: the owner, or the controlled operator for a pickup it touches (TriggerAction sp `by`).
          const obtainer = a.by === "controlled" ? st.controlled : owner;
          st = gainSp(st, amount, frame, grant.kind, { operator: obtainer, source: `kit:${t.id}` }, grant.sourceType);
          if (amount > 0) events.push({ type: "sp", frame, operator: obtainer, amount, kind: origin && origin.operator === obtainer ? origin.kind : "none", natural: grant.kind === "natural", ...(grant.sourceType !== undefined ? { sourceType: grant.sourceType } : {}) });
        }
        break;
      case "buff": {
        const def = ctx.kits.get(owner)?.buffs.find((x) => x.id === a.buff);
        if (!def) throw new EngineError(`${owner} has no buff ${a.buff}`);
        const subject = a.to === "eventSubject" ? [e.type === "heal" ? e.target : e.operator] : undefined;
        const layers = a.layers === undefined ? 1 : Math.max(0, Math.round(evaluate(a.layers, ec())));
        // This application's own duration (the same buff, so one layer cap: BuffApplication.duration).
        const applying = a.duration !== undefined ? { ...def, duration: a.duration } : def;
        let applied: ActiveBuff | null = null;
        for (let i = 0; i < layers; i++) {
          const r = addBuff(ctx, st, owner, triggerSkillId(owner, t), applying, frame, triggerSituation(ctx, owner, atEvent ?? st, e, consumed), subject, a.untilFrame);
          st = r.state;
          if (r.applied) applied = r.buff;
        }
        if (applied) events.push(buffAppliedEvent(ctx, frame, owner, def, origin && origin.operator === owner ? origin.kind : "none", applied));
        break;
      }
      case "extendBuff": {
        const buffs = extendBuff(st.buffs, a.buff, owner, frame, Math.round(evaluate(a.seconds, ec()) * FPS), a.atLeast === true);
        if (buffs) st = rebaseCooldowns(ctx, st, { ...st, buffs }, frame);
        break;
      }
      case "heal":
        events.push(...healEvents(ctx, st, owner, a.target === "eventOperator" ? [e.operator] : a.target, frame, a.healKind ?? "none"));
        break;
      case "endBuff": {
        const r = a.to === "eventSubject"
          ? endBuffFor(st.buffs, a.buff, owner, frame, e.type === "heal" ? e.target : e.operator, ctx.scenario.team.map((b) => b.operator))
          : endBuff(st.buffs, a.buff, owner, frame, a.layers);
        // For one member only: the buff goes on for the others (the state changes, no buffEnded); a recovery rate it gave
        // that member's combo cooldown stops, as when it ends (rebaseCooldowns).
        if (!r.ended && a.to === "eventSubject") st = rebaseCooldowns(ctx, st, { ...st, buffs: r.buffs }, frame);
        if (r.ended) {
          st = rebaseCooldowns(ctx, st, { ...st, buffs: r.buffs }, frame);
          events.push(buffEndedEvent(r.gone, frame, true));
        }
        break;
      }
      case "endControl":
        st = endControl(st, a.status, frame);
        break;
      case "timeDilation":
        // A hit-stop on the owner's own clock and the enemy's (its effectTargets): clock.ts dilateClocks. A skill's own
        // needs a target (CheckEntityNum ≥ 1): none while the enemy is away.
        if (!("skill" in a) || !enemyAwayAt(ctx.scenario, frame)) st = dilateClocks(ctx, st, owner, frame, a);
        break;
      case "link": {
        const n = Math.max(0, Math.round(evaluate(a.count ?? 1, ec())));
        const until = frame + Math.round(evaluate(a.seconds ?? LINK_FRAMES / FPS, ec()) * FPS);
        st = { ...st, link: [...st.link.filter((f) => f > frame), ...Array.from({ length: n }, () => until)] };
        // Link stacks are the team's: every member gains them (BattleEvent linkGained).
        if (n > 0) events.push(...ctx.scenario.team.map((b): BattleEvent => ({ type: "linkGained", frame, operator: b.operator, from: owner, count: n })));
        break;
      }
      case "endAction": {
        const r = endCurrentSkill(st, owner, frame);
        st = rebaseCooldowns(ctx, st, { ...r.state, acting: Object.fromEntries(Object.entries(r.state.acting).filter(([k]) => k !== owner)) }, frame);
        events.push(...r.events);
        break;
      }
      case "jump": {
        const cur = st.acting[owner];
        if (!cur || cur.skill !== a.skill || cur.cast === undefined) break;
        // The playhead: real frames since the start, plus what jumps skipped, in skill frames.
        const playhead = playheadOf(cur, frame);
        if (playhead < a.from || playhead >= a.until || a.to <= playhead) break;
        const r = takeJump(st, { kind: "jump", frame, clock: { operator: owner }, cast: { operator: owner, index: cur.cast }, operator: owner, from: playhead, to: a.to });
        st = rebaseCooldowns(ctx, st, r.state, frame);
        events.push(...r.events);
        break;
      }
      case "judgeJump": {
        const cur = st.acting[owner];
        if (!cur || cur.skill !== a.skill || cur.cast === undefined) break;
        const playhead = playheadOf(cur, frame);
        if (playhead >= a.at) break;
        const skill = ctx.kits.get(owner)?.skills.find((s) => s.skillId === a.skill);
        const kit = skill?.jumps?.find((k) => k.at === a.at && !k.off);
        const data = timingOf(ctx, a.skill).jumps.find((j) => j.conditional && j.at === a.at && (kit?.to === undefined || kit.to === j.to));
        if (!skill || !kit || !data) break;
        const index = cur.cast;
        // A replayed cast whose landing from this frame on the log pinned before it has passed the data's check already,
        // that landing after it (0c14 187.95 s: Rossi's Lift logged 3 frames before the kit's 35, its own Vulnerable
        // stack then read as one from before): the cast's own judgement stands.
        const after = new Set(skill.hits.filter((h) => (h.frames ?? []).some((f) => f >= playhead && f <= a.at)).map((h) => h.id));
        let passed = false;
        for (let i = hitCount(st) - 1; i >= 0 && !passed; i--) {
          const h = hitAt(st, i) as LandedHit;
          if (h.frame < cur.frame) break;
          passed = h.operator === owner && h.cast === index && after.has(h.hitId);
        }
        if (passed) break;
        const taken = kit.if === undefined || decide(kit.if, ec());
        const mine = (x: (typeof st.scheduled)[number]) => x.kind === "jump" && !x.end && x.then === undefined && ofCast(x, owner, index) && x.from === a.at && x.to === data.to;
        const has = st.scheduled.some(mine);
        if (!taken && has) st = { ...st, scheduled: st.scheduled.filter((x) => !mine(x)) };
        else if (taken && !has) st = schedule(st, [{ kind: "jump", frame: frame + (a.at - playhead), clock: { operator: owner }, cast: { operator: owner, index }, operator: owner, from: a.at, to: data.to }]);
        break;
      }
      case "cancelHits":
        st = { ...st, scheduled: st.scheduled.filter((h) => !(h.kind === "hit" && h.operator === owner && h.trigger?.id === a.trigger)) };
        break;
      case "cooldown": {
        const who = a.who === "self" ? owner : a.who === "eventOperator" ? e.operator : ctx.scenario.team[a.who.slot]?.operator;
        if (!who) break;
        const v = evaluate("seconds" in a ? a.seconds : "fraction" in a ? a.fraction : "set" in a ? a.set : a.setFraction, ec());
        const readyAt = { ...st.readyAt };
        for (const s of ctx.kits.get(who)?.skills ?? []) {
          if (s.kind !== a.skills) continue;
          // Setting starts a cooldown whether one runs or not: of `set` seconds, or that fraction of the skill's own full cooldown.
          if ("set" in a || "setFraction" in a) {
            readyAt[s.skillId] = cooldownEnd(ctx, st.buffs, who, s, frame, Math.round("set" in a ? v * FPS : v * skillCosts(ctx, who, s.skillId, frame).cooldownFrames));
            continue;
          }
          // Changes apply only to a running one.
          if ((readyAt[s.skillId] ?? 0) <= frame) continue;
          // A fraction is of the skill's full cooldown (assumed; in-game test 36).
          const change = Math.round("seconds" in a ? v * FPS : v * skillCosts(ctx, who, s.skillId, frame).cooldownFrames);
          // At a recovery rate (attribute 93) the change is to what's left at rate 1.
          if (ctx.comboRates && s.kind === "combo") readyAt[s.skillId] = rateReady(ctx, st.buffs, who, frame, rateProgress(ctx, st.buffs, who, frame, readyAt[s.skillId] ?? 0) + change);
          else readyAt[s.skillId] = Math.max(frame, (readyAt[s.skillId] ?? 0) + change);
        }
        st = { ...st, ...readySettings(st, readyAt, who, frame, () => `trigger ${owner}:${t.id}`) };
        break;
      }
      case "cast": {
        // A follow-up the owner casts by itself (CastSkill): no control, cost or cooldown; it ends the owner's current skill.
        const r = castSkill(ctx, st, owner, a.skill, frame, true);
        st = r.state;
        events.push(...r.events);
        break;
      }
      case "castEvent":
        // An entity's cast: the event alone (no action, cost or timeline for the owner).
        events.push({ type: "cast", frame, operator: owner, skillId: a.skill, kind: a.as, finisher: false, controlled: false, followUp: true, beside: true });
        break;
      case "hits": {
        const [index, ...nested] = place as [number, ...number[]];
        const pending: PendingHit[] = [];
        // `now`: its frame-0 hits land as the action runs, before the trigger's next action (a DamageAction inside an event handler).
        const landNow: PendingHit[] = [];
        // A buff's or entity's timeline (`world`) is held by every slow-down, its owner's own too; else the owner's clock.
        const clock: Clock = a.world ? "world" : { operator: owner };
        for (const h of a.hits) {
          // A count that's a value is judged as the action runs.
          (typeof h.count === "number" ? (h.frames ?? Array.from({ length: h.count }, () => 0)) : landingFrames(h, evaluate(h.count, ec()))).forEach((f, i) => {
            const p: PendingHit = {
              kind: "hit", frame: frame + f, clock, operator: owner, skillId: triggerSkillId(owner, t), hitId: h.id, sp: 0, trigger: { id: t.id, action: index, ...(nested.length ? { nested } : {}) },
              // A replayed fight's record of the firing (LandedHit.fired): nothing reads it to decide.
              ...(ctx.replayed ? { fired: { trigger: t.id, frame: e.frame, event: firingLabel(e), ...(e.type === "buffEnded" && e.recordedFrom !== undefined ? { fromBuff: { buff: `${e.operator}:${e.buff}`, appliedAt: e.recordedFrom } } : {}) } } : {}),
              ...(h.branch ? { branch: `${owner}:${t.id}:${frame}:${h.branch}:${i}` } : {}), ...(h.fixedDamage !== undefined ? { fixed: evaluate(h.fixedDamage, ec()) } : {}),
              // A tick's hit with an ATK snapshot keeps the attacker side its buff took when applied.
              ...(h.atkSnapshot && e.type === "buffTick" && e.snapshot ? { snapshot: e.snapshot } : {}),
              // The tick at its buff's application lands before the buff's own modifiers act (KitBuff.tickOnApply).
              ...(e.type === "buffTick" && e.first ? { firstTickOf: { owner: e.operator, id: e.buff, appliedAt: e.frame } } : {}),
            };
            (a.now && f === 0 ? landNow : pending).push(p);
          });
        }
        st = schedule(st, pending);
        for (const p of landNow) st = landHit(ctx, st, p);
        break;
      }
      case "choose": {
        // One roll whatever the weights, so the stream doesn't depend on them.
        const weights = a.options.map((o) => evaluate(o.weight, ec()));
        if (weights.some((w) => !(w >= 0))) throw new EngineError(`${owner} trigger ${t.id}: choose weights must be ≥ 0 (${weights.join(", ")})`);
        const roll = draw(ctx, st, "chance");
        st = roll.state;
        const total = weights.reduce((x, w) => x + w, 0);
        if (total === 0) break;
        // Option i covers [Σ_{<i} w, Σ_{≤i} w) of the roll × Σ w (rounding past the end: the last positive one).
        const r = roll.value * total;
        let chosen = -1;
        for (let i = 0, sum = 0; i < weights.length; i++) {
          const w = weights[i] as number;
          if (w === 0) continue;
          chosen = i;
          sum += w;
          if (r < sum) break;
        }
        // A logged fight's outcome where the log shows it (TimelineScenario.loggedChoices), the roll drawn all the same.
        const logged = ctx.scenario.loggedChoices?.find((c) => c.owner === owner && c.trigger === t.id && c.from <= frame && frame <= c.to && c.place.length === place.length && c.place.every((x, i) => x === place[i]));
        if (logged && (weights[logged.option] ?? 0) > 0) chosen = logged.option;
        if (ctx.replayed) st = { ...st, rolls: [...(st.rolls ?? []), { frame, owner, trigger: t.id, kind: "choose", outcome: chosen, ...(logged && chosen === logged.option ? { logged: true as const } : {}) }] };
        work.unshift(...(a.options[chosen]?.do ?? []).map((x, j) => ({ a: x, place: [...place, chosen, j] })));
        break;
      }
    }
  }
  return { state: st, events };
}

/** What a trigger fired on, for its landings' record (TriggerFiring.event): the event's type, operator and skill or status. */
export function firingLabel(e: BattleEvent): string {
  if (e.type === "hit" || e.type === "cast") return `${e.type} ${e.operator} ${e.skillId}`;
  if (e.type === "status") return `status ${e.operator} ${e.event.kind}${"element" in e.event ? ` ${e.event.element}` : ""}`;
  return "operator" in e && typeof e.operator === "string" ? `${e.type} ${e.operator}` : e.type;
}

/**
 * The battle event that ran a window's openCombo, as TimelineState.comboWindow and its WindowEvent keep it
 * (WindowOpener; round 60, the round-59-combo-windows report point 4).
 */
function windowOpenerOf(e: BattleEvent): WindowOpener {
  if (e.type === "status") {
    const s = e.event;
    const what = "status" in s ? s.status : "element" in s ? s.element : undefined;
    const forced = (s.kind === "reaction" && s.consumed === null) || (s.kind === "physical" && s.forced);
    return { type: e.type, kind: s.kind, ...(what !== undefined ? { what } : {}), operator: e.operator, ...(forced ? { forced: true as const } : {}) };
  }
  if (e.type === "hit" || e.type === "cast") return { type: e.type, kind: e.kind, what: e.skillId, operator: e.operator };
  if (e.type === "buffApplied" || e.type === "buffEnded" || e.type === "buffTick") return { type: e.type, what: e.buff, operator: e.operator };
  return { type: e.type, operator: e.operator };
}

/**
 * What an event that opens a combo window gives `element: "window"` (Arcane's touch) and the window's repeated source
 * (Antal's combo): eventSourceOf, with a reaction's own element instead of the one it consumed under engine
 * assumption `window-reaction` `applied` or `press` (fc63a2001251 81.47 s, e30b 39.37 s; in-game test 33).
 */
function windowSourceOf(ctx: TimelineContext, e: BattleEvent): ReturnType<typeof eventSourceOf> {
  if (e.type === "status" && e.event.kind === "reaction" && e.event.consumed && engineReading(ctx.scenario, "window-reaction") !== "consumed") return { kind: "infliction", element: e.event.element };
  return eventSourceOf(e);
}
