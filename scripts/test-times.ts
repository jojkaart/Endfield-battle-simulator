// The test suites' time over the days (round 57, the owner 2026-12-07: test time balloons unless it is reviewed now
// and then; premerge's default suite went from a median of ~3 min to 16 min in three weeks, the logs suite 7 → 13 min
// in a week, while the files were only split when one timed out). It prints, per suite (test: `npm test`, logs: `npm
// run test:logs`):
//   - the median whole run per day: premerge's whole-suite runs, from the test lock's history before round 56
//     (`premerge:vitest`, `premerge:vitest logs`) and premerge's own step runs since (efsim-premerge-steps.jsonl: one
//     row per vitest run premerge started, since round 58 with its commit, whether it passed and its timeouts; a run
//     that failed for another reason is left out, premerge.ts StepRun);
//   - the slowest files and single tests, each file's latest time in a premerge run (efsim-test-times.jsonl beside the
//     lock: scripts/vitest-progress.ts writes a run's file and test times there when EFSIM_TEST_TIMES names the run,
//     as premerge does). A hold-out log's test is never named: the pending shards' hold-out tests are one line, their
//     sum and count;
//   - the last review (docs/test-times.json: its date and each suite's median then) against the median of each
//     suite's last RECENT_RUNS whole runs, and a flag when one grew by a quarter (GROWTH) or more: time for the next
//     review (CLAUDE.md "Tests:"). premerge prints that flag line when it fires (reviewFlag).
// The times are premerge's, under whatever load the machine had: read a trend over days, not one run; a file's time
// against the others of the same run.
//
// Usage: node scripts/test-times.ts [--days n] [--top n]   the table (14 days, the 15 slowest files and tests a suite)
//        node scripts/test-times.ts --flag                 the flag line alone (nothing when no suite grew)
//        node scripts/test-times.ts --replays <file> [--top n]   where a run's replays went (round 58, the
//                                                          round-57-test-time report point 2): the lines a run under
//                                                          EFSIM_REPLAY_LOG=<file> wrote (packages/logs replaymemo.ts),
//                                                          per test file its calls, the replays made, the repeats (made
//                                                          again in the same worker: the memo off, evicted or not
//                                                          memoizable) and their seconds; then the fixtures by seconds,
//                                                          the hold-outs one summed line, never an id; and (round 65)
//                                                          two sums by fixture alone: a logBuffReplay made again in the
//                                                          same worker (a re-made placement's id hides it above) and a
//                                                          first replay made in more than one worker
//        node scripts/test-times.ts --reviewed [--minutes test=<m>,logs=<m>] [--note <text>]   a review done: today's
//                                                          date and each suite's current median (or the minutes
//                                                          given: a review that cut the suites, its runs after the
//                                                          cut) into docs/test-times.json (commit it)
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { printHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export type Suite = "test" | "logs";
export const SUITES: readonly Suite[] = ["test", "logs"];

/** How many of a suite's latest whole runs its current median reads. */
export const RECENT_RUNS = 5;
/** The growth since the last review that flags a suite (a quarter). */
export const GROWTH = 1.25;
/** The review file (docs/test-times.json). */
export const REVIEW_FILE = join(ROOT, "docs", "test-times.json");

/** One whole run of a suite in premerge: its run time and when it ended or started (ms since the epoch). */
export interface SuiteRun {
  readonly suite: Suite;
  readonly ms: number;
  readonly at: number;
}

/** The lock history's keys of premerge's whole-suite runs before round 56 (each suite took the lock on its own). */
const HISTORY_KEYS: Readonly<Record<string, Suite>> = { "premerge:vitest": "test", "premerge:vitest logs": "logs" };

/**
 * The whole-suite runs of the lock history's rows before round 56 (those with a time) and of premerge's step runs
 * (files "all"). Since round 58 a step row says whether it passed (premerge.ts StepRun: the round-57-test-time report
 * point 4): a run that failed for something other than timeouts (a crash, a failing test that ends a file early) isn't
 * a suite's time and is left out, and a timeout re-run's row is never a whole run; the rows before that carry no `ok`
 * and count as they are. The lock history's premerge rows since round 56 (`premerge:suites …`, both suites in one
 * duration) are never read: the queue's record, not a suite's.
 */
export function suiteRuns(history: readonly { readonly key: string; readonly ms: number; readonly at?: number }[], steps: readonly { readonly step: string; readonly files: "all" | number; readonly ms: number; readonly at: number; readonly ok?: boolean; readonly timeouts?: number; readonly rerun?: true }[]): SuiteRun[] {
  const out: SuiteRun[] = [];
  for (const h of history) {
    const suite = HISTORY_KEYS[h.key];
    if (suite && h.at !== undefined) out.push({ suite, ms: h.ms, at: h.at });
  }
  for (const s of steps) {
    if (s.files !== "all" || s.rerun || (s.step !== "test" && s.step !== "logs")) continue;
    if (s.ok === false && !s.timeouts) continue;
    out.push({ suite: s.step, ms: s.ms, at: s.at });
  }
  return out.sort((a, b) => a.at - b.at);
}

export function median(xs: readonly number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? (s[m] as number) : ((s[m - 1] as number) + (s[m] as number)) / 2;
}

/** Each day's (UTC) median whole run of a suite, oldest first. */
export function dailyMedians(runs: readonly SuiteRun[], suite: Suite): { readonly day: string; readonly n: number; readonly ms: number }[] {
  const by = new Map<string, number[]>();
  for (const r of runs) if (r.suite === suite) by.set(day(r.at), [...(by.get(day(r.at)) ?? []), r.ms]);
  return [...by].sort(([a], [b]) => a.localeCompare(b)).map(([d, ms]) => ({ day: d, n: ms.length, ms: median(ms) }));
}

const day = (at: number) => new Date(at).toISOString().slice(0, 10);

/** A suite's current median: of its last RECENT_RUNS whole runs; undefined without one. */
export function currentMs(runs: readonly SuiteRun[], suite: Suite, n = RECENT_RUNS): number | undefined {
  const last = runs.filter((r) => r.suite === suite).slice(-n);
  return last.length ? median(last.map((r) => r.ms)) : undefined;
}

/** The last review: its date (and time, ms since the epoch) and each suite's median whole run then (minutes). */
export interface Review {
  readonly reviewed: string;
  readonly at?: number;
  readonly medianMinutes: Readonly<Partial<Record<Suite, number>>>;
  readonly note?: string;
}

export function readReview(file = REVIEW_FILE): Review | undefined {
  if (!existsSync(file)) return undefined;
  try {
    return JSON.parse(readFileSync(file, "utf8")) as Review;
  } catch {
    return undefined;
  }
}

const min = (ms: number) => `${(ms / 60_000).toFixed(1)} min`;

/**
 * The flag line when a suite's current median grew by GROWTH or more since the last review, else "": the suites that
 * grew, by how much, and what to do. Only the runs after the review count, and only once RECENT_RUNS of them are in (a
 * review that cut the suites isn't flagged by the runs before it).
 */
export function reviewFlag(runs: readonly SuiteRun[], review: Review | undefined): string {
  if (!review) return "";
  const since = review.at ?? Date.parse(`${review.reviewed}T00:00:00Z`);
  const after = runs.filter((r) => r.at > since);
  const grown = SUITES.flatMap((s) => {
    if (after.filter((r) => r.suite === s).length < RECENT_RUNS) return [];
    const now = currentMs(after, s);
    const then = review.medianMinutes[s];
    if (now === undefined || then === undefined || now < then * 60_000 * GROWTH) return [];
    return [`${s} ${min(now)} (its last ${RECENT_RUNS} whole runs' median) against ${then.toFixed(1)} min, +${Math.round((now / (then * 60_000) - 1) * 100)}%`];
  });
  if (!grown.length) return "";
  return `test-times: the suites' time grew by a quarter or more since the last review (${review.reviewed}): ${grown.join("; ")}: time for a review (node scripts/test-times.ts; CLAUDE.md "Tests:"; docs/design/tests.md "The suites' time")`;
}

/** One run's file and test times (scripts/vitest-progress.ts writes it when EFSIM_TEST_TIMES names the run). */
export interface TimesRecord {
  readonly at: number;
  /** EFSIM_TEST_TIMES: who ran it (premerge). */
  readonly label: string;
  readonly suite: Suite;
  readonly wallMs: number;
  /** [file, seconds]: each file's time (collect, setup and tests), as the progress line prints it. */
  readonly files: readonly (readonly [string, number])[];
  /** [file > test, seconds]: the tests of a second or more; the hold-out logs' tests as one entry, summed. */
  readonly tests: readonly (readonly [string, number])[];
}

/** The records file beside the test lock (every worktree's), or undefined outside git. */
export function timesFile(root = ROOT): string | undefined {
  const r = spawnSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: root, encoding: "utf8" });
  return r.status === 0 ? join(r.stdout.trim(), "efsim-test-times.jsonl") : undefined;
}

