// What a hit or a trigger applies to the enemy (packages/lean/core/src/afflict.rs).
import { FPS, STATUS_FRAMES, skillValue, type KitHit } from "@efsim/engine";
import type { Compile } from "./actions.ts";
import type { Expressions, Reader } from "./expressions.ts";
import { tweaksOf, type Tweaks } from "./statuses.ts";
import type { Team } from "./team.ts";
import { ELEMENTS, REACTION_OF } from "./words.ts";

type Application = NonNullable<KitHit["applies"]>[number];
type ForcedReaction = Omit<Extract<Application, { readonly kind: "forcedReaction" }>, "kind" | "if" | "afterDamage">;

export class Applications {
  /** The control statuses the team applies. */
  readonly controls: string[] = [];
  private readonly team: Team;
  private readonly expressions: Expressions;
  private readonly tweaksBy: readonly Tweaks[];

  constructor(team: Team, expressions: Expressions) {
    this.team = team;
    this.expressions = expressions;
    this.tweaksBy = team.builds.map((_, operator) => tweaksOf(team, expressions, operator));
  }

  tweaks(operator: number): Tweaks {
    return this.tweaksBy[operator] as Tweaks;
  }

  /** Those of a hit that come before its damage, and those after it. */
  ofHit(applications: readonly Application[], reader: Reader): { readonly before: object[]; readonly after: object[] } {
    const of = (late: boolean) => applications.filter((application) => (application.afterDamage === true) === late);
    const [before, after] = [of(false), of(true)];
    this.team.gaps.lackIf(before.length > 0 && after.length > 0, reader.where, "applications before and after one damage");
    this.team.gaps.lackIf(after.some(({ kind }) => !AFTER_DAMAGE.has(kind)), reader.where, "an infliction, control or physical status after damage");
    return { before: this.list(before, reader), after: this.list(after, reader) };
  }

  list(applications: readonly Application[], reader: Reader): object[] {
    return applications.flatMap((application) => {
      const condition = this.expressions.condition(application.if, reader);
      const what = condition === "never" ? null : this.applied(application, reader);
      return what === null ? [] : [{ condition, what }];
    });
  }

  private applied(application: Application, reader: Reader): object | null {
    const { team, expressions } = this;
    const { if: _if, afterDamage: _after, ...named } = application;
    const lack = (feature: string) => (team.gaps.lack(reader.where, feature), null);
    const rest = (others: object) => team.gaps.rest(others, named.kind, reader.where);
    switch (named.kind) {
      case "infliction": {
        const { kind: _kind, element, stacks, ...others } = named;
        rest(others);
        if (typeof element !== "string" || element === "enemy") return lack(`an infliction of ${element}`);
        return { infliction: { element, stacks: stacks === undefined ? 1 : expressions.mustBeFixed(stacks, reader, "infliction stacks") } };
      }
      case "consumeInfliction": {
        const { kind: _kind, elements, ...others } = named;
        rest(others);
        return { consume: elements ?? ELEMENTS };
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
      case "vulnerable": {
        const { kind: _kind, stacks, ...others } = named;
        rest(others);
        return { vulnerable: stacks ?? 1 };
      }
      case "physicalStatus": {
        const { kind: _kind, status, forced, ...others } = named;
        rest(others);
        return status === "lift" ? { lift: { forced: forced === true } } : lack(`physical status ${status}`);
      }
      case "control": {
        const { kind: _kind, status, durationKey, seconds, freezes, ...others } = named;
        rest(others);
        const lasts = durationKey ? this.skillsOwn(durationKey, reader) : (seconds ?? 0);
        return { control: { control: this.control(status), freezes: freezes ? Math.round(lasts * FPS) : null } };
      }
      default:
        return lack(`application ${named.kind}`);
    }
  }

  private forcedReaction({ status, level, durationKey, scaleKey, extraSeconds, ...others }: ForcedReaction, reader: Reader): object | null {
    const { team, expressions } = this;
    team.gaps.rest(others, "forcedReaction", reader.where);
    const more = extraSeconds === undefined ? 0 : Math.round(expressions.mustBeFixed(extraSeconds, reader, "a reaction's length") * FPS);
    const longer = more + (this.tweaks(reader.operator).get(status)?.longer ?? 0);
    const own = durationKey ? Math.round(this.skillsOwn(durationKey, reader) * FPS) : undefined;
    const lasts = STATUS_FRAMES[status].map((frames) => (own ?? frames) + longer);
    const scale = scaleKey ? this.skillsOwn(scaleKey, reader) : 1;
    return { reaction: { reaction: status, level: level === undefined ? { fixed: 1 } : expressions.value(level, reader), frames: lasts, scale } };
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

/** What the core knows after a hit's damage: nothing that deals some of its own. */
const AFTER_DAMAGE: ReadonlySet<Application["kind"]> = new Set(["consumeInfliction", "consumeStatus", "forcedReaction"]);

export const apply: Compile<"apply"> = ({ team, applications }, { kind: _kind, applies, ...rest }, reader) => {
  team.gaps.rest(rest, "action apply", reader.where);
  return { apply: applications.list(applies, reader) };
};
