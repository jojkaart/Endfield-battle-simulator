// Regenerates every generated baseline from the current code: the snapshots (tests/snapshots/*.json: examples, kits,
// verified and pending log verdicts) and the accuracy scoreboard made from them (docs/accuracy.md). `npm run
// snapshots:update` runs it (round 10 ported it from scripts/snapshots.sh). To measure a change without rewriting
// anything, use scripts/measure.ts (npm run measure).
//
// Deterministic: each snapshot starts empty (in a staging directory: the tree's files are replaced at the end, each
// by a rename, round 28), so what's written depends only on the code, the kits and the
// fixtures, not on the file's content before. A merge conflict in one of these files is therefore resolved by taking
// either side (or leaving the conflict markers: the file is emptied anyway) and running this; never by hand. A failed
// or killed run puts the files back as they were.
//
// At the end: the files' diff stat, and the scoreboard's change and each log's direction (better / worse by the fit
// measure) against a git ref (HEAD by default; mid-merge, HEAD is the branch merged into); then the other test files
// that read a changed log's fixture (a feature test pinning one log's total: misprediction-stats report point 6, a
// second premerge for a one-line bound), and when a development log was added (an import), the tests that pin a list
// over every development log (testsOverEveryLog: round 27, the 1.7 log refresh report point 6, a 25-minute premerge
// failed on tests/logcasts-stops.test.ts's list), whose failure makes the run "fail" with the snapshots kept; then one line
// `EFSIM-DONE snapshots pass` (or `fail`, `killed`) to wait for. Its run state is in scratch/runs/snapshots.json (node
// scripts/runstate.ts).
//
// The whole run holds the test lock once (scripts/testlock.ts, kind "tests": a queue with a heartbeat line while
// waiting), so parallel worktrees' suites queue instead of timing out; EFSIM_NO_TEST_LOCK=1 skips it.
//
// It reads the working tree, so the tree must stay as queued (round 21, backlog after round 20 point 2): the code's key
// (codeKey: the content of every file it could read, as git hashes it, its own outputs and what no snapshot reads left
// out: docs, *.md, scripts/probes/) is taken at queue time and checked every 20 s while it waits in the queue (round
// 25: a 21-minute wait ended in a refusal for a change made in its first minute; now the wait is given up at once,
// "EFSIM-DONE snapshots fail", nothing run), when the lock comes, every 20 s while the suites run (a step is stopped at
// the first change: round 23) and at the end; a tree edited meanwhile fails the run, its files put back, with the
// paths that changed. The key is the tree's content, not HEAD (round 25: a commit of the same tree, a merge commit in
// the main checkout or a new probe under scripts/probes/ refused a run after its wait). Edit docs only while it waits,
// or commit and run it from a worktree of its own.
//
// A run whose inputs a kept run had (round 36, the lead's lock theme: snapshots:update ran 28 times in a day, 310 min
// of the lock, again after every merge of main): the inputs are the snapshot suites' and the pending logs' test files'
// keys (scripts/test-inputs.ts: their import closures, the shared inputs, the folders they read, this run's own
// outputs left out), taken at HEAD when the tree's code is HEAD's. A full run keeps its key and its files' blobs (git
// hash-object -w: the files' content in the object store, never shown) in the git directory's
// efsim-snapshot-runs.jsonl; a later run with the same key isn't run: the files are current ("snapshots: current"),
// or they are put back from the kept blobs (a merge that took the other side) and the run's end follows (the diff
// stat, accuracy --compare, the tests naming a changed log, these under the lock). A docs, journal, probe or script
// commit, or a merge of a main whose code the suites read the same, costs seconds. --fresh runs anyway.
//
// The pending logs' step alone (round 60, the round-59-rule-driver report point 3: a change only to
// packages/engine/src/planning/, the CLI, an example's rules and tests paid that step, a 26-minute queue and 410 s, for
// "No log's verdicts moved"): each kept run also records the pending logs' check's own input key (test-inputs.ts
// logCheckKey: tests/slow/logs-pending-*'s import closures name by name through the barrels, the shared inputs and
// the folders they read; this run's outputs, Markdown and the probes left out). A run whose whole key no kept run
// has, but whose pending key one has, copies that run's pending and hold-out files from the object store (bytes, never
// read) in place of the step, with a line naming the run, and runs the other suites as always: a change the log check
// doesn't read pays seconds there. `node scripts/test-inputs.ts --log-reach` says whether a change reaches it and why.
// --fresh runs the step.
//
// A move identity proved (round 70, the round-68-tests-reach report point 2: a move into the pending logs' check's
// closure, scripts/worktree-links.ts under vitest.shared.ts, replayed every pending log twice after `identity` had
// answered "a move" in 4 min): scripts/identity.ts, ending "same" over every log under the default readings with each
// log's snapshot entry hashed too, keeps a proof (keepIdentityProof: the pending key at its base and at its tree, in the
// git directory's efsim-identity-proofs.jsonl) unless a file that writes the pending step's files differs
// (PENDING_WRITERS). A run whose pending key no kept run has, but a proof's tree side has, copies the kept run of the
// proof's base key (provenPending), with a line naming the proof.
//
// Premerge's passes (round 71, the round-70-friction-docs report point 1: a branch whose change no log's check read
// replayed every pending log, its base having no kept snapshots run): where neither is there, a run keeps HEAD's
// committed pending and hold-out files when premerge's log suite passed every pending log test file at HEAD's narrow
// keys (test-inputs.ts logCheckFileKeys: the check's inputs and those files' blobs; passedPending), since such a pass
// compared those very files with that code's replay. Which of the three a run takes, or why the step runs and how the
// inputs differ from the merge base with main (pendingReachLines), is said at queue time.
//
// Usage: node scripts/snapshots.ts [--costs | --from-measure <dir>] [--fresh] [--stop-if-main-moved | --no-stop-if-main-moved] [--no-preflight] [ref]     (several minutes: the pending logs' checks run in full)
//   --costs   also rewrite tests/slow/pending-costs.json (the pending logs' check times that balance the test:logs
//             shards): machine- and load-dependent, so only when rebalancing, on a quiet machine
//   --from-measure <dir>  take the pending and hold-out logs' files from a complete measure of this very code
//             (scratch/measure/<time>/: every log, no --assume, --variant, --patch, --set or --live; it writes
//             measured-code.json, the code's key as codeKeyAt gives it), skipping the pending logs' step, most of the
//             run (round 26, backlog after round 25 point 5). Refused at once when the tree's code isn't the
//             measure's, test files aside (tests/**/*.test.ts, not tests/helpers/: notMeasured, round 35); the examples, kits and verified logs' suites still run, and the verified logs' file they write
//             must equal the measure's byte for byte. `npm run snapshots:update -- --from-measure scratch/measure/<time>`
//   --stop-if-main-moved  (round 64, the round-63-gilberta-camille report point 3: a run queued before main moved was
//             stopped and queued again after the merge) the run says at queue time and again with the lock taken when
//             main has code or snapshot commits the branch lacks (test-inputs.ts mainMoved: a merge is due); with this
//             flag it stops there, or gives up the lock's wait when main moves meanwhile, `EFSIM-DONE snapshots
//             partial`: merge main, run it again. `node scripts/premerge.ts --preflight` asks the same before queueing.
//             On by default in a linked worktree (round 71, the round-70-unaided-views report point 2: premerge.ts
//             stopsForMain); `--no-stop-if-main-moved` turns it off there, the main checkout's default
//   --no-preflight  (round 66, the round-64-measure-identity-friction report point 1: a snapshots:update of an hour
//             came before a premerge that refused the branch in its first second, for a missing journal entry) before
//             it queues, the run asks premerge.ts preflight's questions (uncommitted changes but the snapshots' own
//             files, a missing journal entry, main's code commits the branch lacks, for-the-lead files that no longer
//             apply), says each as a `FIX FIRST` line and stops (`EFSIM-DONE snapshots fail`); this flag runs anyway