export function readTimes(file: string | undefined): TimesRecord[] {
  if (!file || !existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .flatMap((l) => {
      try {
        return [JSON.parse(l) as TimesRecord];
      } catch {
        return [];
      }
    })
    .slice(-300);
}

/** Each file's (or test's) latest time in a suite's premerge records, the slowest first. */
export function latestTimes(records: readonly TimesRecord[], suite: Suite, what: "files" | "tests"): { readonly name: string; readonly s: number; readonly at: number }[] {
  const latest = new Map<string, { s: number; at: number }>();
  for (const r of records) if (r.suite === suite && r.label === "premerge") for (const [name, s] of r[what]) latest.set(name, { s, at: r.at });
  return [...latest].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.s - a.s);
}

/** The report: per suite, the daily medians, the current median against the review, the slowest files and tests. */
export function report(runs: readonly SuiteRun[], records: readonly TimesRecord[], review: Review | undefined, opts: { readonly days: number; readonly top: number; readonly now?: number }): string {
  const out: string[] = [];
  const since = day((opts.now ?? Date.now()) - opts.days * 86_400_000);
  for (const s of SUITES) {
    out.push(`${s === "test" ? "npm test (the default suite)" : "npm run test:logs (tests/slow/)"}: premerge's whole runs, median per day`);
    const days = dailyMedians(runs, s).filter((d) => d.day >= since);
    out.push(...(days.length ? days.map((d) => `  ${d.day}  ${min(d.ms).padStart(9)}  (${d.n} run${d.n === 1 ? "" : "s"})`) : ["  (no whole run recorded)"]));
    const now = currentMs(runs, s);
    const then = review?.medianMinutes[s];
    out.push(`  now ${now === undefined ? "?" : min(now)} (the last ${RECENT_RUNS} whole runs' median)${then === undefined ? "" : `; ${then.toFixed(1)} min at the review of ${review?.reviewed}${now === undefined ? "" : `, ${now >= then * 60_000 ? "+" : ""}${Math.round((now / (then * 60_000) - 1) * 100)}%`}`}`);
    for (const what of ["files", "tests"] as const) {
      const rows = latestTimes(records, s, what).slice(0, opts.top);
      if (!rows.length) continue;
      out.push(`  slowest ${what} (each one's latest premerge run):`);
      for (const r of rows) out.push(`    ${r.s.toFixed(1).padStart(6)} s  ${r.name}  (${day(r.at)})`);
    }
    out.push("");
  }
  if (!records.length) out.push(`no file times recorded yet (${timesFile() ?? "efsim-test-times.jsonl"}: premerge's runs write them, scripts/vitest-progress.ts)`);
  out.push(review ? `last review: ${review.reviewed}${review.note ? ` (${review.note})` : ""}` : "no review recorded (docs/test-times.json): `node scripts/test-times.ts --reviewed` after one");
  const flag = reviewFlag(runs, review);
  if (flag) out.push(flag);
  return out.join("\n");
}

