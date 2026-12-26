// Hits and bursts landing: their applications, damage, SP, stagger and the events they start; the random streams.

import type { Element, SkillType } from "../attributes.ts";
import { artsIntensityStagger, reactionEventKeys } from "../reactions.ts";
import type { Build } from "../build.ts";
import type { StatPanel } from "../stats.ts";
import { computeHit, computeReaction, decide, finisherModifier, type DamageOptions, type DamageTarget, evalContext, fixedHit, type HitDamage, hitDecorations, type Situation, skillValue } from "../damage.ts";
import { ATK_SNAPSHOT_ZONES, combustionTickZones, type Modifier } from "../effects.ts";
import { EngineError } from "../errors.ts";
import { type EventSource, type GameData, type KitHit, type KitSkill, landedCountsAt, resolveApplication } from "../model.ts";
import { type BattleEvent, causeMatches, eventMatches, triggerActionAt } from "../events.ts";
import { type EvalContext, evaluate } from "../expr.ts";
import { activeAt, resolveValue } from "../buffs.ts";
import { applyToEnemy, type EnemyStatus, expireStatus, type HitApplication, MAX_INFLICTION_STACKS, NO_STATUS, ownHitEnemy, type StatusEvent, withDueTicks } from "../status.ts";
import type { LandedHit, LandingFacts, LandingInputs, Origin, PendingBurst, PendingHit, ReactionRecord, TargetLanding, TimelineContext, TimelineState } from "./state.ts";
import { enemyAwayAt, kitSkill, pairedCritKey, panelAt } from "./context.ts";
import { dealPoise, gainEnergy, gainSp, isStaggered, spGrantOf } from "./resources.ts";
import { artsIntensity, attackerSide, buffSituation, damageOptions, healEvents, retakeCombustionSnapshots, situationAt, statusTweaks } from "./situation.ts";
import { addBuff, buffAppliedEvent, changedStacks, gainStacks, runTriggers } from "./actions.ts";
import { ofKind, schedule } from "./schedule.ts";
import { hitAt, hitCount } from "./hitlog.ts";
import { breakHold, heldFromNow, operatorClockDue } from "./clock.ts";
import { landingTargetsOf, onTarget, targetEnemy, withTarget } from "./targets.ts";
import { followerModifiers } from "./reach.ts";
import { withStageRules, withStageStagger } from "./stagerules.ts";

/** Whether a Stagger dealt broke the bar (dealPoise's `staggered` event). */
const broken = (r: { readonly events: readonly BattleEvent[] }) => r.events.some((e) => e.type === "staggered");
import { windowKey } from "./timing.ts";
import { COMBO_WINDOW_FRAMES } from "./rules.ts";
import { engineReading } from "../assumptions.ts";

/** The modifiers a logged fight gives a kit hit's landing that no kit models (TimelineScenario.loggedModifiers): the nearest logged landing's within a frame, none without. */
function loggedModifiersAt(ctx: TimelineContext, operator: string, events: readonly string[], frame: number): readonly Modifier[] {
  if (!ctx.loggedModifiers) return [];
  const near = events.flatMap((e) => (ctx.loggedModifiers?.get(`${operator}|${e}`) ?? []).filter((x) => Math.abs(x.frame - frame) <= 1));
  return near.sort((a, b) => Math.abs(a.frame - frame) - Math.abs(b.frame - frame))[0]?.modifiers ?? [];
}

/**
 * The crit a logged fight gives a kit hit's landing (TimelineScenario.loggedCrits): a pinned landing's own logged hit's
 * (its `ref`; null when the log leaves that hit's crit out: never a hit's beside it, 207fff414d82 41.03 s, a stab of
 * 13,441 took the 38,980 one's crit at its ms and fired a Seething Blood extra the log hasn't), else of a logged
 * landing of its operator with one of its events within a frame of it; null when there is none, or both crit and not
 * at once (several landings at one frame). Undefined without logged crits (a simulation). Before that lookup, an
 * unpinned landing the log check paired with a logged hit in an earlier run (TimelineScenario.pairedCrits: its
 * operator, skill, hit id or a status's element, and frame) takes that hit's crit, as a pinned one takes its ref's.
 */
function loggedCritAt(ctx: TimelineContext, operator: string, events: readonly string[], frame: number, landing: { readonly skillId: string; readonly hitId: string; readonly nth?: number }, ref?: string): boolean | null | undefined {
  if (!ctx.loggedCrits) return undefined;
  if (ref !== undefined) return ctx.loggedCritRefs?.get(ref) ?? null;
  const paired = ctx.pairedCrits?.get(pairedCritKey(operator, landing.skillId, landing.hitId, frame, landing.nth));
  if (paired !== undefined) return paired;
  const all = events.flatMap((e) => ctx.loggedCrits?.get(`${operator}|${e}`) ?? []);
  const near = all.filter((x) => Math.abs(x.frame - frame) <= 1);
  if (near.length === 0) return null;
  return near.every((x) => x.crit === near[0]?.crit) ? (near[0] as { crit: boolean }).crit : null;
}

/** How many unpinned landings of this hit's operator, skill and hit id landed at its frame before it (TimelineScenario.pairedCrits `nth`). */
function twinsBefore(st: TimelineState, hit: PendingHit): number {
  let n = 0;
  for (let i = hitCount(st) - 1; i >= 0; i--) {
    const x = hitAt(st, i) as LandedHit;
    if (x.frame < hit.frame) break;
    if (x.frame === hit.frame && x.ref === undefined && x.operator === hit.operator && x.skillId === hit.skillId && x.hitId === hit.hitId) n++;
  }
  return n;
}

/**
 * The enemy as a logged fight's reaction level has it (TimelineScenario.loggedReactionLevels): before an infliction of
 * `operator` that meets another element's (a reaction) within a frame of a logged level of its operator and element,
 * the infliction it consumes holds that many stacks (the reaction takes its level from them: status.ts applyToEnemy).
 * Unchanged otherwise, and without logged levels (a simulation).
 */
export function withLoggedReactionLevel(ctx: TimelineContext, enemy: EnemyStatus, app: HitApplication, frame: number, operator: string): EnemyStatus {
  const list = ctx.scenario.loggedReactionLevels;
  if (!list || app.kind !== "infliction" || app.element === "enemy") return enemy;
  const cur = enemy.infliction && enemy.infliction.expiresAt > frame ? enemy.infliction : null;
  if (!cur || cur.element === app.element) return enemy;
  const near = list.filter((x) => x.operator === operator && x.element === app.element && Math.abs(x.frame - frame) <= 1).sort((a, b) => Math.abs(a.frame - frame) - Math.abs(b.frame - frame))[0];
  if (!near || near.level === cur.stacks) return enemy;
  if (!Number.isInteger(near.level) || near.level < 1 || near.level > MAX_INFLICTION_STACKS) throw new EngineError(`logged reaction level ${near.level}`);
  return { ...enemy, infliction: { ...cur, stacks: near.level } };
}

/**
 * What a status event deals its damage as (computeReaction): bursts, reactions with an initial hit, physical statuses,
 * Shatter and Combustion ticks; null for the others. Every kind is listed, so a new one doesn't compile until decided.
 */
function eventReaction(e: StatusEvent): Parameters<typeof computeReaction>[4] | null {
  switch (e.kind) {
    case "burst":
      return { kind: "burst", element: e.element, stacks: 1 };
    case "reaction":
      // A forced reaction has no initial hit.
      return e.initialHit ? { kind: "reaction", element: e.element, stacks: e.level } : null;
    case "physical":
      return { kind: e.status, element: "physical", stacks: e.level };
    case "shatter":
      return { kind: "shatter", element: "physical", stacks: e.level };
    case "combustionTick":
      return { kind: "combustionTick", element: "fire", stacks: e.level };
    case "inflicted":
    case "burstApplied":
    case "consumed":
    case "statusConsumed":
    case "vulnerable":
    case "control":
      return null;
    default: {
      const unknown: never = e;
      throw new EngineError(`status event of unknown kind ${(unknown as { kind: string }).kind}`);
    }
  }
}

/** Whether a status event deals damage (eventReaction). */
const dealsDamage = (e: StatusEvent): boolean => eventReaction(e) !== null;

/** A physical status whose own damage comes before its applying hit's (engine assumption status-hit-order): Lift, Knockdown, Crush. */
const ownDamageFirst = (e: StatusEvent): boolean => e.kind === "physical" && e.status !== "breach";
/** The status events that are a Shatter: the shatter and the Solidification it removes. */
const shatterEvent = (e: StatusEvent): boolean => e.kind === "shatter" || (e.kind === "statusConsumed" && e.status === "solidification");

/**
 * A landing's damage from its inputs (LandedHit.inputs): the damage path the timeline takes for it (computeHit for a
 * kit hit, computeReaction and the event's scale for a status event), with `options` in place of the inputs' own and
 * another kit hit (and the skill its values come from) in place of the landed one when given. The log check computes its readings of a logged hit with it,
 * so they and the simulation share every rule.
 */
/**
 * A landed hit's damage again with other modifiers (what it would have dealt without a buff, or with one more), through
 * the same path its damage took (landingDamage on its inputs). The landing needs its inputs: a replayed fight's have
 * them, and any run's with TimelineScenario.keepInputs.
 */
