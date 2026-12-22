// The actions that give and take (packages/lean/core/src/giving.rs): buffs, SP, cooldowns.
import { FPS, type HealTarget, type SkillType, type ValueExpr } from "@efsim/engine";
import type { ActionOf, Compile, Parts, Without } from "./actions.ts";
import { times, type Value } from "./expressions.ts";
import type { Giver } from "./hits.ts";
import type { Team } from "./team.ts";
import { bySkillKind } from "./words.ts";

export const giveBuff: Compile<"buff"> = ({ team, buffs }, { kind: _kind, buff, ...rest }, reader) => {
  team.gaps.rest(rest, "action buff", reader.where);
  const number = team.buff(reader.operator, buff);
  return buffs.neverLasts(number) ? null : { giveBuff: number };
};

export const endBuff: Compile<"endBuff"> = ({ team }, { kind: _kind, buff, layers, ...rest }, reader) => {
  team.gaps.rest(rest, "action endBuff", reader.where);
  team.gaps.lackIf(layers !== undefined, reader.where, "ending some of a buff's layers");
  return { endBuff: team.buff(reader.operator, buff) };
};

export const extendBuff: Compile<"extendBuff"> = ({ team, expressions }, { kind: _kind, buff, seconds, ...rest }, reader) => {
  team.gaps.rest(rest, "action extendBuff", reader.where);
  return { extendBuff: { buff: team.buff(reader.operator, buff), frames: times(expressions.value(seconds, reader), FPS) } };
};

export const giveSp: Compile<"sp"> = ({ team, hits }, { kind: _kind, value, spKind, ...rest }, reader) => {
  team.gaps.rest(rest, "action sp", reader.where);
  const gains = bySkillKind((of) => hits.spGain(value, reader, of, spKind));
  return gains.none === null ? null : { giveSp: gains };
};

export const giveHeal: Compile<"heal"> = ({ team }, { kind: _kind, target, healKind, ...rest }, reader) => {
  team.gaps.rest(rest, "action heal", reader.where);
  const heal = healOf(team, target, healKind ?? "none", reader.operator);
  return heal && { heal };
};

/** A heal (model/effects.rs); null: no trigger of the team asks for one. */
export function healOf(team: Team, target: HealTarget, kind: SkillType | "none", healer: number): object | null {
  if (!team.triggers.some(({ part }) => part.on.event === "heal")) return null;
  const all = team.builds.map((_, operator) => operator);
  const whom = target === "self" ? { operators: [healer] } : target === "team" ? { operators: all } : target;
  return { whom, kind };
}

export const changeCooldowns: Compile<"cooldown"> = (parts, { kind: _kind, who, skills: ofKind, ...change }, reader) => {
  const { team } = parts;
  team.gaps.lackIf(who === "eventOperator", reader.where, "a cooldown of the event's operator");
  const { slot, ...others } = typeof who === "object" ? who : { slot: -1 };
  team.gaps.rest(others, "action cooldown.who", reader.where);
  const whose = who === "self" ? reader.operator : slot;
  const skills = team.skills.flatMap(({ operator, part }, skill) => {
    if (part.kind !== ofKind || operator !== whose) return [];
    return [[skill, framesOf(parts, change, parts.skills.cooldowns[skill] as number, reader)]];
  });
  const set = "set" in change || "setFraction" in change;
  return skills.length === 0 ? null : { changeCooldowns: { skills, set } };
};

type CooldownChange = Without<ActionOf<"cooldown">, "kind" | "who" | "skills">;

/** What a cooldown changes by, or is set to: seconds, or a share of the skill's own. */
function framesOf({ team, expressions }: Parts, change: CooldownChange, cooldown: number, reader: Giver): Value {
  const read = (value: ValueExpr, frames: number, rest: object) => {
    team.gaps.rest(rest, "action cooldown", reader.where);
    return times(expressions.value(value, reader), frames);
  };
  if ("seconds" in change) {
    const { seconds, ...rest } = change;
    return read(seconds, FPS, rest);
  }
  if ("set" in change) {
    const { set, ...rest } = change;
    return read(set, FPS, rest);
  }
  if ("fraction" in change) {
    const { fraction, ...rest } = change;
    return read(fraction, cooldown, rest);
  }
  const { setFraction, ...rest } = change;
  return read(setFraction, cooldown, rest);
}
