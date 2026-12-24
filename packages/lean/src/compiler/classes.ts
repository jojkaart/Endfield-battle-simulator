// Damage classes: hits every modifier treats alike. A class's zones start at what the panel gives, whatever a fight can't
// change folded in (ATK with the enemy's defence, resistance), and each buff's part is what it adds to them.
import { Attr, attrModifier, attrTotal, type AttrType, type KitBuffModifier, type KitHit, type SkillType, type Zone } from "@efsim/engine";
import { NEVER, type Condition } from "./expressions.ts";
import type { Team } from "./team.ts";

/** What modifiers can tell apart about a hit. */
export interface DamageClass {
  readonly operator: number;
  readonly element: string;
  /** The skill it counts as; null: none, as a status. */
  readonly skillType: SkillType | null;
  /** The skill's kind, or the status's. */
  readonly kind: string;
  readonly finalStrike: boolean;
  readonly finisher: boolean;
  readonly dive: boolean;
  /** Arts Intensity multiplies its damage. */
  readonly ofStatus: boolean;
  /** What a kit's hit has for itself alone. */
  readonly own: OwnNumbers;
}

export interface OwnNumbers {
  /** More of a zone, as a buff gives it. */
  readonly bonuses: readonly { readonly zone: Zone; readonly amount: number }[];
  /** Its strength has a base of its own in place of the ATK. */
  readonly withoutAtk: boolean;
  /** What each part of its Susceptibility is multiplied by. */
  readonly susceptibility: number;
}

const NOTHING_OF_ITS_OWN: OwnNumbers = { bonuses: [], withoutAtk: false, susceptibility: 1 };

/** The damage class of a kit's hit, its damage computed as a skill's, a reaction's or a status's. */
export function classOfHit(operator: number, hit: HitsKind, finisher: boolean, own = NOTHING_OF_ITS_OWN): DamageClass {
  const { damageType, reaction, status } = hit;
  const ofStatus = reaction !== undefined || status !== undefined;
  return {
    operator,
    element: reaction?.element ?? hit.element,
    kind: reaction?.kind ?? status ?? damageType,
    skillType: ofStatus || damageType === "none" ? null : damageType,
    finalStrike: hit.finalStrike === true,
    finisher,
    dive: hit.dive === true,
    ofStatus,
    own,
  };
}

type HitsKind = Pick<KitHit, "element" | "damageType" | "finalStrike" | "dive" | "reaction" | "status">;

/** A buff's modifier: the hits it reaches and what it adds to their zone, times the buff's value where it has one. */
export interface Modifier {
  readonly zone: Zone;
  readonly amount: number;
  readonly elements: readonly string[] | undefined;
  readonly skillType: SkillType | undefined;
  readonly kinds: readonly string[] | undefined;
  readonly decorations: readonly ("finalStrike" | "finisher" | "dive")[] | undefined;
  /** By operator: when it counts for their damage. */
  readonly conditions: readonly Condition[];
}

/** A modifier of every hit, always. */
export const ALL_HITS = { elements: undefined, skillType: undefined, kinds: undefined, decorations: undefined, conditions: [] } satisfies Partial<Modifier>;

/** The core's zones (zones.rs), by the engine's names. */
const ZONES: readonly (readonly [Zone, string])[] = [
  ["atk", "atk"],
  ["attribute", "attributeBonus"],
  ["damageBonus", "damageBonus"],
  ["amp", "amp"],
  ["susceptibility", "susceptibility"],
  ["damageTaken", "damageTaken"],
  ["ignoreResistance", "resistance"],
  ["critRate", "critRate"],
  ["critDamage", "critDamage"],
  ["artsIntensity", "artsIntensity"],
  ["multiplicative", "multiplicative"],
];

const NAMES = Object.fromEntries(ZONES) as Record<Zone, string>;

/** Whether a kit's modifier may count in the zone; the attributes' is the compiler's (attributes.ts). */
export function isZone(zone: Zone): boolean {
  return zone !== "attribute" && ZONES.some(([name]) => name === zone);
}

/** The zone a buff's modifier counts in, named or its attribute's (undefined: none), and the elements it is for. */
export function zoneOf({ zone, attr, elements }: KitBuffModifier): { readonly zone: Zone | undefined; readonly elements: readonly string[] | undefined } {
  const ofAttribute = zone === undefined && attr !== undefined ? attrModifier(attr, 0, "") : null;
  return { zone: zone ?? ofAttribute?.zone, elements: ofAttribute?.element ? [ofAttribute.element] : elements };
}

/** How a class's zone starts and what 1 of a modifier adds to it. */
interface Start {
  readonly start: number;
  readonly per: number;
}

/** An attribute of a panel, as a modifier of the hits it counts for: always, or only against a Staggered enemy. */
interface InPanel extends Omit<Modifier, "conditions"> {
  readonly onlyStaggered: boolean;
}

/** A buff's modifier for one operator, the condition theirs. */
interface Given {
  readonly modifier: Modifier;
  readonly condition: Condition;
}

const PERCENT = 1 / 100;

export class Classes {
  readonly list: DamageClass[] = [];
  private readonly team: Team;
  /** By a class as text, which has all of its fields. */
  private readonly numbers = new Map<string, number>();

  constructor(team: Team) {
    this.team = team;
  }

  number(wanted: DamageClass): number {
    const text = JSON.stringify(wanted);
    const number = this.numbers.get(text) ?? this.list.push(wanted) - 1;
    this.numbers.set(text, number);
    return number;
  }

