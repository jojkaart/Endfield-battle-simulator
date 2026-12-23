// What a hit or a trigger applies to the enemy (packages/lean/core/src/afflict.rs).
import { FPS, MAX_INFLICTION_STACKS, STATUS_FRAMES, skillValue, type KitHit, type PhysicalStatus, type ValueExpr } from "@efsim/engine";
import type { Compile } from "./actions.ts";
import { NEVER, enough, isFixed, type Expressions, type Reader, type Value } from "./expressions.ts";
import { tweaksOf, type Tweaks } from "./statuses.ts";
import type { Team } from "./team.ts";
import { ELEMENTS, REACTION_OF, elementNamed } from "./words.ts";

type Application = NonNullable<KitHit["applies"]>[number];
type ForcedReaction = Omit<Extract<Application, { readonly kind: "forcedReaction" }>, "kind" | "if" | "afterDamage">;
type PhysicalApplication = Omit<Extract<Application, { readonly kind: "physicalStatus" }>, "kind" | "if" | "afterDamage">;

export class Applications {
  /** The control statuses the team applies. */
  readonly controls: string[] = [];
  private readonly team: Team;
  private readonly expressions: Expressions;
  private readonly tweaksBy: readonly Tweaks[];
  /** By operator and status: what the damage of the physical statuses they apply is multiplied by. */
  private readonly factors = new Map<string, number>();

  constructor(team: Team, expressions: Expressions) {
    this.team = team;
    this.expressions = expressions;
    this.tweaksBy = team.builds.map((_, operator) => tweaksOf(team, expressions, operator));
  }

  tweaks(operator: number): Tweaks {
    return this.tweaksBy[operator] as Tweaks;
  }

  /** What the damage of a physical status is multiplied by when this operator applies it. */
  factor(operator: number, status: PhysicalStatus): number {
    return this.factors.get(`${operator} ${status}`) ?? 1;
  }

  /** Those of a hit that come before its damage, and those after it. */
  ofHit(applications: readonly Application[], reader: Reader): { readonly before: object[]; readonly after: object[] } {
    const of = (late: boolean) => applications.filter((application) => (application.afterDamage === true) === late);
    const [before, after] = [of(false), of(true)];
    this.team.gaps.lackIf(before.length > 0 && after.length > 0, reader.where, "applications before and after one damage");
    this.team.gaps.lackIf(after.some(({ kind }) => !AFTER_DAMAGE.has(kind)), reader.where, "an infliction, control or physical status after damage");
    this.team.gaps.lackIf(before.filter(({ kind }) => kind === "physicalStatus").length > 1, reader.where, "two physical statuses of one hit");
    this.team.gaps.lackIf(before.filter(({ kind }) => kind === "infliction").length > 2, reader.where, "three inflictions of one hit");
    return { before: this.list(before, reader), after: this.list(after, reader) };
  }

  list(applications: readonly Application[], reader: Reader): object[] {
    return applications.flatMap((application) => {
      const condition = this.expressions.condition(application.if, reader);
      if (condition === NEVER) return [];
      if (application.kind !== "infliction" || application.element !== "enemy") return [{ condition, what: this.applied(application, reader) }];
      // One more stack of the infliction that is there: of an element where that is on.
      return ELEMENTS.map((element) => {
        const isOn = enough({ inflictionStacks: element }, 1);
        return { condition: condition === null ? isOn : { all: [condition, isOn] }, what: this.applied({ ...application, element }, reader) };
      });
    });
  }

  private applied(application: Application, reader: Reader): object {
    const { team, expressions } = this;
    const { if: _if, afterDamage: _after, ...named } = application;
    const rest = (others: object) => team.gaps.rest(others, named.kind, reader.where);
    switch (named.kind) {
      case "infliction": {
        const { kind: _kind, element, stacks, ...others } = named;
        rest(others);
        if (elementNamed(element) === undefined) {
          team.gaps.lackIf(stacks, reader.where, `stacks of an infliction of ${element}`);
          return this.repeat(false, reader, element === "window");
        }
        return { infliction: { element, stacks: this.level(stacks, reader) } };
      }
      case "consumeInfliction": {
        const { kind: _kind, elements, stacks, ...others } = named;
        rest(others);
        return { consume: { elements: elements ?? ELEMENTS, stacks: expressions.value(stacks ?? MAX_INFLICTION_STACKS, reader) } };
      }
      case "consumeStatus": {
        const { kind: _kind, statuses, ...others } = named;
        rest(others);
        return { consumeReactions: statuses ?? Object.values(REACTION_OF) };
      }
      case "forcedReaction": {
        const { kind: _kind, ...forced } = named;
        return this.forcedReaction(forced, reader);
      }
      case "forcedBurst": {
        const { kind: _kind, element, ...others } = named;
        rest(others);
        return { burst: element };
      }
      case "vulnerable": {
        const { kind: _kind, stacks, ...others } = named;
        rest(others);
        team.gaps.lackIf(!isLevel(stacks ?? 1), reader.where, NO_LEVEL);
        return { vulnerable: stacks ?? 1 };
      }
      case "physicalStatus": {
        const { kind: _kind, ...physical } = named;
        return this.physical(physical, reader);
      }
      case "control": {
        const { kind: _kind, status, durationKey, seconds, freezes, ...others } = named;
        rest(others);
        const lasts = durationKey ? this.skillsOwn(durationKey, reader) : (seconds ?? 0);
        const buff = team.buffOfControl(status);
        team.gaps.lackIf(freezes && team.endsControl(status), reader.where, "a control that stops the enemy and can end early");
        team.gaps.lackIf(freezes && buff !== undefined, reader.where, "a condition on a control that stops the enemy");
        return { control: { control: this.control(status), frames: Math.round(lasts * FPS), freezes: freezes === true, buff: buff ?? null } };
      }
    }
  }

