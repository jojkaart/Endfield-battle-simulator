// Conditions and values of a kit, as the core reads them. What the engine's own `test` and `evaluate` can answer from the
// build alone is answered here; only what the fight changes is left for the core (packages/lean/core/src/conditions.rs).
import { FPS, buffReach, evalContext, evaluate, test, type EvalContext, type KitBuff, type Predicate, type TriggerOn, type ValueExpr, timingOf, type AttrType } from "@efsim/engine";
import { zoneOf } from "./classes.ts";
import type { OwnedBuff, Team } from "./team.ts";

/** A condition the core judges; null: it always holds. */
export type Condition = object | "breached" | "staggered" | null;
/** One that never holds: whoever finds it leaves out what waits for it. */
export const NEVER: Condition = { any: [] };
/** A value the core works out (model.rs Value). */
export type Value = { readonly fixed: number } | object | EventNumber | "vulnerableStacks";

/** Something is at least so much. */
export function enough(value: Value, number: number): object {
  return { atLeast: { value, number } };
}

/** The event's count, the infliction stacks the hit used up, the damage the ended buff recorded, the frames it had left. */
export type EventNumber = "count" | "consumed" | "recorded" | "unused";

/** The numbers a trigger can read of its event. */
export function numbersOf(on: TriggerOn): readonly EventNumber[] {
  if (on.event === "linkGained") return [];
  return on.event === "buffEnded" ? ["count", "recorded", "unused"] : ["count"];
}

/** What a value of a hit can read of the hit itself: one of a skill's knows its combo window's count. */
export const NUMBERS_OF_A_HIT: { readonly ofSkill: readonly EventNumber[]; readonly ofTrigger: readonly EventNumber[] } = {
  ofSkill: ["count", "consumed"],
  ofTrigger: ["consumed"],
};

/** The conditions and values the core works out, by the field that names each, with its other fields. */
const FIELDS: Readonly<Record<string, readonly string[]>> = {
  all: [],
  any: [],
  attr: [],
  buffActive: [],
  buffLayers: ["atLeast", "below"],
  consumed: [],
  consumedAtLeast: [],
  controlled: [],
  currentAction: [],
  enemyBuff: [],
  enemyControl: [],
  enemyInfliction: ["minStacks"],
  enemyInflictionStacks: [],
  enemyModifier: [],
  enemyPhysical: [],
  enemyRank: [],
  enemyStaggered: [],
  enemyStatus: [],
  enemyVulnerable: [],
  enemyVulnerableStacks: [],
  eventCount: [],
  eventOperator: [],
  eventRecorded: [],
  eventRemaining: [],
  if: ["then", "else"],
  max: [],
  min: [],
  not: [],
  operatorBuff: [],
  operatorModifier: [],
  product: [],
  stack: ["atLeast", "below"],
  stackCount: [],
  sum: [],
};

/** The numbers a build alone doesn't have, by the field that names each. */
const NUMBERS_OF_A_FIGHT: ReadonlySet<string> = new Set(["buffLayers", "consumed", "enemyInflictionStacks", "enemyVulnerableStacks", "eventCount", "eventRecorded", "eventRemaining", "stackCount"]);

/** What an expression is read for. */
export interface Reader {
  readonly operator: number;
  /** The skill whose numbers a bare key names. */
  readonly skillId: string;
  /** The place in the kit, for a refusal. */
  readonly where: string;
  /** The core may read the fight's state for it; false: only its event's numbers. */
  readonly readsFight: boolean;
  /** The numbers its event has (model.rs Value); the core would read any other as 0. */
  readonly event: readonly EventNumber[];
  /** An attribute with what buffs give it, where the core may read that; without it one a buff changes is refused. */
  readonly attribute?: (attribute: AttrType) => Value;
}

export function isFixed(value: Value): value is { readonly fixed: number } {
  return typeof value === "object" && "fixed" in value;
}

/** A value times a number the build fixes. */
export function times(value: Value, factor: number): Value {
  return productOf([value, { fixed: factor }]);
}

/** A sum or product with what the build fixes of it worked out. */
export function sumOf(parts: readonly Value[]): Value {
  const [fixed, read] = apart(parts);
  const sum = fixed.reduce((all, x) => all + x, 0);
  return oneOf(sum === 0 && read.length > 0 ? read : [...read, { fixed: sum }], "sum");
}

