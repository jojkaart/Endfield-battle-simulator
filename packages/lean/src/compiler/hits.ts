// Hits: a skill's and a trigger's, with what each applies to the enemy and gives its operator.
import {
  Attr,
  FPS,
  attrName,
  attrTotal,
  causeMatches,
  clampAttr,
  enemyAttr,
  eventMatches,
  finisherModifier,
  skillValue,
  spGrantOf,
  type BattleEvent,
  type KitHit,
  type Predicate,
  type SkillType,
  type SpKind,
  type StackGain,
  type StackRequirement,
  type ValueExpr,
} from "@efsim/engine";
import { classOfHit, type Buffs } from "./buffs.ts";
import type { Classes } from "./classes.ts";
import { NUMBERS_OF_A_HIT, isFixed, times, type Expressions, type Reader, type Value } from "./expressions.ts";
import { amountOf, part, type FoldedHit, type Part } from "./folded.ts";
import { healOf } from "./giving.ts";
import type { Team } from "./team.ts";
import { ELEMENTS } from "./words.ts";

/** Where a gain of SP comes from, as triggers and statistics tell them apart. */
export interface SpSource {
  readonly operator: number;
  readonly kind: SkillType | "none";
  readonly natural: boolean;
  /** The skill or trigger that gives it. */
  readonly from: string;
  /** The game's own number for it, where the data has one. */
  readonly sourceType: number | undefined;
}

/** A skill or trigger whose numbers are read. */
export interface Giver extends Reader {
  /** Its id. */
  readonly from: string;
}

/** The skill (or trigger) a hit is of. */
export interface HitOwner {
  readonly reader: Giver;
  /** The skill it counts as for the triggers it sets off. */
  readonly kind: SkillType | "none";
  /** Of a skill's own timeline, not a trigger's. */
  readonly ofSkill: boolean;
}

/** The parts of a hit its multiplier is made of. */
type StrengthParts = { readonly [Part in "scale" | "factor" | "extraScale" | "scaleValue"]: KitHit[Part] | undefined };

export class Hits {
  readonly list: object[] = [];
  readonly names: { operator: string; skillId: string; hitId: string }[] = [];
  readonly folded: FoldedHit[] = [];
  /** What triggers hear of each when it lands. */
  readonly events: ((crit: boolean) => BattleEvent)[] = [];
  readonly spSources: SpSource[] = [];
  readonly controls: string[] = [];
  private readonly byGiver = new Map<string, number[]>();
  private readonly team: Team;
  private readonly expressions: Expressions;
  private readonly classes: Classes;
  private readonly buffs: Buffs;

  constructor(team: Team, expressions: Expressions, classes: Classes, buffs: Buffs) {
    this.team = team;
    this.expressions = expressions;
    this.classes = classes;
    this.buffs = buffs;
  }

