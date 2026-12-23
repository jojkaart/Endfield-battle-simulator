// The timeline's context (docs/design/timeline.md#simulation-model: the build stage) and what it looks up in the data.

import { Attr, type AttrType, type SkillType } from "../attributes.ts";
import type { Build } from "../build.ts";
import { EngineError } from "../errors.ts";
import type { GameData, KitAssumption, KitSkill, OperatorKit, SkillTiming } from "../model.ts";
import { effectiveKit } from "../triggers.ts";
import { allActions, type TriggerAction } from "../events.ts";
import { computeStats, DEFAULT_STAT_OPTIONS, foodOf, skillLevel, skillParam, type StatPanel } from "../stats.ts";
import { ARTS_ELEMENTS } from "../status.ts";
import { fightModifiers } from "../stage.ts";
import type { ArtsElement } from "../reactions.ts";
import type { CritMode } from "../damage.ts";
import { FPS } from "../units.ts";
import type { EnemyAction, TimelineContext, TimelineScenario, TimelineState } from "./state.ts";
import { DIVE, DODGE, JUMP } from "./rules.ts";
import { ENGINE_ASSUMPTIONS, readingOf, readingProblem, type NumericReadings } from "../assumptions.ts";
import { withCurveReading } from "./curves.ts";

/** Operator attributes the timeline reads from the panel, whose default (GameData.attributeDefaults) holds when no line sets them. */
const TIMELINE_ATTRS: readonly AttrType[] = [
  Attr.ComboSkillCooldownScalar, Attr.ComboSkillCooldownRecoveryScalar, Attr.KeywordSpeedUpScalar, Attr.UltimateSpGainScalar, Attr.PoiseDamageOutputScalar, Attr.AtbCostAddition,
];

/** Enemy attributes the timeline reads (enemyAttr): the enemy's own, else their default. */
const ENEMY_ATTRS: readonly AttrType[] = [Attr.MaxPoise, Attr.PoiseDamageTakenScalar, Attr.PoiseRecTime, Attr.PoiseRecTimeScalar, Attr.BreakingAttackDamageTakenScalar];

function loggedCritsByKey(list: NonNullable<TimelineScenario["loggedCrits"]>): Map<string, { frame: number; crit: boolean; ref?: string }[]> {
  const out = new Map<string, { frame: number; crit: boolean; ref?: string }[]>();
  for (const x of list) out.set(`${x.operator}|${x.event}`, [...(out.get(`${x.operator}|${x.event}`) ?? []), { frame: x.frame, crit: x.crit, ...(x.ref !== undefined ? { ref: x.ref } : {}) }]);
  return out;
}

/** The key a paired landing's crit is found by (TimelineContext.pairedCrits; landing.ts loggedCritAt): `nth` a kit landing's place among its twins at the frame. */
export function pairedCritKey(operator: string, skillId: string, hitId: string, frame: number, nth?: number): string {
  return `${operator}|${skillId}|${hitId}|${frame}|${nth ?? "*"}`;
}

function pairedCritsByKey(list: NonNullable<TimelineScenario["pairedCrits"]>): Map<string, boolean | null> {
  const out = new Map<string, boolean | null>();
  for (const x of list) {
    const k = pairedCritKey(x.operator, x.skillId, x.hitId, x.frame, x.nth);
    const was = out.get(k);
    out.set(k, was === undefined || was === x.crit ? x.crit : null);
  }
  return out;
}

function byOperatorEvent<T extends { readonly operator: string; readonly event: string }>(list: readonly T[]): Map<string, T[]> {
  const out = new Map<string, T[]>();
  for (const x of list) out.set(`${x.operator}|${x.event}`, [...(out.get(`${x.operator}|${x.event}`) ?? []), x]);
  return out;
}

/** Every open assumption of the kits (OperatorKit.assumptions), with the operator whose kit has it. */
export function kitAssumptions(data: GameData): readonly (KitAssumption & { readonly operator: string })[] {
  return Object.values(data.kits.operators).flatMap((k) => (k.assumptions ?? []).map((a) => ({ ...a, operator: k.operator })));
}

/** Every open assumption: the kits' (with their operator) and the engine's own (packages/engine/src/assumptions.ts, no operator). */
export function allAssumptions(data: GameData): readonly (KitAssumption & { readonly operator?: string; readonly numeric?: NumericReadings })[] {
  return [...kitAssumptions(data), ...ENGINE_ASSUMPTIONS];
}

