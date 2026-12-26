// Hits: a skill's and a trigger's, with what each applies to the enemy and gives its operator.
import {
  Attr,
  causeMatches,
  enemyAttr,
  eventMatches,
  finisherModifier,
  followerShare,
  landedCountsAt,
  landingFrames,
  launchOf,
  reactionBase,
  skillValue,
  spGrantOf,
  type AttrType,
  type BattleEvent,
  type Build,
  type KitHit,
  type KitTrigger,
  type LandedCount,
  type Predicate,
  type SkillType,
  type SpKind,
  type StackGain,
  type StackRequirement,
  type TriggerOn,
  type ValueExpr,
} from "@efsim/engine";
import type { Applications } from "./applies.ts";
import type { Buffs } from "./buffs.ts";
import { classOfHit, type Classes, type DamageClass, type OwnNumbers } from "./classes.ts";
import { NEVER, NUMBERS_OF_A_HIT, isFixed, productOf, times, type Condition, type Expressions, type Reader, type Value } from "./expressions.ts";
import { healOf } from "./giving.ts";
import { levelCoefficient } from "./statuses.ts";
import type { Owned, Team } from "./team.ts";

/** Where a gain of SP comes from, as triggers and statistics tell them apart. */
export interface SpSource {
  readonly operator: number;
  readonly kind: SkillType | "none";
  readonly natural: boolean;
  /** The skill that gives it, or the trigger, where it is no hit of one. */
  readonly from: string;
  /** The game's own number for it, where the data has one. */
  readonly sourceType: number | undefined;
}

/** Which hit it is. */
export interface HitName {
  readonly operator: string;
  readonly skillId: string;
  readonly hitId: string;
  /** It lands only in a cast that took a Link. */
  readonly needsLink: boolean;
  /** Its strength is of something else than the ATK. */
  readonly withoutAtk: boolean;
  /** Of the landings a cast plans, how many reach the enemy by chance: the counts seen, and what each landing's damage is multiplied by for their mean. */
  readonly byChance?: { readonly of: number; readonly counts: readonly number[]; readonly scale: number };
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
  /** The jumps on that timeline. */
  readonly jumps?: readonly Jump[];
}

/** A jump on a skill's timeline: always taken without a condition. */
export interface Jump {
  readonly at: number;
  readonly to: number;
  readonly condition: unknown;
}

/** The fields of a kit's hit that something here reads: one listed here that nothing reads would be passed over without a word. */
const OF_A_HIT: ReadonlySet<string> = new Set<keyof KitHit>([
  ...(["applies", "atkSnapshot", "base", "bonuses", "branch", "buffs", "count", "damageType", "dive", "element", "energy", "extraScale"] as const),
  ...(["factor", "finalStrike", "fixedDamage", "followsControlled", "frames", "framesEvery", "world", "gains", "heals", "id", "if", "landedCount"] as const),
  ...(["launch", "poise", "poiseControlledOnly", "poiseOnly", "reaction", "requires", "scale", "scaleValue", "sp", "spBeforeDamage", "spKind", "status", "thrown", "zoneScale"] as const),
]);

export class Hits {
  readonly list: object[] = [];
  readonly names: HitName[] = [];

  /** What triggers hear of each when it lands. */
  readonly events: ((crit: boolean) => BattleEvent)[] = [];
  readonly spSources: SpSource[] = [];
  private readonly team: Team;
  private readonly expressions: Expressions;
  private readonly applications: Applications;
  private readonly classes: Classes;
  private readonly buffs: Buffs;
  /** The triggers that ask whether a hit crit. */
  private readonly onCrits: readonly Owned<KitTrigger>[];

  constructor(team: Team, expressions: Expressions, applications: Applications, classes: Classes, buffs: Buffs) {
    this.team = team;
    this.expressions = expressions;
    this.applications = applications;
    this.classes = classes;
    this.buffs = buffs;
    this.onCrits = team.triggers.filter(({ part: { on } }) => on.event === "hit" && on.crit !== undefined);
  }