  /** What opened the combo's window: of what a trigger can open it on, the core repeats these alone. */
  private repeat(physical: boolean, { operator, skillId, event, where }: Reader, again = false): object {
    const { gaps, triggers, ctx } = this.team;
    gaps.lackIf(!event.includes("count"), where, "a repeated event of a trigger's hit");
    gaps.lackIf(ctx.ownWindows.get(this.team.id(operator))?.has(skillId), where, "a repeated event of a window of its own");
    const openers = triggers.filter((x) => x.operator === operator && x.part.do.some(({ kind }) => kind === "openCombo"));
    gaps.lackIf(openers.some(({ part: { on } }) => on.event !== "inflictionApplied" && on.event !== "physicalStatus"), where, "a repeated event that is no infliction or physical status");
    return { repeat: { physical, again: again ? operator : null } };
  }

  private physical({ status, forced = false, multiplierKey, ...others }: PhysicalApplication, reader: Reader): object {
    const { gaps } = this.team;
    gaps.rest(others, "physicalStatus", reader.where);
    gaps.lackIf(forced && status !== "lift" && status !== "knockdown", reader.where, `a forced ${status}`);
    if (status === "event") return this.repeat(true, reader);
    const factor = multiplierKey ? this.skillsOwn(multiplierKey, reader) : 1;
    const named = `${reader.operator} ${status}`;
    gaps.lackIf((this.factors.get(named) ?? factor) !== factor, reader.where, `a ${status} of two strengths`);
    this.factors.set(named, factor);
    return { physical: { status, forced } };
  }

  private forcedReaction({ status, level, durationKey, scaleKey, extraSeconds, ...others }: ForcedReaction, reader: Reader): object {
    const { team, expressions } = this;
    team.gaps.rest(others, "forcedReaction", reader.where);
    const more = extraSeconds === undefined ? 0 : Math.round(expressions.mustBeFixed(extraSeconds, reader, "a reaction's length") * FPS);
    const longer = more + (this.tweaks(reader.operator).get(status)?.longer ?? 0);
    const own = durationKey ? Math.round(this.skillsOwn(durationKey, reader) * FPS) : undefined;
    const lasts = STATUS_FRAMES[status].map((frames) => (own ?? frames) + longer);
    const scale = scaleKey ? this.skillsOwn(scaleKey, reader) : 1;
    return { reaction: { reaction: status, level: this.level(level, reader), frames: lasts, scale } };
  }

  /** How many stacks, or of which level: one the fight says is looked at as it does (afflict.rs known_level). */
  private level(level: ValueExpr = 1, reader: Reader): Value {
    const value = this.expressions.value(level, reader);
    this.team.gaps.lackIf(isFixed(value) && !isLevel(value.fixed), reader.where, NO_LEVEL);
    return value;
  }

  /** A number of the skill that applies it. */
  private skillsOwn(key: string, { operator, skillId }: Reader): number {
    return skillValue(this.team.data, this.team.panel(operator), this.team.build(operator), skillId, key);
  }

  private control(status: string): number {
    const known = this.controls.indexOf(status);
    return known >= 0 ? known : this.controls.push(status) - 1;
  }
}

const NO_LEVEL = `a status of no level or stacks, or more than ${MAX_INFLICTION_STACKS}`;
const isLevel = (level: number) => Number.isInteger(level) && level >= 1 && level <= MAX_INFLICTION_STACKS;

/** What the core knows after a hit's damage: nothing that deals some of its own. */
const AFTER_DAMAGE: ReadonlySet<Application["kind"]> = new Set(["consumeInfliction", "consumeStatus", "forcedReaction"]);

export const apply: Compile<"apply"> = ({ team, applications }, { kind: _kind, applies, ...rest }, reader) => {
  team.gaps.rest(rest, "action apply", reader.where);
  return { apply: applications.list(applies, reader) };
};