export function recomputeHit(data: GameData, target: DamageTarget, hit: Pick<LandedHit, "inputs" | "skillId" | "hitId">, modifiers: (current: readonly Modifier[]) => readonly Modifier[]): HitDamage {
  const inputs = hit.inputs;
  if (!inputs) throw new EngineError(`recomputeHit: ${hit.skillId} ${hit.hitId} has no inputs (run with TimelineScenario.keepInputs)`);
  return landingDamage(data, target, inputs, { ...inputs.options, modifiers: [...modifiers(inputs.options.modifiers ?? [])] });
}

export function landingDamage(data: GameData, target: DamageTarget, inputs: LandingInputs, options: DamageOptions = inputs.options, other?: { readonly skill: Pick<KitSkill, "skillId">; readonly hit: KitHit }): HitDamage {
  if (inputs.kind === "hit") return computeHit(data, inputs.build, inputs.panel, target, other?.skill ?? inputs.skill, other?.hit ?? inputs.hit, options);
  return computeReaction(data, inputs.build, inputs.panel, target, inputs.reaction, options, inputs.scale);
}

/**
 * The attacker side of a reaction's own (initial) hit, Corrosion's apart (recordStatus): the applier's as the forming
 * hit's damage sees it, but its DMG bonuses as before the triggers on the reaction's application (`beforeTriggers`).
 * Combustion: pending/zmdlogs-c7790d76a4f0.json
 * at 9882, 42593 and 63651 ms and pending/zmdlogs-4e3651100056.json at 10580, 37063 and 60764 ms: Wulfgard's reaction
 * hits fit with Rational Farewell's ATK (+0.448), which his combo's Combustion creates, and without the Heat DMG of Hot
 * Work (+0.5) and Scorching Fangs (+0.3) that the same Combustion creates (at 42593 Fangs, already active, counts); his
 * combo's hit at the same ms has all three. Electrification: pending/zmdlogs-e82d45c46040.json at 7544 ms, Perlica's
 * reaction hit fits with her P3 ATK and without Pulser Labs' Electric DMG (both abilityEvent 102 on the Electrification
 * tag), while her combo and battle-skill hits that apply one take both (2026-11-22). Corrosion's own hit has none of
 * them (recordStatus).
 */
function reactionHitSide(st: TimelineState, beforeTriggers: TimelineState, operator: string, frame: number): Modifier[] {
  return [...attackerSide(st, operator, frame).filter((m) => m.zone !== "damageBonus"), ...attackerSide(beforeTriggers, operator, frame).filter((m) => m.zone === "damageBonus")];
}

function eventDamage(ctx: TimelineContext, e: StatusEvent, enemy: EnemyStatus, st: TimelineState, critRoll?: number, prior?: EnemyStatus, side?: readonly Modifier[]): LandedHit | null {
  const reaction = eventReaction(e);
  if (!reaction) return null;
  // What the event's own hit sees of the status it applies: one row per status (status.ts OWN_HIT_SEES, combat-mechanics
  // §3.8). Corrosion's own hit comes before its status (buff_common_natural_*_triggered_wrapper creates the damage buff,
  // buff_common_natural_triggered, first): it sees the Corrosion that was on the enemy, not its own (accuracy plan B7).
  // Breach's own hit sees no Breach: neither its own Physical DMG Taken nor the one it replaces (2026-11-16, Arts
  // Intensity review: 7e19489ae503 at 14984 ms and d4fb69b036fe at 21563 / 86672 / 161592 ms logged exactly the
  // prediction ÷ (1 + its own 0.437 / 0.422); c4f307cd039a at 34038 / 92929 / 126489 ms ÷ 1.285 although the log lists
  // the earlier Breach, 0.27–0.31, on every physical hit up to 0.1–0.9 s before).
  enemy = ownHitEnemy(e, enemy, prior);
  const build = ctx.builds.get(e.operator) as Build;
  // A Combustion tick keeps its applier's attacker side from the application (ActiveStatus.snapshot): all of it, or its
  // ATK alone (engine assumption combustion-snapshot-zones).
  const snapshot = e.kind === "combustionTick" ? e.snapshot : side;
  const zones = e.kind === "combustionTick" ? combustionTickZones(engineReading(ctx.scenario, "combustion-snapshot-zones")) : undefined;
  const scale = e.kind === "combustionTick" ? e.damageScale : e.kind === "physical" && e.multiplier !== undefined ? { key: "multiplier", value: e.multiplier } : undefined;
  // A replayed fight's logged crit for its hit (TimelineScenario.loggedCrits, under any key its kind is logged as), which decides it.
  const loggedCrit = loggedCritAt(ctx, e.operator, reactionEventKeys(reaction.kind, reaction.element), e.frame, { skillId: `reaction:${reaction.kind}`, hitId: reaction.element });
  const inputs: LandingInputs = {
    kind: "status", operator: e.operator, build, panel: panelAt(ctx, e.operator, e.frame), reaction,
    options: {
      ...damageOptions(ctx, st, e.operator, enemy, e.frame, undefined, snapshot, zones),
      ...(typeof loggedCrit === "boolean" ? { crit: loggedCrit ? ("always" as const) : ("never" as const) } : critRoll !== undefined ? { critRoll } : {}),
    },
    ...(scale ? { scale } : {}),
  };
  const d = landingDamage(ctx.data, ctx.scenario.target, inputs);
  // Whether it crit, for the triggers on crits (statusCritMatches): its roll, or every hit that can under `always`.
  const crit = d.crit ?? (inputs.options.crit === "always" && reaction.kind !== "combustionTick");
  // A replayed fight's landings keep their inputs (LandedHit.inputs: the log check computes them again), as do every
  // run's with TimelineScenario.keepInputs (recomputeHit).
  return { ...d, ...(crit ? { crit: true } : {}), frame: e.frame, operator: e.operator, ...(ctx.keepInputs ? { inputs } : {}) };
}

/** Landed hits, and what the recording buffs active at their frames record of them (KitBuff.records; not Fixed DMG). */
function addHits(st: TimelineState, landed: readonly LandedHit[]): TimelineState {
  if (landed.length === 0) return st;
  const buffs = st.buffs.some((b) => b.records)
    ? st.buffs.map((b) => {
        if (!b.records) return b;
        let total = b.records.total;
        for (const h of landed) if (!h.fixed && b.appliedAt <= h.frame && h.frame < b.expiresAt) total += b.records.rate * h.exact;
        return total === b.records.total ? b : { ...b, records: { ...b.records, total } };
      })
    : st.buffs;
  return { ...st, buffs, hits: st.hits.append(landed) };
}

/**
 * The landing recorded at `slot` of TimelineState.hits (landHit's own) with its other targets' facts (LandedHit.otherTargets),
 * which are known only once its applications ran there (landHit's landOnOthers, after its first target's late phase).
 */
function withOtherTargets(st: TimelineState, slot: number, landings: readonly TargetLanding[]): TimelineState {
  const own = hitAt(st, slot);
  if (!own) throw new EngineError(`no landing recorded at ${slot} for its other targets`);
  return { ...st, hits: st.hits.withAt(slot, { ...own, otherTargets: landings }) };
}

/**
 * What a hit's `element: "window"` reads (in-game test 33): the latest event its operator's combo-window trigger saw
 * since the hit's cast began (TimelineState.comboTrigger: an opener landing in the cast's first frames, while the
 * cooldown keeps the window shut; 0eef2474a26f, Si's Cryo at the ms of Arcane's combo); else what opened the window the
 * cast used (eventSource; 9a8097fcf351 at 2167 ms: the Corrosion's consumed Cryst, the enemy has none at the touch);
 * else, for a window the replay didn't see open (a logged cast), the enemy's current infliction, which every logged
 * touch where the enemy has one agrees with. An event before the cast that didn't open the window doesn't count
 * (1cd1657bc305: a Nature 1.6 s before a cast, while the replay's cooldown kept the window shut). Under engine
 * assumption `window-reaction` `press`, a cast that used a window with a source reads what opened or refreshed it last
 * before the press, and no event after it (9a8097fcf351 1.67 / 1.83 s: her press before the Corrosion her battle skill
 * forms, the touch Cryst); and a cast the replay found its window shut at (no source, nothing since the cast) reads the
 * latest event the cooldown kept out, within a window's length before the press, the latest event before it too
 * (543f9273c31e 31.57 s: Kay's 30.03 s Corrosion 1.4 s before the cooldown ended, its Nature the 35.46 s burst's stack;
 * round 34; under `consumed` the same rule measured worse: docs/tried/2026-12-02-window-shut-seen-consumed.diff).
 */
function windowSourceAt(ctx: TimelineContext, st: TimelineState, hit: PendingHit): EventSource | undefined {
  const seen = st.comboTrigger[windowKey(ctx, hit.operator, hit.skillId)];
  const castFrame = hit.cast !== undefined ? st.casts[hit.cast.index]?.frame : undefined;
  const press = engineReading(ctx.scenario, "window-reaction") === "press";
  if (hit.eventSource && press) return hit.eventSource;
  if (seen && castFrame !== undefined && seen.frame >= castFrame) return seen.source;
  if (hit.eventSource) return hit.eventSource;
  if (press && seen && castFrame !== undefined && castFrame - seen.frame <= COMBO_WINDOW_FRAMES) return seen.source;
  const current = expireStatus(st.enemy, hit.frame).infliction;
  return current ? { kind: "infliction", element: current.element } : undefined;
}

