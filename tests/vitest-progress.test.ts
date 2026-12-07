// scripts/vitest-progress.ts (round 44, the round-42-tools report point 3): a FAIL line names each failed test and its
// error's first line, and the run ends with `EFSIM-DONE vitest pass|fail|interrupted <passed>/<files>`, so a
// background run with this reporter alone is diagnosable and waited on like every other long job.
import { describe, expect, it } from "vitest";
import { failureLines, slowestNote, timedOutOnly, vitestDoneLine } from "../scripts/vitest-progress.ts";

type Mod = Parameters<typeof failureLines>[0] & Parameters<typeof vitestDoneLine>[0][number];
const mod = (state: string, tests: { name: string; message?: string }[] = [], errors: { message: string }[] = []): Mod =>
  ({
    state: () => state,
    errors: () => errors,
    children: { allTests: (s?: string) => (s === "failed" ? tests : []).map((t) => ({ fullName: t.name, result: () => ({ state: "failed", errors: t.message === undefined ? [] : [{ message: t.message }] }) })) },
  }) as unknown as Mod;

describe("the progress reporter", () => {
  it("lists under a FAIL line each failed test's full name and its error's first line, and the file's own errors", () => {
    const m = mod("failed", [{ name: "views > prints a line", message: "\nexpected 1 to be 2\n  at x.ts:3" }, { name: "views > throws" }], [{ message: "Cannot find module './gone.ts'\nstack" }]);
    expect(failureLines(m)).toEqual(["  ✗ (file): Cannot find module './gone.ts'", "  ✗ views > prints a line: expected 1 to be 2", "  ✗ views > throws: (no message)"]);
  });

  it("ends the run with an EFSIM-DONE vitest line: pass only when every file passed and nothing was unhandled", () => {
    expect(vitestDoneLine([mod("passed"), mod("skipped")], "passed", 0)).toBe("EFSIM-DONE vitest pass 2/2");
    expect(vitestDoneLine([mod("passed"), mod("failed")], "failed", 0)).toBe("EFSIM-DONE vitest fail 1/2");
    expect(vitestDoneLine([mod("passed")], "passed", 1)).toBe("EFSIM-DONE vitest fail 1/1");
    expect(vitestDoneLine([mod("passed"), mod("pending")], "interrupted", 0)).toBe("EFSIM-DONE vitest interrupted 1/2");
    // Round 50 (the round-49-missed-hits report point 4): the files that only timed out, counted apart.
    expect(timedOutOnly(mod("failed", [{ name: "a", message: "Test timed out in 60000ms.\nIf this is a long-running test" }, { name: "b", message: "Hook timed out in 10000ms." }]))).toBe(true);
    expect(timedOutOnly(mod("failed", [{ name: "a", message: "Test timed out in 60000ms." }, { name: "b", message: "expected 1 to be 2" }]))).toBe(false);
    expect(timedOutOnly(mod("failed", [{ name: "a", message: "Test timed out in 60000ms." }], [{ message: "boom" }]))).toBe(false);
    expect(timedOutOnly(mod("passed"))).toBe(false);
    expect(vitestDoneLine([mod("passed"), mod("failed"), mod("failed")], "failed", 0, ["tests/a.test.ts", "tests/b.test.ts"])).toBe("EFSIM-DONE vitest fail 1/3 (2 timed out, no other failure: re-run alone: npx vitest run --testTimeout=300000 tests/a.test.ts tests/b.test.ts)");
    expect(vitestDoneLine([mod("failed"), mod("failed")], "failed", 0, ["tests/a.test.ts"])).toMatch(/\(1 timed out, 1 other failure\(s\): re-run alone/);
  });
});

// Round 58 (the round-56-tests-lock report point 2): a file over the ~40 s limit names its slowest test on its line.
describe("the progress line's slowest test", () => {
  const timed = (seconds: number, tests: [string, number][]) =>
    ({
      diagnostic: () => ({ duration: seconds * 1000, collectDuration: 0, setupDuration: 0, prepareDuration: 0 }),
      children: { allTests: () => tests.map(([fullName, s]) => ({ fullName, diagnostic: () => ({ duration: s * 1000 }) })) },
    }) as unknown as Parameters<typeof slowestNote>[0];
  it("names the slowest test of a file over the limit, a hold-out log's test unnamed, nothing under it", () => {
    expect(slowestNote(timed(185.3, [["a > quick", 2], ["a > window-reaction press", 30.21]]))).toBe('; slowest: "a > window-reaction press" 30.2 s');
    expect(slowestNote(timed(50, [["pending shard 1 > hold-out log 3", 45]]))).toBe("; slowest: a hold-out log's test 45.0 s");
    expect(slowestNote(timed(39, [["a > b", 30]]))).toBe("");
    expect(slowestNote(timed(50, []))).toBe("");
  });
});
