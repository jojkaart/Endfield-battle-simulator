// What the answer cache's code key reads of the measure worker (scripts/answer-cache.ts keyOf): ANSWER_FORMAT, not the
// worker's whole text (round 30, round 29's own report point 1: adding a describing extra, HoldsSig, changed the key,
// so every worktree's next measure replayed its base once and scripts/identity.ts replayed all logs on both sides).
//
// When scripts/measure-worker.ts changes, tests/answer-cache.test.ts fails until WORKER_BLOB names its new text (`node
// scripts/answer-cache.ts --worker-blob --write` sets it; npm run lint:changed runs the test when the worker changed),
// and the change decides ANSWER_FORMAT:
//   - an answer computed differently (snapshotEntry's call, the verdicts, identityOf's parts, an extra's meaning or
//     its fields' units): bump ANSWER_FORMAT, so no kept answer of the old computation is read;
//   - a new describing extra (an optional field of MeasureAnswer that measure reads only where both sides have it), a
//     comment, a type: leave it. Kept answers lack the extra, as an older commit's code would, and measure's lines
//     skip a log without it on either side (holdsMovedLines, rerolledLines, the reading reach: measured as unknown);
//   - one job kind's answer computed differently (identity.ts's "data-parts" hashing a kit's note otherwise, say):
//     bump that kind's JOB_FORMATS entry alone, so the other kinds' kept answers (every measure's base) stay (round
//     33, round 32's own report point 1: the only remedies were ANSWER_FORMAT, which drops every kept answer, or a
//     proof that the old answers happened to be equal).
//
// Usage: a constant (node scripts/measure-format.ts --help prints this header).

import { printHelp } from "./usage.ts";

/** The worker's answer format: bumped when every kind's answer is computed differently (see above). */
export const ANSWER_FORMAT = 1;

/**
 * Each job kind's own format (MeasureJob.what): bumped when only that kind's answer is computed differently. A kind at
 * 1 keys as it did before the field existed (answer-cache.ts jobKey), so adding a kind here invalidates nothing.
 */
export const JOB_FORMATS: Readonly<Record<string, number>> = { entry: 1, placement: 1, negative: 1, identity: 1, data: 1, "data-parts": 1 };

/** The git blob id of the scripts/measure-worker.ts this format was last checked against (tests/answer-cache.test.ts). */
export const WORKER_BLOB = "b3d8fb154ed1602ae1fed56fec8475c1c7f21e61";

if (process.argv[1]?.endsWith("measure-format.ts")) printHelp(process.argv.slice(2), import.meta.url);