/**
 * Status events: recorded, and the damage they deal (bursts, reactions, ticks) lands. `enemy` is the state their
 * damage sees: after a hit's own applications, before a tick's change.
 */
export function recordStatus(ctx: TimelineContext, st: TimelineState, events: readonly StatusEvent[], enemy: EnemyStatus, prior?: EnemyStatus, beforeTriggers?: TimelineState, crits?: StatusCrits, physicalSide?: readonly Modifier[]): TimelineState {
  const records: ReactionRecord[] = [];
  const landed: LandedHit[] = [];
  let next = st;
  // Several targets (TimelineScenario.landingTargets): the record names the target they happened on (the current one).
  const target = st.targets?.current;
  for (const e of events) {
    if (e.kind === "inflicted" || e.kind === "burstApplied") continue;
    const record: ReactionRecord = target !== undefined ? { ...e, target } : e;
    records.push(record);
    // Every damaging event draws its crit roll (a tick that can't crit too: the stream doesn't depend on what crits);
    // under `distribution` those a trigger on crits could act on, as a hit does (critMatters).
    let roll: number | undefined;
    const { crit } = ctx.scenario.options;
    if ((crit === "rolled" && dealsDamage(e)) || (crit === "distribution" && statusCritMatters(ctx, e))) ({ value: roll, state: next } = draw(ctx, next, "crit"));
    // Corrosion's own hit comes before its status (eventDamage), so before what the status's application triggers ahead
    // of the forming hit's damage (3f78ceb15bc3 at 1334 and 46994 ms, 4a64e58e75ad at 4517 ms: Hot Work's Nature DMG,
    // created on the Corrosion, is on Arcane's hit that forms it, ×1.5, not on the Corrosion's own hit). Other reactions'
    // own hits take the ATK those triggers give, not their DMG bonuses (reactionHitSide): Combustion (Wulfgard's) and
    // Electrification (e82d45c46040 at 7544 ms: Perlica's P3 ATK on her Electrification's hit, Pulser Labs' Electric DMG,
    // made by the same ability event on the same tag, not).
    const own = beforeTriggers && e.kind === "reaction" && e.status === "corrosion" && e.initialHit ? beforeTriggers : st;
    const side = beforeTriggers && e.kind === "reaction" && e.status !== "corrosion" && e.initialHit ? reactionHitSide(st, beforeTriggers, e.operator, e.frame) : e.kind === "physical" ? physicalSide : undefined;
    const d = eventDamage(ctx, e, enemy, own, roll, prior, side);
    if (d) landed.push(target === undefined ? d : { ...d, target });
    if (d?.crit && crits) crits.set(e, d.element);
  }
  return records.length ? addHits({ ...next, reactions: [...next.reactions, ...records] }, landed) : st;
}

/** The status events whose own damage crit (recordStatus fills it), with its element: their battle events say so (asEvents). */
export type StatusCrits = Map<StatusEvent, Element>;

/** The next draw of the battle's random stream (mulberry32): a uniform value in [0, 1) and the stream's new state. */
export function nextRandom(seed: number): { readonly value: number; readonly seed: number } {
  const s = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), s | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return { value: ((t ^ (t >>> 14)) >>> 0) / 4294967296, seed: s };
}

/** A draw from one of the battle's random streams; each starts from the scenario's seed mixed with the stream's name. */
export function draw(ctx: TimelineContext, st: TimelineState, stream: string): { value: number; state: TimelineState } {
  let start = st.rng[stream];
  if (start === undefined) {
    // FNV-1a of the name, mixed into the seed.
    let h = 0x811c9dc5;
    for (const c of stream) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
    start = ((ctx.scenario.options.seed ?? 1) ^ h) >>> 0;
  }
  const r = nextRandom(start);
  return { value: r.value, state: { ...st, rng: { ...st.rng, [stream]: r.seed } } };
}

/** Status events as battle events, with the kind of the hit that caused them (and its cast), and whether their damage crit (`crits`, from recordStatus). */
export const asEvents = (events: readonly StatusEvent[], fromKind: SkillType | "none", cast?: number, crits?: StatusCrits): BattleEvent[] =>
  events.map((e) => {
    const element = crits?.get(e);
    return { type: "status", frame: e.frame, operator: e.operator, event: e, fromKind, ...(cast !== undefined ? { cast } : {}), ...(element !== undefined ? { crit: { element } } : {}) };
  });

/** An infliction's status events without its bursts, which are scheduled their element's delay later (BattleConstants.burstDelayFrames), on their operator's clock: others' time stops and slow-downs hold them, its own and freezes don't (clock.ts operatorClockDue). */
export function delayBursts(ctx: TimelineContext, st: TimelineState, events: readonly StatusEvent[], fromKind: SkillType | "none", cast?: number): { state: TimelineState; now: StatusEvent[] } {
  const delay = (e: StatusEvent) => (e.kind === "burst" ? ctx.burstDelayFrames[e.element] : 0);
  // Each burst's buff is added now, whenever it deals its damage (StatusEvent burstApplied: before a burst due at once).
  const now = events.flatMap((e): StatusEvent[] => [...(e.kind === "burst" ? [{ kind: "burstApplied", frame: e.frame, operator: e.operator, element: e.element } as const] : []), ...(delay(e) === 0 ? [e] : [])]);
  if (!events.some((e) => delay(e) > 0)) return { state: st, now };
  // Which stops and slow-downs hold its delay (engine assumption burst-stops).
  const reading = engineReading(ctx.scenario, "burst-stops");
  const holds = (op: string) => (x: TimelineState["slowdowns"][number]) => (reading === "ultimates" ? x.ultimate === true : x.exempt !== op || (reading === "all" && x.ultimate === true));
  const later = events.flatMap((e): PendingBurst[] => {
    if (e.kind !== "burst" || delay(e) === 0) return [];
    const { frame: at, ...rest } = e;
    // The infliction's frame on the burst's record (record only: backlog after round 13 point 2, the bursts view's cause).
    const event = { ...rest, inflictedAt: at };
    return [{ kind: "burst", frame: operatorClockDue(st, e.operator, e.frame, delay(e), holds(e.operator)), clock: { operator: e.operator }, event, fromKind, ...(cast !== undefined ? { fromCast: cast } : {}), ...(st.targets ? { target: st.targets.current } : {}) }];
  });
  return { state: schedule(st, later), now };
}

/** A pending hit's kit entry, the skill its values come from and its kind. */
function pendingHitDef(ctx: TimelineContext, hit: PendingHit): { skill: Pick<KitSkill, "skillId">; kind: SkillType | "none"; kitHit: KitHit } {
  if (!hit.trigger) {
    const skill = kitSkill(ctx, hit.operator, hit.skillId);
    return { skill, kind: skill.kind, kitHit: skill.hits.find((h) => h.id === hit.hitId) as KitHit };
  }
  const { id, action, nested } = hit.trigger;
  const t = ctx.kits.get(hit.operator)?.triggers.find((x) => x.id === id);
  const a = t && triggerActionAt(t, action, nested);
  const kitHit = a?.kind === "hits" ? a.hits.find((h) => h.id === hit.hitId) : undefined;
  if (!kitHit) throw new EngineError(`${hit.operator} trigger ${id} has no hit ${hit.hitId}`);
  return { skill: { skillId: hit.skillId }, kind: kitHit.damageType, kitHit };
}

/** A pending hit's position in its kit list (skill hits, or its trigger action's hits): alternatives are judged in this order. */
function hitOrder(ctx: TimelineContext, hit: PendingHit): number {
  if (!hit.trigger) return kitSkill(ctx, hit.operator, hit.skillId).hits.findIndex((h) => h.id === hit.hitId);
  const { id, action, nested } = hit.trigger;
  const t = ctx.kits.get(hit.operator)?.triggers.find((x) => x.id === id);
  const a = t && triggerActionAt(t, action, nested);
  return a?.kind === "hits" ? a.hits.findIndex((h) => h.id === hit.hitId) : 0;
}

/** A kit hit's landing as a hit event, but whether it crit (landHit adds that once its damage is computed). */
function hitEventOf(st: TimelineState, hit: PendingHit, kitHit: KitHit, finisher: boolean): Extract<BattleEvent, { type: "hit" }> {
  return {
    // A skill's hit with a damage type of its own (KitHit.damageType) is a hit of that kind; the rest of the cast's events keep the skill's.
    type: "hit", frame: hit.frame, operator: hit.operator, skillId: hit.skillId, kind: kitHit.damageType,
    element: kitHit.reaction?.element ?? kitHit.element, finalStrike: kitHit.finalStrike ?? false, finisher, controlled: st.controlled === hit.operator,
    ...(kitHit.dive ? { dive: true } : {}),
    ...(kitHit.reaction ? { reaction: true } : {}),
    ...(hit.cast !== undefined ? { cast: hit.cast.index } : {}),
  };
}

