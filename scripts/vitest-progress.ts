// A vitest reporter that prints one line per finished test file, at once: `[12/83] pass tests/x.test.ts 4.2 s (load
// 2.1)`. When its output isn't a terminal, vitest's own reporters show little until the end, so a background run
// (premerge, scripts/snapshots.ts, a long `npx vitest run > scratch/x.txt`) looked stalled for minutes; with this, a
// file that waits shows as one. Use it beside the default reporter, which still prints the failures' diffs and the
// summary:
//
//   npx vitest run --reporter=default --reporter=./scripts/vitest-progress.ts > scratch/x.txt
//
// premerge and snapshots.ts add it themselves when their output isn't a terminal.
//
// Round 44 (the round-42-tools report point 3: a related run with this reporter alone printed three `FAIL <file>`
// lines, no test name, no message and no end line, and the Monitor waiting on vitest's summary expired after 30
// minutes): a FAIL line is followed by each failed test's full name and its error's first line (`  ✗ <name>: <line>`,
// a file's own error as `  ✗ (file): <line>`), and the run ends with `EFSIM-DONE vitest pass|fail <passed>/<files>`
// (`interrupted` for a run stopped short), so a background run is waited on like every other long job:
//
//   until grep -q '^EFSIM-DONE vitest ' scratch/x.txt; do sleep 15; done
//
// Round 50 (the round-49-missed-hits report point 4: three load timeouts in a 13-file related run read as failures of
// the change): a file whose only failures are timeouts ("Test timed out", "Hook timed out", premerge's TIMEOUT) prints
// `TIMEOUT` instead of `FAIL`, and the done line counts them apart with the command that re-runs them alone:
// `EFSIM-DONE vitest fail 11/13 (2 timed out, no other failure: re-run alone: npx vitest run --testTimeout=300000 a b)`.
// Round 56 (the round-54-tools report point 2: the printed re-run kept the 60 s timeout, and two files timed out again
// alone at load 8–10): the re-run command takes a 300 s timeout (premerge's and smoke's re-runs do too), and the logs
// suite's config for a tests/slow/ file. Round 73 (the round-72-lint-guard report point 1): with a 300 s hook timeout,
// and EFSIM_TEST_TIMEOUT=300000, which lifts a test's own timeout argument (tests/helpers/timeout.ts testTimeout) too:
// RERUN_ARGS and RERUN_ENV, which those re-runs read.
//
// A wrapper whose own EFSIM-DONE line ends its output (premerge, snapshots, smoke, verify-at) runs vitest with
// EFSIM_PROGRESS_DONE=0: no vitest line then, so its output's last EFSIM-DONE line stays its own (runstate.ts reads it).
//
// Round 57 (the suites' time, the owner 2026-12-07): with EFSIM_TEST_TIMES set (a label: premerge sets `premerge`), a
// finished run appends its file and test times to efsim-test-times.jsonl beside the test lock (timesRecord), which
// scripts/test-times.ts reads for the slowest files; a hold-out log's test is never named there, only summed.
//
// Round 58 (the round-56-tests-lock report point 2: which test to move to tests/slow/ was read off a JSON report by
// hand): a file over SLOW_FILE_S (CLAUDE.md's ~40 s split limit) names its slowest test on its line,
// `… 185.3 s (at …); slowest: "<full name>" 30.2 s` (a hold-out log's test as "a hold-out log's test").
//
// Round 66 (the round-65-test-time report point 5: each suites' time review wrote its own scratch reporter for the
// per-file table): with EFSIM_TEST_DIAG=<an absolute file>, each finished file appends one JSON line there
// (test-times.ts DiagRecord: its collect, setup, prepare and tests seconds, its test count, its worker, the heap with
// `--logHeapUsage`, the load), which `node scripts/test-times.ts --diag <file> [--against <other>]` tabulates:
//
//   EFSIM_TEST_DIAG=$PWD/scratch/diag-a.jsonl npx vitest run --logHeapUsage --reporter=./scripts/vitest-progress.ts
//
// Round 110 (a review of the round: premerge, smoke and lint:changed each guessed from vitest's JSON report, which
// shows neither an unhandled error nor a describe hook's): with EFSIM_RUN_RECORD=<an absolute file>, the run appends
// what happened there, a line per file as it finishes and one at its end, and those three and merge.ts read it with
// readRun alone. A killed run leaves the lines of the files it finished (round 71, the round-70-measure-records report
// point 2: premerge takes their passes, premerge.ts takePartial).

import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { loadavg } from "node:os";
import type { Reporter, TestModule, TestRunEndReason, TestSpecification, Vitest } from "vitest/node";
import { timesFile, type DiagRecord, type TimesRecord } from "./test-times.ts";

