// Triggers: when each acts and what it does.
import { FPS, triggerSkillId, type KitTrigger, type Predicate, type TriggerAction } from "@efsim/engine";
import type { Action, ActionOf, Compile, Parts } from "./actions.ts";
import { cancelHits, followUp, hitStop, judgeJump, jumpNow, openCombo, triggerHits } from "./acting.ts";
import { apply } from "./applies.ts";
import { NEVER, numbersOf } from "./expressions.ts";
import { changeCooldowns, endBuff, endControl, extendBuff, gainStacks, giveBuff, giveEnergy, giveHeal, giveSp } from "./giving.ts";
import type { Giver } from "./hits.ts";
import type { Owned } from "./team.ts";

/** The kinds of action the core knows. */
const DEEDS: { readonly [Kind in TriggerAction["kind"]]?: Compile<Kind> } = {
  apply,
  buff: giveBuff,
  cancelHits,
  cast: followUp,
  choose,
  clearEnergy: () => "clearEnergy",
  cooldown: changeCooldowns,
  endAction: () => "endSkill",
  endBuff,
  endControl,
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

/** The events that come before a hit's damage, so that a trigger on one can act before it (events.rs Phase). */
const BEFORE_DAMAGE: ReadonlySet<string> = new Set([
  "burst",
  "control",
  "inflictionApplied",
  "inflictionConsumed",
  "physicalStatus",
  "reaction",
  "shatter",
  "statusConsumed",
  "vulnerable",
]);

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
    beforeDamage = false,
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
  team.gaps.lackIf(beforeDamage && !BEFORE_DAMAGE.has(on.event), where, `beforeDamage on ${on.event}`);
  // The engine asks before it did, the core would after.
  team.gaps.lackIf(on.event === "cast" && by === "controlled" && team.takingControl.length > 0, where, "the controlled operator's cast where one takes control");
  if (on.event === "comboCooldownEnded") checkCooldownEnd(parts, operator, where);
  // A Link comes to the team at once: the core knows only who gave it.
  const asksWhom = () => by === "controlled" || part.cooldownPer !== undefined || /"event(Subject|Operator)"/.test(JSON.stringify([condition ?? null, actions]));
  team.gaps.lackIf(on.event === "linkGained" && asksWhom(), where, "whom a Link comes to");
  const reader: Giver = { operator, skillId: triggerSkillId(team.id(operator), part), from: id, where, readsFight: true, event: numbersOf(on) };
  // An action knows what those before it used up.
  const ofActions: Giver = { ...reader, event: [...reader.event, "consumed"] };
  const ofCast = !detached || launch !== undefined;
  return {
    owner: operator,
    beforeDamage,
    onInfliction: on.event === "inflictionApplied",
    onlyFrom: ("fromKinds" in on && on.fromKinds) || null,
    condition: expressions.condition(allOf(part), reader),
    chance: chance === undefined ? null : expressions.mustBeFixed(chance, reader, "a trigger's chance"),
    limits: limitsOf(parts, part, reader),
    delay: delay || afterHits ? { frames: delay ?? 0, afterHits: afterHits === true, ofCast, leaves: launch ?? null, awaited: awaited === true || launch !== undefined } : null,
    actions: actions.flatMap((action) => compileAction(parts, action, ofActions)),
  };
}

/** Its condition, with what it asks of its event: listeners.ts lets it hear every change of its stack, and anyone's deeds. */
function allOf({ on, by, if: condition }: KitTrigger): Predicate | undefined {
  const all: Predicate[] = condition ? [condition] : [];
  if (on.event === "stackAtLeast") all.unshift({ stack: on.stack, atLeast: on.atLeast });
  if (by === "controlled") all.unshift({ eventOperator: { controlled: true } });
  return all.length > 1 ? { all } : all[0];
}

/** The core knows when the cooldown of an operator's own window is over (giving.rs), but not at a changing speed. */
function checkCooldownEnd({ team, skills, buffs }: Parts, operator: number, where: string): void {
  const [own, ...others] = skills.windows.filter((window) => window.operator === operator);
  team.gaps.lackIf(own?.skills.length === 0 || others.length > 0, where, "the end of a combo's cooldown without its operator's own window alone");
  team.gaps.lackIf(buffs.fasterCooldowns().some((faster) => faster.skills.some((skill) => own?.skills.includes(skill))), where, "the end of a cooldown that a buff of its operator's makes faster");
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
  if (condition === NEVER) return [];
  const compile = DEEDS[action.kind] as ((parts: Parts, action: Action, reader: Giver) => object | string | null) | undefined;
  parts.team.gaps.lackIf(!compile, reader.where, `action ${action.kind}`);
  const what = compile?.(parts, rest, reader) ?? null;
  return what === null ? [] : [{ condition, what }];
}