/**
 * Whether a crit-triggered effect could fire on a hit event (TimelineContext.critListeners): a trigger on crits whose
 * other filters (`on` but its `crit`) and cause (`by`) match it. Its `if`, cooldown and counts aren't judged, so a hit
 * may roll that no trigger would have fired on: still right, a little less exact. With crit `distribution` only these
 * hits roll their crit (docs/design/damage.md "Damage distributions").
 */
function critMatters(ctx: TimelineContext, e: BattleEvent): boolean {
  return (ctx.critListeners ?? []).some(({ owner, trigger: t }) => {
    if (t.on.event !== "hit") return false;
    const { crit: _crit, ...on } = t.on;
    return eventMatches(on, e, owner, {}) && causeMatches(t.by, e, owner, t.on);
  });
}

/** The same of the own damage of a status (events.ts statusCritMatches); Combustion's ticks can't crit. */
function statusCritMatters(ctx: TimelineContext, e: StatusEvent): boolean {
  if (!ctx.critListeners || e.kind === "combustionTick") return false;
  const reaction = eventReaction(e);
  if (!reaction) return false;
  const event: BattleEvent = { type: "status", frame: e.frame, operator: e.operator, event: e, fromKind: "none", crit: { element: reaction.element } };
  return ctx.critListeners.some(({ owner, trigger: t }) => eventMatches(t.on, event, owner, {}) && causeMatches(t.by, event, owner, t.on));
}

/**
 * What a landing's phases read, fixed before any of them runs (backlog-after-round-44 point 1: the phases were closures
 * over landHit's `let`s): its kit hit and skill kind, the operator's build and panel as it lands, its cast, whether it
 * is a delayed hit's damage (`late`: only its damage) or lands on nothing (`away`: TimelineScenario.enemyAway), who was
 * controlled when its skill was cast, and the Link stacks its cast used. A phase function takes the scope and the two
 * values landHit threads through the phases, the state and what the hit's applications consumed so far, and returns both.
 */
interface LandingScope {
  readonly ctx: TimelineContext;
  readonly hit: PendingHit;
  readonly kitHit: KitHit;
  readonly kind: SkillType | "none";
  readonly build: Build;
  readonly panel: StatPanel;
  readonly castIndex: number | undefined;
  readonly late: boolean;
  readonly away: boolean;
  readonly controlled: string;
  readonly castLink: number;
  /** The last situation landingSituation worked out, for the state and consumption it was asked for (landingMemo). */
  readonly memo: LandingMemo;
}

/**
 * landingSituation's last answer and landingEval's context of it: a state object is never changed, so the same state
 * and consumption give the same situation (round 65: a landing worked out the one situation up to six times, each
 * condition's and value's evaluation context again). The one piece of a landing that changes as it runs.
 */
interface LandingMemo {
  st?: TimelineState;
  consumed?: number | undefined;
  situation?: Situation;
  ec?: EvalContext | undefined;
}

/** The landing's situation in `st` (what its conditions, values and modifiers read), with what it consumed so far. */
function landingSituation(scope: LandingScope, st: TimelineState, consumedSoFar?: number): Situation {
  const m = scope.memo;
  if (m.situation !== undefined && m.st === st && m.consumed === consumedSoFar) return m.situation;
  const { ctx, hit } = scope;
  const situation: Situation = { ...situationAt(ctx, hit.operator, st, hit.frame, consumedSoFar), controlled: scope.controlled, castLink: scope.castLink, ...(hit.eventCount !== undefined ? { eventCount: hit.eventCount } : {}) };
  m.st = st;
  m.consumed = consumedSoFar;
  m.situation = situation;
  m.ec = undefined;
  return situation;
}

/** The landing's evaluation context in `st` (KitHit / KitApplication / buff `if`s and values). */
function landingEval(scope: LandingScope, st: TimelineState, consumedSoFar: number): EvalContext {
  const situation = landingSituation(scope, st, consumedSoFar);
  return (scope.memo.ec ??= evalContext(scope.ctx.data, scope.build, scope.panel, scope.hit.skillId, situation));
}

/**
 * One phase of the hit's applications on the current target: those marked afterDamage (KitApplication.afterDamage) or
 * the others, none for a delayed hit's damage or a hit on nothing. Each application's condition and values read the
 * situation as the applications before it left it; a stage's status rules act on what it did (EnemyData.statusRules:
 * Tower 24's conversions); its bursts wait their turn (delayBursts). Returns the state, what was consumed so far (the
 * stacks its `consumed` events took added) and the status events that happen now.
 */
function applyPhase(scope: LandingScope, state: TimelineState, consumedSoFar: number, afterDamage: boolean): { readonly st: TimelineState; readonly consumed: number; readonly events: StatusEvent[] } {
  const { ctx, hit, kitHit, kind, build, panel, castIndex } = scope;
  let st = state;
  let consumed = consumedSoFar;
  const out: StatusEvent[] = [];
  const apps = scope.late || scope.away ? [] : (kitHit.applies ?? []).filter((app) => (app.afterDamage ?? false) === afterDamage);
  if (!apps.length) return { st, consumed, events: out };
  const ai = artsIntensity(ctx, st, hit.operator, hit.frame);
  for (const app of apps) {
    if (app.if && !decide(app.if, landingEval(scope, st, consumed))) continue;
    const resolved = resolveApplication(app, (v) => evaluate(v, landingEval(scope, st, consumed)), hit.eventSource, windowSourceAt(ctx, st, hit));
    if (!resolved) continue;
    const side = st;
    const held = heldFromNow(st, hit.frame);
    const staged = withStageRules(ctx, st, applyToEnemy(withLoggedReactionLevel(ctx, st.enemy, resolved, hit.frame, hit.operator), resolved, hit.frame, hit.operator, ai, (key) => skillValue(ctx.data, panel, build, hit.skillId, key), statusTweaks(ctx, st, hit.operator, hit.frame), () => attackerSide(side, hit.operator, hit.frame), held), hit.frame, hit.operator, ai, held);
    st = staged.st;
    const r = staged.r;
    const d = delayBursts(ctx, { ...st, enemy: r.state }, r.events, kind, castIndex);
    st = d.state;
    out.push(...d.now);
    for (const x of r.events) if (x.kind === "consumed") consumed += x.stacks;
  }
  return { st, consumed, events: out };
}

/**
 * The hit's kit buffs of one phase (KitBuffApplication.beforeDamage or not): each applied by its condition (an
 * enemy-side buff not on an enemy away), keepEnd's instance ending where the active one does (SaveBuffLifeTime: the time
 * left passed on). The before-damage buffs' buffApplied triggers run here (what they apply acts on the hit); the
 * after-damage ones' events are returned, for the hit's other triggers.
 */
function applyHitBuffs(scope: LandingScope, state: TimelineState, consumed: number, beforeDamage: boolean): { readonly st: TimelineState; readonly events: BattleEvent[] } {
  const { ctx, hit, kitHit, kind } = scope;
  let st = state;
  const into: BattleEvent[] = [];
  for (const a of scope.late ? [] : (kitHit.buffs ?? [])) {
    if ((a.beforeDamage ?? false) !== beforeDamage) continue;
    const def = ctx.kits.get(hit.operator)?.buffs.find((b) => b.id === a.buff);
    if (!def) throw new EngineError(`${hit.operator} has no buff ${a.buff}`);
    if (scope.away && def.target === "enemy") continue;
    if (a.if && !decide(a.if, landingEval(scope, st, consumed))) continue;
    const kept = a.keepEnd ? st.buffs.find((b) => b.id === def.id && b.owner === hit.operator && b.cast === undefined && activeAt(b, hit.frame)) : undefined;
    const r = addBuff(ctx, st, hit.operator, hit.skillId, a.duration !== undefined ? { ...def, duration: a.duration } : def, hit.frame, landingSituation(scope, st, consumed), undefined, a.untilFrame);
    st = r.state;
    if (kept && r.buff && r.applied) {
      const b = { ...r.buff, expiresAt: kept.expiresAt };
      st = { ...st, buffs: st.buffs.map((x) => (x === r.buff ? b : x)) };
    }
    if (r.applied) into.push(buffAppliedEvent(ctx, hit.frame, hit.operator, def, kind, r.buff));
  }
  if (beforeDamage && into.length) return { st: runTriggers(ctx, st, into, { operator: hit.operator, kind }), events: [] };
  return { st, events: into };
}

/** The hit's own SP (KitHit.sp; none for a delayed hit's damage), its event pushed into `into`. */
function grantHitSp(scope: LandingScope, st: TimelineState, consumed: number, into: BattleEvent[]): TimelineState {
  const { ctx, hit, kitHit, kind } = scope;
  if (kitHit.sp === undefined || scope.late) return st;
  const amount = resolveValue(ctx.data, scope.build, scope.panel, hit.skillId, kitHit.sp, landingSituation(scope, st, consumed));
  const grant = spGrantOf(ctx, hit.skillId, kitHit.sp, kitHit.spKind);
  const next = gainSp(st, amount, hit.frame, grant.kind, { operator: hit.operator, source: `hit ${hit.skillId} ${hit.hitId}` }, grant.sourceType);
  if (amount > 0) into.push({ type: "sp", frame: hit.frame, operator: hit.operator, amount, kind, natural: grant.kind === "natural", ...(grant.sourceType !== undefined ? { sourceType: grant.sourceType } : {}) });
  return next;
}