import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { addedKeysOnly, allLogs, changedLogs, readSnapshots, snapshotShares, snapshotsAt } from "./accuracy.ts";
import { doneJob, doneLine, PARTIAL, type Runner } from "./done-line.ts";
import { headCommit, preflight, stopsForMain } from "./premerge.ts";
import { GAVE_UP, runLockedAsync, testLockFile } from "./testlock.ts";
import { ImportGraph, inputKeys, logCheckFileKeys, logCheckKey, logReach, mainMoved, readFilePasses, SNAPSHOT_OUTPUTS, stopForMain, testFilePassesFile, treeAt, type FilePass } from "./test-inputs.ts";
import { printHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SNAPSHOTS = join(ROOT, "tests", "snapshots");
const SCOREBOARD = join(ROOT, "docs", "accuracy.md");
/** The suites this run regenerates the snapshots with: the knock-on tests leave them out. */
const SUITES = ["tests/examples.test.ts", "tests/logs.test.ts", "tests/kits.test.ts"];

/** vitest's reporters: the default one, and a line per finished file when the output isn't a terminal (a background run). */
const reporters = () => ["--reporter=default", ...(process.stdout.isTTY ? [] : ["--reporter=./scripts/vitest-progress.ts"])];

/** The default suite's test files (tests/*.test.ts and below, tests/slow/ and the regenerating suites left out). */
function defaultTestFiles(dir = join(ROOT, "tests")): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (!["slow", "snapshots", "helpers"].includes(e.name)) out.push(...defaultTestFiles(p));
    } else if (e.name.endsWith(".test.ts") && !SUITES.includes(relative(ROOT, p))) out.push(relative(ROOT, p));
  }
  return out.sort();
}

/** The test files that name a changed log's fixture (its 12-hex id): the tests a moved total can break outside the snapshots. */
export function testsNaming(logs: readonly string[], files: readonly { readonly path: string; readonly text: string }[]): string[] {
  const ids = [...new Set(logs.map((k) => /([0-9a-f]{12})\.json$/.exec(k)?.[1]).filter((x): x is string => !!x))];
  if (!ids.length) return [];
  return files.filter((f) => ids.some((id) => f.text.includes(id))).map((f) => f.path);
}

/**
 * The test files that pin a property over every development log (a list or a count a new log can extend): those that
 * call `devFixtures()`, `logFixtureFiles()` or `listLogs()` with no selection, `devFixtures({…})` with a selection
 * that names no `ids:` (round 34, the round-36-refresh report point 6: tests/stage-sp.test.ts's `devFixtures({ dirs:
 * [...] })` over every log of a stage wasn't run and failed only at premerge), or say `over every development log` in
 * a comment. An import's new log can fail them though it changes no other log's verdict (round 27).
 */
export function testsOverEveryLog(files: readonly { readonly path: string; readonly text: string }[]): string[] {
  return files.filter((f) => /\b(devFixtures|logFixtureFiles|listLogs)\(\)|over every development log/.test(f.text) || devFixturesArgs(f.text).some((a) => !/\bids\s*:/.test(a))).map((f) => f.path);
}

/** The argument text of each `devFixtures(…)` call with an argument (balanced parentheses; strings aren't parsed). */
function devFixturesArgs(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/\bdevFixtures\(/g)) {
    const from = (m.index ?? 0) + m[0].length;
    let depth = 1;
    let i = from;
    for (; i < text.length && depth > 0; i++) depth += text[i] === "(" ? 1 : text[i] === ")" ? -1 : 0;
    const arg = text.slice(from, i - 1).trim();
    if (arg) out.push(arg);
  }
  return out;
}

/** The paths this run writes itself, left out of codeKey. */
const OWN_OUTPUTS: readonly string[] = SNAPSHOT_OUTPUTS;
/** The pending logs' step's two files (tests/slow/pending.ts writes them): the pending logs' and the hold-outs'. */
const MEASURED_FILES_PENDING = "log-verdicts-pending.json";
const MEASURED_FILES_HOLDOUT = "log-verdicts-holdout.json";
/** Paths no snapshot reads, left out of codeKey too: the docs (docs/tried/'s diffs among them), Markdown, the probes. */
const NOT_READ = ["docs", "scripts/probes", "scratch"];

/** Whether codeKey leaves a path out: the run's own outputs, docs and probes (NOT_READ), any Markdown file. */
export const notCode = (p: string) => [...OWN_OUTPUTS, ...NOT_READ].some((o) => p === o || p.startsWith(`${o}/`)) || p.endsWith(".md");

/** A file's content as git hashes it (its blob id), so a file as committed and as on disk compare by content. */
export const blobId = (content: Buffer) => createHash("sha1").update(`blob ${content.length}\0`).update(content).digest("hex");

/**
 * The key of the code a run reads (round 21; by content since round 25): every file of the tree at HEAD, as changed
 * or added in the working tree (git ls-tree, then each changed or untracked file's blob id; a deleted one gone), those
 * notCode leaves out dropped, hashed by path and content. HEAD itself isn't in it: two commits of the same tree have
 * one key. `paths`: the path → blob id of every file covered, to name what moved.
 */
export function codeKey(root = ROOT): { readonly key: string; readonly paths: ReadonlyMap<string, string> } {
  const git = (...args: string[]) => spawnSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 256 << 20 }).stdout ?? "";
  const paths = treePaths(root, "HEAD");
  const onDisk = (p: string) => {
    const f = join(root, p);
    if (!existsSync(f)) paths.delete(p);
    // A submodule's gitlink linked as a folder (at-commit.ts links data/'s, which git then reports as changed): the
    // commit HEAD pins stays its entry (round 53: a --set variant's codeKey(vtree) read the link, EISDIR).
    else if (!statSync(f).isDirectory()) paths.set(p, blobId(readFileSync(f)));
  };
  for (const p of git("diff", "HEAD", "--name-only", "-z").split("\0").filter((x) => x && !notCode(x))) onDisk(p);
  for (const p of git("ls-files", "--others", "--exclude-standard", "-z").split("\0").filter((x) => x && !notCode(x))) onDisk(p);
  return { key: keyOfPaths(paths), paths };
}

/** A commit's files by path → blob id (git ls-tree), those notCode leaves out dropped. */
function treePaths(root: string, ref: string): Map<string, string> {
  const paths = new Map<string, string>();
  const out = spawnSync("git", ["ls-tree", "-r", "-z", ref], { cwd: root, encoding: "utf8", maxBuffer: 256 << 20 }).stdout ?? "";
  for (const line of out.split("\0")) {
    const m = /^\d+ \w+ ([0-9a-f]+)\t(.+)$/s.exec(line);
    if (m && !notCode(m[2] as string)) paths.set(m[2] as string, m[1] as string);
  }
  return paths;
}

const keyOfPaths = (paths: ReadonlyMap<string, string>): string => {
  const h = createHash("sha1");
  for (const [p, b] of [...paths].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) h.update(`${p} ${b}\n`);
  return h.digest("hex");
};

/**
 * codeKey of a commit's tree (round 26, backlog after round 25 point 5): its files as committed, nothing on disk read.
 * A measure's code is a commit (--at, or the snapshot of the working tree it took at queue time): its key equals the
 * working tree's codeKey exactly when the tree holds that code, which `snapshots:update --from-measure` checks.
 */
export function codeKeyAt(ref: string, root = ROOT): { readonly key: string; readonly paths: ReadonlyMap<string, string> } {
  const paths = treePaths(root, ref);
  if (!paths.size) throw new Error(`no commit ${ref} (or no code in it)`);
  return { key: keyOfPaths(paths), paths };
}

