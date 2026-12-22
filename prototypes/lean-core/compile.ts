// The kit compiler: a team's fight (the engine's TimelineContext: builds, panels, the kits with their equipment and
// readings) into the flat tables core.ts runs. It evaluates the engine's own rules on synthetic inputs once: a value or
// condition the engine's evaluate/test decides without a state is a constant here, and an event's listeners are the
// engine's eventMatches/causeMatches answers per payload, so no matching is left for the fight. What the lean core
// doesn't run is refused by name (features.ts), never left out.
import {
  Attr, ENERGY, FPS, NeedsSituation, SP, attrModifier, causeMatches, clampAttr, createContext, enemyAttacksOf, eventMatches, evalContext, evaluate, finisherModifier, STATUS_FRAMES, ARTS_ELEMENTS, buffReach, levelCoefficientAttr, linkValue, maxEnergy, maxPoise, needsWindow, pathSlowdowns, priorityOf,
  reactionBase, readingOf, skillCosts, skillSpGain, skillValue, staggerFrames, test, triggerSkillId, typicalActionsOf, typicalAttacks, typicalCharges,
  type BattleEvent, type BuffCategory, type Build, type EvalContext, type GameData, type KitBuff, type KitHit, type KitTrigger, type OperatorKit, type Predicate, type SkillType, type StatPanel, type StatusEvent, type TimelineContext, type TimelineScenario, type TriggerAction, type TypicalAction, type ValueExpr, type Zone,
} from "@efsim/engine";
import { attrTotal, enemyAttr, timingOf } from "../../packages/engine/src/timeline/context.ts";
import { spGrantOf } from "../../packages/engine/src/timeline/resources.ts";
import { teammatePauseFrames, teammateStartFrames } from "../../packages/engine/src/timeline/teammates.ts";
import { kitGaps, NEVER, timingGaps, type Gap } from "./features.ts";
import * as M from "./model.ts";
import type { Attacks } from "./core.ts";
import type { Model } from "./model.ts";

/** The engine readings the core is written for: a scenario assuming another, or a default that moved, is refused. */
const READINGS: Readonly<Record<string, string>> = {
  "buff-in-stop": "held", "own-slowdown": "created", "status-in-stop": "held", "combo-overlap": "own", "freeze-ramp": "statuses", "combustion-snapshot": "last-tick", "tick-snapshot": "last-tick",
  "combustion-snapshot-zones": "atk", "battle-sub-skills": "count", "sp-regen": "pause", "sp-start": "200", "break-hold": "14f", "break-hold-combo": "added", "combo-window-cooldown": "trigger", "combo-window-press": "kept",
  "combo-window-ultimate": "runs", "combo-queue": "queue", "combo-window-count": "highest", "combo-operator-hold": "none", "trigger-cooldowns": "kit", "burst-stops": "all", "finisher-stagger": "cast", "finisher-ultimate": "cuts",
  "status-hit-order": "first", "stagger-freeze": "held", "enemy-attacks": "typical",
};

