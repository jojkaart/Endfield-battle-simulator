// One representation for everything that changes a hit's damage: stat panel
// attributes, kit and equipment buffs, buffs from a battle log, and the
// timeline's buffs. All of them become Modifiers, and one function sums
// them per zone, so effects that do the same thing share one implementation
// (design principle 15).

import { Attr, ELEMENTS, SKILL_TYPES, type AttrType, type Element, type SkillType } from "./attributes.ts";
import type { Predicate } from "./expr.ts";

/**
 * Damage zones. Semantics verified against ZMDLogs, which logs every buff by
 * zone (fixtures/zmdlogs-*.json):
 * - atk: adds to ATK% before the attribute bonus;
 * - damageBonus: additive damage bonus (element, skill type, vs staggered, …);
 * - amp: 1 + Σ;
 * - susceptibility (ZMDLogs `fragile`): 1 + Σ, separate;
 * - damageTaken (ZMDLogs `vuln_taken`): 1 + Σ, separate;
 * - multiplicative (ZMDLogs `prod_vuln_taken`): each × (1 + v);
 * - ignoreResistance (ZMDLogs `res`): resistance points added back;
 * - critRate, critDamage: the crit zone's inputs;
 * - artsIntensity (ZMDLogs `arts_strength`): Arts Intensity points; acts on
 *   reactions and statuses only, not on direct hits;
 * - attribute: points of Strength, Agility, Intellect or Will (`attr`) a
 *   buff adds, or a percentage of the panel line (`percent`), which raise
 *   ATK's attribute bonus as the stat panel computes it (stats.ts
 *   atkAttributeBonus). Not a kit zone: buffs write the attribute
 *   (KitBuffModifier.attr), and buffModifiers turns it into this.
 */
export const ZONES = [
  "atk",
  "damageBonus",
  "amp",
  "susceptibility",
  "damageTaken",
  "multiplicative",
  "ignoreResistance",
  "critRate",
  "critDamage",
  "artsIntensity",
  "attribute",
] as const;
export type Zone = (typeof ZONES)[number];

/**
 * The attacker's side of the pipeline, which periodic damage with an ATK
 * snapshot (DamageAction `takeAtkSnapshot`: Combustion, Rossi's bleed) keeps
 * from when it was applied; the defender's side (Susceptibility, DMG Taken,
 * the multiplicative zone, resistance) is read at each tick. Evidence:
 * fixtures/zmdlogs-4e5e1390085e.json, Camille's Combustion (65097 ms): its
 * ticks at 66004, 67447 and 68449 ms match only with her DMG bonuses at the
 * reaction (Lustrous Carmine's Heat DMG, logged at the reaction, gone from
 * the ticks; a talent-1 layer gone by the last), while the third is ×1.3
 * the first by the Stagger that started between them;
 * fixtures/zmdlogs-40d9a3c1da37.json 18684 ms: a tick after the Arts
 * Susceptibility ended is lower by exactly that. ATK too:
 * pending/zmdlogs-458b03609665.json's ticks at 82333 / 85696 ms are ×1.3
 * apart (the Stagger), though team ATK buffs started between (in-game test
 * 77 answered). Amp is on the same side; crit doesn't act on ticks. A Combustion takes it again at each tick for the
 * next one (engine assumption combustion-snapshot, timeline/situation.ts retakeTickSnapshots).
 */
export const SNAPSHOT_ZONES: ReadonlySet<Zone> = new Set(["atk", "attribute", "damageBonus", "amp", "critRate", "critDamage", "artsIntensity"]);

/**
 * What a kit's tick hit with an ATK snapshot (KitHit.atkSnapshot: a ticking
 * buff's DamageAction `takeAtkSnapshot`, Rossi's bleed) keeps from the
 * buff's application: ATK only (its modifiers and the attributes it comes
 * from); its DMG bonus, Amp and crit are read at each tick. Evidence: in
 * pending/zmdlogs-d5720d9ceb94.json one bleed (applied at 13751 ms) ticks
 * ×1.0972 lower after Camille's set DMG +0.16 ends (1750 → 1595 at
 * 21830 / 23781 ms: (1.80 − 0.16) / 1.80), ×1.614 lower when Wolven Blood's
 * max-stack bonus and 15 of its layers end (1363 → 844 at 28829 /
 * 30739 ms), then rises tick by tick with the new layers (1287, 1346, 1386,
 * 1426, 1466); its crits go from ×2.0 to ×1.5 when the combo's Crit DMG
 * ends; yet it stays 1595 when Camille's weapon ATK +0.096 ends between
 * 26731 and 27792 ms.
 */
export const ATK_SNAPSHOT_ZONES: ReadonlySet<Zone> = new Set(["atk", "attribute"]);