  /** Compiles a skill's hits; the numbers of those that come: the first of a branch brings the others, which land in its place. */
  ofSkill(hits: readonly KitHit[], owner: HitOwner): number[] {
    const branchOf = (hit: KitHit) => hits.filter((other) => other === hit || (hit.branch !== undefined && other.branch === hit.branch));
    return hits.flatMap((hit) => {
      const [first, ...others] = branchOf(hit);
      if (first !== hit) return [];
      const alike = others.every((other) => comesAs(other) === comesAs(hit));
      this.team.gaps.lackIf(!alike, `${owner.reader.where} hit ${hit.id}`, "a branch whose hits come in different ways");
      const inPlace = others.reduceRight<number | null>((otherwise, other) => this.add(other, owner, otherwise), null);
      return [this.add(hit, owner, inPlace)];
    });
  }

  /** Compiles a hit, and the one that lands in its place where its condition doesn't hold; its number. */
  add(hit: KitHit, owner: HitOwner, otherwise: number | null = null): number {
    if (hit.enemyDelay === undefined) return this.addPart(hit, owner, otherwise, null);
    const { enemyDelay, enemyHeld: _ofTheHitStop, poise: _poise, poiseControlledOnly: _controlled, extraScale: _extra, ...landing } = hit;
    const { buffs, enemyDelay: _delay, enemyHeld: _held, energy: _energy, gains: _gains, heals, if: _if, requires: _requires, sp, ...damage } = hit;
    this.team.gaps.lackIf(buffs ?? heals ?? sp ?? hit.fixedDamage ?? hit.poiseOnly, `${owner.reader.where} hit ${hit.id}`, "damage that comes later, of a hit that gives more");
    const later = this.addPart(damage, owner, null, "damage");
    return this.addPart(landing, owner, otherwise, { later: { hit: later, after: enemyDelay } });
  }

