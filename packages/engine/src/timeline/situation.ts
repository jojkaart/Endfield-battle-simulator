// What kit predicates, values and damage see at a frame (Situation, damage options).

import { type AttrType, ELEMENTS, type SkillType } from "../attributes.ts";
import type { Build } from "../build.ts";
import { activeModifiers, decide, evalContext, type Situation, skillValue } from "../damage.ts";
import { type Modifier, SNAPSHOT_ZONES, type Zone, zoneSum } from "../effects.ts";
import type { EventSource, GameData } from "../model.ts";
import type { BattleEvent } from "../events.ts";
import { type BuffLists, type EvalContext, evaluate, failingLeaf, type Predicate, test } from "../expr.ts";
import type { StatPanel } from "../stats.ts";
import { activeAt, type ActiveBuff, buffAttr, buffModifiers, reaches } from "../buffs.ts";
import { type EnemyStatus, expireStatus, type StatusEvent, statusModifiers, type StatusTweaks, withCombustionSnapshot } from "../status.ts";
import { FPS } from "../units.ts";
import type { TimelineContext, TimelineState } from "./state.ts";
import { DODGE, JUMP } from "./rules.ts";
import { enemyHpAt, kitSkill, panelAt, timingOf } from "./context.ts";
import { isStaggered } from "./resources.ts";
import { breakPhaseModifiers, enrageModifiers } from "./stagerules.ts";
import { skillFrameAt } from "./timing.ts";

/**
 * An operator's attacker-side buff modifiers at a frame (effects.ts
 * SNAPSHOT_ZONES), which periodic damage with an ATK snapshot keeps from its
 * application (Combustion, KitHit.atkSnapshot).
 */
export function attackerSide(st: TimelineState, operator: string, frame: number): Modifier[] {
  return buffModifiers(st.buffs, operator, frame).filter((m) => SNAPSHOT_ZONES.has(m.zone));
}

/**
 * The Combustions these status events formed or forced, with their snapshot (ActiveStatus.snapshot) taken again from
 * the state now: the applier's attacker side with the buffs that the triggers on its own application gave (KitTrigger
 * beforeDamage), which the first snapshot, taken as the status was made, lacks. The ticks keep them:
 * pending/zmdlogs-c7790d76a4f0.json, Wulfgard's Combustions at 9882 and 63651 ms, ticks ×2.2223 the snapshot without
 * them = Rational Farewell's ATK +0.448 (×1.448) and Hot Work's Heat DMG +0.5 and Scorching Fangs' +0.3 (DMG bonus
 * 1.4962 → 2.2962), all three created by the Combustion; its ticks at 23.9–32.1 s, where they were already active,
 * matched before.
 */
export function retakeCombustionSnapshots(st: TimelineState, events: readonly StatusEvent[]): TimelineState {
  let enemy = st.enemy;
  for (const e of events) if (e.kind === "reaction" && e.status === "combustion") enemy = withCombustionSnapshot(enemy, e.operator, e.frame, attackerSide(st, e.operator, e.frame));
  return enemy === st.enemy ? st : { ...st, enemy };
}

/**
 * The Combustions that ticked in these status events, with their snapshot taken again now for the next tick (engine
 * assumption combustion-snapshot, reading `last-tick`): a tick deals with its owner's attacker side as it was at the
 * tick before (the first at the application's). pending/zmdlogs-458b03609665.json: Wulfgard's ticks at 85.70 s carry the
 * Stagger's ×1.3 but not Akekuri's team ATK from 84.37 s (+0.28: the tick before was in her ultimate's stop and Laevatain's
 * combo's), those at 86.69 and 88.33 s carry it, and that at 89.34 s doesn't (her potential's +0.10 gone by the 88.33 s
 * listing); at 230.62 s the +0.10 is in the tick though its listing lacks it, the 229.58 s listing has it.
 */
