// Runs a long CPU job under the lock premerge's test suites take (scripts/testlock.ts: a queue in arrival order, test
// suites and premerge ahead of jobs that arrived up to 20 min before them), so it queues behind other worktrees'
// suites and heavy jobs instead of running beside them: measurements stay comparable, and nobody's tests time out
// because someone is benchmarking. On stderr: the estimated wait at the start, a short line every 5 min while it
// waits (an efsim command's arguments are checked first: optionProblem), then the wait and the load average before and after, and a last line
// `EFSIM-DONE <name> exit <n> after <s> s, <s> s of CPU` to wait for (its run alone, its children's CPU included;
// `EFSIM-DONE <name> killed` when a signal stopped it; name: --name, default with-lock). On stdout: only the command's own output, so a JSON export redirected to a file stays clean (fight
// totals 2 report point 5: the done line went into the JSONL while the wait read the stderr log). Wait for your own
// job's name: a script running several jobs prints several such lines.
//
// Wrap each job on its own: a shell script running several jobs holds the lock for the whole batch, so others wait
// for all of it (a warning says so; --batch silences it when that is really meant). Never wrap it in `timeout`: the
// queue's wait counts against the limit; run it in the Bash tool's background mode with its own limit.
//
// The command reads the code when its turn comes, not when it was queued: it is spawned only then (testlock.ts
// runLockedAsync), so a plain command runs in this working tree as it is then (a line at queue time says so when a wait
// is expected, one at its start when the tree changed meanwhile, and the last lines name the code it ran). --at fixes the code at queue time instead (round
// 58, the round-57-test-time report point 1 and the round-57-speed report point 1: whole-suite A/Bs and a speed
// change's base side read edits made while they waited, 40 and 90 minutes of queue lost).
//
// A private queue to try the lock's behaviour on (round 68, the round-66-lock report point 2): EFSIM_TEST_LOCK_FILE=
// <absolute file> before the command (`EFSIM_TEST_LOCK_FILE=<abs>/scratch/lk node scripts/with-lock.ts --status`: "test
// lock: free; 0 ticket(s)"), a lock of its own beside that file, no other worktree's ticket in it.
//
// Usage: node scripts/with-lock.ts [--kind job|short|single|tests|premerge] [--workers <n>] [--expect <min>] [--exclusive] [--name <job>] [--batch] [--at <ref>|worktree [--patch <diff>]… [--set <file>:<CONST>=<value>]… [--keep]] <command> [args…]
//          e.g. node scripts/with-lock.ts --name rules-a node packages/cli/src/main.ts rules examples/x.scenario.json x.rules.json
//               node scripts/with-lock.ts --kind tests --name suite-base --at 37962eb npx vitest run --reporter=./scripts/vitest-progress.ts
//        --at <ref>      run the command in an at-commit copy of <ref> made now (scripts/at-commit.ts pinCopy: its own
//                        packages linked, its own commit's game data), its cwd that copy, removed after the run (a
//                        signal included); `--at worktree`: the tree as it is now, uncommitted changes included (a
//                        snapshot commit); `--at HEAD` with a dirty tree says what it leaves out. Relative paths in the
//                        command are the copy's, and what it writes there under scratch/, or at a path it names, comes
//                        back to this checkout after the run (scripts/copy-outputs.ts bringBack; round 84): to the same
//                        path, or under scratch/from-copy/ where that would overwrite a tracked file or one that isn't
//                        what was copied in; the lines say where. The command's own files are checked at queue time
//                        (round 60, the round-59-rule-driver report point 2 and the round-59-cooldowns report point 5):
//                        a git-ignored one (a scratch/ script or input) is copied into the copy now, as at-commit
//                        --run does; one the copy's commit hasn't (a probe not committed yet) is refused, nothing
//                        queued (commit it, or --at worktree); one that differs from the commit's is said; a script by
//                        an absolute path into this checkout is refused (it would read this checkout's packages).
//                        Round 62 (the round-61-teams report point 4): a git-ignored folder the command names
//                        (scratch/r61/) is copied in whole, up to 64 MB (a larger one is said, not copied), and so is
//                        each git-ignored file or folder a git-ignored JSON file of the command names by a relative
//                        path (a spec's lists). A file a script reads by a path in its own code, or one a data file
//                        names in another format, is not copied: give it an absolute path, or name its folder
//        --patch <file>  (with --at, repeatable) the diffs or edits files (scripts/edit.ts) applied on the copy in order
//        --set <file>:<CONST>=<value>  (with --at, repeatable) a constant's one-line declaration set on the copy, after
//                        the --patch diffs (at-commit.ts --set, measure's rewrite; round 64, the round-62-measure-reach
//                        report point 3)
//        --keep          (with --at) keep the copy after the run (it prints the directory; at-commit --remove it after)
//        --kind short    a job of a few minutes at most: runs in the side lane, beside a long job (not beside a premerge,
//                        a test suite or another short job, unless that one runs past its expected time: round 33,
//                        a second side-lane slot); a probe of unknown length is --kind single or a plain job
//        --kind single   a single-threaded job (a probe, a seed loop, `efsim rules`/`search` without workers): runs
//                        beside other single-threaded jobs, up to the cores but one at once (round 26: one agent's
//                        independent probes queued one behind another); not beside a premerge, a test suite or a long job.
//                        Round 62 (the backlog-after-round-60 point 3, the lead's decision): one of one thread expected
//                        under 10 min (its --expect, else the median of its recorded runs; lockqueue.ts singleLane) runs
//                        as a short job in the side lane, beside a long job, unless the main lane would start it
//                        sooner (round 133, lockqueue.ts soonerLane: beside other single jobs), and says so. A first
//                        run (no record) or a longer one stays a single job. Round 72: one of several threads
//                        (--workers n) runs as a short job too, as a measure always has (below)
//        --expect <min>  the job's expected minutes: its ticket's estimate, over the median of its label's recorded runs
//                        (round 66: Ticket.declared), and a single job's lane (above)
//        --workers <n>   a job of n threads (a probe's --workers n, a search with workers): a single-threaded job that
//                        takes n of the single slots, so other single-threaded jobs fill the cores left beside it (round
//                        42, the round-41-si-record report point 2: a `--workers 3` probe wrapped as a plain job held
//                        the main lane alone, and three single jobs waited ~55 min behind it); implies --kind single
//                        (n at most the slots: then it runs alone in the main lane, a short job beside it as beside a
//                        long job). Declare the real count: a wrong one oversubscribes the CPU. Round 72 (the
//                        round-71-player-model report point 2, the round-71-rossi-combo-ultimate report point 1: a
//                        6-min `gear --rules` on 3 workers waited 63 min, 2-min `efsim rules` runs 67 min): expected
//                        under 10 min (--expect, else its label's recorded runs as a plain, single or short job), it
//                        runs as a short job in the side lane, beside a long job or a single job the cores cover it
//                        beside: `with-lock --workers 3 --expect 3 npm run -s efsim -- gear-loop …`. A plain job (no
//                        --kind, no --workers) whose record is under 10 min stays in the main lane and says so
//        --exclusive     a timing run (npm run bench): no short job runs beside it
//        node scripts/with-lock.ts --each <file> [--lanes <n>] [--from <n>] [--out-dir <dir>] --name <prefix> [the options above]
//                        many jobs from one call (round 84, scripts/lock-each.ts): each line of the file is one command
//                        (no shell in it; blank and `#` lines skipped) and its own ticket `<prefix>-<n>` with these
//                        options, its output in <dir>/<prefix>-<n>.log (default scratch/each/<prefix>/). The next line
//                        queues only when the one before has its turn, so others' jobs go between them; single jobs so
//                        take every lane that is free, and at most n with --lanes <n>, of all this call's; `--at`'s code
//                        is the first line's for all. Ends `EFSIM-DONE <prefix> exit 0|1`, or `partial` (exit 75) when
//                        a next line no longer fits in 110 min, under the Bash tool's limit: it names the first line
//                        left, and the same call with --from <n> runs from there. A signal stops them all
//        node scripts/with-lock.ts --status        the queue now: who holds the lock, who waits, for how long, estimates;
//                                                  a holder past its expected time "overdue by m min", and each ticket
//                                                  waiting for it says so (its estimate is then a floor: stop and
//                                                  requeue narrower, or wait; round 42)
//                                                  and then, for each of this worktree's waiting measure and team-ab
//                                                  tickets, a later ticket of its own that makes it redundant (the
//                                                  same job and options at a code that contains its code: stop the
//                                                  earlier one), and a measure --with-smoke / --with-team-ab that
//                                                  covers a waiting smoke or team-ab (round 50, the round-49-combo-
//                                                  gates report point 1)
//        node scripts/with-lock.ts --history [h]   the last h hours (24) of the lock's runs: per job its runs, median
//                                                  run, median and longest wait, its lock time, and what the waits
//                                                  were spent behind (round 25; runs before round 25 have no wait),
//                                                  and what ran during the waits (round 29: from the run times)
//        node scripts/with-lock.ts --history [h] --by-kind   also a table: each waiter kind's wait by the kind
//                                                  running meanwhile (short behind premerge, …)
//        node scripts/with-lock.ts --history [h] --what-if   also the lane rule of the one-thread jobs under 10 min
//                                                  played on the history's arrivals (lockqueue.ts whatIfSideLane,
//                                                  replayArrivals): each waiter kind's waits with them all in the side
//                                                  lane → in the lane that starts each sooner. A history line keeps
//                                                  the ticket's estimate, --expect and --workers (round 73: Past)
// Exit code: the command's.

