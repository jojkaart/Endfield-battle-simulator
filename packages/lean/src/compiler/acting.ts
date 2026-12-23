// The actions that hit, and those on the operators' skills (packages/lean/core/src/triggers.rs): combo windows, jumps,
// hit-stops.
import { COMBO_WINDOW_FRAMES, FPS, heldFrames, skillCosts, type KitSkill } from "@efsim/engine";
import type { Compile } from "./actions.ts";

export const triggerHits: Compile<"hits"> = (parts, { kind: _kind, hits, now, world, ...rest }, reader) => {
  parts.team.gaps.rest(rest, "action hits", reader.where);
  parts.team.gaps.lackIf(now && hits.some(({ count }) => typeof count !== "number"), reader.where, "hits inside an event whose number the fight says");
  const triggered = hits.map((hit) => ({
    hit: parts.hits.add(world ? { ...hit, world } : hit, { reader, kind: hit.damageType, ofSkill: false }),
    damage: hit.fixedDamage === undefined ? null : parts.expressions.value(hit.fixedDamage, { ...reader, readsFight: false }),
  }));
  return { hits: { hits: triggered, now: now === true } };
};

export const openCombo: Compile<"openCombo"> = ({ team, expressions, skills: ofTeam }, { kind: _kind, skills: named, seconds, whileBuff, ...rest }, reader) => {
  team.gaps.rest(rest, "action openCombo", reader.where);
  const own = team.ctx.ownWindows.get(team.id(reader.operator));
  const isFor = (id: string) => (named ? named.includes(id) : !own?.has(id));
  const skills = team.skillsOf(reader.operator, (x) => x.kind === "combo" && isFor(x.skillId) && (named !== undefined || x.comboWindow !== false));
  const windows = named ? named.map((id) => ofTeam.windowFor(team.skill(reader.operator, id))) : [reader.operator];
  const lasts = seconds === undefined ? COMBO_WINDOW_FRAMES : Math.round(expressions.mustBeFixed(seconds, reader, "a window's length") * FPS);
  return {
    openCombo: {
      windows,
      skills,
      frames: seconds === undefined && whileBuff ? null : lasts,
      whileBuff: whileBuff ? team.buff(reader.operator, whileBuff) : null,
      notByOwnCombo: named === undefined,
    },
  };
};

export const judgeJump: Compile<"judgeJump"> = ({ team, skills }, { kind: _kind, skill: id, at, ...rest }, reader) => {
  team.gaps.rest(rest, "action judgeJump", reader.where);
  const skill = team.skill(reader.operator, id);
  const jump = skills.jumpAt(skill, at);
  return jump < 0 ? null : { judgeJump: { skill, jump } };
};

/** A skill one of the operator's own casts: it costs nothing and takes no Link, which skills.ts and the press it lacks say. */
export const followUp: Compile<"cast"> = ({ team, skills }, { kind: _kind, skill: id, ...rest }, reader) => {
  team.gaps.rest(rest, "action cast", reader.where);
  const skill = team.skill(reader.operator, id);
  const { followUpOnly, kind } = team.skills[skill]?.part as KitSkill;
  const { spCost, energyCost } = skillCosts(team.ctx, team.id(reader.operator), id, 0);
  const isFree = kind === "basic" && spCost + energyCost + (skills.cooldowns[skill] as number) === 0;
  const isTold = team.triggers.some(({ part: { on } }) => on.event === "cast" && on.followUp !== undefined && (on.kinds?.includes(kind) ?? true));
  team.gaps.lackIf(!followUpOnly && (!isFree || isTold), reader.where, "a follow-up that can be pressed too");
  return { cast: skill };
};

export const jumpNow: Compile<"jump"> = ({ team }, { kind: _kind, skill, from, until, to, ...rest }, reader) => {
  team.gaps.rest(rest, "action jump", reader.where);
  return { jump: { skill: team.skill(reader.operator, skill), from, until, to } };
};

export const cancelHits: Compile<"cancelHits"> = ({ team, hits }, { kind: _kind, trigger, ...rest }, reader) => {
  team.gaps.rest(rest, "action cancelHits", reader.where);
  return { cancelHits: hits.givenBy(reader.operator, trigger) };
};

/** What else the action has says where its scales are from. */
export const hitStop: Compile<"timeDilation"> = ({ team }, { scales, operator, target }, reader) => {
  team.gaps.lackIf(target && !operator, reader.where, "a hit-stop on the enemy alone");
  if (!operator) return null;
  const played = Math.ceil(scales.reduce((all, scale) => all + scale, 0));
  // What comes on its first frame it never holds, one that plays nothing of the skill neither.
  const held = [...Array.from({ length: Math.max(played, 1) }, (_, own) => heldFrames(scales, own)), heldFrames(scales)];
  return { hitStop: { length: scales.length, held, holdsEnemy: target ? scales.map((_, frozen) => heldFrames(scales.slice(frozen))) : [] } };
};