export function retakeTickSnapshots(st: TimelineState, events: readonly StatusEvent[]): TimelineState {
  let enemy = st.enemy;
  for (const e of events) {
    if (e.kind !== "combustionTick" || e.snapshot === undefined) continue;
    const side = attackerSide(st, e.operator, e.frame);
    enemy = { ...enemy, statuses: enemy.statuses.map((x) => (x.status === "combustion" && x.operator === e.operator && x.snapshot !== undefined ? { ...x, snapshot: side } : x)) };
  }
  return enemy === st.enemy ? st : { ...st, enemy };
}

/**
 * `cast`: the hit's cast, for buffs a cast consumed (they act on its hits
 * only). `snapshot`: the attacker-side modifiers taken at an earlier
 * application (attackerSide), used instead of the buffs' current ones in
 * `zones` (a Combustion's SNAPSHOT_ZONES; a kit tick's ATK_SNAPSHOT_ZONES). `situation`: the hit's own, given instead
 * of the situation at the frame (landing.ts landHit, round 57: it replaced this one, worked out for nothing).
 */
export function damageOptions(ctx: TimelineContext, st: TimelineState, operator: string, enemy: EnemyStatus, frame: number, cast?: number, snapshot?: readonly Modifier[], zones: ReadonlySet<Zone> = SNAPSHOT_ZONES, situation?: Situation) {
  const staggered = isStaggered(st, frame);
  const buffs = buffModifiers(st.buffs, operator, frame, cast);
  return {
    crit: ctx.scenario.options.crit,
    // Stagger's multiplier comes with it (damage.ts staggerModifier), as do modifiers limited to Staggered enemies.
    staggered,
    // What modifiers that hold only in a situation judge (KitBuffModifier.if); a hit passes its own.
    situation: situation ?? situationAt(ctx, operator, { ...st, enemy }, frame),
    modifiers: [
      ...(ctx.modifiers.get(operator) ?? []),
      ...statusModifiers(enemy, frame),
      // A boss's enrage shields (EnemyData.enrage) where the scenario casts it: every damage the enemy takes then.
      ...enrageModifiers(ctx, st, frame),
      // A boss's break phase (EnemyData.breakPhases) where the scenario enters it, to the simulation's Stagger break.
      ...breakPhaseModifiers(ctx, st, frame),
      // A logged stage fight's damage-taken windows where the scenario gives them (a simulation of the log: unaided.ts).
      ...scenarioFactorModifiers(ctx, frame),
      ...(snapshot ? [...buffs.filter((m) => !zones.has(m.zone)), ...snapshot.filter((m) => zones.has(m.zone))] : buffs),
    ],
  };
}

/**
 * The scenario's damage-taken windows at a frame (TimelineScenario.damageFactors, round 70) as multiplicative
 * modifiers: the window's `factor` on every element, or one modifier per element where it has `byElement` (an element
 * at ×1 none). None outside every window or where the scenario gives none.
 */
export function scenarioFactorModifiers(ctx: TimelineContext, frame: number): Modifier[] {
  const windows = ctx.scenario.damageFactors;
  if (!windows?.length) return [];
  const w = windows.find((x) => frame >= x.from && frame < x.to);
  if (!w) return [];
  const source = (factor: number) => `stage factor ×${factor}${w.why ? ` (${w.why})` : ""}`;
  if (!w.byElement) return w.factor === 1 ? [] : [{ zone: "multiplicative", value: w.factor - 1, source: source(w.factor) }];
  return ELEMENTS.flatMap((element) => {
    const factor = w.byElement?.[element] ?? w.factor;
    return factor === 1 ? [] : [{ zone: "multiplicative" as const, value: factor - 1, element, source: source(factor) }];
  });
}

/**
 * What kit predicates and values see for an operator at a frame. The buffs' lists are gathered in one pass over the
 * state's buffs (round 57: four filters before; the same lists, in the same order). A predicate decided on the spot
 * reads the same fields lazily through decideAt.
 */
