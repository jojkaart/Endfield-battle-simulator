// What the statuses an operator causes deal and do to the enemy (packages/lean/core/src/model.rs StatusHits, StatusEffects).
import { ELECTRIFICATION_DAMAGE_TAKEN, FPS, STATUS_FRAMES, corrosionShred, levelCoefficientAttr, reactionBase, type ReactionKind, type ReactionStatus } from "@efsim/engine";
import type { Classes } from "./classes.ts";
import type { Expressions } from "./expressions.ts";
import type { Team } from "./team.ts";
import { LEVELS, byElement, byReaction } from "./words.ts";

/** The damage of the statuses an operator causes, with the coefficient of their level. */
export function statusHits(team: Team, classes: Classes, operator: number): object {
  const hit = (kind: ReactionKind, element: string, level: number) => {
    const coefficient = team.panel(operator).attrs[levelCoefficientAttr(kind)]?.total;
    team.gaps.lackIf(coefficient === undefined, team.id(operator), `no level coefficient of ${kind}`);
    return { class: classes.ofStatus(operator, element, kind), strength: reactionBase(kind, level) * (coefficient ?? 0) };
  };
  return {
    burst: byElement((element) => hit("burst", element, 1)),
    reaction: byReaction((_reaction, element) => LEVELS.map((level) => hit("reaction", element, level))),
    combustionTick: LEVELS.map((level) => hit("combustionTick", "fire", level)),
    lift: hit("lift", "physical", 1),
    shatter: LEVELS.map((level) => hit("shatter", "physical", level)),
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
    corroded: LEVELS.map((level) => ({ atFirst: taken(level, 0), eachSecond: taken(level, 1000) - taken(level, 0), most: taken(level, minute) })),
  };
}
