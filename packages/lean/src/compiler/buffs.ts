// Buffs: how long, whom, how many, and what they add to each hit's zones.
import { Attr, FPS, allActions, attrModifier, attrTotal, clampAttr, triggerSkillId, type AttrType, type KitBuff, type KitHit, type OperatorKit, type SkillType, type ValueExpr, type StatLine } from "@efsim/engine";
import { isKnown, raisingAttributes } from "./attributes.ts";
import { ALL_HITS, classOfHit, concerns, isZone, zoneOf, type Classes, type DamageClass, type Modifier } from "./classes.ts";
import { NEVER, NUMBERS_OF_A_HIT, isFixed, numbersOf, productOf, sumOf, times, type Expressions, type Reader, type Value } from "./expressions.ts";
import type { Gaps } from "./gaps.ts";
import { NEVER as NO_FRAME } from "../core.ts";
import { CARRIED_LINK, hitsOf, type Owned, type OwnedBuff, type Team } from "./team.ts";

/** How a kit gives a buff, where it isn't as the buff itself says. */
interface Given {
  readonly layers?: ValueExpr;
  readonly duration?: ValueExpr;
  readonly untilFrame?: number;
}

/** While it is on, each frame takes so many more off the cooldowns of some skills. */
export interface FasterCooldowns {
  readonly buff: number;
  readonly skills: readonly number[];
  readonly by: number;
}

/** What an operator's energy gains are multiplied by: what their panel has, and what each buff adds while it is on. */
export interface EnergyEfficiency {
  readonly ofPanel: number;
  readonly raises: readonly { readonly buff: number; readonly points: number }[];
}

interface CompiledBuff {
  readonly core: object;
  /** By operator: whether they have it. */
  readonly reaches: readonly boolean[];
  readonly modifiers: readonly Modifier[];
}

/** What gives a buff: the skill whose levels its numbers are read with, and the numbers of the event it is given on. */
type Source = Pick<Reader, "skillId" | "event">;

export class Buffs {
  readonly list: readonly CompiledBuff[];
  /** By operator: the buff that carries what Links do for a cast. */
  readonly links: readonly number[];
  private readonly team: Team;
  private readonly expressions: Expressions;
  private readonly classes: Classes;
  private readonly gaps: Gaps;
  /** By operator, what gives each of their buffs. */
  private readonly sources: readonly ReadonlyMap<string, readonly Source[]>[];

  constructor(team: Team, expressions: Expressions, classes: Classes) {
    this.team = team;
    this.gaps = team.gaps;
    this.expressions = expressions;
    this.classes = classes;
    this.sources = team.kits.map((kit) => sourcesOf(kit));

    this.links = team.builds.map((_, operator) => team.buffs.length + operator);
    this.list = [...team.buffs.map((buff) => this.buff(buff)), ...team.builds.map((_, operator) => this.carriedLink(operator))];
  }

  /** A buff as something gives it (model/effects.rs Giving); null: it lasts no time, so that giving it does nothing. */
  giving(buff: number, { layers, duration, untilFrame, ...rest }: Given, reader: Reader): object | null {
    const { operator, part } = this.team.buffs[buff] as OwnedBuff;
    this.gaps.rest(rest, "action buff", reader.where);
    const lasts = duration ?? part.duration;
    const seconds = lasts === undefined ? undefined : this.expressions.mustBeFixed(lasts, reader, "a buff's duration");
    if (seconds === 0) return null;
    return {
      buff,
      layers: this.expressions.value(layers ?? 1, reader),
      duration: seconds === undefined ? null : Math.round(seconds * FPS),
      skillFrame: untilFrame ?? (part.endsWithCast ? this.longestSkill(operator) : null),
    };
  }

  private longestSkill(operator: number): number {
    return Math.max(...this.team.kit(operator).skills.map(({ skillId }) => this.team.data.skills[skillId]?.timing?.durationFrames ?? 0));
  }

