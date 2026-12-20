// scripts/test-times.ts (round 57, the owner 2026-12-07: the suites' time reviewed periodically): premerge's
// whole-suite runs per day from the lock history and the step runs, the slowest files from the progress reporter's
// records, and the flag when a suite grew by a quarter since the last review.
import { describe, expect, it } from "vitest";
import { currentMs, dailyMedians, diagAgainst, diagReport, LABELS_CLEAN_SINCE, latestTimes, report, reviewFlag, suiteRuns, type DiagRecord, type TimesRecord } from "../scripts/test-times.ts";
import { diagRecord, timesRecord } from "../scripts/vitest-progress.ts";

const DAY = 86_400_000;
const T0 = Date.UTC(2026, 11, 1, 12);
const min = (m: number) => m * 60_000;

describe("the suites' time", () => {
  const history = [
    { key: "premerge:vitest", ms: min(10), at: T0 },
    { key: "premerge:vitest", ms: min(12), at: T0 + 1000 },
    { key: "premerge:vitest", ms: min(14), at: T0 + 2000 },
    { key: "premerge:vitest", ms: min(13), at: T0 + 3000 },
    { key: "premerge:vitest logs", ms: min(7), at: T0 },
    { key: "premerge:vitest files", ms: min(2), at: T0 },
    { key: "premerge:vitest", ms: min(3) }, // no time: an early row
  ];
  const steps = [
    { step: "test", files: "all" as const, ms: min(16), at: T0 + DAY },
    { step: "test", files: 40, ms: min(2), at: T0 + DAY },
    { step: "logs", files: "all" as const, ms: min(9), at: T0 + DAY },
  ];
  const runs = suiteRuns(history, steps);

  it("reads premerge's whole runs only: the lock history's suite keys with a time, the step runs of every file", () => {
    expect(runs.map((r) => [r.suite, r.ms / 60_000])).toEqual([
      ["test", 10],
      ["logs", 7],
      ["test", 12],
      ["test", 14],
      ["test", 13],
      ["test", 16],
      ["logs", 9],
    ]);
    expect(dailyMedians(runs, "test")).toEqual([
      { day: "2026-12-01", n: 4, ms: min(12.5) },
      { day: "2026-12-02", n: 1, ms: min(16) },
    ]);
    expect(currentMs(runs, "test")).toBe(min(13));
  });

  // Round 58 (the round-57-test-time report point 4): premerge's step rows say whether the run passed.
  it("leaves out a whole run that failed for another reason than timeouts, and a timeout re-run's row", () => {
    const at = T0 + 3 * DAY;
    const rows = suiteRuns([], [
      { step: "test", files: "all", ms: min(15), at, ok: true },
      { step: "test", files: "all", ms: min(2), at: at + 1, ok: false },
      { step: "test", files: "all", ms: min(16), at: at + 2, ok: false, timeouts: 2 },
      { step: "test", files: 2, ms: min(3), at: at + 3, ok: true, rerun: true },
      { step: "logs", files: 4, ms: min(1), at: at + 4, ok: true },
    ] as Parameters<typeof suiteRuns>[1]);
    expect(rows.map((r) => r.ms / 60_000)).toEqual([15, 16]);
  });

  it("flags a suite whose last runs' median grew by a quarter since the review, and nothing otherwise", () => {
    expect(reviewFlag(runs, { reviewed: "2026-11-30", medianMinutes: { test: 10, logs: 8 } })).toMatch(/^test-times: .*since the last review \(2026-11-30\): test 13\.0 min .* against 10\.0 min, \+30%: time for a review/);
    expect(reviewFlag(runs, { reviewed: "2026-11-30", medianMinutes: { test: 11, logs: 8 } })).toBe("");
    expect(reviewFlag(runs, undefined)).toBe("");
    // Only the runs after the review, once five are in: a review that cut the suites isn't flagged by the runs before.
    expect(reviewFlag(runs, { reviewed: "2026-12-01", at: T0 + 2500, medianMinutes: { test: 10, logs: 8 } })).toBe("");
  });

  it("keeps each file's latest premerge time, and names no hold-out log's test (their sum alone)", () => {
    const test = (fullName: string, ms: number) => ({ fullName, diagnostic: () => ({ duration: ms }) });
    const mod = (id: string, s: number, tests: ReturnType<typeof test>[]) =>
      ({ relativeModuleId: id, diagnostic: () => ({ duration: s * 1000, collectDuration: 0, setupDuration: 0, prepareDuration: 0 }), children: { allTests: () => tests } }) as unknown as Parameters<typeof timesRecord>[0][number];
    const logs = timesRecord([mod("tests/slow/logs-pending-1.test.ts", 50, [test("pending/zmdlogs-aaaa.json > checks as its snapshot says", 20_000), test("hold-out log 3 > checks as its snapshot says", 12_000), test("hold-out log 4 > checks as its snapshot says", 8_000), test("quick", 200)])], "premerge", 60_000, T0);
    expect(logs.suite).toBe("logs");
    expect(logs.tests).toEqual([
      ["tests/slow/logs-pending-1.test.ts > pending/zmdlogs-aaaa.json > checks as its snapshot says", 20],
      ["(the hold-out logs' 2 tests, summed)", 20],
    ]);
    expect(JSON.stringify(logs)).not.toMatch(/hold-out log \d/);
    const a: TimesRecord = { at: T0, label: "premerge", suite: "test", wallMs: 1, files: [["tests/a.test.ts", 30], ["tests/b.test.ts", 5]], tests: [] };
    const b: TimesRecord = { at: T0 + DAY, label: "premerge", suite: "test", wallMs: 1, files: [["tests/a.test.ts", 20], ["tests/b.test.ts", 50]], tests: [] };
    const other: TimesRecord = { ...b, label: "snapshots", files: [["tests/a.test.ts", 99]] };
    expect(latestTimes([a, b, other], "test", "files").map((r) => [r.name, r.s])).toEqual([
      ["tests/b.test.ts", 50],
      ["tests/a.test.ts", 20],
    ]);
    // Round 73 (the round-72-lint-guard report point 3): before premerge.ts's label moved under its entry guard, a
    // record of a few files labelled `premerge` may be another tool's (lint:changed's named tests): only a whole run
    // counts then; since, every premerge record does.
    const few: TimesRecord = { ...b, at: T0 + 2 * DAY, files: [["tests/a.test.ts", 77]] };
    expect(T0 + 2 * DAY).toBeLessThan(LABELS_CLEAN_SINCE);
    expect(latestTimes([a, b, few], "test", "files").find((r) => r.name === "tests/a.test.ts")?.s).toBe(20);
    expect(latestTimes([a, b, { ...few, at: LABELS_CLEAN_SINCE }], "test", "files").find((r) => r.name === "tests/a.test.ts")?.s).toBe(77);
    const text = report(runs, [a, b, logs], { reviewed: "2026-11-30", medianMinutes: { test: 10 } }, { days: 30, top: 5, now: T0 + 2 * DAY });
    expect(text).toContain("  2026-12-02   16.0 min  (1 run)");
    expect(text).toContain("now 13.0 min (the last 5 whole runs' median); 10.0 min at the review of 2026-11-30, +30%");
    expect(text).toContain("      50.0 s  tests/b.test.ts  (2026-12-02)");
    expect(text).toMatch(/^test-times: /m);
  });
});