  /** The same of a whole hit (null), of one whose damage comes later, or of that damage. */
  private addPart(hit: KitHit, { reader: of, kind, ofSkill, jumps = [] }: HitOwner, otherwise: number | null, half: { readonly later: object } | "damage" | null): number {
    const { team, expressions } = this;
    const { operator, skillId } = of;
    const where = `${of.where} hit ${hit.id}`;
    const reader = { ...of, where, event: ofSkill ? NUMBERS_OF_A_HIT.ofSkill : NUMBERS_OF_A_HIT.ofTrigger };
    const { applies, atkSnapshot, branch, buffs, damageType, dive, element, energy, finalStrike, fixedDamage, world, gains, heals, id, if: when } = hit;
    const { landedCount, launch, poise, poiseControlledOnly, poiseOnly, reaction, requires, sp, spBeforeDamage, spKind, thrown } = hit;
    team.gaps.unknown(hit, OF_A_HIT, "hit", reader.where);
    const { kind: _burstOrReaction, element: _itsElement, level: _level, ...restOfReaction } = reaction ?? {};
    team.gaps.rest(restOfReaction, "hit.reaction", reader.where);
    const { stack: _stack, atLeast: _atLeast, below: _below, consume: _consume, consumeAt: _consumeAt, ...restOfNeeds } = requires ?? {};
    team.gaps.rest(restOfNeeds, "hit.requires", reader.where);
    team.gaps.lackIf(branch !== undefined && !ofSkill, reader.where, "a branch of a trigger's hits");
    team.gaps.lackIf(poiseOnly && (applies ?? buffs ?? energy ?? gains ?? heals ?? sp), reader.where, "a hit that only staggers and gives something");
    const finisher = ofSkill && team.data.skills[skillId]?.timing?.specification === FINISHER;
    const landings = this.landings(hit, reader);
    team.gaps.lackIf(!ofSkill && landings.times !== null, reader.where, "how often a trigger's hit lands, where the fight says it");
    team.gaps.lackIf(world && ofSkill && launch === undefined, reader.where, "a hit on the world's clock that no launch puts there");
    const event = (crit: boolean): BattleEvent => ({
      type: "hit",
      frame: 0,
      operator: team.id(operator),
      skillId,
      kind: damageType,
      element: reaction?.element ?? element,
      finalStrike: finalStrike ?? false,
      finisher,
      controlled: true,
      ...(dive ? { dive } : {}),
      ...(crit ? { crit } : {}),
      ...(reaction ? { reaction: true } : {}),
    });
    const { always, before, atDamage } = this.strength(hit, reader, finisher);
    team.gaps.lackIf(landedCount && (applies ?? buffs ?? energy ?? gains ?? heals ?? landings.times ?? requires ?? sp), reader.where, "a hit that lands by chance and does more than damage");
    // Of a fight somebody watched it is known which came.
    const byChance = landedCount && !team.watched && this.landingsByChance(landedCount, landings.frames, jumps, reader);
    const share = byChance ? byChance.scale : 1;
    const ofClass = classOfHit(operator, hit, finisher, this.ofItsOwn(hit, reader));
    const applied = this.applications.ofHit(half === "damage" ? [] : (applies ?? []), reader);
    const burstOf = reaction?.kind === "burst" ? reaction.element : undefined;
    const burst = burstOf === undefined ? [] : [...(half === "damage" ? [] : [{ burstBegins: burstOf }]), ...(half === null || half === "damage" ? [{ isBurst: burstOf }] : [])];
    const multiplier = { strength: times(before, always * share) };
    this.list.push({
      operator,
      kind,
      class: this.classes.number(ofClass),
      landings: landings.frames.map((at, i) => ({ at, leaves: launchOf(hit, i) ?? at })),
      times: landings.times,
      clock: half === "damage" ? "enemy" : world ? "world" : "own",
      thrown: thrown === true && half !== "damage" && !world,
      // Judged before anything the hit does. One that never holds stays: the hit's frame counts for its cast.
      condition: when && "castLink" in when ? null : expressions.condition(when, { ...reader, event: [] }),
      otherwise,
      atCast: this.atCast(hit, landings.onlyIf, kind, reader),
      damage: half !== null && half !== "damage" ? half : poiseOnly ? "onlyStagger" : fixedDamage === undefined ? multiplier : "fixed",
      atDamage,
      finisher,
      rolls: fixedDamage === undefined && this.critIsAsked(event),
      // Of damage that comes later too: no log says whether it comes first on its frame as well.
      consumes: ofSkill && usesUpInfliction(hit),
      atkOfLastTick: atkSnapshot === true,
      applies: [...applied.before, ...burst.map((what) => ({ condition: null, what }))],
      appliesAfter: applied.after,
      gains: [...this.stackGains(gains ?? [], reader), ...this.usedAsItLands(requires, reader)],
      buffs: this.given((buffs ?? []).filter((x) => x.beforeDamage), reader),
      buffsAfter: this.given((buffs ?? []).filter((x) => !x.beforeDamage), reader),
      sp: sp === undefined ? null : this.spGain(sp, { ...reader, from: reader.skillId }, kind, spKind),
      spBeforeDamage: spBeforeDamage === true,
      energy: energy === undefined ? null : productOf([expressions.value(energy, reader), this.energyFactor(operator)]),
      stagger: poise === undefined ? null : productOf([expressions.value(poiseControlledOnly ? { if: { controlled: true }, then: poise } : poise, reader), this.staggerFactor(ofClass), { fixed: share }]),
      heals: heals === undefined ? null : healOf(team, heals, kind, operator),
    });
    this.events.push(event);
    return this.names.push({ operator: team.id(operator), skillId, hitId: id, needsLink: when !== undefined && "castLink" in when, withoutAtk: hit.base !== undefined, ...(byChance && { byChance }) }) - 1;
  }

