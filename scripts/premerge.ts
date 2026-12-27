// Before merging a branch into main (CLAUDE.md "Branches"): what `npm run check` doesn't cover, then the check itself,
// step by step. Expect about 15-20 min on this 4-core container, more under other agents' load and the test lock's
// queue: run it in the background with a limit of 2 h (the queue's wait counts against the limit). Round 10 moved
// scripts/premerge.sh's preconditions and done line here; the .sh is a one-line call of this file.
//
// First the preconditions (each failure ends the run, "fail"):
//   - the tree is clean (uncommitted work wouldn't be merged, and the check would run on it); hold-out paths only as
//     a count;
//   - in a worktree, its own packages are linked (scripts/setup-worktree.ts, run here), or the check runs the main
//     checkout's code;
//   - a branch that changes code, kits or examples also adds a journal entry (a file under docs/journal/: CLAUDE.md
//     "Journal and roadmap"); the journal step then checks that docs/journal.md is rebuilt from the entries.
// Then every step of `npm run check`, one after another to the end even when one fails, each timed, then a pass/fail
// table, then the branch's accuracy change (scripts/accuracy.ts --compare <merge base>) for the reviewer, and which team
// pages it leaves behind (scripts/team-pages.ts --check, no verdict):
// - A vitest step whose only failures are timeouts ("Test timed out", "Hook timed out") re-runs just those files once,
//   alone. If they pass, the step passes and the table says "timeouts under load, passed on re-run" with the files:
//   on a machine shared with other agents, a 60 s test can take twice that without anything being wrong.
// - The two vitest steps take a lock shared by every worktree of the repository (scripts/testlock.ts: a queue in which
//   premerge goes ahead of measurement jobs), so parallel agents' suites and heavy jobs (scripts/with-lock.ts) queue
//   instead of slowing each other past the timeouts. EFSIM_NO_TEST_LOCK=1 skips it. Since round 56 (the
//   round-55-laevatain, round-55-rule-driver and round-55-typhoeus-team reports' point 1: each suite and the timeout
//   re-run queued on its own, at the back each time, and the Bash tool's limit killed premerge in its second or third
//   wait) premerge queues ONCE: the suites' plans first (what reuse leaves), then one ticket (testlock.ts holdLock,
//   history key `premerge:suites test+logs`) held from the first suite to the end of the last, the re-run inside it.
//   Its line before the wait names each suite's estimate (efsim-premerge-steps.jsonl beside the lock: the suites' own
//   run times), the queue's estimated wait and what is left of the budget. Since round 58 (the round-57-combo-windows
//   report point 4: a docs-only premerge ran 44 files in 58 s after a 29-minute wait in the long queue) suites that
//   run only named files are estimated from those files' own latest times (efsim-test-times.jsonl, test-times.ts),
//   and a hold expected to take SHORT_HOLD_MS or less queues as a `short` job (the side lane, beside a long job; a
//   short job beside at most one other short job keeps the machine's load bounded).
// - The budget (--budget <min>, 110 by default: the Bash tool's 2 h limit less a margin) runs from premerge's start:
//   the lock's wait is given up once the suites' estimate no longer fits what is left, and a suite or a timeout re-run
//   whose estimate is past it isn't started. The run then ends `EFSIM-DONE premerge partial` (the table says "stop"),
//   neither a pass nor a failure: run it again, the suites and files that passed at the tree are reused.
// - When the journal check, typecheck or lint fails (GATES), the long steps after them are skipped (the table says
//   so), the other gates still run: a branch whose journal isn't built, or that doesn't type-check or lint, isn't
//   ready whatever the tests say, and they take most of the run. --keep-going runs them anyway.
// - Each step prints its elapsed time and the load average before and after; a vitest step whose output isn't a
//   terminal also prints a line per finished file (scripts/vitest-progress.ts).
// The last line is `EFSIM-DONE premerge pass`, `fail`, `partial` (the budget stopped it: run it again) or `killed` (a
// signal, e.g. the Bash tool's background limit, stopped it: not a verdict), whatever the outcome: wait for that.
// "pass" only when every step passed (scripts/done-line.ts). Its run state: scratch/runs/premerge.json (node
// scripts/runstate.ts).
//
// - A suite step (test, logs) that passed at the same tree before (round 28: a clean checkout's HEAD^{tree}, kept in
//   the git directory's efsim-premerge-passes.jsonl by any worktree's premerge or verify-at) isn't run again: the
//   table says where and when it passed. --no-reuse runs it anyway.
// - Otherwise each of the suite's files whose inputs are the same as at a pass of that file (round 36, the lead's lock
//   theme: scripts/test-inputs.ts keys a test file by its import closure, the shared inputs and the folders its code
//   names; kept per file in efsim-test-file-passes.jsonl) isn't run again: after a docs or journal commit about 30 of
//   the 288 files run (those reading docs), after a merge of main the files that reach both sides' changes. The step
//   runs the other files by name; the table says how many it took from earlier passes. --no-reuse runs them all.
//   The pending logs' check's files (tests/slow/logs-pending-*) are kept and reused at a narrow key too (round 60,
//   the round-59-rule-driver report point 3: test-inputs.ts logCheckFileKeys, tests/snapshots read by the files the
//   check names, LOG_CHECK_READS, Markdown and the probes left out), so a change that moves only an example's
//   snapshot, a doc or a probe doesn't run them again (`node scripts/test-inputs.ts --log-reach` says why or why not).
//
// Usage: node scripts/premerge.ts [base] [--keep-going] [--no-reuse] [--budget <min>]   (base: main by default;
//                                                                   scripts/premerge.sh does the same)
//        node scripts/premerge.ts --only step,step [--keep-going] [--no-reuse] [--budget <min>]   just those steps (journal,
//                                                                   typecheck, lint, test, logs, tools): no
//                                                                   preconditions, no accuracy compare; its line
//                                                                   `EFSIM-DONE premerge-only …`. It runs before
//                                                                   snapshots:update, so a log's verdicts that aren't
//                                                                   its snapshot's are counted apart, after them what
//                                                                   else failed (awaitedVerdicts); where a kept measure
//                                                                   of HEAD's code has the same logs moved, and nothing
//                                                                   else failed, the step passes, and is run again by
//                                                                   the whole premerge
//        node scripts/premerge.ts --preflight [base]   the checks that cost nothing, before anything queues (round 64,
//                                                                   the round-62-views-kit-checks report point 3): a
//                                                                   clean tree, a journal entry, docs/journal.md built
//                                                                   (journal.ts --check, round 70), main's code or snapshot
//                                                                   commits merged, the docs/for-the-lead/ files still
//                                                                   applying (edit.ts --dry-run); each one missing a
//                                                                   "FIX FIRST" line; `EFSIM-DONE premerge-preflight
//                                                                   pass|fail`, seconds, no lock. Then whether
//                                                                   snapshots:update is due (round 72, the
//                                                                   round-71-versions-casts-leadfiles report point 3;
//                                                                   answer-cache.ts snapshotsNeed): a kept measure of
//                                                                   HEAD's code "matches" the snapshots' log verdicts
//                                                                   (no update needed), finds them "stale", or there
//                                                                   is none complete ("premerge's logs suite will tell")
//        --stop-if-main-moved   (round 64, the round-63-gilberta-camille report point 3) premerge says at its start
//                                                                   when main has code or snapshot commits the branch
//                                                                   lacks (always); with this it stops there, and gives
//                                                                   up the lock's wait when main moves meanwhile:
//                                                                   `EFSIM-DONE premerge partial`, merge main, run it
//                                                                   again. On by default in a linked worktree (round
//                                                                   71, the round-70-unaided-views report point 2:
//                                                                   stopsForMain); `--no-stop-if-main-moved` turns it
//                                                                   off there, the main checkout's default
// - Each file that passes is noted as it finishes (round 71, the round-70-measure-records report point 2: a container
//   restart killed a final premerge's suite after about 140 of 358 files, and the rerun queued again and ran all 358):
//   the suite's record is scratch/premerge-partial/<tree>-<suite>.jsonl (vitest-progress.ts readRun). A suite
//   that ends, passed, failed or stopped by the budget, keeps those files' passes at their keys; a
//   premerge at the same clean tree within PARTIAL_HOURS of a killed run takes the killed run's passes before it plans,
//   and its table says "n files reused from the killed run".
// - An edit while a suite runs costs the passes of the files that read what was edited, and the suite's own pass at the
//   tree; the step says how many files and which paths (round 157, the round-155-passes-thrown-away report point 1: an edit of
//   two test files had thrown away 15 others' passes, 16 minutes, without a word; standingPasses).
// Exit code 0 only when every precondition and step passed; 75 (done-line.ts PARTIAL) when the budget stopped it.