/**
 * The hit's stack gains its first target's consumption didn't make and another target's does (a landing logged on
 * several): once per landing, read with the most any target consumed. Each target's projectile hit runs its own
 * consumption check in the data, and what it creates is once per hit (Typhoeus's shot: floating_attack1_01_projhit
 * creates arrow_energy_buffer_2 on a consumption, its 0.2 s adding cooldown one Sign per shot). Round 55, 9c6e 49.95 s:
 * her plain shot consumed T3's Nature and not T4's, the first target, and the replay gave no Sign; with it her 5th
 * shot's burst at 52.80 s adds the 8th and opens the window the 53.98 s press took. Returns the state and the stacks
 * it changed.
 */
function gainsOnOthers(scope: LandingScope, state: TimelineState, consumed: number, otherLandings: readonly TargetLanding[]): { readonly st: TimelineState; readonly changed: readonly string[] } {
  const { ctx, hit, kitHit } = scope;
  const most = Math.max(consumed, ...otherLandings.map((o) => o.consumed ?? 0));
  if (!kitHit.gains?.length || scope.late || most <= consumed) return { st: state, changed: [] };
  const first = landingEval(scope, state, consumed);
  const atMost = landingEval(scope, state, most);
  const missed = kitHit.gains.filter((g) => g.if !== undefined && !decide(g.if, first) && decide(g.if, atMost));
  if (!missed.length) return { st: state, changed: [] };
  const was = state.stacks[hit.operator] ?? {};
  const st = { ...state, stacks: gainStacks(ctx, state.stacks, hit.operator, missed, atMost) };
  return { st, changed: changedStacks(was, st.stacks[hit.operator] ?? {}) };
}

/**
 * Its applications on its other targets (a landing logged on several): each swapped in, both phases (its damage there
 * is the log check's to read), what they set off recorded on it, the first target current again. Their status events
 * go to its triggers with the rest; the before-damage triggers on them run there, on that target (its damage is the
 * check's, so they act on what comes after: round 41, f57452bc1f02 34.69 s, Lifeng's battle-skill slam on two slugs,
 * its Knock Down on the fresh one a first Vulnerable stack, whose before-damage turbid_susceptibility the game ran:
 * the log lists his Physical Susceptibility and his set's DMG Dealt from 34.687 s, Mi Fu's 35.06 s attack 2 on that
 * slug ×1.12 her other one's; until then only the first target's ran them, which had a stack already). Each target's
 * facts (TargetLanding: a new per-target fact is a field here): its statuses before the hit's applications
 * (`othersBefore`, by index), and what they consumed there (their own stacks; a delayed hit's damage, which runs none,
 * takes its landing's: PendingHit.deferred.others). What the first target consumed is unchanged.
 */
function landOnOthers(scope: LandingScope, state: TimelineState, consumed: number, others: readonly number[], othersBefore: readonly EnemyStatus[], crits: StatusCrits): { readonly st: TimelineState; readonly landings: readonly TargetLanding[]; readonly events: readonly StatusEvent[] } {
  const { ctx, hit, kind, castIndex } = scope;
  let st = state;
  const landings: TargetLanding[] = [];
  const events: StatusEvent[] = [];
  others.forEach((k, i) => {
    const first = st.targets?.current as number;
    st = onTarget(st, k);
    st = { ...st, enemy: expireStatus(st.enemy, hit.frame) };
    const prior = st.enemy;
    const early = applyPhase(scope, st, consumed, false);
    const after = applyPhase(scope, early.st, early.consumed, true);
    st = after.st;
    const evs = [...early.events, ...after.events];
    st = retakeCombustionSnapshots(st, evs);
    st = recordStatus(ctx, st, evs, st.enemy, prior, undefined, crits);
    if (ctx.beforeDamage && evs.length) st = runTriggers(ctx, st, asEvents(evs, kind, castIndex, crits), { operator: hit.operator, kind }, (t) => t.beforeDamage === true, false);
    st = onTarget(st, first);
    const there = scope.late ? hit.deferred?.others?.find((o) => o.target === k)?.consumed : after.consumed - consumed;
    landings.push({ target: k, enemy: othersBefore[i] as EnemyStatus, ...(there !== undefined ? { consumed: there } : {}) });
    events.push(...evs);
  });
  return { st, landings, events };
}

/** Who applied some statuses, and when: a hit or a trigger. */
interface Applier {
  readonly operator: string;
  readonly frame: number;
  readonly fromKind: SkillType | "none";
  readonly cast?: number;
  readonly origin: Origin | null;
}

/** The state as the damage of statuses just applied still reads some of it (beforeStatusDamage). */
interface BeforeTriggers {
  /** With only what the triggers on the infliction itself gave. */
  readonly onInfliction: TimelineState;
  /** With what those on every event but the Shatter's gave; undefined where no Lift, Knock Down or Crush Shatters. */
  readonly shatter?: TimelineState;
}

/**
 * The triggers that act before the damage of statuses just applied, by a hit or by a trigger: a buff they give already
 * counts for it. Those on the infliction itself (inflictionApplied: the game's abilityEvent 126, sent before it resolves
 * the infliction into a reaction) run first, so a reaction's own hit sees what they give; those on the reaction or status
 * come after it (recordStatus). pending/zmdlogs-a7a7a40c97ed.json at 3859 ms and pending/zmdlogs-891566c224f8.json at
 * 6787 and 31010 ms: Arcane's Corrosion hit has Solemn Phalanx's INT Arts DMG, which her battle skill's infliction
 * creates, and not Hot Work's Nature DMG, which the Corrosion creates (test 51). `burst`: a hit computed as a burst.
 */
function beforeStatusDamage(ctx: TimelineContext, state: TimelineState, statuses: readonly StatusEvent[], burst: readonly StatusEvent[], by: Applier): { readonly st: TimelineState; readonly before: BeforeTriggers } {
  if ((!statuses.length && !burst.length) || !ctx.beforeDamage) return { st: state, before: { onInfliction: state } };
  const own = asEvents([...statuses, ...burst], by.fromKind, by.cast);
  const run = (st: TimelineState, events: readonly BattleEvent[], onInfliction: boolean) =>
    runTriggers(ctx, st, events, by.origin, (t) => t.beforeDamage === true && (t.on.event === "inflictionApplied") === onInfliction, false);
  const onInfliction = run(state, own, true);
  let st = onInfliction;
  let shatter: TimelineState | undefined;
  if (shatters(statuses)) {
    // The Shatter's own triggers come after the Lift's damage (landFirst): those on the other events first.
    const ofShatter = (e: BattleEvent) => e.type === "status" && shatterEvent(e.event);
    st = shatter = run(st, own.filter((e) => !ofShatter(e)), false);
    st = run(st, own.filter(ofShatter), false);
  } else st = run(st, own, false);
  // A Breach has its applier's Arts Intensity after those triggers: what they stand for comes before the data's
  // FractureAction (Pogranichnik's battle skill: the SP of the Vulnerable stacks consumed, then the Breach;
  // the SP fills his Living Banner's bank, whose Fervent Morale layer adds Arts Intensity +8: c4f307cd039a's 34.04 s
  // Breach reads ×1.008 without the layer that SP made, as do the hits under it).
  if (statuses.some((e) => e.kind === "physical" && e.status === "breach")) {
    const ai = artsIntensity(ctx, st, by.operator, by.frame);
    const physical = st.enemy.physical.map((x) => (x.status === "breach" && x.operator === by.operator && x.appliedAt === by.frame && x.artsIntensity < ai ? { ...x, artsIntensity: ai } : x));
    if (physical.some((x, i) => x !== st.enemy.physical[i])) st = { ...st, enemy: { ...st.enemy, physical } };
  }
  return { st, before: { onInfliction, ...(shatter ? { shatter } : {}) } };
}

/**
 * Whether a forced Lift (Knock Down, Crush) Shatters a Solidified enemy: the status's own damage comes first (the data's
 * AirborneAction before the Shatter), so it sees the Solidification and not what the Shatter's triggers give.
 * a27bc3527682 at 14630 / 44993 / 63630 ms and ad7f5ee2c91c at 12173 / 38169 ms: Estella's combo Lifts read with OBJ
 * Razorhorn's DMG vs Solidified (+0.224 / +0.176) and without the ATK its Shatter's consumption makes (+0.336 / +0.264),
 * 5 of 5 exactly; the Shatter and the combo's own hit read the ATK.
 */
const shatters = (statuses: readonly StatusEvent[]): boolean => statuses.some(shatterEvent) && statuses.some(ownDamageFirst);

/**
 * The Stagger of the Lifts and Knock Downs among some statuses, each after its own damage: their buff's one DamageAction
 * has the damage unit, then the Stagger unit (BattleConstants.statusStagger, raised by their applier's Arts Intensity).
 * The log lists the applying hit's Stagger on both lines, so what it lists hides it; its bar loses both
 * (docs/combat-mechanics.md §5). A break holds the clocks as a hit's does; what is triggered by it or by a node acts at once.
 */
