// The team being compiled: the engine's own fight context (builds, panels, kits with their equipment and readings) and the
// number of each operator, skill, buff and trigger. The rest of the compiler reads names through it.
import type { Build, GameData, KitBuff, KitSkill, KitTrigger, OperatorKit, StatPanel, TimelineContext } from "@efsim/engine";
import type { Gaps } from "./gaps.ts";

/** A part of an operator's kit (or its equipment's), with the operator it belongs to. */
export interface Owned<T> {
  readonly operator: number;
  readonly part: T;
}

/** Events a simulated fight never has: a trigger on one is no gap, it just never acts. */
const NEVER_HAPPENS: ReadonlySet<string> = new Set(["targetDeath", "pickup", "perfectDodge", "statusConsumed", "linkGained"]);

export class Team {
  readonly ctx: TimelineContext;
  readonly data: GameData;
  readonly gaps: Gaps;
  readonly builds: readonly Build[];
  readonly kits: readonly OperatorKit[];
  readonly panels: readonly StatPanel[];
  /** The operator the player plays, for the whole fight. */
  readonly controlled: number;
  readonly skills: readonly Owned<KitSkill>[];
  readonly buffs: readonly Owned<KitBuff>[];
  /** In the order they act: the team's, then the kit's. */
  readonly triggers: readonly Owned<KitTrigger>[];

  constructor(ctx: TimelineContext, gaps: Gaps) {
    this.ctx = ctx;
    this.data = ctx.data;
    this.gaps = gaps;
    this.builds = ctx.scenario.team;
    this.kits = this.builds.map((build) => ctx.kits.get(build.operator) as OperatorKit);
    this.panels = this.builds.map((build) => ctx.panels.get(build.operator) as StatPanel);
    const controlled = ctx.scenario.controlled ?? this.builds[0]?.operator;
    this.controlled = this.builds.findIndex((build) => build.operator === controlled);
    this.skills = this.owned((kit) => kit.skills);
    this.buffs = this.owned((kit) => kit.buffs);
    this.triggers = this.owned((kit) => kit.triggers.filter((trigger) => !NEVER_HAPPENS.has(trigger.on.event)));
  }

  private owned<T>(parts: (kit: OperatorKit) => readonly T[]): Owned<T>[] {
    return this.kits.flatMap((kit, operator) => parts(kit).map((part) => ({ operator, part })));
  }

  build(operator: number): Build {
    return this.builds[operator] as Build;
  }
  kit(operator: number): OperatorKit {
    return this.kits[operator] as OperatorKit;
  }
  panel(operator: number): StatPanel {
    return this.panels[operator] as StatPanel;
  }
  id(operator: number): string {
    return this.build(operator).operator;
  }
  /** An operator's own buff, by the name its kit gives it. */
  buff(operator: number, id: string): number {
    return found(this.buffs, operator, (buff) => buff.id === id, `buff ${id}`);
  }
  skill(operator: number, id: string): number {
    return found(this.skills, operator, (skill) => skill.skillId === id, `skill ${id}`);
  }
  /** An operator's skills, by number. */
  skillsOf(operator: number, which: (skill: KitSkill) => boolean = () => true): number[] {
    return this.skills.flatMap((x, skill) => (x.operator === operator && which(x.part) ? [skill] : []));
  }
}

function found<T>(parts: readonly Owned<T>[], operator: number, is: (part: T) => boolean, what: string): number {
  const at = parts.findIndex((x) => x.operator === operator && is(x.part));
  if (at < 0) throw new Error(`the kit compiler: operator ${operator} has no ${what}`);
  return at;
}