import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync } from "node:fs";
import { loadavg, tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { mainCheckoutOf } from "../packages/data/src/checkout.ts";
import { listedNotFetched, readOnDisk } from "../packages/logs/src/answercache.ts";
import { testNumberClashes } from "./check-links.ts";
import { printHelp } from "./usage.ts";
import { doneJob, doneLine, PARTIAL, type Runner } from "./done-line.ts";
import { HOLDOUT_PATHSPECS } from "./holdout-paths.ts";
import { snapshotCommit } from "./at-commit.ts";
import { recordedMs, type Past } from "./lockqueue.ts";
import { holdLock, lockHistory, queueEstimate, type LockHold } from "./testlock.ts";
import type { KeptAgainstSnapshots } from "./answer-cache.ts";
import { inputKeys, logCheckFileKeys, mainMoved, mainMovedLine, readFilePasses, recordFilePasses, stopForMain, suiteFiles, testFilePassesFile, treeAt, type FilePass, type InputKey, type SuiteName } from "./test-inputs.ts";
import { latestTimes, premergeFlag, readTimes, timesFile, type Suite, type TimesRecord } from "./test-times.ts";
import { failingWords, readRun, RERUN_ARGS, RERUN_ENV, type RunRecord, type Failing } from "./vitest-progress.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export interface Step {
  readonly name: string;
  readonly command: readonly string[];
  /** A vitest run: its record tells timeouts from other failures. The config file, if not the default. */
  readonly vitest?: { readonly config?: string };
}

export const STEPS: readonly Step[] = [
  { name: "journal", command: ["node", "scripts/journal.ts", "--check"] },
  { name: "typecheck", command: ["npx", "tsc", "--noEmit"] },
  { name: "lint", command: ["npx", "eslint", "."] },
  { name: "test", command: ["npx", "vitest", "run"], vitest: {} },
  { name: "logs", command: ["npx", "vitest", "run", "--config", "vitest.logs.config.ts"], vitest: { config: "vitest.logs.config.ts" } },
  { name: "tools", command: ["npm", "run", "--silent", "test:tools"] },
];

/** The part of vitest's JSON report read here. */
export interface VitestReport {
  readonly testResults: readonly {
    readonly name: string;
    readonly status: string;
    readonly message?: string;
    readonly startTime?: number;
    readonly endTime?: number;
    readonly assertionResults: readonly { readonly status: string; readonly fullName: string; readonly failureMessages: readonly string[]; readonly duration?: number | null }[];
  }[];
}


/** The slowest files and single tests of a report, for spotting tests to split or move to tests/slow/. */
export function slowest(report: VitestReport, root: string, n = 8): string {
  const files = report.testResults.map((f) => ({ name: relative(root, f.name), s: ((f.endTime ?? 0) - (f.startTime ?? 0)) / 1000 })).sort((a, b) => b.s - a.s).slice(0, n);
  const tests = report.testResults
    .flatMap((f) => f.assertionResults.map((a) => ({ name: `${relative(root, f.name)} > ${a.fullName}`, s: (a.duration ?? 0) / 1000 })))
    .sort((a, b) => b.s - a.s)
    .slice(0, n);
  return [`slowest files: ${files.map((f) => `${f.name} ${f.s.toFixed(0)} s`).join(", ")}`, `slowest tests: ${tests.map((t) => `${t.name} ${t.s.toFixed(0)} s`).join("; ")}`].join("\n");
}

/** CLAUDE.md's limits for the default suite: a file over FILE_LIMIT seconds gets split, a test over TEST_LIMIT moves to tests/slow/. */
export const FILE_LIMIT = 40;
export const TEST_LIMIT = 30;

/** The default suite's files and tests over the limits (a warning line, or "" when none; times grow under load). */
export function overLimits(report: VitestReport, root: string): string {
  const files = report.testResults.filter((f) => ((f.endTime ?? 0) - (f.startTime ?? 0)) / 1000 > FILE_LIMIT).map((f) => relative(root, f.name));
  const tests = report.testResults.flatMap((f) => f.assertionResults.filter((a) => (a.duration ?? 0) / 1000 > TEST_LIMIT).map((a) => `${relative(root, f.name)} > ${a.fullName}`));
  if (!files.length && !tests.length) return "";
  return `over the limits at load ${load()} (CLAUDE.md "Correctness": split a file over ${FILE_LIMIT} s, move a test over ${TEST_LIMIT} s to tests/slow/; check on a quiet machine first): ${[...files, ...tests].join("; ")}`;
}

export interface Outcome {
  readonly step: string;
  readonly ok: boolean;
  readonly seconds: number;
  readonly note: string;
  /** Not run, or its timeout re-run not run, for the budget (Budget): neither a pass nor a failure; the run ends "partial". */
  readonly partial?: boolean;
}

const load =() => loadavg().map((x) => x.toFixed(1)).join(" ");

/**
 * The steps whose failure skips the suites and the tools (unless --keep-going): seconds to run, and they make the
 * tests' verdict moot; the other gates still run, so one premerge names every gate to fix. The journal check is one
 * (round 70, the round-68-unaided report point 2: a stale docs/journal.md failed in 0 s, then both suites ran 24 min
 * for `all FAIL`).
 */
export const GATES: ReadonlySet<string> = new Set(["journal", "typecheck", "lint"]);

/** vitest's reporters for a step: the default one, and the one that records the run and prints a line per finished file. */
const REPORTERS = ["--reporter=default", "--reporter=./scripts/vitest-progress.ts"];

/**
 * A command under the shared test lock (scripts/testlock.ts as a child: a signal to premerge stops it and releases its
 * ticket); inside premerge's hold (holdLock: EFSIM_TEST_LOCK_HELD=1) it runs at once.
 */
export const locked = (command: readonly string[]): string[] => ["node", "scripts/testlock.ts", "--kind", "premerge", "--who", "premerge", "--", ...command];

/**
 * A suite step's pass, kept so a premerge of the same tree doesn't run it again (round 28: premerge's vitest steps
 * were 1250 of the lock's minutes in a day, and `verify-at` at a commit followed by premerge at the same commit ran
 * each suite twice): the step, the commit's tree (HEAD^{tree} of a clean checkout, so the content, whichever commit or
 * worktree), when and where it passed.
 */
export interface Pass {
  readonly step: string;
  readonly tree: string;
  readonly at: number;
  readonly worktree: string;
}

/** The passes file beside the test lock (every worktree's), or undefined outside git. */
export function passesFile(root = ROOT): string | undefined {
  const r = spawnSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: root, encoding: "utf8" });
  return r.status === 0 ? join(r.stdout.trim(), "efsim-premerge-passes.jsonl") : undefined;
}

/**
 * The checkout's tree when it is clean (the data links aside) and every data file it lists is fetched, else undefined:
 * only such a tree's pass is kept or reused.
 */