  /** The class of a status's own damage. */
  ofStatus(operator: number, element: string, kind: string): number {
    return this.number({ operator, element, kind, skillType: null, finalStrike: false, finisher: false, dive: false, ofStatus: true, own: NOTHING_OF_ITS_OWN });
  }

  /** The classes for the core, given every buff's modifiers and, by operator, whether they have it. */
  compile(buffs: readonly { readonly modifiers: readonly Modifier[]; readonly reaches: readonly boolean[] }[]): object[] {
    const defence = this.defence();
    const ofOperator = this.team.builds.map((_, operator) => ({
      panel: this.panelOf(operator),
      given: buffs.map((buff) => (buff.reaches[operator] ? givenTo(operator, buff.modifiers) : [])),
    }));
    return this.list.map((of) => {
      const { panel, given } = ofOperator[of.operator] as (typeof ofOperator)[number];
      const inPanel = panel.filter((x) => concerns(x, of));
      const always = [...inPanel.filter((x) => !x.onlyStaggered), ...of.own.bonuses];
      const start: Record<string, number> = {};
      const per: Partial<Record<Zone, number>> = {};
      for (const [zone, name] of ZONES) {
        const ofZone = this.start(of, zone, always.filter((x) => x.zone === zone).map((x) => x.amount), defence);
        start[name] = ofZone.start;
        per[zone] = ofZone.per;
      }
      const effects = given.map((all) => {
        if (all.length === 0) return all;
        const theirs = all.filter(({ modifier }) => per[modifier.zone] !== 0 && concerns(modifier, of));
        return theirs.map(({ modifier: { zone, amount }, condition }) => ({ zone: NAMES[zone], amount: amount * (per[zone] as number), condition }));
      });
      const againstStaggered = sum(inPanel.filter((x) => x.onlyStaggered && x.zone === "damageBonus").map((x) => x.amount));
      return { operator: of.operator, arts: of.element !== "physical", ofStatus: of.ofStatus, start, effects, againstStaggered };
    });
  }

  private start(of: DamageClass, zone: Zone, always: readonly number[], defence: number): Start {
    if (zone === "atk") return this.atk(of, always, defence);
    if (zone === "attribute") {
      return of.own.withoutAtk ? { start: 1, per: 0 } : { start: this.team.panel(of.operator).atk.attributeBonus, per: 1 };
    }
    if (zone === "susceptibility") {
      const per = of.own.susceptibility;
      return { start: 1 + sum(always) * per, per };
    }
    if (zone === "ignoreResistance") {
      const resistance = this.team.ctx.enemy.resistance[of.element as "fire"];
      return { start: sum([100, -resistance, ...always]) * PERCENT, per: PERCENT };
    }
    if (zone === "artsIntensity") return { start: 1 + sum(always) * PERCENT, per: PERCENT };
    if (zone === "critRate" || zone === "critDamage") return { start: sum(always), per: 1 };
    this.team.gaps.lackIf(zone === "multiplicative" && always.length > 0, this.team.id(of.operator), "a multiplicative attribute in the panel");
    return { start: sum([1, ...always]), per: 1 };
  }

  /** ATK behind the enemy's defence, but for the attributes' bonus. A buff's share is of the operator's and the weapon's base ATK. */
  private atk(of: DamageClass, always: readonly number[], defence: number): Start {
    if (of.own.withoutAtk) return { start: defence, per: 0 };
    const { operatorBase, weaponBase, percent, flat } = this.team.panel(of.operator).atk;
    const base = operatorBase + weaponBase;
    return { start: (base * sum([1, percent, ...always]) + flat) * defence, per: base * defence };
  }

  /** What the enemy's defence leaves of a hit. */
  private defence(): number {
    const { ctx, data } = this.team;
    const def = ctx.enemy.levels[ctx.scenario.target.level - 1]?.[Attr.Def] as number;
    return def >= 0 ? 1 / (1 + data.constants.efficiencyOfDEF * def) : 2 - Math.pow(0.99, -def);
  }

  /** The panel's attributes that count in some zone. */
  private panelOf(operator: number): InPanel[] {
    const panel = this.team.panel(operator);
    const attributes = new Set([...Object.keys(panel.attrs).map(Number), Attr.CriticalRate, Attr.CriticalDamageIncrease]);
    return [...(attributes as Set<AttrType>)].flatMap((attribute) => {
      const amount = attrTotal(this.team.ctx, panel, attribute);
      const modifier = amount === 0 ? null : attrModifier(attribute, amount, "");
      if (!modifier) return [];
      const { zone, element, skillType, staggeredOnly } = modifier;
      return [{ zone, amount, elements: element ? [element] : undefined, skillType, kinds: undefined, decorations: undefined, onlyStaggered: staggeredOnly === true }];
    });
  }
}

function givenTo(operator: number, modifiers: readonly Modifier[]): Given[] {
  return modifiers.map((modifier) => ({ modifier, condition: modifier.conditions[operator] ?? null })).filter(({ condition }) => condition !== NEVER);
}

function sum(amounts: readonly number[]): number {
  return amounts.reduce((all, amount) => all + amount, 0);
}

export function concerns({ elements, skillType, kinds, decorations }: Omit<Modifier, "zone" | "amount" | "conditions">, of: DamageClass): boolean {
  if (elements && !elements.includes(of.element)) return false;
  if (skillType !== undefined && skillType !== of.skillType) return false;
  if (kinds && !kinds.includes(of.kind)) return false;
  return !decorations || decorations.some((decoration) => of[decoration]);
}
