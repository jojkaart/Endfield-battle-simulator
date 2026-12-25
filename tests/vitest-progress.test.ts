// scripts/vitest-progress.ts (round 44, the round-42-tools report point 3): a FAIL line names each failed test and its
// error's first line, and the run ends with `EFSIM-DONE vitest pass|fail|interrupted <passed>/<files>`, so a
// background run with this reporter alone is diagnosable and waited on like every other long job.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { DiagRecord } from "../scripts/test-times.ts";
import { failingWords, failureLines, readRun, slowestNote, timedOutOnly, vitestDoneLine } from "../scripts/vitest-progress.ts";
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

// Round 110: what premerge, smoke, lint:changed and merge read of a run instead of vitest's JSON report.
describe("a run's record (readRun)", () => {
  const recordOf = (...lines: object[]) => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-record-"));
    try {
      writeFileSync(join(dir, "run.jsonl"), lines.map((l) => JSON.stringify({ at: 100, unhandled: [], ...l })).join("\n") + '\n{"at": 100, "file": "cut.te');
      return { all: readRun(join(dir, "run.jsonl")), late: readRun(join(dir, "run.jsonl"), 101), none: readRun(join(dir, "gone.jsonl")) };
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };
  const a = { file: "a", state: "passed" };
  const [bt, ct, cd] = ["b > t", "c > t", "c > d (a hook)"].map((what) => ({ what, error: "boom" }));
  const b = { file: "b", state: "timeout", failing: [bt] };
  const c = { file: "c", state: "failed", failing: [ct, cd] };
  const end = { ended: true };

  it("gives the files to run again where only timeouts failed, and the last word on a file run twice", () => {
    expect(recordOf(a, b, end).all).toEqual({ ended: true, unhandled: [], passed: ["a"], failed: ["b"], failing: [bt], timedOut: ["b"] });
    expect(recordOf(a, b, c, end).all).toEqual({ ended: true, unhandled: [], passed: ["a"], failed: ["b", "c"], failing: [bt, ct, cd], timedOut: [] });
    expect(recordOf(a, b, end, { file: "b", state: "passed" }, end).all).toMatchObject({ passed: ["a", "b"], failed: [], timedOut: [] });
  });

  it("keeps the passes of a killed run, none of one with an unhandled error, none too old, and takes no record for no end", () => {
    expect(recordOf(a, b).all).toMatchObject({ ended: false, passed: ["a"], timedOut: [] });
    expect(recordOf(a, { ...b, unhandled: ["boom"] }).all).toMatchObject({ unhandled: ["boom"], passed: [], timedOut: [] });
    expect(recordOf(a, { file: "e", state: "other" }, { ...end, unhandled: ["boom"] }).all).toMatchObject({ ended: true, unhandled: ["boom"], passed: [] });
    expect(recordOf(a, { ended: false }).all.ended).toBe(false);
    expect(recordOf(a, end).late).toEqual(recordOf(a, end).none);
    expect(recordOf(a).none).toEqual({ ended: false, unhandled: [], passed: [], failed: [], failing: [], timedOut: [] });
  });
});

