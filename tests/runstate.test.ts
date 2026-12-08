// scripts/runstate.ts `--where` (round 24, round 23's own report point 2: a status check over several runs was a tail
// per log and a git call each): a run's output file read back, its EFSIM-DONE line and its last lines.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { holdoutReach, outputState, rerunLines, tailOf, waitOptions, waitRef, where } from "../scripts/runstate.ts";

describe("runstate --where", () => {
  it("tails a run's output without its progress lines, its EFSIM-DONE line apart", () => {
    const text = ["measure: queued", "[1/3] a.json 2.0 s", "[2/3] a hold-out log", "No log's verdicts moved.", "measure: done", "EFSIM-DONE measure pass", ""].join("\n");
    expect(tailOf(text, 2)).toEqual({ last: ["No log's verdicts moved.", "measure: done"], done: "EFSIM-DONE measure pass" });
    expect(tailOf("still going\n[4/9] x").done).toBeNull();
  });

  // Round 64 (the round-63-gilberta-camille report point 2): Monitors waited on runs already stopped.
  it("marks a run whose process is gone without an EFSIM-DONE line as stopped", () => {
    expect(outputState("EFSIM-DONE measure pass", "pass", false)).toBe("EFSIM-DONE measure pass");
    expect(outputState(null, undefined, true)).toBe("no EFSIM-DONE line yet (still running)");
    expect(outputState(null, undefined, false)).toMatch(/^STOPPED: its process is gone .*stop its Monitor/);
    expect(outputState(null, "fail", false)).toBe("no EFSIM-DONE line, finished (fail)");
  });

  it("says the branch, the commits beyond main, the uncommitted paths, the runs and the other worktrees", () => {
    const lines = where();
    expect(lines[0]).toMatch(/ at [0-9a-f]{9}: \d+ commit\(s\) beyond main/);
    expect(lines.some((l) => /^uncommitted: /.test(l))).toBe(true);
    expect(lines.some((l) => l === "runs (scratch/runs/):")).toBe(true);
    expect(lines.at(-1)).toMatch(/^other worktrees: /);
  });

  // Round 30 (the round-31 Liino report point 3): the runs a restart interrupted, each a command line to start again.
  it("gives an interrupted run's command line with a new output file; a finished one or one without its line not so", () => {
    const dir = mkdtempSync(join(tmpdir(), "runstate-"));
    try {
      const run = { started: "2026-12-02T00:00:00Z", code: "abc", pid: 1, boot: "another boot" };
      writeFileSync(join(dir, "measure.json"), JSON.stringify({ ...run, job: "measure", out: "/w/scratch/m1.log", argv: ["node", "scripts/measure.ts", "--variant", "window-reaction=press", "--why", "a b"] }));
      writeFileSync(join(dir, "premerge.json"), JSON.stringify({ ...run, job: "premerge", finished: "2026-12-02T01:00:00Z", result: "pass", argv: ["node", "scripts/premerge.ts"] }));
      writeFileSync(join(dir, "smoke.json"), JSON.stringify({ ...run, job: "smoke" }));
      expect(rerunLines("abc", dir)).toEqual(["node scripts/measure.ts --variant window-reaction=press --why 'a b' > /w/scratch/m1-rerun.log 2>&1", "# smoke: interrupted, recorded before runs kept their command line"]);
      expect(rerunLines("def", dir)[0]).toMatch(/ {2}# it ran at code abc; the code now is def$/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // Round 26 (the per-version data report point 4): a branch's hold-out reach, as counts.
  // Round 52 (the round-50-tools report point 4): the paperwork agent's wait for main to move, one command.
  it("waits for a ref to move off its commit, or gives up at the limit", async () => {
    let t = 0;
    const revs = ["aaa", "aaa", "aaa", "bbb"];
    let calls = 0;
    const world = { rev: (r: string) => (r === "main" ? (revs[Math.min(calls++, revs.length - 1)] ?? "") : r === "x" ? "" : r), sleep: async (ms: number) => void (t += ms), now: () => t };
    expect(await waitRef("main", { everyMs: 1000 }, world)).toEqual({ result: "moved", from: "aaa", to: "bbb" });
    calls = 0;
    t = 0;
    expect(await waitRef("main", { everyMs: 1000, limitMs: 1000 }, world)).toEqual({ result: "limit", from: "aaa", to: "aaa" });
    calls = 0;
    expect(await waitRef("main", { from: "zzz" }, world)).toEqual({ result: "moved", from: "zzz", to: "aaa" });
    await expect(waitRef("x", {}, world)).rejects.toThrow(/not a commit/);
    expect(waitOptions([])).toEqual({ ref: "main", limitMs: 30 * 60_000 });
    expect(waitOptions(["--from", "abc", "dev", "--limit", "5"])).toEqual({ ref: "dev", from: "abc", limitMs: 5 * 60_000 });
    expect(() => waitOptions(["--limit", "soon"])).toThrow(/minutes/);
  });

  it("gives a branch's hold-out reach as counts only", () => {
    expect(holdoutReach("HEAD")).toMatch(/^holdout reach of HEAD since its merge base with main \([0-9a-f]{9}\): \d+ file\(s\) under fixtures\/holdout\/ changed; the hold-outs' verdict file (changed|unchanged) \(counts only\)$/);
  });
});
