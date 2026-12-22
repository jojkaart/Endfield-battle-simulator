// The kit compiler: a team's fight (the engine's context: builds, panels, kits with their equipment and readings) into the
// nested object the core reads (packages/lean/core/src/model.rs, which describes it). Whatever a fight can't change is
// worked out here; what the core can't play is refused by name.
import {
  Attr,
  COMBUSTION_TICK_FRAMES,
  ENERGY,
  INFLICTION_FRAMES,
  SP,
  STATUS_FRAMES,
  VULNERABLE_FRAMES,
  attrTotal,
  createContext,
  levelCoefficientAttr,
  linkValue,
  maxEnergy,
  maxPoise,
  reactionBase,
  readingOf,
  staggerFrames,
  teammatePauseFrames,
  teammateStartFrames,
  timingOf,
  type GameData,
  type ReactionKind,
  type TimelineContext,
  type TimelineScenario,
} from "@efsim/engine";
import { Buffs } from "./buffs.ts";
import { Classes, type DamageClass } from "./classes.ts";
import { Expressions } from "./expressions.ts";
import type { FoldedHit, Part } from "./folded.ts";
import { Gaps } from "./gaps.ts";
import { Hits, type SpSource } from "./hits.ts";
import { compileListeners } from "./listeners.ts";
import { Skills } from "./skills.ts";
import { Team } from "./team.ts";
import { Triggers } from "./triggers.ts";

/** What the core's numbers stand for, for reports. */
export interface Names {
  readonly operators: readonly string[];
  readonly skills: readonly string[];
  readonly hits: readonly { readonly operator: string; readonly skillId: string; readonly hitId: string }[];
  readonly buffs: readonly { readonly owner: string; readonly id: string }[];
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
  /** By class, then zone as the core orders them. */
  readonly classes: readonly (readonly Part[])[];
  readonly hits: readonly FoldedHit[];
}

/** The engine readings the core's rules are written for: a fight under another is refused. */
const READINGS: Readonly<Record<string, string>> = {
  "battle-sub-skills": "count",
  "break-hold": "14f",
  "break-hold-combo": "added",
  "buff-in-stop": "held",
  "burst-stops": "all",
  "combo-operator-hold": "none",
  "combo-overlap": "own",
  "combo-queue": "queue",
  "combo-window-cooldown": "trigger",
  "combo-window-count": "highest",
  "combo-window-press": "kept",
  "combo-window-ultimate": "runs",
  "combustion-snapshot": "last-tick",
  "combustion-snapshot-zones": "atk",
  "enemy-attacks": "typical",
  "finisher-stagger": "cast",
  "finisher-ultimate": "cuts",
  "freeze-ramp": "statuses",
  "own-slowdown": "created",
  "sp-regen": "pause",
  "sp-start": "200",
  "stagger-freeze": "held",
  "status-hit-order": "first",
  "status-in-stop": "held",
  "tick-snapshot": "last-tick",
  "trigger-cooldowns": "kit",
};
/** The stop when the Stagger bar breaks, by the reading above. */
const BREAK_FRAMES = 14;
const LEVELS = [1, 2, 3, 4] as const;
const ELEMENTS = ["fire", "pulse", "cryst", "natural"] as const;

export function compileFight(data: GameData, scenario: TimelineScenario): CompiledFight {
  const ctx = createContext(data, { ...scenario, rotation: [] });
  const gaps = new Gaps();
  checkScenario(ctx, gaps);
  gaps.refuse();
  const team = new Team(ctx, gaps);
  const expressions = new Expressions(team);
  const classes = new Classes(team);
  const buffs = new Buffs(team, expressions, classes);
  const hits = new Hits(team, expressions, classes, buffs);
  const skills = new Skills(team, expressions, hits);
  const triggers = new Triggers(team, expressions, { buffs, hits, skills });
  const listeners = compileListeners(team, hits);
  const operators = team.builds.map((_, operator) => compileOperator(team, classes, operator));
  const enemy = enemyRules(team, skills);
  const model = {
    fightFrames: scenario.durationFrames,
    controlled: team.controlled,
    operators,
    skills: skills.list,
    hits: hits.list,
    buffs: buffs.list.map((buff) => buff.core),
    triggers: triggers.list,
    classes: classes.compile(buffs.list),
    curves: skills.curves,
    windows: skills.windows.map((window) => ({ skills: window.skills })),
    listeners,
    sp: { start: SP.start, max: SP.max, perFrame: SP.perSecond / 30, pause: SP.pauseAfterSpendFrames },
    enemy,
    links: { battle: links("battle"), ultimate: links("ultimate"), buffs: buffs.links },
  };
  gaps.refuse();
  const folded = { classes: classes.starts, hits: hits.folded };
  return { model, names: namesOf(team, { buffs, classes, hits, skills }), folded, ctx };
}