/** The zones a Combustion's tick keeps from its snapshot under a reading of the engine assumption combustion-snapshot-zones (`atk`: ATK_SNAPSHOT_ZONES, `attacker`: SNAPSHOT_ZONES). */
export function combustionTickZones(reading: string): ReadonlySet<Zone> {
  return reading === "atk" ? ATK_SNAPSHOT_ZONES : SNAPSHOT_ZONES;
}

/** What kind of damage a hit is: its skill type, or a reaction kind for reaction damage. */
/** `none`: a hit of no skill type (some triggered hits, e.g. from weapons or gear sets). */
export type HitKind = SkillType | "none" | "burst" | "reaction" | "combustionTick" | "lift" | "knockdown" | "crush" | "breach" | "shatter";

/**
 * A landing's decorations (SkillData decorate-mask bits): a Final Strike
 * (2097152), a finisher's (4: its skill is of skillSpecification 8), a dive
 * attack's (1024). Hit triggers and buff modifiers can ask for any of them.
 */
export type HitDecoration = "finalStrike" | "finisher" | "dive";

export interface Modifier {
  readonly zone: Zone;
  readonly value: number;
  /** Only hits of this element; any element when absent. */
  readonly element?: Element;
  /** Only hits counting as this skill type; any when absent. */
  readonly skillType?: SkillType;
  /** Only against a staggered target. */
  readonly staggeredOnly?: boolean;
  /** Only hits of these kinds (the game's decorate-mask conditions, e.g. bursts only). */
  readonly onlyKinds?: readonly HitKind[];
  /** Only landings with any of these decorations (KitBuffModifier.decorations: Last Rite's Final-Strike bonus). */
  readonly decorations?: readonly HitDecoration[];
  /** Only while this holds at the hit, for the hitter (its target's state: Fluorite's DMG against Slowed enemies); judged by the damage pipeline. */
  readonly when?: Predicate;
  /** Zone `attribute`: the attribute (Strength, Agility, Intellect, Will) it adds to… */
  readonly attr?: AttrType;
  /** …as a percentage of the hitter's panel line (KitBuffModifier.percent) instead of points. */
  readonly percent?: true;
  readonly source: string;
  /** The kit buff it comes from (buffs.ts applyBuff): which buff of whose, for tracing a number and for the log check's mapping to the game buffs a log lists. */
  readonly kitBuff?: { readonly owner: string; readonly id: string };
  /** The BuffData buff it stands for: its kit buff's (KitBuff.gameBuff), or the buff a battle log lists it under (the log check's modifiers from a log). */
  readonly gameBuff?: string;
}

/** What a modifier is matched against. */
export interface HitContext {
  readonly element: Element;
  /** Null for damage that isn't a skill's, e.g. reactions: skill-type bonuses don't apply. */
  readonly skillType: SkillType | null;
  readonly staggered: boolean;
  /** Unknown when absent: kind-limited modifiers then don't apply. */
  readonly kind?: HitKind;
  /** The landing's decorations; none when absent (decoration-limited modifiers then don't apply). */
  readonly decorations?: readonly HitDecoration[];
}

type Mapping = Omit<Modifier, "value" | "source">;

/** Which zone each damage-relevant attribute feeds. Attributes not listed don't affect a hit directly. */
const ATTR_ZONES = new Map<AttrType, Mapping>([
  [Attr.CriticalRate, { zone: "critRate" }],
  [Attr.CriticalDamageIncrease, { zone: "critDamage" }],
  [Attr.PhysicalAndSpellInflictionEnhance, { zone: "artsIntensity" }],
  [Attr.NormalAttackDamageIncrease, { zone: "damageBonus", skillType: "basic" }],
  [Attr.NormalSkillDamageIncrease, { zone: "damageBonus", skillType: "battle" }],
  [Attr.ComboSkillDamageIncrease, { zone: "damageBonus", skillType: "combo" }],
  [Attr.UltimateSkillDamageIncrease, { zone: "damageBonus", skillType: "ultimate" }],
  [Attr.DamageToBrokenUnitIncrease, { zone: "damageBonus", staggeredOnly: true }],
  ...ELEMENTS.flatMap((element, i): [AttrType, Mapping][] => [
    [Attr.PhysicalDamageIncrease + i, { zone: "damageBonus", element }],
    [Attr.PhysicalEnhancedDmgIncrease + i, { zone: "amp", element }],
    [Attr.PhysicalVulnerableDmgIncrease + i, { zone: "susceptibility", element }],
  ]),
]);

/**
 * Attributes a kit buff may carry that don't act on hits directly: the
 * engine reads them where the game does (Haste 92, Ultimate Gain Efficiency
 * 44, SP cost 45, combo cooldown recovery 93). Anything else would load and do nothing (ATK 2 is the `atk` zone).
 */