  /** When a hit lands, and what the fight says of it as the cast starts: whether at all (all its landings or none), and how often on each frame. */
  private landings(hit: KitHit, reader: Reader): { readonly frames: readonly number[]; readonly onlyIf?: Predicate; readonly times: Value | null } {
    const { count, frames, framesEvery } = hit;
    if (typeof count === "number") return { frames: frames ?? new Array<number>(count).fill(0), times: null };
    const times = this.expressions.value(count, { ...reader, event: [] });
    if (isFixed(times)) return { frames: landingFrames(hit, times.fixed), times: null };
    if (typeof count === "object" && "if" in count && (count.else ?? 0) === 0) {
      const all = this.expressions.mustBeFixed(count.then, reader, "a number of landings");
      return { frames: landingFrames(hit, all), onlyIf: count.if, times: null };
    }
    this.team.gaps.lackIf(frames?.length !== 1 || framesEvery !== undefined, reader.where, "a number of landings the fight says, on several frames");
    return { frames: frames ?? [], times };
  }

  /** What a hit needs as its cast starts: some of a stack, or a Link, which the cast takes then, and what its number of landings asks. */
  private atCast({ if: when, requires }: KitHit, onlyIf: Predicate | undefined, kind: SkillType | "none", reader: Reader): Condition {
    const { gaps } = this.team;
    const { stack: _, atLeast: _atLeast, below: _below, consume: _consume, consumeAt: _consumeAt, ...rest } = requires ?? { stack: "" };
    gaps.rest(rest, "hit.requires", reader.where);
    if (when === undefined || !("castLink" in when)) {
      const parts = [...(requires === undefined ? [] : [needed(requires)]), ...(onlyIf === undefined ? [] : [onlyIf])];
      return this.expressions.condition(parts.length > 1 ? { all: parts } : parts[0], { ...reader, event: [] });
    }
    gaps.rest({ ...when, castLink: undefined }, "castLink", reader.where);
    gaps.lackIf(requires || onlyIf || when.castLink.atLeast, reader.where, "a hit that needs a Link and more");
    return kind === "battle" || kind === "ultimate" ? { anyBuff: this.buffs.linksOf(reader.operator) } : NEVER;
  }

