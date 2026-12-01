// A logged fight's stage (DungeonTable) and the team-SP settings of its own the replay plays it under (the stage-SP
// round, 2026-11-28, in-game test 113: "there are some special battles that change either what you start with or the
// maximum or both"; the tower's Glaiver File starts at 700 SP of 700 and halves every gain).

import type { GameData, StageSp } from "@efsim/engine";
import type { LogFixture } from "./zmdlogs.ts";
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
