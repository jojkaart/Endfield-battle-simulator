// Casting a skill, ending one, jumps on a cast's timeline, a dive's jump.

import type { Build } from "../build.ts";
import { decide, evalContext, hitAvailable, type Situation } from "../damage.ts";
import { type KitHit, type KitSkill, landedCountsAt, type LandedCount, landingFrames, type SkillTiming, type StackRequirement } from "../model.ts";
import { EngineError } from "../errors.ts";
import { allActions, type BattleEvent } from "../events.ts";
import { type EvalContext, evaluate } from "../expr.ts";
import { activeAt, type ActiveBuff, buffEndedEvents, reaches } from "../buffs.ts";
import { FPS } from "../units.ts";
import { FINISHER_SP_SOURCE_TYPE } from "../constants.ts";
import { type Acting, type Cast, type Origin, type PendingEnergy, type PendingHit, type PendingJump, type Scheduled, type TimelineContext, type TimelineState, windowBefore, withWindowEvent } from "./state.ts";
import { DIVE, ENERGY, JUMP, linkValue, SP } from "./rules.ts";
import { kitSkill, panelAt, skillCosts, timingOf } from "./context.ts";
import { pathSlowdowns, slowDown } from "./clock.ts";
import { engineReading } from "../assumptions.ts";
import { castCooldowns, gainEnergy, readySettings, rebaseCooldowns, skillSpGain, spAt, spCostAt, spGrantOf } from "./resources.ts";
import { besideAt, chainAfter, playheadOf, windowKey } from "./timing.ts";
import { situationAt } from "./situation.ts";
import { cancelCast, jumpCast, ofCast, ofKind, schedule } from "./schedule.ts";
import { controlChange } from "./teammates.ts";
import { draw } from "./landing.ts";

/**
 * A reaction that opened or refreshed a combo's window this many frames before its press or less is at the press's
 * instant (castSkill's windowSource, engine assumption `window-reaction` `press`). The log replay places a combo from
 * its landings, here Arcane's touch at frame 15: 1 to 9 frames after the reaction in the logs whose touch took the
 * consumed infliction (e30b 5, 6a02 8, beff 9; 2495's Solidification 1, which took its own Cryo), 17 and more where it
 * took the applied one (fc63 17, e30b 25, c28e 34). Round 38: neither the press's logged ms (6a02: 510 ms after the
 * Corrosion, consumed; 2495: the same ms, applied) nor "a reaction refreshing an open window" (the same seven logs,
 * one hold-out worse) fits better: docs/tried/2026-12-03-window-reaction-refresh-or-logged-press.diff.
 */
const SAME_INSTANT_FRAMES = 10;

/**
 * What only a replayed cast tells castSkill (round 36 of the friction rounds, the round-38-window-element report point 2:
 * a "logged press" rule for window-reaction threaded its own `pressedAt` through three files,
 * docs/tried/2026-12-03-window-reaction-refresh-or-logged-press.diff). A simulation never passes it (drivers.ts
 * replayCast does, from packages/logs LoggedCast.pressedAt), so a reading of it is a replay reading
 * (replay-assumptions.ts). Read by nothing yet: a variant reads it here, in one file.
 */
export interface CastSkillOptions {
  /** The frame of the cast's logged press (its own cast event), where the log shows one near its placed frame. */
  readonly pressedAt?: number;
  /**
   * The frame its cooldown starts from instead of its own (at most it): a combo the replay placed inside a teammate's
   * ultimate stop, whose press the game took earlier (packages/logs replayrun.ts heldPress, replay reading
   * `combo-press-in-stop`; round 59).
   */
  readonly cooldownFrom?: number;
  /**
   * A teammate's own basic attack (teammates.ts teammateAttack): its acting record is `auto` and its cast record
   * `teammate`, both made so here (round 83: teammateAttack rewrote both after the cast, the fight's whole cast list
   * copied twice per teammate attack, 2.4 KB a landing of the Si team's rule run).
   */
  readonly teammate?: true;
}

/**
 * Which of a cast's landings its jumps and ends decided at the cast leave (the planned ones), in frame order: the
 * cast's scheduled items run through jumpCast and cancelCast as takeJump and the cast's end will (events and
 * triggers that jump or cut the cast later can't be foreseen here).
 */
function plannedLandings(own: readonly PendingHit[], planned: readonly PendingJump[], operator: string, index: number): PendingHit[] {
  // Tagged by position, as jumpCast copies what it moves.
  let list: readonly Scheduled[] = [...own.map((p, i) => ({ ...p, ref: String(i) })), ...planned];
  for (;;) {
    const jumps = ofKind(list, "jump");
    if (jumps.length === 0) break;
    const j = jumps.reduce((a, b) => (b.frame < a.frame ? b : a));
    list = list.filter((x) => x !== j);
    list = j.end ? cancelCast(list, operator, index, j.frame) : jumpCast(list, operator, index, j.frame, j.to - j.from);
  }
  const left = new Set(ofKind(list, "hit").map((h) => Number(h.ref)));
  return own.filter((_, i) => left.has(i)).sort((a, b) => a.frame - b.frame);
}

