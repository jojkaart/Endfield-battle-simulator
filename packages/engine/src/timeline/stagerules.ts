// The timeline's hooks for a stage's rules. Its status rules (EnemyData.statusRules, engine stage.ts applyStageRules):
// after every application to the enemy (landing.ts landHit's, actions.ts's trigger `apply`), what the stage makes of
// its events, the fight's first Arts element it keeps (TimelineState.stageElement) and the team SP it gives. An enemy
// without such rules: nothing changes, and the state keeps no first element. Its team buff (EnemyData.teamBuff, round
// 36: Tower 25's): a DMG bonus for one skill type in every hit's modifiers (stage.ts stageTeamModifiers, added by
// context.ts createContext), and at every cast
// of a skill type the team SP and a cooldown layer (actions.ts runTriggers, before the kits' triggers on the cast).

import type { ArtsElement } from "../reactions.ts";
import type { EnemyStatus, StatusEvent } from "../status.ts";
import type { BattleEvent } from "../events.ts";
import type { ActiveBuff } from "../buffs.ts";
import { applyStageRules } from "../stage.ts";
import type { TimelineContext, TimelineState } from "./state.ts";
import { gainSp, rebaseCooldowns } from "./resources.ts";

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
): { readonly st: TimelineState; readonly r: { readonly state: EnemyStatus; readonly events: StatusEvent[] } } {
  const rules = ctx.enemy.statusRules;
  if (!rules) return { st, r };
  const x = applyStageRules(rules, r, st.stageElement, frame, operator, artsIntensity);
  let next: TimelineState = x.first !== st.stageElement ? { ...st, stageElement: x.first as ArtsElement } : st;
  if (x.sp > 0) next = gainSp(next, x.sp, frame, rules.spKind ?? "returned", { operator, source: STAGE_SP_SOURCE });
  return { st: next, r: { state: x.state, events: x.events } };
}

/**
 * The stage team buff at a cast event (EnemyData.teamBuff.onCast: abilityEvent 30 with CheckSkillType, each member
 * listening to its own casts): the team SP of its kind, and a layer of its team buff for the rest of the fight (BuffData
 * stackingType 2 with no duration: Tower 25's buff_tower_025_combo_cd_down, attribute 100 +0.04 a layer, at most 40 on
 * a holder whoever cast them, the oldest going), the running combo cooldowns rebased on the new rate (resources.ts
 * comboRate). Other events, or an enemy without one: the state as it was.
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
