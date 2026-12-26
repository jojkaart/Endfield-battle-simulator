// What a fight is besides its kits: the scenario, its options, the enemy and the engine's open readings, each taken apart
// into what the core's rules are written for and what they don't know.
import { SIMULATION_ASSUMPTIONS, maxPoise, readingOf, type EnemyData, type TimelineContext, type TimelineScenario } from "@efsim/engine";
import type { Gaps } from "./gaps.ts";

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
  "combo-window-cooldown": "shut",
  "combo-window-count": "highest",
  "combo-window-ultimate": "runs",
  "combustion-snapshot": "last-tick",
  "combustion-snapshot-zones": "atk",
  "control-immunity": "listed",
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
  "ultimate-in-stop": "waits",
};
/** Any reading of these will do: the engine's own function answers in the compiler, or what asks for one is refused. */
const ANY_READING: ReadonlySet<string> = new Set([
  "combo-curve",
  "combo-reset",
  "follower-reach",
  "stagger-recovery",
  "teammate-pause",
  "teammate-start",
  "window-reaction",
]);

/** Everything about the fight the core doesn't know, but for its kits. `watched`: compile.ts. */
export function checkFight(ctx: TimelineContext, gaps: Gaps, watched: boolean): void {
  checkScenario(ctx.scenario, gaps);
  checkEnemy(ctx.enemy, gaps, watched);
  gaps.lackIf(!Number.isFinite(maxPoise(ctx)), ctx.enemy.id, "an enemy without a Stagger bar");
  gaps.lackIf(!ctx.enemy.levels[ctx.scenario.target.level - 1], ctx.enemy.id, `an enemy without attributes at level ${ctx.scenario.target.level}`);
  for (const { id } of SIMULATION_ASSUMPTIONS) {
    if (ANY_READING.has(id)) continue;
    const reading = readingOf(ctx.scenario.options.assume, id);
    gaps.lackIf(reading !== READINGS[id], "the scenario", `engine reading ${id}=${reading}`);
  }
  // Its panel is the whole fight's, but for a hit on the last frame of a fight that ends with it.
  gaps.lackIf([...(ctx.foodEnds?.values() ?? [])].some(({ frame }) => frame < ctx.scenario.durationFrames), "the scenario", "food that ends before the fight");
  for (const { operator } of ctx.scenario.team) {
    const kit = ctx.kits.get(operator);
    if (!kit) {
      gaps.lack(operator, "an operator without a kit");
      return gaps.refuse();
    }
    // Its skills, buffs, stacks and triggers are the compiler's; its assumptions and conditions are in them already.
    const { operator: _operator, skills: _skills, buffs: _buffs, triggers: _triggers, assumptions: _assumptions, activeConditions: _conditions, stacks: _stacks, statusTweaks: _tweaks, ...rest } = kit;
    gaps.rest(rest, "kit", operator);
  }
}

function checkScenario(scenario: TimelineScenario, gaps: Gaps): void {
  const where = "the scenario";
  const { team: _team, target, durationFrames: _duration, rotation: _rotation, options, controlled: _controlled, comboPriority: _priority, startEnergy: _energy, enemyActions, ...rest } = scenario;
  gaps.rest(rest, "scenario", where);
  // Its own attacks come as the logs show them (enemy.ts).
  for (const action of enemyActions ?? []) gaps.lackIf(!action.typical, where, `an enemy action ${action.kind} at a time of its own`);
  const { enemy: _enemy, level: _level, controlImmune: _immune, ...ofTarget } = target;
  gaps.rest(ofTarget, "target", where);
  // The engine says a follower's share, whoever sets it (hits.ts).
  const { crit, seed: _seed, teammateAttacks, modifiers, assume: _assume, reachShare: _share, ...ofOptions } = options;
  gaps.rest(ofOptions, "option", where);
  gaps.lackIf(crit !== "distribution" && crit !== "expected", where, `crit mode ${crit}`);
  gaps.lackIf(!teammateAttacks, where, "teammates that don't attack");
  gaps.lackIf(modifiers?.length, where, "fight-wide modifiers");
}

function checkEnemy(enemy: EnemyData, gaps: Gaps, watched: boolean): void {
  const { id, controlImmune: _immune, name: _name, levels: _levels, staticAttrs: _attributes, resistance: _resistance, finisherSp: _sp, staggerNodes: _nodes, ...more } = enemy;
  // The first two only conditions of a kit read; the others only an enemy action the scenario would name (above): what an
  // interrupted attack costs its Stagger bar, what the end of its life brings the team, which no fight here reaches.
  const { rank: _rank, superArmor: _armor, weaknessPoise: _poise, revival: _revival, attacks: _attacks, ...others } = more;
  const { enrage, breakPhases, openingShield, numberShield, statusRules, teamBuff, stageStagger, ...rest } = others;
  gaps.lackIf(statusRules, id, "the stage's own rules on statuses");
  gaps.rest(rest, "enemy", id);
  const { level } = enemy.revival ?? {};
  gaps.lackIf(watched && level && !(level.comboReset && level.sp === "start"), id, "a revival that doesn't start the combos and SP again");
  if (watched) return;
  gaps.lackIf(enrage, id, "the enemy's shield that halves damage");
  gaps.lackIf(breakPhases, id, "the enemy's break phase");
  gaps.lackIf(openingShield ?? numberShield, id, "the enemy's shield that lets no damage through");
  gaps.lackIf(teamBuff, id, "the stage's buff on the team");
  gaps.lackIf(stageStagger, id, "the stage's own Stagger on the enemy");
}
