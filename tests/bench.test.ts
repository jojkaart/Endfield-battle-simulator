// scripts/bench.ts: alternating timing runs; its argument parsing and report.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { benchExpected, median, parseArgs, quoteLine, report, runLine, UNKNOWN_COMMAND_MIN } from "../scripts/bench.ts";
import { commandMs, expectedMs, shellLabel } from "../scripts/lockqueue.ts";

describe("bench", () => {
  it("takes runs, names and commands", () => {
    const { runs, variants } = parseArgs(["-n", "4", "--names", "old,new", "a cmd", "b cmd"]);
    expect(runs).toBe(4);
    expect(variants.map((v) => [v.name, v.command])).toEqual([["old", "a cmd"], ["new", "b cmd"]]);
    expect(parseArgs(["x"]).variants[0]?.name).toBe("A");
    expect(() => parseArgs([])).toThrow(/usage/);
  });

  // Round 58 (the round-57-test-time report points 1 and 3): a paired A/B of two commits' code, followed while it runs.
  it("pins a command at a ref with --at (and its --patch diffs), and takes --lock, --keep and --keep-output", () => {
    const a = parseArgs(["-n", "2", "--lock", "--keep-output", "scratch/b", "--at", "37962eb", "a cmd", "--at", "worktree", "--patch", "x.diff", "b cmd", "c cmd"]);
    expect([a.runs, a.lock, a.keep, a.keepOutput]).toEqual([2, true, false, "scratch/b"]);
    expect(a.variants.map((v) => [v.name, v.command, v.at, v.patches])).toEqual([
      ["A", "a cmd", "37962eb", []],
      ["B", "b cmd", "worktree", ["x.diff"]],
      ["C", "c cmd", undefined, undefined],
    ]);
    expect(() => parseArgs(["a cmd", "--at", "HEAD"])).toThrow(/before the command/);
    expect(() => parseArgs(["--patch", "x.diff", "a cmd"])).toThrow(/goes with --at/);
    expect(runLine({ name: "A" }, 1, 2, 812.34, 2504.1, "3.8 3.1 2.0", 0)).toBe("bench: [A 1/2] 812.3 s, CPU 2504.1 s, load 3.8 3.1 2.0, exit 0");
  });

  it("prints its table and a done line, the runs' output kept with --keep-output", () => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-bench-test-"));
    try {
      const r = spawnSync(process.execPath, [resolve(import.meta.dirname, "../scripts/bench.ts"), "-n", "1", "--keep-output", dir, "echo hello", "exit 3"], { encoding: "utf8" });
      expect(r.status).toBe(1);
      expect(r.stdout.trim().split("\n").at(-1)).toBe("EFSIM-DONE bench fail");
      expect(r.stdout).toContain("1 FAILED");
      expect(readFileSync(join(dir, "A-1.log"), "utf8")).toBe("hello\n");
      expect(r.stderr).toMatch(/bench: \[B 1\/1\] [\d.]+ s, CPU [\d.]+ s, load .*, exit 3/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("reports medians and the ratio of two variants", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    const text = report([
      { name: "A", command: "a", wall: [1, 2, 3], cpu: [1, 1, 1], failed: 0 },
      { name: "B", command: "b", wall: [2, 4, 6], cpu: [3, 3, 3], failed: 1 },
    ], "1.0", "2.0");
    expect(text).toContain("A: wall 2.00 s");
    expect(text).toContain("1 FAILED");
    expect(text).toContain("B / A: wall ×2.00, CPU ×3.00");
    expect(text).not.toContain("to quote");
  });

  // Round 68 (the round-66-engine report point 2): a speed section quotes the bench's whole command, which it prints.
  it("ends its table with the command to quote, every argument as given and a worktree copy's commit", () => {
    const argv = ["--lock", "-n", "2", "--at", "abc1234", "node packages/cli/src/main.ts rules s.json r.json --seeds 32", "--at", "worktree", "it's"];
    const line = quoteLine(argv, [{ name: "A", at: "abc1234", commit: "abc1234ffff" }, { name: "B", at: "worktree", commit: "0123456789ab" }]);
    expect(line).toBe(`to quote: npm run bench -- --lock -n 2 --at abc1234 'node packages/cli/src/main.ts rules s.json r.json --seeds 32' --at worktree 'it'\\''s' (B: the tree at 012345678 and its edits then)`);
    const text = report([{ name: "A", command: "a", wall: [1], cpu: [1], failed: 0 }], "1.0", "1.0", ["a"]);
    expect(text.split("\n").at(-1)).toBe("to quote: npm run bench -- a");
  });

  // Round 66 (the round-65-speed report point 1, the round-65-test-time report point 1): a bench of five suite runs,
  // 74 min, was estimated from other benches' 7 min.
  it("estimates its ticket from its own commands' recorded runs, an unknown one counted generously", () => {
    const MIN = 60_000;
    const history = [
      { key: "tests:vitest", ms: 20 * MIN },
      { key: "premerge:vitest", ms: 18 * MIN },
      { key: "premerge:vitest logs", ms: 11 * MIN },
      { key: "single:efsim rules", ms: 2 * MIN },
      { key: "job:bench", ms: 7 * MIN },
    ];
    const v = (name: string, command: string) => ({ name, command });
    const est = benchExpected([v("base-test", "npx vitest run --reporter=./scripts/vitest-progress.ts"), v("base-logs", "cd scratch/at/x && npx vitest run --config vitest.logs.config.ts"), v("kay", "EFSIM_NO_CACHE=1 npm run -s efsim -- rules a b"), v("new", "node scratch/probe.ts")], 2, history);
    // The lower median of 20 and 18 (testlock.ts median), 11, 2 and the unknown command's 10, twice.
    expect(est.ms).toBe(2 * (18 + 11 + 2 + UNKNOWN_COMMAND_MIN) * MIN);
    expect(est.lines[0]).toBe("base-test ~18 min (the median of tests:vitest, premerge:vitest)");
    expect(est.lines[3]).toMatch(/^new ~10 min \(node scratch\/probe\.ts never recorded under the lock: counted 10 min\)$/);
    expect(shellLabel("cd scratch/at/x && FOO=1 npx vitest run --config vitest.logs.config.ts")).toBe("vitest logs");
    expect(commandMs(history, "npx vitest run")?.keys).toEqual(["tests:vitest", "premerge:vitest"]);
    expect(parseArgs(["--lock", "--expect", "30", "x"]).expect).toBe(30 * MIN);
    expect(() => parseArgs(["--expect", "30", "x"])).toThrow(/goes with --lock/);
    // A declared expectation is the estimate, whatever the label's history says (with-lock --expect too).
    const t = { kind: "job" as const, label: "bench", command: "bench", expected: 50 * MIN };
    expect(expectedMs(history, t)).toBe(7 * MIN);
    expect(expectedMs(history, { ...t, declared: true })).toBe(50 * MIN);
  });
});
