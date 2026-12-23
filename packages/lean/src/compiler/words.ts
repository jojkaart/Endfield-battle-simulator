// The words both languages use (packages/lean/core/src/kinds.rs): each list is declared here once, and what there is one
// of for each of its words crosses the border by name.
import type { ArtsElement, PhysicalStatus, ReactionStatus, SkillType } from "@efsim/engine";

const SKILL_KINDS: readonly (SkillType | "none")[] = ["basic", "battle", "combo", "ultimate", "none"];
export const ELEMENTS: readonly ArtsElement[] = ["fire", "pulse", "cryst", "natural"];
/** An element as a rule list names it: by the game's word for it, or the data's. */
export function elementNamed(name: string): ArtsElement | undefined {
  const words: Readonly<Record<string, ArtsElement>> = { cryo: "cryst", electric: "pulse", heat: "fire", nature: "natural" };
  return words[name] ?? ELEMENTS.find((element) => element === name);
}

/** The reactions, by the element that makes each of another's infliction. */
export const REACTION_OF: Readonly<Record<ArtsElement, ReactionStatus>> = {
  fire: "combustion",
  pulse: "electrification",
  cryst: "solidification",
  natural: "corrosion",
};
const PHYSICALS: readonly PhysicalStatus[] = ["lift", "knockdown", "crush", "breach"];
/** The levels of a status, and the stacks of an infliction or of Vulnerable. */
export const LEVELS = [1, 2, 3, 4] as const;

export function bySkillKind<T>(one: (kind: SkillType | "none") => T): Record<string, T> {
  return Object.fromEntries(SKILL_KINDS.map((kind) => [kind, one(kind)]));
}

export function byElement<T>(one: (element: ArtsElement) => T): Record<string, T> {
  return Object.fromEntries(ELEMENTS.map((element) => [element, one(element)]));
}

export function byReaction<T>(one: (reaction: ReactionStatus, element: ArtsElement) => T): Record<string, T> {
  return Object.fromEntries(ELEMENTS.map((element) => [REACTION_OF[element], one(REACTION_OF[element], element)]));
}

export function byPhysical<T>(one: (status: PhysicalStatus) => T): Record<string, T> {
  return Object.fromEntries(PHYSICALS.map((status) => [status, one(status)]));
}
