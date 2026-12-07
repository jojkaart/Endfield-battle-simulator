// scripts/bench.ts: alternating timing runs; its argument parsing and report.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { median, parseArgs, report, runLine } from "../scripts/bench.ts";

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
  });
});