export function situationAt(ctx: TimelineContext, operator: string, st: TimelineState, frame: number, consumed?: number): Situation {
  const p = buffPartsOf(ctx, st.buffs, operator, frame);
  const staggered = isStaggered(st, frame);
  return {
    team: ctx.scenario.team,
    enemy: expireStatus(st.enemy, frame),
    stacks: st.stacks[operator] ?? {},
    buffActive: p.buffActive,
    buffLayers: p.buffLayers,
    controlled: st.controlled,
    staggered,
    enemyHp: enemyHpAt(ctx.scenario, frame),
    attrBonus: p.attrBonus,
    buffLists: p.buffLists,
    currentAction: currentActionOf(ctx, st, operator, frame),
    ...enemyStanding(ctx, staggered),
    ...(consumed !== undefined ? { consumed } : {}),
  };
}

/** The parts of an operator's situation at a frame that read only the buffs (situationAt; buffPartsOf). */
interface BuffParts {
  readonly ctx: TimelineContext;
  readonly buffs: readonly ActiveBuff[];
  readonly operator: string;
  readonly frame: number;
  /** The buffs on the enemy and those reaching the operator, worked out on the first call (EvalContext.buffLists). */
  readonly buffLists: () => BuffLists;
  readonly buffActive: (id: string) => boolean;
  readonly buffLayers: (id: string) => number;
  readonly attrBonus: (attr: AttrType) => number;
}

/**
 * The last BUFF_PARTS_KEPT BuffParts worked out, by context, buffs list (TimelineState.buffs: a list is never changed
 * in place, a change is a new list), operator and frame. A state's later step (its stacks, enemy, SP) keeps its buffs
 * list, so the situations a landing and its triggers work out at one frame read their buffs once (round 78: half of a
 * log replay's situations were at a frame and buffs list asked before). What goes stale: nothing; a new list or frame
 * is a new entry. A ring of plain entries, not a WeakMap by list: a WeakMap's insert for every new list cost a third
 * of what it saved.
 */
const BUFF_PARTS_KEPT = 8;
const buffPartsKept: BuffParts[] = [];
let buffPartsNext = 0;

/** The buff lists of an operator's situation at a frame, in one pass over the buffs (round 57: four filters before; the same lists, in the same order). */
function buffPartsOf(ctx: TimelineContext, buffs: readonly ActiveBuff[], operator: string, frame: number): BuffParts {
  for (const kept of buffPartsKept) if (kept.buffs === buffs && kept.frame === frame && kept.operator === operator && kept.ctx === ctx) return kept;
  let lists: BuffLists | undefined;
  const parts: BuffParts = {
    ctx,
    buffs,
    operator,
    frame,
    buffLists: () => (lists ??= buffListsOf(buffs, operator, frame)),
    buffActive: (id) => ownBuffActive(buffs, operator, frame, id),
    buffLayers: (id) => ownBuffLayers(buffs, operator, frame, id),
    attrBonus: (attr) => buffAttr(buffs, operator, frame, attr, panelAt(ctx, operator, frame).attrs[attr]),
  };
  buffPartsKept[buffPartsNext] = parts;
  buffPartsNext = (buffPartsNext + 1) % BUFF_PARTS_KEPT;
  return parts;
}

/**
 * The buffs on the enemy (their modifiers, their BuffData ids) and those reaching the operator (their modifiers and
 * themselves) at a frame, in one pass over the buffs, in the buffs' order (round 57: four filters before).
 */
function buffListsOf(buffs: readonly ActiveBuff[], operator: string, frame: number): BuffLists {
  const enemyModifiers: Modifier[] = [];
  const enemyGameBuffs = new Set<string>();
  const operatorModifiers: Modifier[] = [];
  const operatorBuffs: ActiveBuff[] = [];
  for (const b of buffs) {
    if (!activeAt(b, frame)) continue;
    if (b.target === "enemy") {
      for (const m of b.modifiers) enemyModifiers.push(m);
      if (b.gameBuff) enemyGameBuffs.add(b.gameBuff);
    } else if (b.cast === undefined && reaches(b, operator)) {
      for (const m of b.modifiers) operatorModifiers.push(m);
      operatorBuffs.push(b);
    }
  }
  return { enemyModifiers, enemyGameBuffs, operatorModifiers, operatorBuffs };
}