/** Refuses readings of assumptions neither a kit nor the engine has, and readings an assumption doesn't have. */
function checkReadings(data: GameData, assume: Readonly<Record<string, string>> | undefined): void {
  if (!assume) return;
  const known = allAssumptions(data);
  for (const [id, reading] of Object.entries(assume)) {
    // A kit this game version's data leaves out (Kits.absentAssumptions): its reading has nothing to read here.
    if (!known.some((x) => x.id === id) && data.kits.absentAssumptions?.includes(id)) continue;
    const problem = readingProblem(known, id, reading);
    if (problem) throw new EngineError(problem);
  }
}

/**
 * A kit with only the triggers of the chosen readings (the default reading of each assumption not chosen), its
 * triggers' actions of other readings marked `off` (runActions skips them; the others keep their places), and its
 * skills' jumps of other readings marked `off` (not taken; the log check still decides them by landings).
 */
function underReadings(data: GameData, kit: OperatorKit, assume: Readonly<Record<string, string>> | undefined): OperatorKit {
  const jumpReadings = kit.skills.some((s) => s.jumps?.some((j) => j.reading));
  const actionReadings = kit.triggers.some((t) => allActions(t.do).some((a) => a.reading));
  if (!kit.triggers.some((t) => t.reading) && !jumpReadings && !actionReadings) return kit;
  const known = kitAssumptions(data);
  const chosen = (id: string) => readingOf(assume, id, known);
  const under = (r: { readonly assumption: string; readonly reading: string } | undefined) => !r || chosen(r.assumption) === r.reading;
  const skills = jumpReadings ? kit.skills.map((s) => (s.jumps?.some((j) => j.reading) ? { ...s, jumps: s.jumps.map((j) => (under(j.reading) ? j : { ...j, off: true as const })) } : s)) : kit.skills;
  const actions = (list: readonly TriggerAction[]): TriggerAction[] =>
    list.map((a) => {
      const own = a.kind === "choose" ? { ...a, options: a.options.map((o) => ({ ...o, do: actions(o.do) })) } : a;
      return under(a.reading) ? own : { ...own, off: true as const };
    });
  const triggers = kit.triggers.filter((t) => under(t.reading)).map((t) => (actionReadings && allActions(t.do).some((a) => a.reading) ? { ...t, do: actions(t.do) } : t));
  return { ...kit, skills, triggers };
}

/**
 * The team's kit triggers (own or worn) that listen to crits (`on: {event: hit, crit}`), as "operator: trigger IDs"
 * per operator. With expected crits no hit counts as a crit (design/damage.md "Crit modes"), so they never fire.
 * Round 66 (the round-65-unaided-friction report point 2): moved here from planning/search.ts with simulationCritMode.
 */
export function critTriggers(data: GameData, scenario: Omit<TimelineScenario, "rotation">): string[] {
  const ctx = createContext(data, { ...scenario, rotation: [] });
  return scenario.team.flatMap((b) => {
    const ids = (ctx.kits.get(b.operator)?.triggers ?? []).filter((t) => t.on.event === "hit" && t.on.crit !== undefined).map((t) => t.id);
    return ids.length ? [`${data.operators[b.operator]?.name ?? b.operator}: ${ids.join(", ")}`] : [];
  });
}

/**
 * The crit mode a simulation plays a scenario in: its own, except `expected` with crit-triggered effects in the team
 * (critTriggers), which never fire with expected crits (no hit counts as one: a crit-triggered gear set's layers, MI
 * Security's ATK, are never built): then rolled, so its battles are seeded ones in which they do (batch 4 T3). Every
 * search plays it (planning/search.ts searchCritMode, the same function), and so does a scenario built outside planning/
 * that means "the expected value of the fight" (the unaided check, packages/logs unaided.ts). Round 66, the
 * round-65-unaided-friction report point 2: the rule lived in planning/ only, and a new view's `crit: "expected"`
 * lost Yvonne's five MI Security layers without a word; createContext now notes it (TimelineContext.mutedCritTriggers,
 * TimelineResult.mutedCritTriggers).
 */
export function simulationCritMode(data: GameData, scenario: Omit<TimelineScenario, "rotation">): CritMode {
  const crit = scenario.options.crit;
  return crit === "expected" && critTriggers(data, scenario).length > 0 ? "rolled" : crit;
}

