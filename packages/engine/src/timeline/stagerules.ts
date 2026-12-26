// The timeline's hooks for a stage's rules. Its status rules (EnemyData.statusRules, engine stage.ts applyStageRules):
// after every application to the enemy (landing.ts landHit's, actions.ts's trigger `apply`), what the stage makes of
// its events, the fight's first Arts element it keeps (TimelineState.stageElement) and the team SP it gives. An enemy
// without such rules: nothing changes, and the state keeps no first element. Its team buff (EnemyData.teamBuff, round
// 36: Tower 25's): a DMG bonus for one skill type in every hit's modifiers (stage.ts stageTeamModifiers, added by
// context.ts createContext), and at every cast
// of a skill type the team SP and a cooldown layer (actions.ts runTriggers, before the kits' triggers on the cast). Its
// enrage (EnemyData.enrage, round 39: Hard 18's Skydrummer): where the scenario casts it (an enemy action `enrage`),
// the calm shield from the fight's start, the skill's absorb window and the enraged shield to its count's end or a
// Stagger break, as a multiplicative modifier on every damage it takes (situation.ts damageOptions; the log check's
// replay casts none: the fixture's stageFactors entry gives its windows, packages/logs stage.ts stageFactorsOf).

import type { ArtsElement } from "../reactions.ts";
import type { EnemyStatus, StatusEvent } from "../status.ts";
import type { BattleEvent } from "../events.ts";
import type { ActiveBuff } from "../buffs.ts";
import { applyStageRules, enrageEnd } from "../stage.ts";
import { ELEMENTS } from "../attributes.ts";
import type { Modifier } from "../effects.ts";
import { EngineError } from "../errors.ts";
import type { TimelineContext, TimelineState } from "./state.ts";
import { gainSp, inBreakPhase, isStaggered, rebaseCooldowns, takePoise } from "./resources.ts";

/** Whether the scenario casts the enemy's enrage (an enemy action `enrage`): the calm shield holds from the start then. */
function castsEnrage(ctx: TimelineContext): boolean {
  return (ctx.scenario.enemyActions ?? []).some((a) => a.kind === "enrage");
}

/** The enemy casting its enrage skill at a frame (an enemy action `enrage`); an enemy without one is an error. */
export function enrageCast(ctx: TimelineContext, st: TimelineState, frame: number): TimelineState {
  if (!ctx.enemy.enrage) throw new EngineError(`${ctx.enemy.id} has no enrage skill (EnemyData.enrage): an enemy action \`enrage\` needs one`);
  return { ...st, enrage: { casts: [...(st.enrage?.casts ?? []), frame], breaks: st.enrage?.breaks ?? [] } };
}

/**
 * The damage-taken factor of a boss's enrage at a frame (EnemyData.enrage), as multiplicative modifiers per element
 * its shields cover (every one but Ether on Hard 18), or none where the scenario casts no enrage. The calm shield from
 * the fight's start to the first cast's switch frame; each cast's absorb factor over its frames; each cast's enraged
 * shield from its switch to its count's end (engine stage.ts enrageEnd over the reactions so far, the phase the casts
 * before it: no Vortex, which only the boss's hits on the controlled operator make) or the first Stagger break after
 * its switch. The calm shield doesn't come back (8915's hits read ×1 after the enraged shield's end).
 */
export function enrageModifiers(ctx: TimelineContext, st: TimelineState, frame: number): Modifier[] {
  const e = ctx.enemy.enrage;
  if (!e || !castsEnrage(ctx)) return [];
  const casts = st.enrage?.casts ?? [];
  const factors = Object.fromEntries(ELEMENTS.map((el) => [el, 1])) as Record<(typeof ELEMENTS)[number], number>;
  const times = (taken: Readonly<Record<(typeof ELEMENTS)[number], number>>) => {
    for (const el of ELEMENTS) factors[el] *= taken[el];
  };
  const first = casts[0];
  if (first === undefined || frame < first + e.switchFrame) times(e.calm.damageTaken);
  casts.forEach((c, i) => {
    // The absorb buff's product-zone scale takes every damage (no element condition).
    if (frame >= c + e.absorb.from && frame < c + e.absorb.to) for (const el of ELEMENTS) factors[el] *= e.absorb.factor;
    if (frame < c + e.switchFrame) return;
    const counted = enrageEnd(e, c, st.reactions, i);
    const broken = e.enraged.endsAtBreak ? (st.enrage?.breaks ?? []).find((b) => b >= c + e.switchFrame) : undefined;
    const end = Math.min(counted ?? Infinity, broken ?? Infinity);
    if (frame < end) times(e.enraged.damageTaken);
  });
  return ELEMENTS.filter((el) => factors[el] !== 1).map((el) => ({ zone: "multiplicative", value: factors[el] - 1, element: el, source: `enrage ${e.skill} ×${Math.round(factors[el] * 1e6) / 1e6}` }));
}

/** The enemy entering its break phase at a frame (an enemy action `breakPhase`); an enemy without one is an error. */
export function breakPhaseStart(ctx: TimelineContext, st: TimelineState, frame: number): TimelineState {
  if (!ctx.enemy.breakPhases?.length) throw new EngineError(`${ctx.enemy.id} has no break phase (EnemyData.breakPhases): an enemy action \`breakPhase\` needs one`);
  // Already in it: the boss's skill again changes nothing until the break.
  if (st.breakPhase?.some((p) => p.until === undefined)) return st;
  return { ...st, breakPhase: [...(st.breakPhase ?? []), { from: frame }] };
}