/** The `buffActive` predicate: one of the operator's own kit buffs (not one a cast holds) is active. */
function ownBuffActive(buffs: readonly ActiveBuff[], operator: string, frame: number, id: string): boolean {
  return buffs.some((b) => b.id === id && b.owner === operator && b.cast === undefined && activeAt(b, frame));
}

/** The `buffLayers` predicate: the active layers of one of the operator's own kit buffs. */
function ownBuffLayers(buffs: readonly ActiveBuff[], operator: string, frame: number, id: string): number {
  let n = 0;
  for (const b of buffs) if (b.id === id && b.owner === operator && b.cast === undefined && activeAt(b, frame)) n++;
  return n;
}

/**
 * Whether a kit predicate holds for an operator at a frame on a state (the state advanced to it), for a skill's values:
 * decide(p, evalContext(…, situationAt(…))) with the situation's fields computed only as the predicate reads them
 * (round 57: a skill's `available`, which the buttons read for every skill at every frame the rule driver visits, reads
 * one buff or stack; the situation was most of its cost). The context (LazyContext) never leaves this call: its
 * fields are prototype getters, which a spread would drop.
 */
export function decideAt(ctx: TimelineContext, operator: string, st: TimelineState, frame: number, skillId: string, p: Predicate): boolean {
  return decide(p, new LazyContext(ctx, operator, st, frame, skillId));
}

/**
 * The part of a condition that fails at a frame (round 70, the round-69-team-chains report point 3: a kit `available`
 * that refuses a press names the state it lacks), or undefined where it holds: expr.ts failingLeaf (a refused trigger's
 * `if` reads the same) on decideAt's lazy context, an `all`'s first failing member followed in, any other condition
 * itself (an `any` whose members all fail, a `not` whose member holds, a leaf).
 */
export function failedPart(ctx: TimelineContext, operator: string, st: TimelineState, frame: number, skillId: string, p: Predicate): Predicate | undefined {
  const c = new LazyContext(ctx, operator, st, frame, skillId);
  return test(p, c) === false ? failingLeaf(p, c) : undefined;
}

/** A condition (or a part of one, failedPart's) in a few words: `buffActive gloompurge_arcana`, `not (stack x atLeast 2)`; JSON where it has no short form. */
export function predicateWords(p: Predicate): string {
  if ("all" in p) return `all of (${p.all.map(predicateWords).join("; ")})`;
  if ("any" in p) return `any of (${p.any.map(predicateWords).join("; ")})`;
  if ("not" in p) return `not (${predicateWords(p.not)})`;
  const entries = Object.entries(p);
  const plain = (v: unknown) => typeof v === "string" || typeof v === "number" || v === true;
  if (entries.every(([, v]) => plain(v))) return entries.map(([k, v]) => (v === true ? k : `${k} ${String(v)}`)).join(" ");
  return JSON.stringify(p);
}

/**
 * evalContext(ctx.data, build, panelAt(…), skillId, situationAt(ctx, operator, st, frame)) as a class whose situation
 * fields are getters, each computed when read (and kept). Only for decideAt and a trigger situation's `eventOperator`
 * (read whole by an eventOperator predicate): never spread or stored.
 */
class LazyContext implements EvalContext {
  readonly data: GameData;
  readonly build: Build;
  readonly panel: StatPanel;
  readonly skillId: string;
  readonly team: readonly Build[];
  readonly controlled: string;
  readonly enemyRank?: number;
  private readonly ctx: TimelineContext;
  private readonly operator: string;
  private readonly st: TimelineState;
  private readonly frame: number;
  private enemyValue: EnemyStatus | undefined;
  private staggeredValue: boolean | undefined;
  private onEnemy: readonly ActiveBuff[] | undefined;
  private reaching: readonly ActiveBuff[] | undefined;

  constructor(ctx: TimelineContext, operator: string, st: TimelineState, frame: number, skillId: string) {
    this.ctx = ctx;
    this.operator = operator;
    this.st = st;
    this.frame = frame;
    this.data = ctx.data;
    this.build = ctx.builds.get(operator) as Build;
    this.panel = panelAt(ctx, operator, frame);
    this.skillId = skillId;
    this.team = ctx.scenario.team;
    this.controlled = st.controlled;
    const rank = rankOf(ctx);
    if (rank !== undefined) this.enemyRank = rank;
  }