export function productOf(parts: readonly Value[]): Value {
  const [fixed, read] = apart(parts);
  const product = fixed.reduce((all, x) => all * x, 1);
  if (product === 0) return { fixed: 0 };
  return oneOf(product === 1 && read.length > 0 ? read : [...read, { fixed: product }], "product");
}

function apart(parts: readonly Value[]): [readonly number[], readonly Value[]] {
  return [parts.filter(isFixed).map((part) => part.fixed), parts.filter((part) => !isFixed(part))];
}

/** Something is at least so much, less than so much, or both. */
function inRange({ atLeast, below }: { readonly atLeast?: number | undefined; readonly below?: number | undefined }, value: Value): object {
  const parts = [...(atLeast === undefined ? [] : [enough(value, atLeast)]), ...(below === undefined ? [] : [{ not: enough(value, below) }])];
  return parts.length === 1 ? (parts[0] as object) : { all: parts };
}

function oneOf(parts: readonly Value[], how: "sum" | "product"): Value {
  return parts.length === 1 ? (parts[0] as Value) : { [how]: parts };
}

function isBuff(wanted: Extract<Predicate, { readonly operatorBuff: unknown }>["operatorBuff"]): (buff: KitBuff) => boolean {
  if (typeof wanted === "string") return (buff) => buff.gameBuff === wanted;
  return (buff) => wanted.categories.some((category) => category in buffReach(buff));
}

function hasModifier({ zone, element }: Extract<Predicate, { readonly operatorModifier: unknown }>["operatorModifier"]): (buff: KitBuff) => boolean {
  return ({ modifiers }) =>
    modifiers.map(zoneOf).some((of) => of.zone === zone && (element === undefined || of.elements === undefined || of.elements.includes(element)));
}

export class Expressions {
  private readonly team: Team;
  /** Per operator, the panel attributes a buff of theirs or a teammate's may change: a value of one isn't the build's alone. */
  private readonly buffed: readonly ReadonlySet<number>[];
  /** By operator, then skill: a build's context is the same for every value. */
  private readonly contexts: readonly Map<string, EvalContext>[];

  constructor(team: Team) {
    this.team = team;
    this.contexts = team.builds.map(() => new Map());
    this.buffed = team.kits.map((_, operator) => {
      const theirs = team.buffs.filter((buff) => buff.operator === operator || buff.part.target === "team");
      return new Set(theirs.flatMap(({ part }) => part.modifiers.flatMap((m) => (m.zone === undefined && m.attr !== undefined ? [m.attr] : []))));
    });
  }

  /** What a build alone says about its kit: the engine's context without a fight. */
  private context({ operator, skillId }: Reader): EvalContext {
    const known = this.contexts[operator]?.get(skillId) ?? this.newContext(operator, skillId);
    this.contexts[operator]?.set(skillId, known);
    return known;
  }

  private newContext(operator: number, skillId: string): EvalContext {
    const { ctx, data, builds } = this.team;
    const { rank, superArmor } = ctx.enemy;
    return evalContext(data, this.team.build(operator), this.team.panel(operator), skillId, {
      team: builds,
      ...(this.team.takingControl.length === 0 ? { controlled: this.team.id(this.team.controlled) } : {}),
      enemyHp: 1,
      ...(rank !== undefined ? { enemyRank: rank } : {}),
      ...(superArmor && superArmor.initial === superArmor.staggered ? { enemySuperArmor: superArmor.initial } : {}),
    });
  }

  /** A value the build fixes, or undefined. */
  fixed(value: ValueExpr, reader: Reader): number | undefined {
    if (typeof value === "number") return value;
    if (this.readsBuffed(value, reader.operator)) {
      if (reader.attribute) return undefined;
      this.team.gaps.lack(reader.where, "a value of an attribute a buff changes");
    }
    const context = this.context(reader);
    return this.isOfTheFight(value, context) ? undefined : evaluate(value, context);
  }

