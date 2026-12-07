// scripts/test-times.ts (round 57, the owner 2026-12-07: the suites' time reviewed periodically): premerge's
// whole-suite runs per day from the lock history and the step runs, the slowest files from the progress reporter's
// records, and the flag when a suite grew by a quarter since the last review.
import { describe, expect, it } from "vitest";
import { currentMs, dailyMedians, latestTimes, report, reviewFlag, suiteRuns, type TimesRecord } from "../scripts/test-times.ts";
import { timesRecord } from "../scripts/vitest-progress.ts";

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
      { step: "test", files: "all", ms: min(15), at, commit: "c", ok: true },
      { step: "test", files: "all", ms: min(2), at: at + 1, commit: "c", ok: false },
      { step: "test", files: "all", ms: min(16), at: at + 2, commit: "c", ok: false, timeouts: 2 },
      { step: "test", files: 2, ms: min(3), at: at + 3, commit: "c", ok: true, rerun: true },
      { step: "logs", files: 4, ms: min(1), at: at + 4, commit: "c", ok: true },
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
    const b: TimesRecord = { at: T0 + DAY, label: "premerge", suite: "test", wallMs: 1, files: [["tests/b.test.ts", 50]], tests: [] };
    const other: TimesRecord = { ...b, label: "snapshots", files: [["tests/a.test.ts", 99]] };
    expect(latestTimes([a, b, other], "test", "files").map((r) => [r.name, r.s])).toEqual([
      ["tests/b.test.ts", 50],
      ["tests/a.test.ts", 30],
    ]);
    const text = report(runs, [a, b, logs], { reviewed: "2026-11-30", medianMinutes: { test: 10 } }, { days: 30, top: 5, now: T0 + 2 * DAY });
    expect(text).toContain("  2026-12-02   16.0 min  (1 run)");
    expect(text).toContain("now 13.0 min (the last 5 whole runs' median); 10.0 min at the review of 2026-11-30, +30%");
    expect(text).toContain("      50.0 s  tests/b.test.ts  (2026-12-02)");
    expect(text).toMatch(/^test-times: /m);
  });
});
