// Conditions and values of a kit, as the core reads them. What the engine's own `test` and `evaluate` can answer from the
// build alone is answered here; only what the fight changes is left for the core (packages/lean/core/src/conditions.rs).
import { FPS, NeedsSituation, buffReach, evalContext, evaluate, test, type EvalContext, type KitBuff, type Predicate, type TriggerOn, type ValueExpr, timingOf, type AttrType } from "@efsim/engine";
import { zoneOf } from "./classes.ts";
import { clockOf, type OwnedBuff, type Team } from "./team.ts";

/** A condition the core judges; null: it always holds. */
export type Condition = object | "never" | "breached" | "staggered" | null;
/** A value the core works out (model.rs Value). */
export type Value = { readonly fixed: number } | object | EventNumber | "vulnerableStacks";

/** The event's count, the infliction stacks the hit used up, the damage the ended buff recorded. */
export type EventNumber = "count" | "consumed" | "recorded";

/** The numbers a trigger can read of its event. */
export function numbersOf(on: TriggerOn): readonly EventNumber[] {
  if (on.event === "linkGained") return [];
  return on.event === "buffEnded" ? ["count", "recorded"] : ["count"];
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
  buffActive: [],
  buffLayers: ["atLeast", "below"],
  consumed: [],
  consumedAtLeast: [],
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
  /** The buff whose end the event is. */
  readonly ended?: string | undefined;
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

/** At least so much of something, less than so much, or both. */
export function inRange({ atLeast, below }: { readonly atLeast?: number | undefined; readonly below?: number | undefined }, enough: (amount: number) => object): object {
  const parts = [...(atLeast === undefined ? [] : [enough(atLeast)]), ...(below === undefined ? [] : [{ not: enough(below) }])];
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

  constructor(team: Team) {
    this.team = team;
    this.buffed = team.kits.map((_, operator) => {
      const theirs = team.buffs.filter((buff) => buff.operator === operator || buff.part.target === "team");
      return new Set(theirs.flatMap(({ part }) => part.modifiers.flatMap((m) => (m.zone === undefined && m.attr !== undefined ? [m.attr] : []))));
    });
  }

  /** What a build alone says about its kit: the engine's context without a fight. */
  context(reader: Reader): EvalContext {
    const { ctx, data, builds } = this.team;
    const { rank, superArmor } = ctx.enemy;
    return evalContext(data, this.team.build(reader.operator), this.team.panel(reader.operator), reader.skillId, {
      team: builds,
      ...(this.team.takingControl.length === 0 ? { controlled: this.team.id(this.team.controlled) } : {}),
      enemyHp: 1,
      ...(rank !== undefined ? { enemyRank: rank } : {}),
      ...(superArmor && superArmor.initial === superArmor.staggered ? { enemySuperArmor: superArmor.initial } : {}),
    });
  }

  /** A value the build fixes, or undefined. */
  fixed(value: ValueExpr, reader: Reader): number | undefined {
    if (this.readsBuffed(value, reader.operator)) {
      if (reader.attribute) return undefined;
      this.team.gaps.lack(reader.where, "a value of an attribute a buff changes");
    }
    try {
      return evaluate(value, this.context(reader));
    } catch (e) {
      if (e instanceof NeedsSituation) return undefined;
      throw e;
    }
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
    if (known !== undefined) return known ? null : "never";
    this.checkFields(predicate, reader, "condition");
    if ("all" in predicate) return { all: predicate.all.map((part) => this.condition(part, reader)).filter((part) => part !== null) };
    if ("any" in predicate) return { any: predicate.any.map((part) => this.condition(part, reader)) };
    if ("not" in predicate) return { not: this.condition(predicate.not, reader) };
    if ("consumedAtLeast" in predicate && reader.event.includes("consumed")) return { consumed: predicate.consumedAtLeast };
    if (!reader.readsFight) return this.lackCondition(predicate, reader, " read as the event happens");
    return this.fightCondition(predicate, reader);
  }

  private fightCondition(predicate: Predicate, reader: Reader): Condition {
    const { team } = this;
    if ("buffActive" in predicate) return { buff: team.buff(reader.operator, predicate.buffActive) };
    if ("buffLayers" in predicate) {
      const { buffLayers, atLeast, below } = predicate;
      const many = (value: ValueExpr | undefined) => (value === undefined ? undefined : this.mustBeFixed(value, reader, "a number of layers"));
      return inRange({ atLeast: many(atLeast), below: many(below) }, (layers) => ({ layers: { buff: team.buff(reader.operator, buffLayers), atLeast: layers } }));
    }
    if ("controlled" in predicate) return { controlled: reader.operator };
    if ("currentAction" in predicate) return this.playing(predicate.currentAction, reader);
    if ("stack" in predicate) return inRange(predicate, (atLeast) => ({ stack: { stack: team.stack(reader.operator, predicate.stack), atLeast } }));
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
    if ("enemyRank" in predicate) return "never";
    if ("enemyStaggered" in predicate) return "staggered";
    if ("enemyControl" in predicate) return { anyBuff: [team.buffOfControl(predicate.enemyControl) as number] };
    if ("enemyVulnerable" in predicate) return { vulnerable: predicate.enemyVulnerable };
    if ("enemyInfliction" in predicate) return { infliction: { element: predicate.enemyInfliction, atLeast: predicate.minStacks ?? 1 } };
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
    return "never";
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
      const number: EventNumber | null = "consumed" in value ? "consumed" : "eventCount" in value ? "count" : "eventRecorded" in value ? "recorded" : null;
      if (number && reader.event.includes(number)) return number;
      if (reader.readsFight) {
        if ("eventRemaining" in value && reader.ended !== undefined) return this.unused(reader.operator, reader.ended);
        if ("stackCount" in value) return { stack: this.team.stack(reader.operator, value.stackCount) };
        if ("buffLayers" in value) return { layers: this.team.buff(reader.operator, value.buffLayers) };
        if ("enemyInflictionStacks" in value) return { inflictionStacks: value.enemyInflictionStacks };
        if ("enemyVulnerableStacks" in value) return "vulnerableStacks";
      }
    }
    this.team.gaps.lack(reader.where, `value ${typeof value === "object" ? Object.keys(value)[0] : value}`);
    return { fixed: 0 };
  }

  /** The seconds a buff had left of its own time as it ended, whatever made it end sooner or later (team.ts `withClocks`). */
  private unused(operator: number, ended: string): Value {
    const clock = this.team.buff(operator, clockOf(ended));
    const { part } = this.team.buffs[clock] as OwnedBuff;
    return sumOf([{ fixed: -(part.duration as number) / 2 }, times({ framesLeft: clock }, 1 / FPS)]);
  }

  private either({ if: when, then, else: otherwise }: Extract<ValueExpr, { readonly if: Predicate }>, reader: Reader): Value {
    const condition = this.condition(when, reader);
    if (condition === null) return this.value(then, reader);
    if (condition === "never") return this.value(otherwise ?? 0, reader);
    return { if: { condition, then: this.value(then, reader), otherwise: this.value(otherwise ?? 0, reader) } };
  }
}