/**
 * A cast's landings of its hits with a random landed count (KitHit.landedCount; docs/design/damage.md "Damage
 * distributions"), out of the L planned ones: at the expected count every one lands, marked with L (landing.ts
 * scales its damage and Stagger by E[N] / L); with rolled crits N is drawn from the observed counts and N of the L
 * chosen uniformly (stream `landed`); TimelineOptions.landedCounts takes the fewest or most, the first landings.
 * A logged fight's replay (TimelineContext.replayed) leaves them to replayCast, which lands the ones the log shows.
 */
function landedCounts(ctx: TimelineContext, st: TimelineState, skill: KitSkill, pending: readonly PendingHit[], planned: readonly PendingJump[], operator: string, index: number): { state: TimelineState; pending: readonly PendingHit[] } {
  const hits = skill.hits.filter((h): h is KitHit & { landedCount: LandedCount } => h.landedCount !== undefined);
  if (hits.length === 0 || ctx.replayed) return { state: st, pending };
  const potential = (ctx.builds.get(operator) as Build).potential;
  const how = ctx.scenario.options.landedCounts ?? (ctx.scenario.options.crit === "rolled" ? "rolled" : "expected");
  let state = st;
  let out = pending;
  for (const h of hits) {
    const own = out.filter((p) => p.hitId === h.id && !p.trigger);
    if (own.length === 0) continue;
    const kept = plannedLandings(own, planned, operator, index);
    const counts = landedCountsAt(h.landedCount, potential);
    if (Math.max(...counts) > kept.length) throw new EngineError(`${operator} ${skill.skillId} hit ${h.id}: an observed landed count of ${Math.max(...counts)}, but the cast plans ${kept.length} landings`);
    if (how === "expected") {
      out = out.map((p) => (own.includes(p) ? { ...p, landedOf: kept.length } : p));
      continue;
    }
    let chosen: readonly PendingHit[];
    if (how === "rolled") {
      let r = draw(ctx, state, "landed");
      state = r.state;
      const n = counts[Math.min(counts.length - 1, Math.floor(r.value * counts.length))] as number;
      // The first n of a partial Fisher–Yates shuffle.
      const order = kept.map((_, i) => i);
      for (let i = 0; i < n; i++) {
        r = draw(ctx, state, "landed");
        state = r.state;
        const j = i + Math.min(order.length - i - 1, Math.floor(r.value * (order.length - i)));
        [order[i], order[j]] = [order[j] as number, order[i] as number];
      }
      chosen = order.slice(0, n).map((i) => kept[i] as PendingHit);
    } else chosen = kept.slice(0, how === "least" ? Math.min(...counts) : Math.max(...counts));
    const dropped = kept.filter((p) => !chosen.includes(p));
    if (dropped.some((p) => p.sp > 0 || p.usesUp)) throw new EngineError(`${operator} ${skill.skillId} hit ${h.id}: a landing a random landed count may drop carries the cast's SP or uses stacks up`);
    out = out.filter((p) => !dropped.includes(p));
  }
  return { state, pending: out };
}

/** Whether two skill lists name the same skills. */
const sameSkills = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));

/** A cast's jumps and ends: the unconditional ones, and conditional ones whose kit condition holds at the cast. */
function castJumps(timing: SkillTiming, skill: KitSkill, ec: () => EvalContext, operator: string, cast: number, frame: number): PendingJump[] {
  const taken = timing.jumps.filter((j) => !j.conditional || skill.jumps?.some((k) => k.at === j.at && (k.to === undefined || k.to === j.to) && !k.off && (k.if === undefined || decide(k.if, ec()))));
  const of = { kind: "jump", clock: { operator }, cast: { operator, index: cast }, operator } as const;
  return [
    ...taken.map((j) => ({ ...of, frame: frame + j.at, from: j.at, to: j.to })),
    ...timing.ends.map((e) => ({ ...of, frame: frame + e, from: e, to: e, end: true as const })),
  ];
}

/**
 * A cast's slow-downs along the path its jumps decided at the cast take: one
 * in a skipped segment or after the action's own end never starts, and one
 * after a jump starts that much sooner (skill frames). Event-driven jumps
 * (a trigger's `jump`) can't be foreseen here.
 */
function plannedSlowdowns(timing: SkillTiming, planned: readonly PendingJump[]): SkillTiming["slowdowns"] {
  return pathSlowdowns(timing, planned.filter((x) => !x.end));
}

/**
 * A jump on an operator's current cast at its frame: what the cast has
 * still to do in the skipped frames doesn't happen (its own hits, delayed
 * actions, team energy, jumps; detached hits go on), what's after comes
 * that much sooner, and a buff that ends with the cast and would end in the
 * skipped frames ends now. A hold of the operator's clock that started on
 * the jump's own frame (a Stagger break by a hit on it: hits come before
 * jumps in a frame) has moved the cast's later items, not the jump: the
 * action's playhead stands that much before the jump's frame, and the
 * skipped part ends that much later (jumpCast `held`).
 */