/** The first line of an error's message, at most 300 characters. */
const firstLine = (e: { readonly message?: string } | undefined) => (e?.message ?? "(no message)").split("\n").find((l) => l.trim())?.slice(0, 300) ?? "(no message)";

/**
 * What failed in a file, each error by what it failed and its first line: the file's own (an import, a hook outside any
 * describe), its describes' hooks' (a beforeAll that throws or times out fails no test of its own), its tests'.
 */
function failures(module: Pick<TestModule, "children" | "errors">): { readonly what: string; readonly message: string }[] {
  const of = (what: string, errors: readonly ({ readonly message?: string } | undefined)[]) => errors.map((e) => ({ what, message: firstLine(e) }));
  return [
    ...of("(file)", module.errors()),
    ...[...module.children.allSuites()].flatMap((s) => of(`${s.fullName} (a hook)`, s.errors())),
    ...[...module.children.allTests("failed")].flatMap((t) => of(t.fullName, t.result().errors?.length ? (t.result().errors ?? []) : [undefined])),
  ];
}

/** A failed file's lines under its FAIL line (failures). */
export const failureLines = (module: Pick<TestModule, "children" | "errors">): string[] => failures(module).map((f) => `  ✗ ${f.what}: ${f.message}`);

/** A timeout's message. */
const TIMEOUT = /\b(Test|Hook) timed out in \d+ms/;

/** Whether a failed file's only failures are timeouts. */
export function timedOutOnly(module: Pick<TestModule, "children" | "errors" | "state">): boolean {
  const failed = module.state() === "failed" ? failures(module) : [];
  return failed.length > 0 && failed.every((f) => TIMEOUT.test(f.message));
}

/**
 * A line of a run's record (EFSIM_RUN_RECORD): a finished file's, or the run's last (`ended`). `unhandled`: every error
 * so far, not the new ones alone: another run of the tree may delete the record between two lines.
 */
interface RunLine {
  readonly at: number;
  readonly file?: string;
  readonly state?: "passed" | "failed" | "timeout" | "other";
  readonly failing?: readonly Failing[];
  readonly ended?: boolean;
  readonly unhandled: readonly string[];
}

/** A failure: `<file> > <the test's full name, "<describe> (a hook)" or "(file)">` (or a file alone), and its error's first line. */
export interface Failing {
  readonly what: string;
  readonly error?: string;
}

/** A failure as it is printed. */
export const failingWords = ({ what, error }: Failing): string => (error === undefined ? what : `${what}: ${error}`);

/** What happened in a vitest run, by its record (readRun); files by their repository-relative paths. */
export interface RunRecord {
  /** The run came to its end: neither killed nor interrupted. */
  readonly ended: boolean;
  /** The errors no test caught (a rejection left alone, a killed worker), which fail the run and name no file. */
  readonly unhandled: readonly string[];
  /** The files that ran and passed; none where an error was unhandled, since any of them may have thrown it. */
  readonly passed: readonly string[];
  readonly failed: readonly string[];
  readonly failing: readonly Failing[];
  /** The files to run again alone: those that timed out, where nothing else went wrong. */
  readonly timedOut: readonly string[];
}

/** Reads a run's record, its lines before `since` (ms) left out; a missing file is a run that never ended. */
export function readRun(path: string, since = 0): RunRecord {
  const files = new Map<string, RunLine>();
  const errors = new Set<string>();
  let ended = false;
  for (const text of existsSync(path) ? readFileSync(path, "utf8").split("\n") : []) {
    let line: RunLine;
    try {
      line = JSON.parse(text) as RunLine;
    } catch {
      continue; // the end of the file, or a line cut by a kill
    }
    if (line.at < since) continue;
    for (const e of line.unhandled) errors.add(e);
    if (line.file) files.set(line.file, line);
    else ended = line.ended === true;
  }
  const unhandled = [...errors];
  const of = (...states: RunLine["state"][]) => [...files].filter(([, l]) => states.includes(l.state)).map(([f]) => f);
  const failed = of("failed", "timeout");
  const timedOut = of("timeout");
  return { ended, unhandled, passed: unhandled.length ? [] : of("passed"), failed, failing: failed.flatMap((f) => files.get(f)?.failing ?? []), timedOut: ended && !unhandled.length && timedOut.length === failed.length ? timedOut : [] };
}

/**
 * The run's last line: `EFSIM-DONE vitest pass|fail|interrupted <passed>/<files>`, and with files that only timed out
 * (`timedOut`, their ids) how many and the command that re-runs them alone, and whether anything else failed.
 */
