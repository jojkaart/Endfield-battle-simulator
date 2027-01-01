// The kit compiler: a team's fight (the engine's context: builds, panels, kits with their equipment and readings) into the
// nested object the core reads (packages/lean/core/src/model.rs, which describes it). Whatever a fight can't change is
// worked out here; what the core can't play is refused by name.
import {
  ENERGY,
  FPS,
  INFLICTION_FRAMES,
  SP,
  VULNERABLE_FRAMES,
  breakHoldFrames,
  comboRank,
  createContext,
  linkValue,
  maxEnergy,
  maxPoise,
  skillSpGain,
  spStart,
  staggerFrames,
  teammatePauseFrames,
  teammateStartFrames,
  type GameData,
  type StackDef,
  type TimelineContext,
  type TimelineScenario,
} from "@efsim/engine";
import { NEVER } from "../core.ts";
import { Applications } from "./applies.ts";
import { Buffs, type EnergyEfficiency, type FasterCooldowns } from "./buffs.ts";
import { checkFight } from "./checks.ts";
import { Classes, type DamageClass } from "./classes.ts";
import { Expressions, times } from "./expressions.ts";
import { Gaps } from "./gaps.ts";
import { Hits, type HitName, type SpSource } from "./hits.ts";
import { rhythms } from "./enemy.ts";
import { compileListeners } from "./listeners.ts";
import { buttonsOf, finishersOf, isChainAttack } from "./presses.ts";
import { Skills } from "./skills.ts";
import { statusEffects, statusHits } from "./statuses.ts";
import { CARRIED_LINK, Team, type Owned } from "./team.ts";
import { compileTriggers } from "./triggers.ts";
import { LEVELS, byElement } from "./words.ts";

/** What the core's numbers stand for, for reports. */
export interface Names {
  readonly operators: readonly string[];
  /** By operator, a full gauge of their ultimate. */
  readonly energyMax: readonly number[];
  readonly energyEfficiency: readonly EnergyEfficiency[];
  readonly controlled: number;
  /** Whether the controlled operator has a finisher. */
  readonly finisher: boolean;
  readonly skills: readonly { readonly operator: number; readonly id: string; readonly label: string }[];
  /** The basic attacks that give SP. */
  readonly finalStrikes: readonly number[];
  readonly hits: readonly HitName[];
  readonly buffs: readonly { readonly owner: string; readonly id: string }[];
  readonly fasterCooldowns: readonly FasterCooldowns[];
  readonly stacks: readonly { readonly owner: string; readonly id: string }[];
  readonly triggers: readonly { readonly owner: string; readonly id: string }[];
  readonly spSources: readonly SpSource[];
  /** A status's damage goes by its class. */
  readonly classes: readonly DamageClass[];
  /** By combo window, its operator and the ids of its skills, and the skill where it is that skill's alone. */
  readonly windows: readonly { readonly operator: number; readonly skills: readonly string[]; readonly skill?: number | undefined }[];
}

/** A team's fight, whatever energy it starts with. */
export interface CompiledFight {
  /** The core's Model: all that crosses the border. */
  readonly model: object;
  readonly names: Names;
  readonly ctx: TimelineContext;
}

/**
 * `watched`: a fight somebody saw, to be played by what they saw (core.ts Watched). Then teammates attack only when they
 * were seen to, a kit can ask for the enemy's HP and for what was picked up, and a stage's rules on the damage, which the
 * core doesn't play, are whoever's reads the landings. `toStagger`: one played by rules is over with the enemy's first
 * Stagger, where that is sooner than the scenario's end.
 */
export function compileFight(data: GameData, scenario: TimelineScenario, { watched = false, toStagger = false }: { readonly watched?: boolean; readonly toStagger?: boolean } = {}): CompiledFight {
  const ctx = createContext(data, { ...scenario, rotation: [] });
  const gaps = new Gaps();
  checkFight(ctx, gaps, watched);
  const team = new Team(ctx, gaps, watched);
  const expressions = new Expressions(team);
  const classes = new Classes(team);
  const buffs = new Buffs(team, expressions, classes);
  const applications = new Applications(team, expressions);
  const hits = new Hits(team, expressions, applications, classes, buffs);
  const skills = new Skills(team, expressions, hits, buffs);
  // They add their own hits, whose events the listeners are asked for.
  const triggers = compileTriggers({ team, expressions, applications, buffs, hits, skills });
  const operators = team.builds.map((_, operator) => compileOperator(team, { applications, classes, expressions, hits }, operator));
  const listeners = compileListeners(team, { applications, buffs, classes, hits });
  const enemy = enemyRules(team, skills);
  const model = {
    fightFrames: scenario.durationFrames,
    endsWithStagger: toStagger,
    controlled: team.controlled,
    chainPause: teammatePauseFrames(ctx),
    operators,
    skills: skills.list,
    hits: hits.list,
    stacks: team.stacks.map((stack) => compileStack(team, expressions, stack)),
    buffs: buffs.list.map((buff) => buff.core),
    triggers,
    classes: classes.compile(buffs.list),
    curves: skills.curves,
    windows: skills.windows.map((window) => ({ operator: window.operator, skills: window.skills })),
    fasterCooldowns: buffs.fasterCooldowns(),
    listeners,
    sp: spRules(ctx),
    enemy,
    links: { battle: links("battle"), ultimate: links("ultimate"), buffs: buffs.links },
  };
  gaps.refuse();
  return { model, names: namesOf(team, { buffs, classes, hits, skills }), ctx };
}