export function takeJump(st: TimelineState, j: PendingJump): { state: TimelineState; events: BattleEvent[] } {
  const cur = st.acting[j.operator] as Acting;
  const at = j.frame;
  const length = j.to - j.from;
  const index = j.cast.index;
  const held = Math.max(0, j.from - playheadOf(cur, at));
  const until = at + length + held;
  const ending = st.buffs.filter((b) => b.owner === j.operator && b.endsWithCast === index && b.expiresAt > at && b.expiresAt < until);
  const events: BattleEvent[] = buffEndedEvents(ending, at, false);
  return {
    state: {
      ...st,
      // What's scheduled for the cast in the skipped frames is dropped, what's after comes sooner (a detached hit or
      // action not launched yet moves with its launch; a replayed landing pinned at its logged frame stays there).
      scheduled: jumpCast(st.scheduled, j.operator, index, at, length, held),
      buffs: st.buffs.flatMap((b) => (ending.includes(b) ? [] : b.owner === j.operator && b.endsWithCast === index && b.expiresAt >= until ? [{ ...b, expiresAt: b.expiresAt - length, skipped: (b.skipped ?? 0) + length }] : [b]))
        // A buff attached to the cast (whileCasting) ends with it, that much sooner.
        .map((b) => (b.whileCasting && b.cast === index && b.whileCasting.until > at ? { ...b, whileCasting: { ...b.whileCasting, until: Math.max(at, b.whileCasting.until - length) } } : b)),
      acting: { ...st.acting, [j.operator]: { ...cur, skips: [...(cur.skips ?? []), { from: j.from, to: j.to, at, length }] } },
    },
    events,
  };
}

/**
 * The jump a dive starts with: it ends the operator's current action as a
 * skill's start would (a plunging attack may interrupt anything:
 * priorityOf; assumed for the jump too, as Endaxis has it), and the
 * operator is in the air (the action JUMP) until the dive's fall, its
 * start skill, `rise` frames later (when its kit has that skill), and the
 * landing `fall` frames after that; without the start skill, the landing
 * comes `rise + fall` frames after the jump. Each part happens only while
 * the one before is still the operator's current action. Assumed: the
 * jump keeps no basic-attack chain (the landing clears it).
 */
export function jumpToDive(ctx: TimelineContext, advanced: TimelineState, operator: string, dive: { readonly start?: string; readonly end: string }, frame: number): { state: TimelineState; events: BattleEvent[] } {
  const ended = endCurrentSkill(advanced, operator, frame);
  const s = ended.state;
  const index = s.casts.length;
  const start = dive.start !== undefined && ctx.kits.get(operator)?.skills.some((x) => x.skillId === dive.start) ? dive.start : undefined;
  const part = { kind: "jump", clock: { operator }, cast: { operator, index }, operator, from: 0, to: 0 } as const;
  const next: PendingJump = start !== undefined ? { ...part, frame: frame + DIVE.rise, then: start, landing: dive.end } : { ...part, frame: frame + DIVE.rise + DIVE.fall, then: dive.end };
  // In the cast list as the action "jump" (no cast event: nothing listens to a jump).
  const cast: Cast = { frame, operator, skill: JUMP, spAfter: s.sp, energyAfter: s.energy[operator] ?? 0 };
  const state = rebaseCooldowns(ctx, advanced, { ...s, acting: { ...s.acting, [operator]: { skill: JUMP, frame, cast: index } }, casts: [...s.casts, cast], scheduled: [...s.scheduled, next] }, frame);
  return { state, events: ended.events };
}

/** Whether a kit trigger's actions cast a skill (a follow-up: CastSkill on a skill's timeline) or hold their owner's running cast (a hit-stop). */
function actsOnOwnCast(ctx: TimelineContext, owner: string, trigger: string): boolean {
  return (ctx.kits.get(owner)?.triggers ?? []).some((t) => t.id === trigger && allActions(t.do).some((a) => a.kind === "cast" || (a.kind === "timeDilation" && a.operator)));
}

/**
 * Ends an operator's current skill at a frame: its hits still to land are
 * cancelled, unless already on their way (detached), and so are its
 * delayed cast-trigger actions; the buffs that end with it end (their
 * `buffEnded` events are returned). `keep`: true keeps everything it has to
 * come, a function what it says (replayCast `keepPrevious`).
 */
export function endCurrentSkill(advanced: TimelineState, operator: string, frame: number, keep: boolean | ((x: Scheduled) => boolean) = false): { state: TimelineState; events: BattleEvent[] } {
  const keepHits = keep === true;
  // The current skill's cast (a skill cast beside it isn't the current one).
  const prevCast = advanced.acting[operator]?.cast ?? advanced.casts.findLastIndex((c) => c.operator === operator);
  const endsNow = advanced.buffs.filter((b) => b.owner === operator && b.endsWithCast !== undefined && b.endsWithCast === prevCast && b.expiresAt > frame);
  // A replayed cast whose logged hits go on after the next one started (replayCast keepPrevious) keeps what's to come.
  const state = keepHits ? { ...advanced, buffs: advanced.buffs.filter((b) => !endsNow.includes(b)) } : {
    ...advanced,
    scheduled: cancelCast(advanced.scheduled, operator, prevCast, frame, typeof keep === "function" ? keep : undefined),
    // A buff attached to the cast (consumedScope whileCasting) stops acting on the caster's other hits now.
    buffs: advanced.buffs.filter((b) => !endsNow.includes(b)).map((b) => (b.whileCasting && b.cast === prevCast && b.whileCasting.until > frame ? { ...b, whileCasting: { ...b.whileCasting, until: frame } } : b)),
  };
  const events: BattleEvent[] = buffEndedEvents(endsNow, frame, false);
  return { state: keep === false ? state : keptJumps(state, operator, prevCast), events };
}

