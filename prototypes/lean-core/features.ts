// What the kit compiler supports. One walk over a compiled kit (the engine's OperatorKit) names every feature the lean core
// doesn't run, with the place that uses it; compile.ts refuses a team with one (loudly, never by leaving it out), and
// run.ts's `census` counts them over every kit: the size of a migration.
import type { EquipmentKit, KitHit, KitTrigger, OperatorKit, Predicate, SkillTiming, TriggerAction, ValueExpr } from "@efsim/engine";
import { attrFeedsZone } from "../../packages/engine/src/effects.ts";

/** A kit feature the lean core lacks: which, and where the kit uses it. */
export interface Gap {
  readonly feature: string;
  readonly where: string;
}

/** Fields that are notes, labels, or read only by the log check or the HUD: nothing a simulation runs. */
const DESCRIBING = new Set(["note", "label", "events", "loggedAs", "visible", "ticksLoggedAs", "ticksShownByHits", "cooldownFrom", "loggedCastEvent", "latestFrame", "ownHeld", "travels", "reading", "gameBuff", "endFollowsTick", "childOf", "targetCheck", "dataOverride"]);

const HIT = new Set(["id", "scale", "count", "frames", "framesEvery", "damageType", "element", "applies", "atkSnapshot", "finalStrike", "dive", "factor", "extraScale", "scaleValue", "buffs", "energy", "sp", "spKind", "spBeforeDamage", "poise", "poiseControlledOnly", "detached", "launch", "world", "fixedDamage", "heals"]);
const BUFF = new Set(["id", "target", "duration", "maxStacks", "sharedTimer", "link", "recipients", "consumedBy", "every", "tickOnApply", "noTickAtEnd", "runsThroughFreeze", "endsWithCast", "records", "stackGroup", "instances", "priority", "categories", "modifiers"]);
const MODIFIER = new Set(["zone", "attr", "value", "elements", "skillType", "onlyKinds", "decorations"]);
const TRIGGER = new Set(["id", "on", "by", "if", "beforeDamage", "delay", "afterHits", "detached", "launch", "awaited", "skill", "do"]);
const SKILL = new Set(["skillId", "kind", "teamEnergy", "jumps", "available", "beside", "chainStep", "hits", "comboWindow", "followUpOnly", "noDodge", "pressRing"]);
const EVENTS = new Set(["hit", "cast", "buffApplied", "buffEnded", "buffTick", "sp", "reaction", "inflictionConsumed", "inflictionApplied", "burst", "physicalStatus", "vulnerable", "shatter", "control", "staggered", "staggerNode", "fightStart", "attacked", "enemyCharge", "targetDeath", "linkGained", "heal", "pickup", "perfectDodge", "statusConsumed"]);
/** Events a simulated fight without the action that makes them never sees: a trigger on one is dead code, not a gap. */
export const NEVER = new Set(["targetDeath", "pickup", "perfectDodge", "statusConsumed", "linkGained"]);
const ACTIONS: Readonly<Record<string, ReadonlySet<string>>> = {
  openCombo: new Set(["skills", "whileBuff", "seconds"]),
  buff: new Set(["buff"]),
  endBuff: new Set(["buff", "layers"]),
  cooldown: new Set(["who", "skills", "seconds", "fraction", "set", "setFraction"]),
  hits: new Set(["hits", "now"]),
  sp: new Set(["value", "spKind"]),
  judgeJump: new Set(["skill", "at"]),
  extendBuff: new Set(["buff", "seconds"]),
  apply: new Set(["applies"]),
  energy: new Set(["value", "percentOfMax", "ignoreEfficiency", "ignoreBlock"]),
  heal: new Set(["target", "healKind"]),
  timeDilation: new Set(["skill", "frame", "scales", "operator", "target"]),
};
const PREDICATES = new Set(["all", "any", "not", "attrAtLeast", "potentialAtLeast", "talentAtLeast", "teamSlotElement", "enemyInfliction", "enemyStatus", "enemyPhysical", "enemyVulnerable", "enemyStaggered", "enemyHpBelow", "buffActive", "buffLayers", "consumedAtLeast", "controlled", "enemyBuff", "operatorElement", "operatorProfession", "isOwner", "sameElementAsOwner", "enemySuperArmor", "enemyRank"]);
const VALUES = new Set(["key", "sum", "product", "min", "max", "attr", "consumed", "eventCount", "eventRemaining", "eventRecorded", "talent", "targetsHit", "buffLayers", "enemyVulnerableStacks", "enemyInflictionStacks", "if", "floor", "div"]);
/** Attributes a buff may carry that no simulated number reads (Haste, and the wearer's own defence). */
const INERT_ATTRS = new Set([92, 62, 63]);