/** Premerge's whole-suite runs: the lock history's (before round 56) and the step runs file's. */
export function allRuns(): SuiteRun[] {
  const file = timesFile();
  if (!file) return [];
  const dir = dirname(file);
  const lines = (f: string) => (existsSync(f) ? readFileSync(f, "utf8").split("\n").filter(Boolean).flatMap((l) => {
    try {
      return [JSON.parse(l) as never];
    } catch {
      return [];
    }
  }) : []);
  return suiteRuns(lines(join(dir, "efsim-tests.lock.history.jsonl")), lines(join(dir, "efsim-premerge-steps.jsonl")));
}

/** One EFSIM_REPLAY_LOG line (packages/logs replaymemo.ts ReplayLogLine; the fields read here). */
export interface ReplayCall {
  readonly pid: number;
  readonly file: string;
  readonly kind: string;
  readonly fixture: string;
  readonly parts: string;
  readonly outcome: "hit" | "miss" | "off";
  readonly ms: number;
}

/**
 * `--replays`' report: per test file (by the seconds of the replays it made) its calls, made (a miss or the memo off),
 * memo hits, repeats (a made call whose kind, fixture and readings that worker had made before) and seconds; then the
 * fixtures by seconds. A fixture in `holdouts` (or logged as "holdout") is never named: the hold-outs are one line, a sum.
 *
 * Round 65 (the suites' time): a logBuffReplay's parts name its placement by a per-process object id, so a replay made
 * again under a re-made placement (the memo had evicted the first) or in another worker is no repeat above: two more
 * sums, by fixture alone (any readings, an upper bound), say what those cost: a fixture's logBuffReplay made again in
 * the same worker, and its first replay made in more than one worker (all but the longest: what one worker per
 * fixture would have saved). Sums only: no fixture is named there.
 */
