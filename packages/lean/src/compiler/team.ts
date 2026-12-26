// The team being compiled: the engine's own fight context (builds, panels, kits with their equipment and readings) and the
// number of each operator, skill, buff and trigger. The rest of the compiler reads names through it.
import { FPS, LINK_FRAMES, allActions, type Build, type EnemyData, type GameData, type KitBuff, type KitHit, type KitSkill, type KitTrigger, type OperatorKit, type StackDef, type StatPanel, type TimelineContext, type TriggerAction, type TriggerOn } from "@efsim/engine";
import type { Gaps } from "./gaps.ts";

/** A part of an operator's kit (or its equipment's), with the operator it belongs to. */
export interface Owned<T> {
  readonly operator: number;
  readonly part: T;
}

/** A buff given to one operator alone is as many buffs as there are operators, each with its own layers. */
export interface OwnedBuff extends Owned<KitBuff> {
  readonly only?: number;
}

/** Every hit and action of the team's kits. */
interface Parts {
  readonly hits: readonly KitHit[];
  readonly actions: readonly TriggerAction[];
}

const never = () => false;
/** Whether something of the team causes these events: a trigger on one that nothing does is no gap, it never acts. */
const CAUSED: Readonly<Partial<Record<TriggerOn["event"], (parts: Parts) => boolean>>> = {
  linkGained: ({ actions }) => actions.some((action) => action.kind === "buff" && action.buff === LINK),
  heal: ({ hits, actions }) => hits.some((hit) => hit.heals !== undefined) || actions.some((action) => action.kind === "heal"),
  // One enemy that doesn't die, nobody who walks or dodges (dodges are refused).
  targetDeath: never,
  pickup: never,
  perfectDodge: never,
};

export class Team {
  readonly ctx: TimelineContext;
  readonly data: GameData;
  readonly gaps: Gaps;
  readonly builds: readonly Build[];
  readonly kits: readonly OperatorKit[];
  readonly panels: readonly StatPanel[];
  /** The operator the player plays, for the whole fight. */
  readonly controlled: number;
  /** The teammates with a skill that puts them under the player's control. */
  readonly takingControlBySkill: readonly number[];
  /** Whoever else than the first can come under it. */
  readonly takingControl: readonly number[];
  readonly skills: readonly Owned<KitSkill>[];
  readonly buffs: readonly OwnedBuff[];
  readonly stacks: readonly Owned<StackDef>[];
  /** In the order they act: the team's, then the kit's. */
  readonly triggers: readonly Owned<KitTrigger>[];
  /** By operator, every action of their triggers. */
  readonly actions: readonly (readonly TriggerAction[])[];
  /** Whether somebody says what happened in the fight (compile.ts). */
  readonly watched: boolean;
  private readonly skillsBy: readonly (readonly number[])[];

  constructor(ctx: TimelineContext, gaps: Gaps, watched: boolean) {
    this.ctx = ctx;
    this.watched = watched;
    this.data = ctx.data;
    this.gaps = gaps;
    this.builds = ctx.scenario.team;
    this.kits = this.builds.map((build) => withControls(withLinks(withEnergyBlocks(withStage(ctx.enemy, ctx.kits.get(build.operator) as OperatorKit)))));
    this.panels = this.builds.map((build) => ctx.panels.get(build.operator) as StatPanel);
    const controlled = ctx.scenario.controlled ?? this.builds[0]?.operator;
    this.controlled = this.builds.findIndex((build) => build.operator === controlled);
    const others = this.kits.flatMap((_, operator) => (operator === this.controlled ? [] : [operator]));
    this.takingControlBySkill = others.filter((operator) => this.kit(operator).skills.some((skill) => skill.takesControl));
    this.takingControl = watched ? others : this.takingControlBySkill;
    this.actions = this.kits.map(actionsOf);
    this.skills = this.owned((kit) => kit.skills);
    this.skillsBy = this.kits.map((_, operator) => this.skills.flatMap((skill, number) => (skill.operator === operator ? [number] : [])));
    const forOne = this.actions.map(givenToOne);
    this.buffs = this.owned((kit) => kit.buffs).flatMap((buff) => (forOne[buff.operator]?.has(buff.part.id) ? this.builds.map((_, only) => ({ ...buff, only })) : [buff]));
    this.stacks = this.owned((kit) => kit.stacks);
    const actions = this.actions.flat();
    const hits = [...this.skills.flatMap(({ part }) => part.hits), ...hitsOf(actions)];
    const isCaused = (event: TriggerOn["event"]) => (watched && event === "pickup") || (CAUSED[event]?.({ hits, actions }) ?? true);
    this.triggers = this.owned((kit) => kit.triggers.filter(({ on }) => isCaused(on.event)));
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
    const number = found(this.buffs, operator, (buff) => buff.id === id, `buff ${id}`);
    this.gaps.lackIf(this.buffs[number]?.only !== undefined, `${this.id(operator)} buff ${id}`, "a buff given to one operator, and to all or asked for");
    return number;
  }
  /** The same given to one operator alone: by operator, theirs. */
  buffOfEach(operator: number, id: string): number[] {
    return this.buffs.flatMap((buff, number) => (buff.operator === operator && buff.part.id === id ? [number] : []));
  }
  /** The buff that says a control is on the enemy; undefined: no kit asks for it. */
  buffOfControl(status: string): number | undefined {
    const at = this.buffs.findIndex(({ part }) => part.id === status + CONTROL);
    return at < 0 ? undefined : at;
  }
  /** Whose triggers end a control before its time. */
  endersOf(status: string): string[] {
    return this.builds.flatMap(({ operator }, i) => (this.actions[i]?.some((action) => action.kind === "endControl" && action.status === status) ? [operator] : []));
  }
  /** What an operator's kit counts, by its name for it. */
  stack(operator: number, id: string): number {
    return found(this.stacks, operator, (stack) => stack.id === id, `stack ${id}`);
  }
  skill(operator: number, id: string): number {
    return found(this.skills, operator, (skill) => skill.skillId === id, `skill ${id}`);
  }
  /** An operator's skills, by number. */
  skillsOf(operator: number, which: (skill: KitSkill) => boolean = () => true): number[] {
    return (this.skillsBy[operator] ?? []).filter((skill) => which(this.skills[skill]?.part as KitSkill));
  }
}

