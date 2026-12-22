// Triggers: when each acts and what it does.
import { COMBO_WINDOW_FRAMES, FPS, triggerSkillId, type KitTrigger, type TriggerAction, type ValueExpr } from "@efsim/engine";
import type { Buffs } from "./buffs.ts";
import { numbersOf, times, type Expressions, type Value } from "./expressions.ts";
import type { Giver, Hits } from "./hits.ts";
import type { Skills } from "./skills.ts";
import type { Owned, Team } from "./team.ts";
import { bySkillKind } from "./words.ts";

type Without<T, Fields extends string> = T extends unknown ? Omit<T, Fields> : never;
/** What an action is besides when it acts. */
type Action = Without<TriggerAction, "if" | "off">;
type ActionOf<Kind extends TriggerAction["kind"]> = Extract<Action, { readonly kind: Kind }>;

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

export class Triggers {
  readonly list: readonly object[];
  private readonly team: Team;
  private readonly expressions: Expressions;
  private readonly buffs: Buffs;
  private readonly hits: Hits;
  private readonly skills: Skills;

  constructor(team: Team, expressions: Expressions, parts: { readonly buffs: Buffs; readonly hits: Hits; readonly skills: Skills }) {
    this.team = team;
    this.expressions = expressions;
    this.buffs = parts.buffs;
    this.hits = parts.hits;
    this.skills = parts.skills;
    this.list = team.triggers.map((trigger) => this.trigger(trigger));
  }

  private trigger({ operator, part }: Owned<KitTrigger>): object {
    const where = `${this.team.id(operator)} trigger ${part.id}`;
    const { id, on, by, if: condition, beforeDamage: _beforeDamage, delay, detached, launch, awaited, skill: _skill, do: actions, ...rest } = part;
    this.team.gaps.rest(rest, "trigger", where);
    this.team.gaps.lackIf(by === "controlled", where, "a trigger by the controlled operator");
    this.team.gaps.lackIf(delay !== undefined && on.event !== "cast", where, "a delay on an event that isn't a cast");
    const phase = phaseOf(part);
    this.team.gaps.lackIf(phase === null, where, `beforeDamage on ${on.event}`);
    const reader = { operator, skillId: triggerSkillId(this.team.id(operator), part), from: id, where, readsFight: true, event: numbersOf(on) };
    const ofCast = !detached || launch !== undefined;
    return {
      owner: operator,
      phase,
      condition: this.expressions.condition(condition, reader),
      delay: delay ? { frames: delay, ofCast, leaves: launch ?? null, awaited: awaited === true || launch !== undefined } : null,
      actions: actions.flatMap((action) => this.action(action, reader)),
    };
  }

  private action(action: TriggerAction, reader: Giver): object[] {
    const { if: when, off, ...rest } = action;
    if (off) return [];
    const condition = this.expressions.condition(when, reader);
    if (condition === "never") return [];
    const what = this.deed(rest, reader);
    return what === null ? [] : [{ condition, what }];
  }

