// What the answer cache's keys read of the measure worker's scripts (packages/logs answercache.ts): ANSWER_FORMAT and
// each kind's JOB_FORMATS entry, not the scripts' whole text (round 30, round 29's own report point 1: adding a
// describing extra, HoldsSig, changed the key, so every worktree's next measure replayed its base once and
// scripts/identity.ts replayed all logs on both sides). The formats live beside the key in packages/logs
// answercache.ts (round 46, the round-44-tools report point 1: the CLI reads kept answers by that key); this file
// re-exports them and keeps the scripts' blob ids.
//
// When a script in WORKER_FILES changes, tests/answer-cache.test.ts fails until its blob id here names its new text
// (`node scripts/answer-cache.ts --worker-blob --write` sets them; npm run lint:changed runs the test when one changed),
// and the change decides the formats of the kinds the script computes (its `kinds`; round 46, the round-44-structure
// report point 1: each job kind's computation is a module of scripts/measure-jobs/, so a change to identity's parts
// decides identity's format alone):
//   - an answer computed differently (snapshotEntry's call, the verdicts, identityOf's parts, an extra's meaning or
//     its fields' units): bump that kind's JOB_FORMATS entry (packages/logs/src/answercache.ts), so no kept answer of
//     the old computation is read; ANSWER_FORMAT only when every kind's is (the dispatcher's tree loading, say);
//   - a new describing extra (an optional field of an entry answer that measure reads only where both sides have it), a
//     comment, a type: leave it. Kept answers lack the extra, as an older commit's code would, and measure's lines
//     skip a log without it on either side (holdsMovedLines, rerolledLines, the reading reach: measured as unknown).
// The formats' file is outside the code key (answercache.ts KEY_LEFT_OUT: they are hashed by value), so a JOB_FORMATS
// bump keeps the other kinds' kept answers (round 33, round 32's own report point 1).
//
// Usage: a constant (node scripts/measure-format.ts --help prints this header).

import { printHelp } from "./usage.ts";

export { ANSWER_FORMAT, JOB_FORMATS } from "../packages/logs/src/answercache.ts";

/**
 * Each script a measure answer is computed with: its git blob id when the formats of its kinds were last decided
 * (tests/answer-cache.test.ts), and those kinds (MeasureJob.what; "*": every kind, the decision is ANSWER_FORMAT).
 */
export const WORKER_FILES: Readonly<Record<string, { readonly blob: string; readonly kinds: readonly string[] }>> = {
  "scripts/measure-worker.ts": { blob: "0c6cfa9b7c4d85df09a27f37fb93d38c95d30c0b", kinds: ["*"] },
  "scripts/measure-jobs/context.ts": { blob: "044c8ef901abd068229686a7b64dfa4b13d26477", kinds: ["*"] },
  "scripts/measure-jobs/entry.ts": { blob: "c33720cadd404d02823cbdb78b9e752e47cdd934", kinds: ["entry", "totals"] },
  "scripts/measure-jobs/totals.ts": { blob: "166ca3b165ef02747a958f5fcec49c8f0fe30812", kinds: ["totals"] },
  "scripts/measure-jobs/placement.ts": { blob: "d5ee7457ff384be0c427e08182b018db37e73e07", kinds: ["placement", "identity"] },
  "scripts/measure-jobs/negative.ts": { blob: "60e28e0d44b95d87ad49d552565cbc096731d1fb", kinds: ["negative"] },
  "scripts/measure-jobs/identity.ts": { blob: "4e83e6753439fbbf725ce08bfe632c303ba17db9", kinds: ["identity", "data", "data-parts"] },
  "scripts/measure-jobs/unaided.ts": { blob: "6e8ff6b93a6addacb17632f3236b3d82b2fa60f0", kinds: ["unaided"] },
  "scripts/measured-records.ts": { blob: "aded469fce3e4b3c48ff9eef450f06e7172a59e6", kinds: ["entry", "totals"] },
  "scripts/order-meets.ts": { blob: "21e1545be8e93cf2eb7624f5b63777bc91588a8b", kinds: ["entry", "totals"] },
};

if (process.argv[1]?.endsWith("measure-format.ts")) printHelp(process.argv.slice(2), import.meta.url);