class Walk {
  readonly gaps: Gap[] = [];
  private readonly buffAttrs: ReadonlySet<number>;
  constructor(kit: Pick<OperatorKit, "buffs">) {
    this.buffAttrs = new Set(kit.buffs.flatMap((b) => b.modifiers.flatMap((m) => (m.attr !== undefined && m.zone === undefined ? [m.attr] : []))));
  }
  add(feature: string, where: string): void {
    this.gaps.push({ feature, where });
  }
  keys(o: object, allowed: ReadonlySet<string>, what: string, where: string): void {
    for (const [k, v] of Object.entries(o)) if (v !== undefined && !allowed.has(k) && !DESCRIBING.has(k)) this.add(`${what}.${k}`, where);
  }
  predicate(p: Predicate | undefined, where: string): void {
    if (p === undefined) return;
    for (const [k, v] of Object.entries(p)) {
      if (k === "minStacks" || k === "atLeast" || k === "below") {
        if (typeof v === "object") this.value(v as ValueExpr, where);
        continue;
      }
      if (!PREDICATES.has(k)) this.add(`condition ${k}`, where);
      else if (k === "all" || k === "any") (v as Predicate[]).forEach((x) => this.predicate(x, where));
      else if (k === "not") this.predicate(v as Predicate, where);
    }
  }
  value(v: ValueExpr | undefined, where: string): void {
    if (v === undefined || typeof v !== "object") return;
    for (const [k, x] of Object.entries(v)) {
      if (k === "skill" || k === "then" || k === "else") {
        if (k !== "skill") this.value(x as ValueExpr, where);
        continue;
      }
      if (!VALUES.has(k)) this.add(`value ${k}`, where);
      else if (k === "if") this.predicate(x as unknown as Predicate, where);
      else if (Array.isArray(x)) (x as ValueExpr[]).forEach((y) => this.value(y, where));
      else if (k === "floor") this.value(x as ValueExpr, where);
      else if (k === "attr" && this.buffAttrs.has(x as unknown as number)) this.add("value attr of a buffed attribute", where);
    }
  }
  hit(h: KitHit, where: string): void {
    this.keys(h, HIT, "hit", where);
    if (h.world && h.launch !== undefined) this.add("hit.world with launch", where);
    for (const x of [h.count, h.scaleValue, h.energy, h.sp, h.poise, h.fixedDamage]) this.value(x, where);
    for (const x of h.extraScale ?? []) this.value(x.value, where), this.predicate(x.if, where);
    for (const b of h.buffs ?? []) this.keys(b, new Set(["buff", "if", "beforeDamage"]), "hit buff", where), this.predicate(b.if, where);
    for (const a of h.applies ?? []) this.application(a, where);
    if (h.applies?.some((a) => a.kind === "infliction") && h.applies.some((a) => a.kind === "physicalStatus")) this.add("a hit applying an infliction and a physical status", where);
  }
  application(a: NonNullable<KitHit["applies"]>[number], where: string): void {
    this.predicate(a.if, where);
    if (a.afterDamage) this.add("application afterDamage", where);
    if (a.kind === "infliction") {
      if (a.element !== "fire" && a.element !== "cryst") this.add(`infliction of ${a.element}`, where);
    } else if (a.kind === "physicalStatus") {
      if (a.status !== "lift") this.add(`physical status ${a.status}`, where);
      if (a.multiplierKey ?? a.scaleKey) this.add("physical status multiplier", where);
    } else if (a.kind !== "control" && a.kind !== "vulnerable" && a.kind !== "consumeInfliction") this.add(`application ${a.kind}`, where);
    else if (a.kind === "consumeInfliction" && a.stacks !== undefined) this.add("consumeInfliction.stacks", where);
  }
  action(a: TriggerAction, where: string): void {
    if (a.off) return;
    this.predicate(a.if, where);
    const allowed = ACTIONS[a.kind];
    if (!allowed) return this.add(`action ${a.kind}`, where);
    this.keys(a, new Set([...allowed, "kind", "if", "off"]), `action ${a.kind}`, where);
    if (a.kind === "timeDilation" && a.target) this.add("a hit-stop on the target", where);
    if (a.kind === "hits") a.hits.forEach((h) => this.hit(h, `${where} hit ${h.id}`));
    if (a.kind === "apply") a.applies.forEach((x) => (x.kind === "control" ? this.application(x, where) : this.add(`action apply ${x.kind}`, where)));
    for (const k of ["value", "seconds", "fraction", "set", "setFraction"] as const) if (k in a) this.value((a as unknown as Record<string, ValueExpr>)[k], where);
  }
  trigger(t: KitTrigger, where: string): void {
    if (NEVER.has(t.on.event)) return;
    this.keys(t, TRIGGER, "trigger", where);
    if (!EVENTS.has(t.on.event)) this.add(`event ${t.on.event}`, where);
    if ("fromKinds" in t.on && t.on.fromKinds) this.add("event fromKinds", where);
    if (t.on.event === "heal" || t.on.event === "fightStart") this.add(`event ${t.on.event}`, where);
    if (t.delay !== undefined && t.on.event !== "cast") this.add("a delay on an event that isn't a cast", where);
    this.predicate(t.if, where);
    t.do.forEach((a) => this.action(a, where));
  }
}