function spRules(ctx: TimelineContext): object {
  const { max = SP.max, regenScale = 1 } = ctx.scenario.stageSp ?? {};
  return { start: spStart(ctx), max, perFrame: (SP.perSecond * regenScale) / FPS, pause: SP.pauseAfterSpendFrames };
}

/** What a scenario has of its own of a team's compiled fight. */
export type Start = Pick<TimelineScenario, "startEnergy">;

/** By operator, the energy a fight starts with; no gauge has more than it holds. */
export function energyAtStart({ operators, energyMax }: Names, { startEnergy = {} }: Start): number[] {
  return operators.map((operator, i) => {
    const [start, full] = [startEnergy[operator] ?? 0, energyMax[i] as number];
    return start === "full" ? full : Math.min(start, full);
  });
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
  const carried = team.builds.map((build) => ({ owner: build.operator, id: CARRIED_LINK }));
  return {
    controlled: team.controlled,
    finisher: finishersOf(team, team.controlled).length > 0,
    finalStrikes: team.skills.flatMap(({ operator, part }, i) => (isChainAttack(team, part) && skillSpGain(team.ctx, team.id(operator), part.skillId) > 0 ? [i] : [])),
    operators: team.builds.map((build) => build.operator),
    energyMax: team.builds.map((build) => maxEnergy(team.ctx, build.operator)),
    energyEfficiency: team.builds.map((_, operator) => parts.buffs.energyEfficiency(operator)),
    skills: team.skills.map(({ operator, part }) => ({ operator, id: part.skillId, label: part.label ?? part.skillId })),
    hits: parts.hits.names,
    buffs: [...ids, ...carried],
    fasterCooldowns: parts.buffs.fasterCooldowns(),
    stacks: team.stacks.map(({ operator, part }) => ({ owner: team.id(operator), id: part.id })),
    triggers: team.triggers.map(({ operator, part }) => ({ owner: team.id(operator), id: part.id })),
    spSources: parts.hits.spSources,
    classes: parts.classes.list,
    windows: parts.skills.windows.map(({ operator, skills }, i) => ({
      operator,
      skills: skills.map((skill) => team.skills[skill]?.part.skillId as string),
      skill: i < team.builds.length ? undefined : skills[0],
    })),
  };
}

function compileOperator(team: Team, { applications, classes, expressions, hits }: { readonly applications: Applications; readonly classes: Classes; readonly expressions: Expressions; readonly hits: Hits }, operator: number): object {
  const { ctx } = team;
  const id = team.id(operator);
  const ids = team.builds.map((build) => build.operator).sort();

  return {
    energyMax: maxEnergy(ctx, id),
    energyPerSp: times(hits.energyFactor(operator), ENERGY.perNaturalSp),
    orderInFrame: ids.indexOf(id),
    openingDelay: team.watched ? NEVER : teammateStartFrames(ctx, id, true),
    attackDelay: team.watched ? NEVER : teammateStartFrames(ctx, id),
    buttons: buttonsOf(team, expressions, operator),
    comboRank: comboRank(ctx, id),
    statusHits: statusHits(team, classes, operator, (status) => applications.factor(operator, status), hits.statusStaggerFactor(operator)),
    statusEffects: statusEffects(applications.tweaks(operator)),
  };
}

/** Of the Stagger bar, for a fight in which somebody saw it break. */
const NEXT_TO_NOTHING = 1e-9;

function enemyRules(team: Team, skills: Skills): object {
  const { ctx, data } = team;
  const bar = maxPoise(ctx);
  return {
    staggerBar: bar,
    staggerLeft: team.watched ? bar * NEXT_TO_NOTHING : 0,
    staggerNodes: ctx.enemy.staggerNodes.map((share) => share * bar),
    staggeredFrames: staggerFrames(ctx),
    staggeredMoreDamage: data.constants.staggerDamageTaken,
    breakCurve: skills.curve(new Array<number>(breakHoldFrames(ctx.scenario.options.assume)).fill(0)),
    inflictionFrames: INFLICTION_FRAMES,
    vulnerableFrames: VULNERABLE_FRAMES,
    burstDelay: byElement((element) => ctx.burstDelayFrames[element]),
    controlImmune: (ctx.scenario.target.controlImmune ?? ctx.enemy.controlImmune) === true,
    rhythms: rhythms(team),
  };
}