import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
import { loadavg } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { zeroCompanion } from "../packages/cli/src/companion.ts";
import { copyCode, pinCopy, removeAtCommit, type PinnedCopy } from "./at-commit.ts";
import { bringBack, bringBackLines, copyState, pathWords } from "./copy-outputs.ts";
import { eachCommands, pinnedRef, runEach } from "./lock-each.ts";
import { jobLabel, jobLane, LOCK_KINDS, singleLane, type LockKind, type Past } from "./lockqueue.ts";
import { PARTIAL } from "./done-line.ts";
import { codeId } from "./runstate.ts";
import { historyStatus, keptArrival, liveQueue, liveTickets, lockHistory, queueDir, queueEstimate, queueStatus, runLockedAsync, testLockFile } from "./testlock.ts";
import { printHelp } from "./usage.ts";
import { youngGenerationEnv } from "./young-generation.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const load = () => loadavg().map((x) => x.toFixed(1)).join(" ");

/** CPU seconds this process's waited-for children have used (/proc/self/stat cutime + cstime; Linux). */
export function childCpu(): number {
  const stat = readFileSync("/proc/self/stat", "utf8");
  const fields = stat.slice(stat.lastIndexOf(")") + 2).split(" ");
  // After the ")": state is field 3, so cutime (16) and cstime (17) are at 13 and 14.
  return (Number(fields[13]) + Number(fields[14])) / 100;
}

