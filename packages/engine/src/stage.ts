// A stage's rules on the enemy's statuses (EnemyData.statusRules): what follows from a status event besides the
// ordinary rules (status.ts), the same for a simulation and the log check's replay (timeline/landing.ts and actions.ts
// apply them after every application, through timeline/stagerules.ts). Tower 24's Siege File stages
// (indie_battletower024*): an Arts Infliction stack consumed or absorbed applies a Vulnerable stack and gives SP; a
// Vulnerable stack consumed applies an Arts Infliction stack of the fight's first element and gives SP
// (EnemyStatusRules). Its evidence: c703bd6824e1, where every one of the Endministrator's 12 Crushes lands on stacks
// the reactions before it left, each followed by n − 1 Cryo bursts credited to him (docs/design/data.md "A stage's
// status rules").

import type { ArtsElement } from "./reactions.ts";
import type { EnemyData, EnemyEnrage, EnemyStatusRules } from "./model.ts";
import type { Modifier } from "./effects.ts";
import { ELEMENTS, type Element } from "./attributes.ts";
import { EngineError } from "./errors.ts";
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
  held = 0,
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
      if (n > 0) after(applyToEnemy(state, { kind: "vulnerable", stacks: n }, frame, operator, artsIntensity, undefined, undefined, undefined, held));
    }
    const vulnerable = e.kind === "physical" && (e.status === "crush" || e.status === "breach") ? e.level : 0;
    if (vulnerable > 0 && rules.vulnerableConsumed) {
      sp += vulnerable * rules.vulnerableConsumed.sp;
      const element = first;
      if (element !== undefined) for (let i = 0; i < vulnerable * rules.vulnerableConsumed.infliction; i++) after(applyToEnemy(state, { kind: "infliction", element }, frame, operator, artsIntensity, undefined, undefined, undefined, held));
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

/** One damage-taken window of a boss's enrage (enrageWindows): [from, to) frames, its factor on every element but Ether. */
export interface EnrageWindow {
  readonly from: number;
  readonly to: number;
  readonly factor: number;
  /** Which shield it is: the calm one, the calm one with the skill's absorb, the enraged one. */
  readonly part: "calm" | "absorb" | "enraged";
}

/**
 * A damage-taken table's one factor (EnemyEnrage's shields: every element but Ether alike, as Hard 18's attributes 4–7
 * and 48); an error where they differ. Ether stays the table's (a shield without attribute 60 doesn't take it).
 */
export function shieldFactor(damageTaken: Readonly<Record<Element, number>>, what: string): number {
  const factors = new Set(ELEMENTS.filter((e) => e !== "ether").map((e) => damageTaken[e]));
  if (factors.size !== 1) throw new EngineError(`${what}: its damage taken differs between elements (${[...factors].join(", ")}): a window has one factor`);
  return [...factors][0] as number;
}

/**
 * A boss's enrage (EnemyData.enrage) as damage-taken windows, frames from the fight's start: the calm shield from the
 * fight's start to the cast's switch frame, with the skill's absorb factor on top over its own frames, then the enraged
 * shield from the switch to `end` (its last layer taken, or its Stagger break: the caller's; a frame at or before the
 * switch gives none). Hard 18 (8915): ×0.5 to 37.27 + 0.50 s, ×0.05 to + 2.47 s, ×0.5 to + 3.73 s, ×0.2 to the
 * enraged shield's end.
 */
export function enrageWindows(e: EnemyEnrage, cast: number, end: number): EnrageWindow[] {
  const calm = shieldFactor(e.calm.damageTaken, e.calm.buff);
  const enraged = shieldFactor(e.enraged.damageTaken, e.enraged.shield);
  const out: EnrageWindow[] = [
    { from: 0, to: cast + e.absorb.from, factor: calm, part: "calm" },
    { from: cast + e.absorb.from, to: cast + e.absorb.to, factor: Math.round(calm * e.absorb.factor * 1e6) / 1e6, part: "absorb" },
    { from: cast + e.absorb.to, to: cast + e.switchFrame, factor: calm, part: "calm" },
  ];
  if (end > cast + e.switchFrame) out.push({ from: cast + e.switchFrame, to: end, factor: enraged, part: "enraged" });
  return out.filter((w) => w.to > w.from);
}

/** Whether a status event adds what the enraged shield counts: an Arts Reaction's buff (a forced one too) or a Physical Status's. */
export function takesEnrageLayer(ev: Pick<StatusEvent, "kind">): boolean {
  return ev.kind === "reaction" || ev.kind === "physical";
}

/**
 * The frame the enraged shield of an enrage cast at `cast` ends by its count (EnemyEnrage.enraged): the
 * (baseLayers + phase + vortices)th Arts Reaction or Physical Status added to the boss at or after the switch frame
 * (takesEnrageLayer; events in frame order), or undefined while it holds. `phase`: the enrages before it; `vortices`:
 * those it absorbed (the calm boss's hits on the controlled operator, which no log records). Its Stagger break ends it
 * too: the caller's.
 */
export function enrageEnd(e: EnemyEnrage, cast: number, events: readonly Pick<StatusEvent, "kind" | "frame">[], phase = 0, vortices = 0): number | undefined {
  const layers = e.enraged.baseLayers + phase + vortices;
  const counted = events.filter((ev) => ev.frame >= cast + e.switchFrame && takesEnrageLayer(ev));
  return counted[layers - 1]?.frame;
}