  /** Whether it needs a number only a fight has: `evaluate` would throw. */
  private isOfTheFight(value: unknown, context: EvalContext): boolean {
    if (typeof value !== "object" || value === null) return false;
    if ("if" in value) {
      const { if: when, then, else: otherwise } = value as Extract<ValueExpr, { readonly if: Predicate }>;
      const holds = test(when, context);
      return holds === undefined || this.isOfTheFight(holds ? then : otherwise, context);
    }
    return Object.entries(value).some(([field, part]) => NUMBERS_OF_A_FIGHT.has(field) || this.isOfTheFight(part, context));
  }

  /** The same where the core knows no other: `what` names it in the refusal. */
  mustBeFixed(value: ValueExpr, reader: Reader, what: string): number {
    const known = this.fixed(value, reader);
    if (known === undefined) this.team.gaps.lack(reader.where, `${what} the fight changes`);
    return known ?? 0;
  }

  private readsBuffed(value: unknown, operator: number): boolean {
    if (typeof value !== "object" || value === null) return false;
    const { attr } = value as { readonly attr?: number };
    return (attr !== undefined && this.buffed[operator]?.has(attr)) || Object.values(value).some((part) => this.readsBuffed(part, operator));
  }

  condition(predicate: Predicate | undefined, reader: Reader): Condition {
    if (predicate === undefined) return null;
    const known = test(predicate, this.context(reader));
    if (known !== undefined) return known ? null : NEVER;
    this.checkFields(predicate, reader, "condition");
    if ("all" in predicate) return { all: predicate.all.map((part) => this.condition(part, reader)).filter((part) => part !== null) };
    if ("any" in predicate) return { any: predicate.any.map((part) => this.condition(part, reader)) };
    if ("not" in predicate) return { not: this.condition(predicate.not, reader) };
    if ("consumedAtLeast" in predicate && reader.event.includes("consumed")) return enough("consumed", predicate.consumedAtLeast);
    if (!reader.readsFight) return this.lackCondition(predicate, reader, " read as the event happens");
    return this.fightCondition(predicate, reader);
  }

  private fightCondition(predicate: Predicate, reader: Reader): Condition {
    const { team } = this;
    if ("buffActive" in predicate) return { anyBuff: [team.buff(reader.operator, predicate.buffActive)] };
    if ("buffLayers" in predicate) {
      const { buffLayers, atLeast, below } = predicate;
      const many = (value: ValueExpr | undefined) => (value === undefined ? undefined : this.mustBeFixed(value, reader, "a number of layers"));
      return inRange({ atLeast: many(atLeast), below: many(below) }, { layers: team.buff(reader.operator, buffLayers) });
    }
    if ("controlled" in predicate) return { controlled: reader.operator };
    if ("currentAction" in predicate) return this.playing(predicate.currentAction, reader);
    if ("stack" in predicate) return inRange(predicate, { stack: team.stack(reader.operator, predicate.stack) });
    if ("enemyBuff" in predicate) return this.anyDebuff((buff) => buff.gameBuff === predicate.enemyBuff);
    if ("enemyModifier" in predicate) return this.anyDebuff(hasModifier(predicate.enemyModifier));
    if ("eventOperator" in predicate) {
      const of = (operator: number) => this.condition(predicate.eventOperator, { ...reader, operator }) ?? { all: [] };
      return { eventOperator: team.builds.map((_, operator) => of(operator)) };
    }
    if ("operatorBuff" in predicate || "operatorModifier" in predicate) {
      const has = "operatorBuff" in predicate ? isBuff(predicate.operatorBuff) : hasModifier(predicate.operatorModifier);
      return { anyBuff: team.buffs.flatMap((buff, i) => (buff.part.target !== "enemy" && has(buff.part) && this.reaches(buff, reader.operator) ? [i] : [])) };
    }
    if ("enemyStatus" in predicate) return { reaction: { reaction: predicate.enemyStatus, atLeast: 1 } };
    if ("enemyPhysical" in predicate && predicate.enemyPhysical === "breach") return "breached";
    // Only where the tables name no rank of it: the engine takes it as not met.
    if ("enemyRank" in predicate) return NEVER;
    if ("enemyStaggered" in predicate) return "staggered";
    if ("enemyControl" in predicate) return { anyBuff: [team.buffOfControl(predicate.enemyControl) as number] };
    if ("enemyVulnerable" in predicate) return enough("vulnerableStacks", predicate.enemyVulnerable);
    if ("enemyInfliction" in predicate) return enough({ inflictionStacks: predicate.enemyInfliction }, predicate.minStacks ?? 1);
    return this.lackCondition(predicate, reader);
  }