export function createContext(raw: GameData, scenario: TimelineScenario): TimelineContext {
  if (scenario.team.length === 0 || scenario.team.length > 4) throw new EngineError("a team has 1–4 operators");
  checkReadings(raw, scenario.options.assume);
  // Engine assumption combo-curve: the combos' slow-downs resampled under the scenario's reading (the data itself by default).
  const data = withCurveReading(raw, scenario.options.assume);
  const builds = new Map(scenario.team.map((b) => [b.operator, b]));
  if (builds.size !== scenario.team.length) throw new EngineError("an operator appears twice in the team");
  for (const op of scenario.comboPriority ?? []) if (!builds.has(op)) throw new EngineError(`combo priority: ${op} isn't in the team`);
  if (new Set(scenario.comboPriority).size !== (scenario.comboPriority?.length ?? 0)) throw new EngineError("combo priority: an operator appears twice");
  // advance.ts walks them in order and applies one only once a state's frame is past it (a state starts at frame 0).
  (scenario.clockHolds ?? []).forEach((h, i, all) => {
    if (!(h.frame >= 1 && h.frames >= 1 && Number.isInteger(h.frame) && Number.isInteger(h.frames))) throw new EngineError(`clock hold ${i}: frame and frames are whole frames, at least 1 (${h.frame}, ${h.frames})`);
    if (i > 0 && h.frame < (all[i - 1] as { frame: number }).frame) throw new EngineError(`clock hold ${i}: the holds go in frame order (${h.frame} after ${(all[i - 1] as { frame: number }).frame})`);
  });
  const panels = new Map(scenario.team.map((b) => [b.operator, computeStats(data, b)]));
  // A food buff lasts its duration from the fight's start; after it, the operator's panel is the one without it.
  const foodEnds = new Map(scenario.team.flatMap((b) => {
    const food = foodOf(data, b);
    return food ? [[b.operator, { frame: Math.round(food.duration * FPS), panel: computeStats(data, b, { ...DEFAULT_STAT_OPTIONS, withoutFood: true }) }] as const] : [];
  }));
  // The fight-wide modifiers (stage.ts fightModifiers: the scenario's own and the stage team buff's DMG bonus, Tower
  // 25's combo DMG) on every member's hits, all fight long; the log check's listing readings take the same list.
  const fightMods = fightModifiers(data.enemies[scenario.target.enemy], scenario.options);
  const modifiers = new Map(scenario.team.map((b) => [b.operator, fightMods]));
  const kits = new Map(scenario.team.flatMap((b) => {
    const kit = effectiveKit(data, b);
    return kit ? [[b.operator, underReadings(data, kit, scenario.options.assume)] as const] : [];
  }));
  const beforeDamage = [...kits.values()].some((k) => k.triggers.some((t) => t.beforeDamage));
  const critListeners = [...kits].flatMap(([owner, k]) => k.triggers.filter((t) => t.on.event === "hit" && t.on.crit !== undefined).map((trigger) => ({ owner, trigger })));
  const buffAttrs = new Set([...kits.values()].flatMap((k) => k.buffs.flatMap((b) => b.modifiers.flatMap((m) => (m.attr !== undefined ? [m.attr] : [])))));
  const inputBuffs = [...kits.values()].some((k) => k.buffs.some((b) => b.basicAttack !== undefined));
  const ownWindows = new Map([...kits].map(([op, k]) => [op, new Set(k.triggers.flatMap((t) => allActions(t.do).flatMap((a) => (a.kind === "openCombo" ? (a.skills ?? []) : []))))] as const));
  // What the timeline needs from the data, checked once here (design principle 7: no defaults for missing data).
  const enemy = data.enemies[scenario.target.enemy];
  if (!enemy) throw new EngineError(`unknown enemy ${scenario.target.enemy}`);
  for (const a of TIMELINE_ATTRS) if (data.attributeDefaults[a] === undefined) throw new EngineError(`attribute ${a} has no default in the data (AttributeTable), and the timeline reads it`);
  for (const a of ENEMY_ATTRS) if (enemy.staticAttrs[a] === undefined && data.attributeDefaults[a] === undefined) throw new EngineError(`${enemy.id} has no attribute ${a}, nor has the data a default for it`);
  const delays = data.constants.burstDelayFrames;
  const noDelay = ARTS_ELEMENTS.filter((e) => delays?.[e] === undefined);
  if (!delays || noDelay.length) throw new EngineError(`the data has no burst delay (BattleConstants burstDelayFrames) for ${noDelay.join(", ")}`);
  if (scenario.options.dodge && !data.constants.perfectDodge) throw new EngineError("dodging needs the perfect dodge settings (BattleConstants perfectDodge), which the data doesn't have");
  return {
    data, scenario, builds, panels, modifiers, kits, beforeDamage, enemy, burstDelayFrames: delays as Record<ArtsElement, number>, ownWindows,
    ...(foodEnds.size ? { foodEnds } : {}),
    ...(critListeners.length ? { critListeners } : {}),
    ...(critListeners.length && scenario.options.crit === "expected" && !scenario.loggedCrits && !scenario.replayed ? { mutedCritTriggers: critListeners.map(({ owner, trigger }) => `${owner}:${trigger.id}`) } : {}),
    ...(scenario.loggedCrits ? { loggedCrits: loggedCritsByKey(scenario.loggedCrits), loggedCritRefs: new Map(scenario.loggedCrits.flatMap((x) => (x.ref !== undefined ? [[x.ref, x.crit] as const] : []))) } : {}),
    ...(scenario.pairedCrits?.length ? { pairedCrits: pairedCritsByKey(scenario.pairedCrits) } : {}),
    ...(scenario.loggedCrits || scenario.replayed ? { replayed: true as const } : {}),
    ...(scenario.loggedCrits || scenario.replayed || scenario.keepInputs || scenario.attribution ? { keepInputs: true as const } : {}),
    ...(scenario.attribution ? { attribution: true as const } : {}),
    ...(scenario.loggedModifiers ? { loggedModifiers: byOperatorEvent(scenario.loggedModifiers) } : {}),
    ...(scenario.landingTargets ? { landingTargets: { byRef: new Map(scenario.landingTargets.flatMap((x) => (x.ref !== undefined ? [[x.ref, x.targets] as const] : []))), byKey: byOperatorEvent(scenario.landingTargets) } } : {}),
    // A recovery rate from a kit buff (attribute 93) or a stage team buff's cooldown layers (attribute 100: Tower 25's).
    ...(buffAttrs.has(Attr.ComboSkillCooldownRecoveryScalar) || enemy.teamBuff?.onCast?.layer ? { comboRates: true } : {}),
    ...(buffAttrs.has(Attr.AtbCostAddition) ? { costBuffs: true } : {}),
    ...(inputBuffs ? { inputBuffs: true } : {}),
  };
}