export const READ_ATTRS: ReadonlySet<AttrType> = new Set([
  Attr.KeywordSpeedUpScalar,
  Attr.UltimateSpGainScalar,
  // SP cost of the owner's skills (added at the cast) and its combo cooldown's recovery rate (over time): the timeline.
  Attr.AtbCostAddition,
  Attr.ComboSkillCooldownRecoveryScalar,
  // Read by `attr` values and `attrAtLeast`; the four attributes also raise ATK through its attribute bonus (zone `attribute`).
  Attr.Def,
  Attr.Str,
  Attr.Agi,
  Attr.Wisd,
  Attr.Will,
  // Read by the timeline's buff categories (Weakness, Protection) for buffApplied triggers; no damage effect (enemy damage isn't simulated).
  Attr.WeaknessDmgScalar,
  Attr.ShelterDmgScalar,
  // Stagger efficiency (PoiseDamageOutputScalar): the timeline's Stagger reads it per landing, with the modifier's filters (batch 4 C3).
  Attr.PoiseDamageOutputScalar,
]);

/**
 * Attributes that change damage dealt but whose zone the engine doesn't
 * model: Arts Burst DMG by element (35–38) and Arts reaction DMG by element
 * (56–59, which the reaction buffs read with StoreAttributeValue). No
 * equippable source writes them in the current data (the gear sets with
 * buff_equipsuit_fireup_01 and its kin aren't in EquipSuitTable); a stat
 * panel with one is refused instead of losing it (panelModifiers), as a kit
 * buff with one is at load (buffAttrHasEffect).
 */
export const UNMODELLED_DAMAGE_ATTRS: ReadonlySet<AttrType> = new Set([
  Attr.FireBurstDamageIncrease,
  Attr.PulseBurstDamageIncrease,
  Attr.CrystBurstDamageIncrease,
  Attr.NaturalBurstDamageIncrease,
  Attr.FireAbnormalDamageIncrease,
  Attr.PulseAbnormalDamageIncrease,
  Attr.CrystAbnormalDamageIncrease,
  Attr.NaturalAbnormalDamageIncrease,
]);

/** Whether a kit buff's attribute does something: it feeds a damage zone, or the engine reads it. */
export function buffAttrHasEffect(attr: AttrType): boolean {
  return ATTR_ZONES.has(attr) || READ_ATTRS.has(attr);
}

/** Whether an attribute feeds a damage zone (its buff value is a zone value, so it has no panel percentage: KitBuffModifier.percent). */
export function attrFeedsZone(attr: AttrType): boolean {
  return ATTR_ZONES.has(attr);
}

/** The modifier an attribute value amounts to, or null when the attribute doesn't act on hits directly. */
export function attrModifier(attr: AttrType, value: number, source: string): Modifier | null {
  const m = ATTR_ZONES.get(attr);
  return m ? { ...m, value, source } : null;
}

export function applies(m: Modifier, hit: HitContext): boolean {
  return (m.element === undefined || m.element === hit.element) &&
    (m.skillType === undefined || m.skillType === hit.skillType) &&
    (!m.staggeredOnly || hit.staggered) &&
    (!m.onlyKinds || (hit.kind !== undefined && m.onlyKinds.includes(hit.kind))) &&
    (!m.decorations || anyDecoration(m.decorations, hit.decorations));
}

/**
 * Whether a landing has any of the decorations. A loop of its own, not an arrow over `hit` in applies: a closure
 * capturing a parameter makes V8 allocate the function's context at every call (round 83: applies runs 23 times a
 * landing).
 */
function anyDecoration(wanted: readonly HitDecoration[], has: readonly HitDecoration[] | undefined): boolean {
  if (!has) return false;
  for (const d of wanted) if (has.includes(d)) return true;
  return false;
}

/** Sum of a zone's modifiers that apply to the hit. */
export function zoneSum(mods: readonly Modifier[], zone: Zone, hit: HitContext): number {
  let sum = 0;
  for (const m of mods) if (m.zone === zone && applies(m, hit)) sum += m.value;
  return sum;
}

/** Product of (1 + v) over a zone's modifiers that apply to the hit. */
export function zoneProduct(mods: readonly Modifier[], zone: Zone, hit: HitContext): number {
  let p = 1;
  for (const m of mods) if (m.zone === zone && applies(m, hit)) p *= 1 + m.value;
  return p;
}

// Sanity: ELEMENTS order must match the attribute blocks (50–55, 64–69, 70–75).
if (Attr.PhysicalDamageIncrease + ELEMENTS.indexOf("ether") !== Attr.EtherDamageIncrease || SKILL_TYPES.length !== 4) {
  throw new Error("attribute blocks and ELEMENTS are out of order");
}
