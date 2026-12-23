// The timeline engine, v1: the stepping API of docs/design/timeline.md#stepping-api.
// State is plain data; every function returns a new state. Recorded
// rotations and (later) search are drivers on top of init / legalActions /
// apply / advance.
//
// v1 models animation locks and cancel windows (from SkillData), team SP,
// cooldowns, hits landing at their kit frames with the modifiers active at
// that frame, and the enemy's arts state (status.ts): inflictions, bursts,
// reactions and their statuses. What it doesn't model yet is listed in timelineAssumptions
// and returned with every result.
//
// The engine is split by concern under timeline/ (docs/design/timeline.md, "Engine modules"); this module re-exports
// the stepping API and its types, as @efsim/engine exports them.

export type { RotationAction, TimelineOptions, TimelineScenario, ClockHold, DamageFactor, EnemyActionSpec, EnemyAction, PendingEnemyAction, Cast, LandedHit, LandingFacts, LandingInputs, ReactionRecord, TimelineState, TimelineContext, Acting, ChainStep, PendingBurst, LandingTarget, ReadySet, RollRecord, TargetLanding, TriggerRefusal, WatchedFiring, WindowEvent, WindowOpener } from "./timeline/state.ts";
export { windowBefore, withSeconds, withWindowEvent } from "./timeline/state.ts";
export { HitLog, hitAt, hitCount, hitsExact, landedHits, withHits } from "./timeline/hitlog.ts";
export { FALLBACK_LEAD_FRAMES, enemyAttacksOf, typicalActionsOf, typicalAttacks, typicalCharges, type TypicalAction } from "./timeline/enemyattacks.ts";
export { SP, ENERGY, COMBO_WINDOW_FRAMES, timelineAssumptions, DODGE, JUMP, diveFrames, linkValue, priorityOf } from "./timeline/rules.ts";
export { createContext, critTriggers, simulationCritMode, kitAssumptions, allAssumptions, panelAt, enemyActionsOf, enemyHpAt } from "./timeline/context.ts";
export type { EnergyGrantOptions } from "./timeline/resources.ts";
export { setPoise, refillPoise, holdStagger, staggerFrames, breakPhasePoise, inBreakPhase } from "./timeline/resources.ts";
export { breakHold, breakHoldFrames, comboExtraHold, comboOperatorCurveOf, comboOperatorHoldOf, cutAtResets, holdWorld, operatorHeldStops, pathSlowdowns, pauseHold } from "./timeline/clock.ts";
export { COMBO_CURVE, COMBO_CURVES, curveReadingOf, curveScales, withCurveReading } from "./timeline/curves.ts";
export { exclusiveUntil, earliestStart, enhancedBasic, lockOnSkill, ownHitsLanded, plannedAction, skillAvailable, startGateWords, startsBy, unavailableBy, unavailableWords } from "./timeline/timing.ts";
export { landingDamage, nextRandom, recomputeHit } from "./timeline/landing.ts";
export { contributionOf, hitSource, skillSource, sourceLabel, statusOfReaction, spIncomeOf, spIncomeTotal, type ContributionCredit, type ContributionReport, type SpGrant, type SpIncome } from "./timeline/contribution.ts";
export { TEAMMATE_OPENING_FRAMES, TEAMMATE_PAUSE_FRAMES, TEAMMATE_START_FRAMES } from "./timeline/teammates.ts";
export { breakPhaseModifiers, enrageModifiers, STAGE_CAST_SP_SOURCE, withStageCast } from "./timeline/stagerules.ts";
export { FAR_CAST_DISTANCE, followerShare, reachClass } from "./timeline/reach.ts";
export { advance, memoised } from "./timeline/advance.ts";
export { init, apply, applyNow, canStartAt, forceComboWindow, landedTotal, pinAt, pinLanding, replayCast, replayEvent, replayStates, replayWindowCount, simulate, simulateRuns, startsNow, targetDies, totalAt } from "./timeline/drivers.ts";
export type { RotationStates } from "./timeline/drivers.ts";
export { chanceJumpsOf, hitLandingFrames, landingPathJumps, pathElapsed, pathLandings, pathTwin, skillPaths, skippedHits, takenPathLandings, type SkillPath } from "./timeline/paths.ts";
export { SKILL_BUTTONS, attackInputSkill, buttonShows, buttonSkill, buttonSkills, chainSteps, diveOf, nextBasics, pressRing, type AttackInputOptions, type SkillButton } from "./timeline/buttons.ts";
export type { EventLanding, PinAt, PlannedJump, ReplayCastOptions, ReplayedJump, TargetDeathOptions, TimelineResult, RunSpread } from "./timeline/drivers.ts";

// State queries: read-only questions about a context or a state that drivers, reports and scratch scripts may ask
// (what a skill costs, the team's SP at a frame, an operator's energy cap, combo windows, Stagger, a kit skill), so
// none of them imports timeline/* internals. Planning code should import these from here (architecture review item 12).
export { comboReadyFrame, cooldownEndCombos, kitSkill, skillCosts, maxPoise, type QueueContext } from "./timeline/context.ts";
export { spAt, spCostAt, spMax, spRegenRate, maxEnergy, energyBlockedAt, isStaggered, skillSpGain, gainSp, reviveTeam, REVIVAL_SOURCE, levelRevivalAnswer, REVIVAL_SP_SOURCE, spStart } from "./timeline/resources.ts";
export { windowKey, windowOpen, needsWindow, queueFrame, iconQueue, windowsAhead } from "./timeline/timing.ts";
export { nextChangeAfter } from "./timeline/wake.ts";
export { everyTarget, targetEnemy } from "./timeline/targets.ts";

// What the planning code (planning/: search, payoffs, the rule driver) reads beyond the stepping API: it imports the
// timeline only through this façade (and core.ts), never timeline/* (lint). Probes and keys of planning states.
export type { CastRef, Scheduled } from "./timeline/state.ts";
export { ofKind } from "./timeline/schedule.ts";
export { CHAIN_CACHE_FRAMES, LINK_FRAMES } from "./timeline/rules.ts";
export { attrTotal } from "./timeline/context.ts";
export { addBuff } from "./timeline/actions.ts";
export { damageOptions, failedPart, predicateWords, scenarioFactorModifiers, situationAt } from "./timeline/situation.ts";
export { stateKeyText, windowKeyPart, WINDOW_RECORD_FIELDS, type ScenarioKeyFacts } from "./timeline/statekey.ts";

// What a build decides before its fight, for the lean core's kit compiler (@efsim/lean, docs/design/lean-core.md), which
// reads the engine only through this façade (lint).
export { enemyAttr, timingOf } from "./timeline/context.ts";
export { spGrantOf } from "./timeline/resources.ts";
export { comboRank } from "./timeline/timing.ts";
export { teammatePauseFrames, teammateStartFrames } from "./timeline/teammates.ts";
