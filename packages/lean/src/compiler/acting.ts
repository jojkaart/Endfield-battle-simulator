// The actions that hit, and those on the operators' skills (packages/lean/core/src/triggers.rs): combo windows, jumps,
// hit-stops.
import { COMBO_WINDOW_FRAMES, FPS, heldFrames } from "@efsim/engine";
import type { Compile } from "./actions.ts";

export const triggerHits: Compile<"hits"> = (parts, { kind: _kind, hits, now, ...rest }, reader) => {
  parts.team.gaps.rest(rest, "action hits", reader.where);
  const triggered = hits.map((hit) => ({
    hit: parts.hits.add(hit, { reader, kind: hit.damageType, ofSkill: false }),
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

/** What else the action has says where its scales are from. */
export const hitStop: Compile<"timeDilation"> = ({ team }, { scales, operator, target }, reader) => {
  team.gaps.lackIf(target, reader.where, "a hit-stop on the target");
  if (!operator) return null;
  const played = Math.ceil(scales.reduce((all, scale) => all + scale, 0));
  const held = [...Array.from({ length: played }, (_, own) => heldFrames(scales, own)), heldFrames(scales)];
  return { hitStop: { length: scales.length, held } };
};