export function vitestDoneLine(modules: readonly Pick<TestModule, "state">[], reason: TestRunEndReason, unhandled: number, timedOut: readonly string[] = []): string {
  const passed = modules.filter((m) => m.state() === "passed" || m.state() === "skipped").length;
  const verdict = reason === "interrupted" ? "interrupted" : reason === "passed" && unhandled === 0 && passed === modules.length ? "pass" : "fail";
  const failed = modules.filter((m) => m.state() === "failed").length;
  const other = failed - timedOut.length + unhandled;
  const note = timedOut.length ? ` (${timedOut.length} timed out, ${other ? `${other} other failure(s)` : "no other failure"}: re-run alone: ${rerunCommand(timedOut)})` : "";
  return `EFSIM-DONE vitest ${verdict} ${passed}/${modules.length}${note}`;
}

/** The timeout of the re-run alone of files that only timed out (ms): premerge's, smoke's and lint:changed's, and rerunCommand's. */
export const RERUN_TIMEOUT_MS = 300_000;

/** The re-run's vitest options: every test's and every hook's default timeout (a hook's is 10 s otherwise). */
export const RERUN_ARGS: readonly string[] = [`--testTimeout=${RERUN_TIMEOUT_MS}`, `--hookTimeout=${RERUN_TIMEOUT_MS}`];

/**
 * The re-run's environment (round 73, the round-72-lint-guard report point 1: vitest's per-test argument wins over
 * `--testTimeout`, so a test with a timeout of its own timed out again on the re-run): a test's own timeout,
 * tests/helpers/timeout.ts testTimeout, is lifted to the same.
 */
export const RERUN_ENV: Readonly<Record<string, string>> = { EFSIM_TEST_TIMEOUT: String(RERUN_TIMEOUT_MS) };

/** The command that re-runs timed-out files alone: a 300 s timeout, and the logs suite's config for tests/slow/ files. */
export function rerunCommand(files: readonly string[]): string {
  const env = Object.entries(RERUN_ENV).map(([k, v]) => `${k}=${v} `).join("");
  return `${env}npx vitest run ${files.some((f) => f.startsWith("tests/slow/")) ? "--config vitest.logs.config.ts " : ""}${RERUN_ARGS.join(" ")} ${files.join(" ")}`;
}

/** A file's time as its progress line prints it: collect, setup, prepare and its tests (seconds). */
const moduleSeconds = (m: Pick<TestModule, "diagnostic">) => {
  const d = m.diagnostic();
  return (d.duration + d.collectDuration + d.setupDuration + d.prepareDuration) / 1000;
};

/** A test of a hold-out log (tests/slow/pending.ts testTitle): never named in a record, only summed. */
const HOLDOUT_TEST = /(^| > )hold-out log \d+( > |$)/;

/** A file's time past which its progress line names its slowest test (seconds: CLAUDE.md's ~40 s split limit). */
export const SLOW_FILE_S = 40;

/** A file's slowest test as its progress line names it (`; slowest: "<name>" 30.2 s`), or "" under SLOW_FILE_S or without tests. */
export function slowestNote(module: Pick<TestModule, "diagnostic" | "children">): string {
  if (moduleSeconds(module) <= SLOW_FILE_S) return "";
  let best: { name: string; s: number } | undefined;
  for (const t of module.children.allTests()) {
    const s = (t.diagnostic()?.duration ?? 0) / 1000;
    if (!best || s > best.s) best = { name: HOLDOUT_TEST.test(t.fullName) ? "a hold-out log's test" : `"${t.fullName}"`, s };
  }
  return best ? `; slowest: ${best.name} ${best.s.toFixed(1)} s` : "";
}

/**
 * A run's file and test times for scripts/test-times.ts (round 57): every file's time, the tests of a second or more
 * (`<file> > <full name>`), the hold-out logs' tests as one entry (their sum and count, never one by one), and the
 * suite: "logs" when every file is under tests/slow/.
 */
export function timesRecord(modules: readonly Pick<TestModule, "diagnostic" | "relativeModuleId" | "children">[], label: string, wallMs: number, at: number): TimesRecord {
  const files = modules.map((m) => [m.relativeModuleId, Math.round(moduleSeconds(m) * 10) / 10] as const);
  const tests: (readonly [string, number])[] = [];
  let held = 0;
  let heldN = 0;
  for (const m of modules) {
    for (const t of m.children.allTests()) {
      const s = (t.diagnostic()?.duration ?? 0) / 1000;
      if (HOLDOUT_TEST.test(t.fullName)) {
        held += s;
        heldN++;
      } else if (s >= 1) tests.push([`${m.relativeModuleId} > ${t.fullName}`, Math.round(s * 10) / 10]);
    }
  }
  if (heldN) tests.push([`(the hold-out logs' ${heldN} tests, summed)`, Math.round(held * 10) / 10]);
  const suite = modules.length && modules.every((m) => m.relativeModuleId.startsWith("tests/slow/")) ? "logs" : "test";
  return { at, label, suite, wallMs: Math.round(wallMs), files, tests };
}