  /** Compiles a hit; its number. */
  add(hit: KitHit, { reader: of, kind, ofSkill }: HitOwner): number {
    const { team, expressions } = this;
    const { operator, skillId } = of;
    const where = `${of.where} hit ${hit.id}`;
    const reader = { ...of, where, event: ofSkill ? NUMBERS_OF_A_HIT.ofSkill : NUMBERS_OF_A_HIT.ofTrigger };
    const {
      applies,
      atkSnapshot,
      buffs,
      count,
      damageType,
      detached,
      dive,
      element,
      energy,
      extraScale,
      factor,
      finalStrike,
      fixedDamage,
      frames,
      framesEvery: _framesEvery,
      gains,
      heals,
      id,
      launch,
      poise,
      poiseControlledOnly,
      requires,
      scale,
      scaleValue,
      sp,
      spBeforeDamage,
      spKind,
      ...rest
    } = hit;
    team.gaps.rest(rest, "hit", reader.where);
    const finisher = ofSkill && team.data.skills[skillId]?.timing?.specification === FINISHER;
    const landings = expressions.mustBeFixed(count, reader, "a number of landings");
    const at = frames ?? new Array<number>(landings).fill(0);
    team.gaps.lackIf(at.length !== landings, reader.where, `${landings} landings at ${at.length} frames`);
    const event = (crit: boolean): BattleEvent => ({
      type: "hit",
      frame: 0,
      operator: team.id(operator),
      skillId,
      kind: damageType,
      element,
      finalStrike: finalStrike ?? false,
      finisher,
      controlled: true,
      ...(dive ? { dive } : {}),
      ...(crit ? { crit } : {}),
    });
    const { always, read, extra } = this.strength({ scale, factor, extraScale, scaleValue }, reader, finisher);

    const folded = { strength: always, energy: this.energyFactor(operator), stagger: this.staggerFactor(operator) };
    const given = (buffs ?? []).flatMap(({ buff, if: condition, beforeDamage, ...other }) => {
      team.gaps.rest(other, "a hit's buff", reader.where);
      const number = team.buff(operator, buff);
      const compiled = expressions.condition(condition, reader);
      if (compiled === "never" || this.buffs.neverLasts(number)) return [];
      team.gaps.lackIf(compiled !== null, reader.where, "a hit's buff under a condition");
      team.gaps.lackIf(!beforeDamage, reader.where, "a hit's buff after its damage");
      return [number];
    });
    this.list.push({
      operator,
      kind,
      class: this.classes.number(classOfHit(operator, hit, finisher)),
      frames: at,
      leaves: launch !== undefined ? { at: launch } : detached ? "unknown" : "asItLands",
      atCast: requires === undefined ? null : expressions.condition(needed(requires), { ...reader, event: [] }),
      damage: fixedDamage === undefined ? { strength: times(read, amountOf(always)) } : "fixed",
      extra,
      finisher,
      rolls: fixedDamage === undefined && this.critIsAsked(event),
      consumes: ofSkill && (applies ?? []).some((application) => application.kind === "consumeInfliction"),
      atkOfLastTick: atkSnapshot === true,
      applies: (applies ?? []).flatMap((application) => this.application(application, reader)),
      gains: [...this.stackGains(gains ?? [], reader), ...this.usedAsItLands(requires, reader)],
      buffs: given,
      sp: sp === undefined ? null : this.spGain(sp, reader, kind, spKind),
      spBeforeDamage: spBeforeDamage === true,
      energy: energy === undefined ? null : times(expressions.value(energy, reader), amountOf(folded.energy)),
      stagger: poise === undefined || (poiseControlledOnly && operator !== team.controlled) ? null : times(expressions.value(poise, reader), amountOf(folded.stagger)),
      heals: heals === undefined ? null : healOf(team, heals, kind, operator),
    });
    this.folded.push(folded);
    this.events.push(event);
    this.givenBy(operator, of.from).push(this.names.length);
    return this.names.push({ operator: team.id(operator), skillId, hitId: id }) - 1;
  }

  /** What is gained of a kit's stacks; those the build rules out are none. */
  stackGains(gains: readonly StackGain[], reader: Reader): object[] {
    const { team, expressions } = this;
    return gains.flatMap(({ stack, amount, if: when, ...rest }, i) => {
      team.gaps.rest(rest, "gain", reader.where);
      const condition = expressions.condition(when, reader);
      team.gaps.lackIf(reads([amount, when], gains.slice(0, i)), reader.where, "a gain that reads a stack the same moment changed");
      return condition === "never" ? [] : [{ stack: team.stack(reader.operator, stack), amount: expressions.value(amount, reader), condition }];
    });
  }

  /** What a hit uses up of the stack it needed at the cast. All of it, so that no trigger is left waiting for less. */
  private usedAsItLands(requires: StackRequirement | undefined, reader: Reader): object[] {
    if (!requires?.consume || requires.consumeAt !== "hit") return [];
    const { stack, consume } = requires;
    this.team.gaps.lackIf(consume !== true, reader.where, "a hit that uses up part of a stack");
    const number = this.team.stack(reader.operator, stack);
    return [{ stack: number, amount: { fixed: -(this.team.stacks[number]?.part.max as number) }, condition: null }];
  }