  /** What an action does; null: nothing in a simulated fight. */
  private deed(action: Action, reader: Giver): object | null {
    const { team, expressions } = this;
    const ofBuff = (id: string) => team.buff(reader.operator, id);
    const check = (rest: object) => team.gaps.rest(rest, `action ${action.kind}`, reader.where);
    switch (action.kind) {
      case "openCombo":
        return this.openCombo(action, reader);
      case "cooldown":
        return this.cooldowns(action, reader);
      case "sp":
        return this.sp(action, reader);
      case "buff": {
        const { kind: _kind, buff, ...rest } = action;
        check(rest);
        return this.buffs.neverLasts(ofBuff(buff)) ? null : { giveBuff: ofBuff(buff) };
      }
      case "endBuff": {
        const { kind: _kind, buff, layers, ...rest } = action;
        check(rest);
        team.gaps.lackIf(layers !== undefined, reader.where, "ending some of a buff's layers");
        return { endBuff: ofBuff(buff) };
      }
      case "extendBuff": {
        const { kind: _kind, buff, seconds, ...rest } = action;
        check(rest);
        return { extendBuff: { buff: ofBuff(buff), frames: times(expressions.value(seconds, reader), FPS) } };
      }
      case "hits": {
        const { kind: _kind, hits, now, ...rest } = action;
        check(rest);
        const triggered = hits.map((hit) => ({
          hit: this.hits.add(hit, { reader, kind: hit.damageType, ofSkill: false }),
          damage: hit.fixedDamage === undefined ? null : expressions.value(hit.fixedDamage, { ...reader, readsFight: false }),
        }));
        return { hits: { hits: triggered, now: now === true } };
      }
      case "judgeJump": {
        const { kind: _kind, skill: id, at, ...rest } = action;
        check(rest);
        const skill = team.skill(reader.operator, id);
        const jump = this.skills.jumpAt(skill, at);
        return jump < 0 ? null : { judgeJump: { skill, jump } };
      }
      case "timeDilation":
        // Waits for the port of round 91's rules (docs/design/lean-core.md, "Stage 2's map"): the core's hit_stop holds
        // whole frames, lets its operator press inside and leaves the buffs that end with the cast.
        team.gaps.lackIf(action.operator, reader.where, "an operator's own hit-stop");
        team.gaps.lackIf(action.target, reader.where, "a hit-stop on the target");
        return null;
      case "heal":
        // Only triggers on heals ask for one, which are refused (listeners.ts).
        return null;
      default:
        team.gaps.lack(reader.where, `action ${action.kind}`);
        return null;
    }
  }

  private sp({ kind: _kind, value, spKind, ...rest }: ActionOf<"sp">, reader: Giver): object | null {
    this.team.gaps.rest(rest, "action sp", reader.where);
    const gains = bySkillKind((of) => this.hits.spGain(value, reader, of, spKind));
    return gains.none === null ? null : { giveSp: gains };
  }

  private openCombo({ kind: _kind, skills: named, seconds, whileBuff, ...rest }: ActionOf<"openCombo">, reader: Giver): object {
    const { team } = this;
    team.gaps.rest(rest, "action openCombo", reader.where);
    const own = team.ctx.ownWindows.get(team.id(reader.operator));
    const isFor = (id: string) => (named ? named.includes(id) : !own?.has(id));
    const skills = team.skillsOf(reader.operator, (x) => x.kind === "combo" && isFor(x.skillId) && (named !== undefined || x.comboWindow !== false));
    const windows = named ? named.map((id) => this.skills.windowFor(team.skill(reader.operator, id))) : [reader.operator];
    const lasts = seconds === undefined ? COMBO_WINDOW_FRAMES : Math.round(this.expressions.mustBeFixed(seconds, reader, "a window's length") * FPS);
    return {
      openCombo: {
        windows,
        skills,
        frames: seconds === undefined && whileBuff ? null : lasts,
        whileBuff: whileBuff ? team.buff(reader.operator, whileBuff) : null,
        notByOwnCombo: named === undefined,
      },
    };
  }

  private cooldowns({ kind: _kind, who, skills: ofKind, ...change }: ActionOf<"cooldown">, reader: Giver): object | null {
    const { team } = this;
    team.gaps.lackIf(who === "eventOperator", reader.where, "a cooldown of the event's operator");
    const whose = who === "self" ? reader.operator : typeof who === "object" ? who.slot : -1;
    const skills = team.skills.flatMap(({ operator, part }, skill) => {
      if (part.kind !== ofKind || operator !== whose) return [];
      return [[skill, this.framesOf(change, this.skills.cooldowns[skill] as number, reader)]];
    });
    const set = "set" in change || "setFraction" in change;
    return skills.length === 0 ? null : { changeCooldowns: { skills, set } };
  }

  /** What a cooldown changes by, or is set to: seconds, or a share of the skill's own. */
  private framesOf(change: Without<ActionOf<"cooldown">, "kind" | "who" | "skills">, cooldown: number, reader: Giver): Value {
    const read = (value: ValueExpr, frames: number, rest: object) => {
      this.team.gaps.rest(rest, "action cooldown", reader.where);
      return times(this.expressions.value(value, reader), frames);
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
}
