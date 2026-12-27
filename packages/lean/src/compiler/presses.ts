// What only a press asks about: what a skill waits for, the frames on which another cuts it short, and which skills an
// operator's buttons can show.
import { SKILL_BUTTONS, SKILL_TYPES, priorityOf, timingOf, type KitSkill, type SkillTiming } from "@efsim/engine";
import type { Condition, Expressions, Reader } from "./expressions.ts";
import { FINISHER } from "./hits.ts";
import type { Owned, Team } from "./team.ts";

/** The game's number for the attacks of the basic chain (SkillTiming.specification). */
export const CHAIN_ATTACK = 1;
/** Above every other priority. */
const TOP_PRIORITY = 99;

/** What a press of a skill needs besides its costs; null: no press casts it. */
export function pressOf(team: Team, expressions: Expressions, { operator, part }: Owned<KitSkill>, reader: Reader): object | null {
  if (part.followUpOnly || (part.kind === "basic" && operator !== team.controlled && !team.takingControl.includes(operator))) return null;
  // The player looks at a button only when something happened or a time the state knows is over (noticing.rs).
  team.gaps.lackIf(JSON.stringify(part.available ?? null).includes('"currentAction"'), reader.where, "a button that asks how far a skill has played");
  return {
    available: expressions.condition(part.available, reader),
    shownByWindow: hasOwnWindow(team, operator, part.skillId),
    ring: part.pressRing === undefined ? null : team.buff(operator, part.pressRing),
    basic: isChainAttack(team, part) ? (part.chainStep ? "later" : "first") : null,
  };
}

export function isChainAttack({ ctx }: Team, { kind, skillId }: KitSkill): boolean {
  return kind === "basic" && timingOf(ctx, skillId).specification === CHAIN_ATTACK;
}

/** Frames on which a skill goes over into some others. */
export interface WayOver {
  readonly from: number;
  readonly to: number;
  readonly skills: readonly string[];
  /** Judged as the skill starts. */
  readonly condition: Condition;
}

/** A skill's windows: a conditional one only where the kit says when. */
export function waysOver(team: Team, expressions: Expressions, { part }: Owned<KitSkill>, reader: Reader): WayOver[] {
  return timingOf(team.ctx, part.skillId).windows.flatMap(({ from, to, skills, conditional }) => {
    if (!conditional) return [{ from, to, skills, condition: null }];
    const ofKit = part.windows?.find((window) => window.from === from);
    if (!ofKit) return [];
    const { from: _from, if: when, ...rest } = ofKit;
    team.gaps.rest(rest, "skill window", reader.where);
    return [{ from, to, skills, condition: expressions.condition(when, reader) }];
  });
}

/** When a skill makes way for another. */
export function interruptions(team: Team, operator: number, timing: SkillTiming, ways: readonly WayOver[], where: string): object {
  team.gaps.lackIf(team.takingControlBySkill.includes(operator) && !team.watched && timing.channels.some((x) => x.cantSwitch), where, "a skill that holds off a swap from who takes control");
  const goesOver = ways.map(({ from, to, skills, condition }) => {
    const all = team.skillsOf(operator, (skill) => skills.includes(skill.skillId));
    // The chain's next step has judged the condition; nothing else the core has remembers it.
    const into = condition === null ? all : all.filter((skill) => team.skills[skill]?.part.chainStep);
    team.gaps.lackIf(from < timing.exclusiveFrames && into.length < all.length, where, "a conditional window into a skill that is no next step");
    return { from, until: to, skills: into, asNextStep: condition !== null };
  });
  const heldOff = timing.channels.flatMap(({ from, to, finisher, cantCastSkill, forbids, whileControlled }) => {
    const kinds = SKILL_TYPES.filter((kind) => (cantCastSkill && !(finisher && kind === "ultimate")) || forbids?.includes(kind));
    return kinds.length > 0 ? [{ from, until: to, kinds, whileControlled: whileControlled === true }] : [];
  });
  const marks = (timing.interruptibleFrom ?? []).filter((mark) => mark < timing.exclusiveFrames);
  return { priority: Math.min(priorityOf(timing), TOP_PRIORITY), goesOver, heldOff, exclusive: [...marks, timing.exclusiveFrames] };
}

/** The skills of each button of an operator, what replaces another first: one with a window of its own, one with a condition. */
export function buttonsOf(team: Team, expressions: Expressions, operator: number): object {
  const groups = team.data.operators[team.id(operator)]?.skillGroups ?? {};
  const has = (is: (skill: KitSkill) => boolean) => team.skillsOf(operator, (skill) => !skill.followUpOnly && is(skill));
  const partOf = (skill: number) => team.skills[skill]?.part as KitSkill;
  const order = (skill: number) => (hasOwnWindow(team, operator, partOf(skill).skillId) ? 0 : partOf(skill).available ? 1 : 2);
  const buttons = SKILL_BUTTONS.map((button) => [button, has((skill) => skill.kind === button).sort((a, b) => order(a) - order(b))]);
  const named = `${team.id(operator)}_attack1`;
  const firstAttacks = attacksOf(team, operator, CHAIN_ATTACK).sort((a, b) => Number(partOf(b).skillId === named) - Number(partOf(a).skillId === named));
  const changedAttacks = team.buffs.flatMap(({ operator: owner, part }, buff) => (owner === operator && part.basicAttack !== undefined ? [[buff, team.skill(operator, part.basicAttack)]] : []));
  const brought = has((skill) => isChainAttack(team, skill) && (groups[skill.skillId] ?? "basic") !== "basic");
  const reader = { operator, skillId: "", where: `${team.id(operator)} attack button`, readsFight: true, event: [] };
  const enhanced = { any: brought.flatMap((skill) => partOf(skill).available ?? []).map((when) => expressions.condition(when, reader)) };
  // The engine asks such a buff too, by which of several was given first: the same as long as the attack waits for it.
  const waitsFor = (skill: number, buff: number) => JSON.stringify(partOf(skill).available) === JSON.stringify({ buffActive: team.buffs[buff]?.part.id });
  team.gaps.lackIf(changedAttacks.some(([buff = 0, skill = 0]) => brought.includes(skill) && !waitsFor(skill, buff)), reader.where, "a buff that makes it another skill's attack, which doesn't wait for that buff");
  return { ...Object.fromEntries(buttons), finishers: finishersOf(team, operator), firstAttacks, enhanced, changedAttacks };
}

/** The skills the attack button starts, but for a chain's next steps. */
function attacksOf(team: Team, operator: number, specification: number): number[] {
  return team.skillsOf(operator, (skill) => !skill.followUpOnly && skill.kind === "basic" && !skill.chainStep && timingOf(team.ctx, skill.skillId).specification === specification);
}

export function finishersOf(team: Team, operator: number): number[] {
  return attacksOf(team, operator, FINISHER);
}

function hasOwnWindow(team: Team, operator: number, skillId: string): boolean {
  return team.ctx.ownWindows.get(team.id(operator))?.has(skillId) === true;
}