/**
 * A kept cast's jumps and ends to come, taken on its kept items now (endCurrentSkill with `keep`): a jump runs only
 * while its cast is the operator's current one (advance.ts), so once another cast takes over, the kept cast's hits
 * past a jump would land as if it didn't exist (543f9273c31e's 5.64 s Kay combo, kept by her attack 3 placed a frame
 * later: its 4–6 m and under-4 m hits at 18.77 and 26.87 s past the far path's jump 184 → 504). In frame order, as
 * plannedLandings foresees them at the cast; a jump in the part an earlier one skips goes with it.
 */
function keptJumps(st: TimelineState, operator: string, index: number): TimelineState {
  let list = st.scheduled;
  const mine = (l: readonly Scheduled[]) => ofKind(l, "jump").filter((j) => j.then === undefined && ofCast(j, operator, index));
  for (let jumps = mine(list); jumps.length > 0; jumps = mine(list)) {
    const j = jumps.reduce((a, b) => (b.frame < a.frame ? b : a));
    list = list.filter((x) => x !== j);
    list = j.end ? cancelCast(list, operator, index, j.frame) : jumpCast(list, operator, index, j.frame, j.to - j.from);
  }
  return list === st.scheduled ? st : { ...st, scheduled: list };
}

/**
 * Casts a skill at a frame (the state already advanced to it): ends the
 * operator's current skill, schedules the hits, spends and grants
 * resources, and returns the cast's events for the triggers. A follow-up
 * cast (`followUp`: a skill casting another, CastSkill) costs nothing and
 * starts no cooldown.
 */