function dealStatusStagger(ctx: TimelineContext, state: TimelineState, statuses: readonly StatusEvent[], by: Applier): TimelineState {
  let st = state;
  for (const e of statuses) {
    if (e.kind !== "physical" || (e.status !== "lift" && e.status !== "knockdown")) continue;
    const stagger = ctx.data.constants.statusStagger[e.status] * artsIntensityStagger(artsIntensity(ctx, st, e.operator, e.frame));
    const dealt = dealPoise(ctx, st, e.operator, stagger, e.frame);
    st = broken(dealt) ? breakHold(ctx, dealt.state, e.frame) : dealt.state;
    if (dealt.events.length) st = runTriggers(ctx, st, dealt.events, by.origin);
  }
  return st;
}

/**
 * The damage and Stagger of the Lift, Knock Down or Crush among some applied statuses, and what they set off (`was`: the
 * enemy before them); `rest`: the other statuses.
 */
function landFirst(ctx: TimelineContext, state: TimelineState, statuses: readonly StatusEvent[], before: BeforeTriggers, was: EnemyStatus | undefined, by: Applier): { readonly st: TimelineState; readonly rest: readonly StatusEvent[] } {
  if (!statuses.some(ownDamageFirst)) return { st: state, rest: statuses };
  const firsts = statuses.filter(ownDamageFirst);
  const crits: StatusCrits = new Map();
  const solidified = shatters(statuses) ? (was?.statuses ?? []).filter((x) => x.status === "solidification" && x.expiresAt > by.frame) : [];
  const enemy = solidified.length ? { ...state.enemy, statuses: [...state.enemy.statuses.filter((x) => x.status !== "solidification"), ...solidified] } : state.enemy;
  const side = before.shatter ? attackerSide(before.shatter, by.operator, by.frame) : undefined;
  const st = dealStatusStagger(ctx, recordStatus(ctx, state, firsts, enemy, was, before.onInfliction, crits, side), firsts, by);
  return { st: afterStatusDamage(ctx, st, firsts, crits, by), rest: statuses.filter((e) => !firsts.includes(e)) };
}

/** The triggers that act after the damage of applied statuses. */
const afterStatusDamage = (ctx: TimelineContext, st: TimelineState, statuses: readonly StatusEvent[], crits: StatusCrits, by: Applier): TimelineState =>
  runTriggers(ctx, st, asEvents(statuses, by.fromKind, by.cast, crits), by.origin, ctx.beforeDamage ? (t) => !t.beforeDamage : undefined);

/**
 * What a trigger's application did, as a hit's: the triggers that act before the statuses' damage, their damage, the
 * others (`was`: the enemy before it). A Combustion keeps the attacker side with what the first gave.
 */
export function landTriggerStatuses(ctx: TimelineContext, state: TimelineState, statuses: readonly StatusEvent[], was: EnemyStatus, by: Applier): TimelineState {
  if (!statuses.length) return state;
  const { st: triggered, before } = beforeStatusDamage(ctx, state, statuses, [], by);
  const { st, rest } = landFirst(ctx, retakeCombustionSnapshots(triggered, statuses), statuses, before, was, by);
  const crits: StatusCrits = new Map();
  return afterStatusDamage(ctx, recordStatus(ctx, st, rest, st.enemy, was, before.onInfliction, crits), rest, crits, by);
}

/**
 * Lands one pending hit: its own effects, its damage, then the triggers its events start. A delayed hit
 * (KitHit.enemyDelay) lands twice: its effects at its frame, which schedules its damage (PendingHit.deferred).
 *
 * The order of its phases (round 42, the round-41-several-targets report point 1; docs/design/timeline.md "A landing's
 * phases"): SP of its cast; its first target swapped in; whether it happens (KitHit.if, a branch); the applications
 * (applyPhase(…, false)); the before-damage triggers on them (inflictionApplied first); its stacks; before-damage buffs
 * (applyHitBuffs(…, true)) and their triggers; before-damage SP (grantHitSp); a Lift / Knock Down / Crush's own damage
 * (status-hit-order); its damage and record (addHits: in TimelineState.hits from here on); the after-damage
 * applications (applyPhase(…, true)) and their before-damage triggers; after-damage buffs, used-up stacks, SP, energy;
 * the statuses' record; its other targets (landOnOthers: both phases on each, their facts joined to its record,
 * withOtherTargets); Stagger; a delayed hit's damage scheduled; then every other trigger on its events. The phases are
 * functions of a LandingScope (what they read, fixed once) and the two values threaded here: the state and what the
 * applications consumed so far.
 */