/** A finished file's DiagRecord (EFSIM_TEST_DIAG): its diagnostic in seconds, its tests, its worker and the load. */
export function diagRecord(module: Pick<TestModule, "diagnostic" | "relativeModuleId" | "children" | "state">, load: number, at: number): DiagRecord {
  const d = module.diagnostic();
  const s = (ms: number) => Math.round(ms) / 1000;
  const tests = [...module.children.allTests()];
  return {
    file: module.relativeModuleId,
    state: module.state(),
    tests: tests.length,
    passed: tests.filter((t) => t.result().state === "passed").length,
    collect: s(d.collectDuration),
    setup: s(d.setupDuration),
    prepare: s(d.prepareDuration),
    environment: s(d.environmentSetupDuration),
    duration: s(d.duration),
    seconds: Math.round(moduleSeconds(module) * 1000) / 1000,
    ...(d.heap !== undefined ? { heap: Math.round(d.heap / 1e5) / 10 } : {}),
    worker: d.workerId,
    slot: d.concurrencyId,
    run: process.pid,
    load: Math.round(load * 10) / 10,
    at,
  };
}

/** Appends a record to efsim-test-times.jsonl beside the test lock (scripts/test-times.ts timesFile); only a statistic. */
function keepTimes(record: TimesRecord): void {
  try {
    const file = timesFile();
    if (file) appendFileSync(file, JSON.stringify(record) + "\n");
  } catch {
    // only for the review's statistics
  }
}

export default class ProgressReporter implements Reporter {
  private total = 0;
  private done = 0;
  private readonly start = performance.now();
  private vitest: Vitest | undefined;

  private readonly record = process.env["EFSIM_RUN_RECORD"];

  constructor() {
    // This run's alone: a vitest a test starts (tests/vitest-progress.test.ts) would write its files there too.
    delete process.env["EFSIM_RUN_RECORD"];
  }

  onInit(vitest: Vitest): void {
    this.vitest = vitest;
  }

  /** Appends a line to the run's record; a record that can't be written reads as a run that never ended. */
  private note(line: Omit<RunLine, "at" | "unhandled">): void {
    if (!this.record) return;
    const unhandled = (this.vitest?.state.getUnhandledErrors() ?? []).map((e) => firstLine(e as { message?: string }));
    appendFileSync(this.record, `${JSON.stringify({ at: Date.now(), ...line, unhandled } satisfies RunLine)}\n`);
  }

  onTestRunStart(specifications: readonly TestSpecification[]): void {
    this.total = specifications.length;
    this.done = 0;
  }

  onTestModuleEnd(module: TestModule): void {
    this.done++;
    const seconds = moduleSeconds(module);
    const state = module.state();
    const timedOut = timedOutOnly(module);
    const verdict = state === "passed" ? "pass" : state === "failed" ? (timedOut ? "TIMEOUT" : "FAIL") : state;
    const elapsed = ((performance.now() - this.start) / 1000).toFixed(0);
    const lines = [`[${this.done}/${this.total || "?"}] ${verdict} ${module.relativeModuleId} ${seconds.toFixed(1)} s (at ${elapsed} s, load ${loadavg()[0]?.toFixed(1)})${slowestNote(module)}`, ...(state === "failed" ? failureLines(module) : [])];
    process.stdout.write(`${lines.join("\n")}\n`);
    const file = module.relativeModuleId;
    const failed = failures(module).map((f): Failing => ({ what: `${file} > ${f.what}`, error: f.message }));
    if (state === "failed") this.note({ file, state: timedOut ? "timeout" : "failed", failing: failed.length ? [...new Map(failed.map((f) => [failingWords(f), f])).values()] : [{ what: `${file} > (file)` }] });
    // A test without a result (its worker gone) leaves its file unfinished, whatever its state.
    else this.note({ file, state: state === "passed" && ![...module.children.allTests()].some((t) => t.result().state === "pending") ? "passed" : "other" });
    const diag = process.env["EFSIM_TEST_DIAG"];
    if (diag) {
      try {
        appendFileSync(diag, JSON.stringify(diagRecord(module, loadavg()[0] ?? 0, Date.now())) + "\n");
      } catch {
        // only for the review's table
      }
    }
  }

  onTestRunEnd(modules: readonly TestModule[], unhandledErrors: readonly unknown[], reason: TestRunEndReason): void {
    const label = process.env["EFSIM_TEST_TIMES"];
    if (label && reason !== "interrupted") keepTimes(timesRecord(modules, label, performance.now() - this.start, Date.now()));
    this.note({ ended: reason !== "interrupted" });
    if (process.env["EFSIM_PROGRESS_DONE"] === "0") return;
    for (const e of unhandledErrors) process.stdout.write(`  ✗ (unhandled): ${firstLine(e as { message?: string })}\n`);
    process.stdout.write(`${vitestDoneLine(modules, reason, unhandledErrors.length, modules.filter(timedOutOnly).map((m) => m.relativeModuleId))}\n`);
  }
}