export function castSkill(ctx: TimelineContext, advanced: TimelineState, operator: string, skillId: string, frame: number, followUp: boolean, keepPrevious: boolean | "uncast" = false, _opts: CastSkillOptions = {}): { state: TimelineState; events: BattleEvent[]; origin: Origin } {
  const skill = kitSkill(ctx, operator, skillId);
  // Starting a skill ends the operator's current one, unless it runs beside it (KitSkill.beside).
  const beside = besideAt(ctx, skill, operator, advanced, frame);
  // "uncast": keep what's to come but the follow-up casts its delayed actions make (the timeline the new cast replaces)
  // and its hit-stops, which would hold the new cast (4bfc 141.77 s: Zhuang Fangyi's ultimate, 7 frames).
  const keep = keepPrevious === "uncast" ? (x: Scheduled) => !(x.kind === "action" && actsOnOwnCast(ctx, x.owner, x.trigger)) : keepPrevious;
  const ended = beside ? { state: advanced, events: [] } : endCurrentSkill(advanced, operator, frame, keep);
  const s = rebaseCooldowns(ctx, advanced, ended.state, frame);
  const endsNowEvents = ended.events;
  const full = skillCosts(ctx, operator, skillId, frame);
  // Its SP cost with the caster's cost buffs (attribute 45) as it starts.
  const costs = followUp ? { ...full, spCost: 0, energyCost: 0, cooldownFrames: 0 } : { ...full, spCost: spCostAt(ctx, advanced, operator, full, frame) };
  // Hits that need stacks happen only if the stacks are there at the cast; meeting a consuming requirement uses the stack up.
  const own = s.stacks[operator] ?? {};
  const panel = panelAt(ctx, operator, frame);
  const castSituation: Situation = {
    team: ctx.scenario.team, controlled: s.controlled, stacks: own, buffActive: (id) => s.buffs.some((b) => b.id === id && b.owner === operator && b.cast === undefined && activeAt(b, frame)),
    buffLayers: (id) => s.buffs.filter((b) => b.id === id && b.owner === operator && b.cast === undefined && activeAt(b, frame)).length,
  };
  const castIndex = s.casts.length;
  // A cast's real frames are its skill frames: Haste (attribute 92, KeywordSpeedUpScalar, which the data's SpeedupAction
  // raises: Si's talent, Tangtang's water) doesn't play casts faster. In the logs (in-game test 19, 2026-11-16: 111
  // basic-attack steps of 12 operators in 12 Si fights, in the 5 s after an Inksoul-path burst, at 30% Haste) the steps
  // come 0.995× as far apart as the same operator's same steps elsewhere in the fight (bootstrap 95% 0.95–1.02; sped up
  // they'd be 0.77×), and casts' hit spreads 1.07× (34 casts). So it's taken as movement speed, which the engine
  // doesn't model; until 2026-11-16 the engine played hasted casts faster (round 3 removed the then inert scaling).
  // A combo's window (its own, or its operator's; none for one cast without it): what opened it, and it's used up.
  const windowOf = costs.kind === "combo" && skill.comboWindow !== false ? windowKey(ctx, operator, skillId) : undefined;
  const windowCount = windowOf !== undefined ? s.comboWindow[windowOf]?.count : undefined;
  // Under engine assumption `window-reaction` `press`, a reaction that opened or refreshed the window at the press's own
  // instant (within SAME_INSTANT_FRAMES) gives the infliction it consumed, as `consumed` reads every reaction (beff
  // 68.85 s, e30b 11.25 s: a Corrosion at the press, the touch Cryo; c28e 80.13 s: 34 frames, the touch Nature).
  const open = windowOf !== undefined ? s.comboWindow[windowOf] : undefined;
  const windowSource = open?.consumedSource && frame - open.from <= SAME_INSTANT_FRAMES && engineReading(ctx.scenario, "window-reaction") === "press" ? open.consumedSource : open?.source;
  const inRange = (r: StackRequirement) => {
    const n = own[r.stack] ?? 0;
    return (r.atLeast === undefined || n >= r.atLeast) && (r.below === undefined || n < r.below);
  };
  const met = (h: KitHit) => hitAvailable(ctx.data, ctx.builds.get(operator) as Build, panel, skill.skillId, h, castSituation) && (!h.requires || inRange(h.requires));
  // What the happening hits use up, per stack: all of it, or the largest amount named; at the cast, or at the requiring hit.
  const castEc = evalContext(ctx.data, ctx.builds.get(operator) as Build, panel, skill.skillId, castSituation);
  const usage = new Map<string, { amount: number; atHit: string | null }>();
  for (const h of skill.hits.filter(met)) {
    const r = h.requires;
    if (!r?.consume) continue;
    const amount = r.consume === true ? Infinity : evaluate(r.consume, castEc);
    const cur = usage.get(r.stack);
    usage.set(r.stack, { amount: Math.max(cur?.amount ?? 0, amount), atHit: r.consumeAt === "hit" ? (cur?.atHit ?? h.id) : null });
  }
  const atCast = [...usage].filter(([, u]) => u.atHit === null);
  const stacks = atCast.length ? { ...s.stacks, [operator]: { ...own, ...Object.fromEntries(atCast.map(([id, u]) => [id, Math.max(0, (own[id] ?? 0) - u.amount)])) } } : s.stacks;
  const usesAtHit = (hitId: string) => [...usage].filter(([, u]) => u.atHit === hitId).map(([stack, u]) => ({ stack, amount: u.amount }));
  const pending: PendingHit[] = [];
  // On the caster's clock, the cast's own (castRef).
  const clock = { operator };
  const castRef = { operator, index: castIndex };
  // A hit's `if` is judged as it lands (it may depend on what the skill itself does first); only its stack requirement is the cast's.
  // A count that's a value is judged here, before the cast uses stacks up.
  // The cast frame's situation, worked out once and only where a value count, a conditional jump or window reads it
  // (round 65: an eager situationAt at every cast for the jumps, and one per hit of a value count).
  let castFrameSituation: Situation | undefined;
  const situationThen = () => (castFrameSituation ??= situationAt(ctx, operator, s, frame));
  let countEcKept: EvalContext | undefined;
  const countEc = () => (countEcKept ??= evalContext(ctx.data, ctx.builds.get(operator) as Build, panel, skill.skillId, { ...situationThen(), ...castSituation }));
  for (const h of skill.hits.filter((x) => !x.requires || inRange(x.requires))) {
    const frames = typeof h.count === "number" ? (h.frames ?? Array.from({ length: h.count }, () => 0)) : landingFrames(h, evaluate(h.count, countEc()));
    frames.forEach((f, i) =>
      pending.push({
        // A buff's timeline (KitHit.world) is held by every slow-down, the caster's own too; one with a launch only from
        // its launch (ScheduledHeader.worldFromLaunch: until then it's the cast's own, on the caster's clock).
        kind: "hit", frame: frame + f, clock: h.world && h.launch === undefined ? "world" : clock, operator, skillId: skill.skillId, hitId: h.id, sp: 0, controlledAtCast: s.controlled, cast: castRef,
        ...(h.world && h.launch !== undefined ? { worldFromLaunch: true as const } : {}),
        ...(usesAtHit(h.id).length && i === 0 ? { usesUp: usesAtHit(h.id) } : {}), ...(h.detached || h.launch !== undefined ? { detached: true as const } : {}),
        ...(h.launch !== undefined ? { launchAt: frame + h.launch } : {}),
        ...(windowCount !== undefined ? { eventCount: windowCount } : {}), ...(windowSource ? { eventSource: windowSource } : {}), ...(h.branch ? { branch: `${castIndex}:${h.branch}:${i}` } : {}),
      }),
    );
  }
  // A skill whose kit names the hit that returns SP gets it there, not on its first hit; a finisher also gets the enemy's finisher SP (GainBreakingAttackAtb).
  const finisherSp = full.timing.specification === 8 && !followUp ? ctx.enemy.finisherSp : 0;
  const ownGain = skill.hits.some((h) => h.sp !== undefined) ? 0 : skillSpGain(ctx, operator, skillId);
  const spGain = ownGain + finisherSp;
  if (spGain > 0 && pending.length > 0) {
    const first = pending.reduce((a, b) => (b.frame < a.frame ? b : a));
    // The skill's `atb` is of the kind its data gives; a finisher's SP (GainBreakingAttackAtb, atbGainMethod 0) is natural.
    const atb = spGrantOf(ctx, skillId, "atb");
    const spKind = ownGain > 0 ? atb.kind : "natural";
    // Its atbSourceType likewise: the `atb` key's, a finisher's 0.
    const spSource = ownGain > 0 ? atb.sourceType : FINISHER_SP_SOURCE_TYPE;
    pending[pending.indexOf(first)] = { ...first, sp: spGain, spKind, ...(spSource !== undefined ? { spSource } : {}) };
  }
  // Returned SP is spent first; only the natural part gives the team ultimate energy.
  const natural = Math.max(0, costs.spCost - s.spReturned);
  let next: TimelineState = { ...s, spReturned: Math.max(0, s.spReturned - costs.spCost) };
  if (natural > 0) {
    // A cast beside the current action plays no timeline (the game runs its switchToBuffConfig buff instead, which
    // creates buff_common_obtain_ultimate_sp as it starts: Last Rite's _inattack), so its team energy comes at the cast.
    if (skill.teamEnergy === undefined || beside) for (const b of ctx.scenario.team) next = gainEnergy(ctx, next, b.operator, natural * ENERGY.perNaturalSp, frame, { source: "sp" });
    else
      for (const part of skill.teamEnergy) {
        const at = frame + part.frame;
        const grants = ctx.scenario.team.map((b): PendingEnergy => ({ kind: "energy", frame: at, clock, operator: b.operator, amount: natural * ENERGY.perNaturalSp * part.ratio, cast: castRef, ...(part.detached ? { detached: true } : {}), ...(part.if ? { if: part.if } : {}) }));
        next = schedule(next, grants);
      }
  }
  if (costs.energyCost > 0) {
    const had = next.energy[operator] ?? 0;
    next = { ...next, energy: { ...next.energy, [operator]: Math.max(0, had - costs.energyCost) }, energySpent: { ...next.energySpent, [operator]: (next.energySpent[operator] ?? 0) + Math.min(had, costs.energyCost) } };
  }
  if (skill.energyBlockSeconds) next = { ...next, energyBlockedUntil: { ...next.energyBlockedUntil, [operator]: frame + Math.round(skill.energyBlockSeconds * FPS) } };
  // The press uses its window up, or (engine assumption combo-window-press `kept`) the window runs on through it for
  // another press, its count used: the next press in it reads 1, with no source, as one the press found shut.
  const pressedIn = windowOf !== undefined ? next.comboWindow[windowOf] : undefined;
  if (!followUp && windowOf !== undefined && pressedIn) {
    const { [windowOf]: _used, ...rest } = next.comboWindow;
    if (engineReading(ctx.scenario, "combo-window-press") === "used") next = withWindowEvent(ctx, { ...next, comboWindow: rest }, { frame, key: windowOf, kind: "used", skillId, cast: castIndex, ...windowBefore(pressedIn) });
    else {
      const { source: _source, consumedSource: _consumed, ...kept } = pressedIn;
      next = { ...next, comboWindow: { ...rest, [windowOf]: { ...kept, count: 1, pressed: true } } };
      next = withWindowEvent(ctx, next, { frame, key: windowOf, kind: "pressed", until: kept.until, count: 1, skillId, cast: castIndex, ...windowBefore(pressedIn) });
    }
  }
  // Link (buff_common_affixes_combo_trigger → skillimbue_atk): stacks a kit gives the team (trigger action `link`: the data's
  // ComboAction, not every combo; batch 4, Lifeng G2 and Camille G2, from the data and five logs); the next battle skill or
  // ultimate, by anyone, uses all of them (at most 4) for its own hits: +30/45/60/75% / +20/30/40/50%.
  const linkEnded: BattleEvent[] = [];
  let linkUsed = 0;
  if (!followUp) {
    const live = next.link.filter((f) => f > frame);
    // Kit buffs that count as a Link stack (KitBuff.link) for the caster, used up with the combo stacks.
    const linkBuffs = next.buffs.filter((b) => b.link && b.cast === undefined && reaches(b, operator) && activeAt(b, frame));
    if ((costs.kind === "battle" || costs.kind === "ultimate") && live.length + linkBuffs.length > 0) {
      const n = Math.min(4, live.length + linkBuffs.length);
      linkUsed = n;
      if (linkBuffs.length) {
        next = { ...next, buffs: next.buffs.filter((b) => !linkBuffs.includes(b)) };
        linkEnded.push(...buffEndedEvents(linkBuffs, frame, true));
      }
      const value = linkValue(costs.kind, n);
      const link: ActiveBuff = { id: "link", owner: operator, target: "self", appliedAt: frame, expiresAt: UNTIL_CAST_LANDS, cast: castIndex, modifiers: [{ zone: "multiplicative", value, source: `Link (${n})` }] };
      next = { ...next, link: [], buffs: [...next.buffs, link] };
    } else if (live.length !== next.link.length) next = { ...next, link: live };
  }
  // Buffs this cast consumes (Jade Vessel's, …) now act on its hits only, until its last hit has landed (settleCastBuffs);
  // one attached to the cast (KitBuff.consumedScope whileCasting) also on every hit of the caster until the cast ends
  // (endCurrentSkill cuts it short).
  const consumedBuffs = next.buffs.filter((b) => b.cast === undefined && b.consumedBy?.includes(costs.kind) && reaches(b, operator) && activeAt(b, frame));
  if (consumedBuffs.length) {
    const castEnd = frame + full.timing.durationFrames;
    const scopeOf = (b: ActiveBuff) => ctx.kits.get(b.owner)?.buffs.find((x) => x.id === b.id)?.consumedScope;
    next = {
      ...next,
      buffs: [
        ...next.buffs.filter((b) => !consumedBuffs.includes(b)),
        ...consumedBuffs.map((b) => ({ ...b, cast: castIndex, appliedAt: frame, expiresAt: UNTIL_CAST_LANDS, ...(scopeOf(b) === "whileCasting" ? { whileCasting: { operator, until: castEnd } } : {}) })),
      ],
    };
  }
  // A conditional jump reads the situation at the cast, the enemy's state included (Arclight's battle skill on an Electrified target).
  let jumpEcKept: EvalContext | undefined;
  const jumpEc = () => (jumpEcKept ??= evalContext(ctx.data, ctx.builds.get(operator) as Build, panel, skill.skillId, { ...situationThen(), ...castSituation, castLink: linkUsed }));
  const planned = castJumps(full.timing, skill, jumpEc, operator, castIndex, frame);
  // Hits with a random landed count: which of their planned landings land (or each at the expected count).
  const landed = landedCounts(ctx, next, skill, pending, beside ? [] : planned, operator, castIndex);
  next = landed.state;
  // Its conditional windows open at this cast (KitSkill.windows), judged as its jumps are.
  const openWindows = full.timing.windows.flatMap((w, i) => (w.conditional && skill.windows?.some((k) => k.from === w.from && (k.skills === undefined || sameSkills(k.skills, w.skills)) && (!k.if || decide(k.if, jumpEc()))) ? [i] : []));
  // The SP at the cast (the state may be at an earlier frame: a cast inside an advance), regenerated to it and capped.
  const spAtCast = spAt(s, frame);
  const cast: TimelineState = {
    ...next,
    sp: spAtCast - costs.spCost,
    frame: Math.max(s.frame, frame),
    // A spend never shortens a pause running longer (one a slow-down lengthened).
    spPausedUntil: costs.spCost > 0 ? Math.max(s.spPausedUntil, frame + SP.pauseAfterSpendFrames) : s.spPausedUntil,
    acting: beside ? (_opts.teammate && s.acting[operator] ? { ...s.acting, [operator]: { ...s.acting[operator], auto: true as const } } : s.acting) : { ...s.acting, [operator]: { skill: skillId, frame, cast: castIndex, ...(openWindows.length ? { windows: openWindows } : {}), ...(_opts.teammate ? { auto: true as const } : {}) } },
    ...(full.timing.specification === 8 ? { stagger: { ...s.stagger, finisherUsed: true } } : {}),
    chainNext: beside ? next.chainNext : chainAfter(ctx, next, operator, skill, frame, openWindows),
    ...readySettings(next, castCooldowns(ctx, next.readyAt, operator, skill, costs.cooldownFrames, Math.min(frame, _opts.cooldownFrom ?? frame), s.buffs), operator, frame, (id) => `${id === skillId ? "cast" : "group"} ${skillId}`),
    ...(skill.takesControl ? { controlled: operator } : {}),
    // A skill that takes control leaves the operator it replaces attacking on its own (teammates.ts controlChange).
    scheduled: ((all) => (skill.takesControl && s.controlled !== operator ? controlChange(ctx, all, s.controlled, operator, frame) : all))([...next.scheduled, ...landed.pending, ...(beside ? [] : planned)]),
    stacks,
    casts: [...s.casts, { frame, operator, skill: skillId, spAfter: spAtCast - costs.spCost, energyAfter: next.energy[operator] ?? 0, ...(linkUsed > 0 ? { link: linkUsed } : {}), ...(_opts.teammate ? { teammate: true as const } : {}) }],
  };
  const castEvent: BattleEvent = {
    type: "cast", frame, operator, skillId, kind: costs.kind, finisher: full.timing.specification === 8, controlled: s.controlled === operator, cast: castIndex,
    ...(windowCount !== undefined ? { count: windowCount } : {}), ...(followUp ? { followUp: true } : {}), ...(beside ? { beside: true } : {}),
    ...(full.timing.subSkill && engineReading(ctx.scenario, "battle-sub-skills") === "main-only" ? { unseenByKind: true } : {}),
  };
  const endedEvents: BattleEvent[] = buffEndedEvents(consumedBuffs, frame, true);
  // Buffs the cast used up (Link, consumed ones) may have set a combo's recovery rate.
  const spent = rebaseCooldowns(ctx, { ...cast, buffs: s.buffs }, cast, frame);
  // A cast with no hits to come (and the one it ended) leaves nothing for the buffs it used up to wait for.
  // Her open combo windows wait out her ultimate's channel (combo-window-ultimate `held`; 0 frames under `runs`).
  const settled = holdWindows(settleCastBuffs(spent, frame), operator, frame, beside ? 0 : ultimateChannelHold(ctx, spent, operator, frame));
  return { state: slowDown(ctx, settled, operator, { ...costs.timing, slowdowns: plannedSlowdowns(costs.timing, planned) }, frame, costs.kind), events: [...endsNowEvents, castEvent, ...endedEvents, ...linkEnded], origin: { operator, kind: costs.kind } };
}