  /** The buffs that are a Link for this operator. */
  linksOf(operator: number): number[] {
    return this.team.buffs.flatMap((buff, number) => (buff.part.link && this.expressions.reaches(buff, operator) ? [number] : []));
  }

  /**
   * Whatever gives it, wherever in the kit: a buff's own numbers are read with the levels of the skill behind them, and
   * with the numbers of the event it is given on.
   */
  private givers({ operator, part }: Owned<KitBuff>, where: string): Reader[] {
    return (this.sources[operator]?.get(part.id) ?? []).map((source) => ({ ...source, operator, where, readsFight: true }));
  }

  private buff(owned: OwnedBuff): CompiledBuff {
    const { operator, part } = owned;
    const where = `${this.team.id(operator)} buff ${part.id}`;
    const readers = this.givers(owned, where);
    const { id, target, duration: _duration, maxStacks, instances, sharedTimer, link, recipients: _recipients, consumedBy, consumedScope, every, tickOnApply, noTickAtEnd, ...more } = part;
    const { basicAttack: _basicAttack, blocksEnergy, runsThroughFreeze, endsWithCast: _endsWithCast, records, stackGroup, priority, categories: _, modifiers: _modifiers, ...rest } = more;
    this.gaps.rest(rest, "buff", where);
    this.gaps.lackIf(maxStacks !== undefined && instances !== undefined, where, "layers and instances");
    this.gaps.lackIf((stackGroup ?? instances) !== undefined && consumedBy, where, "a stack group or instances a cast uses up");
    const number = (value: ValueExpr | undefined, what: string) => this.number(value, readers, where, what);

    // Instances are layers that end as one; 0: any number of them. No layers: a new one replaces the old.
    const limit = instances === undefined ? (number(maxStacks, "a number of layers") ?? 1) : (number(instances, "a number of instances") ?? 0);
    // Ticks whose hits show when they came are the watcher's to say.
    const interval = this.team.watched && part.ticksShownByHits ? NO_FRAME : Math.round((number(every, "a tick interval") ?? 0) * FPS);
    const { rate, ...ofRecording } = records ?? {};
    this.gaps.rest(ofRecording, "records", where);
    const reaches = this.team.builds.map((_, holder) => target === "enemy" || this.expressions.reaches(owned, holder));
    const { value, read } = this.modifiers(part, reaches, readers, where);
    // The core takes the weakest away at the limit, and has the strongest raise a hit at its own start, not the next.
    this.gaps.lackIf(stackGroup !== undefined && instances === undefined && limit > 1 && value !== null, where, "layers in a stack group whose value the fight says");
    const oneOfSeveral = stackGroup !== undefined && (limit !== 1 || this.inGroup(stackGroup).length > 1);
    this.gaps.lackIf(oneOfSeveral && tickOnApply && this.hitsOfTicks(operator, id).length > 0, where, "a hit at the start of one of several in a stack group");
    read.push(...raisingAttributes(this.team, owned, (x, of) => this.number(x, this.givers(of, where), where, "an attribute") ?? 0, where));
    const core = {
      owner: operator,
      reaches,
      onEnemy: target === "enemy",
      own: target === "self",
      limit: instances !== undefined && limit === 0 ? null : Math.max(1, Math.round(limit)),
      endsAsOne: instances !== undefined,
      sharedTimer: sharedTimer === true,
      ranked: stackGroup === undefined || !this.isRead(stackGroup) ? null : { group: this.group(stackGroup), priority: this.priority(priority, value, readers, where) },
      usedUpBy: consumedBy ?? [],
      whileCasting: consumedScope === "whileCasting",
      ticks: interval === 0 ? null : { first: tickOnApply && interval !== NO_FRAME ? 0 : interval, every: interval, atItsEnd: noTickAtEnd !== true, atkOfLastTick: this.lastTickClass(operator, id, where) },
      runsThroughFreeze: runsThroughFreeze === true,
      link: link === true,
      blocksEnergy: blocksEnergy === true,
      records: number(rate, "a recording rate") ?? null,
      value,
    };
    return { core, reaches, modifiers: read };
  }

