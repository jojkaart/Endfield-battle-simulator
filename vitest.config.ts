import { configDefaults, defineConfig } from "vitest/config";
import { efsimAlias } from "./vitest.shared.ts";
import { YOUNG_GENERATION_FLAG } from "./packages/data/src/heap.ts";

export default defineConfig({
  resolve: { alias: efsimAlias },
  test: {
    include: ["packages/*/test/**/*.test.ts", "tests/**/*.test.ts"],
    // The slow log checks (pending fixtures' verdict snapshots, the negative control) run in `npm run test:logs`
    // (vitest.logs.config.ts), which `npm run check` includes.
    exclude: [...configDefaults.exclude, "tests/slow/**"],
    // Loading the full game tables takes ~15 s: the files of a worker share one load (no per-file module isolation),
    // and the setup file freezes it so no test can change what later files see.
    isolate: false,
    setupFiles: ["tests/setup-shared-data.ts"],
    // The forks' young generation (packages/data/src/heap.ts: four replay-heavy files' CPU ×0.76).
    execArgv: [YOUNG_GENERATION_FLAG],
    // The test files already play side by side: a search in one keeps to its own thread (packages/lean pool.ts).
    env: { EFSIM_THREADS: "1" },
    testTimeout: 60_000,
  },
});
