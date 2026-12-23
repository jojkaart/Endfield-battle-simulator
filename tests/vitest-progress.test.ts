// scripts/vitest-progress.ts (round 44, the round-42-tools report point 3): a FAIL line names each failed test and its
// error's first line, and the run ends with `EFSIM-DONE vitest pass|fail|interrupted <passed>/<files>`, so a
// background run with this reporter alone is diagnosable and waited on like every other long job.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { timeoutOnlyFiles, type VitestReport } from "../scripts/premerge.ts";
import type { DiagRecord } from "../scripts/test-times.ts";
import { failureLines, slowestNote, timedOutOnly, vitestDoneLine } from "../scripts/vitest-progress.ts";
import { testTimeout } from "./helpers/timeout.ts";

const ROOT = resolve(import.meta.dirname, "..");

type Mod = Parameters<typeof failureLines>[0] & Parameters<typeof vitestDoneLine>[0][number];
const mod = (state: string, tests: { name: string; message?: string }[] = [], errors: { message: string }[] = []): Mod =>
  ({
    state: () => state,
    errors: () => errors,
    children: { allSuites: () => [], allTests: (s?: string) => (s === "failed" ? tests : []).map((t) => ({ fullName: t.name, result: () => ({ state: "failed", errors: t.message === undefined ? [] : [{ message: t.message }] }) })) },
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
    expect(vitestDoneLine([mod("passed"), mod("failed"), mod("failed")], "failed", 0, ["tests/a.test.ts", "tests/b.test.ts"])).toBe("EFSIM-DONE vitest fail 1/3 (2 timed out, no other failure: re-run alone: EFSIM_TEST_TIMEOUT=300000 npx vitest run --testTimeout=300000 --hookTimeout=300000 tests/a.test.ts tests/b.test.ts)");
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

// Round 68 (the round-66-log-views report point 3): a fake diagnostic() said workerId 1 and 2, and vitest 5's
// workerId is one per file (its slot is concurrencyId): a real vitest child's diagnostics reach the assertions here.
describe("the reporter in a real vitest run (EFSIM_TEST_DIAG)", () => {
  // Round 110 (the round-97-who-may-act report point 3): a describe's hook fails no test and leaves the JSON report no
  // message, so a hook that timed out under load was a plain FAIL without a reason, and premerge's was no timeout.
  it("names a describe's failed hook and tells one that timed out from one that throws; premerge re-runs both alone", () => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-progress-"));
    try {
      writeFileSync(join(dir, "vitest.config.mjs"), 'export default { test: { include: ["*.test.mjs"], globals: true, hookTimeout: 50 } };\n');
      writeFileSync(join(dir, "slow.test.mjs"), 'describe("a", () => { beforeAll(() => new Promise((r) => setTimeout(r, 500))); it("t", () => {}); });\n');
      writeFileSync(join(dir, "throws.test.mjs"), 'describe("b", () => { beforeAll(() => { throw new Error("boom"); }); it("t", () => {}); });\n');
      const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("VITEST") && !k.startsWith("EFSIM_")));
      const json = join(dir, "report.json");
      const r = spawnSync("npx", ["vitest", "run", "--root", dir, "--config", join(dir, "vitest.config.mjs"), "--maxWorkers=2", `--reporter=${join(ROOT, "scripts/vitest-progress.ts")}`, "--reporter=json", `--outputFile.json=${json}`], { cwd: ROOT, encoding: "utf8", env });
      expect(r.stdout, r.stderr).toMatch(/\] TIMEOUT slow\.test\.mjs .*\n {2}✗ a \(a hook\): Hook timed out in 50ms/);
      expect(r.stdout).toMatch(/\] FAIL throws\.test\.mjs .*\n {2}✗ b \(a hook\): boom/);
      expect(r.stdout).toMatch(/^EFSIM-DONE vitest fail 0\/2 \(1 timed out, 1 other failure/m);
      expect(timeoutOnlyFiles(JSON.parse(readFileSync(json, "utf8")) as VitestReport)?.sort()).toEqual([join(dir, "slow.test.mjs"), join(dir, "throws.test.mjs")]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, testTimeout(60_000));

  it("writes a line per file, its slot within the workers, one run, the test counts", () => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-progress-"));
    try {
      writeFileSync(join(dir, "vitest.config.mjs"), 'export default { test: { include: ["*.test.mjs"], globals: true } };\n');
      for (const [i, n] of [2, 1, 3, 1].entries()) writeFileSync(join(dir, `t${i}.test.mjs`), Array.from({ length: n }, (_, k) => `it("t${k}", () => { expect(${k}).toBe(${k}); });`).join("\n") + "\n");
      const diag = join(dir, "diag.jsonl");
      // The child's own environment: no times record of this run (EFSIM_TEST_TIMES), no outer vitest's ids.
      const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("VITEST") && k !== "EFSIM_TEST_TIMES" && k !== "EFSIM_PROGRESS_DONE" && k !== "EFSIM_TEST_DIAG" && k !== "EFSIM_PASSED_FILES"));
      // Round 71 (the round-70-measure-records report point 2): each passed file noted as it finishes, for premerge.
      const passed = join(dir, "passed.jsonl");
      const r = spawnSync("npx", ["vitest", "run", "--root", dir, "--config", join(dir, "vitest.config.mjs"), "--maxWorkers=2", `--reporter=${join(ROOT, "scripts/vitest-progress.ts")}`], { cwd: ROOT, encoding: "utf8", env: { ...env, EFSIM_TEST_DIAG: diag, EFSIM_PASSED_FILES: passed } });
      expect(r.stdout, r.stderr).toMatch(/^EFSIM-DONE vitest pass 4\/4$/m);
      expect(readFileSync(passed, "utf8").trim().split("\n").map((l) => (JSON.parse(l) as { file: string }).file).sort()).toEqual(["t0.test.mjs", "t1.test.mjs", "t2.test.mjs", "t3.test.mjs"]);
      const lines = readFileSync(diag, "utf8").trim().split("\n").map((l) => JSON.parse(l) as DiagRecord);
      expect(lines.map((l) => [l.file, l.tests, l.passed]).sort()).toEqual([["t0.test.mjs", 2, 2], ["t1.test.mjs", 1, 1], ["t2.test.mjs", 3, 3], ["t3.test.mjs", 1, 1]]);
      expect(lines.every((l) => l.slot !== undefined && l.slot >= 1 && l.slot <= 2), JSON.stringify(lines.map((l) => l.slot))).toBe(true);
      expect(new Set(lines.map((l) => l.run)).size).toBe(1);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, testTimeout(60_000));
});
