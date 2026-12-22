// The kit compiler: a team's fight (the engine's context: builds, panels, kits with their equipment and readings) into the
// nested object the core reads (packages/lean/core/src/model.rs, which describes it). Whatever a fight can't change is
// worked out here; what the core can't play is refused by name.
import {
  Attr,
  COMBUSTION_TICK_FRAMES,
  ENERGY,
  FPS,
  INFLICTION_FRAMES,
  SP,
  STATUS_FRAMES,
  VULNERABLE_FRAMES,
  attrTotal,
  breakHoldFrames,
  comboRank,
  createContext,
  levelCoefficientAttr,
  linkValue,
  maxEnergy,
  maxPoise,
  reactionBase,
  staggerFrames,
  teammatePauseFrames,
  teammateStartFrames,
  type GameData,
  type ReactionKind,
  type StackDef,
  type TimelineContext,
  type TimelineScenario,
} from "@efsim/engine";
import { Buffs } from "./buffs.ts";
import { checkFight } from "./checks.ts";
import { Classes, type DamageClass } from "./classes.ts";
import { Expressions } from "./expressions.ts";
import type { FoldedHit, Part } from "./folded.ts";
import { Gaps } from "./gaps.ts";
import { Hits, type SpSource } from "./hits.ts";
import { rhythms } from "./enemy.ts";
import { compileListeners } from "./listeners.ts";
import { buttonsOf } from "./presses.ts";
import { Skills } from "./skills.ts";
import { Team, type Owned } from "./team.ts";
import { compileTriggers } from "./triggers.ts";
import { LEVELS, byElement, byReaction } from "./words.ts";

/** What the core's numbers stand for, for reports. */
export interface Names {
  readonly operators: readonly string[];
  readonly controlled: number;
  readonly skills: readonly { readonly operator: number; readonly id: string; readonly label: string }[];
  readonly hits: readonly { readonly operator: string; readonly skillId: string; readonly hitId: string }[];
  readonly buffs: readonly { readonly owner: string; readonly id: string }[];
  readonly stacks: readonly { readonly owner: string; readonly id: string }[];
  readonly triggers: readonly { readonly owner: string; readonly id: string }[];
  readonly spSources: readonly SpSource[];
  /** A status's damage goes by its class. */
  readonly classes: readonly DamageClass[];
  /** By combo window, its operator, and the skill where it is that skill's alone. */
  readonly windows: readonly { readonly operator: number; readonly skill?: number | undefined }[];
}

export interface CompiledFight {
  /** The core's Model: all that crosses the border. */
  readonly model: object;
  readonly names: Names;
  readonly folded: Folded;
  readonly ctx: TimelineContext;
}

/** What the numbers of a landing's hit and damage class were made of. */
export interface Folded {
  /** By class, then zone. */
  readonly classes: readonly Readonly<Record<string, Part>>[];
  readonly hits: readonly FoldedHit[];
}

export function compileFight(data: GameData, scenario: TimelineScenario): CompiledFight {
  const ctx = createContext(data, { ...scenario, rotation: [] });
  const gaps = new Gaps();
  checkFight(ctx, gaps);
  const team = new Team(ctx, gaps);
  const expressions = new Expressions(team);
  const classes = new Classes(team);
  const buffs = new Buffs(team, expressions, classes);
  const hits = new Hits(team, expressions, classes, buffs);
  const skills = new Skills(team, expressions, hits);
  // They add their own hits, whose events the listeners are asked for.
  const triggers = compileTriggers({ team, expressions, buffs, hits, skills });
  const listeners = compileListeners(team, hits, buffs);
  const operators = team.builds.map((_, operator) => compileOperator(team, classes, operator));
  const enemy = enemyRules(team, skills);
  const model = {
    fightFrames: scenario.durationFrames,
    controlled: team.controlled,
    operators,
    skills: skills.list,
    hits: hits.list,
    stacks: team.stacks.map((stack) => compileStack(team, expressions, stack)),
    buffs: buffs.list.map((buff) => buff.core),
    triggers,
    classes: classes.compile(buffs.list),
    curves: skills.curves,
    windows: skills.windows.map((window) => ({ operator: window.operator, skills: window.skills })),
    listeners,
    sp: { start: SP.start, max: SP.max, perFrame: SP.perSecond / FPS, pause: SP.pauseAfterSpendFrames },
    enemy,
    links: { battle: links("battle"), ultimate: links("ultimate"), buffs: buffs.links },
  };
  gaps.refuse();
  const folded = { classes: classes.starts, hits: hits.folded };
  return { model, names: namesOf(team, { buffs, classes, hits, skills }), folded, ctx };
}

