// Triggers: when each acts and what it does.
import { COMBO_WINDOW_FRAMES, FPS, triggerSkillId, type KitTrigger, type SkillType, type TriggerAction, type ValueExpr } from "@efsim/engine";
import type { Buffs } from "./buffs.ts";
import { times, type Expressions, type Value } from "./expressions.ts";
import type { Giver, Hits } from "./hits.ts";
import type { Skills } from "./skills.ts";
import type { Owned, Team } from "./team.ts";

type ActionOf<Kind extends TriggerAction["kind"]> = Extract<TriggerAction, { readonly kind: Kind }>;

/** Every kind of skill in the core's order, for what a trigger's SP counts as (model.rs SkillKind). */
const KINDS: readonly (SkillType | "none")[] = ["basic", "battle", "combo", "ultimate", "none"];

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
    const { id, on, by, if: condition, beforeDamage, delay, detached, launch, awaited, skill: _skill, do: actions, ...rest } = part;
    this.team.gaps.rest(rest, "trigger", where);
    this.team.gaps.lackIf(by === "controlled", where, "a trigger by the controlled operator");
    this.team.gaps.lackIf(delay !== undefined && on.event !== "cast", where, "a delay on an event that isn't a cast");
    const reader = { operator, skillId: triggerSkillId(this.team.id(operator), part), from: id, where, readsFight: true };
    const ofCast = !detached || launch !== undefined;
    return {
      owner: operator,
      phase: !beforeDamage ? "afterDamage" : on.event === "inflictionApplied" ? "infliction" : "beforeDamage",
      condition: this.expressions.condition(condition, reader),
      delay: delay ? { frames: delay, ofCast, leaves: launch ?? null, awaited: awaited === true || launch !== undefined } : null,
      actions: actions.flatMap((action) => this.action(action, reader)),
    };
  }

  private action(action: TriggerAction, reader: Giver): object[] {
    if (action.off) return [];
    const condition = this.expressions.condition(action.if, reader);
    if (condition === "never") return [];
    const what = this.deed(action, reader);
    return what === null ? [] : [{ condition, what }];
  }

  /** What an action does; null: nothing in a simulated fight. */
  private deed(action: TriggerAction, reader: Giver): object | null {
    const { team, expressions } = this;
    const { kind, if: _if, off: _off, reading: _reading, ...fields } = action as TriggerAction & Record<string, unknown>;
    const known = KNOWN[kind];
    if (known) team.gaps.rest(Object.fromEntries(Object.entries(fields).filter(([field]) => !known.includes(field))), `action ${kind}`, reader.where);
    switch (action.kind) {
      case "openCombo":
        return this.openCombo(action, reader);
      case "buff": {
        const buff = team.buff(reader.operator, action.buff);
        return this.buffs.neverLasts(buff) ? null : { giveBuff: buff };
      }
      case "endBuff":
        return { endBuff: { buff: team.buff(reader.operator, action.buff), layers: action.layers ?? null } };
      case "extendBuff":
        return { extendBuff: { buff: team.buff(reader.operator, action.buff), frames: times(expressions.value(action.seconds, reader), FPS) } };
      case "cooldown":
        return this.cooldowns(action, reader);
      case "hits": {
        const hits = action.hits.map((hit) => ({
          hit: this.hits.add(hit, { reader, kind: hit.damageType, ofSkill: false }),
          damage: hit.fixedDamage === undefined ? null : expressions.value(hit.fixedDamage, { ...reader, readsFight: false }),
        }));
        return { hits: { hits, now: action.now === true } };
      }
      case "sp": {
        const gains = KINDS.map((of) => this.hits.spGain(action.value, reader, of, action.spKind));
        return gains[0] === null ? null : { giveSp: gains };
      }
      case "judgeJump": {
        const skill = team.skill(reader.operator, action.skill);
        const jump = this.skills.jumpAt(skill, action.at);
        return jump < 0 ? null : { judgeJump: { skill, jump } };
      }
      case "timeDilation":
        team.gaps.lackIf(action.target, reader.where, "a hit-stop on the target");
        return action.operator ? { hitStop: Math.round(action.scales.reduce((held, scale) => held + Math.max(0, 1 - scale), 0)) } : null;
      case "heal":
        return null;
      default:
        team.gaps.lack(reader.where, `action ${action.kind}`);
        return null;
    }
  }

  private openCombo(action: ActionOf<"openCombo">, reader: Giver): object {
    const { team } = this;
    const own = team.ctx.ownWindows.get(team.id(reader.operator));
    const named = action.skills;
    const isFor = (id: string) => (named ? named.includes(id) : !own?.has(id));
    const skills = team.skillsOf(reader.operator, (x) => x.kind === "combo" && isFor(x.skillId) && (named !== undefined || x.comboWindow !== false));
    const windows = named ? named.map((id) => this.skills.windowFor(team.skill(reader.operator, id))) : [reader.operator];
    const seconds = action.seconds;
    const lasts = seconds === undefined ? COMBO_WINDOW_FRAMES : Math.round(this.expressions.mustBeFixed(seconds, reader, "a window's length") * FPS);
    return {
      openCombo: {
        windows,
        skills,
        frames: seconds === undefined && action.whileBuff ? null : lasts,
        whileBuff: action.whileBuff ? team.buff(reader.operator, action.whileBuff) : null,
        notByOwnCombo: named === undefined,
      },
    };
  }

  private cooldowns(action: ActionOf<"cooldown">, reader: Giver): object | null {
    const { team } = this;
    const everyone = action.who === "eventOperator";
    const whose = action.who === "self" ? reader.operator : typeof action.who === "object" ? action.who.slot : -1;
    const skills = team.skills.flatMap(({ operator, part }, skill) => {
      if (part.kind !== action.skills || (!everyone && operator !== whose)) return [];
      return [[skill, this.framesOf(action, this.skills.cooldowns[skill] as number, reader)]];
    });
    const set = "set" in action || "setFraction" in action;
    return skills.length === 0 ? null : { changeCooldowns: { ofEventOperator: everyone, skills, set } };
  }

  /** What a cooldown changes by, or is set to: seconds, or a share of the skill's own. */
  private framesOf(action: ActionOf<"cooldown">, cooldown: number, reader: Giver): Value {
    const read = (value: ValueExpr, frames: number) => times(this.expressions.value(value, reader), frames);
    if ("seconds" in action) return read(action.seconds, FPS);
    if ("set" in action) return read(action.set, FPS);
    return read("fraction" in action ? action.fraction : action.setFraction, cooldown);
  }
}

/** The fields of each action the core plays. */
const KNOWN: Readonly<Partial<Record<TriggerAction["kind"], readonly string[]>>> = {
  openCombo: ["skills", "whileBuff", "seconds"],
  buff: ["buff"],
  endBuff: ["buff", "layers"],
  extendBuff: ["buff", "seconds"],
  cooldown: ["who", "skills", "seconds", "fraction", "set", "setFraction"],
  hits: ["hits", "now"],
  sp: ["value", "spKind"],
  judgeJump: ["skill", "at"],
  heal: ["target", "healKind"],
  timeDilation: ["skill", "frame", "scales", "operator", "target"],
};
