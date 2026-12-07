// What kit predicates, values and damage see at a frame (Situation, damage options).

import type { SkillType } from "../attributes.ts";
import type { Build } from "../build.ts";
import { activeModifiers, evalContext, extendSituation, LAZY_SITUATION, type Situation } from "../damage.ts";
import { type Modifier, SNAPSHOT_ZONES, type Zone, zoneSum } from "../effects.ts";
import type { EventSource } from "../model.ts";
import type { BattleEvent } from "../events.ts";
import { evaluate } from "../expr.ts";
import { activeAt, type ActiveBuff, buffAttr, buffModifiers, reaches } from "../buffs.ts";
import { type EnemyStatus, expireStatus, type StatusEvent, statusModifiers, type StatusTweaks, withCombustionSnapshot } from "../status.ts";
import { FPS } from "../units.ts";
import type { TimelineContext, TimelineState } from "./state.ts";
import { DODGE, JUMP } from "./rules.ts";
import { enemyHpAt, kitSkill, panelAt, timingOf } from "./context.ts";
import { isStaggered } from "./resources.ts";
import { enrageModifiers } from "./stagerules.ts";
import { actionFrame } from "./timing.ts";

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
 * `zones` (a Combustion's SNAPSHOT_ZONES; a kit tick's ATK_SNAPSHOT_ZONES).
 */
export function damageOptions(ctx: TimelineContext, st: TimelineState, operator: string, enemy: EnemyStatus, frame: number, cast?: number, snapshot?: readonly Modifier[], zones: ReadonlySet<Zone> = SNAPSHOT_ZONES) {
  const staggered = isStaggered(st, frame);
  const buffs = buffModifiers(st.buffs, operator, frame, cast);
  return {
    crit: ctx.scenario.options.crit,
    // Stagger's multiplier comes with it (damage.ts staggerModifier), as do modifiers limited to Staggered enemies.
    staggered,
    // What modifiers that hold only in a situation judge (KitBuffModifier.if); a hit passes its own.
    situation: situationAt(ctx, operator, { ...st, enemy }, frame),
    modifiers: [
      ...(ctx.modifiers.get(operator) ?? []),
      ...statusModifiers(enemy, frame),
      // A boss's enrage shields (EnemyData.enrage) where the scenario casts it: every damage the enemy takes then.
      ...enrageModifiers(ctx, st, frame),
      ...(snapshot ? [...buffs.filter((m) => !zones.has(m.zone)), ...snapshot.filter((m) => zones.has(m.zone))] : buffs),
    ],
  };
}

/**
 * What kit predicates and values see for an operator at a frame. Its fields that walk the state (the enemy's statuses,
 * Stagger, the buffs on the enemy and those reaching the operator, the running action) are computed when first read and
 * kept for this situation (round 57: built eagerly for every predicate, they were most of a situation's cost; a
 * predicate reads one or two). A spread of it reads them all, as before; damage.ts extendSituation and evalContext keep
 * them lazy.
 */
export function situationAt(ctx: TimelineContext, operator: string, st: TimelineState, frame: number, consumed?: number): Situation {
  return lazySituation(new SituationSource(ctx, operator, st, frame), consumed !== undefined ? { consumed } : NO_EXTRA);
}

const NO_EXTRA: Situation = {};
type RunningAction = { readonly kind: SkillType | "none"; readonly beforeExclusive: boolean } | null;
const UNREAD: unique symbol = Symbol("unread");