/** Scripts that take the lock themselves (wrapping them adds nothing), and the batch-script warning for the rest. */
const SELF_LOCKING = new Set(["snapshots.ts", "premerge.ts", "premerge.sh", "measure.ts"]);

/** A warning when the command is a shell script (a batch of jobs holding the lock throughout), else "". */
export function batchWarning(argv: readonly string[]): string {
  const shell = /^(ba|z)?sh$/.test(basename(argv[0] ?? ""));
  if (shell && argv[1] === "-c") return /;|&&|\|\||\n/.test(argv[2] ?? "") ? `with-lock: an inline batch (${argv[2]}): it holds the lock for all its commands. Wrap each job on its own; --batch if a batch is really meant` : "";
  const runner = shell || basename(argv[0] ?? "") === "node";
  const script = runner ? argv.find((a, i) => i > 0 && !a.startsWith("-")) : argv[0];
  if (!script) return "";
  if (SELF_LOCKING.has(basename(script))) return `with-lock: ${basename(script)} takes the test lock itself; wrapping it adds nothing`;
  if (!/\.(sh|bash)$/.test(script) && !/^(ba|z)?sh$/.test(basename(argv[0] ?? ""))) return "";
  return `with-lock: ${script} is a shell script: it holds the lock for all its jobs, and others wait for the whole batch. Wrap each job on its own (CLAUDE.md "Long runs"); --batch if a batch is really meant`;
}

/**
 * The queue-time line of a plain command (no --at) when a wait is expected (round 58): it reads the tree when its turn
 * comes. A command that fixes its own code (a self-locking script, bench --at) gets none; neither does a wait under a
 * minute.
 */
export function treeNote(argv: readonly string[], waitMs: number | undefined): string {
  if (waitMs === undefined || waitMs < 60_000) return "";
  if (argv.some((a) => /(?:^|\/)(measure|smoke|team-ab|identity|snapshots|premerge|verify-at)\.ts$/.test(a))) return "";
  if (argv.some((a) => /(?:^|\/)bench\.ts$/.test(a)) && argv.includes("--at")) return "";
  return `with-lock: the command reads this working tree when its turn comes (in ~${Math.round(waitMs / 60_000)} min), not as it is now: an edit meanwhile reaches it. --at HEAD (or --at worktree, the uncommitted changes too) fixes the code now`;
}

/** What git says of a file of this checkout (commandFiles reads it; a test gives its own). */
export interface FileFacts {
  /** Whether git ignores the path (scratch/…): no commit has it. */
  readonly ignored: (rel: string) => boolean;
  /** The path's blob at a commit (or in the copy made of it, its patches applied), null when it isn't there. */
  readonly blobAt: (commit: string, rel: string) => string | null;
  /** The path's blob as it is in the tree now. */
  readonly blobNow: (rel: string) => string;
}

const gitOut = (args: readonly string[], root: string) => spawnSync("git", args, { cwd: root, encoding: "utf8" });
/** git's answers for `root`; with `dir`, blobAt reads the at-commit copy there, so a file its --patch adds counts as in it (round 84). */
export const gitFileFacts = (root: string, dir?: string): FileFacts => ({
  ignored: (rel) => gitOut(["check-ignore", "-q", "--", rel], root).status === 0,
  blobAt: (commit, rel) => {
    if (dir !== undefined) return existsSync(join(dir, rel)) ? gitOut(["hash-object", "--", rel], dir).stdout.trim() : null;
    const r = gitOut(["rev-parse", "--verify", "--quiet", `${commit}:${rel}`], root);
    return r.status === 0 ? r.stdout.trim() : null;
  },
  blobNow: (rel) => gitOut(["hash-object", "--", rel], root).stdout.trim(),
});

/** A script by its extension: run by the command, its imports resolved beside it. */
const SCRIPT = /\.(ts|mts|js|mjs|cjs)$/;

