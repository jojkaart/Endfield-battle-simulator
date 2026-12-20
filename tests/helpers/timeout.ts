// A test's own timeout (round 73, the round-72-lint-guard report point 1: vitest's per-test argument, `it(name, fn,
// 30_000)`, wins over the command line's `--testTimeout`, so premerge's, smoke's and lint:changed's re-run alone of a
// file that only timed out under load timed the same test out again at its own 30 s). A test, a describe or a hook that
// gives a timeout of its own gives `testTimeout(ms)`: `ms`, or the timeout the run sets in EFSIM_TEST_TIMEOUT when that
// is longer (the re-runs set it to 300 s, scripts/vitest-progress.ts RERUN_ENV). tests/test-timeout.test.ts holds
// every explicit timeout under tests/ to it.

/** The environment variable a run sets to lift every test's own timeout to at least its value (ms). */
export const TIMEOUT_ENV = "EFSIM_TEST_TIMEOUT";

/** A test's own timeout: `ms`, or the run's EFSIM_TEST_TIMEOUT when that is longer. */
export function testTimeout(ms: number, env: NodeJS.ProcessEnv = process.env): number {
  const floor = Number(env[TIMEOUT_ENV]);
  return Number.isFinite(floor) && floor > ms ? floor : ms;
}