/** A situation's state and frame, and each lazily computed field once read (shared by the situations extended from it). */
class SituationSource {
  private enemyValue: EnemyStatus | typeof UNREAD = UNREAD;
  private staggeredValue: boolean | typeof UNREAD = UNREAD;
  private enemyHpValue: number | typeof UNREAD = UNREAD;
  private enemyBuffs: readonly ActiveBuff[] | typeof UNREAD = UNREAD;
  private enemyModifiersValue: readonly Modifier[] | typeof UNREAD = UNREAD;
  private enemyGameBuffsValue: ReadonlySet<string> | typeof UNREAD = UNREAD;
  private reaching: readonly ActiveBuff[] | typeof UNREAD = UNREAD;
  private operatorModifiersValue: readonly Modifier[] | typeof UNREAD = UNREAD;
  private operatorBuffsValue: NonNullable<Situation["operatorBuffs"]> | typeof UNREAD = UNREAD;
  private currentActionValue: RunningAction | typeof UNREAD = UNREAD;
  readonly ctx: TimelineContext;
  readonly operator: string;
  readonly st: TimelineState;
  readonly frame: number;
  readonly buffActive: (id: string) => boolean;
  readonly buffLayers: (id: string) => number;
  readonly attrBonus: NonNullable<Situation["attrBonus"]>;

  constructor(ctx: TimelineContext, operator: string, st: TimelineState, frame: number) {
    this.ctx = ctx;
    this.operator = operator;
    this.st = st;
    this.frame = frame;
    this.buffActive = (id) => st.buffs.some((b) => b.id === id && b.owner === operator && b.cast === undefined && activeAt(b, frame));
    this.buffLayers = (id) => st.buffs.filter((b) => b.id === id && b.owner === operator && b.cast === undefined && activeAt(b, frame)).length;
    this.attrBonus = (attr) => buffAttr(st.buffs, operator, frame, attr, panelAt(ctx, operator, frame).attrs[attr]);
  }

  enemy(): EnemyStatus {
    if (this.enemyValue === UNREAD) this.enemyValue = expireStatus(this.st.enemy, this.frame);
    return this.enemyValue;
  }

  staggered(): boolean {
    if (this.staggeredValue === UNREAD) this.staggeredValue = isStaggered(this.st, this.frame);
    return this.staggeredValue;
  }

  enemyHp(): number {
    if (this.enemyHpValue === UNREAD) this.enemyHpValue = enemyHpAt(this.ctx.scenario, this.frame);
    return this.enemyHpValue;
  }

  /** The active buffs on the enemy, from anyone. */
  private onEnemy(): readonly ActiveBuff[] {
    if (this.enemyBuffs === UNREAD) this.enemyBuffs = this.st.buffs.filter((b) => b.target === "enemy" && activeAt(b, this.frame));
    return this.enemyBuffs;
  }

  enemyModifiers(): readonly Modifier[] {
    if (this.enemyModifiersValue === UNREAD) this.enemyModifiersValue = this.onEnemy().flatMap((b) => b.modifiers);
    return this.enemyModifiersValue;
  }

  enemyGameBuffs(): ReadonlySet<string> {
    if (this.enemyGameBuffsValue === UNREAD) this.enemyGameBuffsValue = new Set(this.onEnemy().filter((b) => b.gameBuff).map((b) => b.gameBuff as string));
    return this.enemyGameBuffsValue;
  }

  /** The active buffs from anyone that reach the operator (not a cast's own). */
  private reachingOperator(): readonly ActiveBuff[] {
    if (this.reaching === UNREAD) this.reaching = this.st.buffs.filter((b) => b.target !== "enemy" && b.cast === undefined && reaches(b, this.operator) && activeAt(b, this.frame));
    return this.reaching;
  }

  operatorModifiers(): readonly Modifier[] {
    if (this.operatorModifiersValue === UNREAD) this.operatorModifiersValue = this.reachingOperator().flatMap((b) => b.modifiers);
    return this.operatorModifiersValue;
  }

  operatorBuffs(): NonNullable<Situation["operatorBuffs"]> {
    if (this.operatorBuffsValue === UNREAD) this.operatorBuffsValue = this.reachingOperator().map((b) => ({ categories: b.categories ?? [], ...(b.gameBuff ? { gameBuff: b.gameBuff } : {}) }));
    return this.operatorBuffsValue;
  }