export function replaysReport(calls: readonly ReplayCall[], holdouts: ReadonlySet<string>, top = 25): string {
  const byFile = new Map<string, { calls: number; made: number; hits: number; repeats: number; repeatMs: number; ms: number }>();
  const byFixture = new Map<string, { made: number; ms: number }>();
  const seen = new Set<string>();
  let totalMs = 0;
  let repeatMs = 0;
  // logBuffReplay by fixture alone: made again in the same worker, and each worker's first replay of it.
  const replayedIn = new Set<string>();
  let againMs = 0;
  const firsts = new Map<string, number[]>();
  for (const c of calls) {
    const fixture = c.fixture === "holdout" || holdouts.has(c.fixture) ? "(the hold-out logs, summed)" : c.fixture;
    const f = byFile.get(c.file || "(outside a test)") ?? { calls: 0, made: 0, hits: 0, repeats: 0, repeatMs: 0, ms: 0 };
    byFile.set(c.file || "(outside a test)", f);
    f.calls++;
    if (c.outcome === "hit") {
      f.hits++;
      continue;
    }
    f.made++;
    f.ms += c.ms;
    totalMs += c.ms;
    const key = `${c.pid}\0${c.kind}\0${c.fixture}\0${c.parts}`;
    if (seen.has(key)) {
      f.repeats++;
      f.repeatMs += c.ms;
      repeatMs += c.ms;
    } else seen.add(key);
    const x = byFixture.get(fixture) ?? { made: 0, ms: 0 };
    byFixture.set(fixture, x);
    x.made++;
    x.ms += c.ms;
    if (c.kind === "logBuffReplay" && c.fixture !== "holdout") {
      const inWorker = `${c.pid}\0${c.fixture}`;
      if (replayedIn.has(inWorker)) againMs += c.ms;
      else {
        replayedIn.add(inWorker);
        firsts.set(c.fixture, [...(firsts.get(c.fixture) ?? []), c.ms]);
      }
    }
  }
  let acrossMs = 0;
  for (const ms of firsts.values()) acrossMs += ms.reduce((a, b) => a + b, 0) - Math.max(...ms);
  const s = (ms: number) => `${(ms / 1000).toFixed(1).padStart(7)} s`;
  const files = [...byFile].sort((a, b) => b[1].ms - a[1].ms);
  const fixtures = [...byFixture].sort((a, b) => b[1].ms - a[1].ms);
  return [
    `replays: ${calls.length} call(s), ${calls.filter((c) => c.outcome !== "hit").length} made in ${(totalMs / 1000).toFixed(1)} s, ${calls.filter((c) => c.outcome === "hit").length} memo hit(s); repeats (made again in the same worker) ${(repeatMs / 1000).toFixed(1)} s`,
    `a fixture's logBuffReplay by fixture alone (any readings or placement): made again in the same worker ${(againMs / 1000).toFixed(1)} s; its first replay made in more than one worker, all but the longest ${(acrossMs / 1000).toFixed(1)} s`,
    "per test file (seconds made; calls, made, hits, repeats and their seconds):",
    ...files.slice(0, top).map(([name, f]) => `  ${s(f.ms)}  ${name}: ${f.calls} call(s), ${f.made} made, ${f.hits} hit(s), ${f.repeats} repeat(s)${f.repeats ? ` (${(f.repeatMs / 1000).toFixed(1)} s)` : ""}`),
    ...(files.length > top ? [`  … ${files.length - top} more file(s) (--top)`] : []),
    "per fixture (seconds made):",
    ...fixtures.slice(0, top).map(([name, x]) => `  ${s(x.ms)}  ${name}: ${x.made} made`),
    ...(fixtures.length > top ? [`  … ${fixtures.length - top} more fixture(s)`] : []),
  ].join("\n");
}