/** The paths whose code differs between two codeKey results, sorted; a hold-out fixture's only as a count (CLAUDE.md, hold-out logs). */
export function codeMoved(a: Pick<ReturnType<typeof codeKey>, "paths">, b: Pick<ReturnType<typeof codeKey>, "paths">): string[] {
  const moved = [...new Set([...a.paths.keys(), ...b.paths.keys()])].filter((p) => a.paths.get(p) !== b.paths.get(p)).sort();
  const held = moved.filter((p) => p.startsWith("fixtures/holdout/")).length;
  return [...moved.filter((p) => !p.startsWith("fixtures/holdout/")), ...(held ? [`${held} file(s) under fixtures/holdout/ (not named)`] : [])];
}

/** How often the run checks the code against the tree as queued while its suites run (ms). */
const WATCH_MS = 20_000;

/**
 * The file holding the run's queue-time record (QueuedRun), passed to the run under the lock: one variable for every
 * decision (round 72, the round-71-measure-queue report point 3: five variables, QUEUED_ENV, INPUTS_ENV, PENDING_ENV,
 * FRESH_ENV and STOP_ENV, each with its own parse and its own "is this the second process?" check, and a sixth flag
 * missed would silently change its meaning under the lock).
 */
export const QUEUED_ENV = "EFSIM_SNAPSHOTS_RUN_FILE";

/**
 * Everything a run decided before the queue, which its run under the lock reads and parses no flag again (round 72):
 * the code as queued (codeKey, checked under the lock), the inputs' key its kept run is filed under (snapshotInputs;
 * absent: kept by nothing), the pending logs' check's key (pendingInputs), --fresh, whether main moving stops it
 * (stopsForMain: a worktree's default or the flags), --costs, --from-measure's directory (absolute) and the ref the
 * end compares against. A run with no lock to take (EFSIM_NO_TEST_LOCK, a parent's lock) makes one in-process, with
 * no inputs or pending key: such a run is kept by nothing, as before.
 */
export interface QueuedRun {
  readonly code: { readonly key: string; readonly paths: readonly (readonly [string, string])[] };
  readonly inputs?: string;
  readonly pending?: string;
  readonly fresh: boolean;
  readonly stopIfMainMoved: boolean;
  readonly costs: boolean;
  readonly fromMeasure?: string;
  readonly ref: string;
}

/** Writes a queue-time record into a new temporary file (its path is QUEUED_ENV's value), removed when this process exits. */
export function writeQueuedRun(run: QueuedRun): string {
  const file = join(mkdtempSync(join(tmpdir(), "efsim-snapshots-run-")), "queued.json");
  writeFileSync(file, JSON.stringify(run));
  process.on("exit", () => rmSync(dirname(file), { recursive: true, force: true }));
  return file;
}

/** The queue-time record QUEUED_ENV names, or null (no variable, or its file gone: a run with no lock makes its own). */
export function readQueuedRun(env: NodeJS.ProcessEnv = process.env): QueuedRun | null {
  const file = env[QUEUED_ENV];
  return file && existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as QueuedRun) : null;
}

/**
 * What a run does with its record (pure, tests/snapshot-file.test.ts): the pending logs' key a kept step is looked up
 * by (none for --costs, --from-measure or --fresh: their own pending step), and the inputs' key it is kept under at
 * its end (none for --costs: its step adds a JSON reporter).
 */
export function queuedPlan(run: QueuedRun): { readonly pendingLookup: string | undefined; readonly keepAs: { readonly key: string; readonly pending: string | undefined } | undefined } {
  return {
    pendingLookup: run.costs || run.fromMeasure !== undefined || run.fresh ? undefined : run.pending,
    keepAs: run.inputs && !run.costs ? { key: run.inputs, pending: run.pending } : undefined,
  };
}

/**
 * The paths --from-measure's comparison leaves out (round 35, the round-37-one-sided report point 1: committing the test
 * that pins a measured case refused the measure, and a full run went through the queue again): a test file
 * (`tests/**\/*.test.ts`) changes nothing a measure computes, which is the replay's, from packages/ and fixtures/.
 * tests/helpers/ and the other non-test files under tests/ (logverdicts.ts, snapshot.ts, slow/pending.ts: what the
 * snapshot tests import) still count; the verified logs' file the suites write is compared with the measure's byte for
 * byte anyway.
 */
export const notMeasured = (p: string) => /^tests\/(?!helpers\/).*\.test\.ts$/.test(p);
/** notMeasured's paths in words, for the refusal. */
const NOT_MEASURED_WORDS = "test files (tests/**/*.test.ts, not tests/helpers/)";

/** The paths whose code differs between a measure's code and the tree's, notMeasured's left out (codeMoved's form). */
export function measureMoved(measured: Pick<ReturnType<typeof codeKey>, "paths">, now: Pick<ReturnType<typeof codeKey>, "paths">): string[] {
  const kept = (m: ReadonlyMap<string, string>) => new Map([...m].filter(([p]) => !notMeasured(p)));
  return codeMoved({ paths: kept(measured.paths) }, { paths: kept(now.paths) });
}

/**
 * Whether the plain run reads a path's change (round 71, the round-70-unaided-views report point 1: a plain run gave up
 * after a ten-minute wait over a test file it never runs): any code path but a test file (notMeasured's) outside the
 * suites it runs, SUITES and the pending logs' shards (tests/slow/logs-pending*). Another test file changes nothing it
 * computes: what the suites import (tests/helpers/, tests/logverdicts.ts, tests/snapshot.ts) still counts.
 */
export const runReads = (p: string): boolean => !notMeasured(p) || SUITES.includes(p) || /^tests\/slow\/logs-pending[^/]*\.test\.ts$/.test(p);
/** runReads' leave-outs in words, for the watch's lines. */
const NOT_RUN_WORDS = "test files outside its suites";

/** The paths whose code differs between the code as queued and the tree's that the plain run reads (runReads; codeMoved's form). */
export function runMoved(queued: Pick<ReturnType<typeof codeKey>, "paths">, now: Pick<ReturnType<typeof codeKey>, "paths">): string[] {
  const kept = (m: ReadonlyMap<string, string>) => new Map([...m].filter(([p]) => runReads(p)));
  return codeMoved({ paths: kept(queued.paths) }, { paths: kept(now.paths) });
}

/** The record a complete measure leaves beside its snapshot files (measure.ts writes it): the code it measured, as codeKeyAt gives it. */
export const MEASURED_CODE = "measured-code.json";
/** The log verdict files a measure writes as the snapshots would hold them. */
const MEASURED_FILES = { verified: "log-verdicts.json", pending: MEASURED_FILES_PENDING, holdout: MEASURED_FILES_HOLDOUT } as const;

/** A complete measure's directory read for --from-measure: its code's key and paths, or why it can't be used. */
export function measuredCode(dir: string): { readonly key: string; readonly paths: ReadonlyMap<string, string>; readonly commit: string; readonly label: string } | { readonly problem: string } {
  const file = join(dir, MEASURED_CODE);
  if (!existsSync(file)) return { problem: `${relative(ROOT, dir) || dir} has no ${MEASURED_CODE}: only a complete measure writes it (every log, no --assume, --variant of readings, --patch or --live; a --variant-patch's or --set variant's own folder has one: variant-<n>/ beside other variants)` };
  const missing = Object.values(MEASURED_FILES).filter((f) => !existsSync(join(dir, f)));
  if (missing.length) return { problem: `${relative(ROOT, dir) || dir} lacks ${missing.join(", ")}` };
  const m = JSON.parse(readFileSync(file, "utf8")) as { key: string; commit: string; variant?: string; paths: [string, string][] };
  // A variant's record (measure.ts, round 52): its commit is the measured code's, its label names the variant too.
  return { key: m.key, commit: m.commit, label: m.variant ? `${m.commit.slice(0, 9)} with its variant ${m.variant.replace(/^patch:/, "")}` : m.commit.slice(0, 9), paths: new Map(m.paths) };
}