  /** What a cast uses up of its operator's stacks: of each, the most one of its hits does. */
  usedByCast(hits: readonly KitHit[], reader: Reader): [stack: number, used: number][] {
    const { team, expressions } = this;
    const most = new Map<number, number>();
    for (const { requires, if: when } of hits) {
      if (!requires?.consume || requires.consumeAt === "hit") continue;
      const { stack, atLeast, below, consume } = requires;
      // Taken whatever the hits' condition says: without any of the stack there is none to take.
      team.gaps.lackIf(when !== undefined || below !== undefined || (atLeast ?? 1) > 1, reader.where, "a cast that uses up a stack under a condition");
      const number = team.stack(reader.operator, stack);
      const used = consume === true ? (team.stacks[number]?.part.max as number) : expressions.mustBeFixed(consume, reader, "a part of a stack");
      most.set(number, Math.max(most.get(number) ?? 0, used));
    }
    return [...most];
  }

  /** The hits of a skill or trigger: a list that grows as they are compiled. */
  givenBy(operator: number, giver: string): number[] {
    const key = `${operator} ${giver}`;
    const known = this.byGiver.get(key) ?? [];
    this.byGiver.set(key, known);
    return known;
  }

  /** The hit's multiplier: the part that is always so, what the fight reads for it, and more under a condition. */
  private strength(hit: StrengthParts, reader: Reader, finisher: boolean): { always: Part; read: Value; extra: object | null } {
    const { team, expressions } = this;
    const [panel, build] = [team.panel(reader.operator), team.build(reader.operator)];
    const parts = (hit.scale ?? []).map((key) => part(`${reader.skillId} ${key}`, skillValue(team.data, panel, build, reader.skillId, key)));
    if (hit.factor !== undefined) parts.push(part("the hit's factor", hit.factor));
    if (finisher) parts.push(part("the finisher's", 1 + finisherModifier(team.data, team.ctx.enemy.id).value));
    let extra: object | null = null;
    for (const { value, if: condition, ...rest } of hit.extraScale ?? []) {
      team.gaps.rest(rest, "extraScale", reader.where);
      // It is judged before anything of the hit happened (landing.rs), its infliction stacks used up included.
      const compiled = expressions.condition(condition, { ...reader, event: [] });
      if (compiled === "never") continue;
      const factor = expressions.mustBeFixed(value, reader, "an extra multiplier");
      if (compiled === null) {
        parts.push(part("an extra multiplier", factor));
        continue;
      }
      team.gaps.lackIf(extra, reader.where, "two extra multipliers with a condition");
      extra = { condition: compiled, factor };
    }
    const read = hit.scaleValue === undefined ? { fixed: 1 } : expressions.value(hit.scaleValue, reader);
    return { always: { product: parts }, read, extra };
  }

  /** A trigger asks whether this hit crit, so its crit is rolled instead of expected; in a fight of the mean none is. */
  private critIsAsked(event: (crit: boolean) => BattleEvent): boolean {
    if (this.team.ctx.scenario.options.crit === "expected") return false;
    return this.team.triggers.some(({ operator, part }) => {
      if (part.on.event !== "hit" || part.on.crit === undefined) return false;
      const { crit: _, ...on } = part.on;
      const owner = this.team.id(operator);
      return eventMatches(on, event(false), owner, {}) && causeMatches(part.by, event(false), owner, part.on);
    });
  }

  private application(application: NonNullable<KitHit["applies"]>[number], reader: Reader): object[] {
    const condition = this.expressions.condition(application.if, reader);
    const what = this.applied(application, reader);
    return condition === "never" || what === null ? [] : [{ condition, what }];
  }

