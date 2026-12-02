// A logged fight's stage (DungeonTable) and the team-SP settings of its own the replay plays it under (the stage-SP
// round, 2026-11-28, in-game test 113: "there are some special battles that change either what you start with or the
// maximum or both"; the tower's Glaiver File starts at 700 SP of 700 and halves every gain).

import type { GameData, StageSp } from "@efsim/engine";
import type { LogFixture, LogHit, StageFactor } from "./zmdlogs.ts";
import { fixtureData } from "./fixturedata.ts";

/** The provenance note the importer writes (logs.ts importBattle: the log's dungeonContextId). */
const STAGE_NOTE = /from the stage's DungeonTable entry \(([^)]+)\)/;

/** Where a fight's stage came from (fixtureStageOf). */
export type StageSource = "field" | "note" | "enemy";

/**
 * The fight's stage and where it came from: the fixture's `stage` field (the log's dungeonContextId, round 25), else
 * the importer's provenance note (the same id, before the field), else, for a fixture imported without either, the
 * one stage listing its enemy id at its level (DungeonTable; 0eef's eny_0102_hstiger2_hdg021 at 90 is
 * indie_hard021_s only, not the takestwo stages listing its template at 50 and 85); undefined when no stage, or
 * several, fit. What the fixture records, never fitted to its hits.
 */
export function fixtureStageOf(data: GameData, fx: Pick<LogFixture, "enemy" | "provenance" | "stage">): { readonly stage: string; readonly from: StageSource } | undefined {
  data = fixtureData(data, fx);
  if (fx.stage !== undefined) return { stage: fx.stage, from: "field" };
  for (const n of fx.provenance.notes ?? []) {
    const m = STAGE_NOTE.exec(n);
    if (m) return { stage: m[1] as string, from: "note" };
  }
  const own = Object.entries(data.stages ?? {}).filter(([, es]) => es.some((e) => e.id === fx.enemy.id && e.level === fx.enemy.level)).map(([s]) => s);
  return own.length === 1 ? { stage: own[0] as string, from: "enemy" } : undefined;
}

/** The fight's stage (fixtureStageOf), or undefined. */
export function fixtureStage(data: GameData, fx: Pick<LogFixture, "enemy" | "provenance" | "stage">): string | undefined {
  data = fixtureData(data, fx);
  return fixtureStageOf(data, fx)?.stage;
}

/** The team-SP settings of the fight's stage (GameData.stageSp), or undefined for an ordinary stage or none known. */
export function fixtureStageSp(data: GameData, fx: Pick<LogFixture, "enemy" | "provenance" | "stage">): StageSp | undefined {
  data = fixtureData(data, fx);
  const stage = fixtureStage(data, fx);
  return stage !== undefined ? data.stageSp?.[stage] : undefined;
}

/** A logged hit (its ms and Stagger bar), or a moment of the replay (ms), for the stage's factor there (stageFactorAt). */
export type StageMoment = number | Pick<LogHit, "t" | "poise">;

/**
 * The fixture's stage factor entry (LogFixture.stageFactors) at a logged hit or a replay moment (ms), or none: every
 * entry covers [from, to); a break phase's (`endsAtBreak`: Hard 11's ×0.1, which its boss's born buff ends at the
 * Stagger break, abilityEvent 21: packages/data stageRules.ts loadBreakPhases) covers its `to` too for a logged hit
 * that lists a Stagger bar there: the breaking hit (c627 59.23 s, Arcane's seal 706 for the replay's 7,058; 8bca 69.84
 * s, Liino's bomb 4,425 for 44,248; c6d8 75.59 s, Zhuang Fangyi's attack 5), not the hits of that ms that list none
 * (c627's four Tangtang hits there read ×1.3, the Stagger's: after the break; 8bca's Arcane attack 1 and Combustion
 * tick ×1). The enginecheck.ts readers and the views' take it from here, never their own window test.
 */
export function stageFactorAt(fx: Pick<LogFixture, "stageFactors">, at: StageMoment): StageFactor | undefined {
  const t = typeof at === "number" ? at : at.t;
  const breaking = typeof at !== "number" && at.poise !== undefined && at.poise !== null;
  return fx.stageFactors?.find((w) => t >= w.from && (t < w.to || (w.endsAtBreak !== undefined && t === w.to && breaking)));
}