function links(kind: "battle" | "ultimate"): number[] {
  return [0, ...LEVELS].map((taken) => linkValue(kind, taken));
}

function namesOf(team: Team, parts: { readonly buffs: Buffs; readonly classes: Classes; readonly hits: Hits; readonly skills: Skills }): Names {
  const ids = team.buffs.map(({ operator, part }) => ({ owner: team.id(operator), id: part.id }));
  const carried = team.builds.map((build) => ({ owner: build.operator, id: "link" }));
  return {
    operators: team.builds.map((build) => build.operator),
    skills: team.skills.map((x) => x.part.skillId),
    hits: parts.hits.names,
    buffs: [...ids, ...carried],
    triggers: team.triggers.map(({ operator, part }) => ({ owner: team.id(operator), id: part.id })),
    spSources: parts.hits.spSources,
    classes: parts.classes.list,
    windows: parts.skills.windows.map(({ operator, skills }, i) => ({ operator, skill: i < team.builds.length ? undefined : skills[0] })),
  };
}

/** What the scenario and the enemy have that the core doesn't know. */
function checkScenario(ctx: TimelineContext, gaps: Gaps): void {
  const { scenario, enemy } = ctx;
  const where = "the scenario";
  const { options } = scenario;
  gaps.lackIf(options.crit !== "distribution", where, `crit mode ${options.crit}`);
  gaps.lackIf(options.dodge, where, "perfect dodges");
  gaps.lackIf(!options.teammateAttacks, where, "teammates that don't attack");
  gaps.lackIf(options.modifiers?.length, where, "fight-wide modifiers");
  gaps.lackIf(ctx.foodEnds, where, "food");
  gaps.lackIf(ctx.replayed || ctx.attribution, where, "a replayed or attributed fight");
  const unknown = ["clockHolds", "damageFactors", "enemyHp", "enemyAway", "stageSp", "startStacks", "landingTargets"] as const;
  for (const field of unknown) gaps.lackIf(scenario[field] !== undefined, where, `scenario.${field}`);
  for (const action of scenario.enemyActions ?? []) gaps.lackIf(!action.typical, where, `an enemy action ${action.kind} at a time of its own`);
  for (const field of ["statusRules", "breakPhases", "teamBuff"] as const) gaps.lackIf(enemy[field] !== undefined, enemy.id, field);
  gaps.lackIf(scenario.target.controlImmune ?? enemy.controlImmune, enemy.id, "a control-immune enemy");
  for (const [id, reading] of Object.entries(READINGS)) {
    const wanted = readingOf(options.assume, id);
    gaps.lackIf(wanted !== reading, where, `engine reading ${id}=${wanted}`);
  }
  for (const { operator } of scenario.team) {
    const kit = ctx.kits.get(operator);
    gaps.lackIf(!kit, operator, "an operator without a kit");
    for (const stack of kit?.stacks ?? []) gaps.lack(`${operator} stack ${stack.id}`, "a kit stack");
    gaps.lackIf(kit?.statusTweaks?.length, operator, "status tweaks");
  }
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
    firstAttack: firstAttack(team, operator),
    statusHits: statusHits(team, classes, operator),
  };
}

/** The first step of an operator's basic attacks. */
function firstAttack(team: Team, operator: number): number | null {
  const isFirst = team.skillsOf(operator, (x) => x.kind === "basic" && !x.chainStep && !x.followUpOnly && timingOf(team.ctx, x.skillId).specification === 1);
  const named = team.skillsOf(operator, (x) => x.skillId === `${team.id(operator)}_attack1`);
  return isFirst.find((skill) => named.includes(skill)) ?? isFirst[0] ?? null;
}

/** The damage of the statuses an operator causes, with the coefficient of their level. */
function statusHits(team: Team, classes: Classes, operator: number): object {
  const hit = (kind: ReactionKind, element: string, level: number) => {
    const coefficient = team.panel(operator).attrs[levelCoefficientAttr(kind)]?.total;
    team.gaps.lackIf(coefficient === undefined, team.id(operator), `no level coefficient of ${kind}`);
    return { class: classes.ofStatus(operator, element, kind), strength: reactionBase(kind, level) * (coefficient ?? 0) };
  };
  return {
    burst: ELEMENTS.map((element) => hit("burst", element, 1)),
    reaction: ELEMENTS.map((element) => LEVELS.map((level) => hit("reaction", element, level))),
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
    breakCurve: skills.curve(new Array<number>(BREAK_FRAMES).fill(0)),
    inflictionFrames: INFLICTION_FRAMES,
    vulnerableFrames: VULNERABLE_FRAMES,
    burstDelay: ELEMENTS.map((element) => ctx.burstDelayFrames[element]),
    reactionFrames: [STATUS_FRAMES.combustion, STATUS_FRAMES.electrification, STATUS_FRAMES.solidification, STATUS_FRAMES.corrosion],
    combustionEvery: COMBUSTION_TICK_FRAMES,
  };
}