  get enemy(): EnemyStatus {
    return (this.enemyValue ??= expireStatus(this.st.enemy, this.frame));
  }

  get stacks(): Readonly<Record<string, number>> {
    return this.st.stacks[this.operator] ?? {};
  }

  buffActive(id: string): boolean {
    return ownBuffActive(this.st.buffs, this.operator, this.frame, id);
  }

  buffLayers(id: string): number {
    return ownBuffLayers(this.st.buffs, this.operator, this.frame, id);
  }

  get staggered(): boolean {
    return (this.staggeredValue ??= isStaggered(this.st, this.frame));
  }

  get enemyHp(): number {
    return enemyHpAt(this.ctx.scenario, this.frame);
  }

  private buffsOnEnemy(): readonly ActiveBuff[] {
    return (this.onEnemy ??= this.st.buffs.filter((b) => b.target === "enemy" && activeAt(b, this.frame)));
  }

  get enemyModifiers(): readonly Modifier[] {
    return this.buffsOnEnemy().flatMap((b) => b.modifiers);
  }

  attrBonus(attr: AttrType): number {
    return buffAttr(this.st.buffs, this.operator, this.frame, attr, panelAt(this.ctx, this.operator, this.frame).attrs[attr]);
  }

  get enemyGameBuffs(): ReadonlySet<string> {
    return new Set(this.buffsOnEnemy().filter((b) => b.gameBuff).map((b) => b.gameBuff as string));
  }

  private buffsReaching(): readonly ActiveBuff[] {
    return (this.reaching ??= this.st.buffs.filter((b) => b.target !== "enemy" && b.cast === undefined && reaches(b, this.operator) && activeAt(b, this.frame)));
  }

  get operatorModifiers(): readonly Modifier[] {
    return this.buffsReaching().flatMap((b) => b.modifiers);
  }

  get operatorBuffs(): readonly ActiveBuff[] {
    return this.buffsReaching();
  }

  get currentAction(): { readonly kind: SkillType | "none"; readonly beforeExclusive: boolean } | null {
    return currentActionOf(this.ctx, this.st, this.operator, this.frame);
  }

  // Undefined without the enemy's super armor (situationAt leaves the key out; its reader compares with undefined).
  get enemySuperArmor(): number {
    const armor = this.ctx.enemy.superArmor;
    return (armor ? (this.staggered ? armor.staggered : armor.initial) : undefined) as number;
  }

  skillValue(skill: string, key: string): number {
    return skillValue(this.data, this.panel, this.build, skill, key);
  }
}

/** triggerSituation's fields beyond situationAt's, on a LazyContext (triggerCheckContext). */
class TriggerContext extends LazyContext {
  readonly eventCount: number;
  readonly castLink: number;
  readonly eventRemaining?: number;
  readonly eventRecorded?: number;
  readonly eventOperator?: EvalContext;

  constructor(ctx: TimelineContext, owner: string, st: TimelineState, e: BattleEvent, skillId: string) {
    super(ctx, owner, st, e.frame, skillId);
    this.eventCount = eventCountOf(e);
    // The Link stacks the event's cast used (a hit's, a status event's, a cast's own); 0 for an event of no cast.
    const cast = e.type === "hit" || e.type === "status" || e.type === "cast" ? e.cast : undefined;
    this.castLink = cast !== undefined ? (st.casts[cast]?.link ?? 0) : 0;
    if (e.type === "buffEnded") {
      this.eventRemaining = e.remaining / FPS;
      if (e.recorded !== undefined) this.eventRecorded = e.recorded;
    }
    if (ctx.builds.has(e.operator)) this.eventOperator = new LazyContext(ctx, e.operator, st, e.frame, "");
  }
}

/**
 * An operator's running action at a frame (the `currentAction` predicate): its kind (a kit skill's KitSkill.kind; `none`
 * for the perfect-dodge skill) and whether its playhead is before the skill's exclusive frame (SkillData
 * exclusiveFrame); null once it's over.
 */