  currentAction(): RunningAction {
    if (this.currentActionValue === UNREAD) this.currentActionValue = currentActionOf(this.ctx, this.st, this.operator, this.frame);
    return this.currentActionValue;
  }

  enemySuperArmor(): number | undefined {
    const armor = this.ctx.enemy.superArmor;
    return armor ? (this.staggered() ? armor.staggered : armor.initial) : undefined;
  }
}

/**
 * The situation of a source with these data fields on top (`{ ...situation, ...extra }`): its own getters read the
 * source's fields (a spread reads them all); `enemySuperArmor` reads undefined where the enemy has none (until round 57
 * the key was left out: every reader compares it with undefined); `enemyRank` is the enemy's, left out without one.
 */
function lazySituation(src: SituationSource, extra: object): Situation {
  const rank = src.ctx.enemy.rank;
  const origin: { self: object; extend: (more: object) => object } = { self: NO_EXTRA, extend: (more) => lazySituation(src, extra === NO_EXTRA ? more : { ...extra, ...more }) };
  const s = {
    [LAZY_SITUATION]: origin,
    team: src.ctx.scenario.team,
    get enemy() {
      return src.enemy();
    },
    stacks: src.st.stacks[src.operator] ?? {},
    buffActive: src.buffActive,
    buffLayers: src.buffLayers,
    controlled: src.st.controlled,
    get staggered() {
      return src.staggered();
    },
    get enemyHp() {
      return src.enemyHp();
    },
    get enemyModifiers() {
      return src.enemyModifiers();
    },
    attrBonus: src.attrBonus,
    get enemyGameBuffs() {
      return src.enemyGameBuffs();
    },
    get operatorModifiers() {
      return src.operatorModifiers();
    },
    get operatorBuffs() {
      return src.operatorBuffs();
    },
    get currentAction() {
      return src.currentAction();
    },
    get enemySuperArmor() {
      return src.enemySuperArmor();
    },
    ...(rank !== undefined ? { enemyRank: rank } : {}),
    ...extra,
  };
  origin.self = s;
  // The type's optional enemySuperArmor takes no undefined (exactOptionalPropertyTypes); its readers compare with undefined.
  return s as Situation;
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
  if (frame >= actionFrame(cur, t.durationFrames)) return null;
  const kind = cur.skill === DODGE || cur.skill === JUMP ? "none" : kitSkill(ctx, operator, cur.skill).kind;
  return { kind, beforeExclusive: frame < actionFrame(cur, t.exclusiveFrames) };
}

/** The parts of a situation that describe the enemy (its arts and physical state, the buffs on it). */
function enemySituation(s: Situation): Situation {
  return { ...(s.enemy ? { enemy: s.enemy } : {}), ...(s.enemyGameBuffs ? { enemyGameBuffs: s.enemyGameBuffs } : {}), ...(s.enemyModifiers ? { enemyModifiers: s.enemyModifiers } : {}) };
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
  const cause = ctx.builds.get(e.operator);
  const eventOperator = cause ? evalContext(ctx.data, cause, panelAt(ctx, e.operator, e.frame), "", situationAt(ctx, e.operator, st, e.frame)) : undefined;
  // The Link stacks the event's cast used (a hit's, a status event's, a cast's own); 0 for an event of no cast.
  const cast = e.type === "hit" || e.type === "status" || e.type === "cast" ? e.cast : undefined;
  const castLink = cast !== undefined ? (st.casts[cast]?.link ?? 0) : 0;
  return extendSituation(situationAt(ctx, owner, st, e.frame, consumed), { eventCount: eventCountOf(e), castLink, ...(e.type === "buffEnded" ? { eventRemaining: e.remaining / FPS, ...(e.recorded !== undefined ? { eventRecorded: e.recorded } : {}) } : {}), ...(eventOperator ? { eventOperator } : {}) });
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