export function cleanTree(root = ROOT): string | undefined {
  const status = spawnSync("git", ["status", "--porcelain", "--ignore-submodules=all"], { cwd: root, encoding: "utf8" });
  if (status.status !== 0 || status.stdout.trim() || listedNotFetched(readOnDisk(root), root).length) return undefined;
  const tree = spawnSync("git", ["rev-parse", "HEAD^{tree}"], { cwd: root, encoding: "utf8" });
  return tree.status === 0 ? tree.stdout.trim() : undefined;
}

/** The kept pass of a step at a tree (the latest), if any. */
export function findPass(file: string | undefined, step: string, tree: string | undefined): Pass | undefined {
  if (!file || !tree || !existsSync(file)) return undefined;
  let found: Pass | undefined;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    if (!line) continue;
    try {
      const p = JSON.parse(line) as Pass;
      if (p.step === step && p.tree === tree) found = p;
    } catch {
      // a line being written
    }
  }
  return found;
}

/** Keeps a step's pass at a tree. */
export function recordPass(file: string | undefined, pass: Pass): void {
  if (!file) return;
  try {
    appendFileSync(file, JSON.stringify(pass) + "\n");
  } catch {
    // only a shortcut for the next premerge
  }
}

/** The steps whose pass is kept and reused: the two suites (the lock's time), not the seconds-long ones. */
export const REUSED: ReadonlySet<string> = new Set(["test", "logs"]);

/**
 * What a step will do before it runs (round 56: the suites' plans come first, so premerge knows what it queues for):
 * reused whole (`done`, an outcome of 0 s), or run, whole or by the files whose inputs haven't passed (`named`).
 */
export type StepPlan =
  | { readonly step: Step; readonly done: Outcome }
  | { readonly step: Step; readonly tree: string | undefined; readonly files: FileReuse | undefined; readonly named: readonly string[]; readonly killed?: number };

type FileReuse = NonNullable<ReturnType<typeof fileReuse>>;

function planStep(step: Step, reuse: boolean): StepPlan {
  const tree = REUSED.has(step.name) ? cleanTree() : undefined;
  const kept = reuse ? findPass(passesFile(), step.name, tree) : undefined;
  if (kept) return { step, done: { step: step.name, ok: true, seconds: 0, note: `passed at this tree (${(tree as string).slice(0, 9)}) already, ${new Date(kept.at).toISOString().slice(0, 16)} in ${kept.worktree}: not run again (--no-reuse runs it)` } };
  // A killed run's passes at this tree first (round 71: takePartial), kept at their keys like any file's pass.
  const killed = tree && reuse ? takePartial(tree, step.name) : 0;
  // The files whose inputs passed before (test-inputs.ts), left out; the others run by name.
  // (Worked out under --no-reuse too: its passes are kept for the next run.)
  const keyed = tree ? fileReuse(step.name as SuiteName) : undefined;
  const files = keyed && !reuse ? { ...keyed, todo: keyed.keys } : keyed;
  const fromKilled = killed ? ` (${killed} of them from a killed run's passes at this tree)` : "";
  if (files && reuse && !files.todo.length) return { step, done: { step: step.name, ok: true, seconds: 0, note: `every one of its ${files.all} files passed at its inputs already (scripts/test-inputs.ts keys, the latest ${files.latest})${fromKilled}: not run again (--no-reuse runs them)` } };
  const named = files && reuse && files.todo.length < files.all ? files.todo.map((k) => k.file) : [];
  return { step, tree, files, named, ...(killed ? { killed } : {}) };
}

/** How long a killed run's file passes are taken by the next premerge at the same clean tree (takePartial). */
const PARTIAL_HOURS = 6;

/** Where a suite's run at a clean tree is recorded (vitest-progress.ts readRun): per tree and suite. */
function partialFile(tree: string, step: string, root = ROOT): string {
  return join(root, "scratch/premerge-partial", `${tree}-${step}.jsonl`);
}

/**
 * Keeps the file passes a suite's run recorded at `tree` in the last PARTIAL_HOURS (partialFile, readRun) at each
 * file's keys at HEAD (fileReuse's keys and narrow keys: the tree is HEAD's, clean), then removes the record; how many
 * files it kept. A file not among the suite's keyed files is left out.
 */
function takePartial(tree: string, step: string, root = ROOT, now = Date.now()): number {
  const file = partialFile(tree, step, root);
  if (!existsSync(file)) return 0;
  try {
    const passed = new Set(readRun(file, now - PARTIAL_HOURS * 3_600_000).passed);
    const keyed = passed.size ? fileReuse(step as SuiteName, root) : undefined;
    const taken = keyed ? keyed.keys.filter((k) => passed.has(k.file)) : [];
    if (taken.length) recordFilePasses(testFilePassesFile(root), filePassRecords(taken, keyed?.narrow ?? new Map(), statSync(file).mtimeMs, basename(root)));
    return taken.length;
  } finally {
    rmSync(file, { force: true });
  }
}

/**
 * Premerge's deadline (round 56, the reports' point 1): the Bash tool's background limit counts every wait, so premerge
 * keeps its own budget from its start (`--budget <min>`, BUDGET_MIN by default) and stops cleanly, `EFSIM-DONE premerge
 * partial`, rather than be killed: it gives up the lock's wait once the suites can't finish inside the budget, and
 * runs no further suite (or timeout re-run) whose estimate is past it. What passed is kept; the next run reuses it.
 */
export interface Budget {
  /** performance.now() at premerge's start, and the budget (ms). */
  readonly start: number;
  readonly ms: number;
}

/** The default budget (min): the Bash tool's 2 h background limit less a margin for the table and the accuracy compare. */
export const BUDGET_MIN = 110;

/** What is left of a budget (ms; negative past it). */
export const budgetLeft = (b: Budget, now = performance.now()): number => b.ms - (now - b.start);

/** Whether a stretch expected to take `expectedMs` still fits a budget, and if not, the reason (a note for the table). */
export function pastBudget(b: Budget, expectedMs: number, what: string, now = performance.now()): string | null {
  const left = budgetLeft(b, now);
  if (expectedMs <= left) return null;
  return `not run: ${what} expected ~${Math.round(expectedMs / 60_000)} min, ${Math.max(0, Math.round(left / 60_000))} min left of premerge's ${Math.round(b.ms / 60_000)}-min budget (--budget)`;
}

/**
 * A suite step's own run times (round 56: the steps now run under one hold, so the lock's history keeps only the
 * hold's): one row per vitest run premerge actually started (a reused suite or file writes none). Since round 58 (the
 * round-57-test-time report point 4: the trend had to be pieced together from three row shapes) a row also says the
 * commit it ran at, whether it passed, how many files only timed out (`timeouts`: re-run after it), and `rerun` for
 * the timeout re-run's own row, so scripts/test-times.ts reads the suites' trend from this file alone.
 */
export interface StepRun {
  readonly step: string;
  /** "all": the whole suite; else how many files ran by name (a reuse's remainder, a timeout re-run). */
  readonly files: "all" | number;
  readonly ms: number;
  readonly at: number;
  /** Since round 58: HEAD's commit when it ran. */
  readonly commit?: string;
  /** Since round 58: the run passed (a run whose files only timed out is false, with `timeouts`). */
  readonly ok?: boolean;
  /** Since round 58: how many files failed by a timeout alone (re-run in a row of their own). */
  readonly timeouts?: number;
  /** The files that failed (since round 132), those of `timeouts` too; none where only an error no test caught failed the run. */
  readonly failed?: readonly string[];
  /** Since round 58: the timeout re-run's row. */
  readonly rerun?: true;
}