  /** An operator's attribute with their buffs on it, for a hit of this class or where it is about none (null). */
  attribute(operator: number, attribute: AttrType, of: DamageClass | null): Value {
    const { ctx, data } = this.team;
    const raised = (inPercent: boolean) => this.team.buffs.flatMap((owned, buff) => {
      const { part } = owned;
      const changes = part.modifiers.filter((x) => x.zone === undefined && x.attr === attribute && (x.percent ?? false) === inPercent);
      if (changes.length === 0 || !this.expressions.reaches(owned, operator)) return [];
      const where = `${this.team.id(owned.operator)} buff ${part.id}`;
      const readers = this.givers(owned, where);
      // Only the strongest of a stack group counts, where there can be more than this one.
      const oneOfSeveral = part.stackGroup !== undefined && ((part.instances ?? part.maxStacks ?? 1) !== 1 || this.inGroup(part.stackGroup).length > 1);
      this.gaps.lackIf(part.consumedBy, where, "an attribute for one cast");
      this.gaps.lackIf(oneOfSeveral, where, `several buffs on an attribute ${this.team.id(operator)} uses, of which only the strongest counts`);
      return changes.flatMap(({ value, elements, skillType, onlyKinds: kinds, decorations, if: when }) => {
        if (of ? !concerns({ elements, skillType, kinds, decorations }, of) : (elements ?? skillType ?? kinds ?? decorations ?? when)) return [];
        const condition = this.expressions.condition(when, { operator, skillId: "", where, readsFight: true, event: [] });
        const amount = times({ layers: buff }, this.number(value, readers, where, "an attribute") ?? 0);
        if (condition === NEVER) return [];
        return [condition === null ? amount : { if: { condition, then: amount, otherwise: { fixed: 0 } } }];
      });
    });
    const panel = this.team.panel(operator);
    const inPanel = attrTotal(ctx, panel, attribute);
    const [points, shares] = [raised(false), raised(true)];
    this.gaps.lackIf(points.length + shares.length > 0 && data.attributeLimits[attribute]?.max !== undefined, this.team.id(operator), "a buffed attribute with a limit");
    const all = [{ fixed: clampAttr(data, attribute, inPanel) }, ...points];
    if (shares.length === 0) return sumOf(all);
    // A share is of the points buffs give, too.
    const { base, add, multiply } = panel.attrs[attribute] as StatLine;
    return sumOf([...all, productOf([sumOf(shares), { fixed: multiply }, sumOf([{ fixed: base + add }, ...points])])]);
  }

  energyEfficiency(operator: number): EnergyEfficiency {
    const { ctx, buffs } = this.team;
    const raises = buffs.flatMap((owned, buff) => {
      const points = owned.part.modifiers.filter((x) => x.zone === undefined && x.attr === Attr.UltimateSpGainScalar);
      if (points.length === 0 || !this.expressions.reaches(owned, operator)) return [];
      const where = `${this.team.id(owned.operator)} buff ${owned.part.id}`;
      return points.map(({ value }) => ({ buff, points: this.number(value, this.givers(owned, where), where, "an attribute") ?? 0 }));
    });
    return { ofPanel: attrTotal(ctx, this.team.panel(operator), Attr.UltimateSpGainScalar), raises };
  }