export class Unsupported extends Error {
  readonly gaps: readonly Gap[];
  constructor(gaps: readonly Gap[]) {
    super(`the lean core can't run this team:\n${gaps.map((g) => `  ${g.where}: ${g.feature} isn't supported`).join("\n")}`);
    this.gaps = gaps;
  }
}
const refuse = (where: string, feature: string): never => {
  throw new Unsupported([{ where, feature }]);
};

class Tables {
  readonly i: Record<string, number[]> = {};
  readonly f: Record<string, number[]> = {};
  int(name: string, ...v: number[]): number {
    const t = (this.i[name] ??= []);
    for (const x of v) {
      if (!Number.isInteger(x)) throw new Error(`table ${name}: ${x} isn't an integer`);
      t.push(x);
    }
    return t.length - v.length;
  }
  num(name: string, ...v: number[]): number {
    const t = (this.f[name] ??= []);
    for (const x of v) {
      if (typeof x !== "number" || Number.isNaN(x)) throw new Error(`table ${name}: ${x}`);
      t.push(x);
    }
    return t.length - v.length;
  }
  len(name: string): number {
    return (this.i[name] ?? this.f[name] ?? []).length;
  }
}

interface Where {
  readonly op: number;
  readonly skillId: string;
  readonly where: string;
  /** The value or condition may read the fight's state when it runs (false: only its event's numbers). */
  readonly state: boolean;
}

const attackRows = (list: readonly TypicalAction[]): number[] => list.flatMap((a) => [a.frame, M.ELEMENTS.indexOf(a.element), a.lead, a.expectedOffset]);
/** The enemy's attacks and charges of a seed (enemyattacks.ts), for Core.reset: the one part of a fight its seed sets before it starts. */
export function attacksOf(ctx: TimelineContext, seed: number): Attacks {
  const a = enemyAttacksOf(ctx.enemy);
  return { attacks: Int32Array.from(attackRows(typicalAttacks(a, seed, ctx.scenario.durationFrames))), charges: Int32Array.from(attackRows(typicalCharges(a, seed, ctx.scenario.durationFrames))) };
}

/** Compile a scenario's fight. The context is the engine's own (createContext), so builds, panels and readings are its. */
export function compileFight(data: GameData, scenario: TimelineScenario): { model: Model; ctx: TimelineContext } {
  const ctx = createContext(data, { ...scenario, rotation: [] });
  return { model: compileContext(ctx), ctx };
}

export function compileContext(ctx: TimelineContext): Model {
  const { scenario, data } = ctx;
  const gaps: Gap[] = [];
  const say = (bad: boolean | undefined, feature: string) => bad && gaps.push({ where: "the scenario", feature });
  say(scenario.options.crit !== "distribution", `crit mode ${scenario.options.crit}`);
  say(!!scenario.options.dodge, "perfect dodges");
  say(!!scenario.options.modifiers?.length, "fight-wide modifiers");
  say(!!ctx.foodEnds, "food");
  say(ctx.replayed || ctx.attribution, "a replayed or attributed fight");
  for (const k of ["clockHolds", "damageFactors", "enemyHp", "enemyAway", "stageSp", "startStacks", "landingTargets"] as const) say(scenario[k] !== undefined, `scenario.${k}`);
  for (const a of scenario.enemyActions ?? []) say(!a.typical, `an enemy action ${a.kind} at a time of its own`);
  for (const k of ["statusRules", "breakPhases", "teamBuff"] as const) say(ctx.enemy[k] !== undefined, `enemy ${k}`);
  say(ctx.scenario.target.controlImmune ?? ctx.enemy.controlImmune, "a control-immune enemy");
  for (const [id, want] of Object.entries(READINGS)) say(readingOf(scenario.options.assume, id) !== want, `engine reading ${id}=${readingOf(scenario.options.assume, id)}`);
  for (const b of scenario.team) {
    const kit = ctx.kits.get(b.operator);
    if (!kit) refuse(b.operator, "an operator without a kit");
    gaps.push(...kitGaps(kit as OperatorKit));
    for (const s of (kit as OperatorKit).skills) gaps.push(...timingGaps(s.skillId, timingOf(ctx, s.skillId)));
  }
  if (gaps.length) throw new Unsupported(gaps);

  const t = new Tables();
  const team = scenario.team;
  const nOps = team.length;
  const opOf = new Map(team.map((b, i) => [b.operator, i]));
  const kitOf = (op: number) => ctx.kits.get((team[op] as Build).operator) as OperatorKit;
  const panelOf = (op: number) => ctx.panels.get((team[op] as Build).operator) as StatPanel;
  const controlled = opOf.get(scenario.controlled ?? (team[0] as Build).operator) as number;
  const controlFixed = !team.some((_, op) => kitOf(op).skills.some((s) => s.takesControl));

  // Ids: skills, hits, buffs, triggers in team then kit order (a trigger's id is the order it acts in).
  const skillIds: string[] = [];
  const skillId = new Map<string, number>();
  const buffIds: { owner: string; id: string }[] = [];
  const buffDefs: { op: number; def: KitBuff }[] = [];
  const buffId = new Map<string, number>();
  const trigs: { op: number; def: KitTrigger }[] = [];
  team.forEach((b, op) => {
    for (const s of kitOf(op).skills) skillId.set(`${op}:${s.skillId}`, skillIds.push(s.skillId) - 1);
    for (const d of kitOf(op).buffs) {
      buffId.set(`${op}:${d.id}`, buffDefs.push({ op, def: d }) - 1);
      buffIds.push({ owner: b.operator, id: d.id });
    }
    for (const x of kitOf(op).triggers) if (!NEVER.has(x.on.event)) trigs.push({ op, def: x });
  });
  const linkDef = buffDefs.length;
  team.forEach((b) => buffIds.push({ owner: b.operator, id: "link" }));
  const nBuffs = linkDef + nOps;
  const buffOf = (op: number, id: string, where: string): number => buffId.get(`${op}:${id}`) ?? refuse(where, `unknown buff ${id}`);
  const skillOf = (op: number, id: string, where: string): number => skillId.get(`${op}:${id}`) ?? refuse(where, `unknown skill ${id}`);

  // Conditions and values.
  const staticContext = (w: Where): EvalContext => {
    const build = team[w.op] as Build;
    return evalContext(data, build, panelOf(w.op), w.skillId, { team, ...(controlFixed ? { controlled: (team[controlled] as Build).operator } : {}), ...(ctx.enemy.rank !== undefined ? { enemyRank: ctx.enemy.rank } : {}), enemyHp: 1, ...(ctx.enemy.superArmor && ctx.enemy.superArmor.initial === ctx.enemy.superArmor.staggered ? { enemySuperArmor: ctx.enemy.superArmor.initial } : {}) });
  };
  const constOf = (v: ValueExpr, w: Where): number | undefined => {
    try {
      return evaluate(v, staticContext(w));
    } catch (e) {
      if (e instanceof NeedsSituation) return undefined;
      throw e;
    }
  };
  const node = (...xs: number[]): number => t.int("code", ...xs);
  const number = (x: number): number => node(M.V_CONST, t.num("consts", x));
  const list = (op: number, kids: number[]): number => node(op, kids.length, ...kids);
  const state = (w: Where, what: string) => (w.state ? undefined : refuse(w.where, `${what} read from the state at its event`));
  const cond = (p: Predicate | undefined, w: Where): number => {
    if (p === undefined) return -1;
    const known = test(p, staticContext(w));
    if (known === true) return -1;
    if (known === false) return node(M.C_FALSE);
    if ("all" in p) return list(M.C_ALL, p.all.map((x) => cond(x, w)).filter((x) => x >= 0));
    if ("any" in p) return list(M.C_ANY, p.any.map((x) => cond(x, w)));
    if ("not" in p) return node(M.C_NOT, cond(p.not, w));
    if ("consumedAtLeast" in p) return node(M.C_CONSUMED, p.consumedAtLeast);
    state(w, `condition ${Object.keys(p)[0]}`);
    if ("buffActive" in p) return node(M.C_BUFF, buffOf(w.op, p.buffActive, w.where));
    if ("buffLayers" in p) return node(M.C_LAYERS, buffOf(w.op, p.buffLayers, w.where), p.atLeast === undefined ? 0 : (constOf(p.atLeast, w) ?? refuse(w.where, "buffLayers' bound")), p.below === undefined ? M.INF : (constOf(p.below, w) ?? refuse(w.where, "buffLayers' bound")));
    if ("enemyBuff" in p) return list(M.C_ENEMY_BUFF, buffDefs.flatMap((b, i) => (b.def.target === "enemy" && b.def.gameBuff === p.enemyBuff ? [i] : [])));
    if ("enemyStatus" in p) return node(M.C_STATUS, M.STATUSES.indexOf(p.enemyStatus));
    if ("enemyPhysical" in p) return node(M.C_PHYSICAL, M.PHYSICALS.indexOf(p.enemyPhysical));
    if ("enemyVulnerable" in p) return node(M.C_VULN, p.enemyVulnerable);
    if ("enemyInfliction" in p) return node(M.C_INFLICTION, M.ELEMENTS.indexOf(p.enemyInfliction), p.minStacks ?? 1);
    if ("enemyStaggered" in p) return node(M.C_STAGGERED);
    if ("controlled" in p) return node(M.C_CONTROLLED, w.op);
    return refuse(w.where, `condition ${Object.keys(p)[0]}`);
  };
  const value = (v: ValueExpr, w: Where): number => {
    const known = constOf(v, w);
    if (known !== undefined) return number(known);
    if (typeof v !== "object") return refuse(w.where, `value ${String(v)}`);
    if ("sum" in v) return list(M.V_SUM, v.sum.map((x) => value(x, w)));
    if ("product" in v) return list(M.V_PRODUCT, v.product.map((x) => value(x, w)));
    if ("min" in v) return list(M.V_MIN, v.min.map((x) => value(x, w)));
    if ("max" in v) return list(M.V_MAX, v.max.map((x) => value(x, w)));
    if ("consumed" in v) return node(M.V_CONSUMED);
    if ("eventCount" in v) return node(M.V_COUNT);
    if ("eventRecorded" in v) return node(M.V_RECORDED);
    if ("eventRemaining" in v) return node(M.V_REMAINING);
    if ("if" in v) {
      const c = cond(v.if, w);
      return node(M.V_IF, c < 0 ? node(M.C_TRUE) : c, value(v.then, w), value(v.else ?? 0, w));
    }
    state(w, `value ${Object.keys(v)[0]}`);
    if ("enemyVulnerableStacks" in v) return node(M.V_VULN);
    if ("enemyInflictionStacks" in v) return node(M.V_INFLICTION, M.ELEMENTS.indexOf(v.enemyInflictionStacks));
    if ("buffLayers" in v) return node(M.V_LAYERS, buffOf(w.op, v.buffLayers, w.where));
    return refuse(w.where, `value ${Object.keys(v)[0]}`);
  };
  const constant = (v: ValueExpr, w: Where, what: string): number => constOf(v, w) ?? refuse(w.where, `${what} that isn't a constant of the build`);

  // Damage classes: what modifiers can tell apart about a hit, per operator.
  const classes: { op: number; element: string; skillType: SkillType | null; kind: string; deco: number }[] = [];
  const classOf = (op: number, element: string, skillType: SkillType | null, kind: string, deco = 0): number => {
    const at = classes.findIndex((c) => c.op === op && c.element === element && c.skillType === skillType && c.kind === kind && c.deco === deco);
    return at >= 0 ? at : classes.push({ op, element, skillType, kind, deco }) - 1;
  };
  const el = (e: string) => M.ELEMENTS.indexOf(e as (typeof M.ELEMENTS)[number]);
  const kindOf = (k: string) => M.KINDS.indexOf(k as (typeof M.KINDS)[number]);

  // Hits.
  const hitNames: { operator: string; skillId: string; hitId: string }[] = [];
  const hitEvents: { op: number; event: (crit: boolean) => BattleEvent }[] = [];
  const controls: string[] = [];
  const controlOf = (s: string) => (controls.includes(s) ? controls.indexOf(s) : controls.push(s) - 1);
  const grant = (skill: string, v: ValueExpr, given?: "natural" | "returned") => {
    const g = spGrantOf(ctx, skill, v, given);
    return { natural: g.kind === "natural" ? 1 : 0, source: sourceIndex(g.sourceType) };
  };
  const sources: (number | undefined)[] = [undefined];
  const sourceIndex = (s: number | undefined) => (sources.includes(s) ? sources.indexOf(s) : sources.push(s) - 1);
  const application = (table: string, a: NonNullable<KitHit["applies"]>[number], w: Where) => {
    const c = cond(a.if, w);
    if (a.kind === "infliction") t.int(table, M.P_INFLICTION, c, el(a.element), a.stacks === undefined ? 1 : constant(a.stacks, w, "infliction stacks"), 0);
    else if (a.kind === "control") {
      const s = a.durationKey ? skillValue(data, panelOf(w.op), team[w.op] as Build, w.skillId, a.durationKey) : (a.seconds ?? 0);
      t.int(table, M.P_CONTROL, c, controlOf(a.status), Math.round(s * FPS), a.freezes ? 1 : 0);
    } else if (a.kind === "physicalStatus") t.int(table, M.P_PHYSICAL, c, M.PHYSICALS.indexOf(a.status as "lift"), a.forced ? 1 : 0, 0);
    else if (a.kind === "vulnerable") t.int(table, M.P_VULNERABLE, c, a.stacks ?? 1, 0, 0);
    else if (a.kind === "consumeInfliction") t.int(table, M.P_CONSUME, c, (a.elements ?? M.ELEMENTS).reduce((m, e) => m | (1 << el(e)), 0), 0, 0);
    else refuse(w.where, `application ${a.kind}`);
  };
  const hit = (op: number, skill: string, kind: SkillType | "none", h: KitHit, at: string): number => {
    const operator = (team[op] as Build).operator;
    const w: Where = { op, skillId: skill, where: `${at} hit ${h.id}`, state: true };
    const early: Where = { ...w, state: false };
    const id = hitNames.push({ operator, skillId: skill, hitId: h.id }) - 1;
    const isSkill = skillId.has(`${op}:${skill}`) && kitOf(op).skills.some((s) => s.hits.includes(h));
    const finisher = isSkill && data.skills[skill]?.timing?.specification === 8;
    const deco = (h.finalStrike ? 1 : 0) | (finisher ? 2 : 0) | (h.dive ? 4 : 0);
    const n = constant(h.count as ValueExpr, w, "a count");
    const frames = h.frames ?? Array.from({ length: n }, () => 0);
    if (frames.length !== n) refuse(w.where, `${n} landings at ${frames.length} frames`);
    const always = (h.extraScale ?? []).map((x) => ({ c: cond(x.if, w), v: x.value }));
    let scale = h.factor ?? 1;
    for (const k of h.scale) scale *= skillValue(data, panelOf(op), team[op] as Build, skill, k);
    for (const x of always) if (x.c < 0) scale *= constant(x.v, w, "an extra scale");
    // Read before the hit's own applications: a condition on the enemy sees it as the hit found it.
    const extra = always.filter((x) => x.c >= 0 && t.i["code"]?.[x.c] !== M.C_FALSE);
    if (extra.length > 1) refuse(w.where, "two extra scales with a condition");
    t.int("hitExtraIf", extra[0]?.c ?? -1);
    t.num("hitExtra", extra[0] ? constant(extra[0].v, w, "an extra scale") : 1);
    t.int("hitValue", h.scaleValue === undefined ? -1 : value(h.scaleValue, early));
    t.int("hitFixed", h.fixedDamage === undefined ? -1 : value(h.fixedDamage, early));
    const event = (crit: boolean): BattleEvent => ({ type: "hit", frame: 0, operator, skillId: skill, kind: h.damageType, element: h.element, finalStrike: h.finalStrike ?? false, finisher, controlled: false, ...(h.dive ? { dive: true } : {}), ...(crit ? { crit: true } : {}) });
    hitEvents.push({ op, event });
    const rolls = h.fixedDamage === undefined && trigs.some(({ op: o, def: x }) => {
      if (x.on.event !== "hit" || x.on.crit === undefined) return false;
      if (x.by === "controlled") return refuse(`${(team[o] as Build).operator} trigger ${x.id}`, "a crit trigger by the controlled operator");
      const { crit: _crit, ...on } = x.on;
      return eventMatches(on, event(false), (team[o] as Build).operator, {}) && causeMatches(x.by, event(false), (team[o] as Build).operator, x.on);
    });
    const consumer = isSkill && (h.applies ?? []).some((a) => a.kind === "consumeInfliction");
    t.int("hitFlags", (h.detached || h.launch !== undefined ? M.H_DETACHED : 0) | (h.world ? M.H_WORLD : 0) | (h.spBeforeDamage ? M.H_SP_BEFORE : 0) | (h.poiseControlledOnly ? M.H_POISE_CONTROLLED : 0) | (h.atkSnapshot ? M.H_ATK_SNAPSHOT : 0) | (finisher ? M.H_FINISHER : 0) | (rolls ? M.H_ROLLS : 0) | (consumer ? M.H_CONSUMER : 0) | (h.fixedDamage !== undefined ? M.H_FIXED : 0));
    t.int("hitOp", op);
    t.int("hitKind", kindOf(kind));
    t.int("hitClass", classOf(op, h.element, h.damageType === "none" ? null : h.damageType, h.damageType, deco));
    t.int("hitLaunch", h.launch ?? -1);
    t.num("hitScale", scale * (finisher ? 1 + finisherModifier(data, ctx.enemy.id).value : 1));
    t.int("hitFrames0", t.len("frames"));
    t.int("frames", ...frames);
    t.int("hitFrames1", t.len("frames"));
    t.int("hitApps0", t.len("apps"));
    for (const a of h.applies ?? []) application("apps", a, w);
    t.int("hitApps1", t.len("apps"));
    t.int("hitBuffs0", t.len("hitBuffs"));
    for (const b of h.buffs ?? []) t.int("hitBuffs", buffOf(op, b.buff, w.where), b.beforeDamage ? 1 : 0, cond(b.if, w));
    t.int("hitBuffs1", t.len("hitBuffs"));
    t.int("hitEnergy", h.energy === undefined ? -1 : value(h.energy, w));
    t.int("hitPoise", h.poise === undefined ? -1 : value(h.poise, w));
    // A gain the build makes 0 (a teammate's `sp` only the controlled operator gets) is no gain, and no event.
    const sp = h.sp === undefined ? -1 : value(h.sp, w);
    const none = sp >= 0 && t.i["code"]?.[sp] === M.V_CONST && t.f["consts"]?.[t.i["code"]?.[sp + 1] as number] === 0;
    const g = h.sp === undefined ? { natural: 0, source: 0 } : grant(skill, h.sp, h.spKind);
    t.int("hitSp", none ? -1 : sp);
    t.int("hitSpNatural", g.natural);
    t.int("hitSpSource", g.source);
    return id;
  };

  // Operators.
  const rank = team.map((b) => b.operator).sort();
  const starts = { full: (op: number) => maxEnergy(ctx, (team[op] as Build).operator) };
  t.int("hitFrames0"), t.int("frames"), t.int("apps"), t.int("hitBuffs");
  team.forEach((b, op) => {
    const panel = panelOf(op);
    const e = scenario.startEnergy?.[b.operator] ?? 0;
    const max = starts.full(op);
    t.num("opMaxEnergy", max);
    t.num("opStartEnergy", e === "full" ? max : Math.min(e, max));
    t.num("opEfficiency", attrTotal(ctx, panel, Attr.UltimateSpGainScalar));
    t.num("opPoise", clampAttr(data, Attr.PoiseDamageOutputScalar, attrTotal(ctx, panel, Attr.PoiseDamageOutputScalar)));
    t.num("opAtkBase", panel.atk.operatorBase + panel.atk.weaponBase);
    t.num("opAtkPercent", panel.atk.percent);
    t.num("opAtkFlat", panel.atk.flat);
    t.num("opAtkBonus", panel.atk.attributeBonus);
    t.int("opRank", rank.indexOf(b.operator));
    t.int("opTeamStart", teammateStartFrames(ctx, b.operator));
    t.int("opTeamOpening", teammateStartFrames(ctx, b.operator, true));
    if (attrTotal(ctx, panel, Attr.AtbCostAddition) !== 0) refuse(b.operator, "an SP cost addition in the panel");
    if ((panel.attrs[Attr.DamageToBrokenUnitIncrease]?.total ?? 0) !== 0) refuse(b.operator, "DMG vs Staggered in the panel");
  });

  // Skills and their hits.
  const ultimates: number[] = [];
  team.forEach((b, op) => {
    t.int("opSkills0", t.len("skOp"));
    const kit = kitOf(op);
    const bit = (id: string) => {
      const i = kit.skills.findIndex((s) => s.skillId === id);
      return i < 0 ? 0 : 1 << i;
    };
    if (kit.skills.length > 31) refuse(b.operator, "more than 31 skills");
    const own = ctx.ownWindows.get(b.operator) ?? new Set<string>();
    const wKey = nOps + t.len("ownWindowSkill");
    kit.skills.forEach((s) => own.has(s.skillId) && t.int("ownWindowSkill", skillOf(op, s.skillId, b.operator)));
    let ownIndex = 0;
    kit.skills.forEach((s, local) => {
      const costs = skillCosts(ctx, b.operator, s.skillId, 0);
      const x = costs.timing;
      const w: Where = { op, skillId: s.skillId, where: `${b.operator} skill ${s.skillId}`, state: true };
      if (x.specification === 5) ultimates.push(t.len("skOp"));
      t.int("skOp", op);
      t.int("skBit", 1 << local);
      t.int("skKind", kindOf(s.kind));
      t.int("skSpec", x.specification);
      t.int("skPriority", priorityOf(x) === Infinity ? 99 : priorityOf(x));
      t.int("skDuration", x.durationFrames);
      t.int("skExclusive", x.exclusiveFrames);
      t.int("skMark", x.interruptibleFrom?.[0] ?? -1);
      if ((x.interruptibleFrom?.length ?? 0) > 1) refuse(w.where, "two interruptible marks");
      t.num("skSp", costs.spCost);
      t.num("skEnergy", costs.energyCost);
      t.int("skCooldown", costs.cooldownFrames);
      t.int("skCdStart", x.startCdFrame ?? 0);
      t.int("skBeside", s.beside === true ? 1 : 0);
      t.int("skChainStep", s.chainStep ? 1 : 0);
      t.int("skKeepsChain", x.keepsChain ? 1 : 0);
      t.int("skAvailable", cond(s.available, w));
      t.int("skFollowUpOnly", s.followUpOnly ? 1 : 0);
      const windowed = s.kind === "combo" && s.comboWindow !== false;
      const isOwn = own.has(s.skillId);
      t.int("skWindow", !windowed ? -1 : isOwn ? wKey + ownIndex++ : op);
      t.int("skNeedsWindow", needsWindow(ctx, b.operator, s) ? 1 : 0);
      t.int("skOwnWindow", isOwn ? 1 : 0);
      t.int("skHits0", hitNames.length);
      for (const h of s.hits) hit(op, s.skillId, s.kind, h, w.where);
      t.int("skHits1", hitNames.length);
      const ownGain = s.hits.some((h) => h.sp !== undefined) ? 0 : skillSpGain(ctx, b.operator, s.skillId);
      const finisherSp = x.specification === 8 ? ctx.enemy.finisherSp : 0;
      const atb = ownGain > 0 ? grant(s.skillId, "atb") : { natural: 1, source: sourceIndex(0) };
      t.num("skGain", ownGain + finisherSp);
      t.int("skGainNatural", atb.natural);
      t.int("skGainSource", atb.source);

      t.int("skEnergy0", t.len("teFrame"));
      for (const p of s.teamEnergy ?? []) t.int("teFrame", p.frame), t.num("teRatio", p.ratio), t.int("teDetached", p.detached ? 1 : 0);
      t.int("skEnergy1", s.teamEnergy === undefined || s.beside ? -1 : t.len("teFrame"));
      // Jumps on the skill's path (a conditional one only where the kit says when), ends, and its slow-downs per path.
      t.int("skJumps0", t.len("jmAt"));
      const paths: { from: number; to: number }[] = [];
      for (const j of x.jumps) {
        const k = j.conditional ? s.jumps?.find((y) => y.at === j.at && (y.to === undefined || y.to === j.to) && !y.off) : undefined;
        if (j.conditional && !k) continue;
        t.int("jmAt", j.at), t.int("jmTo", j.to), t.int("jmIf", cond(k?.if, w));
        paths.push({ from: j.at, to: j.to });
      }
      t.int("skJumps1", t.len("jmAt"));
      if (paths.length > 3) refuse(w.where, "more than three jumps");
      t.int("skEnds0", t.len("ends")), t.int("ends", ...x.ends), t.int("skEnds1", t.len("ends"));
      t.int("skPaths", t.len("pathSlow0"));
      for (let m = 0; m < 1 << paths.length; m++) {
        t.int("pathSlow0", t.len("slowFrom"));
        for (const d of pathSlowdowns(x, paths.filter((_, i) => m & (1 << i)))) t.int("slowFrom", d.from), t.int("slowScale", scales(d.scales)), t.int("slowLen", d.scales.length);
        t.int("pathSlow1", t.len("slowFrom"));
      }
      t.int("skWindows0", t.len("wnFrom"));
      for (const y of x.windows) t.int("wnFrom", y.from), t.int("wnTo", y.to), t.int("wnSkills", y.skills.reduce((m, id) => m | bit(id), 0));
      t.int("skWindows1", t.len("wnFrom"));
      const steps: { skill: string; from: number; until: number }[] = [];
      if (s.kind === "basic" && x.specification === 1) {
        for (const y of x.windows) {
          const step = y.skills.find((id) => kit.skills.some((z) => z.skillId === id && z.kind === "basic" && z.chainStep) && (!x.inputMap || x.inputMap.includes(id)));
          if (step) steps.push({ skill: step, from: y.from, until: y.to });
        }
      }
      if (new Set(steps.map((y) => y.skill)).size > 1) refuse(w.where, "a chain with alternatives");
      // chainAfter: every step's window may be extended to the action's end; the first step leads, the rest are the same skill's later windows.
      t.int("skChain0", t.len("chSkill"));
      steps.forEach((y) => {
        const extended = x.durationFrames > y.until;
        t.int("chSkill", skillOf(op, y.skill, w.where)), t.int("chFrom", y.from), t.int("chUntil", extended ? x.durationFrames : y.until), t.int("chEnd", y.until);
      });
      t.int("skChain1", t.len("chSkill"));
      if (steps.length > 2) refuse(w.where, "a chain with three windows");
      t.int("skChannels0", t.len("cnFrom"));
      for (const c of [...x.channels].sort((p, q) => p.from - q.from)) if (c.cantCastSkill) t.int("cnFrom", c.from), t.int("cnTo", c.to), t.int("cnFinisher", c.finisher ? 1 : 0);
      t.int("skChannels1", t.len("cnFrom"));
      if (s.takesControl) refuse(w.where, "a cast that takes control");
      t.int("skRing", s.pressRing === undefined ? -1 : buffOf(op, s.pressRing, w.where));
    });
    t.int("opSkills1", t.len("skOp"));
    const heads = kit.skills.filter((s) => s.kind === "basic" && !s.chainStep && !s.followUpOnly && timingOf(ctx, s.skillId).specification === 1);
    const head = heads.find((s) => s.skillId === `${b.operator}_attack1`) ?? heads[0];
    t.int("opChainHead", head ? skillOf(op, head.skillId, b.operator) : -1);
  });
  const nWindows = nOps + t.len("ownWindowSkill");
  if (nWindows > 30) refuse("the team", "more than 30 combo windows");
  function scales(list: readonly number[]): number {
    const all = (t.f["scales"] ??= []);
    outer: for (let i = 0; i + list.length <= all.length; i++) {
      for (let k = 0; k < list.length; k++) if (all[i + k] !== list[k]) continue outer;
      return i;
    }
    return t.num("scales", ...list);
  }

  // Triggers and their actions; a trigger's hits get hit ids of their own.
  const skillIdOf = (op: number, x: KitTrigger) => triggerSkillId((team[op] as Build).operator, x);
  for (const { op, def: x } of trigs) {
    const owner = (team[op] as Build).operator;
    const where = `${owner} trigger ${x.id}`;
    const w: Where = { op, skillId: skillIdOf(op, x), where, state: true };
    t.int("trOwner", op);
    t.int("trIf", cond(x.if, w));
    t.int("trDelay", x.delay ? x.delay : x.afterHits ? 0 : -1);
    t.int("trLaunch", x.launch ?? -1);
    t.int("trFlags", (x.beforeDamage ? M.T_BEFORE : 0) | (x.on.event === "inflictionApplied" ? M.T_INFLICTION : 0) | (x.detached ? M.T_DETACHED : 0) | (x.awaited ? M.T_AWAITED : 0) | (x.afterHits ? M.T_AFTER_HITS : 0) | (x.by === "controlled" ? M.T_BY_CONTROLLED : 0));
    t.int("trActs0", t.len("acKind"));
    for (const a of x.do) if (!a.off) action(op, a, w);
    t.int("trActs1", t.len("acKind"));
  }
  function action(op: number, a: TriggerAction, w: Where): void {
    const c = cond(a.if, w);
    if (c >= 0 && t.i["code"]?.[c] === M.C_FALSE) return;
    const put = (kind: number, a0 = 0, a1 = 0, a2 = 0, v = -1) => (t.int("acKind", kind), t.int("acIf", c), t.int("acA", a0), t.int("acB", a1), t.int("acC", a2), t.int("acValue", v));
    const owner = (team[op] as Build).operator;
    switch (a.kind) {
      case "openCombo": {
        const own = ctx.ownWindows.get(owner) ?? new Set<string>();
        const combos = kitOf(op).skills.filter((s) => s.kind === "combo" && (a.skills ? a.skills.includes(s.skillId) : s.comboWindow !== false && !own.has(s.skillId))).map((s) => skillOf(op, s.skillId, w.where));
        const keys = a.skills ? a.skills.map((id) => t.i["skWindow"]?.[skillOf(op, id, w.where)] as number) : [op];
        const at = t.int("combos", combos.length, ...combos);
        const seconds = a.seconds === undefined ? (a.whileBuff ? M.INF : 6 * FPS) : Math.round(constant(a.seconds, w, "a window's length") * FPS);
        t.int("combos", seconds, a.skills ? 1 : 0); // right after the combo list
        put(M.A_OPEN_COMBO, keys.reduce((m, k) => m | (1 << k), 0), at, a.whileBuff ? buffOf(op, a.whileBuff, w.where) : -1);
        return;
      }
      case "buff":
        return void put(M.A_BUFF, buffOf(op, a.buff, w.where));
      case "endBuff":
        return void put(M.A_END_BUFF, buffOf(op, a.buff, w.where), a.layers ?? 0);
      case "extendBuff":
        return void put(M.A_EXTEND_BUFF, buffOf(op, a.buff, w.where), 0, 0, value(a.seconds, w));
      case "cooldown": {
        const who = a.who === "self" ? op : a.who === "eventOperator" ? -1 : a.who.slot;
        const [mode, v] = "seconds" in a ? [0, a.seconds] : "fraction" in a ? [1, a.fraction] : "set" in a ? [2, a.set] : [3, a.setFraction];
        if (who >= nOps) return;
        return void put(M.A_COOLDOWN, who, kindOf(a.skills), mode, value(v as ValueExpr, w));
      }
      case "hits": {
        const first = hitNames.length;
        for (const h of a.hits) hit(op, w.skillId, h.damageType, h, w.where);
        return void put(M.A_HITS, first, hitNames.length, a.now ? 1 : 0);
      }
      case "sp": {
        const g = grant(w.skillId, a.value, a.spKind);
        return void put(M.A_SP, g.natural, g.source, 0, value(a.value, w));
      }
      case "energy":
        return void put(M.A_ENERGY, (a.ignoreEfficiency ? 1 : 0) | (a.percentOfMax ? 2 : 0), 0, 0, value(a.value, w));
      case "judgeJump": {
        const s = skillOf(op, a.skill, w.where);
        const k = kitOf(op).skills.find((y) => y.skillId === a.skill)?.jumps?.find((y) => y.at === a.at && !y.off);
        const d = timingOf(ctx, a.skill).jumps.find((y) => y.conditional && y.at === a.at && (k?.to === undefined || k.to === y.to));
        if (!k || !d) return;
        return void put(M.A_JUDGE_JUMP, s, a.at, d.to, cond(k.if, w));
      }
      case "apply": {
        const at = t.len("apps");
        for (const x of a.applies) application("apps", x, w);
        return void put(M.A_CONTROL, at, t.len("apps"));
      }
      case "timeDilation":
        if (a.target) refuse(w.where, "a hit-stop on the target");
        return void put(M.A_HIT_STOP, a.operator ? Math.round(a.scales.reduce((n, x) => n + Math.max(0, 1 - x), 0)) : 0);
      case "heal":
        return; // no listener (features.ts refuses one), and the team's HP isn't simulated
      default:
        refuse(w.where, `action ${a.kind}`);
    }
  }

  // Status damage of each operator.
  const status = { burst: "opBurst", reaction: "opReaction", combustionTick: "opTick", lift: "opLift", shatter: "opShatter" } as const;
  team.forEach((_, op) => {
    for (const kind of ["burst", "reaction"] as const) for (const e of M.ELEMENTS) t.int(status[kind], classOf(op, e, null, kind));
    t.int(status.combustionTick, classOf(op, "fire", null, "combustionTick"));
    t.int(status.lift, classOf(op, "physical", null, "lift"));
    t.int(status.shatter, classOf(op, "physical", null, "shatter"));
    const level = (k: "reaction" | "lift") => panelOf(op).attrs[levelCoefficientAttr(k)]?.total ?? refuse((team[op] as Build).operator, `no level coefficient of ${k}`);
    t.num("opLevelArts", level("reaction"));
    t.num("opLevelPhysical", level("lift"));
  });
  for (let n = 1; n <= 4; n++) t.num("reactionBase", reactionBase("reaction", n)), t.num("tickBase", reactionBase("combustionTick", n)), t.num("shatterBase", reactionBase("shatter", n));
  t.num("burstBase", reactionBase("burst", 1));
  t.num("liftBase", reactionBase("lift", 1));

  // Buffs: what each adds to each class's sums.
  const zoneIndex = (z: Zone, where: string): number => {
    const i = (M.ZONES as readonly string[]).indexOf(z);
    return i >= 0 ? i : refuse(where, `zone ${z}`);
  };
  interface Mod { zone: number; element?: string; skillType?: SkillType; kinds?: readonly string[]; deco?: number; value: number; slot: boolean }
  const modApplies = (m: Mod, c: (typeof classes)[number]) =>
    (m.element === undefined || m.element === c.element) && (m.skillType === undefined || m.skillType === c.skillType) && (!m.kinds || m.kinds.includes(c.kind)) && (m.deco === undefined || (m.deco & c.deco) !== 0);
  const decoMask = (d: readonly string[] | undefined) => d?.reduce((m, x) => m | (1 << M.DECORATIONS.indexOf(x as "dive")), 0);
  const groups: string[] = [];
  const mods: Mod[][] = [];
  buffDefs.forEach(({ op, def }) => {
    const owner = (team[op] as Build).operator;
    const where = `${owner} buff ${def.id}`;
    // A buff's own values are read with the skill that applies it: the first that names it, as every one here agrees.
    const appliers = [
      ...kitOf(op).skills.filter((s) => s.hits.some((h) => h.buffs?.some((b) => b.buff === def.id))).map((s) => s.skillId),
      ...kitOf(op).triggers.filter((x) => x.do.some((a) => a.kind === "buff" && a.buff === def.id)).map((x) => skillIdOf(op, x)),
    ];
    const ws = [...new Set(appliers)].map((skill): Where => ({ op, skillId: skill, where, state: false }));
    const w = ws[0] ?? ({ op, skillId: "", where, state: false } as Where);
    const unused = ws.length === 0;
    const same = (v: ValueExpr): number | undefined => {
      const all = ws.map((x) => constOf(v, x));
      if (new Set(all).size > 1) refuse(where, "a value that differs by the skill applying it");
      return all[0];
    };
    const fixed = (v: ValueExpr | undefined, none: number, what: string): number => (v === undefined || unused ? none : (same(v) ?? refuse(where, what)));
    const seconds = fixed(def.duration, Infinity, "a duration read from the fight");
    if (seconds !== Infinity && !(seconds >= 0)) refuse(where, `a duration of ${seconds} s`);
    t.int("bfOwner", op);
    t.int("bfEnemy", def.target === "enemy" ? 1 : 0);
    t.int("bfSelf", def.target === "self" ? 1 : 0);
    const all = (1 << nOps) - 1;
    const reach = def.target === "self" ? 1 << op : def.target === "enemy" ? all : team.reduce((m, _b, i) => {
      if (def.recipients === undefined) return m | (1 << i);
      const known = test(def.recipients, { ...staticContext({ ...w, op: i }), owner });
      return known === undefined ? refuse(where, "recipients read from the fight") : known ? m | (1 << i) : m;
    }, 0);
    t.int("bfReach", reach);
    t.int("bfDuration", seconds === Infinity ? M.INF : Math.round(seconds * FPS));
    t.int("bfLayers", Math.round(fixed(def.maxStacks, 0, "layers read from the fight")));
    t.int("bfInstances", def.instances === undefined ? -1 : Math.round(fixed(def.instances, 0, "instances read from the fight")));
    if (def.instances !== undefined && def.maxStacks !== undefined) refuse(where, "layers and instances");
    const p = def.priority;
    t.num("bfPriority", p === undefined || unused ? 0 : !p.skills || p.skills.includes(w.skillId) ? (same(p.value) ?? refuse(where, "a priority read from the fight")) : (p.otherwise ?? 0));
    if (p?.skills && ws.some((x) => (p.skills as readonly string[]).includes(x.skillId)) && ws.some((x) => !(p.skills as readonly string[]).includes(x.skillId))) refuse(where, "a priority that differs by the skill applying it");
    t.int("bfGroup", def.stackGroup === undefined ? -1 : groups.includes(def.stackGroup) ? groups.indexOf(def.stackGroup) : groups.push(def.stackGroup) - 1);
    if (def.stackGroup !== undefined && def.consumedBy) refuse(where, "a stack group a cast uses up");
    t.int("bfShared", def.sharedTimer ? 1 : 0);
    t.int("bfConsumed", (def.consumedBy ?? []).reduce((m, k) => m | (1 << kindOf(k)), 0));
    const every = def.every === undefined ? 0 : Math.round(fixed(def.every, 0, "a tick interval read from the fight") * FPS);
    t.int("bfEvery", every);
    t.int("bfTickNow", def.tickOnApply ? 1 : 0);
    t.int("bfNoLastTick", def.noTickAtEnd ? 1 : 0);
    t.int("bfFreeRuns", def.runsThroughFreeze ? 1 : 0);
    t.int("bfWithCast", def.endsWithCast ? 1 : 0);
    t.int("bfLink", def.link ? 1 : 0);
    t.num("bfRecords", def.records ? (same(def.records.rate) ?? refuse(where, "a recording rate read from the fight")) : 0);
    const snap = trigs.filter((x) => x.op === op && x.def.on.event === "buffTick" && "buff" in x.def.on && x.def.on.buff === def.id).flatMap((x) => x.def.do.flatMap((a) => (a.kind === "hits" ? a.hits.filter((h) => h.atkSnapshot) : [])));
    if (snap.length > 1) refuse(where, "two snapshotted ticks");
    t.int("bfSnapshot", snap[0] ? classOf(op, snap[0].element, snap[0].damageType === "none" ? null : snap[0].damageType, snap[0].damageType) : -1);
    let dynamic = -1;
    const own: Mod[] = [];
    for (const m of def.modifiers) {
      const mapped = m.zone === undefined && m.attr !== undefined ? attrModifier(m.attr, 0, "") : null;
      if (!m.zone && !mapped) continue; // an attribute no simulated number reads (features.ts INERT_ATTRS)
      const known = unused ? 0 : same(m.value);
      if (known === undefined) {
        const v = value(m.value, w);
        if (dynamic >= 0) refuse(where, "two values read from the event");
        dynamic = v;
      }
      const deco = decoMask(m.decorations ?? mapped?.decorations);
      const base = { zone: zoneIndex(m.zone ?? (mapped?.zone as Zone), where), value: known ?? 0, slot: known === undefined, ...((m.skillType ?? mapped?.skillType) ? { skillType: (m.skillType ?? mapped?.skillType) as SkillType } : {}), ...(m.onlyKinds ? { kinds: m.onlyKinds } : {}), ...(deco !== undefined ? { deco } : {}) };
      if (mapped?.staggeredOnly) refuse(where, "a modifier vs Staggered");
      const els = mapped?.element ? [mapped.element] : m.elements;
      if (els) for (const element of els) own.push({ ...base, element });
      else own.push(base);
    }
    t.int("bfValue", dynamic);
    mods.push(own);
  });
  // A Link: ×(1 + its value) on every hit of the cast that used it up.
  team.forEach((_, op) => {
    t.int("bfOwner", op), t.int("bfEnemy", 0), t.int("bfSelf", 1), t.int("bfReach", 1 << op), t.int("bfDuration", M.INF), t.int("bfLayers", 0), t.int("bfInstances", -1), t.num("bfPriority", 0), t.int("bfGroup", -1), t.int("bfShared", 0), t.int("bfConsumed", 0);
    t.int("bfEvery", 0), t.int("bfTickNow", 0), t.int("bfNoLastTick", 0), t.int("bfFreeRuns", 0), t.int("bfWithCast", 0), t.int("bfLink", 0), t.num("bfRecords", 0), t.int("bfSnapshot", -1), t.int("bfValue", 0);
    mods.push([{ zone: M.Z_MULT, value: 0, slot: true }]);
  });
  for (let n = 0; n <= 4; n++) t.num("linkBattle", linkValue("battle", n)), t.num("linkUltimate", linkValue("ultimate", n));
  const members = groups.map((_, g) => (t.i["bfGroup"] as number[]).filter((x) => x === g).length);
  t.int("groupSize", ...members);
  for (let b = 0; b < nBuffs; b++) {
    for (const c of classes) {
      t.int("bc0", t.len("bcZone"));
      if (((t.i["bfReach"] as number[])[b] as number) & (1 << c.op)) for (const m of mods[b] as Mod[]) if (modApplies(m, c)) t.int("bcZone", m.zone), t.num("bcValue", m.value), t.int("bcSlot", m.slot ? 1 : 0);
    }
  }
  t.int("bc0", t.len("bcZone"));
  t.int("bcZone"), t.int("bcSlot"), t.num("bcValue");

  // Classes: the panel's own sums, which no buff changes.
  for (const c of classes) {
    const panel = panelOf(c.op);
    const sums = new Array<number>(M.NZ).fill(0);
    sums[M.Z_MULT] = 1;
    const attrs = new Set([...Object.keys(panel.attrs).map(Number), Attr.CriticalRate, Attr.CriticalDamageIncrease]);
    for (const attr of attrs) {
      const total = panel.attrs[attr]?.total ?? data.attributeDefaults[attr] ?? 0;
      const m = total === 0 ? null : attrModifier(attr, total, "");
      if (m && modApplies({ zone: 0, value: 0, slot: false, ...(m.element ? { element: m.element } : {}), ...(m.skillType ? { skillType: m.skillType } : {}) }, c)) sums[zoneIndex(m.zone, panel.operator)] = (sums[zoneIndex(m.zone, panel.operator)] as number) + total;
    }
    t.int("clOp", c.op);
    t.num("clBase", ...sums);
    const def = ctx.enemy.levels[scenario.target.level - 1]?.[Attr.Def] as number;
    t.num("clDefense", def >= 0 ? 1 / (1 + data.constants.efficiencyOfDEF * def) : 2 - Math.pow(0.99, -def));
    t.num("clResist", 100 - ctx.enemy.resistance[c.element as "fire"]);
  }

  // Listener lists: per event and payload, the triggers that take it, decided by the engine's own matcher.
  const nSkills = skillIds.length;
  const nSources = sources.length;
  const kinds = ["basic", "battle", "combo", "ultimate", "none"] as const;
  const empty: readonly number[] = [];
  let lists = 0;
  const listen = (event: number, payloads: number, make: (payload: number) => BattleEvent | null) => {
    (t.i["listBase"] ??= [])[event] = lists;
    for (let p = 0; p < payloads; p++) {
      const e = make(p);
      t.int("list0", t.len("listeners"));
      const hear = e === null ? empty : trigs.flatMap(({ op, def: x }, i) => {
        const owner = (team[op] as Build).operator;
        if (!eventMatches(x.on, e, owner, {})) return [];
        // `controlled` is the fight's to know: such a trigger is listed for every operator and asks when it happens.
        return x.by === "controlled" ? (causeMatches(x.by, { ...e, controlled: true } as BattleEvent, owner, x.on) ? [i] : []) : causeMatches(x.by, e, owner, x.on) ? [i] : [];
      });
      if (hear.length > 30) refuse("the team", "more than 30 triggers on one event");
      t.int("listeners", ...hear);
      t.int("listFlags", hear.reduce((m, i) => m | (((t.i["trFlags"] as number[])[i] as number) & M.T_BEFORE ? 1 : 2), 0));
    }
    lists += payloads;
  };
  const name = (op: number) => (team[op] as Build).operator;
  const statusEvent = (op: number, event: StatusEvent): BattleEvent => ({ type: "status", frame: 0, operator: name(op), event, fromKind: "none" });
  const perOp = (make: (payload: number, op: number, operator: string) => BattleEvent | null) => (p: number) => make(Math.floor(p / nOps), p % nOps, name(p % nOps));
  const arts = (e: number) => M.ELEMENTS[e] as "fire";
  listen(M.E_HIT, hitNames.length * 2, (p) => (hitEvents[p >> 1] as (typeof hitEvents)[number]).event((p & 1) === 1));
  listen(M.E_CAST, nSkills, (s) => {
    const op = (t.i["skOp"] as number[])[s] as number;
    const kit = kitOf(op).skills[s - ((t.i["opSkills0"] as number[])[op] as number)] as OperatorKit["skills"][number];
    return { type: "cast", frame: 0, operator: name(op), skillId: kit.skillId, kind: kit.kind, finisher: (t.i["skSpec"] as number[])[s] === 8, controlled: false, ...(kit.beside ? { beside: true } : {}) };
  });
  const applied = (b: number): BattleEvent | null => {
    const d = buffDefs[b];
    if (!d) return null;
    const cats = Object.keys(buffReach(d.def)) as BuffCategory[];
    return { type: "buffApplied", frame: 0, operator: name(d.op), buff: d.def.id, categories: cats, recipients: d.def.target === "enemy" ? [] : team.filter((_, i) => ((t.i["bfReach"] as number[])[b] as number) & (1 << i)).map((x) => x.operator), fromKind: "none", ...(d.def.gameBuff ? { gameBuff: d.def.gameBuff } : {}) };
  };
  listen(M.E_BUFF_APPLIED, nBuffs, applied);
  listen(M.E_BUFF_ENDED, nBuffs * 2, (p) => {
    const d = buffDefs[p >> 1];
    return d ? { type: "buffEnded", frame: 0, operator: name(d.op), buff: d.def.id, remaining: 0, ...(p & 1 ? { consumed: true } : {}), ...(d.def.gameBuff ? { gameBuff: d.def.gameBuff } : {}) } : null;
  });
  listen(M.E_BUFF_TICK, nBuffs, (b) => (buffDefs[b] ? { type: "buffTick", frame: 0, operator: name((buffDefs[b] as { op: number }).op), buff: (buffDefs[b] as { def: KitBuff }).def.id } : null));
  listen(M.E_SP, 10 * nSources * nOps, perOp((p, _op, operator) => {
    const source = sources[p % nSources];
    const kn = Math.floor(p / nSources);
    return { type: "sp", frame: 0, operator, amount: 1, kind: kinds[kn >> 1] as SkillType, natural: (kn & 1) === 1, ...(source !== undefined ? { sourceType: source } : {}) };
  }));
  listen(M.E_INFLICTED, 30 * nOps, perOp((p, op, operator) => statusEvent(op, { kind: "inflicted", frame: 0, operator, element: arts(Math.floor(p / 5)), stacks: p % 5 })));
  listen(M.E_BURST, 6 * nOps, perOp((p, op, operator) => statusEvent(op, { kind: "burst", frame: 0, operator, element: arts(p) })));
  listen(M.E_BURST_APPLIED, 6 * nOps, perOp((p, op, operator) => statusEvent(op, { kind: "burstApplied", frame: 0, operator, element: arts(p) })));
  const reactionElement = ["fire", "pulse", "cryst", "natural"] as const;
  listen(M.E_REACTION, 28 * nOps, perOp((p, op, operator) => {
    const s = Math.floor(p / 7);
    const consumed = (p % 7) - 1;
    return statusEvent(op, { kind: "reaction", frame: 0, operator, status: M.STATUSES[s] as "combustion", element: reactionElement[s] as "fire", level: 1, consumed: consumed < 0 ? null : arts(consumed), initialHit: consumed >= 0 });
  }));
  listen(M.E_CONSUMED, 6 * nOps, perOp((p, op, operator) => statusEvent(op, { kind: "consumed", frame: 0, operator, element: arts(p), stacks: 1 })));
  listen(M.E_VULNERABLE, 25 * nOps, perOp((p, op, operator) => statusEvent(op, { kind: "vulnerable", frame: 0, operator, stacks: Math.floor(p / 5), before: p % 5 })));
  listen(M.E_PHYSICAL, 8 * nOps, perOp((p, op, operator) => statusEvent(op, { kind: "physical", frame: 0, operator, status: M.PHYSICALS[p >> 1] as "lift", level: 1, forced: (p & 1) === 1 })));
  listen(M.E_CONTROL, Math.max(1, controls.length) * nOps, perOp((p, op, operator) => (controls[p] === undefined ? null : statusEvent(op, { kind: "control", frame: 0, operator, status: controls[p] as string, frames: 1, freezes: false }))));
  listen(M.E_SHATTER, nOps, perOp((_p, op, operator) => statusEvent(op, { kind: "shatter", frame: 0, operator, level: 1 })));
  listen(M.E_COMBUSTION_TICK, nOps, perOp((_p, op, operator) => statusEvent(op, { kind: "combustionTick", frame: 0, operator, level: 1 })));
  listen(M.E_STAGGER_NODE, nOps, perOp((_p, _op, operator) => ({ type: "staggerNode", frame: 0, operator, node: 0 })));
  listen(M.E_STAGGERED, nOps, perOp((_p, _op, operator) => ({ type: "staggered", frame: 0, operator })));
  listen(M.E_ATTACKED, 6 * nOps, perOp((p, _op, operator) => ({ type: "attacked", frame: 0, operator, element: M.ELEMENTS[p] as "fire", controlled: false })));
  listen(M.E_CHARGE, nOps, perOp((_p, _op, operator) => ({ type: "enemyCharge", frame: 0, operator })));
  t.int("list0", t.len("listeners"));
  t.int("listeners");

  // The buff a window lasts with, for a buff's end to close it.
  const holds = new Array<number>(nBuffs).fill(0);
  (t.i["acKind"] ?? []).forEach((k, a) => {
    if (k !== M.A_OPEN_COMBO) return;
    const b = (t.i["acC"] as number[])[a] as number;
    if (b >= 0) holds[b] = (holds[b] as number) | ((t.i["acA"] as number[])[a] as number);
  });
  t.int("bfWindows", ...holds);

  // The enemy and the fight.
  const seed = scenario.options.seed ?? 1;
  const typical = typicalActionsOf(ctx);
  t.int("attacks", ...attackRows(typical.attack));
  t.int("charges", ...attackRows(typical.charge));
  if (enemyAttacksOf(ctx.enemy).target !== "team") refuse(ctx.enemy.id, "attacks on the controlled operator alone");
  const breakHold = 14;
  const zero = scales(new Array<number>(breakHold).fill(0));
  const g = (name2: string, v: number) => t.int(name2, v);
  g("nOps", nOps), g("nSkills", nSkills), g("nHits", hitNames.length), g("nBuffs", nBuffs), g("nTrigs", trigs.length), g("nClasses", classes.length), g("nWindows", nWindows), g("nGroups", groups.length), g("nSources", nSources), g("nControls", controls.length);
  g("linkDef", linkDef), g("controlled", controlled), g("duration", scenario.durationFrames), g("teammates", scenario.options.teammateAttacks ? 1 : 0), g("teamPause", teammatePauseFrames(ctx)), g("staggerFrames", staggerFrames(ctx)), g("breakHold", breakHold), g("breakScale", zero), g("seed", seed | 0);
  g("beforeDamage", ctx.beforeDamage ? 1 : 0);
  for (const s of M.STATUSES) t.int("statusFrames", ...STATUS_FRAMES[s]);
  if (ARTS_ELEMENTS.some((e) => !(ctx.burstDelayFrames[e] > 0))) refuse("the data", "an Arts Burst without a delay");
  t.int("burstDelay", ...M.ELEMENTS.map((e) => ctx.burstDelayFrames[e as "fire"] ?? 0));
  t.num("maxPoise", maxPoise(ctx));
  t.num("poiseTaken", enemyAttr(ctx, Attr.PoiseDamageTakenScalar));
  t.num("staggerMult", 1 + data.constants.staggerDamageTaken);
  t.num("poiseNodes", ...ctx.enemy.staggerNodes.map((n) => n * maxPoise(ctx)));
  t.num("spMax", SP.max), t.num("spStart", SP.start), t.num("spRate", SP.perSecond), t.int("spPause", SP.pauseAfterSpendFrames), t.num("spEnergy", ENERGY.perNaturalSp);

  for (const k of ["jmAt", "jmTo", "jmIf", "ends", "wnFrom", "wnTo", "wnSkills", "cnFrom", "cnTo", "cnFinisher", "chSkill", "chFrom", "chUntil", "chEnd", "teFrame", "teDetached", "code", "combos", "slowFrom", "slowScale", "slowLen", "acKind", "acIf", "acA", "acB", "acC", "acValue", "attacks", "charges", "groupSize", "ownWindowSkill"]) t.i[k] ??= [];
  for (const k of ["teRatio", "consts"]) t.f[k] ??= [];
  return {
    i: Object.fromEntries(Object.entries(t.i).map(([k, v]) => [k, Int32Array.from(v)])),
    f: Object.fromEntries(Object.entries(t.f).map(([k, v]) => [k, Float64Array.from(v)])),
    names: { ops: team.map((b) => b.operator), skills: skillIds, hits: hitNames, buffs: buffIds, trigs: trigs.map((x) => ({ owner: name(x.op), id: x.def.id })) },
  };
}
