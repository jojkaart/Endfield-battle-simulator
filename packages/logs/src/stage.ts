// A logged fight's stage (DungeonTable) and the team-SP settings of its own the replay plays it under (the stage-SP
// round, 2026-11-28, in-game test 113: "there are some special battles that change either what you start with or the
// maximum or both"; the tower's Glaiver File starts at 700 SP of 700 and halves every gain).

import type { GameData, StageSp } from "@efsim/engine";
import type { LogFixture } from "./zmdlogs.ts";

/** The provenance note the importer writes (logs.ts importBattle: the log's dungeonContextId). */
const STAGE_NOTE = /from the stage's DungeonTable entry \(([^)]+)\)/;

/**
 * The fight's stage: the one the log named (the importer's provenance note, from the log's dungeonContextId), else, for
 * a fixture imported without it, the one stage listing its enemy id at its level (DungeonTable; 0eef's
 * eny_0102_hstiger2_hdg021 at 90 is indie_hard021_s only, not the takestwo stages listing its template at 50 and 85);
 * undefined when no stage, or several, fit. What the fixture records, never fitted to its hits.
 */
export function fixtureStage(data: GameData, fx: Pick<LogFixture, "enemy" | "provenance">): string | undefined {
  for (const n of fx.provenance.notes ?? []) {
    const m = STAGE_NOTE.exec(n);
    if (m) return m[1];
  }
  const own = Object.entries(data.stages ?? {}).filter(([, es]) => es.some((e) => e.id === fx.enemy.id && e.level === fx.enemy.level)).map(([s]) => s);
  return own.length === 1 ? own[0] : undefined;
}

/** The team-SP settings of the fight's stage (GameData.stageSp), or undefined for an ordinary stage or none known. */
export function fixtureStageSp(data: GameData, fx: Pick<LogFixture, "enemy" | "provenance">): StageSp | undefined {
  const stage = fixtureStage(data, fx);
  return stage !== undefined ? data.stageSp?.[stage] : undefined;
}