  private playing({ kinds, beforeExclusive, ...rest }: Extract<Predicate, { readonly currentAction: unknown }>["currentAction"], { operator, where }: Reader): Condition {
    const { team } = this;
    team.gaps.rest(rest, "condition currentAction", where);
    const before = team.skillsOf(operator, (skill) => kinds.includes(skill.kind)).map((skill) => {
      const { durationFrames, exclusiveFrames } = timingOf(team.ctx, team.skills[skill]?.part.skillId as string);
      return [skill, beforeExclusive ? Math.min(exclusiveFrames, durationFrames) : durationFrames];
    });
    return { playing: { operator, before } };
  }

  /** Whether a buff that isn't on the enemy is on an operator. */
  reaches({ operator: owner, part: { id, target, recipients }, only }: OwnedBuff, operator: number): boolean {
    if (target === "self") return operator === owner;
    if (only !== undefined && operator !== only) return false;
    if (recipients === undefined) return true;
    const where = `${this.team.id(owner)} buff ${id}`;
    const known = test(recipients, { ...this.context({ operator, skillId: "", where, readsFight: false, event: [] }), owner: this.team.id(owner) });
    this.team.gaps.lackIf(known === undefined, where, "recipients the fight changes");
    return known === true;
  }

  private anyDebuff(is: (buff: KitBuff) => boolean): Condition {
    return { anyBuff: this.team.buffs.flatMap(({ part }, number) => (part.target === "enemy" && is(part) ? [number] : [])) };
  }

  private checkFields(expression: object, reader: Reader, what: "condition" | "value"): void {
    const name = Object.keys(expression).find((field) => field in FIELDS);
    // One the core doesn't know is refused as a whole.
    if (name === undefined) return;
    const { [name]: _named, ...others } = expression as Record<string, unknown>;
    for (const field of Object.keys(others)) this.team.gaps.lackIf(!FIELDS[name]?.includes(field), reader.where, `${what} ${name}.${field}`);
  }

  private lackCondition(predicate: Predicate, reader: Reader, when = ""): Condition {
    this.team.gaps.lack(reader.where, `condition ${Object.keys(predicate)[0]}${when}`);
    return NEVER;
  }

  value(value: ValueExpr, reader: Reader): Value {
    const known = this.fixed(value, reader);
    if (known !== undefined) return { fixed: known };
    if (typeof value === "object") {
      this.checkFields(value, reader, "value");
      if ("sum" in value) return sumOf(value.sum.map((part) => this.value(part, reader)));
      if ("product" in value) return productOf(value.product.map((part) => this.value(part, reader)));
      if ("min" in value) return { min: value.min.map((part) => this.value(part, reader)) };
      if ("max" in value) return { max: value.max.map((part) => this.value(part, reader)) };
      if ("if" in value) return this.either(value, reader);
      if ("attr" in value && reader.attribute) return reader.attribute(value.attr);
      const number: EventNumber | null = "consumed" in value ? "consumed" : "eventCount" in value ? "count" : "eventRecorded" in value ? "recorded" : "eventRemaining" in value ? "unused" : null;
      if (number && reader.event.includes(number)) return number === "unused" ? times(number, 1 / FPS) : number;
      if (reader.readsFight) {
        if ("stackCount" in value) return { stack: this.team.stack(reader.operator, value.stackCount) };
        if ("buffLayers" in value) return { layers: this.team.buff(reader.operator, value.buffLayers) };
        if ("enemyInflictionStacks" in value) return { inflictionStacks: value.enemyInflictionStacks };
        if ("enemyVulnerableStacks" in value) return "vulnerableStacks";
      }
    }
    this.team.gaps.lack(reader.where, `value ${typeof value === "object" ? Object.keys(value)[0] : value}`);
    return { fixed: 0 };
  }

  private either({ if: when, then, else: otherwise }: Extract<ValueExpr, { readonly if: Predicate }>, reader: Reader): Value {
    const condition = this.condition(when, reader);
    if (condition === null) return this.value(then, reader);
    if (condition === NEVER) return this.value(otherwise ?? 0, reader);
    return { if: { condition, then: this.value(then, reader), otherwise: this.value(otherwise ?? 0, reader) } };
  }
}