  /** The buffs that let their owner's combos be ready sooner (model.rs FasterCooldowns). */
  fasterCooldowns(): FasterCooldowns[] {
    const { team, gaps } = this;
    const attribute = Attr.ComboSkillCooldownRecoveryScalar;
    const faster = team.buffs.flatMap((owned, buff) => {
      const { operator, part } = owned;
      const where = `${team.id(operator)} buff ${part.id}`;
      return part.modifiers.filter((x) => x.zone === undefined && x.attr === attribute).map(({ value, if: when }) => {
        const by = this.number(value, this.givers(owned, where), where, "a cooldown's speed") ?? 0;
        const isPlain = part.target === "self" && when === undefined && (part.maxStacks ?? part.instances ?? part.consumedBy ?? part.stackGroup) === undefined;
        gaps.lackIf(!isPlain || by < 0 || !Number.isInteger(by), where, "a cooldown's speed for others, in layers, or that isn't so many times more");
        return { buff, skills: team.skillsOf(operator, ({ kind }) => kind === "combo"), by };
      });
    });
    gaps.lackIf(new Set(faster.map(({ buff }) => team.buffs[buff]?.operator)).size < faster.length, "the team", "two buffs on a cooldown's speed");
    team.builds.forEach((_, operator) => gaps.lackIf(attrTotal(team.ctx, team.panel(operator), attribute) !== 1, team.id(operator), "a cooldown's speed in the panel"));
    return faster;
  }

  /** A number of the buff the build fixes, the same whichever skill gives it; undefined: it has none. */
  private number(value: ValueExpr | undefined, readers: readonly Reader[], where: string, what: string): number | undefined {
    if (value === undefined) return undefined;
    const all = new Set(readers.map((reader) => this.expressions.mustBeFixed(value, reader, what)));
    this.gaps.lackIf(all.size > 1, where, `${what} that differs by the skill giving the buff`);
    return [...all][0];
  }

  /** Whether one of a group's buffs raises anything: else it doesn't matter which of them counts. */
  private isRead(group: string): boolean {
    return this.inGroup(group).some(({ part }) => part.modifiers.some((modifier) => zoneOf(modifier).zone !== undefined));
  }

  private inGroup(group: string): OwnedBuff[] {
    return this.team.buffs.filter(({ part }) => part.stackGroup === group);
  }

  private group(name: string): number {
    return [...new Set(this.team.buffs.flatMap(({ part }) => part.stackGroup ?? []))].indexOf(name);
  }

  /** By what it is multiplied by its value (model/effects.rs Ranked). */
  private priority(priority: KitBuff["priority"], value: Value | null, readers: readonly Reader[], where: string): number {
    const { from: _from, value: rank, skills, otherwise, ...rest } = priority ?? { value: 0 };
    this.gaps.rest(rest, "priority", where);
    const named = readers.filter((reader) => !skills || skills.includes(reader.skillId));
    this.gaps.lackIf(named.length !== 0 && named.length !== readers.length, where, "a priority that differs by the skill giving the buff");
    if (value === null) return named.length === 0 ? (otherwise ?? 0) : (this.number(rank, named, where, "a priority") ?? 0);
    const isItsValue = named.length > 0 && JSON.stringify(this.worth(rank, named, where)) === JSON.stringify({ read: value });
    this.gaps.lackIf(!isItsValue, where, "a priority that isn't the value the fight changes");
    return 1;
  }

  /** The class of the tick damage that takes the ATK of the tick before. */
  private lastTickClass(operator: number, buff: string, where: string): number | null {
    const [hit, another] = this.hitsOfTicks(operator, buff).filter((x) => x.atkSnapshot);
    this.gaps.lackIf(another, where, "two hits of a tick with the ATK of the tick before");
    return hit ? this.classes.number(classOfHit(operator, hit, false)) : null;
  }

  private hitsOfTicks(operator: number, buff: string): KitHit[] {
    const own = this.team.kit(operator).triggers.filter(({ on }) => on.event === "buffTick" && "buff" in on && on.buff === buff);
    return hitsOf(own.flatMap((trigger) => allActions(trigger.do)));
  }

