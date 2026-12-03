// A stage's rules on the enemy's statuses (EnemyData.statusRules): what follows from a status event besides the
// ordinary rules (status.ts), the same for a simulation and the log check's replay (timeline/landing.ts and actions.ts
// apply them after every application, through timeline/stagerules.ts). Tower 24's Siege File stages
// (indie_battletower024*): an Arts Infliction stack consumed or absorbed applies a Vulnerable stack and gives SP; a
// Vulnerable stack consumed applies an Arts Infliction stack of the fight's first element and gives SP
// (EnemyStatusRules). Its evidence: c703bd6824e1, where every one of the Endministrator's 12 Crushes lands on stacks
// the reactions before it left, each followed by n − 1 Cryo bursts credited to him (docs/design/data.md "A stage's
// status rules").

import type { ArtsElement } from "./reactions.ts";
import type { EnemyData, EnemyStatusRules } from "./model.ts";
import type { Modifier } from "./effects.ts";
import { applyToEnemy, type EnemyStatus, type StatusEvent } from "./status.ts";

/** What a stage's status rules made of one application's result (applyStageRules). */
export interface StageRulesResult {
  readonly state: EnemyStatus;
  /** The application's own events, each followed by what the stage made of it (depth first, in the order applied). */
  readonly events: StatusEvent[];
  /** Team SP the stage's rules gave. */
  readonly sp: number;
  /** The fight's first Arts element applied, after these events (it was, or the first infliction among them). */
  readonly first: ArtsElement | undefined;
}

/**
 * Applies a stage's status rules to what one application did (`r`, applyToEnemy's result) at a frame, by the operator
 * whose hit it was: each Arts Infliction stack a reaction consumed or a hit absorbed adds Vulnerable stacks, each
 * Vulnerable stack a Crush or Breach consumed applies infliction stacks of `first` (the fight's first Arts element),
 * one at a time, and whatever those do in turn (a stage infliction meeting another element reacts, and its consumed
 * stacks give Vulnerable again). A stage stack of Vulnerable is an ordinary one (on a Solidified enemy it shatters).
 */
export function applyStageRules(
  rules: EnemyStatusRules,
  r: { readonly state: EnemyStatus; readonly events: readonly StatusEvent[] },
  first: ArtsElement | undefined,
  frame: number,
  operator: string,
  artsIntensity: number,
): StageRulesResult {
  let state = r.state;
  let sp = 0;
  const events: StatusEvent[] = [];
  const follow = (e: StatusEvent, depth: number): void => {
    events.push(e);
    if (first === undefined && e.kind === "inflicted") first = e.element;
    // Deeper than an infliction's reaction's Vulnerable can't come from one application: a guard, not a rule.
    if (depth > 4) return;
    const after = (made: { state: EnemyStatus; events: StatusEvent[] }) => {
      state = made.state;
      for (const x of made.events) follow(x, depth + 1);
    };
    const inflictions = e.kind === "reaction" && e.consumed !== null ? e.level : e.kind === "consumed" ? e.stacks : 0;
    if (inflictions > 0 && rules.inflictionConsumed) {
      sp += inflictions * rules.inflictionConsumed.sp;
      const n = inflictions * rules.inflictionConsumed.vulnerable;
      if (n > 0) after(applyToEnemy(state, { kind: "vulnerable", stacks: n }, frame, operator, artsIntensity));
    }
    const vulnerable = e.kind === "physical" && (e.status === "crush" || e.status === "breach") ? e.level : 0;
    if (vulnerable > 0 && rules.vulnerableConsumed) {
      sp += vulnerable * rules.vulnerableConsumed.sp;
      const element = first;
      if (element !== undefined) for (let i = 0; i < vulnerable * rules.vulnerableConsumed.infliction; i++) after(applyToEnemy(state, { kind: "infliction", element }, frame, operator, artsIntensity));
    }
  };
  for (const e of r.events) follow(e, 0);
  return { state, events, sp, first };
}

/**
 * A stage team buff's DMG bonus (EnemyData.teamBuff.damage, round 36: Tower 25's combo DMG +0.5, its DamageScaleProcessor
 * in NormalCalcZone on decorate mask 8192) as the modifier every team member's hits carry for the whole fight, or none.
 * The timeline adds it to each member's modifiers (timeline/context.ts createContext), so a simulation against the
 * stage's enemy and the log check's replay both have it.
 */
export function stageTeamModifiers(enemy: Pick<EnemyData, "teamBuff">): Modifier[] {
  const b = enemy.teamBuff;
  return b?.damage ? [{ zone: "damageBonus", value: b.damage.value, skillType: b.damage.skillType, source: `stage ${b.buff}` }] : [];
}

/**
 * The modifiers every hit of a fight takes that no log lists (round 34, the round-36-stage report point 1): the
 * scenario's own (TimelineOptions.modifiers) and the stage team buff's (stageTeamModifiers). One assembly for both
 * readers: the timeline's per-member modifiers (timeline/context.ts createContext), which the replay's landings carry,
 * and the log check's listing readings (packages/logs logcheck.ts, through unlistedFightModifiers), which build their
 * modifiers from the log's list and would otherwise miss a fight-wide one added here (Tower 25's combo +0.5 did, at
 * first). A new fight-wide modifier goes here, and both readings take it.
 */
export function fightModifiers(enemy: Pick<EnemyData, "teamBuff"> | undefined, options?: { readonly modifiers?: readonly Modifier[] }): readonly Modifier[] {
  const stage = enemy ? stageTeamModifiers(enemy) : [];
  return stage.length ? [...(options?.modifiers ?? []), ...stage] : (options?.modifiers ?? []);
}