/** A run's row as its record tells it (vitest-progress.ts readRun). */
export function stepRunOf(run: Pick<StepRun, "step" | "files" | "ms" | "at" | "commit" | "rerun">, ok: boolean, { failed, timedOut }: Pick<RunRecord, "failed" | "timedOut">): StepRun {
  if (ok) return { ...run, ok };
  return { ...run, ok, ...(timedOut.length && !run.rerun ? { timeouts: timedOut.length } : {}), ...(failed.length ? { failed } : {}) };
}

/** The step runs file beside the test lock (every worktree's), or undefined outside git. */
export function stepRunsFile(root = ROOT): string | undefined {
  const f = passesFile(root);
  return f ? join(dirname(f), "efsim-premerge-steps.jsonl") : undefined;
}

export function readStepRuns(file: string | undefined): StepRun[] {
  if (!file || !existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .flatMap((l) => {
      try {
        return [JSON.parse(l) as StepRun];
      } catch {
        return [];
      }
    })
    .slice(-500);
}

/** The lock history's keys for a step before round 56 (each suite took the lock on its own), the fallback estimate. */
const OLD_KEY: Record<string, string> = { test: "premerge:vitest", logs: "premerge:vitest logs" };
/** A suite step's estimate when nothing is recorded (ms). */
const STEP_DEFAULT_MS: Record<string, number> = { test: 20 * 60_000, logs: 12 * 60_000 };

/**
 * A suite step's expected run time (ms): the median of its last five runs of the same shape (whole, or by named files:
 * StepRun.files) in the step runs file; else the lock history's run time of the step's key from before round 56
 * (`premerge:vitest`, `premerge:vitest logs`, named files `premerge:vitest files`); else STEP_DEFAULT_MS. A run that failed for
 * another reason than timeouts (a crash: a short run) is left out (round 58, StepRun.ok).
 */
export function stepExpectedMs(step: string, named: boolean, runs: readonly StepRun[], history: readonly Past[]): number {
  const same = runs.filter((r) => r.step === step && (r.files === "all") === !named && (r.ok !== false || (r.timeouts ?? 0) > 0)).slice(-5).map((r) => r.ms).sort((a, b) => a - b);
  if (same.length) return same[Math.floor((same.length - 1) / 2)] as number;
  return recordedMs(history, named ? "premerge:vitest files" : (OLD_KEY[step] ?? `premerge:${step}`)) ?? STEP_DEFAULT_MS[step] ?? 10 * 60_000;
}

/** A hold of the suites expected to take at most this long queues as a `short` job (round 58): a docs round's few files. */
export const SHORT_HOLD_MS = 2 * 60_000;
/** A named file's time when no premerge run recorded it (s), and what a vitest run costs before its files (s). */
const UNKNOWN_FILE_S = 20;
const RUN_OVERHEAD_S = 20;
/** The default suite's workers (vitest's default on this container: the cores less one), for a named run's estimate. */
const WORKERS = 3;

/**
 * A run of named files' expected time (ms) from each file's latest time in premerge's records (test-times.ts
 * latestTimes; UNKNOWN_FILE_S for a file never recorded), spread over WORKERS, plus RUN_OVERHEAD_S; undefined without a
 * record of the suite (the step runs' median then).
 */
export function namedEstimateMs(suite: Suite, named: readonly string[], records: readonly TimesRecord[]): number | undefined {
  const latest = new Map(latestTimes(records, suite, "files").map((r) => [r.name, r.s]));
  if (!latest.size) return undefined;
  const sum = named.reduce((s, f) => s + (latest.get(f) ?? UNKNOWN_FILE_S), 0);
  return Math.round((Math.max(sum / WORKERS, Math.max(0, ...named.map((f) => latest.get(f) ?? 0))) + RUN_OVERHEAD_S) * 1000);
}

/** The lock kind of the suites' hold: `short` when the whole is expected in SHORT_HOLD_MS or less, else `premerge`. */
export const holdKind = (runMs: number): "short" | "premerge" => (runMs <= SHORT_HOLD_MS ? "short" : "premerge");

/** A log's verdicts that aren't its snapshot's (tests/logs.test.ts, tests/slow/pending.ts): what snapshots:update writes anew. */
const MOVED_VERDICTS = /^verdict counts (?:or totals moved from|fell behind) the snapshot|^total damage error \S+ → /;
const VERDICT_TEST = /^tests\/(?:logs|slow\/logs-pending-\d+)\.test\.ts > /;

/** What failed in a run before snapshots:update, sorted by what becomes of it. */
export interface AwaitedVerdicts {
  /** Logs whose verdicts moved in a kept measure of the same code too: whoever measured has seen them. */
  readonly measured: number;
  /** Moved ones no kept measure has. */
  readonly unmeasured: number;
  readonly rest: readonly Failing[];
  /** Nothing failed but the measured ones. */
  readonly passes: boolean;
}

/** `kept`: the logs a measure of this code has moved (answer-cache.ts keptAt); of hold-outs it says only how many. */
export function awaitedVerdicts({ ended, unhandled, failing }: Pick<RunRecord, "ended" | "unhandled" | "failing">, kept: Pick<KeptAgainstSnapshots, "development" | "holdouts"> | undefined): AwaitedVerdicts {
  const isMoved = ({ what, error }: Failing) => VERDICT_TEST.test(what) && MOVED_VERDICTS.test(error ?? "");
  const moved = failing.filter(isMoved);
  const rest = failing.filter((x) => !isMoved(x));
  const logs = moved.map(({ what }) => what.replace(VERDICT_TEST, ""));
  const holdouts = logs.filter((log) => log.startsWith("hold-out log ")).length;
  const named = logs.filter((log) => !log.startsWith("hold-out log ") && !kept?.development.includes(log.split(" ")[0] as string)).length;
  const unmeasured = named + Math.max(0, holdouts - (kept?.holdouts ?? 0));
  return { measured: moved.length - unmeasured, unmeasured, rest, passes: ended && !unhandled.length && moved.length > 0 && unmeasured === 0 && rest.length === 0 };
}

/** The step's note on them. */
export function awaitedNote({ measured, unmeasured, rest }: AwaitedVerdicts): string {
  return [
    ...(measured ? [`${measured} log(s) await snapshots:update, moved in the kept measure of this code too`] : []),
    ...(unmeasured ? [`${unmeasured} log(s) moved from the snapshots, and no kept measure of this code says so: npm run measure`] : []),
    ...(rest.length ? [`${rest.length} other failure(s), named above`] : []),
  ].join("; ");
}

/** The context of a run's steps: the scratch folder, the runner, reuse, the budget, and the signal cleanups' registry. */
interface StepContext {
  readonly scratch: string;
  readonly run: Runner;
  readonly reuse: boolean;
  readonly budget: Budget;
  readonly onKill: (cleanup: () => void) => void;
  /** --stop-if-main-moved: the lock's wait is given up once main has code or snapshot commits the branch lacks. */
  readonly stopIfMainMoved?: boolean;
  /** --only: snapshots:update is still to come (awaitedVerdicts). */
  readonly beforeSnapshots?: boolean;
}

/** The tracked files written since a time (ms), a deleted one left out. */
function writtenSince(since: number, root: string): string[] {
  const files = spawnSync("git", ["ls-files", "-z", "--", ".", ...HOLDOUT_PATHSPECS], { cwd: root, encoding: "utf8", maxBuffer: 64 << 20 }).stdout.split("\0");
  return files.filter((f) => f !== "" && (statSync(join(root, f), { throwIfNoEntry: false })?.mtimeMs ?? 0) >= since);
}

/**
 * The passes of a suite's run since `since` that stand though the tree isn't the clean `tree` any more it was planned at:
 * each at a key its file has on the disk now too. A file that differs now may have done so before the test file that reads
 * it began, or not: either way its key is another. One that was written and put back leaves no such trace, so then nobody
 * knows what was read, and none stands. `lost`: the line on the others.
 */
export function standingPasses(suite: SuiteName, tree: string, passes: readonly FilePass[], since: number, root = ROOT): { readonly stand: readonly FilePass[]; readonly lost?: string } {
  const files = (of: readonly FilePass[]) => new Set(of.map(({ file }) => file)).size;
  let now: string;
  try {
    now = snapshotCommit(root, { quiet: true }).commit;
  } catch (e) {
    return { stand: [], lost: `the passes of ${files(passes)} files aren't kept: the tree was edited while they ran, and git can't say how (${e instanceof Error ? e.message.split("\n")[0] : String(e)})` };
  }
  const changed = spawnSync("git", ["diff", "--name-only", "--no-renames", tree, now, "--", ".", ...HOLDOUT_PATHSPECS], { cwd: root, encoding: "utf8" }).stdout.split("\n").filter(Boolean);
  const putBack = writtenSince(since, root).filter((f) => !changed.includes(f));
  const keyed = putBack.length > 0 ? undefined : fileReuse(suite, root, now);
  const there = new Set(keyed ? filePassRecords(keyed.keys, keyed.narrow, 0, "").map(({ file, key }) => `${file} ${key}`) : []);
  const stand = passes.filter(({ file, key }) => there.has(`${file} ${key}`));
  const lost = files(passes) - files(stand);
  if (lost === 0) return { stand };
  const [paths, how] = putBack.length > 0 ? [putBack, "written and put back"] : [changed, "changed"];
  const named = paths.length > 5 ? `${paths.slice(0, 5).join(", ")} and ${paths.length - 5} more` : paths.join(", ") || "a hold-out's file or the game data";
  return { stand, lost: `the passes of ${lost} of ${files(passes)} files aren't kept: ${named} ${how} while they ran` };
}

async function runStep(plan: Exclude<StepPlan, { done: Outcome }>, ctx: StepContext): Promise<Outcome> {
  const { step, tree, files, named } = plan;
  const { scratch, run } = ctx;
  const [start, since] = [performance.now(), Date.now()];
  const before = load();
  process.stdout.write(`\n=== premerge: ${step.name} (${[...step.command, ...(named.length ? [`<${named.length} files>`] : [])].join(" ")}), load ${before}\n`);
  if (named.length) process.stdout.write(`premerge: ${step.name}: ${files ? files.all - named.length : 0} of ${files?.all ?? 0} files passed at their inputs already (scripts/test-inputs.ts; --no-reuse runs them): running the other ${named.length}\n`);
  let ok: boolean;
  let awaits = false;
  let partial = false;
  let note = named.length ? `${(files?.all ?? 0) - named.length} of ${files?.all ?? 0} files from earlier passes (same inputs${plan.killed ? `; ${plan.killed} reused from the killed run` : ""}), ${named.length} run` : "";
  // The run's record: at a clean tree where the next premerge finds a killed run's.
  const record = tree ? partialFile(tree, step.name) : join(scratch, `${step.name}.jsonl`);
  mkdirSync(dirname(record), { recursive: true });
  rmSync(record, { force: true });
  const env = { ...process.env, EFSIM_RUN_RECORD: record };
  if (!step.vitest) {
    ok = (await run(step.command)) === 0;
  } else {
    const out = join(scratch, `${step.name}.json`);
    ok = (await run(locked([...step.command, ...REPORTERS, "--reporter=json", `--outputFile.json=${out}`, ...named]), { env })) === 0;
    const told = readRun(record);
    const names = ok ? [] : told.timedOut;
    recordStepRun(stepRunOf({ step: step.name, files: named.length ? named.length : "all", ms: performance.now() - start, at: Date.now(), commit: headCommit() }, ok, told));
    if (existsSync(out)) {
      const report = JSON.parse(readFileSync(out, "utf8")) as VitestReport;
      process.stdout.write(`\npremerge: ${step.name}: ${slowest(report, ROOT)}\n`);
      const over = step.name === "test" ? overLimits(report, ROOT) : "";
      if (over) process.stdout.write(`premerge: ${step.name}: ${over}\n`);
    }
    if (!ok && ctx.beforeSnapshots) {
      const { keptAt } = await import("./answer-cache.ts");
      const awaited = awaitedVerdicts(told, tree ? keptAt("HEAD") : undefined);
      if (awaited.measured + awaited.unmeasured > 0) {
        awaits = awaited.passes;
        if (awaited.rest.length) process.stdout.write(`\npremerge: ${step.name}: what snapshots:update won't mend:\n${awaited.rest.map((x) => `  ✗ ${failingWords(x)}`).join("\n")}\n`);
        note = [note, awaitedNote(awaited)].filter(Boolean).join("; ");
      }
    }
    if (names.length) {
      const stop = pastBudget(ctx.budget, stepExpectedMs(step.name, true, readStepRuns(stepRunsFile()), lockHistory()), "the timeout re-run", performance.now());
      if (stop) {
        partial = true;
        note = [note, `only timeouts failed (${names.join(", ")}); re-run ${stop}`].filter(Boolean).join("; ");
        process.stdout.write(`\npremerge: ${step.name}: only timeouts failed (${names.join(", ")}); the re-run ${stop.replace(/^not run: /, "isn't run: ")}\n`);
      } else {
        process.stdout.write(`\npremerge: ${step.name}: only timeouts failed (${names.join(", ")}); re-running those files alone with a 300 s timeout (the same hold of the test lock)\n`);
        const rerun = performance.now();
        // RERUN_ENV lifts a test's own timeout too (round 73, the round-72-lint-guard report point 1).
        ok = (await run(locked(["npx", "vitest", "run", ...(step.vitest.config ? ["--config", step.vitest.config] : []), ...REPORTERS, ...RERUN_ARGS, ...names]), { env: { ...env, ...RERUN_ENV } })) === 0;
        recordStepRun(stepRunOf({ step: step.name, files: names.length, ms: performance.now() - rerun, at: Date.now(), commit: headCommit(), rerun: true }, ok, readRun(record)));
        const s = ((performance.now() - rerun) / 1000).toFixed(0);
        note = [note, ok ? `timeouts under load, passed on re-run (${s} s): ${names.join(", ")}` : `timed out, and failed again alone: ${names.join(", ")}`].filter(Boolean).join("; ");
      }
    }
  }
  const seconds = (performance.now() - start) / 1000;
  process.stdout.write(`=== premerge: ${step.name} ${ok || awaits ? "passed" : partial ? "STOPPED (the budget)" : "FAILED"} in ${seconds.toFixed(0)} s (load ${before} → ${load()})\n`);
  if (step.vitest && tree) {
    // The suite's pass only when the tree was clean before and is the same after (nothing edited while it ran).
    const still = cleanTree() === tree && writtenSince(since, ROOT).length === 0;
    if (ok && still) recordPass(passesFile(), { step: step.name, tree, at: Date.now(), worktree: basename(ROOT) });
    // A failed or stopped suite's files that passed all the same (round 71).
    const passed = new Set(ok ? files?.todo.map(({ file }) => file) : readRun(record).passed);
    const passes = files ? filePassRecords(files.keys.filter(({ file }) => passed.has(file)), files.narrow, Date.now(), basename(ROOT)) : [];
    const { stand, lost } = still || passes.length === 0 ? { stand: passes } : standingPasses(step.name as SuiteName, tree, passes, since);
    recordFilePasses(testFilePassesFile(), stand);
    if (lost !== undefined) process.stdout.write(`premerge: ${step.name}: ${lost}\n`);
  }
  rmSync(record, { force: true });
  return { step: step.name, ok: ok || awaits, seconds, note, ...(partial ? { partial } : {}) };
}

/** HEAD's commit (a StepRun's), or "" outside git. */
export function headCommit(): string {
  const r = spawnSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : "";
}

function recordStepRun(r: StepRun): void {
  const f = stepRunsFile();
  if (!f) return;
  try {
    appendFileSync(f, JSON.stringify(r) + "\n");
  } catch {
    // only for estimates
  }
}

/** The hold's label for the lock history: the suites it runs, e.g. `suites test+logs` (key `premerge:suites test+logs`). */
export const holdLabel = (plans: readonly StepPlan[]): string => `suites ${plans.filter((p) => !("done" in p)).map((p) => p.step.name).join("+")}`;


/**
 * A suite's files at `ref` with their input keys (scripts/test-inputs.ts), those without a pass at their key (`todo`),
 * and when the latest pass taken was kept; undefined when the keys can't be worked out (the step then runs whole).
 */
export function fileReuse(suite: SuiteName, root = ROOT, ref = "HEAD"): { readonly all: number; readonly todo: readonly InputKey[]; readonly keys: readonly InputKey[]; readonly latest: string; readonly narrow: ReadonlyMap<string, string> } | undefined {
  try {
    const tree = treeAt(ref, root);
    const keys = inputKeys(tree, suiteFiles(tree, suite));
    // The pending logs' check's files also by their narrow key (round 60: test-inputs.ts logCheckFileKeys).
    const narrow = suite === "logs" ? logCheckFileKeys(tree) : new Map<string, string>();
    const passes = readFilePasses(testFilePassesFile(root));
    let latest = 0;
    let where = "";
    const todo = keys.filter((k) => {
      const n = narrow.get(k.file);
      const p = passes.get(k.file)?.get(k.key) ?? (n !== undefined ? passes.get(k.file)?.get(n) : undefined);
      if (p && p.at > latest) [latest, where] = [p.at, p.worktree];
      return !p;
    });
    return { all: keys.length, todo, keys, latest: latest ? `${new Date(latest).toISOString().slice(0, 16)} in ${where}` : "none", narrow };
  } catch (e) {
    process.stderr.write(`premerge: the test files' inputs weren't worked out (${e instanceof Error ? e.message.split("\n")[0] : String(e)}): the whole suite runs\n`);
    return undefined;
  }
}

/** The passes a suite's run keeps: each file at its key, and a pending log test file at its narrow key too (logCheckFileKeys). */
export function filePassRecords(todo: readonly InputKey[], narrow: ReadonlyMap<string, string>, at: number, worktree: string): FilePass[] {
  return todo.flatMap((k) => {
    const n = narrow.get(k.file);
    return [{ file: k.file, key: k.key, at, worktree }, ...(n !== undefined ? [{ file: k.file, key: n, at, worktree }] : [])];
  });
}

export function table(outcomes: readonly Outcome[]): string {
  const w = Math.max(...outcomes.map((o) => o.step.length), 4);
  const lines = outcomes.map((o) => `  ${o.step.padEnd(w)}  ${o.ok ? "pass" : o.partial ? "stop" : o.note.startsWith("skipped") ? "skip" : "FAIL"}  ${o.seconds.toFixed(0).padStart(5)} s${o.note ? `  ${o.note}` : ""}`);
  const total = outcomes.reduce((s, o) => s + o.seconds, 0);
  return [`  ${"step".padEnd(w)}  ok    time`, ...lines, `  ${"all".padEnd(w)}  ${verdictOf(outcomes) === 0 ? "pass" : verdictOf(outcomes) === PARTIAL ? "stop" : "FAIL"}  ${total.toFixed(0).padStart(5)} s`].join("\n");
}

/** The run's exit status from its outcomes: 0 all passed; PARTIAL when the only steps not passed were stopped by the budget; else 1. */
export function verdictOf(outcomes: readonly Outcome[]): number {
  if (outcomes.every((o) => o.ok)) return 0;
  return outcomes.every((o) => o.ok || o.partial) ? PARTIAL : 1;
}

/**
 * Every step (or those of `only`), the gates skipping the rest on failure unless keepGoing; the table; 0 when all
 * passed, PARTIAL when the budget stopped a suite and nothing failed. The suite steps run under ONE hold of the test
 * lock (round 56, the reports' point 1: each suite, and the timeout re-run, queued on its own and went to the back of
 * the queue): their plans first (what reuse leaves to run), one ticket for what is left, released after the last.
 */
async function runSteps(steps: readonly Step[], keepGoing: boolean, run: Runner, reuse: boolean, budget: Budget, onKill: (cleanup: () => void) => void, { stopIfMainMoved, beforeSnapshots }: Pick<StepContext, "stopIfMainMoved" | "beforeSnapshots"> = {}): Promise<number> {
  const scratch = mkdtempSync(join(tmpdir(), "efsim-premerge-"));
  const ctx: StepContext = { scratch, run, reuse, budget, onKill, ...(stopIfMainMoved && { stopIfMainMoved }), ...(beforeSnapshots && { beforeSnapshots }) };
  let hold: LockHold | null = null;
  try {
    const outcomes: Outcome[] = [];
    let gateFailed: string | undefined;
    let plans: Map<Step, StepPlan> | undefined;
    let gaveUp: string | undefined;
    const suites = steps.filter((s) => s.vitest);
    for (const s of steps) {
      if (gateFailed && !GATES.has(s.name)) {
        outcomes.push({ step: s.name, ok: false, seconds: 0, note: `skipped: ${gateFailed} failed (--keep-going runs it anyway)` });
        continue;
      }
      if (!s.vitest) {
        const o = await runStep(planStep(s, reuse) as Exclude<StepPlan, { done: Outcome }>, ctx);
        outcomes.push(o);
        if (!o.ok && GATES.has(s.name) && !keepGoing) gateFailed ??= s.name;
        continue;
      }
      if (!plans) {
        plans = new Map(suites.map((x) => [x, planStep(x, reuse)]));
        const todo = [...plans.values()].filter((p) => !("done" in p));
        if (todo.length) {
          const taken = await takeSuitesLock([...plans.values()], ctx);
          if (taken && "gaveUp" in taken) gaveUp = taken.gaveUp;
          else hold = taken;
        }
      }
      const plan = plans.get(s) as StepPlan;
      if ("done" in plan) {
        process.stdout.write(`\n=== premerge: ${s.name}: ${plan.done.note}\n`);
        outcomes.push(plan.done);
      } else if (gaveUp) {
        outcomes.push({ step: s.name, ok: false, seconds: 0, note: `not run: ${gaveUp}`, partial: true });
      } else {
        const stop = pastBudget(budget, stepExpectedMs(s.name, plan.named.length > 0, readStepRuns(stepRunsFile()), lockHistory()), `the ${s.name} suite`);
        if (stop) {
          process.stdout.write(`\n=== premerge: ${s.name}: ${stop}\n`);
          outcomes.push({ step: s.name, ok: false, seconds: 0, note: stop, partial: true });
        } else outcomes.push(await runStep(plan, ctx));
      }
      // The hold ends after the last suite (the steps after it take no lock).
      if (hold && s === suites.at(-1)) {
        await hold.release();
        hold = null;
      }
    }
    process.stdout.write(`\npremerge: the check, step by step (load now ${load()}):\n${table(outcomes)}\n`);
    // Round 57: one line when a suite's time grew by a quarter since the last review (scripts/test-times.ts).
    const flag = premergeFlag();
    if (flag) process.stdout.write(`${flag}\n`);
    const verdict = verdictOf(outcomes);
    if (verdict === PARTIAL) process.stdout.write(`premerge: stopped inside its budget, nothing failed: run it again (the same command); the suites and test files that passed at this tree are reused\n`);
    return verdict;
  } finally {
    if (hold) await hold.release();
    rmSync(scratch, { recursive: true, force: true });
  }
}

/**
 * Queues once for the suites (holdLock), after saying what it queues for: the suites left to run and their estimates,
 * the queue's estimated wait, and the whole against the budget. The wait is given up once the suites' estimate no
 * longer fits what is left of the budget. null without a lock to take (the steps run as they are).
 */
async function takeSuitesLock(plans: readonly StepPlan[], ctx: StepContext): Promise<LockHold | { readonly gaveUp: string } | null> {
  const runs = readStepRuns(stepRunsFile());
  const history = lockHistory();
  const todo = plans.filter((p): p is Exclude<StepPlan, { done: Outcome }> => !("done" in p));
  const records = readTimes(timesFile());
  const each = todo.map((p) => ({ name: p.step.name, ms: (p.named.length ? namedEstimateMs(p.step.name as Suite, p.named, records) : undefined) ?? stepExpectedMs(p.step.name, p.named.length > 0, runs, history) }));
  const runMs = each.reduce((s, e) => s + e.ms, 0);
  const label = holdLabel(plans);
  const kind = holdKind(runMs);
  const queued = queueEstimate(kind, label, Date.now(), runMs);
  const left = budgetLeft(ctx.budget);
  const total = (queued?.waitMs ?? 0) + (queued?.runMs ?? runMs);
  const min = (ms: number) => `${Math.max(0, Math.round(ms / 60_000))} min`;
  process.stdout.write(
    `\npremerge: the suites (${each.map((e) => `${e.name} ~${min(e.ms)}`).join(", ")}) queue once for the test lock, one ticket held until the last ends (the timeout re-run inside it)` +
      `${kind === "short" ? ` as a short job (expected ~${Math.round(runMs / 1000)} s: the side lane)` : ""}${queued ? `: the queue's estimate ~${min(queued.waitMs)} wait, ~${min(queued.runMs)} run` : ""}; ${min(left)} left of the ${min(ctx.budget.ms)} budget${total > left ? `: OVER IT, so the wait is given up once the suites can't finish inside it (EFSIM-DONE premerge partial; the next run reuses what passed)` : ""}\n`,
  );
  return holdLock(["premerge", label], {
    kind,
    who: "premerge",
    label,
    expected: runMs,
    register: ctx.onKill,
    check: () => {
      const expected = queued?.runMs ?? runMs;
      if (budgetLeft(ctx.budget) < expected) return `the suites' ~${min(expected)} no longer fit the ${min(Math.max(0, budgetLeft(ctx.budget)))} left of premerge's ${min(ctx.budget.ms)} budget (--budget)`;
      // Round 64 (the round-63-gilberta-camille report point 3): main moved while it waited, a merge is due first.
      if (!ctx.stopIfMainMoved) return null;
      const s = stopForMain("premerge", "waiting", mainMoved(ROOT), true);
      return s.stop ? s.why : null;
    },
  });
}

const git = (args: readonly string[]) => {
  const r = spawnSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr.trim()}`);
  return r.stdout;
};

/** Code, kits or examples changed, but no journal entry added: the branch isn't ready (CLAUDE.md "Journal and roadmap"). */
export function missingJournal(changed: readonly string[]): boolean {
  return changed.some((f) => /^(packages|examples|schemas)\//.test(f)) && !changed.some((f) => /^docs\/journal\/\d{4}-/.test(f));
}

/** The uncommitted changes, for the refusal: named, but a hold-out fixture's only as a count (CLAUDE.md, hold-out logs). */
/** The tree's uncommitted changes as premerge refuses them, or undefined; `counts(path)` false: a path that doesn't count. */
function dirtyTree(counts: (path: string) => boolean = () => true): string | undefined {
  const pathOf = (l: string) => l.slice(3).replace(/^.* -> /, "");
  if (!git(["status", "--porcelain"]).split("\n").filter(Boolean).some((l) => counts(pathOf(l)))) return undefined;
  const shown = git(["status", "--short", "--", ".", ...HOLDOUT_PATHSPECS]).split("\n").filter((l) => l.trim() && counts(pathOf(l))).join("\n");
  const held = git(["status", "--porcelain", "--", "fixtures/holdout"]).split("\n").filter(Boolean).length;
  return ["premerge: the tree has uncommitted changes:", ...(shown ? [shown] : []), ...(held ? [`  and ${held} file(s) under fixtures/holdout/ (not named)`] : [])].join("\n");
}

/**
 * The for-the-lead proposal files (docs/for-the-lead/*.md, its README aside) whose blocks no longer apply to the tree
 * (`node scripts/edit.ts <file> --dry-run` fails), each with the dry run's first lines.
 */
function staleProposals(run: (file: string) => { readonly status: number | null; readonly out: string } = (file) => {
  const r = spawnSync(process.execPath, [join(ROOT, "scripts", "edit.ts"), file, "--dry-run"], { cwd: ROOT, encoding: "utf8" });
  return { status: r.status, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
}): string[] {
  const dir = join(ROOT, "docs", "for-the-lead");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md") && f !== "README.md")
    .sort()
    .flatMap((f) => {
      const r = run(join("docs", "for-the-lead", f));
      return r.status === 0 ? [] : [`docs/for-the-lead/${f} no longer applies (node scripts/edit.ts docs/for-the-lead/${f} --dry-run): ${r.out.trim().split("\n").slice(0, 3).join(" | ")}`];
    });
}

/**
 * `--preflight` (round 64, the round-62-views-kit-checks report point 3: a premerge queued behind snapshots:update
 * failed in its first second for a missing journal entry, with main moved meanwhile): the checks that cost nothing,
 * before anything queues, each a refusal to fix first: uncommitted changes, a missing journal entry, main's code or
 * snapshot commits the branch lacks, and the for-the-lead files that no longer apply.
 */
export function preflightProblems(base: string, o: { readonly dirty?: string | undefined; readonly changed: readonly string[]; readonly moved?: string | undefined; readonly stale: readonly string[]; readonly journalStale?: boolean; readonly testClashes?: readonly number[] }): string[] {
  return [
    ...(o.dirty ? [`the tree has uncommitted changes (${o.dirty.split("\n").slice(1).map((l) => l.trim()).filter(Boolean).slice(0, 6).join(", ")}): commit them first (premerge refuses a dirty tree)`] : []),
    ...(missingJournal(o.changed) ? [`the branch changes code, kits or examples but adds no journal entry since its merge base with ${base}: npm run journal:new -- "Title", then npm run journal, and commit`] : []),
    // Round 70 (the round-68-unaided report point 2): a merge of main that brings another agent's entry leaves it stale.
    ...(o.journalStale ? ["docs/journal.md or the journal's index is out of date (node scripts/journal.ts --check fails; a merge of main that brought another entry leaves it so): npm run journal, and commit"] : []),
    ...(o.moved ? [o.moved.replace(/^premerge: /, "")] : []),
    ...o.stale,
    // Round 70 (the round-68-friction-tools report point 2, agent F's note in D's file): two agents' in-game tests of one number.
    ...(o.testClashes ?? []).map((n) => `in-game test ${n} is added both here and on ${base} (or twice in docs/in-game-tests.md): before merging ${base}, node scripts/check-links.ts --renumber-test ${n} <a free number>; inside the merge, add --side ours|theirs`),
  ];
}

/**
 * --preflight's problems for this tree against `base` (preflightProblems over git's answers). `counts(path)` false: an
 * uncommitted path that doesn't count (snapshots:update's own outputs). Also imported by scripts/snapshots.ts (round
 * 66, the round-64-measure-identity-friction report point 1: a snapshots:update ran an hour before a premerge that
 * refused the branch in its first second for a missing journal entry).
 */
export function preflight(base = "main", counts: (path: string) => boolean = () => true): string[] {
  const mergeBase = git(["merge-base", base, "HEAD"]).trim();
  const journalStale = spawnSync("node", ["scripts/journal.ts", "--check"], { cwd: ROOT, encoding: "utf8" }).status !== 0;
  return preflightProblems(base, { dirty: dirtyTree(counts), changed: git(["diff", "--name-only", mergeBase, "HEAD"]).split("\n").filter(Boolean), moved: mainMovedLine("premerge", mainMoved(ROOT, base), base), stale: staleProposals(), journalStale, testClashes: testNumberClashes("HEAD", base, ROOT) });
}

/** The preconditions, the steps and the accuracy compare: premerge's exit status. */
async function premerge(base: string, keepGoing: boolean, run: Runner, reuse: boolean, budget: Budget, onKill: (cleanup: () => void) => void, stopIfMainMoved = false): Promise<number> {
  const fail = (message: string) => {
    process.stderr.write(message + "\n");
    return 1;
  };
  // Round 64 (the round-63-gilberta-camille report point 3): main's code or snapshot commits the branch lacks.
  const start = stopForMain("premerge", "start", mainMoved(ROOT, base), stopIfMainMoved, base);
  if (start.say) process.stderr.write(`${start.say}\n`);
  if (start.stop) {
    process.stderr.write(`${start.why}\n`);
    return PARTIAL;
  }
  const dirty = dirtyTree();
  if (dirty) return fail(dirty);
  if ((await run(["node", "scripts/setup-worktree.ts"])) !== 0) return fail("premerge: scripts/setup-worktree.ts failed");
  if (mainCheckoutOf(ROOT) !== null) {
    let linked: string | undefined;
    try {
      linked = realpathSync(join(ROOT, "node_modules", "@efsim", "engine"));
    } catch {
      linked = undefined;
    }
    if (linked !== realpathSync(join(ROOT, "packages", "engine"))) return fail("premerge: a worktree without its own packages linked, even after scripts/setup-worktree.ts");
  }
  const mergeBase = git(["merge-base", base, "HEAD"]).trim();
  if (missingJournal(git(["diff", "--name-only", mergeBase, "HEAD"]).split("\n").filter(Boolean))) {
    return fail('premerge: the branch changes code, kits or examples but adds no journal entry (npm run journal:new -- "Title")');
  }
  const status = await runSteps(STEPS, keepGoing, run, reuse, budget, onKill, { stopIfMainMoved });
  // The branch's accuracy change (docs/accuracy.md, from the verdict snapshots) for the reviewer.
  await run(["node", "scripts/accuracy.ts", "--compare", mergeBase]);
  // Which team pages the branch leaves behind: for whoever fills them, no verdict.
  await run(["node", "scripts/team-pages.ts", "--check"]);
  if (status === PARTIAL) {
    process.stderr.write("premerge: not finished: the budget stopped a suite before it ran (the table above); run it again, what passed is reused\n");
    return PARTIAL;
  }
  if (status !== 0) return fail("premerge: not ready: a step failed (the table above)");
  process.stdout.write(`premerge: ready to merge into ${base}\n`);
  return 0;
}

/**
 * Whether a run stops for main's code or snapshot commits the branch lacks (round 71, the round-70-unaided-views report
 * point 2: a branch's final snapshots:update waited 40 minutes and ran 5 while main moved, and counted for nothing):
 * `--stop-if-main-moved` on, `--no-stop-if-main-moved` off, else on in a linked worktree (a branch's runs) and off in
 * the main checkout (the lead's runs on main). Read by premerge and snapshots:update; `argv` with both flags taken out.
 */
export function stopsForMain(argv: readonly string[], inWorktree = mainCheckoutOf(ROOT) !== null): { readonly stop: boolean; readonly argv: string[] } {
  const on = argv.includes("--stop-if-main-moved");
  const off = argv.includes("--no-stop-if-main-moved");
  if (on && off) throw new Error("--stop-if-main-moved and --no-stop-if-main-moved: one or the other");
  return { stop: on || (!off && inWorktree), argv: argv.filter((a) => a !== "--stop-if-main-moved" && a !== "--no-stop-if-main-moved") };
}

async function main(argv: string[]): Promise<number> {
  const start = performance.now();
  // A snapshot entry the file lacks (a new kit's) fails in premerge's suites, a note elsewhere (tests/snapshot.ts
  // STRICT; round 71, the batch-6-mimino report point 5). Set here, not at the module's top: a test importing this
  // module would turn it on for the files after it in its worker.
  process.env["EFSIM_SNAPSHOTS_STRICT"] = "1";
  const keepGoing = argv.includes("--keep-going");
  const reuse = !argv.includes("--no-reuse");
  const stops = stopsForMain(argv);
  const stopIfMainMoved = stops.stop;
  argv = stops.argv;
  if (argv.includes("--preflight")) {
    const base = argv.find((a) => !a.startsWith("--")) ?? "main";
    const problems = preflight(base);
    for (const p of problems) process.stdout.write(`premerge --preflight: FIX FIRST: ${p}\n`);
    process.stdout.write(problems.length ? `premerge --preflight: ${problems.length} thing(s) to fix before premerge or snapshots:update queue\n` : "premerge --preflight: nothing to fix first (clean tree, journal entry, main merged, for-the-lead files apply)\n");
    // Whether snapshots:update is due (round 72, the round-71-versions-casts-leadfiles report point 3): a kept measure
    // of HEAD's code against the snapshots' log verdicts; said, never a problem.
    const { snapshotsNeed } = await import("./answer-cache.ts");
    process.stdout.write(`premerge --preflight: ${snapshotsNeed("HEAD").line}\n`);
    process.stdout.write(`${doneLine("premerge-preflight", problems.length ? "fail" : "pass")}\n`);
    return problems.length ? 1 : 0;
  }
  const b = argv.indexOf("--budget");
  const budgetMin = b >= 0 ? Number(argv[b + 1]) : BUDGET_MIN;
  if (!(budgetMin > 0)) throw new Error("--budget takes a number of minutes");
  const budget: Budget = { start, ms: budgetMin * 60_000 };
  const rest = b >= 0 ? [...argv.slice(0, b), ...argv.slice(b + 2)] : argv;
  const i = rest.indexOf("--only");
  if (i >= 0) {
    const only = new Set((rest[i + 1] ?? "").split(","));
    const steps = STEPS.filter((s) => only.has(s.name));
    if (steps.length !== only.size) throw new Error(`--only takes steps from: ${STEPS.map((s) => s.name).join(", ")}`);
    return doneJob("premerge-only", argv.join(" "), (run, onKill) => runSteps(steps, keepGoing, run, reuse, budget, onKill, { beforeSnapshots: true }));
  }
  const positional = rest.filter((a) => !a.startsWith("--"));
  const unknown = rest.filter((a) => a.startsWith("--") && a !== "--keep-going" && a !== "--no-reuse");
  if (unknown.length || positional.length > 1) {
    process.stderr.write("usage: node scripts/premerge.ts [base] [--keep-going] [--no-reuse] [--budget <min>] [--stop-if-main-moved | --no-stop-if-main-moved] | --only step,step [--keep-going] [--no-reuse] [--budget <min>] | --preflight [base]\n");
    return 2;
  }
  const base = positional[0] ?? "main";
  return doneJob("premerge", `against ${base}`, (run, onKill) => premerge(base, keepGoing, run, reuse, budget, onKill, stopIfMainMoved));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  // The command's alone (round 72, the round-71-guard-registries report point 4: set at the module's top, they reached
  // every importer: lint:changed's and smoke's vitest runs kept their times as premerge's, and a test worker importing
  // this file set them for the files after it; tests/script-side-effects.test.ts).
  // The progress reporter's `EFSIM-DONE vitest …` line stays out of premerge's output: its last EFSIM-DONE line is its own.
  process.env["EFSIM_PROGRESS_DONE"] = "0";
  // Its runs' file and test times kept for scripts/test-times.ts (round 57: the suites' time reviewed periodically).
  process.env["EFSIM_TEST_TIMES"] ??= "premerge";
  void main(process.argv.slice(2)).then((c) => (process.exitCode = c));
}
