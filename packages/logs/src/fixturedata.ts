// The game data a fixture replays with (docs/design/data.md#game-versions): each log replays with the data of the game
// version it was played on (@efsim/data versionOf: its battle's start against the kept versions' release windows), so
// every exported function of this package that takes the game data and a fixture starts with
// `data = fixtureData(data, fx)`, as readings go through readingOf (tests/fixture-data.test.ts checks both by the
// sources and by a replay with the newest data poisoned). Here rather than in @efsim/data: a combo-curve reading's copy
// (the engine's withCurveReading) is moved by its raw data, and the data package imports nothing of the timeline.

import { inVersion, kitFilesOf, namesVersion, newestVersion, versionOf, versionOfData, versionWithKits, type VersionedFixture } from "@efsim/data";
import { curveReadingOf, withCurveReading, type GameData } from "@efsim/engine";

/** What fixtureData reads of a fixture: its version (versionOf) and its team. */
export interface DataFixture extends VersionedFixture {
  readonly team?: readonly { readonly operator: string }[];
}

/**
 * The game data a fixture replays with: `data` when it is of the fixture's game version, else that version's GameData
 * with the same --kit files (@efsim/data kitFilesOf) and the same combo-curve reading. A test's data built without a
 * version, or a fixture without a battle date or a named version (a synthetic one), keeps `data`. A GameData derived
 * by hand from another version's (a test's kit variant) is an error, not replaced: its changes would be lost; derive
 * it from gameDataFor(fx). So is a GameData another module instance loaded (another tree's packages in the same
 * process: a measure worker's variant tree): the registry of what was loaded is per instance. A team member the version's tables lack (an operator a later patch added) is an error: a
 * log only replays in a version that has its team.
 */
export function fixtureData(data: GameData, fx: DataFixture): GameData {
  const have = versionOfData(data);
  if (have === null || !namesVersion(fx)) return data;
  const want = versionOf(fx);
  let out = data;
  if (want !== have) {
    const curve = curveReadingOf(data);
    const raw = curve?.raw ?? data;
    const files = kitFilesOf(raw);
    // kitFilesOf reads a registry of the GameData this module instance's @efsim/data loaded: an object it didn't make is
    // a hand-made copy, or another instance's (round 64, the round-62-measure-reach report point 2: a measure worker's
    // totals job runs a variant tree's packages beside its own, and the plain tree's data read as "derived by hand").
    if (files === undefined) throw new Error(`${fx.id ?? "a fixture"} is a game ${want} log, but the data given (game ${have}'s) isn't one this module instance's @efsim/data loaded: either it is derived by hand (derive it from gameDataFor(fx): loadGameData("${want}"), @efsim/data), or it is a GameData from another module instance (another tree's @efsim/data, a second checkout loaded beside this one): pass this instance's own loadGameData()`);
    out = versionWithKits(want, files);
    if (curve) out = withCurveReading(out, { "combo-curve": curve.reading });
  }
  for (const m of fx.team ?? []) if (!out.operators[m.operator]) throw new Error(`${fx.id ?? "a fixture"}: game ${want}'s data has no ${m.operator} (an operator of a later patch?): a log only replays in a version that has its team`);
  return out;
}

/**
 * What a raw BuffData read at replay time names its game version by: the run's game data (its provenance's version)
 * or its fixture (versionOf), whichever the caller has.
 */
export type RunVersion = Pick<GameData, "provenance"> | VersionedFixture;

/** The game version a run reads (RunVersion): the newest for a test's data built without one or a synthetic fixture. */
export function runVersion(at: RunVersion): string {
  if ("sources" in at.provenance) return (at.provenance as GameData["provenance"]).gameVersion ?? newestVersion();
  const fx = at as VersionedFixture;
  return namesVersion(fx) ? versionOf(fx) : newestVersion();
}

/** Runs a raw read (@efsim/data's file readers) on the run's game version (runVersion). */
export function readsIn<T>(at: RunVersion, f: () => T): T {
  return inVersion(runVersion(at), f);
}
