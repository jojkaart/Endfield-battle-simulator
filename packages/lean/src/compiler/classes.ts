// Damage classes: hits every modifier treats alike. A class's zones start at what the panel gives, whatever a fight can't
// change folded in (ATK with the enemy's defence, resistance), and each buff's part is what it adds to them.

import { Attr, attrModifier, attrName, attrTotal, type AttrType, type KitBuffModifier, type KitHit, type SkillType, type Zone } from "@efsim/engine";
import { NEVER, type Condition } from "./expressions.ts";
import { amountOf, part, type Part } from "./folded.ts";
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
  readonly start: Part;
  readonly per: number;
}

const PERCENT = 1 / 100;

export class Classes {
  readonly list: DamageClass[] = [];
  /** By class, then zone: what it starts at, in its parts. */
  readonly starts: Record<string, Part>[] = [];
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
    return this.list.map((of) => {
      const zones = ZONES.map(([zone, name]) => ({ zone, name, ...this.start(of, zone) }));
      const effect = ({ zone, amount, conditions }: Modifier) => {
        const { name, per } = zones.find((x) => x.zone === zone) as (typeof zones)[number];
        const condition = conditions[of.operator] ?? null;
        return condition === NEVER || per === 0 ? [] : [{ zone: name, amount: amount * per, condition }];
      };
      this.starts.push(Object.fromEntries(zones.map((x) => [x.name, x.start])));
      return {
        operator: of.operator,
        arts: of.element !== "physical",
        ofStatus: of.ofStatus,
        start: Object.fromEntries(zones.map((x) => [x.name, amountOf(x.start)])),
        effects: buffs.map((buff) => buff.modifiers.filter((x) => buff.reaches[of.operator] && concerns(x, of)).flatMap(effect)),
        againstStaggered: amountOf({ sum: this.inPanel(of, "damageBonus", true) }),
      };
    });
  }

  private start(of: DamageClass, zone: Zone): Start {
    const ofItsOwn = of.own.bonuses.filter((x) => x.zone === zone).map((x) => part("the hit's own", x.amount));
    const inPanel = [...this.inPanel(of, zone), ...ofItsOwn];
    const one = part("without any", 1);
    if (zone === "atk") return this.atk(of, inPanel);
    if (zone === "attribute") {
      return of.own.withoutAtk ? { start: one, per: 0 } : { start: part("the attributes' bonus", this.team.panel(of.operator).atk.attributeBonus), per: 1 };
    }
    if (zone === "susceptibility") {
      const per = of.own.susceptibility;
      return { start: { sum: [one, { product: [{ sum: inPanel }, part("the hit's own", per)] }] }, per };
    }
    if (zone === "ignoreResistance") {
      const resistance = part("the enemy's resistance", -this.team.ctx.enemy.resistance[of.element as "fire"]);
      return { start: { product: [{ sum: [part("without any", 100), resistance, ...inPanel] }, part("in percent", PERCENT)] }, per: PERCENT };
    }
    if (zone === "artsIntensity") {
      return { start: { sum: [one, { product: [{ sum: inPanel }, part("in percent", PERCENT)] }] }, per: PERCENT };
    }
    if (zone === "critRate" || zone === "critDamage") return { start: { sum: inPanel }, per: 1 };
    this.team.gaps.lackIf(zone === "multiplicative" && inPanel.length > 0, this.team.id(of.operator), "a multiplicative attribute in the panel");
    return { start: { sum: [one, ...inPanel] }, per: 1 };
  }

  /** ATK behind the enemy's defence, but for the attributes' bonus. A buff's share is of the operator's and the weapon's base ATK. */
  private atk(of: DamageClass, inPanel: readonly Part[]): Start {
    const always = part("the enemy's defence", this.defence());
    if (of.own.withoutAtk) return { start: always, per: 0 };
    const { operatorBase, weaponBase, percent, flat } = this.team.panel(of.operator).atk;
    const base = { sum: [part("the operator's base ATK", operatorBase), part("the weapon's base ATK", weaponBase)] };
    const raised = { product: [base, { sum: [part("without any", 1), part("ATK %", percent), ...inPanel] }] };
    return { start: { product: [{ sum: [raised, part("flat ATK", flat)] }, always] }, per: amountOf({ product: [base, always] }) };
  }

  /** What the enemy's defence leaves of a hit. */
  private defence(): number {
    const { ctx, data } = this.team;
    const def = ctx.enemy.levels[ctx.scenario.target.level - 1]?.[Attr.Def] as number;
    return def >= 0 ? 1 / (1 + data.constants.efficiencyOfDEF * def) : 2 - Math.pow(0.99, -def);
  }

  /** The panel's attributes that count in the zone, always or only against a Staggered enemy. */
  private inPanel(of: DamageClass, zone: Zone, onlyStaggered = false): Part[] {
    const panel = this.team.panel(of.operator);
    const attributes = new Set([...Object.keys(panel.attrs).map(Number), Attr.CriticalRate, Attr.CriticalDamageIncrease]);
    return [...(attributes as Set<AttrType>)].flatMap((attribute) => {
      const total = attrTotal(this.team.ctx, panel, attribute);
      const modifier = attrModifier(attribute, total, "");
      if (total === 0 || modifier?.zone !== zone || (modifier.staggeredOnly === true) !== onlyStaggered) return [];
      const { element, skillType } = modifier;
      const known = { ...ALL_HITS, zone, amount: total, elements: element ? [element] : undefined, skillType };
      return concerns(known, of) ? [part(attrName(attribute), total)] : [];
    });
  }
}

export function concerns({ elements, skillType, kinds, decorations }: Omit<Modifier, "zone" | "amount" | "conditions">, of: DamageClass): boolean {
  if (elements && !elements.includes(of.element)) return false;
  if (skillType !== undefined && skillType !== of.skillType) return false;
  if (kinds && !kinds.includes(of.kind)) return false;
  return !decorations || decorations.some((decoration) => of[decoration]);
}