/**
 * Moves the staged snapshot files into the snapshot directory, each by a copy beside it and a rename (atomic on one
 * file system), so a reader sees the old file or the new one; 0. A staged file still empty ("{}") while the tree's
 * isn't means a suite recorded nothing (it failed before writing): 1, nothing moved.
 */
export function publishStaged(stage: string, dir: string, files: readonly string[]): number {
  const empty = files.filter((f) => readFileSync(join(stage, f), "utf8").trim() === "{}" && existsSync(join(dir, f)) && readFileSync(join(dir, f), "utf8").trim() !== "{}");
  if (empty.length) {
    process.stderr.write(`snapshots: no suite wrote ${empty.join(", ")}: nothing published\n`);
    return 1;
  }
  for (const f of files) {
    const tmp = join(dir, `.${f}.staged`);
    copyFileSync(join(stage, f), tmp);
    renameSync(tmp, join(dir, f));
    rmSync(join(dir, `${f}.lock`), { force: true });
  }
  return 0;
}

async function regenerate(q: QueuedRun, run: Runner, onKill: (f: () => void) => void): Promise<number> {
  const { costs, ref, fromMeasure } = q;
  const plan = queuedPlan(q);
  // The code as queued (codeKey): checked now and after the suites (a tree edited during the wait or the run).
  const queuedKey = { key: q.code.key, paths: new Map(q.code.paths) };
  const unmoved = (when: string): boolean => {
    const now = codeKey();
    if (now.key === queuedKey.key) return true;
    const moved = runMoved(queuedKey, now);
    if (!moved.length) {
      process.stderr.write(`snapshots: only ${NOT_RUN_WORDS} changed ${when} (${codeMoved(queuedKey, now).join(", ")}): nothing this run reads\n`);
      return true;
    }
    process.stderr.write(`snapshots: the code changed ${when} (${moved.join(", ")}): the run would mix two trees. Commit or set the edits aside, then run it again (docs and ${NOT_RUN_WORDS} may change meanwhile)\n`);
    return false;
  };
  if (!unmoved("since the run was queued")) return 1;
  if (mainMovedStop(q.stopIfMainMoved, "")) return PARTIAL;
  // Kept to put back if a run fails (a failed test may record nothing: the files would be left empty).
  const backup = mkdtempSync(join(tmpdir(), "efsim-snapshots-"));
  const snapshotFiles = readdirSync(SNAPSHOTS).filter((f) => f.endsWith(".json"));
  for (const f of snapshotFiles) copyFileSync(join(SNAPSHOTS, f), join(backup, f));
  if (existsSync(SCOREBOARD)) copyFileSync(SCOREBOARD, join(backup, "accuracy.md"));
  let restored = false;
  const restore = () => {
    if (restored) return;
    restored = true;
    process.stderr.write("snapshots: a run failed; the files are as they were\n");
    for (const f of snapshotFiles) copyFileSync(join(backup, f), join(SNAPSHOTS, f));
    if (existsSync(join(backup, "accuracy.md"))) copyFileSync(join(backup, "accuracy.md"), SCOREBOARD);
    rmSync(backup, { recursive: true, force: true });
  };
  onKill(restore);

  // The suites write into a staging directory (round 28, the hover report point 5: a smoke queued beside this run took
  // its snapshot commit while tests/snapshots/ was emptied, and failed on every example): the tree's files are
  // replaced only once every suite has written, each by a rename (publish below), so a job reading them meanwhile
  // (a snapshot commit, measure's snapshots, accuracy --compare) reads the old or the new file, never an empty one.
  const stage = join(backup, "stage");
  mkdirSync(stage);
  for (const f of snapshotFiles) writeFileSync(join(stage, f), "{}\n");
  const report = join(backup, "pending-report.json");
  const update = { ...process.env, EFSIM_UPDATE_SNAPSHOTS: "1", EFSIM_SNAPSHOT_DIR: stage };
  // --from-measure (round 26, backlog after round 25 point 5: snapshots were 356 min of the lock's time over 500 runs,
  // most of it the pending logs' step, which a complete measure of the same code had just computed): the pending and
  // hold-out files copied from the measure (the hold-out file as bytes, never read), the verified logs' file checked
  // against the measure's after the suites wrote it (two writers of one file must agree byte for byte).
  const fromMeasureSteps = (dir: string): { command: string[]; env?: NodeJS.ProcessEnv; inline?: () => number }[] => [
    {
      command: ["(compare the verified logs' file with the measure's)"],
      inline: () => {
        if (readFileSync(join(stage, MEASURED_FILES.verified), "utf8") === readFileSync(join(dir, MEASURED_FILES.verified), "utf8")) {
          process.stdout.write(`snapshots: tests/logs.test.ts wrote the measure's ${MEASURED_FILES.verified} byte for byte: its pending and hold-out files copied\n`);
          return 0;
        }
        process.stderr.write(`snapshots: tests/logs.test.ts wrote a ${MEASURED_FILES.verified} unlike the measure's (${relative(ROOT, dir)}): the measure isn't this code's, or the two writers differ. Run snapshots:update without --from-measure\n`);
        return 1;
      },
    },
    {
      command: ["(copy the measure's pending and hold-out files)"],
      inline: () => {
        for (const f of [MEASURED_FILES.pending, MEASURED_FILES.holdout]) copyFileSync(join(dir, f), join(stage, f));
        return 0;
      },
    },
  ];
  // The pending logs' step from a kept run of the same inputs (round 60, the round-59-rule-driver report point 3: a
  // change only to planning/ paid this step, 410 s after a 26-minute queue, for "No log's verdicts moved"): the files
  // copied from the object store as bytes (the hold-out file never read), the suites run as always.
  // Else a move identity proved from a base whose pending step a kept run has (round 70: provenPending), else
  // premerge's passes of the pending logs at HEAD's inputs and files (round 71: passedPending).
  const keptStep = plan.pendingLookup ? pendingSource(plan.pendingLookup) : undefined;
  const why = pendingStepWhy({ costs, fromMeasure: Boolean(fromMeasure), fresh: q.fresh, key: q.pending, kept: keptStep !== undefined });
  if (why) process.stdout.write(`${why}\n`);
  const keptPendingSteps = (kept: PendingSource): { command: string[]; inline: () => number }[] => [
    {
      command: ["(copy the pending and hold-out files of a kept run of the same inputs)"],
      inline: () => {
        for (const p of PENDING_STEP_FILES) writeFileSync(join(stage, basename(p)), execFileSync("git", ["cat-file", "blob", kept.files[p] as string], { cwd: ROOT, maxBuffer: 512 << 20 }));
        process.stdout.write(`${kept.line}\n`);
        return 0;
      },
    },
  ];
  const steps: { command: string[]; env?: NodeJS.ProcessEnv; inline?: () => number }[] = [
    { command: ["npx", "vitest", "run", ...reporters(), ...SUITES], env: update },
    // With --costs: the pending logs' check times, for balancing the shards (scripts/pending-costs.ts).
    ...(fromMeasure ? fromMeasureSteps(fromMeasure) : keptStep ? keptPendingSteps(keptStep) : [{ command: ["npx", "vitest", "run", "--config", "vitest.logs.config.ts", ...reporters(), ...(costs ? ["--reporter=json", `--outputFile.json=${report}`] : []), "tests/slow/logs-pending"], env: update }]),
    { command: ["(publish the staged snapshot files into tests/snapshots/)"], inline: () => publishStaged(stage, SNAPSHOTS, snapshotFiles) },
    { command: ["node", "scripts/accuracy.ts", "--write"] },
    ...(costs ? [{ command: ["node", "scripts/pending-costs.ts", report] }] : []),
  ];
  // The code watched while the suites run (round 23, round 22's own report point 1: an edit during the run failed it
  // only at its end, ten minutes on): every WATCH_MS, and a step stopped at the first change.
  const abort = new AbortController();
  let movedWhile: string[] | null = null;
  const watch = setInterval(() => {
    const now = codeKey();
    if (now.key === queuedKey.key || movedWhile) return;
    const moved = runMoved(queuedKey, now);
    if (!moved.length) return;
    movedWhile = moved;
    process.stderr.write(`snapshots: the code changed while the suites ran (${movedWhile.join(", ")}): stopping now, the files put back. Commit or set the edits aside, then run it again (docs and ${NOT_RUN_WORDS} may change meanwhile)\n`);
    abort.abort();
  }, WATCH_MS);
  try {
    for (const s of steps) {
      if (movedWhile || (s.inline ? s.inline() : await run(s.command, { ...(s.env ? { env: s.env } : {}), signal: abort.signal })) !== 0) {
        restore();
        return 1;
      }
    }
  } finally {
    clearInterval(watch);
  }
  if (!unmoved("while the suites ran")) {
    restore();
    return 1;
  }
  restored = true; // kept from here on
  rmSync(backup, { recursive: true, force: true });
  if (plan.keepAs) keepRun(plan.keepAs.key, plan.keepAs.pending);
  process.stdout.write(`\nsnapshots: regenerated. Changes against ${ref}:\n`);
  return regenerated(ref, run);
}