/** Every feature of a kit the lean core lacks, in the kit's order; empty where it can run it. */
export function kitGaps(kit: OperatorKit | EquipmentKit): Gap[] {
  const w = new Walk(kit);
  const id = "operator" in kit ? kit.operator : kit.id;
  for (const s of kit.stacks) w.add("kit stacks", `${id} stack ${s.id}`);
  if ("statusTweaks" in kit && kit.statusTweaks?.length) w.add("status tweaks", id);
  for (const b of kit.buffs) {
    const where = `${id} buff ${b.id}`;
    w.keys(b, BUFF, "buff", where);
    w.predicate(b.recipients, where);
    for (const v of [b.duration, b.maxStacks, b.every, b.instances, b.priority?.value, b.records?.rate]) w.value(v, where);
    for (const m of b.modifiers) {
      w.keys(m, MODIFIER, "modifier", where);
      w.value(m.value, where);
      if (m.zone === "attribute") w.add("modifier zone attribute", where);
      if (m.zone === undefined && m.attr !== undefined && !attrFeedsZone(m.attr) && !INERT_ATTRS.has(m.attr)) w.add(`buff on attribute ${m.attr}`, where);
    }
  }
  for (const t of kit.triggers) w.trigger(t, `${id} trigger ${t.id}`);
  if ("skills" in kit) {
    for (const s of kit.skills) {
      const where = `${id} skill ${s.skillId}`;
      w.keys(s, SKILL, "skill", where);
      w.predicate(s.available, where);
      if (s.beside !== undefined && s.beside !== true) w.add("skill beside with a condition", where);
      for (const j of s.jumps ?? []) w.predicate(j.if, where);
      for (const e of s.teamEnergy ?? []) if (e.if) w.add("team energy with a condition", where);
      s.hits.forEach((h) => w.hit(h, `${where} hit ${h.id}`));
    }
  }
  return w.gaps;
}

/** What a skill's timing holds that the lean core lacks. */
export function timingGaps(skillId: string, t: SkillTiming): Gap[] {
  const out: Gap[] = [];
  if (t.resets?.length) out.push({ feature: "timing resets (a dilation back to 1)", where: skillId });
  if (t.recasts?.length) out.push({ feature: "timing recasts", where: skillId });
  if (t.windows.some((w) => w.conditional)) out.push({ feature: "a conditional skill window", where: skillId });
  return out;
}
