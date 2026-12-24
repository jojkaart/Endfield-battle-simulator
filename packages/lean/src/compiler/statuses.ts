// What the statuses an operator causes deal and do to the enemy (packages/lean/core/src/model.rs StatusHits, StatusEffects).
import {
  BREACH_DAMAGE_TAKEN,
  ELECTRIFICATION_DAMAGE_TAKEN,
  FPS,
  PHYSICAL_FRAMES,
  STATUS_FRAMES,
  corrosionShred,
  levelCoefficientAttr,
  reactionBase,
  type PhysicalStatus,
  type ReactionKind,
  type ReactionStatus,
} from "@efsim/engine";
import type { Classes } from "./classes.ts";
import { times, type Expressions, type Value } from "./expressions.ts";
import type { Team } from "./team.ts";
import { LEVELS, byElement, byPhysical, byReaction } from "./words.ts";

/** What an operator's level makes of the damage of the statuses they cause. */
export function levelCoefficient(team: Team, operator: number, kind: ReactionKind): number {
  const coefficient = team.panel(operator).attrs[levelCoefficientAttr(kind)]?.total;
  team.gaps.lackIf(coefficient === undefined, team.id(operator), `no level coefficient of ${kind}`);
  return coefficient ?? 0;
}

/**
 * The damage of the statuses an operator causes, with the coefficient of their level, and their Stagger; `factor`: what a
 * kit makes of one's damage, `staggerFactor` what their Stagger is multiplied by.
 */
export function statusHits(team: Team, classes: Classes, operator: number, factor: (status: PhysicalStatus) => number, staggerFactor: Value): object {
  const { lift, knockdown } = team.data.constants.statusStagger;
  const byLevel = (kind: ReactionKind, element: string, levels: readonly number[] = LEVELS, times = 1) => {
    const number = classes.ofStatus(operator, element, kind);
    const coefficient = levelCoefficient(team, operator, kind);
    return levels.map((level) => ({ class: number, strength: reactionBase(kind, level) * coefficient * times }));
  };
  return {
    burst: byElement((element) => byLevel("burst", element, [1])[0]),
    reaction: byReaction((_reaction, element) => byLevel("reaction", element)),
    combustionTick: byLevel("combustionTick", "fire"),
    physical: byPhysical((status) => byLevel(status, "physical", LEVELS, factor(status))),
    shatter: byLevel("shatter", "physical"),
    stagger: byPhysical((status) => times(staggerFactor, { lift, knockdown, crush: 0, breach: 0 }[status])),
  };
}

/** What a kit makes of the reactions its operator causes: how much longer they last, and their limit's factor. */
export type Tweaks = ReadonlyMap<ReactionStatus, { readonly longer: number; readonly limit: number }>;

export function tweaksOf(team: Team, expressions: Expressions, operator: number): Tweaks {
  const { statusTweaks = [] } = team.kit(operator);
  return new Map(statusTweaks.map(({ status, extraSeconds, capScale, skill, ...rest }) => {
    const reader = { operator, skillId: skill ?? "", where: `${team.id(operator)} status tweaks`, readsFight: false, event: [] };
    team.gaps.rest(rest, "status tweak", reader.where);
    const fixed = (value: typeof capScale, without: number) => (value === undefined ? without : expressions.mustBeFixed(value, reader, "a status tweak"));
    return [status, { longer: Math.round(fixed(extraSeconds, 0) * FPS), limit: fixed(capScale, 1) }];
  }));
}

/** What those statuses do to the enemy, by level; Arts Intensity raises it as they are made. */
export function statusEffects(tweaks: Tweaks): object {
  const limit = tweaks.get("corrosion")?.limit ?? 1;
  /** Long after its start, so that it has reached its limit. */
  const minute = 60_000;
  const taken = (level: number, ms: number) => corrosionShred(level, ms, 0, limit) / 100;
  return {
    reactionFrames: byReaction((reaction) => STATUS_FRAMES[reaction].map((frames) => frames + (tweaks.get(reaction)?.longer ?? 0))),
    electrified: ELECTRIFICATION_DAMAGE_TAKEN,
    breachFrames: PHYSICAL_FRAMES.breach,
    breached: BREACH_DAMAGE_TAKEN,
    corroded: LEVELS.map((level) => ({ atFirst: taken(level, 0), eachSecond: taken(level, 1000) - taken(level, 0), most: taken(level, minute) })),
  };
}