const ENERGY_BLOCK = "'s energy block";
/** The Links an operator's triggers give the team. */
export const LINK = "Link";
/** What the Links a cast took do for it, as a buff of its operator's. */
export const CARRIED_LINK = "link";

const CONTROL = " on the enemy";
/** The engine has it, but not as a buff. */
export const isOnlyOurs = (buff: string) => buff === LINK || [ENERGY_BLOCK, CONTROL].some((end) => buff.endsWith(end));

/** The trigger that gives the team the SP of a shield the enemy was born with, as it breaks. */
export const SHIELD_BROKEN = "the enemy's shield is broken";

/** What a stage gives the team SP for is a trigger of each operator's; one of them breaks the shield. */
function withStage({ teamBuff, openingShield }: EnemyData, kit: OperatorKit): OperatorKit {
  const { onCast } = teamBuff ?? {};
  const triggers = [...kit.triggers];
  if (onCast) triggers.push({ id: "the stage's SP", on: { event: "cast", kinds: [onCast.skillType] }, by: "self", do: [{ kind: "sp", value: onCast.sp, spKind: onCast.spKind }] });
  if (openingShield) triggers.push({ id: SHIELD_BROKEN, on: { event: "pickup", entity: openingShield.buff }, by: "anyone", do: [{ kind: "sp", value: openingShield.zeroSp, spKind: openingShield.spKind }] });
  return { ...kit, triggers };
}

/** A control the kit asks for is a buff on the enemy, whoever puts it there. */
function withControls(kit: OperatorKit): OperatorKit {
  const asked = [...controlsIn(kit)].map((status) => status + CONTROL);
  return { ...kit, buffs: [...kit.buffs, ...asked.map((id): KitBuff => ({ id, label: id, target: "enemy", duration: 0, modifiers: [] }))] };
}

/** Whatever part of a kit asks for one: it has conditions everywhere. */
function controlsIn(part: object, found = new Set<string>()): ReadonlySet<string> {
  for (const field in part) {
    const value = (part as Record<string, unknown>)[field];
    if (field === "enemyControl") found.add(value as string);
    else if (typeof value === "object" && value !== null) controlsIn(value, found);
  }
  return found;
}

/** A skill that blocks its caster's ultimate energy for some seconds gives them a buff that does. */
function withEnergyBlocks(kit: OperatorKit): OperatorKit {
  const blocks = kit.skills.flatMap(({ skillId, energyBlockSeconds }) => (energyBlockSeconds === undefined ? [] : [{ id: skillId + ENERGY_BLOCK, skillId, seconds: energyBlockSeconds }]));
  // Not only its caster's, so that their own combo's stop holds it too.
  const buffs = blocks.map(({ id, seconds }): KitBuff => ({ id, label: id, target: "team", duration: seconds, blocksEnergy: true, modifiers: [] }));
  const triggers = blocks.map(({ id, skillId }): KitTrigger => ({ id, on: { event: "cast", skills: [skillId] }, by: "self", do: [{ kind: "buff", buff: id }] }));
  return { ...kit, buffs: [...kit.buffs, ...buffs], triggers: [...triggers, ...kit.triggers] };
}

/** A Link is a buff of the team's that a battle skill or an ultimate takes. */
function withLinks(kit: OperatorKit): OperatorKit {
  if (!kit.triggers.some((trigger) => trigger.do.some((action) => action.kind === "link"))) return kit;
  const asBuff = (action: TriggerAction): TriggerAction => {
    if (action.kind !== "link") return action;
    const { count = 1, seconds = LINK_FRAMES / FPS, ...rest } = action;
    return { ...rest, kind: "buff", buff: LINK, layers: count, duration: seconds };
  };
  const triggers = kit.triggers.map((trigger) => ({ ...trigger, do: trigger.do.map(asBuff) }));
  return { ...kit, triggers, buffs: [...kit.buffs, { id: LINK, label: LINK, target: "team", link: true, instances: 0, modifiers: [] }] };
}

const actionsOf = (kit: OperatorKit): TriggerAction[] => kit.triggers.flatMap((trigger) => allActions(trigger.do));

/** The buffs these actions give to whom an event is about alone. */
function givenToOne(actions: readonly TriggerAction[]): ReadonlySet<string> {
  return new Set(actions.flatMap((action) => (action.kind === "buff" && action.to !== undefined ? [action.buff] : [])));
}

/** The hits some actions make. */
export function hitsOf(actions: readonly TriggerAction[]): KitHit[] {
  return actions.flatMap((action) => (action.kind === "hits" ? action.hits : []));
}

function found<T>(parts: readonly Owned<T>[], operator: number, is: (part: T) => boolean, what: string): number {
  const at = parts.findIndex((x) => x.operator === operator && is(x.part));
  if (at < 0) throw new Error(`the kit compiler: operator ${operator} has no ${what}`);
  return at;
}