export function landHit(ctx: TimelineContext, state: TimelineState, hit: PendingHit): TimelineState {
  let st = state;
  const { skill, kind, kitHit } = pendingHitDef(ctx, hit);
  const castIndex = hit.cast?.index;
  // A delayed hit's damage (`late`: only its damage), or its landing without it (`withDamage` false).
  const late = hit.deferred !== undefined;
  // A replayed cast's landing that finds no target (PendingHit.whiffFrom): only the stacks its cast uses up at it go.
  if (hit.whiffFrom !== undefined && hit.frame >= hit.whiffFrom && !late) {
    if (!hit.usesUp) return st;
    const own = st.stacks[hit.operator] ?? {};
    return { ...st, stacks: { ...st.stacks, [hit.operator]: { ...own, ...Object.fromEntries(hit.usesUp.map((u) => [u.stack, Math.max(0, (own[u.stack] ?? 0) - u.amount)])) } } };
  }
  const withDamage = kitHit.enemyDelay === undefined || late;
  // The enemy out of reach (TimelineScenario.enemyAway): the hit lands on nothing; what it gives its own team comes.
  const away = enemyAwayAt(ctx.scenario, hit.frame);
  const spEvents: BattleEvent[] = [];
  if (hit.sp > 0 && !late) {
    const spKind = hit.spKind ?? "returned";
    st = gainSp(st, hit.sp, hit.frame, spKind, { operator: hit.operator, source: `hit ${hit.skillId} ${hit.hitId}` }, hit.spSource);
    spEvents.push({ type: "sp", frame: hit.frame, operator: hit.operator, amount: hit.sp, kind, natural: spKind === "natural", ...(hit.spSource !== undefined ? { sourceType: hit.spSource } : {}) });
  }
  const build = ctx.builds.get(hit.operator) as Build;
  // Several targets (TimelineScenario.landingTargets): it lands on its first target, its applications reach the others
  // too (below); one without an entry lands on the target hit last.
  const targets = landingTargetsOf(ctx, hit, kitHit.events);
  if (targets?.[0] !== undefined) st = onTarget(st, targets[0]);
  const enemyNow = expireStatus(st.enemy, hit.frame);
  if (enemyNow !== st.enemy) st = { ...st, enemy: enemyNow };
  const panel = panelAt(ctx, hit.operator, hit.frame);
  // Its situation as it lands, before its own effects: whether it happens (KitHit.if) and its extra scale.
  // Who counts as controlled is who was when its skill was cast.
  const controlled = hit.controlledAtCast ?? st.controlled;
  // The Link stacks its cast used (castLink; a triggered hit is of no cast: 0).
  const castLink = castIndex !== undefined ? (st.casts[castIndex]?.link ?? 0) : 0;
  const scope: LandingScope = { ctx, hit, kitHit, kind, build, panel, castIndex, late, away, controlled, castLink, memo: {} };
  const before = landingSituation(scope, st);
  const buffsAtLanding = st.buffs;
  const staggerAtLanding = st.stagger;
  const happens = (h: PendingHit) => {
    const def = h === hit ? kitHit : pendingHitDef(ctx, h).kitHit;
    return !def.if || decide(def.if, evalContext(ctx.data, build, panel, hit.skillId, before));
  };
  // Alternatives of one landing are judged together, on the situation before any of them: the first in kit order that happens lands.
  if (late) {
    // Its landing decided it.
  } else if (hit.branch) {
    const members = [hit, ...ofKind(st.scheduled, "hit").filter((p) => p.branch === hit.branch)].sort((a, b) => hitOrder(ctx, a) - hitOrder(ctx, b));
    const chosen = members.find(happens);
    st = { ...st, scheduled: st.scheduled.filter((p) => !(p.kind === "hit" && p.branch === hit.branch) || p === chosen) };
    if (chosen !== hit) return st;
  } else if (!happens(hit)) return st;
  // A poise-only landing (KitHit.poiseOnly): its Stagger and nothing else (the cast's SP on its first landing stays).
  if (kitHit.poiseOnly) {
    if (kitHit.poise === undefined || away || (kitHit.poiseControlledOnly && controlled !== hit.operator)) return spEvents.length ? runTriggers(ctx, st, spEvents, { operator: hit.operator, kind }) : st;
    const r = dealPoise(ctx, st, hit.operator, resolveValue(ctx.data, build, panel, hit.skillId, kitHit.poise, before), hit.frame);
    return runTriggers(ctx, broken(r) ? breakHold(ctx, r.state, hit.frame) : r.state, [...r.events, ...spEvents], { operator: hit.operator, kind });
  }
  // What the hit applies comes first: its own damage and a reaction's initial hit already see the new status.
  // Applications marked afterDamage run after the damage instead (KitApplication.afterDamage).
  let consumed = hit.deferred?.consumed ?? 0;
  const earlyPhase = applyPhase(scope, st, consumed, false);
  st = earlyPhase.st;
  consumed = earlyPhase.consumed;
  const statusEvents = earlyPhase.events;
  // A hit computed as a burst is one for triggers too (its damage is the hit's own); its buff is added at its landing
  // (burstApplied), a delayed one's before its damage (KitHit.enemyDelay: Typhoeus's Power Shot).
  const reaction = kitHit.reaction;
  const burst: StatusEvent[] = reaction?.kind === "burst" && !away
    ? [...(late ? [] : [{ kind: "burstApplied", frame: hit.frame, operator: hit.operator, element: reaction.element } as const]), ...(withDamage ? [{ kind: "burst", frame: hit.frame, operator: hit.operator, element: reaction.element } as const] : [])]
    : [];
  const by: Applier = { operator: hit.operator, frame: hit.frame, fromKind: kind, ...(castIndex !== undefined ? { cast: castIndex } : {}), origin: { operator: hit.operator, kind } };
  const { st: triggered, before: beforeTriggers } = beforeStatusDamage(ctx, st, statusEvents, burst, by);
  st = triggered;
  let stacksChanged: string[] = [];
  if (kitHit.gains?.length && !late) {
    const was = st.stacks[hit.operator] ?? {};
    st = { ...st, stacks: gainStacks(ctx, st.stacks, hit.operator, kitHit.gains, landingEval(scope, st, consumed)) };
    stacksChanged = changedStacks(was, st.stacks[hit.operator] ?? {});
  }
  // Buffs applied before the damage: their buffApplied triggers run before it too (what they apply acts on the hit).
  st = applyHitBuffs(scope, st, consumed, true).st;
  // SP granted before the damage (KitHit.spBeforeDamage): its triggers act before it too (a buff they apply counts for the hit).
  // The stacks the hit gains with it go too: what fills a bank of SP (Pogranichnik's Living Banner, talent 1's
  // abilityEvent on the ObtainCostAction) makes its layer before the DamageAction (d4fb69b036fe 47.92 s: his combo's
  // second slash crosses 80 and reads with the Fervent Morale it made, the log listing it since that ms).
  const stacksEarly = kitHit.spBeforeDamage === true && (kitHit.gains?.length ?? 0) > 0 && !late;
  if (kitHit.spBeforeDamage) {
    const early: BattleEvent[] = [];
    st = grantHitSp(scope, st, consumed, early);
    if (stacksEarly) early.push({ type: "stacks", frame: hit.frame, operator: hit.operator, changed: stacksChanged });
    if (early.length) st = runTriggers(ctx, st, early, { operator: hit.operator, kind });
  }
  // A Combustion the hit formed keeps the attacker side its damage sees: with what its application's triggers gave.
  st = retakeCombustionSnapshots(st, statusEvents);
  // A Lift, Knockdown or Crush it applied deals its own damage first, and what that sets off acts (engine assumption
  // status-hit-order `first`): the data's AirborneAction / KnockDownAction / CrushAction come before the skill's
  // DamageAction, and the status's buff runs its DamageAction (then its IgniteAction) as it's created. 16 of 16 batches
  // where such a status crit below the Wolven Blood max (Rossi's 2fd9 14.56 and 42.14 s, d572 5.50 and 77.69 s, 4e5e
  // 12.22 s…; Chen's a9d7 12.04, 40.46, 61.52 s, c4f3 65.57 s) have the applying hit read the layer that crit made
  // (scripts/probes/same-ms/batches.ts); the Endministrator's crystal shatter on it before the hit too (her kit's K1).
  const landedFirst = engineReading(ctx.scenario, "status-hit-order") === "first" ? landFirst(ctx, st, statusEvents, beforeTriggers, before.enemy, by) : { st, rest: statusEvents };
  st = landedFirst.st;
  const afterEvents = landedFirst.rest;
  // A finisher (skillSpecification 8) is multiplied by the enemy's finisher multiplier (attribute 27).
  const finisher = !hit.trigger && ctx.data.skills[hit.skillId]?.timing?.specification === 8;
  const critMode = ctx.scenario.options.crit;
  let roll: number | undefined;
  // Rolled crits roll every hit; `distribution` only those a crit-triggered effect could fire on (critMatters).
  if ((critMode === "rolled" || (critMode === "distribution" && critMatters(ctx, hitEventOf(st, hit, kitHit, finisher)))) && hit.fixed === undefined && withDamage && !away) ({ value: roll, state: st } = draw(ctx, st, "crit"));
  // A landing of a random landed count at the expected count (PendingHit.landedOf): its damage and Stagger × E[N] / L.
  const landedCounts = hit.landedOf !== undefined && kitHit.landedCount ? landedCountsAt(kitHit.landedCount, build.potential) : undefined;
  const landedScale = landedCounts ? landedCounts.reduce((a, b) => a + b, 0) / landedCounts.length / (hit.landedOf as number) : 1;
  // A replayed fight's logged crit for this landing (TimelineScenario.loggedCrits), which decides it.
  const loggedCrit = hit.fixed === undefined && withDamage ? loggedCritAt(ctx, hit.operator, kitHit.events, hit.frame, { skillId: hit.skillId, hitId: hit.hitId, ...(ctx.pairedCrits ? { nth: twinsBefore(st, hit) } : {}) }, hit.ref) : undefined;
  const decorations = hitDecorations(kitHit, finisher);
  // The first tick of a ticking buff lands before the buff's own modifiers act (PendingHit.firstTickOf).
  const first = hit.firstTickOf;
  const seen = first ? { ...st, buffs: st.buffs.filter((b) => !(b.owner === first.owner && b.id === first.id && b.appliedAt === first.appliedAt)) } : st;
  // Its damage's situation is its own (below), so damageOptions takes it rather than working out the frame's (round 57).
  const ownSituation = { ...before, consumed };
  const landingOptions = hit.fixed !== undefined || !withDamage || away ? null : damageOptions(ctx, seen, hit.operator, st.enemy, hit.frame, castIndex, hit.snapshot, ATK_SNAPSHOT_ZONES, ownSituation);
  // A finisher, castable only on a Staggered enemy, deals every hit with the Stagger's parts, a hit after the Stagger's
  // end too (engine assumption finisher-stagger): pending/zmdlogs-7e19489ae503, Ember's hit_2 at 33.15 s after Chen's
  // ultimate stop ×1.564 the replay's unstaggered reading (×1.43 its Staggered parts, × the ×1.096 her first hit has),
  // Chen's ultimate hit at the same ms plain unstaggered, the log's Stagger ended at 30.86 s.
  const options = landingOptions && finisher && !landingOptions.staggered && engineReading(ctx.scenario, "finisher-stagger") === "cast" ? { ...landingOptions, staggered: true } : landingOptions;
  const inputs: LandingInputs | null = !options ? null : { kind: "hit", operator: hit.operator, build, panel, skill, hit: kitHit, options: {
    ...options,
    decorations,
    ...(roll !== undefined ? { critRoll: roll } : {}),
    ...(typeof loggedCrit === "boolean" ? { crit: loggedCrit ? ("always" as const) : ("never" as const) } : {}),
    modifiers: [
      ...options.modifiers,
      ...(finisher ? [finisherModifier(ctx.data, ctx.enemy.id)] : []),
      ...loggedModifiersAt(ctx, hit.operator, kitHit.events, hit.frame),
      ...(landedCounts ? [{ zone: "multiplicative" as const, value: landedScale - 1, source: `random landed count (KitHit.landedCount): E[N] / ${hit.landedOf as number} planned landings` }] : []),
      // A follower's projectile reaches the enemy as often as the operator controlled now keeps her near it.
      ...followerModifiers(ctx, kitHit, hit.operator, st.controlled),
    ],
    situation: ownSituation,
    // Its modifiers' conditions see the enemy and the buffs as the damage is computed: after the hit's own applications and
    // beforeDamage buffs (whose modifiers count for it: Yvonne's 10th layer gives its Crit DMG to the shot that adds it),
    // and Staggered by the Lift before it as its × 1.3 does (tests/lean-rules.test.ts "Stagger").
    ...(st.enemy !== before.enemy || st.buffs !== buffsAtLanding || st.stagger !== staggerAtLanding ? { modifierSituation: { ...before, consumed, ...buffSituation(landingSituation(scope, st, consumed)) } } : {}),
  } };
  const result = !withDamage || away ? null : !inputs ? fixedHit(skill.skillId, kitHit, hit.fixed as number) : landingDamage(ctx.data, ctx.scenario.target, inputs);
  const facts = (): LandingFacts => {
    const layers: Record<string, number> = {};
    for (const b of buffsAtLanding) if (b.owner === hit.operator && b.cast === undefined && activeAt(b, hit.frame)) layers[b.id] = (layers[b.id] ?? 0) + 1;
    return {
      stacks: before.stacks ?? {}, enemy: before.enemy ?? NO_STATUS, consumed, ...(hit.eventCount !== undefined ? { eventCount: hit.eventCount } : {}), castLink, controlled,
      buffLayers: layers, staggered: before.staggered ?? false, enemyHp: before.enemyHp ?? 1,
    };
  };
  // Its other targets (a landing logged on several): their statuses before its applications, as it lands (landOnOthers
  // runs the applications there, after the first target's late phase, and gathers each one's TargetLanding).
  const others = st.targets ? (targets ?? []).slice(1).filter((k) => k !== st.targets?.current) : [];
  const othersBefore = others.map((k) => expireStatus(targetEnemy(st, k), hit.frame));
  const ownLanding: LandedHit | null = !result ? null : { ...result, count: 1, frame: hit.frame, operator: hit.operator, ...(castIndex !== undefined ? { cast: castIndex } : {}), ...(kitHit.fixedDamage !== undefined ? { fixed: true as const } : {}), ...(hit.ref !== undefined ? { ref: hit.ref } : {}), ...(hit.fired ? { fired: hit.fired } : {}), ...(st.targets ? { target: st.targets.current } : {}),
    // A replay's landings carry their facts (a pinned one with its reference; one a trigger lands, matched to the log by time).
    ...(hit.ref !== undefined || ctx.replayed ? { facts: facts() } : {}), ...(loggedCrit !== undefined ? { loggedCrit } : {}), ...(ctx.keepInputs && inputs ? { inputs } : {}),
    ...(landedCounts && castIndex !== undefined ? { landed: { cast: castIndex, of: hit.landedOf as number, counts: landedCounts, scale: landedScale } } : {}) };
  // Its record is in TimelineState.hits from its damage on (the recording buffs count it now, and a hit a trigger lands
  // meanwhile sees it: twinsBefore); its other targets' facts join it at this index once they are known (withOtherTargets).
  const slot = hitCount(st);
  if (ownLanding) st = addHits(st, [ownLanding]);
  // The enemy the damage saw: the reactions of the applications before it see it too.
  const enemyAtDamage = st.enemy;
  const latePhase = applyPhase(scope, st, consumed, true);
  st = latePhase.st;
  consumed = latePhase.consumed;
  const lateEvents = latePhase.events;
  // Triggers that act on a hit's own status events before its damage act on these as they happen.
  const beforeLateTriggers = st;
  if (lateEvents.length && ctx.beforeDamage) st = runTriggers(ctx, st, asEvents(lateEvents, kind, castIndex), { operator: hit.operator, kind }, (t) => t.beforeDamage === true, false);
  st = retakeCombustionSnapshots(st, lateEvents);
  const afterBuffs = applyHitBuffs(scope, st, consumed, false);
  st = afterBuffs.st;
  const events = afterBuffs.events;
  if (hit.usesUp && !late) {
    const own = st.stacks[hit.operator] ?? {};
    st = { ...st, stacks: { ...st.stacks, [hit.operator]: { ...own, ...Object.fromEntries(hit.usesUp.map((u) => [u.stack, Math.max(0, (own[u.stack] ?? 0) - u.amount)])) } } };
  }
  if (kitHit.sp !== undefined && !kitHit.spBeforeDamage) st = grantHitSp(scope, st, consumed, spEvents);
  if (kitHit.energy && !late) {
    const amount = resolveValue(ctx.data, build, panel, hit.skillId, kitHit.energy, landingSituation(scope, st, consumed));
    st = gainEnergy(ctx, st, hit.operator, amount, hit.frame, { source: "hits" });
  }
  const crits: StatusCrits = new Map();
  st = recordStatus(ctx, st, afterEvents, enemyAtDamage, before.enemy, beforeTriggers.onInfliction, crits);
  if (lateEvents.length) st = recordStatus(ctx, st, lateEvents, st.enemy, undefined, beforeLateTriggers, crits);
  // The Lifts and Knock Downs landFirst hasn't landed (its other reading's, and those applied after the damage).
  st = dealStatusStagger(ctx, st, [...afterEvents, ...lateEvents], by);
  const onOthers = landOnOthers(scope, st, consumed, others, othersBefore, crits);
  st = onOthers.st;
  const { landings: otherLandings, events: otherEvents } = onOthers;
  if (ownLanding && otherLandings.length) st = withOtherTargets(st, slot, otherLandings);
  const othersGains = gainsOnOthers(scope, st, consumed, otherLandings);
  st = othersGains.st;
  if (othersGains.changed.length && !stacksEarly) stacksChanged = [...new Set([...stacksChanged, ...othersGains.changed])];
  // Stagger: Final Strikes' only while their operator is controlled (onlyEnableForMainChar).
  const poiseEvents: BattleEvent[] = [];
  if (withDamage && !away && kitHit.poise !== undefined && (!kitHit.poiseControlledOnly || controlled === hit.operator)) {
    const landing = {
      hit: { element: kitHit.reaction?.element ?? kitHit.element, skillType: kitHit.reaction || kind === "none" ? null : kind, staggered: isStaggered(st, hit.frame), kind: kitHit.reaction?.kind ?? kind, decorations },
      ec: landingEval(scope, st, consumed),
      ...(castIndex !== undefined ? { cast: castIndex } : {}),
    };
    const r = dealPoise(ctx, st, hit.operator, resolveValue(ctx.data, build, panel, hit.skillId, kitHit.poise, landingSituation(scope, st, consumed)) * landedScale, hit.frame, landing);
    // The break holds every clock (engine assumption break-hold).
    st = broken(r) ? breakHold(ctx, r.state, hit.frame) : r.state;
    poiseEvents.push(...r.events);
  }
  // A stage's own Stagger for the damage it took (EnemyData.stageStagger: Tower 22's 5 per instance of Skill DMG).
  if (ctx.enemy.stageStagger && withDamage && !away) {
    const r = withStageStagger(ctx, st, hit.frame, hit.operator, kitHit.reaction ? null : kind);
    st = broken(r) ? breakHold(ctx, r.state, hit.frame) : r.state;
    poiseEvents.push(...r.events);
  }
  const hitEvent: BattleEvent = {
    ...hitEventOf(st, hit, kitHit, finisher),
    ...(typeof loggedCrit === "boolean" ? (loggedCrit ? { crit: true } : {}) : (ctx.scenario.options.crit === "always" && hit.fixed === undefined) || result?.crit ? { crit: true } : {}),
  };
  if (!withDamage && !away) {
    // Its damage, on the enemy's clock (a replay's at its logged frame); its landing is past, cut casts or not.
    const { branch: _b, damageFrame, pinned: _p, ...rest } = hit;
    const at = damageFrame ?? hit.frame + (kitHit.enemyDelay as number);
    const others = otherLandings.map((o) => ({ target: o.target, consumed: o.consumed ?? 0 }));
    st = schedule(st, [{ ...rest, frame: at, clock: "enemy", launchAt: hit.frame, deferred: { consumed, ...(others.length ? { others } : {}) }, ...(damageFrame !== undefined ? { pinned: true as const } : {}) }]);
  }
  const all: BattleEvent[] = [
    ...(withDamage && !away ? [hitEvent] : []), ...asEvents(afterEvents, kind, castIndex, crits), ...asEvents(burst, kind, castIndex), ...asEvents(lateEvents, kind, castIndex, crits), ...asEvents(otherEvents, kind, castIndex, crits), ...poiseEvents, ...events, ...spEvents,
    ...(kitHit.heals && withDamage ? healEvents(ctx, st, hit.operator, kitHit.heals, hit.frame, kind) : []),
    ...(kitHit.gains?.length && !stacksEarly ? [{ type: "stacks" as const, frame: hit.frame, operator: hit.operator, changed: stacksChanged }] : []),
    ...(stacksEarly && othersGains.changed.length ? [{ type: "stacks" as const, frame: hit.frame, operator: hit.operator, changed: othersGains.changed }] : []),
  ];
  return runTriggers(ctx, st, all, { operator: hit.operator, kind }, ctx.beforeDamage ? (t) => !t.beforeDamage : undefined);
}