/**
 * The command's files against the copy pinned at `commit` (round 60, the round-59-rule-driver report point 2 and the
 * round-59-cooldowns report point 5: a scratch script, git-ignored, wasn't in the copy, and a probe not yet committed
 * wasn't in `--at HEAD`'s; both would have failed after the queue's wait): each word (copy-outputs.ts pathWords)
 * naming an existing file of this checkout. A git-ignored one is copied into the copy at queue time (`copy`, as
 * at-commit `--run` does); one the commit hasn't is refused (`refuse`: commit it, or `--at worktree`); one that differs
 * from the commit's is said (`warn`: the copy runs the commit's). A script given by an absolute path into this
 * checkout is refused: it would run this checkout's file, its `@efsim/*` imports this checkout's packages, not the
 * copy's. A scenario's zero-energy companion, which a command finds by its name and names nowhere, counts as named:
 * without it `efsim rules` played one start of two and said nothing (round 135).
 */
export function commandFiles(argv: readonly string[], commit: string, facts: FileFacts, root = ROOT, cwd = process.cwd()): { readonly copy: readonly string[]; readonly refuse: readonly string[]; readonly warn: readonly string[] } {
  const copy: string[] = [];
  const refuse: string[] = [];
  const warn: string[] = [];
  const seen = new Set<string>();
  const withCompanions = (words: readonly string[]) =>
    words.flatMap((word) => {
      const zero = zeroCompanion(resolve(cwd, word));
      return zero === undefined ? [word] : [word, zero];
    });
  const kindOf = (path: string): "file" | "dir" | null => {
    try {
      if (!existsSync(path)) return null;
      const s = statSync(path);
      return s.isFile() ? "file" : s.isDirectory() ? "dir" : null;
    } catch {
      return null;
    }
  };
  // Round 62 (the round-61-teams report point 4: a scratch script's spec named lists in its scratch folder, which the
  // copy hadn't, and the job failed after the queue's wait): a git-ignored folder the command names is copied in whole
  // (at most COPY_DIR_MAX_BYTES), and so is each git-ignored file or folder a git-ignored JSON file of the command names
  // by a relative path (one level: a spec's inputs).
  const ignoredExtra = (path: string, rel: string): boolean => {
    const kind = kindOf(path);
    if (!kind || !facts.ignored(rel)) return false;
    if (kind === "dir") {
      const bytes = dirBytes(path);
      if (bytes > COPY_DIR_MAX_BYTES) {
        warn.push(`${rel}/ is a git-ignored folder of ${Math.round(bytes / 2 ** 20)} MB, over ${COPY_DIR_MAX_BYTES / 2 ** 20} MB: not copied into the copy (a job reading its files names them, or gives their absolute paths)`);
        return true;
      }
    }
    copy.push(rel);
    return true;
  };
  for (const value of withCompanions(pathWords(argv, cwd))) {
    const path = resolve(cwd, value);
    const rel = relative(root, path);
    if (rel.startsWith("..") || isAbsolute(rel) || !rel || seen.has(rel)) continue;
    const kind = kindOf(path);
    if (kind === "dir") {
      seen.add(rel);
      ignoredExtra(path, rel);
      continue;
    }
    if (kind !== "file") continue;
    seen.add(rel);
    if (isAbsolute(value) && SCRIPT.test(rel)) {
      refuse.push(`${value} is an absolute path into this checkout: it would run this checkout's file and read this checkout's packages, not the copy's; give it relative (${rel})`);
      continue;
    }
    if (facts.ignored(rel)) {
      copy.push(rel);
      for (const named of withCompanions(jsonPaths(path))) {
        const p = resolve(cwd, named);
        const r = relative(root, p);
        if (r.startsWith("..") || isAbsolute(r) || !r || seen.has(r)) continue;
        seen.add(r);
        ignoredExtra(p, r);
      }
      continue;
    }
    const at = facts.blobAt(commit, rel);
    if (at === null) refuse.push(`${rel} isn't in the copy's commit (${commit.slice(0, 9)}): commit it, or --at worktree (the tree as it is now)`);
    else if (at !== facts.blobNow(rel)) warn.push(`${rel} differs from the copy's commit (${commit.slice(0, 9)}): the copy runs the commit's version (--at worktree takes this one)`);
  }
  return { copy, refuse, warn };
}

/** The most a git-ignored folder commandFiles copies into the copy may hold (bytes). */
export const COPY_DIR_MAX_BYTES = 64 * 2 ** 20;

/** A search plays on all the machine's threads (packages/lean pool.ts): in a lane beside others, on those the job has there. `kind`: the lane's. */
export function threadsOf(kind: LockKind, workers: number | undefined): Record<string, string> {
  return kind === "job" && workers === undefined ? {} : { EFSIM_THREADS: String(workers ?? 1) };
}

/** A folder's files' bytes, every level. */
function dirBytes(dir: string): number {
  let n = 0;
  for (const e of readdirSync(dir, { withFileTypes: true, recursive: true })) if (e.isFile()) n += statSync(join(e.parentPath, e.name)).size;
  return n;
}

