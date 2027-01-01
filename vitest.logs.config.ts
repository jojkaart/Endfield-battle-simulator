import { defineConfig } from "vitest/config";
import { efsimAlias } from "./vitest.shared.ts";
import { YOUNG_GENERATION_FLAG } from "./packages/data/src/heap.ts";

// `npm run test:logs`: the log checks too slow for the default `npm test` (several minutes): every pending
// fixture's verdict snapshot, and the negative control on the verified fixtures; the rotation search's
// beam-width ratchets (tests/slow/search-beams.test.ts); and single tests of tens of seconds moved out of the
// default suite (tests/slow/log-cases.test.ts, search-loop-cli.test.ts; round 56: replay-only-cases,
// replayrecord-cases, several-targets-cases and arcane-window-cases; round 57: check-crits-cases). `npm run check`
// runs it.
export default defineConfig({
  resolve: { alias: efsimAlias },
  test: {
    include: ["tests/slow/**/*.test.ts"],
    // Each check is one long synchronous run: more workers than CPUs to spare only slow each other down (3 of 4).
    maxWorkers: 3,
    // Round 57 (the suites' time): as the default suite (vitest.config.ts), the files of a worker share one frozen
    // GameData and their modules, so the replay memo (packages/logs replaymemo.ts, turned on by the setup file) keeps
    // a log's replay for the next test that makes the same one (log-cases' checks of one fixture after another).
    isolate: false,
    setupFiles: ["tests/setup-shared-data.ts"],
    // The forks' young generation (packages/data/src/heap.ts).
    execArgv: [YOUNG_GENERATION_FLAG],
    env: { EFSIM_THREADS: "1" },
    testTimeout: 1_800_000,
    hookTimeout: 1_800_000,
  },
});