export function readReplayCalls(file: string): ReplayCall[] {
  if (!existsSync(file)) throw new Error(`test-times --replays: no ${file} (run the tests with EFSIM_REPLAY_LOG=<an absolute path>)`);
  return readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .flatMap((l) => {
      try {
        return [JSON.parse(l) as ReplayCall];
      } catch {
        return [];
      }
    });
}

/** premerge's flag line, or "" (never throws: only a hint). */
export function premergeFlag(): string {
  try {
    return reviewFlag(allRuns(), readReview());
  } catch {
    return "";
  }
}

async function main(argv: readonly string[]): Promise<number> {
  const arg = (name: string, d: number) => {
    const i = argv.indexOf(name);
    const v = i >= 0 ? Number(argv[i + 1]) : d;
    if (!(v > 0)) throw new Error(`${name} takes a positive number`);
    return v;
  };
  const replays = argv.indexOf("--replays");
  if (replays >= 0) {
    const file = argv[replays + 1];
    if (!file) throw new Error("--replays takes the EFSIM_REPLAY_LOG file");
    // The split read by code, never by eye: a hold-out's id is summed, even one a copied fixture logged by its id.
    const { readLogSplit } = await import("@efsim/logs");
    process.stdout.write(replaysReport(readReplayCalls(file), readLogSplit().holdout, arg("--top", 25)) + "\n");
    return 0;
  }
  const runs = allRuns();
  const review = readReview();
  if (argv.includes("--flag")) {
    const flag = reviewFlag(runs, review);
    if (flag) process.stdout.write(flag + "\n");
    return 0;
  }
  if (argv.includes("--reviewed")) {
    const n = argv.indexOf("--note");
    const m = argv.indexOf("--minutes");
    const given = new Map((m >= 0 ? (argv[m + 1] ?? "") : "").split(",").filter(Boolean).map((kv) => {
      const [s, v] = kv.split("=");
      if (!SUITES.includes(s as Suite) || !(Number(v) > 0)) throw new Error(`--minutes takes ${SUITES.map((x) => `${x}=<min>`).join(",")}`);
      return [s as Suite, Number(v)] as const;
    }));
    const medianMinutes = Object.fromEntries(SUITES.flatMap((s) => {
      const ms = currentMs(runs, s);
      const v = given.get(s) ?? (ms === undefined ? undefined : Math.round(ms / 6000) / 10);
      return v === undefined ? [] : [[s, v]];
    }));
    const next: Review = { reviewed: day(Date.now()), at: Date.now(), medianMinutes, ...(n >= 0 ? { note: argv[n + 1] ?? "" } : {}) };
    writeFileSync(REVIEW_FILE, JSON.stringify(next, null, 2) + "\n");
    process.stdout.write(`test-times: review of ${next.reviewed} kept in docs/test-times.json: ${SUITES.map((s) => `${s} ${medianMinutes[s] ?? "?"} min`).join(", ")} (commit it)\n`);
    return 0;
  }
  process.stdout.write(report(runs, readTimes(timesFile()), review, { days: arg("--days", 14), top: arg("--top", 15) }) + "\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  void main(process.argv.slice(2)).then((c) => (process.exitCode = c));
}