  /** What is gained of a kit's stacks; those the build rules out are none. */
  stackGains(gains: readonly StackGain[], reader: Reader): object[] {
    const { team, expressions } = this;
    return gains.flatMap(({ stack, amount, if: when, ...rest }, i) => {
      team.gaps.rest(rest, "gain", reader.where);
      const condition = expressions.condition(when, reader);
      team.gaps.lackIf(reads([amount, when], gains.slice(0, i)), reader.where, "a gain that reads a stack the same moment changed");
      return condition === NEVER ? [] : [{ stack: team.stack(reader.operator, stack), amount: expressions.value(amount, reader), condition }];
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

  /** The hit's multiplier: what is always so, and what the fight reads before the hit does anything or as it deals its damage. */
  private strength(hit: KitHit, reader: Reader, finisher: boolean): { always: number; before: Value; atDamage: Value } {
    const { team, expressions } = this;
    const [before, atDamage]: [Value[], Value[]] = [[], []];
    const value = (of: ValueExpr) => (readsConsumed(of) ? expressions.value(of, { ...reader, readsFight: false }) : expressions.value(of, reader));
    const always = (hit.scale ?? []).map((key) => this.number(key, reader));
    const { reaction, status } = hit;
    if (reaction) always.push(reactionBase(reaction.kind, reaction.level ?? 1));
    const kind = reaction?.kind ?? status;
    if (kind) always.push(levelCoefficient(team, reader.operator, kind));
    for (const { zone, key } of hit.bonuses ?? []) if (zone === "multiplicative") always.push(1 + this.number(key, reader));
    if (hit.scaleValue !== undefined) (readsConsumed(hit.scaleValue) ? atDamage : before).push(value(hit.scaleValue));
    if (hit.base !== undefined) {
      const attribute = (of: AttrType) => this.buffs.attribute(reader.operator, of, null);
      const base = expressions.value(hit.base, { ...reader, readsFight: false, attribute });
      if (isFixed(base)) always.push(base.fixed);
      else atDamage.push(base);
    }
    if (hit.factor !== undefined) always.push(hit.factor);
    if (finisher) always.push(1 + finisherModifier(team.data, team.ctx.enemy.id).value);
    const reaching = this.shareThatReaches(hit, reader.operator);
    if (isFixed(reaching) && reaching.fixed !== 1) always.push(reaching.fixed);
    else before.push(reaching);
    for (const { value: factor, if: condition, ...rest } of hit.extraScale ?? []) {
      team.gaps.rest(rest, "extraScale", reader.where);
      const more: ValueExpr = condition === undefined ? factor : { if: condition, then: factor, else: 1 };
      const compiled = value(more);
      if (isFixed(compiled)) always.push(compiled.fixed);
      else (readsConsumed(more) ? atDamage : before).push(compiled);
    }
    return { always: always.reduce((all, factor) => all * factor, 1), before: productOf(before), atDamage: productOf(atDamage) };
  }

  /** How many of a hit's landings reach the enemy in the mean, of those the cast plans: its projectiles fly at random. */
  private landingsByChance(landed: LandedCount, frames: readonly number[], jumps: readonly Jump[], { operator, where }: Reader): NonNullable<HitName["byChance"]> {
    const { counts: _counts, fromPotential: _fromPotential, ...rest } = landed;
    this.team.gaps.rest(rest, "hit.landedCount", where);
    this.team.gaps.lackIf(jumps.some(({ condition }) => condition !== null && condition !== NEVER), where, "a number of landings by chance, of a skill whose jumps the fight decides");
    const isSkipped = (frame: number) => jumps.some(({ at, to, condition }) => condition === null && at < frame && frame < to);
    const counts = landedCountsAt(landed, (this.team.builds[operator] as Build).potential);
    const of = frames.filter((frame) => !isSkipped(frame)).length;
    return { of, counts, scale: counts.reduce((sum, count) => sum + count, 0) / counts.length / of };
  }

  /** How much of a projectile that nobody aims reaches the enemy: whom the player controls says where its operator stands. */
  private shareThatReaches(hit: KitHit, operator: number): Value {
    const { team } = this;
    const share = (controlled: number): Value => ({ fixed: followerShare(team.ctx, hit, team.id(operator), team.id(controlled)) });
    return team.takingControl.reduce((otherwise: Value, taking) => {
      const then = share(taking);
      return JSON.stringify(then) === JSON.stringify(otherwise) ? otherwise : { if: { condition: { controlledNow: taking }, then, otherwise } };
    }, share(team.controlled));
  }

  /** A number of the skill it is a hit of. */
  private number(key: string, { operator, skillId }: Reader): number {
    const { team } = this;
    return skillValue(team.data, team.panel(operator), team.build(operator), skillId, key);
  }

  /** What makes a hit's damage a class of its own; a multiplier is in its strength already. */
  private ofItsOwn({ base, bonuses = [], zoneScale = [] }: KitHit, reader: Reader): OwnNumbers {
    const { team, expressions } = this;
    team.gaps.lackIf(zoneScale.length > 1 || zoneScale.some(({ zone }) => zone !== "susceptibility"), reader.where, "a hit's scale of another zone than Susceptibility");
    const [scale] = zoneScale;
    for (const { zone: _zone, key: _key, ...rest } of bonuses) team.gaps.rest(rest, "a hit's bonus", reader.where);
    for (const { zone: _zone, value: _value, ...rest } of zoneScale) team.gaps.rest(rest, "a hit's zoneScale", reader.where);
    return {
      bonuses: bonuses.filter(({ zone }) => zone !== "multiplicative").map(({ zone, key }) => ({ zone, amount: this.number(key, reader) })),
      withoutAtk: base !== undefined,
      susceptibility: scale === undefined ? 1 : expressions.mustBeFixed(scale.value, reader, "a hit's scale of a zone"),
    };
  }

  /** A trigger asks whether this hit crit, so its crit is rolled instead of expected; in a fight of the mean none is. */
  private critIsAsked(event: (crit: boolean) => BattleEvent): boolean {
    if (this.team.ctx.scenario.options.crit === "expected") return false;
    return this.onCrits.some(({ operator, part: { on, by } }) => {
      const owner = this.team.id(operator);
      const { crit: _, ...asked } = on as Extract<TriggerOn, { readonly event: "hit" }>;
      return eventMatches(asked, event(false), owner, {}) && causeMatches(by, event(false), owner, on);
    });
  }

  private given(buffs: NonNullable<KitHit["buffs"]>, reader: Reader): object[] {
    return buffs.flatMap(({ buff, if: when, beforeDamage: _before, ...given }) => {
      const condition = this.expressions.condition(when, reader);
      const giving = this.buffs.giving(this.team.buff(reader.operator, buff), given, reader);
      return condition === NEVER || giving === null ? [] : [{ condition, giving }];
    });
  }

  /** A gain of SP; null where the build makes it 0 (a teammate's, where only the controlled operator gets it). */
  spGain(value: ValueExpr, reader: Giver, kind: SkillType | "none", given?: SpKind): object | null {
    const amount = this.expressions.value(value, reader);
    if (isFixed(amount) && amount.fixed === 0) return null;
    return this.spGainOf(amount, reader, kind, { value, given });
  }

  spGainOf(amount: Value, { operator, skillId, from }: Giver, kind: SkillType | "none", expression: { readonly value: ValueExpr; readonly given?: SpKind | undefined }): object {
    const grant = spGrantOf(this.team.ctx, skillId, expression.value, expression.given);
    return this.spGainFrom(amount, { operator, from, kind, natural: grant.kind === "natural", sourceType: grant.sourceType });
  }

  /** What the stage leaves of it, for the statistics and the triggers from there. */
  spGainFrom(amount: Value, from: SpSource): object {
    const { gainScale = 1, filteredGain: some } = this.team.ctx.scenario.stageSp ?? {};
    const isOne = some && from.sourceType !== undefined && some.kinds.includes(from.natural ? "natural" : "returned") && some.sourceTypes.includes(from.sourceType);
    return { amount: times(amount, gainScale * (isOne ? some.scale : 1)), natural: from.natural, source: this.spSource(from) };
  }

  private spSource(wanted: SpSource): number {
    const { operator, from, kind, natural, sourceType } = wanted;
    const known = this.spSources.findIndex((x) => x.from === from && x.operator === operator && x.kind === kind && x.natural === natural && x.sourceType === sourceType);
    return known >= 0 ? known : this.spSources.push(wanted) - 1;
  }

  /** What a hit's Stagger is multiplied by: its operator's strength and what the enemy takes of it. */
  private staggerFactor(of: DamageClass): Value {
    return this.staggerOf(of.operator, of);
  }

  /** The same of a status they cause: a buff for some hits only doesn't count. */
  statusStaggerFactor(operator: number): Value {
    return this.staggerOf(operator, null);
  }

  private staggerOf(operator: number, of: DamageClass | null): Value {
    return times(this.buffs.attribute(operator, Attr.PoiseDamageOutputScalar, of), enemyAttr(this.team.ctx, Attr.PoiseDamageTakenScalar));
  }

  /** What an operator's ultimate energy is multiplied by. */
  energyFactor(operator: number): Value {
    return this.buffs.attribute(operator, Attr.UltimateSpGainScalar, null);
  }
}

/** What an entry of the schedule says of its hit, the same for all of a branch. */
function comesAs(hit: KitHit): string {
  const { count, frames, framesEvery, launch, requires, thrown, world } = hit;
  return JSON.stringify([count, frames, framesEvery, launch, requires, thrown, world, usesUpInfliction(hit)]);
}

function usesUpInfliction(hit: KitHit): boolean {
  return hit.applies?.some((application) => application.kind === "consumeInfliction") === true;
}

/** Whether an expression asks for the infliction stacks the hit used up: known only once it has applied what it does. */
function readsConsumed(expression: unknown): boolean {
  return /"consumed(AtLeast)?"/.test(JSON.stringify(expression) ?? "");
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