/** A burst lands: before-damage triggers on it, its damage (on the enemy as it is now), then its other triggers. */
export function landBurst(ctx: TimelineContext, state: TimelineState, b: PendingBurst): TimelineState {
  // Several targets: on the target whose infliction set it off, the one hit last current again after.
  return withTarget(state, b.target, (s) => landBurstOn(ctx, s, b));
}

function landBurstOn(ctx: TimelineContext, state: TimelineState, b: PendingBurst): TimelineState {
  // Not held back while the enemy is away (TimelineScenario.enemyAway): an Arts Burst is of inflictions it already
  // took, and its effects come (pending/zmdlogs-4a64e58e75ad.json: Arcane's Nature burst at 29.30 s, 0.15 s into the
  // stretch and unlogged, gave the Will burst debuff of her weapon the log lists from 51.31 s; held back, 6 plain
  // fewer). The totals leave its damage out (fightTotals).
  const origin = { operator: b.event.operator, kind: b.fromKind };
  // As it was inflicted, at its own frame (kind and frame first, as status.ts makes it).
  const { kind: burstKind, ...rest } = b.event;
  const burst = { kind: burstKind, frame: b.frame, ...rest };
  const events = asEvents([burst], b.fromKind, b.fromCast);
  // A Combustion's last tick is due on its end frame, after this step (IN_FRAME): it stays for it (withDueTicks).
  let st = { ...state, enemy: withDueTicks(state.enemy, b.frame) };
  if (ctx.beforeDamage) st = runTriggers(ctx, st, events, origin, (t) => t.beforeDamage === true, false);
  const crits: StatusCrits = new Map();
  st = recordStatus(ctx, st, [burst], expireStatus(st.enemy, b.frame), undefined, undefined, crits);
  return runTriggers(ctx, st, asEvents([burst], b.fromKind, b.fromCast, crits), origin, ctx.beforeDamage ? (t) => !t.beforeDamage : undefined);
}
