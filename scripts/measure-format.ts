// What the answer cache's code key reads of the measure worker (scripts/answer-cache.ts keyOf): ANSWER_FORMAT, not the
// worker's whole text (round 30, round 29's own report point 1: adding a describing extra, HoldsSig, changed the key,
// so every worktree's next measure replayed its base once and scripts/identity.ts replayed all logs on both sides).
//
// When scripts/measure-worker.ts changes, tests/answer-cache.test.ts fails until WORKER_BLOB names its new text, and
// the change decides ANSWER_FORMAT:
//   - an answer computed differently (snapshotEntry's call, the verdicts, identityOf's parts, an extra's meaning or
//     its fields' units): bump ANSWER_FORMAT, so no kept answer of the old computation is read;
//   - a new describing extra (an optional field of MeasureAnswer that measure reads only where both sides have it), a
//     comment, a type: leave it. Kept answers lack the extra, as an older commit's code would, and measure's lines
//     skip a log without it on either side (holdsMovedLines, rerolledLines, the reading reach: measured as unknown).
//
// Usage: a constant (node scripts/measure-format.ts --help prints this header).

import { printHelp } from "./usage.ts";

/** The worker's answer format: bumped when an answer is computed differently (see above). */
export const ANSWER_FORMAT = 1;

/** The git blob id of the scripts/measure-worker.ts this format was last checked against (tests/answer-cache.test.ts). */
export const WORKER_BLOB = "e9a825a16ea033c540daf3fe876433a9d26ee7c7";

if (process.argv[1]?.endsWith("measure-format.ts")) printHelp(process.argv.slice(2), import.meta.url);