/**
 * Under engine assumption `combo-window-ultimate` `held` (in-game test 140; the owner, 2026-12-19: Rossi's combo icon
 * stays, greyed out, while she performs her ultimate): the frames a combo window of the operator would run, from
 * `frame`, while her running ultimate (skillSpecification 5) still holds its cantCastSkill channels: the world frames of
 * the channel's rest, her own slow-downs counted at their scale (they hold the world's clock, her windows on it,
 * already: Rossi's time stop is 57 of her channel's 155 frames, so 98). Her windows' ends move that much later, the
 * timer paused through the channel. 0 under `runs`, or when no ultimate of hers holds a channel at `frame`.
 */
export function ultimateChannelHold(ctx: TimelineContext, st: TimelineState, operator: string, frame: number): number {
  if (engineReading(ctx.scenario, "combo-window-ultimate") !== "held") return 0;
  const cur = st.acting[operator];
  if (!cur || cur.skill === JUMP) return 0;
  const t = timingOf(ctx, cur.skill);
  if (t.specification !== 5) return 0;
  const end = Math.max(0, ...t.channels.filter((c) => c.cantCastSkill).map((c) => c.to));
  let n = 0;
  for (let p = Math.max(0, playheadOf(cur, frame)); p < end; p++) {
    let scale = 1;
    for (const s of t.slowdowns) if (p >= s.from && p < s.from + s.scales.length) scale = Math.min(scale, s.scales[p - s.from] as number);
    n += scale;
  }
  return Math.round(n);
}