/** What the combo key's queue reads of a context: the kits and their own windows (a log view builds one from the data). */
export type QueueContext = Pick<TimelineContext, "kits" | "ownWindows">;

/** The combo skills a window key (timing.ts windowKey) is for: the skill of a window of its own, else the operator's combos cast with its window. */
export function windowSkills(ctx: QueueContext, key: string): readonly string[] {
  const [operator, own] = key.split(">") as [string, string | undefined];
  if (own !== undefined) return [own];
  const mine = ctx.ownWindows.get(operator) ?? new Set();
  return (ctx.kits.get(operator)?.skills ?? []).filter((s) => s.kind === "combo" && s.comboWindow !== false && !mine.has(s.skillId)).map((s) => s.skillId);
}

/** The first whole frame one of the combos is off cooldown (they share one icon); `skills`: windowSkills. */
export function comboReadyFrame(st: Pick<TimelineState, "readyAt">, skills: readonly string[]): number {
  let ready = Infinity;
  for (const id of skills) ready = Math.min(ready, Math.ceil(st.readyAt[id] ?? 0));
  return ready;
}

/**
 * The combos whose cooldown's end is an event for their operator (BattleEvent `comboCooldownEnded`): those of its window,
 * where its kit listens to it under the run's readings; none otherwise, so a team without such a kit is asked nothing.
 */
export function cooldownEndCombos(ctx: TimelineContext, operator: string): readonly string[] {
  let byOperator = cooldownEnds.get(ctx.kits);
  if (!byOperator) {
    byOperator = new Map([...ctx.kits].filter(([, k]) => k.triggers.some((t) => t.on.event === "comboCooldownEnded")).map(([op]) => [op, windowSkills(ctx, op)] as const));
    cooldownEnds.set(ctx.kits, byOperator);
  }
  return byOperator.get(operator) ?? NO_COMBOS;
}
const cooldownEnds = new WeakMap<TimelineContext["kits"], ReadonlyMap<string, readonly string[]>>();
const NO_COMBOS: readonly string[] = [];

/** An operator's stat panel at a frame: the fight's start's, until its food buff ends (TimelineContext.foodEnds). */
export function panelAt(ctx: TimelineContext, operator: string, frame: number): StatPanel {
  const end = ctx.foodEnds?.get(operator);
  if (end && frame >= end.frame) return end.panel;
  const panel = ctx.panels.get(operator);
  if (!panel) throw new EngineError(`${operator} isn't in the team`);
  return panel;
}