  private applied(application: NonNullable<KitHit["applies"]>[number], reader: Reader): object | null {
    const { team, expressions } = this;
    const { if: _if, afterDamage, ...named } = application;
    const lack = (feature: string) => (team.gaps.lack(reader.where, feature), null);
    if (afterDamage) return lack("an application after damage");
    switch (named.kind) {
      case "infliction": {
        const { kind: _kind, element, stacks, ...rest } = named;
        team.gaps.rest(rest, "infliction", reader.where);
        // What Electrification and Corrosion do to the enemy isn't there yet.
        if (element !== "fire" && element !== "cryst") return lack(`an infliction of ${element}`);
        return { infliction: { element, stacks: stacks === undefined ? 1 : expressions.mustBeFixed(stacks, reader, "infliction stacks") } };
      }
      case "consumeInfliction": {
        const { kind: _kind, elements, ...rest } = named;
        team.gaps.rest(rest, "consumeInfliction", reader.where);
        return { consume: elements ?? ELEMENTS };
      }
      case "vulnerable": {
        const { kind: _kind, stacks, ...rest } = named;
        team.gaps.rest(rest, "vulnerable", reader.where);
        return { vulnerable: stacks ?? 1 };
      }
      case "physicalStatus": {
        const { kind: _kind, status, forced, ...rest } = named;
        team.gaps.rest(rest, "physicalStatus", reader.where);
        return status === "lift" ? { lift: { forced: forced === true } } : lack(`physical status ${status}`);
      }
      case "control": {
        const { kind: _kind, status, durationKey, seconds, freezes, ...rest } = named;
        team.gaps.rest(rest, "control", reader.where);
        const panel = team.panel(reader.operator);
        const lasts = durationKey ? skillValue(team.data, panel, team.build(reader.operator), reader.skillId, durationKey) : (seconds ?? 0);
        return { control: { control: this.control(status), freezes: freezes ? Math.round(lasts * FPS) : null } };
      }
      default:
        return lack(`application ${named.kind}`);
    }
  }

  private control(status: string): number {
    const known = this.controls.indexOf(status);
    return known >= 0 ? known : this.controls.push(status) - 1;
  }

  /** A gain of SP; null where the build makes it 0 (a teammate's, where only the controlled operator gets it). */
  spGain(value: ValueExpr, reader: Giver, kind: SkillType | "none", given?: SpKind): object | null {
    const amount = this.expressions.value(value, reader);
    if (isFixed(amount) && amount.fixed === 0) return null;
    return this.spGainOf(amount, reader, kind, { value, given });
  }

  spGainOf(amount: Value, reader: Giver, kind: SkillType | "none", expression: { readonly value: ValueExpr; readonly given?: SpKind | undefined }): object {
    const grant = spGrantOf(this.team.ctx, reader.skillId, expression.value, expression.given);
    const natural = grant.kind === "natural";
    const source = this.spSource({ operator: reader.operator, from: reader.from, kind, natural, sourceType: grant.sourceType });
    return { amount, natural, source };
  }

  spSource(wanted: SpSource): number {
    const same = (x: SpSource) => Object.entries(wanted).every(([field, value]) => x[field as keyof SpSource] === value);
    const known = this.spSources.findIndex(same);
    return known >= 0 ? known : this.spSources.push(wanted) - 1;
  }

  /** What an operator's Stagger is multiplied by: their strength and what the enemy takes of it. */
  private staggerFactor(operator: number): Part {
    const { data, ctx } = this.team;
    const dealt = clampAttr(data, Attr.PoiseDamageOutputScalar, attrTotal(ctx, this.team.panel(operator), Attr.PoiseDamageOutputScalar));
    return { product: [part(attrName(Attr.PoiseDamageOutputScalar), dealt), part("the enemy's", enemyAttr(ctx, Attr.PoiseDamageTakenScalar))] };
  }

  /** What an operator's ultimate energy is multiplied by. */
  energyFactor(operator: number): Part {
    const { ctx } = this.team;
    return part(attrName(Attr.UltimateSpGainScalar), attrTotal(ctx, this.team.panel(operator), Attr.UltimateSpGainScalar));
  }
}

/** Whether an expression names a stack one of these gains changes. */
function reads(expression: unknown, gains: readonly StackGain[]): boolean {
  const text = JSON.stringify(expression) ?? "";
  return gains.some(({ stack }) => text.includes(`"${stack}"`));
}

/** The stacks a hit needs as its cast starts. */
function needed({ stack, atLeast, below }: StackRequirement): Predicate {
  return { stack, ...(atLeast === undefined ? {} : { atLeast }), ...(below === undefined ? {} : { below }) };
}

/** The game's number for an attack on a Staggered enemy that a Stagger allows once. */
export const FINISHER = 8;