/** The run's end, after the files are written (or put back from a kept run): what changed against `ref`, and the tests a changed log's fixture reaches. */
async function regenerated(ref: string, run: Runner, locked = false): Promise<number> {
  // README.md's two tables, from the same snapshots (round 120); not a kept file: the rest of it is prose.
  if ((await run(["node", "scripts/readme-accuracy.ts", "--write"])) !== 0) return 1;
  await run(["git", "--no-pager", "diff", "--stat", ref, "--", "tests/snapshots", "docs/accuracy.md", "README.md", "tests/slow/pending-costs.json"]);
  await run(["node", "scripts/accuracy.ts", "--compare", ref]);

  const [before, after] = [snapshotsAt(ref), readSnapshots()];
  // A "worse:" fight that is only an offset undone says so (round 35, the round-37-several-targets report point 2:
  // 7b54 and 9c6e read as regressions until an earlier measure's line was found): measure's offsetLines on the
  // snapshots' share keys, development logs only (snapshotShares). Imported here: measure.ts imports this module.
  const { offsetLines } = await import("./measure.ts");
  for (const l of offsetLines(snapshotShares(after), after.split, snapshotShares(before))) process.stdout.write(`${l}\n`);
  // Entries that only gained totals keys (a describing key: round 16's `share operator <id>`), no value moved.
  const added = addedKeysOnly(before, after);
  if (added.logs) process.stdout.write(`snapshots: keys added only in ${added.logs} log(s), no existing value moved there: ${[...added.kinds].map(([k, n]) => `${k} ×${n}`).join(", ")}\n`);
  const changed = changedLogs(before, after);
  const testFiles = defaultTestFiles().map((path) => ({ path, text: readFileSync(join(ROOT, path), "utf8") }));
  // A development log new since the ref (an import): the tests over every development log too (testsOverEveryLog).
  const had = allLogs(before);
  const newLogs = changed.filter((k) => !had.has(k));
  const knockOns = [...new Set([...testsNaming(changed, testFiles), ...(newLogs.length ? testsOverEveryLog(testFiles) : [])])].sort();
  if (newLogs.length) process.stdout.write(`snapshots: ${newLogs.length} development log(s) new since ${ref}: the tests over every development log run below too\n`);
  if (!knockOns.length) {
    process.stdout.write(`snapshots: no other test file reads ${changed.length ? `the ${changed.length} changed log(s)' fixtures` : "a changed log's fixture (none changed)"}\n`);
    return 0;
  }
  process.stdout.write(`\nsnapshots: the other tests that read a changed log's fixture (${knockOns.map((f) => basename(f)).join(", ")}):\n`);
  const vitest = ["npx", "vitest", "run", ...reporters(), ...knockOns];
  if ((await run(locked ? ["node", "scripts/testlock.ts", "--kind", "short", "--who", "snapshots", "--label", "vitest files", "--", ...vitest] : vitest)) !== 0) {
    process.stderr.write("snapshots: the snapshots are written (kept), but a test reading a changed log's fixture failed (above): fix it, or its bound, before premerge\n");
    return 1;
  }
  return 0;
}

/**
 * Main's code or snapshot commits the branch lacks (test-inputs.ts mainMoved), said on stderr; true when the run stops
 * there (`stop`: QueuedRun.stopIfMainMoved, round 64, the round-63-gilberta-camille report point 3): a merge of main is
 * due, and a run before it would be done again.
 */
function mainMovedStop(stop: boolean, when: string): boolean {
  const s = stopForMain("snapshots", "start", mainMoved(ROOT), stop, "main", when);
  if (s.say) process.stderr.write(`${s.say}\n`);
  if (s.stop) process.stderr.write(`${s.why}\n`);
  return s.stop;
}
/** An uncommitted path that counts against a run before it queues: not the snapshots, the scoreboard or pending-costs.json the runs write. */
export const snapshotsCount = (path: string): boolean => !path.startsWith("tests/snapshots/") && path !== "docs/accuracy.md" && path !== "tests/slow/pending-costs.json";

/** The test files a run regenerates the snapshots with: the suites and the pending logs' step. */
const inputFiles = (blobs: ReadonlyMap<string, string>) => [...SUITES, ...[...blobs.keys()].filter((p) => p.startsWith("tests/slow/logs-pending") && p.endsWith(".test.ts")).sort()];

/** The files a kept run's record holds (the snapshot files and the scoreboard), by path. */
const keptPaths = () => [...readdirSync(SNAPSHOTS).filter((f) => f.endsWith(".json")).map((f) => `tests/snapshots/${f}`), "docs/accuracy.md"];

/**
 * The key of what a run reads (the snapshot suites' and the pending logs' test files' input keys, scripts/test-inputs.ts,
 * the run's own outputs left out), when the tree's code is HEAD's; undefined otherwise (uncommitted code: the run is
 * kept by nothing).
 */
export function snapshotInputs(root = ROOT): string | undefined {
  try {
    if (codeKey(root).key !== codeKeyAt("HEAD", root).key) return undefined;
    const tree = treeAt("HEAD", root);
    const graph = new ImportGraph(tree);
    const keys = inputKeys(tree, inputFiles(tree.blobs), graph, OWN_OUTPUTS);
    const h = createHash("sha256");
    for (const k of keys) h.update(`${k.file} ${k.key}\n`);
    return h.digest("hex").slice(0, 32);
  } catch {
    return undefined;
  }
}

/** The kept runs' file (every worktree's), beside the test lock. */
function runsFile(root = ROOT): string | undefined {
  const r = spawnSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: root, encoding: "utf8" });
  return r.status === 0 ? join(r.stdout.trim(), "efsim-snapshot-runs.jsonl") : undefined;
}

interface KeptRun {
  readonly key: string;
  readonly files: Readonly<Record<string, string>>;
  readonly at: number;
  readonly worktree: string;
  /** Since round 112: the commit it ran at (friction.ts summary). */
  readonly commit?: string;
  /** The pending logs' check's own input key (test-inputs.ts logCheckKey; round 60): its files reused by a run whose key differs elsewhere. */
  readonly pending?: string;
}