// Round 68 (the round-66-log-views report point 3): a fake diagnostic() said workerId 1 and 2, and vitest 5's
// workerId is one per file (its slot is concurrencyId): a real vitest child's diagnostics reach the assertions here.
describe("the reporter in a real vitest run (EFSIM_TEST_DIAG)", () => {
  /** A real run of these files (name → text) with this reporter. */
  const runOf = (files: Record<string, string>) => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-progress-"));
    try {
      writeFileSync(join(dir, "vitest.config.mjs"), 'export default { test: { include: ["*.test.mjs"], globals: true, hookTimeout: 50 } };\n');
      for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, `${name}.test.mjs`), `${text}\n`);
      const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("VITEST") && !k.startsWith("EFSIM_")));
      const r = spawnSync("npx", ["vitest", "run", "--root", dir, "--config", join(dir, "vitest.config.mjs"), "--maxWorkers=2", `--reporter=${join(ROOT, "scripts/vitest-progress.ts")}`], { cwd: ROOT, encoding: "utf8", env: { ...env, EFSIM_RUN_RECORD: join(dir, "run.jsonl") } });
      return { ...r, run: readRun(join(dir, "run.jsonl")) };
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };
  // Round 110 (the round-97-who-may-act report point 3): a describe's hook fails no test and leaves vitest's JSON
  // report no message, so a hook that timed out under load was a plain FAIL without a reason, and no timeout.
  it("names a describe's failed hook and tells one that timed out from one that throws", () => {
    const r = runOf({
      ok: 'it("t", () => {});',
      slow: 'describe("a", () => { beforeAll(() => new Promise((r) => setTimeout(r, 500))); it("t", () => {}); });',
      file: 'beforeAll(() => new Promise((r) => setTimeout(r, 500))); it("t", () => {});',
      throws: 'describe("b", () => { beforeAll(() => { throw new Error("boom"); }); it("t", () => {}); });',
    });
    expect(r.stdout, r.stderr).toMatch(/\] TIMEOUT slow\.test\.mjs .*\n {2}✗ a \(a hook\): Hook timed out in 50ms/);
    expect(r.stdout).toMatch(/\] TIMEOUT file\.test\.mjs .*\n {2}✗ \(file\): Hook timed out in 50ms/);
    expect(r.stdout).toMatch(/\] FAIL throws\.test\.mjs .*\n {2}✗ b \(a hook\): boom/);
    expect(r.stdout).toMatch(/^EFSIM-DONE vitest fail 1\/4 \(2 timed out, 1 other failure/m);
    expect({ ...r.run, failing: r.run.failing.map(failingWords).sort(), failed: r.run.failed.length }).toEqual({ ended: true, unhandled: [], passed: ["ok.test.mjs"], failed: 3, failing: [expect.stringMatching(/^file\.test\.mjs > \(file\): Hook timed out/), expect.stringMatching(/^slow\.test\.mjs > a \(a hook\): Hook timed out/), "throws.test.mjs > b (a hook): boom"], timedOut: [] });
  }, testTimeout(60_000));

  it("keeps no pass where another run deleted the record after the error (two premerges of one tree)", () => {
    const loose = 'it("t", async () => { void Promise.reject(new Error("left alone")); await new Promise((r) => setTimeout(r, 50)); });';
    // Waits for the first file's line, then takes the record away: this file's own line is the next.
    const other = 'import { readFileSync, rmSync } from "node:fs";\nit("t", async () => { const f = new URL("run.jsonl", import.meta.url); await vi.waitFor(() => { if (!readFileSync(f, "utf8").includes("left alone")) throw new Error("not yet"); }, { timeout: 30_000 }); rmSync(f); }, 40_000);';
    const { run, stdout } = runOf({ loose, other });
    expect(run, stdout).toEqual({ ended: true, unhandled: ["left alone"], passed: [], failed: [], failing: [], timedOut: [] });
  }, testTimeout(60_000));

  it("records an unhandled error and a killed worker, and no pass of such a run", () => {
    const thrown = runOf({ ok: 'it("t", () => {});', loose: 'it("t", async () => { void Promise.reject(new Error("left alone")); await new Promise((r) => setTimeout(r, 50)); });' });
    expect(thrown.status, thrown.stdout).not.toBe(0);
    expect(thrown.run).toEqual({ ended: true, unhandled: ["left alone"], passed: [], failed: [], failing: [], timedOut: [] });
    const killed = runOf({ ok: 'it("t", () => {});', gone: 'it("t", () => { process.kill(process.pid, "SIGKILL"); });' });
    expect(killed.status, killed.stdout).not.toBe(0);
    expect(killed.run.unhandled.length, killed.stdout).toBeGreaterThan(0);
    expect(killed.run.passed).toEqual([]);
  }, testTimeout(60_000));

  it("writes a line per file, its slot within the workers, one run, the test counts", () => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-progress-"));
    try {
      writeFileSync(join(dir, "vitest.config.mjs"), 'export default { test: { include: ["*.test.mjs"], globals: true } };\n');
      for (const [i, n] of [2, 1, 3, 1].entries()) writeFileSync(join(dir, `t${i}.test.mjs`), Array.from({ length: n }, (_, k) => `it("t${k}", () => { expect(${k}).toBe(${k}); });`).join("\n") + "\n");
      const diag = join(dir, "diag.jsonl");
      // The child's own environment: no times record of this run (EFSIM_TEST_TIMES), no outer vitest's ids.
      const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("VITEST") && k !== "EFSIM_TEST_TIMES" && k !== "EFSIM_PROGRESS_DONE" && k !== "EFSIM_TEST_DIAG" && k !== "EFSIM_RUN_RECORD"));
      const record = join(dir, "run.jsonl");
      const r = spawnSync("npx", ["vitest", "run", "--root", dir, "--config", join(dir, "vitest.config.mjs"), "--maxWorkers=2", `--reporter=${join(ROOT, "scripts/vitest-progress.ts")}`], { cwd: ROOT, encoding: "utf8", env: { ...env, EFSIM_TEST_DIAG: diag, EFSIM_RUN_RECORD: record } });
      expect(r.stdout, r.stderr).toMatch(/^EFSIM-DONE vitest pass 4\/4$/m);
      expect([...readRun(record).passed].sort()).toEqual(["t0.test.mjs", "t1.test.mjs", "t2.test.mjs", "t3.test.mjs"]);
      const lines = readFileSync(diag, "utf8").trim().split("\n").map((l) => JSON.parse(l) as DiagRecord);
      expect(lines.map((l) => [l.file, l.tests, l.passed]).sort()).toEqual([["t0.test.mjs", 2, 2], ["t1.test.mjs", 1, 1], ["t2.test.mjs", 3, 3], ["t3.test.mjs", 1, 1]]);
      expect(lines.every((l) => l.slot !== undefined && l.slot >= 1 && l.slot <= 2), JSON.stringify(lines.map((l) => l.slot))).toBe(true);
      expect(new Set(lines.map((l) => l.run)).size).toBe(1);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, testTimeout(60_000));
});
