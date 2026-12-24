// scripts/bench.ts: alternating timing runs; its argument parsing and report.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { benchExpected, comparisons, median, parseArgs, quoteLine, report, runLine, UNKNOWN_COMMAND_MIN } from "../scripts/bench.ts";
import { cpuTimes, otherCpu, othersLine, pairedRatio, pairWords, verdictWords, type CpuTimes } from "../scripts/bench-noise.ts";
import { commandMs, expectedMs, shellLabel } from "../scripts/lockqueue.ts";
import { commandWords } from "../scripts/shell-words.ts";

describe("bench", () => {
  it("takes runs, names and commands", () => {
    const { runs, variants } = parseArgs(["-n", "4", "--names", "old,new", "a cmd", "b cmd"]);
    expect(runs).toBe(4);
    expect(variants.map((v) => [v.name, v.command])).toEqual([["old", "a cmd"], ["new", "b cmd"]]);
    expect(parseArgs(["x"]).variants[0]?.name).toBe("A");
    expect(() => parseArgs([])).toThrow(/usage/);
    // An option it doesn't know was timed as a command, in an exclusive ticket estimated at 120 min (round 93).
    expect(() => parseArgs(["--lock", "--runs", "5", "a cmd"])).toThrow(/no option --runs: the number of runs is -n/);
    expect(() => parseArgs(["a cmd", "--names=a"])).toThrow(/no option --names=a\. usage/);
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

  // Round 84 (the round-78-c-per-landing-core report point 4, the round-78-a-replay-speed report point 1, the
  // round-79-state-sharing report point 2): a ×0.90 of 3 pairs was noise, and nothing said so.
  it("says pair by pair whether a ratio is a change or the noise", () => {
    const noisy = pairedRatio([10, 10, 10, 10, 10, 10], [8.8, 9.4, 9.8, 9.9, 10.2, 10.7]);
    expect(noisy.decided).toBe(false);
    expect(pairWords(noisy)).toBe("pairs ×0.88–×1.07, 4 of 6 below 1; mean ×0.98, 95% ×0.91–×1.05");
    expect(verdictWords(noisy)).toMatch(/^UNDECIDED, the change is inside the noise: it takes over 20 pairs at this noise/);
    // Three pairs all below 1 may still be chance; three close ones aren't.
    const three = pairedRatio([10, 10, 10], [8.2, 9.1, 9.8]);
    expect(three.decided).toBe(false);
    expect(verdictWords(three)).toMatch(/about \d+ pairs \(-n \d+\)/);
    const small = pairedRatio([10, 11, 12], [9.7, 10.65, 11.65]);
    expect(small.decided).toBe(true);
    expect(verdictWords(small)).toMatch(/^decided: CPU less/);
    expect(verdictWords(pairedRatio([10], [5]))).toMatch(/more runs \(-n\)/);
    const text = report([
      { name: "A", command: "a", wall: [1, 1, 1], cpu: [10, 10, 10], failed: 0 },
      { name: "B", command: "b", wall: [1, 1, 1], cpu: [9.7, 9.7, 9.71], failed: 0 },
    ], "1.0", "2.0");
    expect(text).toContain("CPU ×0.97 (CPU pairs ×0.97–×0.97, 3 of 3 below 1");
    expect(text).toContain("\n    decided: CPU less");
  });

  // Round 84 (the round-78-b-rule-run-speed report point 2): a scratch probe wasn't in the copy, and every run failed.
  it("copies a command's git-ignored files into its --at copy", () => {
    expect(commandWords(`cd x && FOO=1 node "scratch/a b.ts" 'it'\\''s' --in=scratch/l.json | tail -2`)).toEqual(["cd", "x", "FOO=1", "node", "scratch/a b.ts", "it's", "--in=scratch/l.json", "tail", "-2"]);
    const root = resolve(import.meta.dirname, "..");
    mkdirSync(join(root, "scratch"), { recursive: true });
    const dir = mkdtempSync(join(root, "scratch", "bench-test-"));
    const rel = dir.slice(root.length + 1);

    try {
      writeFileSync(join(dir, "probe.ts"), `import { readFileSync } from "node:fs";\nprocess.stdout.write(process.cwd() + readFileSync(process.argv[2] ?? "", "utf8"));\n`);
      writeFileSync(join(dir, "in.txt"), " read");
      const bench = (...args: string[]) => spawnSync(process.execPath, [join(root, "scripts/bench.ts"), "-n", "1", ...args], { cwd: root, encoding: "utf8" });
      const r = bench("--keep-output", dir, "--at", "HEAD", `node ${rel}/probe.ts ${rel}/in.txt`);
      expect(r.stderr).toContain(`git-ignored, copied into the copy now: ${rel}/probe.ts, ${rel}/in.txt`);
      expect(readFileSync(join(dir, "A-1.log"), "utf8")).toMatch(/scratch\/at\/bench-[\w-]+ read$/);
      expect(r.status).toBe(0);

    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("compares two commands, and of more those running the same command at another commit", () => {
    const v = (name: string, command: string) => ({ name, command });
    const names = (vs: { name: string; command: string }[]) => comparisons(vs).map(([a, b]) => `${b.name}/${a.name}`);
    expect(names([v("A", "x"), v("B", "y")])).toEqual(["B/A"]);
    expect(names([v("base-si", "x"), v("tree-si", "x"), v("base-c7", "y"), v("tree-c7", "y"), v("z", "z")])).toEqual(["tree-si/base-si", "tree-c7/base-c7"]);
  });

  it("names what else used the CPU beside the runs, its own processes left out", () => {
    const t = (busy: number, p: [number, number, number, string][]): CpuTimes => ({ busy, processes: new Map(p.map(([pid, parent, cpu, what]) => [pid, { parent, cpu, what }])) });
    const o = otherCpu(t(100, [[10, 1, 5, "bench"], [20, 1, 3, "other: node x"]]), t(160, [[10, 1, 6, "bench"], [11, 10, 30, "bench's child"], [20, 1, 23, "other: node x"], [30, 1, 0.1, "idle"]]), 30, 20, 10);
    expect(o).toEqual({ wall: 20, seconds: 30, processes: [{ what: "other: node x", cpu: 20 }] });
    expect(othersLine([o], true)).toBe("  not alone, though under --lock (these don't take it): other processes used 1.5 cores through the runs (most: other: node x 20 s): read the CPU pairs, not the wall times");
    expect(othersLine([{ wall: 100, seconds: 10, processes: [] }], false)).toBeUndefined();
    const now = cpuTimes();
    if (process.platform === "linux") expect(now?.processes.get(process.pid)?.cpu).toBeGreaterThan(0);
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
