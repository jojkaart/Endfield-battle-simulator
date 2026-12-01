// The timeline's hook for a stage's status rules (EnemyData.statusRules, engine stage.ts applyStageRules): after
// every application to the enemy (landing.ts landHit's, actions.ts's trigger `apply`), what the stage makes of its
// events, the fight's first Arts element it keeps (TimelineState.stageElement) and the team SP it gives. An enemy
// without such rules: nothing changes, and the state keeps no first element.

import type { ArtsElement } from "../reactions.ts";
import type { EnemyStatus, StatusEvent } from "../status.ts";
import { applyStageRules } from "../stage.ts";
import type { TimelineContext, TimelineState } from "./state.ts";
import { gainSp } from "./resources.ts";

/** The SP grant's source in TimelineState.spGained (the log replay's `replay --sp` view). */
export const STAGE_SP_SOURCE = "stage status rules";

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