/** A combo window key's operator is `operator` (windowKey: the operator, or `operator>skillId`). */
const ownsWindow = (key: string, operator: string) => key === operator || key.startsWith(`${operator}>`);

/** The operator's open combo windows (at `frame`) `n` frames later: an ultimate's channel holding them (ultimateChannelHold). */
function holdWindows(st: TimelineState, operator: string, frame: number, n: number): TimelineState {
  if (n <= 0 || !Object.entries(st.comboWindow).some(([k, w]) => ownsWindow(k, operator) && w.until >= frame)) return st;
  return { ...st, comboWindow: Object.fromEntries(Object.entries(st.comboWindow).map(([k, w]) => [k, ownsWindow(k, operator) && w.until >= frame ? { ...w, until: w.until + n } : w])) };
}

/**
 * The end of a buff a cast used up (Link, a consumed buff: ActiveBuff.cast) while that cast still has hits to land: it
 * acts on each of them whenever it lands, not only up to the frame planned at the cast. Its hits can land later than
 * planned: a time stop holds the caster's clock more than the world's (its own combo's slow-down already holding the
 * world when another's ultimate stops it), or a replayed cast's landings are pinned at their logged frames
 * (0eef2474a26f: Si's combo final at 9331 ms, 10 frames past its planned 9000, logged at 379,860 with Jade Vessel's
 * next-combo DMG and Yinglung's Edge layers, 179,405 without; bdf223db8e49, one frame past it).
 */
export const UNTIL_CAST_LANDS = Infinity;

/**
 * Buffs used up by a cast whose own hits have all landed (or been cut: jumps, its end) end on the next frame (so a hit
 * its last landing triggers in the same frame still has them, as when they ended at the planned last hit + 1); one
 * attached to the cast (whileCasting) runs on to the cast's end. In the order of docs/design/timeline.md ("Order within a
 * frame"), checked after each scheduled item.
 */
export function settleCastBuffs(st: TimelineState, frame: number): TimelineState {
  if (!st.buffs.some((b) => b.cast !== undefined && b.expiresAt === UNTIL_CAST_LANDS)) return st;
  const waiting = new Set<number>();
  for (const x of st.scheduled) if (x.kind === "hit" && x.cast !== undefined && !x.trigger && x.deferred === undefined) waiting.add(x.cast.index);
  let changed = false;
  const buffs = st.buffs.map((b) => {
    if (b.cast === undefined || b.expiresAt !== UNTIL_CAST_LANDS || waiting.has(b.cast)) return b;
    changed = true;
    return { ...b, expiresAt: Math.max(frame + 1, b.whileCasting?.until ?? 0) };
  });
  return changed ? { ...st, buffs } : st;
}
