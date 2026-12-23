// What only a press asks about: what a skill waits for, the frames on which another cuts it short, and which skills an
// operator's buttons can show.
import { SKILL_BUTTONS, priorityOf, timingOf, type KitSkill, type Predicate, type SkillTiming } from "@efsim/engine";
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
  const { specification } = timingOf(team.ctx, part.skillId);
  const inChain = part.kind === "basic" && specification === CHAIN_ATTACK;
  const available = specification === FINISHER ? { all: [part.available ?? { all: [] }, { not: { any: enhancedAttacks(team, operator) } }] } : part.available;
  return {
    available: expressions.condition(available, reader),
    shownByWindow: hasOwnWindow(team, operator, part.skillId),
    ring: part.pressRing === undefined ? null : team.buff(operator, part.pressRing),
    basic: inChain ? (part.chainStep ? "later" : "first") : null,
  };
}

/** When the attack button is one of the attacks a battle skill or an ultimate brings, and so no finisher (timing.ts enhancedBasic). */
function enhancedAttacks(team: Team, operator: number): Predicate[] {
  const groups = team.data.operators[team.id(operator)]?.skillGroups ?? {};
  return team.kit(operator).skills.flatMap(({ skillId, kind, available }) => {
    const isEnhanced = kind === "basic" && timingOf(team.ctx, skillId).specification === CHAIN_ATTACK && (groups[skillId] ?? "basic") !== "basic";
    return isEnhanced && available !== undefined ? [available] : [];
  });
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
  const goesOver = ways.map(({ from, to, skills, condition }) => {
    const into = (is: (skill: KitSkill) => boolean) => team.skillsOf(operator, (x) => skills.includes(x.skillId) && is(x));
    // The chain's next step has judged the condition; nothing else the core has remembers it.
    const isStep = (skill: KitSkill) => condition === null || skill.chainStep === true;
    team.gaps.lackIf(from < timing.exclusiveFrames && into((x) => !isStep(x)).length > 0, where, "a conditional window into a skill that is no next step");
    return { from, until: to, skills: into(isStep), asNextStep: condition !== null };
  });
  const heldOff = timing.channels.flatMap(({ from, to, finisher, cantCastSkill }) => (cantCastSkill ? [{ from, until: to, butUltimates: finisher === true }] : []));
  const marks = (timing.interruptibleFrom ?? []).filter((mark) => mark < timing.exclusiveFrames);
  return { priority: Math.min(priorityOf(timing), TOP_PRIORITY), goesOver, heldOff, exclusive: [...marks, timing.exclusiveFrames] };
}

/** The skills of each button of an operator, what replaces another first: one with a window of its own, one with a condition. */
export function buttonsOf(team: Team, operator: number): object {
  const { ctx } = team;
  const has = (is: (skill: KitSkill) => boolean) => team.skillsOf(operator, (skill) => !skill.followUpOnly && is(skill));
  const partOf = (skill: number) => team.skills[skill]?.part as KitSkill;
  const order = (skill: number) => (hasOwnWindow(team, operator, partOf(skill).skillId) ? 0 : partOf(skill).available ? 1 : 2);
  const buttons = SKILL_BUTTONS.map((button) => [button, has((skill) => skill.kind === button).sort((a, b) => order(a) - order(b))]);
  const named = `${team.id(operator)}_attack1`;
  const basic = (specification: number) => has((skill) => skill.kind === "basic" && !skill.chainStep && timingOf(ctx, skill.skillId).specification === specification);
  const firstAttacks = basic(CHAIN_ATTACK).sort((a, b) => Number(partOf(b).skillId === named) - Number(partOf(a).skillId === named));
  const changedAttacks = team.buffs.flatMap(({ operator: owner, part }, buff) => (owner === operator && part.basicAttack !== undefined ? [[buff, team.skill(operator, part.basicAttack)]] : []));
  return { ...Object.fromEntries(buttons), finishers: basic(FINISHER), firstAttacks, changedAttacks };
}

function hasOwnWindow(team: Team, operator: number, skillId: string): boolean {
  return team.ctx.ownWindows.get(team.id(operator))?.has(skillId) === true;
}
