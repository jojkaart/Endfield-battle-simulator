// scripts/runstate.ts `--where` (round 24, round 23's own report point 2: a status check over several runs was a tail
// per log and a git call each): a run's output file read back, its EFSIM-DONE line and its last lines.
// scans: scripts/
import { spawnSync } from "node:child_process";
import { closeSync, existsSync, mkdtempSync, openSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { declarationFate, declarationText, DONE_FAILURE, DONE_SUCCESS, type DoneWorld, doneExit, doneLineOf, holdoutReach, openedBy, outputState, RUNS_DIR, rerunLines, runRecordFile, sameNewTests, tailOf, touchingDeclaration, waitDone, waitDoneOptions, waitOptions, waitProgress, waitRef, where } from "../scripts/runstate.ts";
import { codeLines } from "./helpers/code-text.ts";
import { tempRepo } from "./helpers/git-repo.ts";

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

  // Round 66 (the round-64-lint-premerge report point 3, the round-64-measure-identity report point 7, the
  // round-64-paperwork report point 6): a wait on a run's EFSIM-DONE line past Monitor's 30 minutes.
  it("waits for a run's done line, a stopped run, a missing file or the limit", async () => {
    let t = 0;
    const texts: (string | null)[] = [];
    let run: ReturnType<DoneWorld["runOf"]>;
    let age = 0;
    const world: DoneWorld = { read: () => (texts.length > 1 ? (texts.shift() ?? null) : (texts[0] ?? null)), age: () => age, runOf: () => run, sleep: async (ms) => void (t += ms), now: () => t };
    texts.push("[1/2] x\n", "EFSIM-DONE measure pass\nEFSIM-DONE premerge partial\n");
    expect(await waitDone("f", "premerge", { everyMs: 1000 }, world)).toEqual({ result: "done", line: "EFSIM-DONE premerge partial" });
    texts.length = 0;
    texts.push("EFSIM-DONE premerge-x pass\nlast\n");
    t = 0;
    expect(await waitDone("f", "premerge", { everyMs: 1000, limitMs: 3000 }, world)).toEqual({ result: "limit", line: "last" });
    // A gone run counts only once its file is quiet: a run that just started may not have recorded itself.
    run = { job: "premerge", live: false };
    age = 5_000;
    t = 0;
    expect((await waitDone("f", "premerge", { everyMs: 1000, limitMs: 3000 }, world)).result).toBe("limit");
    age = 120_000;
    expect(await waitDone("f", "premerge", {}, world)).toMatchObject({ result: "stopped", line: expect.stringMatching(/^STOPPED: its run premerge's process is gone/) });
    run = { job: "premerge", live: false, finished: "pass" };
    expect((await waitDone("f", "premerge", {}, world)).line).toMatch(/finished \(pass\) without/);
    texts.length = 0;
    texts.push(null as unknown as string);
    t = 0;
    expect(await waitDone("f", undefined, { missingMs: 2000, everyMs: 1000 }, world)).toEqual({ result: "missing", line: "no file f after 2 s" });
    expect(doneLineOf("EFSIM-DONE premerge-x pass\nEFSIM-DONE premerge fail", "premerge")).toBe("EFSIM-DONE premerge fail");
    expect(doneLineOf("x EFSIM-DONE a pass\nEFSIM-DONE b exit 0")).toBe("EFSIM-DONE b exit 0");
    expect([doneExit("EFSIM-DONE premerge pass"), doneExit("EFSIM-DONE x exit 0"), doneExit("EFSIM-DONE x exit 2"), doneExit("EFSIM-DONE premerge partial")]).toEqual([0, 0, 1, 1]);
    // Round 70 (the round-68-friction-tools report point 1): identity's `same` is its pass, wait-ref's `moved` its answer.
    expect([doneExit("EFSIM-DONE identity same"), doneExit("EFSIM-DONE identity differ"), doneExit("EFSIM-DONE premerge same"), doneExit("EFSIM-DONE wait-ref moved"), doneExit("EFSIM-DONE wait-ref limit")]).toEqual([0, 1, 1, 0, 1]);
    expect(waitDoneOptions(["scratch/p.log", "premerge", "--limit", "9"])).toEqual({ file: "scratch/p.log", job: "premerge", limitMs: 9 * 60_000 });
    expect(waitDoneOptions(["scratch/p.log"])).toEqual({ file: "scratch/p.log", limitMs: 115 * 60_000 });
    expect(() => waitDoneOptions(["scratch/p.log", "--job", "x"])).toThrow(/unknown option --job/);
    expect(() => waitDoneOptions([])).toThrow(/usage/);
  });

  // Round 70 (the round-69-team-chains report point 6): a plain view's output, which no done line ends, held a 9.5 min wait.
  it("stops at once when no process has the file open and it is quiet, its last line named", async () => {
    let t = 0;
    let writers: number | null = 0;
    let age = 6_000;
    let run: ReturnType<DoneWorld["runOf"]>;
    const world: DoneWorld = { read: () => "[3/3] done\nlast line\n", age: () => age, runOf: () => run, writers: () => writers, sleep: async (ms) => void (t += ms), now: () => t };
    expect(await waitDone("f", "zmdlogs-unaided", {}, world)).toEqual({ result: "stopped", line: "STOPPED: no process has f open and it has no EFSIM-DONE zmdlogs-unaided line: its writer ended (a job that prints no done line, or one that died); its last line: last line" });
    // A file written a moment ago, one a process holds, a recorded run alive, or no /proc: the wait goes on.
    for (const [w, a, r] of [[0, 1_000, undefined], [1, 6_000, undefined], [0, 6_000, { job: "x", live: true }], [null, 6_000, undefined]] as const) {
      [writers, age, run, t] = [w, a, r, 0];
      expect((await waitDone("f", "x", { everyMs: 1000, limitMs: 3000 }, world)).result).toBe("limit");
    }
    const dir = mkdtempSync(join(tmpdir(), "efsim-opened-"));
    const file = join(dir, "out.log");
    writeFileSync(file, "x\n");
    expect(openedBy(file)).toBe(0);
    const fd = openSync(file, "a");
    expect(openedBy(file)).toBe(1);
    closeSync(fd);
    expect(openedBy(file)).toBe(0);
    expect(openedBy(file, join(dir, "no-proc"))).toBeNull();
    rmSync(dir, { recursive: true, force: true });
  });

  // Round 151: `premerge --only test,logs` ends as premerge-only; waited for as premerge it read STOPPED, that line quoted.
  it("answers by another job's done line where the writer ended with it", async () => {
    const world = (text: string, run?: ReturnType<DoneWorld["runOf"]>, writers = 0): DoneWorld => {
      let t = 0;
      return { read: () => text, age: () => 120_000, runOf: () => run, writers: () => writers, sleep: async (ms) => void (t += ms), now: () => t };
    };
    const ended = "x\nEFSIM-DONE premerge-only pass\n";
    const wait = (w: DoneWorld) => waitDone("f", "premerge", { limitMs: 3000 }, w);
    const done = { result: "done", line: "EFSIM-DONE premerge-only pass" };
    expect(await wait(world(ended))).toEqual(done);
    expect(await wait(world(ended, { job: "premerge-only", live: false, finished: "pass" }))).toEqual(done);
    // Still written to, followed by more, or followed by a job that died without a word: no answer.
    expect((await wait(world(ended, undefined, 1))).result).toBe("limit");
    expect((await wait(world(`${ended}more\n`))).result).toBe("stopped");
    expect((await wait(world(ended, { job: "measure", live: false }))).result).toBe("stopped");
  });

  // Every `EFSIM-DONE <job> <word>` form the scripts write or name is a success for its job or a failure word, so a new
  // verdict word (identity's `same` read as a failure) is classed in runstate.ts before a wait reads it.
  it("knows every done-line word the scripts write (DONE_SUCCESS, DONE_FAILURE)", () => {
    const out = spawnSync("git", ["grep", "--untracked", "-h", "-o", "-E", "EFSIM-DONE [a-z][a-z-]+ [a-z0-9]+(\\|[a-z0-9]+)*", "--", "scripts/*.ts"], { encoding: "utf8" }).stdout;
    const forms = new Set(out.split("\n").filter(Boolean));
    const words = [...forms].flatMap((f) => {
      const [, job = "", alts = ""] = f.split(" ");
      // Prose ("the EFSIM-DONE line is"), wait's own line (its exit is the wait's) and with-lock's `exit <n>` aside.
      return ["line", "lines", "wait"].includes(job) ? [] : alts.split("|").filter((w) => w !== "exit").map((w) => ({ job, w }));
    });
    expect(words.length).toBeGreaterThan(10);
    expect(words.filter(({ job, w }) => w !== "pass" && !DONE_SUCCESS[job]?.includes(w) && !DONE_FAILURE.includes(w)).map(({ job, w }) => `${job} ${w}`), "a done-line word runstate.ts doesn't class: DONE_SUCCESS (its job's success) or DONE_FAILURE").toEqual([]);
    for (const { job, w } of words) expect(doneExit(`EFSIM-DONE ${job} ${w}`), `${job} ${w}`).toBe(w === "pass" || DONE_SUCCESS[job]?.includes(w) ? 0 : 1);
    // Round 68 (the round-66-lock report point 1): a foreground wait's exit-75 line says how far the run has got.
    const queued = "premerge: typecheck pass\npremerge: waiting 12 min for the test lock (suites); held by measure; 2 ahead of this one, estimated ~20 min more (node scripts/with-lock.ts --status)";
    expect(waitProgress(queued)).toBe("in the lock's queue for 12 min, estimated ~20 min more");
    expect(waitProgress(`${queued}\n[295/348] pass tests/a.test.ts 1.2 s (at 400 s, load 3.0)\n  ✗ x`)).toBe("tests: 295 of 348 files done");
    expect(waitProgress("nothing yet")).toBeUndefined();
    expect(waitProgress("with-lock x: waiting 35 min for the test lock, estimated ~8 min more")).toBe("in the lock's queue for 35 min, estimated ~8 min more");
    // Round 72 (the round-71-measure-queue report point 4): behind an overdue holder the estimate is no estimate.
    const late = `${queued.replace("(node scripts", "; behind p3measure.ts (w1) overdue by 27 min: the estimate is a floor (node scripts")}`;
    expect(waitProgress(late)).toMatch(/^in the lock's queue for 12 min, behind p3measure\.ts \(w1\) \(overdue by 27 min; no estimate/);
    const two = queued.replace("(node scripts", "; behind a.ts (w1) overdue by 27 min, b.ts (w2) overdue by 3 min: the estimate is a floor (node scripts");
    expect(waitProgress(two)).toMatch(/behind a\.ts \(w1\) \(overdue by 27 min, and others overdue; no estimate/);
  });

  // Round 66 (the backlog-after-round-64 point 3, the round-64-check-links report point 2): `<sub> --help` prints the
  // subcommand's lines and records nothing.
  it("answers each subcommand's --help without acting", () => {
    const run = (args: string[]) => spawnSync(process.execPath, ["scripts/runstate.ts", ...args], { cwd: join(import.meta.dirname, ".."), encoding: "utf8" });
    const before = existsSync(join(RUNS_DIR, "--help.json"));
    for (const [args, want] of [[["start", "--help"], "runstate.ts start"], [["wait", "x", "--help"], "runstate.ts wait"], [["--holdout-reach", "--help"], "runstate.ts --holdout-reach"], [["--bogus", "--help"], "Usage:"]] as const) {
      const r = run([...args]);
      expect(r.status, args.join(" ")).toBe(0);
      expect(r.stdout).toContain(want);
    }
    expect(existsSync(join(RUNS_DIR, "--help.json"))).toBe(before);
  });

  // Round 73 (the backlog-after-round-72 point 1): merge.ts's saved test list was scratch/runs/merge-tests.json, the
  // merge-tests job's own record; `--tests` then read the record as the list. scratch/runs/ holds the run records
  // alone: every script reaches one through runstate.ts (RUNS_DIR, runRecordFile), none names the folder itself.
  it("leaves scratch/runs/ to the run records: no script but runstate.ts names it in its code", () => {
    const root = join(import.meta.dirname, "..");
    const naming = (readdirSync(join(root, "scripts"), { recursive: true }) as string[])
      .filter((f) => f.endsWith(".ts") && f !== "runstate.ts")
      .filter((f) => codeLines(readFileSync(join(root, "scripts", f), "utf8"), /scratch\/runs|["']scratch["']\s*,\s*["']runs["']/).length > 0);
    expect(naming, "a file of its own outside scratch/runs/ (merge.ts SAVED_TESTS), or a job's record through runstate.ts runRecordFile").toEqual([]);
    expect(runRecordFile("merge-tests")).toBe(join(RUNS_DIR, "merge-tests.json"));
  });

  // Round 84 (the round-73-b-runs-records report point 1): the suites' spawned jobs wrote this worktree's own records.
  it("keeps the suites' run records out of the checkout's scratch/runs/, a spawned job's too", () => {
    const root = join(import.meta.dirname, "..");
    const own = join(root, "scratch", "runs");
    expect(RUNS_DIR.startsWith(root)).toBe(false);
    const child = (env: NodeJS.ProcessEnv) => spawnSync(process.execPath, ["-e", `import("./scripts/runstate.ts").then((m) => process.stdout.write(m.RUNS_DIR))`], { cwd: root, encoding: "utf8", env }).stdout;
    expect(child(process.env)).toBe(RUNS_DIR);
    // Outside vitest a job's record is the worktree's.
    const { VITEST: _vitest, EFSIM_RUNS_DIR: _dir, ...plain } = process.env;
    expect(child(plain)).toBe(own);
  });

  it("gives a branch's hold-out reach as counts only", () => {
    expect(holdoutReach("HEAD")).toMatch(/^holdout reach of HEAD since its merge base with main \([0-9a-f]{9}\): \d+ file\(s\) under fixtures\/holdout\/ changed; the hold-outs' verdict file (changed|unchanged) \(counts only\)$/);
  });
});

// Round 70 (the round-68-unaided report point 3): two agents' tests/clock-holds.test.ts met only at a merge of main.
describe("runstate sameNewTests (lint:changed's note)", () => {
  it("names a test file this branch adds that another worktree's branch adds too, committed or not", () => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-same-tests-"));
    const repo = join(dir, "repo");
    const g = (cwd: string, ...args: string[]) => {
      const r = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd, encoding: "utf8" });
      if (r.status !== 0) throw new Error(r.stderr);
    };
    spawnSync("git", ["init", "-q", "-b", "main", repo]);
    writeFileSync(join(repo, "a.txt"), "a\n");
    g(repo, "add", "a.txt");
    g(repo, "commit", "-q", "-m", "a");
    const [one, two] = [join(dir, "one"), join(dir, "two")];
    g(repo, "worktree", "add", "-q", "-b", "b1", one);
    g(repo, "worktree", "add", "-q", "-b", "b2", two);
    for (const w of [one, two]) spawnSync("mkdir", ["-p", join(w, "tests")]);
    writeFileSync(join(one, "tests", "clock-holds.test.ts"), "x\n");
    writeFileSync(join(one, "tests", "mine.test.ts"), "x\n");
    g(one, "add", "tests");
    g(one, "commit", "-q", "-m", "one");
    // The other side's file untracked: still a clash.
    writeFileSync(join(two, "tests", "clock-holds.test.ts"), "y\n");
    expect(sameNewTests("main", one)).toEqual([`lint:changed: note: tests/clock-holds.test.ts is also added by two (b2): name yours after your module before either merges (node scripts/runstate.ts --touching)`]);
    expect(sameNewTests("main", repo)).toEqual([]);
    rmSync(dir, { recursive: true, force: true });
  });
});

// Round 72 (the round-71-unaided-views report point 5): a declaration another worktree's branch moved, deleted or
// edited, named before an edit to it meets that branch at the merge.
describe("runstate --touching <file>:<name>", () => {
  it("reads a declaration's text and what a side did to it", () => {
    const text = "import x from \"y\";\n\nexport function keptWork(a: number): number {\n  return a;\n}\n\nexport const N = 3;\nconst f = () => 1;\nexport type T = { a: 1 };\n";
    expect(declarationText(text, "keptWork")).toBe("export function keptWork(a: number): number {\n  return a;\n}");
    expect(declarationText(text, "N")).toBe("export const N = 3;");
    expect(declarationText(text, "T")).toBe("export type T = { a: 1 };");
    expect(declarationText(text, "keptWorkX")).toBeUndefined();
    expect(declarationFate("a", "a")).toBe("kept");
    expect(declarationFate("a", "b")).toBe("edited");
    expect(declarationFate("a", undefined)).toBe("removed");
    expect(declarationFate(undefined, "a")).toBe("added");
  });

  it("names a branch that moved it (and where), one that edits it uncommitted, and main's move since the merge base", () => {
    const repo = tempRepo("efsim-touching-");
    const fn = "export function keptWork(): number {\n  return 1;\n}\n";
    repo.commit("base", { "scripts/measure.ts": `${fn}\nexport const other = 2;\n`, "scripts/queue.ts": "export const q = 1;\n" });
    const dir = mkdtempSync(join(tmpdir(), "efsim-touching-wt-"));
    const [mover, editor, mine] = [join(dir, "mover"), join(dir, "editor"), join(dir, "mine")];
    for (const [w, b] of [[mover, "a"], [editor, "b"], [mine, "c"]] as const) repo.out("worktree", "add", "-q", "-b", b, w);
    const g = (cwd: string, ...args: string[]) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd, encoding: "utf8" });
    writeFileSync(join(mover, "scripts/measure.ts"), "export const other = 2;\n");
    writeFileSync(join(mover, "scripts/queue.ts"), `export const q = 1;\n${fn}`);
    g(mover, "commit", "-qam", "split");
    writeFileSync(join(editor, "scripts/measure.ts"), `${fn.replace("1;", "2;")}\nexport const other = 2;\n`);
    const lines = touchingDeclaration("scripts/measure.ts:keptWork", "main", mine);
    expect(lines).toContainEqual(expect.stringMatching(/^mover \(a at \w+\): scripts\/measure\.ts keptWork moved to scripts\/queue\.ts/));
    expect(lines).toContainEqual(expect.stringMatching(/^editor \(b at \w+\): scripts\/measure\.ts keptWork edited in its uncommitted text/));
    // The move landed on main: this branch hears of it from main too.
    repo.out("merge", "-q", "--no-stat", "--ff-only", "a");
    expect(touchingDeclaration("scripts/measure.ts:keptWork", "main", mine)[0]).toMatch(/^main since this branch's merge base \(\w+\): scripts\/measure\.ts keptWork moved to scripts\/queue\.ts/);
    expect(() => touchingDeclaration("scripts/measure.ts", "main", mine)).toThrow(/<file>:<name>/);
    repo.remove();
    rmSync(dir, { recursive: true, force: true });
  });
});