function currentActionOf(ctx: TimelineContext, st: TimelineState, operator: string, frame: number): { kind: SkillType | "none"; beforeExclusive: boolean } | null {
  const cur = st.acting[operator];
  if (!cur) return null;
  const t = timingOf(ctx, cur.skill);
  const on = skillFrameAt(st, operator, cur, frame);
  if (on >= t.durationFrames) return null;
  const kind = cur.skill === DODGE || cur.skill === JUMP ? "none" : kitSkill(ctx, operator, cur.skill).kind;
  return { kind, beforeExclusive: on < t.exclusiveFrames };
}

/**
 * The enemy's rank. One the tables give none (26 of 451: summons, a few stages' versions of a boss or a slime) is of none
 * a kit asks for, as the lean core has it; a replay stops there instead, and names what the data lacks (packages/logs
 * enemyfacts.ts).
 */
function rankOf({ enemy, replayed }: TimelineContext): number | undefined {
  return enemy.rank ?? (replayed ? undefined : -1);
}

/** The enemy's super armor (its Staggered value while Staggered), where the data has it, and rank. */
function enemyStanding(ctx: TimelineContext, staggered: boolean): Situation {
  const { superArmor } = ctx.enemy;
  const rank = rankOf(ctx);
  return {
    ...(superArmor ? { enemySuperArmor: staggered ? superArmor.staggered : superArmor.initial } : {}),
    ...(rank !== undefined ? { enemyRank: rank } : {}),
  };
}

/** The parts of a situation that describe the enemy (its arts and physical state, whether it is Staggered, the buffs on it). */
function enemySituation(s: Situation): Situation {
  return { ...(s.enemy ? { enemy: s.enemy } : {}), ...(s.staggered !== undefined ? { staggered: s.staggered } : {}), ...(s.enemySuperArmor !== undefined ? { enemySuperArmor: s.enemySuperArmor } : {}), ...(s.enemyGameBuffs ? { enemyGameBuffs: s.enemyGameBuffs } : {}), ...(s.enemyModifiers ? { enemyModifiers: s.enemyModifiers } : {}) };
}

/** The parts of a situation the buffs give (which are active, their layers and what they add), the enemy's included. */
export function buffSituation(s: Situation): Situation {
  return {
    ...enemySituation(s),
    ...(s.buffActive ? { buffActive: s.buffActive } : {}),
    ...(s.buffLayers ? { buffLayers: s.buffLayers } : {}),
    ...(s.attrBonus ? { attrBonus: s.attrBonus } : {}),
    ...(s.operatorModifiers ? { operatorModifiers: s.operatorModifiers } : {}),
    ...(s.operatorBuffs ? { operatorBuffs: s.operatorBuffs } : {}),
    ...(s.buffLists ? { buffLists: s.buffLists } : {}),
  };
}

/** An operator's Arts Intensity at a frame (panel, given modifiers and active buffs): it sets the strength of the statuses it applies. */
export function artsIntensity(ctx: TimelineContext, st: TimelineState, operator: string, frame: number): number {
  const build = ctx.builds.get(operator) as Build;
  // The frame's situation judges modifiers that hold only in one (until 2026-10-25 none: such a modifier was dropped here).
  const mods = activeModifiers(ctx.data, build, panelAt(ctx, operator, frame), { crit: "never", staggered: false, situation: situationAt(ctx, operator, st, frame), modifiers: [...(ctx.modifiers.get(operator) ?? []), ...buffModifiers(st.buffs, operator, frame)] });
  return zoneSum(mods, "artsIntensity", { element: "physical", skillType: null, staggered: false });
}

/** Heal events from a healer: to itself, the controlled operator, the team, or named operators. */
export function healEvents(ctx: TimelineContext, st: TimelineState, healer: string, target: "self" | "controlled" | "team" | readonly string[], frame: number, kind: SkillType | "none"): BattleEvent[] {
  const targets = target === "self" ? [healer] : target === "controlled" ? [st.controlled] : target === "team" ? ctx.scenario.team.map((b) => b.operator) : target;
  return targets.map((t) => ({ type: "heal", frame, operator: healer, target: t, kind }));
}

