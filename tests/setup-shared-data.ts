// The test files share one loaded GameData per worker (vitest.config.ts: isolate false, so loadGameData's cache
// outlives a file: loading takes ~15 s and ran once per file before, 80% of the suite's time). Freezing it makes a
// test or engine path that writes into the shared data throw instead of leaking into the files that run after it.
//
// What that asks of a test (round 26, the per-version data report point 3: a poisoned-data test met "Cannot redefine
// property", and module state a test set leaked into later files):
//   - never mutate the loaded GameData: make a copy, and where the code under test must take it as the loader's own
//     (fixtureData moves only data the loader made), `adoptAsLoaded(copy, like)` from @efsim/data;
//   - module state a test sets (forbidDefaultVersion, a cache switch, an env variable) is reset in afterEach, since
//     the next file runs in the same worker with the same modules.
import { keptVersions, loadGameData } from "@efsim/data";

function deepFreeze(value: unknown, seen: Set<object>): void {
  if (typeof value !== "object" || value === null || seen.has(value)) return;
  seen.add(value);
  for (const v of Object.values(value)) deepFreeze(v, seen);
  Object.freeze(value);
}

// Every kept game version's (docs/design/data.md#game-versions): a log replays with its own version's data.
for (const version of keptVersions()) {
  const data = loadGameData(version);
  if (!Object.isFrozen(data)) deepFreeze(data, new Set());
}