/**
 * The damage-taken factor of a boss's break phase at a frame (EnemyData.breakPhases' damageTaken per element, every
 * phase its born buff ends at the break: Hard 11's ×0.1 but Ether), as multiplicative modifiers, from an enemy action
 * `breakPhase` up to the first Stagger break after it (TimelineState.breakPhase): the breaking hit reads the phase (its
 * damage before its Stagger, as the log's breaking hit: packages/logs stage.ts stageFactorAt), the hits after it at
 * that frame not. Its Stagger-taken factor is resources.ts breakPhasePoise's. None where the scenario enters none.
 */
export function breakPhaseModifiers(ctx: TimelineContext, st: TimelineState, frame: number): Modifier[] {
  const phases = ctx.enemy.breakPhases;
  if (!phases?.length || !inBreakPhase(st, frame)) return [];
  const factors = Object.fromEntries(ELEMENTS.map((el) => [el, 1])) as Record<(typeof ELEMENTS)[number], number>;
  for (const p of phases) for (const el of ELEMENTS) factors[el] *= p.damageTaken[el];
  return ELEMENTS.filter((el) => factors[el] !== 1).map((el) => ({ zone: "multiplicative", value: factors[el] - 1, element: el, source: `break phase ${phases.map((p) => p.buff).join(", ")} ×${Math.round(factors[el] * 1e6) / 1e6}` }));
}

/** The SP grant's source in TimelineState.spGained (the log replay's `replay --sp` view). */
export const STAGE_SP_SOURCE = "stage status rules";

/** The source of a stage team buff's SP at a cast (Tower 25's 10 per combo) in TimelineState.spGained. */
export const STAGE_CAST_SP_SOURCE = "stage team buff";

/**
 * One application's result (applyToEnemy's) with the stage's status rules applied, by the operator whose hit it was,
 * and the state with the stage's SP (of the rules' spKind: Tower 24's team buff grants natural SP, atbGainMethod 0,
 * though its text says "recover") and the fight's first element. The caller goes on with the returned result where it
 * used applyToEnemy's.
 */
export function withStageRules(
  ctx: TimelineContext,
  st: TimelineState,
  r: { readonly state: EnemyStatus; readonly events: StatusEvent[] },
  frame: number,
  operator: string,
  artsIntensity: number,
  held: number,
): { readonly st: TimelineState; readonly r: { readonly state: EnemyStatus; readonly events: StatusEvent[] } } {
  const rules = ctx.enemy.statusRules;
  if (!rules) return { st, r };
  const x = applyStageRules(rules, r, st.stageElement, frame, operator, artsIntensity, held);
  let next: TimelineState = x.first !== st.stageElement ? { ...st, stageElement: x.first as ArtsElement } : st;
  if (x.sp > 0) next = gainSp(next, x.sp, frame, rules.spKind ?? "returned", { operator, source: STAGE_SP_SOURCE });
  return { st: next, r: { state: x.state, events: x.events } };
}

/**
 * A stage's extra Stagger at a hit's damage (EnemyData.stageStagger; Tower 22, round 128): its enemy's buff listens to
 * damage taken (abilityEvent 12) of its skill types and deals its own Stagger, once per cooldown whoever hits. It comes
 * with the damage, whether or not the hit has Stagger of its own, a skill's own hits only: not a status's hit (a
 * Lift's, a Solidification's), a burst's or a basic attack's. Credited to the hit's operator. Nothing while Staggered.
 *
 * The bars of the two development logs on the stage (2523, 9238): a single skill hit takes 5 more than its own Stagger,
 * three hits 0.1 s apart 15 more, basic attacks none.
 */
export function withStageStagger(ctx: TimelineContext, st: TimelineState, frame: number, operator: string, skillType: string | null): { state: TimelineState; events: BattleEvent[] } {
  const rule = ctx.enemy.stageStagger;
  if (!rule || !rule.skillTypes.some((t) => t === skillType) || isStaggered(st, frame)) return { state: st, events: [] };
  if (st.stageStaggerReadyAt !== undefined && frame < st.stageStaggerReadyAt) return { state: st, events: [] };
  return takePoise(ctx, { ...st, stageStaggerReadyAt: frame + rule.cooldownFrames }, rule.poise, operator, frame);
}

/**
 * The stage team buff at a cast event (EnemyData.teamBuff.onCast: abilityEvent 30 with CheckSkillType, each member
 * listening to its own casts): the team SP of its kind, and a layer of its team buff for the rest of the fight (BuffData
 * stackingType 2 with no duration: Tower 25's buff_tower_025_combo_cd_down, attribute 100 +0.04 a layer, at most 40 on
 * a holder whoever cast them, the oldest going), the running combo cooldowns rebased on the new rate (resources.ts
 * comboRate: each layer ×0.96 on a cooldown's length). Other events, or an enemy without one: the state as it was.
 */
export function withStageCast(ctx: TimelineContext, st: TimelineState, e: BattleEvent): TimelineState {
  const rule = ctx.enemy.teamBuff?.onCast;
  if (!rule || e.type !== "cast" || e.kind !== rule.skillType) return st;
  let next = rule.sp > 0 ? gainSp(st, rule.sp, e.frame, rule.spKind, { operator: e.operator, source: STAGE_CAST_SP_SOURCE }) : st;
  const layer = rule.layer;
  if (!layer) return next;
  const layers = next.buffs.filter((b) => b.id === layer.buff);
  const dropped = layers.length >= layer.maxLayers ? new Set(layers.slice(0, layers.length - layer.maxLayers + 1)) : new Set<ActiveBuff>();
  const added: ActiveBuff = { id: layer.buff, owner: e.operator, target: "team", appliedAt: e.frame, expiresAt: Infinity, modifiers: [], attrs: [{ attr: layer.attr, value: layer.value }], categories: [] };
  const before = next;
  next = { ...next, buffs: [...next.buffs.filter((b) => !dropped.has(b)), added] };
  return rebaseCooldowns(ctx, before, next, e.frame);
}