/**
 * The pending logs' check's input key (test-inputs.ts logCheckKey) when the tree's code is HEAD's, else undefined
 * (round 60, the round-59-rule-driver report point 3).
 */
export function pendingInputs(root = ROOT): string | undefined {
  try {
    if (codeKey(root).key !== codeKeyAt("HEAD", root).key) return undefined;
    return logCheckKey(treeAt("HEAD", root)).key;
  } catch {
    return undefined;
  }
}

/**
 * Why snapshots:update runs the pending logs' step, said before the suites (round 68, the round-66-friction-tools
 * report point 1: it ran nine minutes of the lock after `--log-reach` had promised a copy, and said nothing), or
 * undefined where it copies a kept run's files or takes the measure's.
 */
export function pendingStepWhy(o: { readonly costs: boolean; readonly fromMeasure: boolean; readonly fresh: boolean; readonly key: string | undefined; readonly kept: boolean }): string | undefined {
  if (o.fromMeasure || o.kept) return undefined;
  const why = o.costs ? "--costs times it" : o.fresh ? "--fresh" : o.key === undefined ? "the tree's code isn't HEAD's (commit it first) or its key couldn't be read" : `no kept run read these inputs (key ${o.key.slice(0, 12)}; node scripts/test-inputs.ts --log-reach says the same), no identity proof of a move from one (node scripts/identity.ts --base <a commit with a kept run> keeps one), and no premerge pass of every pending log at these inputs and HEAD's committed files (passedPending)`;
  return `snapshots: the pending logs' step runs: ${why}`;
}

/** The snapshot files the pending logs' step writes, by path (a kept run's `files` keys). */
export const PENDING_STEP_FILES = [`tests/snapshots/${MEASURED_FILES_PENDING}`, `tests/snapshots/${MEASURED_FILES_HOLDOUT}`] as const;

/**
 * The latest kept run whose pending logs' check read these inputs (KeptRun.pending) and whose pending-step files are
 * still in the object store (`present`: git cat-file -e), or undefined: its files are this code's pending step's, byte
 * for byte, as a regeneration from an empty stage writes them (round 60, the round-59-rule-driver report point 3).
 */
export function keptPending(pending: string, file = runsFile(), present: (id: string) => boolean = (id) => spawnSync("git", ["cat-file", "-e", id], { cwd: ROOT }).status === 0): KeptRun | undefined {
  return keptRuns(file).findLast((r) => r.pending === pending && PENDING_STEP_FILES.every((p) => r.files[p] !== undefined && present(r.files[p])));
}

/**
 * identity's proof of a move (round 70, the round-68-tests-reach report point 2): every log's replay record, verdicts
 * and snapshot entry hashed the same at `base` and at `tree` under the default readings, the pending logs' check's key
 * (test-inputs.ts logCheckKey) at each, and the logs hashed (the hold-outs a count only).
 */
export interface IdentityProof {
  readonly at: number;
  readonly worktree: string;
  readonly base: string;
  readonly tree: string;
  readonly basePending: string;
  readonly treePending: string;
  readonly logs: number;
  readonly holdouts: number;
}

/**
 * The files that shape the pending step's two files beside the entries identity hashes (tests/slow/pending.ts's
 * closure but @efsim/*: its suite, the entry, the Snapshot writer, the hold-outs' omitted keys): a proof needs them the
 * same at both sides (git pathspecs; tests/snapshot-file.test.ts checks the closure).
 */
export const PENDING_WRITERS = ["tests/slow/pending.ts", "tests/slow/logs-pending-*", "tests/logverdicts.ts", "tests/snapshot.ts", "scripts/accuracy.ts"] as const;

/** The identity proofs' file (every worktree's), beside the kept runs. */
function proofsFile(root = ROOT): string | undefined {
  const r = spawnSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: root, encoding: "utf8" });
  return r.status === 0 ? join(r.stdout.trim(), "efsim-identity-proofs.jsonl") : undefined;
}

/** Keeps identity's proof of a move (scripts/identity.ts, after "same"). */
export function keepIdentityProof(p: Omit<IdentityProof, "at" | "worktree">, file = proofsFile(), worktree = basename(ROOT)): void {
  if (file) appendFileSync(file, JSON.stringify({ at: Date.now(), worktree, ...p } satisfies IdentityProof) + "\n");
}

/**
 * The latest identity proof whose tree side's pending key is `pending` and whose base key a kept run has (`kept`:
 * keptPending), with that run: its pending-step files are this code's, as identity proved every entry the same.
 */
export function provenPending(pending: string, file = proofsFile(), kept: (key: string) => KeptRun | undefined = (k) => keptPending(k)): { readonly proof: IdentityProof; readonly kept: KeptRun } | undefined {
  if (!file || !existsSync(file)) return undefined;
  let found: { proof: IdentityProof; kept: KeptRun } | undefined;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    try {
      const p = line ? (JSON.parse(line) as IdentityProof) : undefined;
      const run = p?.treePending === pending ? kept(p.basePending) : undefined;
      if (p && run) found = { proof: p, kept: run };
    } catch {
      // a line being written
    }
  }
  return found;
}

/** Where a run takes the pending step's two files from instead of running it: their blob ids, and the line it says. */
export interface PendingSource {
  readonly files: Readonly<Record<string, string>>;
  readonly line: string;
}

/**
 * The pending step's files for a run whose pending logs' check reads `pending` (test-inputs.ts logCheckKey at HEAD),
 * from the first of: a kept run of the same key (keptPending), a move identity proved from a base with one
 * (provenPending), the files HEAD commits where premerge's log suite passed at their narrow keys (passedPending); or
 * undefined: the step runs.
 */
export function pendingSource(pending: string, root = ROOT, ref = "HEAD"): PendingSource | undefined {
  const runWords = (kept: KeptRun) => `the run of ${new Date(kept.at).toISOString().slice(0, 16)} in ${kept.worktree}`;
  const direct = keptPending(pending);
  if (direct) return { files: direct.files, line: `snapshots: the pending logs' check reads the same inputs as ${runWords(direct)} (test-inputs.ts logCheckKey: node scripts/test-inputs.ts --log-reach says why): its pending and hold-out files copied, the pending logs' step skipped (--fresh runs it)` };
  const proven = provenPending(pending);
  if (proven) return { files: proven.kept.files, line: provenLine(proven.proof, runWords(proven.kept)) };
  const passed = passedPending(root, undefined, ref);
  if (passed) return { files: passed.files, line: passedLine(passed.latest) };
  return undefined;
}

/**
 * The latest of `passes` when every file of `narrow` (a pending log test file → its narrow key, test-inputs.ts
 * logCheckFileKeys) has one at its key, else undefined (an empty `narrow` too).
 */
export function passesAt(narrow: ReadonlyMap<string, string>, passes: ReadonlyMap<string, ReadonlyMap<string, FilePass>>): FilePass | undefined {
  let latest: FilePass | undefined;
  for (const [file, key] of narrow) {
    const p = passes.get(file)?.get(key);
    if (!p) return undefined;
    if (!latest || p.at > latest.at) latest = p;
  }
  return latest;
}

/**
 * HEAD's committed pending and hold-out files (their blob ids, never read) where premerge's log suite passed at HEAD's
 * narrow keys (round 71, the round-70-friction-docs report point 1: a branch of scripts, docs and an engine comment
 * waited 29 min for the lock and replayed every pending log, its base having no kept snapshots run, though premerge had
 * passed the base's pending logs at the same inputs). A narrow key is the pending logs' check's inputs (logCheckKey) and
 * the blobs of the files it reads (LOG_CHECK_READS, the pending and hold-out verdicts among them): a pass there is
 * those committed files compared equal to that code's replay, so they are what the pending step writes. Undefined
 * where a file has no such pass, or the keys can't be read. `ref`: another commit's (identity's tree as queued).
 */
