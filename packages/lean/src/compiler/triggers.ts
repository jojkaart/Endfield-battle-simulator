// Triggers: when each acts and what it does.
import { FPS, triggerSkillId, type KitTrigger, type Predicate, type TriggerAction } from "@efsim/engine";
import type { Action, ActionOf, Compile, Parts } from "./actions.ts";
import { cancelHits, followUp, hitStop, judgeJump, jumpNow, openCombo, triggerHits } from "./acting.ts";
import { numbersOf } from "./expressions.ts";
import { changeCooldowns, endBuff, extendBuff, gainStacks, giveBuff, giveEnergy, giveHeal, giveSp } from "./giving.ts";
import type { Giver } from "./hits.ts";
import type { Owned } from "./team.ts";

/** The kinds of action the core knows. */
const DEEDS: { readonly [Kind in TriggerAction["kind"]]?: Compile<Kind> } = {
  buff: giveBuff,
  cancelHits,
  cast: followUp,
  choose,
  clearEnergy: () => "clearEnergy",
  cooldown: changeCooldowns,
  endAction: () => "endSkill",
  endBuff,
  energy: giveEnergy,
  extendBuff,
  gain: gainStacks,
  heal: giveHeal,
  hits: triggerHits,
  judgeJump,
  jump: jumpNow,
  openCombo,
  sp: giveSp,
  timeDilation: hitStop,
};

/** When a landing lets it act (model.rs Phase); null: before a damage its event doesn't come with. */
function phaseOf({ on, beforeDamage }: KitTrigger): string | null {
  switch (on.event) {
    case "inflictionApplied":
      return beforeDamage ? "infliction" : "afterDamage";
    case "physicalStatus":
      return beforeDamage ? "beforeDamage" : "onLift";
    case "burst":
    case "reaction":
    case "inflictionConsumed":
    case "vulnerable":
    case "control":
      return beforeDamage ? "beforeDamage" : "afterDamage";
    default:
      return beforeDamage ? null : "afterDamage";
  }
}

/** The events a hit's cast lands (model.rs `Per`): on another one the engine counts nothing per cast. */
const LANDED_BY_CASTS: ReadonlySet<string> = new Set(["hit", "inflictionApplied", "physicalStatus"]);

/** How long it doesn't act again: its cooldown, and once a cast or once a fight as a cooldown that never ends. */
function limitsOf({ team, expressions }: Parts, { cooldown, cooldownClock, cooldownPer, maxPerCast, maxCount, on }: KitTrigger, reader: Giver): object[] {
  const limits: object[] = [];
  const { gaps } = team;
  const frames = cooldown === undefined ? 0 : Math.round(expressions.mustBeFixed(cooldown, reader, "a trigger's cooldown") * FPS);
  if (frames > 0) limits.push({ frames, onWorldClock: cooldownClock === "world", per: cooldownPer === undefined ? "trigger" : "operator" });
  gaps.lackIf((maxPerCast ?? 1) !== 1 || (maxCount ?? 1) !== 1, reader.where, "a trigger that acts so many times");
  gaps.lackIf(maxPerCast !== undefined && !LANDED_BY_CASTS.has(on.event), reader.where, `maxPerCast on ${on.event}`);
  if (maxPerCast !== undefined) limits.push({ frames: null, onWorldClock: false, per: "cast" });
  if (maxCount !== undefined) limits.push({ frames: null, onWorldClock: false, per: "trigger" });
  return limits;
}

/** The team's triggers, in their order. */
export function compileTriggers(parts: Parts): object[] {
  return parts.team.triggers.map((trigger) => compileTrigger(parts, trigger));
}

function compileTrigger(parts: Parts, { operator, part }: Owned<KitTrigger>): object {
  const { team, expressions } = parts;
  const where = `${team.id(operator)} trigger ${part.id}`;
  const {
    id,
    on,
    by,
    if: condition,
    afterHits,
    beforeDamage: _beforeDamage,
    chance,
    cooldown: _cooldown,
    cooldownClock: _cooldownClock,
    cooldownPer: _cooldownPer,
    delay,
    detached,
    launch,
    awaited,
    maxCount: _maxCount,
    maxPerCast: _maxPerCast,
    skill: _skill,
    do: actions,
    ...rest
  } = part;
  team.gaps.rest(rest, "trigger", where);
  const phase = phaseOf(part);
  team.gaps.lackIf(phase === null, where, `beforeDamage on ${on.event}`);
  const reader = { operator, skillId: triggerSkillId(team.id(operator), part), from: id, where, readsFight: true, event: numbersOf(on) };
  const ofCast = !detached || launch !== undefined;
  return {
    owner: operator,
    phase,
    onlyFrom: ("fromKinds" in on && on.fromKinds) || null,
    byControlled: by === "controlled",
    condition: expressions.condition(on.event === "stackAtLeast" ? withStack(on, condition) : condition, reader),
    chance: chance === undefined ? null : expressions.mustBeFixed(chance, reader, "a trigger's chance"),
    limits: limitsOf(parts, part, reader),
    delay: delay || afterHits ? { frames: delay ?? 0, afterHits: afterHits === true, ofCast, leaves: launch ?? null, awaited: awaited === true || launch !== undefined } : null,
    actions: actions.flatMap((action) => compileAction(parts, action, reader)),
  };
}

/** It hears every change of its stack (listeners.ts) and waits for so many of it. */
function withStack({ stack, atLeast }: Extract<KitTrigger["on"], { event: "stackAtLeast" }>, condition: Predicate | undefined): Predicate {
  return { all: [{ stack, atLeast }, ...(condition ? [condition] : [])] };
}

function choose(parts: Parts, { kind: _kind, options, ...rest }: ActionOf<"choose">, reader: Giver): object {
  parts.team.gaps.rest(rest, "action choose", reader.where);
  return {
    choose: options.map(({ weight, do: actions, ...other }) => {
      parts.team.gaps.rest(other, "an option of choose", reader.where);
      return { weight: parts.expressions.value(weight, reader), actions: actions.flatMap((action) => compileAction(parts, action, reader)) };
    }),
  };
}

function compileAction(parts: Parts, action: TriggerAction, reader: Giver): object[] {
  const { if: when, off, ...rest } = action;
  if (off) return [];
  const condition = parts.expressions.condition(when, reader);
  if (condition === "never") return [];
  const compile = DEEDS[action.kind] as ((parts: Parts, action: Action, reader: Giver) => object | string | null) | undefined;
  parts.team.gaps.lackIf(!compile, reader.where, `action ${action.kind}`);
  const what = compile?.(parts, rest, reader) ?? null;
  return what === null ? [] : [{ condition, what }];
}