function compileStack(team: Team, expressions: Expressions, { operator, part }: Owned<StackDef>): object {
  const { id: stack, max, initial, ...rest } = part;
  const where = `${team.id(operator)} stack ${stack}`;
  team.gaps.rest(rest, "stack", where);
  const atStart = expressions.mustBeFixed(initial ?? 0, { operator, skillId: "", where, readsFight: false, event: [] }, "a stack at the start");
  return { atStart: Math.min(atStart, max), max };
}

function links(kind: "battle" | "ultimate"): number[] {
  return LEVELS.map((taken) => linkValue(kind, taken));
}

function namesOf(team: Team, parts: { readonly buffs: Buffs; readonly classes: Classes; readonly hits: Hits; readonly skills: Skills }): Names {
  const ids = team.buffs.map(({ operator, part }) => ({ owner: team.id(operator), id: part.id }));
  const carried = team.builds.map((build) => ({ owner: build.operator, id: "link" }));
  return {
    controlled: team.controlled,
    operators: team.builds.map((build) => build.operator),
    skills: team.skills.map(({ operator, part }) => ({ operator, id: part.skillId, label: part.label ?? part.skillId })),
    hits: parts.hits.names,
    buffs: [...ids, ...carried],
    stacks: team.stacks.map(({ operator, part }) => ({ owner: team.id(operator), id: part.id })),
    triggers: team.triggers.map(({ operator, part }) => ({ owner: team.id(operator), id: part.id })),
    spSources: parts.hits.spSources,
    classes: parts.classes.list,
    windows: parts.skills.windows.map(({ operator, skills }, i) => ({ operator, skill: i < team.builds.length ? undefined : skills[0] })),
  };
}

function compileOperator(team: Team, classes: Classes, operator: number): object {
  const { ctx } = team;
  const id = team.id(operator);
  const panel = team.panel(operator);
  const full = maxEnergy(ctx, id);
  const start = ctx.scenario.startEnergy?.[id] ?? 0;
  const ids = team.builds.map((build) => build.operator).sort();
  team.gaps.lackIf(attrTotal(ctx, panel, Attr.AtbCostAddition) !== 0, id, "an SP cost addition in the panel");
  team.gaps.lackIf((panel.attrs[Attr.DamageToBrokenUnitIncrease]?.total ?? 0) !== 0, id, "DMG vs Staggered in the panel");
  return {
    energyAtStart: start === "full" ? full : Math.min(start, full),
    energyMax: full,
    energyPerSp: ENERGY.perNaturalSp * attrTotal(ctx, panel, Attr.UltimateSpGainScalar),
    orderInFrame: ids.indexOf(id),
    openingDelay: teammateStartFrames(ctx, id, true),
    attackDelay: teammateStartFrames(ctx, id),
    chainPause: teammatePauseFrames(ctx),
    buttons: buttonsOf(team, operator),
    comboRank: comboRank(ctx, id),
    statusHits: statusHits(team, classes, operator),
  };
}

/** The damage of the statuses an operator causes, with the coefficient of their level. */
function statusHits(team: Team, classes: Classes, operator: number): object {
  const hit = (kind: ReactionKind, element: string, level: number) => {
    const coefficient = team.panel(operator).attrs[levelCoefficientAttr(kind)]?.total;
    team.gaps.lackIf(coefficient === undefined, team.id(operator), `no level coefficient of ${kind}`);
    return { class: classes.ofStatus(operator, element, kind), strength: reactionBase(kind, level) * (coefficient ?? 0) };
  };
  return {
    burst: byElement((element) => hit("burst", element, 1)),
    reaction: byReaction((_reaction, element) => LEVELS.map((level) => hit("reaction", element, level))),
    combustionTick: LEVELS.map((level) => hit("combustionTick", "fire", level)),
    lift: hit("lift", "physical", 1),
    shatter: LEVELS.map((level) => hit("shatter", "physical", level)),
  };
}

function enemyRules(team: Team, skills: Skills): object {
  const { ctx, data } = team;
  const bar = maxPoise(ctx);
  return {
    staggerBar: bar,
    staggerNodes: ctx.enemy.staggerNodes.map((share) => share * bar),
    staggeredFrames: staggerFrames(ctx),
    staggeredDamage: 1 + data.constants.staggerDamageTaken,
    breakCurve: skills.curve(new Array<number>(breakHoldFrames(ctx.scenario.options.assume)).fill(0)),
    inflictionFrames: INFLICTION_FRAMES,
    vulnerableFrames: VULNERABLE_FRAMES,
    burstDelay: byElement((element) => ctx.burstDelayFrames[element]),
    reactionFrames: byReaction((reaction) => STATUS_FRAMES[reaction]),
    combustionEvery: COMBUSTION_TICK_FRAMES,
    rhythms: rhythms(team),
  };
}