export function passedPending(root = ROOT, passes: ReadonlyMap<string, ReadonlyMap<string, FilePass>> = readFilePasses(testFilePassesFile(root)), ref = "HEAD"): { readonly files: Readonly<Record<string, string>>; readonly latest: FilePass } | undefined {
  try {
    const latest = passesAt(logCheckFileKeys(treeAt(ref, root)), passes);
    if (!latest) return undefined;
    const files: Record<string, string> = {};
    for (const p of PENDING_STEP_FILES) {
      const r = spawnSync("git", ["rev-parse", "--verify", "--quiet", `${ref}:${p}`], { cwd: root, encoding: "utf8" });
      if (r.status !== 0) return undefined;
      files[p] = r.stdout.trim();
    }
    return { files, latest };
  } catch {
    return undefined;
  }
}

/** The line a run taking HEAD's files on premerge's passes says. */
export function passedLine(latest: FilePass): string {
  return `snapshots: premerge's log suite passed every pending log at these inputs and these committed files (test-inputs.ts logCheckFileKeys; the latest pass ${new Date(latest.at).toISOString().slice(0, 16)} in ${latest.worktree}): HEAD's pending and hold-out files kept, the pending logs' step skipped (--fresh runs it)`;
}

/**
 * Why the pending logs' check's inputs at HEAD aren't those of the merge base with main (test-inputs.ts logReach: the
 * changed files, a comment-only edit not among them), said at queue time where the step will run (round 71, the
 * round-70-friction-docs report point 1: "no kept run read these inputs" named no file); [] where git or the keys fail.
 */
export function pendingReachLines(root = ROOT): string[] {
  try {
    const mb = spawnSync("git", ["merge-base", "HEAD", "main"], { cwd: root, encoding: "utf8" });
    if (mb.status !== 0) return [];
    const base = mb.stdout.trim();
    const r = logReach(treeAt(base, root), treeAt("HEAD", root));
    if (r.same) return [`snapshots: the pending logs' check reads the inputs of the merge base with main (${base.slice(0, 9)}), which no kept run or premerge pass covers`];
    const shown = r.reasons.slice(0, 8);
    return [`snapshots: the pending logs' check's inputs differ from the merge base with main (${base.slice(0, 9)}) by: ${shown.join(", ")}${r.reasons.length > shown.length ? ` and ${r.reasons.length - shown.length} more (node scripts/test-inputs.ts --log-reach)` : ""}`];
  } catch {
    return [];
  }
}

/**
 * identity's line where the log check reads the same inputs at --base and at `commit` (round 71, the
 * round-70-friction-docs report point 1: identity said "a move" and snapshots:update then replayed every pending log):
 * what snapshots:update at that code takes the pending step's files from (pendingSource), or that it runs the step.
 */
export function snapshotsPlanLine(commit: string, root = ROOT): string {
  try {
    const src = pendingSource(logCheckKey(treeAt(commit, root)).key, root, commit);
    return src ? `identity: snapshots:update at this code skips the pending logs' step: ${src.line.replace(/^snapshots: /, "")}` : "identity: no kept snapshots run, identity proof or premerge pass covers these pending inputs: snapshots:update at this code runs the pending logs' step";
  } catch (e) {
    return `identity: what snapshots:update takes wasn't worked out (${e instanceof Error ? e.message.split("\n")[0] : String(e)})`;
  }
}

/** The line a run copying a proven move's base files says. */
export function provenLine(p: IdentityProof, run: string): string {
  return `snapshots: pending step reused from ${p.base.slice(0, 9)}: identity proved a move (${new Date(p.at).toISOString().slice(0, 16)} in ${p.worktree}: ${p.logs} development log(s) and ${p.holdouts} hold-out(s), each replay record, verdict and snapshot entry the same), so the pending and hold-out files of ${run}, which read the base's inputs, are copied; the pending logs' step skipped (--fresh runs it)`;
}

/**
 * What identity says after keeping a proof: whether a kept run of the base's pending key is there for snapshots:update
 * to copy (`kept`), or how to make one.
 */
export function proofLine(base: string, kept: KeptRun | undefined): string {
  return kept
    ? `identity: a proof of the move kept: snapshots:update at this tree copies the pending step's files of the kept run of ${new Date(kept.at).toISOString().slice(0, 16)} in ${kept.worktree} (${base}'s inputs) instead of replaying the pending logs`
    : `identity: a proof of the move kept, but no kept snapshots run read ${base}'s pending inputs: snapshots:update runs the pending step (a snapshots:update at ${base} keeps one)`;
}

/** Keeps a full run's files (as blobs in the object store) under its input key, and the pending logs' check's key. */
function keepRun(key: string, pending?: string): void {
  const file = runsFile();
  if (!file) return;
  const files: Record<string, string> = {};
  for (const p of keptPaths()) {
    const r = spawnSync("git", ["hash-object", "-w", "--", p], { cwd: ROOT, encoding: "utf8" });
    if (r.status !== 0) return;
    files[p] = r.stdout.trim();
  }
  appendFileSync(file, JSON.stringify({ key, files, at: Date.now(), worktree: basename(ROOT), commit: headCommit(), ...(pending ? { pending } : {}) } satisfies KeptRun) + "\n");
}

/** Every full run kept, the oldest first. */
export function keptRuns(file = runsFile()): KeptRun[] {
  if (!file || !existsSync(file)) return [];
  return readFileSync(file, "utf8").split("\n").flatMap((line) => {
    try {
      return line ? [JSON.parse(line) as KeptRun] : [];
    } catch {
      return []; // a line being written
    }
  });
}

/** The latest kept run of a key, if any. */
export function keptRun(key: string, file = runsFile()): KeptRun | undefined {
  return keptRuns(file).findLast((r) => r.key === key);
}

/**
 * A kept run of the tree's inputs: the files current (0, nothing to do), or put back from its blobs and the run's end
 * run; undefined when there is none (the run goes on).
 */
async function reuseKept(ref: string): Promise<number | undefined> {
  const key = snapshotInputs();
  const kept = key ? keptRun(key) : undefined;
  if (!kept) return undefined;
  const when = `${new Date(kept.at).toISOString().slice(0, 16)} in ${kept.worktree}`;
  const differ = Object.entries(kept.files).filter(([p, id]) => {
    const f = join(ROOT, p);
    return !existsSync(f) || blobId(readFileSync(f)) !== id;
  });
  if (!differ.length) {
    process.stdout.write(`snapshots: current: what every snapshot suite reads is as at the run of ${when}, and the files are that run's (scripts/test-inputs.ts keys; --fresh runs anyway)\n`);
    return doneJob("snapshots", `against ${ref}: current (kept run)`, async () => 0);
  }
  const missing = differ.filter(([, id]) => spawnSync("git", ["cat-file", "-e", id], { cwd: ROOT }).status !== 0);
  if (missing.length) return undefined;
  return doneJob("snapshots", `against ${ref}: put back from a kept run`, async (run) => {
    for (const [p, id] of differ) writeFileSync(join(ROOT, p), execFileSync("git", ["cat-file", "blob", id], { cwd: ROOT, maxBuffer: 512 << 20 }));
    process.stdout.write(`snapshots: what every snapshot suite reads is as at the run of ${when}: its ${differ.length} file(s) put back from the object store, nothing regenerated (--fresh runs anyway). Changes against ${ref}:\n`);
    return regenerated(ref, run, true);
  });
}