  private modifiers(buff: KitBuff, reaches: readonly boolean[], readers: readonly Reader[], where: string): { value: Value | null; read: Modifier[] } {
    let value: Value | null = null;
    const read: Modifier[] = [];
    for (const modifier of buff.modifiers) {
      const { zone: _zone, attr, value: worth, elements: _elements, skillType, onlyKinds, decorations, if: when, percent, ...rest } = modifier;
      this.gaps.rest(rest, "modifier", where);
      const ofAttribute = modifier.zone === undefined && attr !== undefined ? attrModifier(attr, 0, "") : null;
      const { zone, elements } = zoneOf(modifier);
      if (zone === undefined || !isZone(zone)) {
        this.gaps.lackIf(!isKnown(buff, modifier), where, `a modifier of ${zone ?? `attribute ${attr}`}`);
        continue;
      }
      this.gaps.lackIf(percent, where, "a share of a zone's attribute");
      this.gaps.lackIf(ofAttribute?.staggeredOnly, where, "a modifier against a Staggered enemy");
      const amount = this.worth(worth, readers, where);
      if (typeof amount !== "number") {
        this.gaps.lackIf(value !== null, where, "two values read from the event");
        value = amount.read;
      }
      // It would have to be read as it was before the hit gained any.
      this.gaps.lackIf(JSON.stringify(when ?? null).includes('"stack"'), where, "a modifier while a stack is so many");
      read.push({
        zone,
        amount: typeof amount === "number" ? amount : 1,
        elements,
        skillType: (skillType ?? ofAttribute?.skillType) as SkillType | undefined,
        kinds: onlyKinds,
        decorations: (decorations ?? ofAttribute?.decorations) as Modifier["decorations"],
        // Judged for whose hit it is, which has no event.
        conditions: reaches.map((has, operator) => (has ? this.expressions.condition(when, { operator, skillId: "", where, readsFight: true, event: [] }) : null)),
      });
    }
    this.gaps.lackIf(value !== null && read.some((x) => x.amount !== 1), where, "a value read from the event beside a fixed one");
    return { value, read };
  }

  /** A modifier's number, or the value the fight reads for it. */
  private worth(worth: ValueExpr, readers: readonly Reader[], where: string): number | { readonly read: Value } {
    const values = readers.map((reader) => this.expressions.value(worth, reader));
    this.gaps.lackIf(values.length > 1 && new Set(values.map((value) => JSON.stringify(value))).size > 1, where, "a value that differs by the skill giving the buff");
    const value = values[0] ?? { fixed: 0 };
    return isFixed(value) ? value.fixed : { read: value };
  }

  /** What Links give a cast: ×(1 + the buff's value) on each of its hits. */
  private carriedLink(operator: number): CompiledBuff {
    const part: KitBuff = { id: CARRIED_LINK, label: "Link", target: "self", instances: 0, modifiers: [] };
    return { ...this.buff({ operator, part }), modifiers: [{ ...ALL_HITS, zone: "multiplicative", amount: 1 }] };
  }
}

function sourcesOf({ operator, skills, triggers }: OperatorKit): ReadonlyMap<string, readonly Source[]> {
  const sources = new Map<string, Source[]>();
  const give = (buffs: readonly string[], source: Source) => {
    for (const buff of new Set(buffs)) sources.set(buff, [...(sources.get(buff) ?? []), source]);
  };
  const byHits = (hits: readonly KitHit[]) => hits.flatMap((hit) => hit.buffs?.map((given) => given.buff) ?? []);
  for (const { skillId, hits } of skills) give(byHits(hits), { skillId, event: NUMBERS_OF_A_HIT.ofSkill });
  for (const trigger of triggers) {
    const actions = allActions(trigger.do);
    const skillId = triggerSkillId(operator, trigger);
    give(actions.flatMap((action) => (action.kind === "buff" ? [action.buff] : [])), { skillId, event: numbersOf(trigger.on) });
    give(byHits(hitsOf(actions)), { skillId, event: NUMBERS_OF_A_HIT.ofTrigger });
  }
  return sources;
}
