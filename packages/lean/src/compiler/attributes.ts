// Buffs on attributes that no zone of a hit's damage is named after.
import { ATK_ATTRIBUTES, Attr, atkAttributeBonus, percentOfLine, type AttrType, type KitBuff, type KitBuffModifier, type StatLine, type ValueExpr } from "@efsim/engine";
import { ALL_HITS, type Modifier } from "./classes.ts";
import type { OwnedBuff, Team } from "./team.ts";

/** Attributes no simulated number reads: Haste, and an operator's own defence (a hit whose damage is made of it is refused, expressions.ts). */
const INERT: ReadonlySet<number> = new Set([Attr.Def, Attr.KeywordSpeedUpScalar, Attr.WeaknessDmgScalar, Attr.ShelterDmgScalar]);
/** Attributes a number of its own reads (Buffs, `attribute` and `fasterCooldowns`). */
const READ_APART: ReadonlySet<number> = new Set([Attr.PoiseDamageOutputScalar, Attr.UltimateSpGainScalar, Attr.AtbCostAddition, Attr.ComboSkillCooldownRecoveryScalar]);

const isBehindAtk = ({ zone, attr }: KitBuffModifier) => zone === undefined && attr !== undefined && ATK_ATTRIBUTES.has(attr);

/** Whether the compiler knows what a buff on an attribute without a zone does. */
export function isKnown({ target }: KitBuff, modifier: KitBuffModifier): boolean {
  const { attr = -1, percent } = modifier;
  if (target === "enemy") return INERT.has(attr) && attr !== Attr.Def;
  // A speed is 1 in every panel, so that a percentage of it is as much more.
  const isAmount = !percent || attr === Attr.ComboSkillCooldownRecoveryScalar;
  return INERT.has(attr) || isBehindAtk(modifier) || (READ_APART.has(attr) && isAmount);
}

/**
 * What a buff on Strength, Agility, Intellect or Will adds to what they multiply ATK by. They count by whole points, so two
 * such buffs together don't add what each does alone: the second makes up for it while the first is on.
 */
export function raisingAttributes(team: Team, buff: OwnedBuff, fixed: (value: ValueExpr, of: OwnedBuff) => number, where: string): Modifier[] {
  const raises = ({ part }: OwnedBuff) => part.modifiers.some(isBehindAtk);
  if (!raises(buff)) return [];
  const all = team.buffs.filter((x) => raises(x) && (x.operator === buff.operator || x.part.target !== "self"));
  const [first] = all as [OwnedBuff];
  const isPlain = ({ part }: OwnedBuff) => part.target === "self" && (part.maxStacks ?? part.instances ?? part.stackGroup ?? part.consumedBy) === undefined;
  team.gaps.lackIf(all.length > 2 || !all.every(isPlain), where, "attributes raised for a teammate, in layers or by three buffs");
  team.gaps.lackIf(buff.part.modifiers.some((x) => isBehindAtk(x) && (x.if ?? x.elements ?? x.skillType ?? x.onlyKinds ?? x.decorations)), where, "attributes raised for some hits");
  const panel = team.panel(buff.operator);
  const bonus = (on: readonly OwnedBuff[]) => {
    const points = (attribute: AttrType) => {
      const line = panel.attrs[attribute] as StatLine;
      const raising = on.flatMap((of) => of.part.modifiers.filter((x) => isBehindAtk(x) && x.attr === attribute).map((x) => ({ percent: x.percent, amount: fixed(x.value, of) })));
      return raising.reduce((sum, { percent, amount }) => sum + (percent ? percentOfLine(amount, line) : amount), 0);
    };
    return atkAttributeBonus(team.data, panel, panel.atk.floorAttributes, points).attributeBonus;
  };
  const alone: Modifier = { ...ALL_HITS, zone: "attribute", amount: bonus([buff]) - bonus([]) };
  if (buff === first) return [alone];
  const beside = bonus(all) - bonus([first]) - alone.amount;
  return [alone, { ...alone, amount: beside, conditions: team.builds.map(() => ({ buff: team.buffs.indexOf(first) })) }];
}