async function main(argv: string[]): Promise<number> {
  // The run under the lock: its queue-time record decides everything, no flag is read again (round 72).
  const queued = testLockFile() ? null : readQueuedRun();
  if (queued) return doneJob("snapshots", `against ${queued.ref}${queued.fromMeasure ? `, from the measure ${relative(ROOT, queued.fromMeasure)}` : ""}`, (run, onKill) => regenerate(queued, run, onKill));
  const fresh = argv.includes("--fresh");
  const noPreflight = argv.includes("--no-preflight");
  // Decided once, before the queue: the run under the lock reads it from its record (QueuedRun.stopIfMainMoved).
  const stops = stopsForMain(argv);
  argv = stops.argv.filter((a) => a !== "--fresh" && a !== "--no-preflight");
  const fi = argv.indexOf("--from-measure");
  const fromMeasure = fi >= 0 ? argv[fi + 1] : undefined;
  const others = fi >= 0 ? [...argv.slice(0, fi), ...argv.slice(fi + 2)] : argv;
  const costs = others[0] === "--costs";
  const rest = costs ? others.slice(1) : others;
  if (rest.length > 1 || rest.some((a) => a.startsWith("-")) || (fi >= 0 && (fromMeasure === undefined || fromMeasure.startsWith("-"))) || (costs && fromMeasure !== undefined)) {
    process.stderr.write("usage: node scripts/snapshots.ts [--costs | --from-measure <dir>] [--fresh] [--stop-if-main-moved | --no-stop-if-main-moved] [--no-preflight] [ref]\n");
    return 2;
  }
  // Before the queue (round 66): what would make the premerge after it refuse, or the run count for nothing.
  if (testLockFile() && !noPreflight) {
    const problems = preflight("main", snapshotsCount);
    if (problems.length) {
      for (const p of problems) process.stderr.write(`snapshots: FIX FIRST: ${p}\n`);
      process.stderr.write(`snapshots: ${problems.length} thing(s) to fix before the run counts (--no-preflight runs anyway)\n`);
      process.stdout.write(`${doneLine("snapshots", "fail")}\n`);
      return 1;
    }
  }
  const ref = rest[0] ?? "HEAD";
  if (spawnSync("git", ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`], { cwd: ROOT }).status !== 0) {
    process.stderr.write(`snapshots: no commit ${ref}\n`);
    return 2;
  }
  // Round 64 (the round-63-gilberta-camille report point 3): said before the queue (and again with the lock taken).
  if (testLockFile() && mainMovedStop(stops.stop, " (at queue time)")) {
    process.stdout.write(`${doneLine("snapshots", "partial")}\n`);
    return PARTIAL;
  }
  if (!fresh && !costs && testLockFile()) {
    const reused = await reuseKept(ref);
    if (reused !== undefined) return reused;
  }
  const measured = fromMeasure !== undefined ? resolve(fromMeasure) : undefined;
  if (measured !== undefined) {
    // Checked now, before the queue; under the lock the tree is watched against the code as queued, as always.
    const m = measuredCode(measured);
    if ("problem" in m) {
      process.stderr.write(`snapshots: --from-measure: ${m.problem}\n`);
      process.stdout.write("EFSIM-DONE snapshots fail\n");
      return 2;
    }
    const now = codeKey();
    const moved = now.key === m.key ? [] : measureMoved(m, now);
    if (moved.length) {
      process.stderr.write(`snapshots: --from-measure: the measure's code (${m.label}) isn't the tree's (${moved.join(", ")}; ${NOT_MEASURED_WORDS} don't count): measure this tree, or run snapshots:update without it\n`);
      process.stdout.write("EFSIM-DONE snapshots fail\n");
      return 2;
    }
    if (now.key !== m.key) process.stderr.write(`snapshots: --from-measure: the tree differs from the measure's code only in ${NOT_MEASURED_WORDS}: taken\n`);
    if (testLockFile()) process.stderr.write(`snapshots: --from-measure ${relative(ROOT, measured)}: the measure's code is this tree's; the pending logs' step skipped (its files from the measure)\n`);
  }
  // The whole run under the lock, once: this script again, with EFSIM_TEST_LOCK_HELD=1 (testLockFile is then undefined).
  const k = codeKey();
  const record = (more: Pick<QueuedRun, "inputs" | "pending">): QueuedRun => ({ code: { key: k.key, paths: [...k.paths] }, ...more, fresh, stopIfMainMoved: stops.stop, costs, ...(measured !== undefined ? { fromMeasure: measured } : {}), ref });
  if (testLockFile()) {
    const inputs = snapshotInputs();
    // The pending logs' check's own key (round 60): kept with the run, and its step's files taken from a kept run of
    // the same key unless --fresh (or --costs, --from-measure: their own pending step).
    const pending = pendingInputs();
    // Said now, before the wait (round 71): the pending step's files copied, or why the step will run and what changed.
    if (!fresh && !costs && measured === undefined) {
      const src = pending ? pendingSource(pending) : undefined;
      if (src) process.stderr.write(`${src.line.replace(/^snapshots: /, "snapshots: at queue time: ")}\n`);
      else {
        const why = pendingStepWhy({ costs, fromMeasure: false, fresh, key: pending, kept: false });
        if (why) process.stderr.write(`${why.replace(/^snapshots: /, "snapshots: at queue time: ")}\n`);
        if (pending) for (const l of pendingReachLines()) process.stderr.write(`${l}\n`);
      }
    }
    const run = record({ ...(inputs ? { inputs } : {}), ...(pending ? { pending } : {}) });
    process.env[QUEUED_ENV] = writeQueuedRun(run);
    process.stderr.write(`snapshots: the code is checked against the tree as queued (the content of ${k.paths.size} file(s); docs, *.md, scripts/probes/ and ${NOT_RUN_WORDS} left out), every 20 s while it waits: don't edit code while it waits or runs (docs, probes and ${NOT_RUN_WORDS} may change; a commit of the same tree is no change)\n`);
    // While it waits (round 25): a change gives the wait up at once, rather than a refusal when the lock comes.
    let mainMovedMeanwhile = false;
    const check = () => {
      const now = codeKey();
      const moved = now.key === k.key ? [] : runMoved(k, now);
      if (moved.length) return `the code changed since the run was queued (${moved.join(", ")}; ${NOT_RUN_WORDS} don't count): commit or set the edits aside, then queue it again`;
      // --stop-if-main-moved: main moved while it waited (round 64): a merge is due before the run counts.
      if (!run.stopIfMainMoved) return null;
      const s = stopForMain("snapshots", "waiting", mainMoved(ROOT), true);
      mainMovedMeanwhile = s.stop;
      return s.stop ? s.why : null;
    };
    const status = await runLockedAsync([process.execPath, fileURLToPath(import.meta.url), ...argv], { kind: "tests", who: "snapshots", done: "snapshots", label: "snapshots", check });
    if (status === GAVE_UP) process.stdout.write(`${doneLine("snapshots", mainMovedMeanwhile ? "partial" : "fail")}\n`);
    return status === GAVE_UP && mainMovedMeanwhile ? PARTIAL : status;
  }
  // No lock to take (EFSIM_NO_TEST_LOCK, a parent's lock): the record made here, kept by nothing.
  return doneJob("snapshots", `against ${ref}${measured ? `, from the measure ${relative(ROOT, measured)}` : ""}`, (run, onKill) => regenerate(record({}), run, onKill));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  // The progress reporter's `EFSIM-DONE vitest …` line stays out of this output: its last EFSIM-DONE line is its own.
  // The command's alone (round 72, the round-71-guard-registries report point 4: at the module's top it reached every
  // importer; tests/script-side-effects.test.ts).
  process.env["EFSIM_PROGRESS_DONE"] = "0";
  void main(process.argv.slice(2)).then((c) => (process.exitCode = c));
}