/** An attribute's total on a panel: its line's, else the attribute's default (one of TIMELINE_ATTRS, checked in createContext). */
export function attrTotal(ctx: TimelineContext, panel: StatPanel, attr: AttrType): number {
  const v = panel.attrs[attr]?.total ?? ctx.data.attributeDefaults[attr];
  if (v === undefined) throw new EngineError(`attribute ${attr} has no default in the data`);
  return v;
}

export function kitSkill(ctx: TimelineContext, operator: string, skillId: string): KitSkill {
  const kit = ctx.kits.get(operator);
  if (!kit) throw new EngineError(`no kit for ${operator}`);
  // A loop, not find with an arrow over skillId: that closure makes V8 allocate this function's context at every call
  // (round 83: 9 calls a landing).
  for (const s of kit.skills) if (s.skillId === skillId) return s;
  throw new EngineError(`${operator}'s kit has no skill ${skillId}`);
}

export function skillGroup(ctx: TimelineContext, operator: string, skillId: string): SkillType {
  const g = ctx.data.operators[operator]?.skillGroups[skillId];
  if (!g) throw new EngineError(`${skillId} isn't one of ${operator}'s skills`);
  return g;
}

/** Per context, operator and skill: skillCosts' answer for the panel it was read on (it reads the frame only through the panel). */
const skillCostsCache = new WeakMap<TimelineContext, Map<string, Map<string, { readonly panel: StatPanel; readonly costs: SkillCosts }>>>();

/** What skillCosts gives. */
export type SkillCosts = ReturnType<typeof skillCostsOf>;

/**
 * SP cost and cooldown frames of a skill at the operator's level, and its timing; kept per context, operator, skill and
 * panel (round 65: worked out again for every start check, about 3% of a rule run's allocations). Never changed by a
 * caller (a cast's own costs are a copy).
 */
export function skillCosts(ctx: TimelineContext, operator: string, skillId: string, frame: number): SkillCosts {
  // An operator without a panel: the errors in their own order (an unknown skill before the panel's).
  if (!ctx.panels.has(operator)) return skillCostsOf(ctx, operator, skillId, frame);
  let byOperator = skillCostsCache.get(ctx);
  if (byOperator === undefined) skillCostsCache.set(ctx, (byOperator = new Map()));
  let bySkill = byOperator.get(operator);
  if (bySkill === undefined) byOperator.set(operator, (bySkill = new Map()));
  const panel = panelAt(ctx, operator, frame);
  const kept = bySkill.get(skillId);
  if (kept !== undefined && kept.panel === panel) return kept.costs;
  const costs = skillCostsOf(ctx, operator, skillId, frame);
  bySkill.set(skillId, { panel, costs });
  return costs;
}

function skillCostsOf(ctx: TimelineContext, operator: string, skillId: string, frame: number) {
  const build = ctx.builds.get(operator) as Build;
  const skill = ctx.data.skills[skillId];
  if (!skill) throw new EngineError(`unknown skill ${skillId}`);
  const group = skillGroup(ctx, operator, skillId);
  const level = skillLevel(skill, build.skillLevels[group]);
  const timing = skill.timing;
  if (!timing) throw new EngineError(`${skillId}: SkillData isn't loaded, so its timing is unknown`);
  const panel = panelAt(ctx, operator, frame);
  const cost = skillParam(panel, skillId, "cost", level.costValue);
  const kind = kitSkill(ctx, operator, skillId).kind;
  // Combo cooldowns scale with attribute 47 (ComboSkillCooldownScalar: Frontiers, Qingbo ×0.85).
  const scalar = kind === "combo" ? attrTotal(ctx, panel, Attr.ComboSkillCooldownScalar) : 1;
  return {
    group,
    /** The action's kind (KitSkill.kind), which basic-attack control and combo windows go by. */
    kind,
    /** costType 1: it costs SP (its cost then changes with attribute 45: spCostAt). */
    paysSp: level.costType === 1,
    spCost: level.costType === 1 ? cost : 0,
    /** costType 0: ultimate energy. */
    energyCost: level.costType === 0 ? cost : 0,
    cooldownFrames: Math.round(skillParam(panel, skillId, "cooldown", level.coolDown) * scalar * FPS),
    timing,
  };
}