/** The relative paths a JSON file's strings name (every string value that reads as one: no scheme, not absolute); none for another file or one over 1 MB. */
export function jsonPaths(file: string): string[] {
  if (!file.endsWith(".json")) return [];
  let doc: unknown;
  try {
    if (statSync(file).size > 2 ** 20) return [];
    doc = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return [];
  }
  const out: string[] = [];
  const walk = (v: unknown): void => {
    if (typeof v === "string") {
      if (v && v.length < 512 && !v.includes("://") && !isAbsolute(v) && !v.includes("\n")) out.push(v);
    } else if (Array.isArray(v)) v.forEach(walk);
    else if (v !== null && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(doc);
  return out;
}

/** Copies the git-ignored files and folders commandFiles found into the copy (its own scratch/…), at queue time. */
export function copyIntoCopy(files: readonly string[], dir: string, root = ROOT): void {
  for (const rel of files) {
    mkdirSync(dirname(join(dir, rel)), { recursive: true });
    if (statSync(join(root, rel)).isDirectory()) cpSync(join(root, rel), join(dir, rel), { recursive: true });
    else copyFileSync(join(root, rel), join(dir, rel));
  }
}

/** with-lock's own options before the command (main parses them; a test reads them). */
export interface WithLockOptions {
  kind: LockKind | undefined;
  workers: number | undefined;
  batch: boolean;
  exclusive: boolean;
  name: string;
  at: string | undefined;
  patches: string[];
  /** `--set <file>:<CONST>=<value>` entries (with --at): the copy's constants (at-commit.ts pinCopy's sets). */
  sets: string[];
  keep: boolean;
  /** `--expect <minutes>`: the job's expected run time (ms), for its estimate and a single job's lane (singleLane). */
  expect: number | undefined;
  /** `--each <file>`: a file of commands in place of one, a ticket each (lock-each.ts), their logs in `--out-dir <dir>`. */
  each: string | undefined;
  from: number | undefined;
  lanes: number | undefined;
  outDir: string | undefined;
}

/** The options as with-lock takes them, but the name and --each's own: each line's (runEach); `at` in place of the ref given. */
export function optionWords(o: WithLockOptions, at = o.at): string[] {
  return [
    ...(o.kind !== undefined ? ["--kind", o.kind] : []),
    ...(o.workers !== undefined ? ["--workers", String(o.workers)] : []),
    ...(o.expect !== undefined ? ["--expect", String(o.expect / 60_000)] : []),
    ...(o.batch ? ["--batch"] : []),
    ...(o.exclusive ? ["--exclusive"] : []),
    ...(at !== undefined ? ["--at", at] : []),
    ...o.patches.flatMap((p) => ["--patch", p]),
    ...o.sets.flatMap((s) => ["--set", s]),
    ...(o.keep ? ["--keep"] : []),
  ];
}

/** Parses with-lock's options off the front of `argv` (mutated: the command is what is left). */
export function parseOptions(argv: string[]): WithLockOptions {
  const o: WithLockOptions = { kind: undefined, workers: undefined, batch: false, exclusive: false, name: "with-lock", at: undefined, patches: [], sets: [], keep: false, expect: undefined, each: undefined, from: undefined, lanes: undefined, outDir: undefined };
  while (argv[0]?.startsWith("--")) {
    const flag = argv.shift() as string;
    if (flag === "--kind") {
      const k = argv.shift() as LockKind;
      if (!LOCK_KINDS.includes(k)) throw new Error(`--kind takes ${LOCK_KINDS.join(", ")}`);
      o.kind = k;
    } else if (flag === "--workers") {
      o.workers = Number(argv.shift());
      if (!Number.isInteger(o.workers) || o.workers < 1) throw new Error("--workers takes a whole number of threads, 1 or more");
    } else if (flag === "--expect") {
      const m = Number(argv.shift());
      if (!(m > 0)) throw new Error("--expect takes the job's expected minutes, a number > 0");
      o.expect = m * 60_000;
    } else if (flag === "--batch") o.batch = true;
    else if (flag === "--exclusive") o.exclusive = true;
    else if (flag === "--name") o.name = argv.shift() ?? o.name;
    else if (flag === "--at") {
      o.at = argv.shift();
      if (!o.at || o.at.startsWith("--")) throw new Error("--at takes a ref, or worktree");
    } else if (flag === "--patch") {
      const p = argv.shift();
      if (!p) throw new Error("--patch takes a diff file");
      o.patches.push(p);
    } else if (flag === "--set") {
      const s = argv.shift();
      if (!s || !/^[^=:]+:[A-Za-z_$][\w$]*=/.test(s)) throw new Error("--set takes <file>:<CONST>=<value>");
      o.sets.push(s);
    } else if (flag === "--each" || flag === "--out-dir") {
      const f = argv.shift();
      if (!f || f.startsWith("--")) throw new Error(`${flag} takes a ${flag === "--each" ? "file of commands, one a line" : "folder"}`);
      if (flag === "--each") o.each = f;
      else o.outDir = f;
    } else if (flag === "--from" || flag === "--lanes") {
      const n = Number(argv.shift());
      if (!Number.isInteger(n) || n < 1) throw new Error(`${flag} takes ${flag === "--from" ? "the number of a line of --each's file" : "how many of --each's lines may run at once"}, 1 or more`);
      o[flag === "--from" ? "from" : "lanes"] = n;
    } else if (flag === "--keep") o.keep = true;
    else if (flag === "--") break;
    else throw new Error(`with-lock: unknown option ${flag}`);
  }
  if (o.at === undefined && (o.patches.length || o.sets.length || o.keep)) throw new Error(`with-lock: ${o.patches.length ? "--patch" : o.sets.length ? "--set" : "--keep"} goes with --at <ref>`);
  if ((o.outDir ?? o.from ?? o.lanes) !== undefined && o.each === undefined) throw new Error(`with-lock: ${o.from !== undefined ? "--from" : o.lanes !== undefined ? "--lanes" : "--out-dir"} goes with --each <file>`);
  if (o.each !== undefined && argv.length) throw new Error(`with-lock: --each's commands are its file's lines: not with a command (${argv.join(" ")})`);
  return o;
}

/** The options that only fix a job's code or its run (a measure's queue-time pins): left out when two tickets are compared. */
const CODE_OPTIONS = new Set(["--snapshot", "--snapshot-head", "--queued", "--at", "--now"]);

/** A measure or team-ab ticket's job (its script), code and other words; null for another job. */
export function ticketJob(command: string): { readonly job: "measure" | "team-ab"; readonly code: string | undefined; readonly rest: string; readonly smoke: boolean; readonly teamAb: boolean } | null {
  const words = command.split(/\s+/);
  const script = words.findIndex((w) => /(?:^|\/)(measure|team-ab)\.ts$/.test(w));
  if (script < 0) return null;
  const job = /measure\.ts$/.test(words[script] as string) ? "measure" : "team-ab";
  const after = words.slice(script + 1);
  let code: string | undefined;
  const rest: string[] = [];
  for (let i = 0; i < after.length; i++) {
    const w = after[i] as string;
    if (CODE_OPTIONS.has(w)) {
      if (w === "--at" || w === "--snapshot" || w === "--now") code ??= after[i + 1];
      i++;
    } else if (w === "--with-team-ab" || w === "--with-identity" || w === "--with-rule-runs") i++;
    else if (w !== "--with-smoke") rest.push(w);
  }
  return { job, code, rest: rest.join(" "), smoke: after.includes("--with-smoke"), teamAb: after.includes("--with-team-ab") };
}

/**
 * For each of `worktree`'s waiting tickets, the later ticket of its own that makes it redundant (round 50): the same
 * job with the same options at a code containing its code (`isAncestor`), or for a smoke or team-ab, a later measure
 * that runs it (--with-smoke, --with-team-ab). The holder (claimed) is never redundant.
 */
export function redundantLines(tickets: readonly { readonly worktree: string; readonly command: string; readonly label?: string; readonly arrival: number; readonly claimed?: number }[], worktree: string, isAncestor: (a: string, b: string) => boolean): string[] {
  const mine = tickets.filter((t) => t.worktree === worktree).sort((a, b) => a.arrival - b.arrival);
  const out: string[] = [];
  const name = (t: (typeof mine)[number]) => t.label ?? t.command.split(/\s+/).slice(0, 3).join(" ");
  for (const [i, t] of mine.entries()) {
    if (t.claimed !== undefined) continue;
    const a = ticketJob(t.command);
    const isSmoke = !a && /^smoke\b|\bsmoke\.ts\b/.test(`${t.label ?? ""} ${t.command}`);
    for (const later of mine.slice(i + 1)) {
      const b = ticketJob(later.command);
      if (!b) continue;
      const contains = a?.code !== undefined && b.code !== undefined && (a.code === b.code || b.code.startsWith(a.code) || a.code.startsWith(b.code) || isAncestor(a.code, b.code));
      const why =
        a && a.job === b.job && a.rest === b.rest && contains
          ? `the later ${b.job} with the same options at ${b.code?.slice(0, 9)} contains this one's code (${a.code?.slice(0, 9)})`
          : isSmoke && b.job === "measure" && b.smoke
            ? "the later measure --with-smoke runs smoke at its code"
            : a?.job === "team-ab" && b.job === "measure" && b.teamAb
              ? "the later measure --with-team-ab runs team-ab at its code"
              : null;
      if (why) {
        out.push(`redundant: this worktree's ${name(t)} (queued ${new Date(t.arrival).toISOString().slice(11, 16)}): ${why}; stop it (its own shell) unless its code is wanted alone`);
        break;
      }
    }
  }
  return out;
}

/**
 * A plain job's line when its estimate (--expect, else its label's recorded runs) is under SIDE_SINGLE_MS (round 72,
 * the round-71-rossi-combo-ultimate report point 1: five 2-min `efsim rules` runs queued as plain jobs waited 67 min
 * each behind premerges): a plain job's threads are unknown, so it stays in the main lane; `--workers <n>` declares
 * them and sends it to the side lane (singleLane). Null when no estimate is under it.
 */
export function plainJobHint(history: readonly Past[], label: string, declared?: number): string | null {
  const lane = singleLane(history, label, undefined, declared);
  if (lane.kind !== "short" || lane.expected === undefined) return null;
  return `with-lock: a plain job expected ~${Math.max(1, Math.round(lane.expected / 60_000))} min (${declared !== undefined ? "--expect" : `${label}'s recorded runs`}) waits in the main lane behind premerges; \`--workers <n>\` (its real threads: \`efsim rules\` on the lean core, without --guided, has one, plays in seconds and needs no lock) would queue it as a short job in the side lane`;
}

/**
 * Why an efsim command would refuse its arguments, before it queues (round 110, the round-102-log-account report point
 * 4: `--by-kind --variant` was refused after the wait): the command itself, in the folder it will run in, as far as its
 * first use of the game data (EFSIM_CHECK_ONLY, packages/cli/src/cli.ts). Null for another command, a copy whose CLI
 * lacks that, or a file not there yet, which a job ahead may write.
 */
export function optionProblem(argv: readonly string[], cwd: string): string | null {
  const program = argv.find((w) => !w.startsWith("-") && !["node", "npm", "npx", "run"].includes(basename(w))) ?? "";
  const cli = join(cwd, "packages/cli/src/cli.ts");
  if (!(program === "efsim" || program.endsWith("packages/cli/src/main.ts")) || !existsSync(cli) || !readFileSync(cli, "utf8").includes("EFSIM_CHECK_ONLY")) return null;
  const r = spawnSync(argv[0] as string, argv.slice(1), { cwd, env: { ...process.env, EFSIM_CHECK_ONLY: "1", EFSIM_TEST_LOCK_HELD: "1" }, encoding: "utf8", timeout: 60_000 });
  return r.status && !r.stderr.includes("ENOENT") ? r.stderr.trim() : null;
}

async function main(argv: string[]): Promise<number> {
  if (argv[0] === "--status") {
    process.stdout.write(queueStatus() + "\n");
    const lock = testLockFile();
    if (lock) {
      const isAncestor = (a: string, b: string) => spawnSync("git", ["merge-base", "--is-ancestor", a, b], { cwd: process.cwd() }).status === 0;
      for (const l of redundantLines(liveTickets(queueDir(lock)).map((x) => x.ticket), basename(resolve(fileURLToPath(import.meta.url), "../..")), isAncestor)) process.stdout.write(l + "\n");
    }
    return 0;
  }
  if (argv[0] === "--history") {
    const rest = argv.slice(1).filter((a) => a !== "--by-kind" && a !== "--what-if");
    const hours = rest[0] === undefined ? 24 : Number(rest[0]);
    if (!(hours > 0)) throw new Error("--history takes a number of hours");
    process.stdout.write(historyStatus(hours, Date.now(), { byKind: argv.includes("--by-kind"), whatIf: argv.includes("--what-if") }) + "\n");
    return 0;
  }
  const options = parseOptions(argv);
  const { kind, workers, batch, exclusive, name, at, patches, sets, keep, expect } = options;
  if (options.each !== undefined) {
    const commands = eachCommands(readFileSync(options.each, "utf8"));
    const ref = at === undefined ? undefined : pinnedRef(at);
    const { failed, left } = await runEach({
      commands,
      name,
      options: optionWords(options, ref),
      outDir: resolve(options.outDir ?? join(ROOT, "scratch", "each", name)),
      ...(options.from !== undefined ? { from: options.from } : {}),
      ...(options.lanes !== undefined ? { lanes: options.lanes } : {}),
      ...(expect !== undefined ? { expected: expect } : {}),
    });
    process.stderr.write(`EFSIM-DONE ${name} ${failed ? "exit 1" : left ? "partial" : "exit 0"}\n`);
    return failed ? 1 : left ? PARTIAL : 0;
  }
  if (!argv.length) {
    process.stderr.write("usage: node scripts/with-lock.ts [--kind job|short|single|tests|premerge] [--workers <n>] [--expect <min>] [--exclusive] [--name <job>] [--batch] [--at <ref>|worktree [--patch <diff>]… [--set <file>:<CONST>=<value>]… [--keep]] <command> [args…] | --each <file> [--lanes <n>] [--from <n>] [--out-dir <dir>] … | --status | --history [hours]\n");
    return 2;
  }
  if (workers !== undefined && kind !== undefined && kind !== "single") throw new Error(`--workers declares a single-threaded job's threads: not with --kind ${kind}`);
  if (workers !== undefined && exclusive) throw new Error("--workers runs beside other single-threaded jobs: not with --exclusive");
  let lockKind: LockKind = kind ?? (workers !== undefined ? "single" : "job");
  // Round 62 (the backlog-after-round-60 point 3): a single-threaded job expected under 10 min runs in the side lane as
  // a short job; since round 72 one of several threads (--workers n) too; since round 133 one of one thread runs in the
  // lane that starts it sooner (lockqueue.ts jobLane).
  let expected = expect;
  if (lockKind === "single" && !exclusive) {
    const { order, history } = liveQueue();
    const label = jobLabel(argv);
    const lock = testLockFile();
    const arrival = lock ? keptArrival(queueDir(lock), { worktree: basename(ROOT), kind: lockKind, label }) : undefined;
    const lane = jobLane({ label, worktree: basename(ROOT), ...(workers !== undefined ? { workers } : {}), ...(expect !== undefined ? { declared: expect } : {}), ...(arrival !== undefined ? { arrival } : {}) }, order, history);
    process.stderr.write(`with-lock: --${kind === "single" ? "kind single" : `workers ${workers}`}: ${lane.why}\n`);
    lockKind = lane.kind;
    expected = lane.expected;
  } else if (kind === undefined && !exclusive) {
    const hint = plainJobHint(lockHistory(), jobLabel(argv), expect);
    if (hint) process.stderr.write(hint + "\n");
  }
  const warning = batch ? "" : batchWarning(argv);
  if (warning) process.stderr.write(warning + "\n");
  // The code: a copy made now (--at), or the tree when the turn comes (said when a wait is expected).
  let copy: PinnedCopy | undefined;
  /** The command's files moved from the copy back to this checkout (once: before the done line, or at a signal's exit). */
  let outputsBack = () => {};
  if (at !== undefined) {
    copy = pinCopy(at, patches, "lock", 0, undefined, sets);
    for (const l of copy.lines) process.stderr.write(`with-lock: ${l}\n`);
    const dir = copy.dir;
    // The command's own files against the copy (round 60): a git-ignored script copied in now, one the commit lacks refused.
    const files = commandFiles(argv, copy.commit, gitFileFacts(ROOT, dir));
    if (files.refuse.length) {
      removeAtCommit(dir);
      for (const l of files.refuse) process.stderr.write(`with-lock: refused at queue time: ${l}\n`);
      process.stderr.write(`EFSIM-DONE ${name} exit 2\n`);
      return 2;
    }
    for (const l of files.warn) process.stderr.write(`with-lock: warning: ${l}\n`);
    copyIntoCopy(files.copy, dir);
    if (files.copy.length) process.stderr.write(`with-lock: copied into the copy now (git-ignored, so in no commit): ${files.copy.join(", ")}\n`);
    process.stderr.write(`with-lock: the command runs there (its cwd) when its turn comes: keep editing meanwhile; relative paths in it are the copy's${keep ? `; kept after (node scripts/at-commit.ts --remove ${dir})` : ", removed after; what it writes under scratch/ comes back here"}\n`);
    if (!keep) {
      const state = copyState(argv, dir, ROOT);
      outputsBack = () => {
        outputsBack = () => {};
        for (const l of bringBackLines(bringBack(state, dir, ROOT))) process.stderr.write(`with-lock: ${l}\n`);
      };
    }
    // Removed when the job ends, a signal included (runLockedAsync exits on one).
    if (!keep) process.on("exit", () => {
      try {
        outputsBack();
        removeAtCommit(dir);
      } catch (e) {
        process.stderr.write(`with-lock: ${e instanceof Error ? e.message : String(e)}\n`);
      }
    });
  } else {
    const note = treeNote(argv, queueEstimate(lockKind, jobLabel(argv))?.waitMs);
    if (note) process.stderr.write(note + "\n");
  }
  const problem = optionProblem(argv, copy?.dir ?? process.cwd());
  if (problem) {
    process.stderr.write(`${problem}\nwith-lock: refused at queue time: the command doesn't take its arguments\nEFSIM-DONE ${name} exit 2\n`);
    return 2;
  }
  // The code it runs, said at the end: many jobs queued at once may each have started on another tree.
  let code = copy ? copyCode(copy.commit.slice(0, 9), copy.patches) : codeId();
  const onStart = () => {
    const now = copy ? code : codeId();
    if (now !== code) process.stderr.write(`with-lock: the tree changed while this waited: it runs ${now}, queued at ${code}\n`);
    code = now;
    started = performance.now();
    cpu = childCpu();
  };
  const queued = performance.now();
  let started = queued;
  let cpu = 0;
  const before = load();
  const env = { ...youngGenerationEnv(process.env), ...threadsOf(lockKind, workers) };
  const status = await runLockedAsync(argv, { kind: lockKind, who: `with-lock ${name}`, cwd: copy?.dir ?? process.cwd(), env, exclusive, onStart, done: name, doneTo: "stderr", ...(workers !== undefined && (lockKind === "single" || lockKind === "short") ? { workers } : {}), ...(expected !== undefined ? { expected, declared: expect !== undefined } : {}) });
  const cost = `${((performance.now() - started) / 1000).toFixed(0)} s, ${(childCpu() - cpu).toFixed(0)} s of CPU`;
  outputsBack();
  process.stderr.write(`with-lock: ${argv.join(" ")}: exit ${status} at ${code} after a wait of ${((started - queued) / 1000).toFixed(0)} s (load ${before} → ${load()})\n`);
  process.stderr.write(`EFSIM-DONE ${name} exit ${status} after ${cost}\n`);
  return status;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url, { command: true })) process.exit(0);
  void main(process.argv.slice(2)).then((c) => (process.exitCode = c));
}