/** How an operator's kit changes the statuses it applies, resolved at a frame (OperatorKit.statusTweaks). */
export function statusTweaks(ctx: TimelineContext, st: TimelineState, operator: string, frame: number): StatusTweaks {
  const tweaks = ctx.kits.get(operator)?.statusTweaks;
  if (!tweaks?.length) return {};
  const build = ctx.builds.get(operator) as Build;
  const panel = panelAt(ctx, operator, frame);
  const out: Record<string, { extraFrames: number; capScale: number }> = {};
  for (const t of tweaks) {
    const ec = evalContext(ctx.data, build, panel, t.skill ?? "", situationAt(ctx, operator, st, frame));
    out[t.status] = { extraFrames: t.extraSeconds === undefined ? 0 : Math.round(evaluate(t.extraSeconds, ec) * FPS), capScale: t.capScale === undefined ? 1 : evaluate(t.capScale, ec) };
  }
  return out;
}

/** What a trigger's predicates and values see: its owner's situation, and the context of the operator who caused the event. */
export function triggerSituation(ctx: TimelineContext, owner: string, st: TimelineState, e: BattleEvent, consumed?: number): Situation {
  // The cause's context is read only by an `eventOperator` predicate (expr.ts test), which takes it whole and never
  // spreads it: a LazyContext, its situation worked out only as such a predicate reads it (round 65: an eager
  // situationAt for every trigger context was half of triggerSituation).
  const eventOperator = ctx.builds.has(e.operator) ? new LazyContext(ctx, e.operator, st, e.frame, "") : undefined;
  // The Link stacks the event's cast used (a hit's, a status event's, a cast's own); 0 for an event of no cast.
  const cast = e.type === "hit" || e.type === "status" || e.type === "cast" ? e.cast : undefined;
  const castLink = cast !== undefined ? (st.casts[cast]?.link ?? 0) : 0;
  return { ...situationAt(ctx, owner, st, e.frame, consumed), eventCount: eventCountOf(e), castLink, ...(e.type === "buffEnded" ? { eventRemaining: e.remaining / FPS, ...(e.recorded !== undefined ? { eventRecorded: e.recorded } : {}) } : {}), ...(eventOperator ? { eventOperator } : {}) };
}

/**
 * What a trigger's `if`, chance and cooldown are judged in (runTriggers): evalContext(…, triggerSituation(ctx, owner,
 * st, e)) for the trigger's skill, its situation's fields computed only as they are read (round 65: an eager situation
 * per firing). A LazyContext: it never leaves runTriggers (never spread or stored).
 */
export function triggerCheckContext(ctx: TimelineContext, owner: string, st: TimelineState, e: BattleEvent, skillId: string): EvalContext {
  return new TriggerContext(ctx, owner, st, e, skillId);
}

/** What an event was, for applications that repeat it: an infliction applied, consumed or burst, or a physical status. */
export function eventSourceOf(e: BattleEvent): EventSource | undefined {
  if (e.type !== "status") return undefined;
  const s = e.event;
  if (s.kind === "inflicted" || s.kind === "consumed" || s.kind === "burst" || s.kind === "burstApplied") return { kind: "infliction", element: s.element };
  if (s.kind === "reaction" && s.consumed) return { kind: "infliction", element: s.consumed };
  if (s.kind === "physical") return { kind: "physical", status: s.status };
  return undefined;
}

/** An event's count (ValueExpr `eventCount`): stacks inflicted or consumed, a reaction's level, a combo cast's window count, else 1. */
export function eventCountOf(e: BattleEvent): number {
  if (e.type === "cast") return e.count ?? 1;
  if (e.type === "linkGained") return e.count;
  if (e.type !== "status") return 1;
  const s = e.event;
  return s.kind === "inflicted" || s.kind === "consumed" || s.kind === "vulnerable" ? s.stacks : s.kind === "reaction" || s.kind === "statusConsumed" || s.kind === "physical" || s.kind === "shatter" ? s.level : 1;
}