export function timingOf(ctx: TimelineContext, skillId: string): SkillTiming {
  if (skillId === DODGE) {
    const pd = ctx.data.constants.perfectDodge;
    // Only a perfect dodge makes this the current action, and dodging needs the settings (createContext).
    if (!pd) throw new EngineError("a perfect dodge without the perfect dodge settings in the data");
    const n = pd.busyFrames;
    return { durationFrames: n, exclusiveFrames: n, windows: [], channels: [], specification: 2, keepsChain: true, slowdowns: [], jumps: [], ends: [] };
  }
  // In the air until the landing at the latest (a plunging action: nothing else of the operator's starts meanwhile).
  if (skillId === JUMP) return { durationFrames: DIVE.rise + DIVE.fall, exclusiveFrames: DIVE.rise + DIVE.fall, windows: [], channels: [], specification: 6, keepsChain: false, slowdowns: [], jumps: [], ends: [] };
  const t = ctx.data.skills[skillId]?.timing;
  if (!t) throw new EngineError(`${skillId}: SkillData isn't loaded, so its timing is unknown`);
  return t;
}

/** A scenario's enemy actions, in frame order (attacks before charges at one frame), up to the fight's end. */
export function enemyActionsOf(scenario: TimelineScenario): EnemyAction[] {
  const out: EnemyAction[] = [];
  for (const spec of scenario.enemyActions ?? []) {
    if (spec.every !== undefined && !(spec.every > 0)) throw new EngineError(`an enemy action's interval must be positive, not ${spec.every}`);
    const frames = spec.at ?? [];
    const every = spec.every !== undefined ? Array.from({ length: Math.max(0, Math.floor((scenario.durationFrames - (spec.from ?? spec.every)) / spec.every) + 1) }, (_, i) => Math.round((spec.from ?? spec.every as number) + i * (spec.every as number))) : [];
    for (const frame of [...frames, ...every]) if (frame >= 0 && frame <= scenario.durationFrames) out.push({ frame, kind: spec.kind, target: spec.target ?? "controlled", element: spec.element ?? "physical", ...(spec.logTimed ? { logTimed: true as const } : {}), ...(spec.poise !== undefined ? { poise: spec.poise } : {}) });
  }
  return out.sort((a, b) => a.frame - b.frame || (a.kind === b.kind ? 0 : a.kind === "attack" ? -1 : 1));
}

/** An enemy attribute from its level-independent ones, else the attribute's default (one of ENEMY_ATTRS, checked in createContext). */
export function enemyAttr(ctx: TimelineContext, attr: AttrType): number {
  const v = ctx.enemy.staticAttrs[attr] ?? ctx.data.attributeDefaults[attr];
  if (v === undefined) throw new EngineError(`${ctx.enemy.id} has no attribute ${attr}, nor has the data a default for it`);
  return v;
}

/** The enemy's stagger HP (attribute 20); an enemy without one can't be staggered. */
export function maxPoise(ctx: TimelineContext): number {
  const v = enemyAttr(ctx, Attr.MaxPoise);
  return v > 0 ? v : Infinity;
}

/** Whether the enemy is out of reach at a frame (TimelineScenario.enemyAway). */
export function enemyAwayAt(scenario: TimelineScenario, frame: number): boolean {
  return (scenario.enemyAway ?? []).some((w) => frame >= w.from && frame <= w.to);
}

/** The enemy's HP fraction at a frame (TimelineScenario.enemyHp; 1 before the first entry). */
export function enemyHpAt(scenario: TimelineScenario, frame: number): number {
  const list = scenario.enemyHp;
  if (!list?.length) return 1;
  // The last entry by `from` (a stable sort: among equal ones the scenario's last) that has begun; binary search on the
  // sorted copy (round 78: the list was copied and sorted at every situation, 1.3% of a log's replay).
  const sorted = sortedEnemyHp(list);
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if ((sorted[mid] as { from: number }).from <= frame) lo = mid + 1;
    else hi = mid;
  }
  return lo === 0 ? 1 : (sorted[lo - 1] as { fraction: number }).fraction;
}

/** TimelineScenario.enemyHp sorted by `from`, per list (a scenario's list is never changed in place: a new one is a new key). */
const enemyHpSorted = new WeakMap<object, readonly { readonly from: number; readonly fraction: number }[]>();

function sortedEnemyHp(list: NonNullable<TimelineScenario["enemyHp"]>): readonly { readonly from: number; readonly fraction: number }[] {
  let sorted = enemyHpSorted.get(list);
  if (sorted === undefined) enemyHpSorted.set(list, (sorted = [...list].sort((a, b) => a.from - b.from)));
  return sorted;
}