// Round 66 (the round-65-test-time report point 5): a review's per-file table and its test-count proof from the
// progress reporter's EFSIM_TEST_DIAG lines.
describe("a review's diagnostics (--diag)", () => {
  const module = (file: string, ms: { collect: number; setup: number; tests: number }, tests: number, worker: number, heap?: number) =>
    ({
      relativeModuleId: file,
      state: () => "passed",
      diagnostic: () => ({ collectDuration: ms.collect, setupDuration: ms.setup, prepareDuration: 10, environmentSetupDuration: 0, duration: ms.tests, heap, workerId: worker, concurrencyId: worker }),
      children: { allTests: () => Array.from({ length: tests }, () => ({ result: () => ({ state: "passed" }) })) },
    }) as unknown as Parameters<typeof diagRecord>[0];
  const a: DiagRecord[] = [
    diagRecord(module("tests/a.test.ts", { collect: 2000, setup: 1000, tests: 30000 }, 5, 1, 900e6), 3, T0),
    diagRecord(module("tests/b.test.ts", { collect: 500, setup: 1000, tests: 4000 }, 3, 2, 400e6), 3, T0),
    diagRecord(module("tests/slow/c.test.ts", { collect: 100, setup: 1000, tests: 60000 }, 2, 1), 3, T0),
  ];

  it("records a file's parts in seconds, its tests, its worker and its heap in MB", () => {
    expect(a[0]).toEqual({ file: "tests/a.test.ts", state: "passed", tests: 5, passed: 5, collect: 2, setup: 1, prepare: 0.01, environment: 0, duration: 30, seconds: 33.01, heap: 900, worker: 1, slot: 1, run: process.pid, load: 3, at: T0 });
    expect(a[2]?.heap).toBeUndefined();
  });

  it("tabulates each suite's sums, heap spread and workers, the slowest files first", () => {
    const text = diagReport(a);
    expect(text).toContain("npm test (the default suite): 2 files, 8 tests (8 passed); file-seconds 38.5 = collect 2.5 + setup 2.0 + prepare 0.0 + tests 34.0");
    expect(text).toContain("  heap (MB, after each file): p50 900, p90 900, max 900");
    expect(text).toContain("  2 worker(s) (slot: files, file-seconds): 1: 1, 33.0; 2: 1, 5.5");
    // Two vitest runs into one file (packed-shards.ts): each run's slots apart.
    const twoRuns = diagReport([{ ...(a[0] as DiagRecord), run: 7 }, { ...(a[1] as DiagRecord), slot: 1, run: 8, at: T0 + 1 }]);
    expect(twoRuns).toContain("  2 worker(s) in 2 vitest runs (slot: files, file-seconds): 1.1: 1, 33.0; 2.1: 1, 5.5");
    expect(text.indexOf("tests/a.test.ts")).toBeLessThan(text.indexOf("tests/b.test.ts"));
    expect(text).toContain("npm run test:logs (tests/slow/): 1 files, 2 tests");
    expect(text).toContain("  heap: not recorded (run vitest with --logHeapUsage)");
  });

  it("proves a move kept the test count over both suites, and names each file whose count differs", () => {
    // b's tests moved into the logs suite.
    const moved = [a[0] as DiagRecord, { ...(a[2] as DiagRecord), tests: 5 }];
    const text = diagAgainst(moved, a);
    expect(text).toContain("both suites: 10 tests against 10: the test count kept");
    expect(text).toContain("     0 against    3  tests/b.test.ts  (the other side only)");
    expect(text).toContain("     5 against    2  tests/slow/c.test.ts");
    expect(diagAgainst(a, a)).toContain("no file's test count differs");
  });
});
