// The measure workers' answers kept by what decides them (round 25: the test lock's queue was the round's largest
// cost, and half of every measure was a base run some measure had made before: the merge base with main, measured by
// every agent on it, or the same --base twice in one task, the cooldowns report point 3). An answer (a log's snapshot
// entry, its placement signature, its negative control, its identity hashes) depends only on
//   - the code: every file under the measured tree's packages/ (node_modules and dot folders left out) and schemas/,
//     the worker's answer format (scripts/measure-format.ts ANSWER_FORMAT, since round 30 in place of the worker's
//     text: a describing extra added keeps every kept answer) and scripts/code-errors.ts, the game
//     data the tree reads (its commit's gitlinks, and its packages/data/versions.json among the files: each tree reads
//     its own commit's data, scripts/at-commit.ts linkTreeData; EFSIM_DATA_DIR when set) and Node's version;
//   - the job: its kind and options (hits, factors), the kind's own format (measure-format.ts JOB_FORMATS, round 33:
//     one kind reworked keeps the others' answers), the fixture file's content, the readings (--assume, a variant's).
// The replay is deterministic in these (scripts/identity.ts rests on it), so a kept answer is the run's exact result.
// A hits job is keyed apart from the plain one, so measure --hits measures every log plain first and the moved logs'
// hits jobs after (measure.ts hitsPass; round 40, the round-39-combo-hold report point 1): a plain base run serves it.
// Kept under the main checkout's node_modules/.cache/efsim/measure-answers/<code key>/<job key>.json, shared by every
// worktree; file names are hashes, so a listing names no log (a hold-out's entry is kept like the others, its key
// inside the file only, never printed). The CACHE_KEEP most recently used code keys are kept. EFSIM_NO_ANSWER_CACHE=1
// (or measure --fresh) neither reads nor writes it; errors are never kept.
//
// Usage (a library: scripts/measure.ts and scripts/identity.ts pass it to pool()):
//   node scripts/answer-cache.ts --status      the cache's code keys, their answers and sizes
//   node scripts/answer-cache.ts --clear       empties it
//   node scripts/answer-cache.ts --worker-blob [--write]
//                                              scripts/measure-worker.ts's blob id against measure-format.ts WORKER_BLOB;
//                                              --write sets WORKER_BLOB to it, ANSWER_FORMAT and JOB_FORMATS untouched (the
//                                              bump stays the change's decision: measure-format.ts's header; round 44, the
//                                              round-42-tools report point 2: the blob was read off a failing test)

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { mainCheckoutOf } from "../packages/data/src/checkout.ts";
import { ANSWER_FORMAT, JOB_FORMATS, WORKER_BLOB } from "./measure-format.ts";
import { printHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** Code keys kept (the most recently used first). */
export const CACHE_KEEP = 24;

/** The cache folder: the main checkout's node_modules/.cache/efsim/measure-answers (EFSIM_CACHE_DIR's, when set). */
export function answerCacheDir(root = ROOT): string {
  const base = process.env["EFSIM_CACHE_DIR"] || join(mainCheckoutOf(root) ?? root, "node_modules", ".cache", "efsim");
  return join(base, "measure-answers");
}

export const answerCacheOff = () => {
  const v = process.env["EFSIM_NO_ANSWER_CACHE"];
  return v !== undefined && v !== "" && v !== "0";
};

/** Every file under a folder, sorted, node_modules and dot entries left out (relative paths). */
function filesUnder(dir: string, rel = ""): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    if (e.name === "node_modules" || e.name.startsWith(".")) continue;
    const p = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...filesUnder(join(dir, e.name), p));
    else if (e.isFile()) out.push(p);
  }
  return out;
}

/** A file's content as git hashes it (its blob id): a file on disk and as committed key alike. */
export const blobId = (content: Buffer) => createHash("sha1").update(`blob ${content.length}\0`).update(content).digest("hex");

/** The code folders a key reads. */
const CODE_DIRS = ["packages", "schemas"];
/** Whether a path under the code folders is code (node_modules and dot entries aren't: filesUnder). */
const codePath = (p: string) => !p.split("/").some((part) => part === "node_modules" || part.startsWith("."));

/**
 * The code key of a list of (path, blob id) pairs (sorted by path), with the worker's own files and the game data: the
 * commit's gitlinks (`git ls-tree <commit> data/`; its registry, packages/data/versions.json, is among the files).
 */
function keyOf(files: readonly (readonly [string, string])[], gitlinks: string): string {
  const h = createHash("sha256").update(`efsim-measure-answers 4\0${process.version}\0`);
  for (const [p, b] of files) h.update(`${p}\0${b}\0`);
  // The worker by its answer format, not its text (scripts/measure-format.ts: a new describing extra keeps the key).
  h.update(`answer format\0${ANSWER_FORMAT}\0`);
  for (const f of ["scripts/code-errors.ts"]) h.update(`${f}\0${blobId(readFileSync(join(ROOT, f)))}\0`);
  h.update(`gitlinks\0${gitlinks}\0EFSIM_DATA_DIR\0${process.env["EFSIM_DATA_DIR"] ?? ""}\0`);
  return h.digest("hex").slice(0, 32);
}

/** A commit's data gitlinks as one text (git ls-tree <commit> data/, the submodules only), run in `cwd`; "none" outside git (a test's folder). */
function gitlinksOf(commit: string, cwd: string): string {
  const out = spawnSync("git", ["ls-tree", commit, "data/"], { cwd, encoding: "utf8" });
  if (out.status !== 0) return "none";
  return out.stdout.split("\n").filter((l) => l.startsWith("160000 ")).sort().join("\n");
}

const byPath = (a: readonly [string, string], b: readonly [string, string]) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);

/** The key of a tree's code as the workers read it (see the top of this file): its files on disk. */
export function treeCodeKey(tree: string): string {
  const files = CODE_DIRS.flatMap((dir) => filesUnder(join(tree, dir)).map((f) => [`${dir}/${f}`, blobId(readFileSync(join(tree, dir, f)))] as const));
  return keyOf(files.sort(byPath), gitlinksOf("HEAD", tree));
}

/** The (path → blob id) of a commit's files under some folders (git ls-tree), without a checkout. */
export function commitBlobs(commit: string, dirs: readonly string[], root = ROOT): Map<string, string> {
  const out = spawnSync("git", ["ls-tree", "-r", "-z", commit, "--", ...dirs], { cwd: root, encoding: "utf8", maxBuffer: 256 << 20 });
  if (out.status !== 0) throw new Error(`git ls-tree ${commit}: ${out.stderr.trim()}`);
  const map = new Map<string, string>();
  for (const line of out.stdout.split("\0")) {
    const m = /^\d+ blob ([0-9a-f]+)\t(.+)$/s.exec(line);
    if (m) map.set(m[2] as string, m[1] as string);
  }
  return map;
}

/** The key treeCodeKey gives a checkout of a commit, from git alone (measure's queue-time check, round 25). */
export function commitCodeKey(commit: string, root = ROOT): string {
  return keyOf([...commitBlobs(commit, CODE_DIRS, root)].filter(([p]) => codePath(p)).sort(byPath), gitlinksOf(commit, root));
}

/**
 * What a job's key reads: the job without its fixtures folder (the fixture's content instead), every other field of
 * it (its options: hits, factors), and the readings.
 */
export interface CacheableJob {
  readonly key: string;
  readonly what: string;
  readonly fixtures?: string | undefined;
}

export interface AnswerCache {
  /** The kept answer of a job, or undefined. */
  get(job: CacheableJob): unknown;
  /** Whether a job's answer is kept, without reading it. */
  has(job: CacheableJob): boolean;
  put(job: CacheableJob, answer: unknown): void;
  /** Answers read from it and written to it so far. */
  readonly stats: { hits: number; writes: number };
}

/**
 * The cache of one tree's answers under some readings, or undefined when it is off. `fixturesOf(job)` is the folder
 * a job's fixture is read from (the tree's own unless the job names another).
 */
export function answerCache(tree: string, assume: Readonly<Record<string, string>>, dir = answerCacheDir()): AnswerCache | undefined {
  if (answerCacheOff()) return undefined;
  const fixtureHash = new Map<string, string>();
  // A job without a fixture (identity.ts's "data": the compiled data) hashes none.
  const fixtureOf = (job: CacheableJob) => {
    const file = join(job.fixtures ?? join(tree, "fixtures"), job.key);
    let fx = fixtureHash.get(file);
    if (fx === undefined) fixtureHash.set(file, (fx = existsSync(file) && statSync(file).isFile() ? blobId(readFileSync(file)) : "none"));
    return fx;
  };
  return cacheAt(treeCodeKey(tree), assume, fixtureOf, dir);
}

/**
 * The cache of a commit's answers, keyed from git alone (commitCodeKey, the fixtures' blob ids), for measure's check
 * at queue time of how much of a run is kept already; `fixtureBlob(job)` gives a job's fixture's blob id.
 */
export function commitAnswerCache(commit: string, assume: Readonly<Record<string, string>>, fixtureBlob: (job: CacheableJob) => string, dir = answerCacheDir()): AnswerCache | undefined {
  if (answerCacheOff()) return undefined;
  return cacheAt(commitCodeKey(commit), assume, fixtureBlob, dir);
}


/** A job kind's own answer format (measure-format.ts JOB_FORMATS; 1 for a kind not listed). */
export function jobFormat(what: string, formats: Readonly<Record<string, number>> = JOB_FORMATS): number {
  return formats[what] ?? 1;
}

function cacheAt(code: string, assume: Readonly<Record<string, string>>, fixtureOf: (job: CacheableJob) => string, dir: string): AnswerCache {
  const folder = join(dir, code);
  const readings = Object.entries(assume).sort(([a], [b]) => (a < b ? -1 : 1));
  const jobKey = (job: CacheableJob): string => {
    const fx = fixtureOf(job);
    const { fixtures: _f, ...rest } = job;
    const options = Object.entries(rest).sort(([a], [b]) => (a < b ? -1 : 1));
    // The kind's own format (measure-format.ts JOB_FORMATS, round 33): at 1 the key is the one before it existed.
    const format = jobFormat(job.what);
    return createHash("sha256").update(JSON.stringify(format > 1 ? [options, fx, readings, format] : [options, fx, readings])).digest("hex").slice(0, 40);
  };
  const stats = { hits: 0, writes: 0 };
  let touched = false;
  return {
    stats,
    has: (job) => existsSync(join(folder, `${jobKey(job)}.json`)),
    get(job) {
      const f = join(folder, `${jobKey(job)}.json`);
      if (!existsSync(f)) return undefined;
      try {
        const a = JSON.parse(readFileSync(f, "utf8")) as unknown;
        stats.hits++;
        if (!touched) {
          touched = true;
          const now = new Date();
          utimesSync(folder, now, now);
        }
        return a;
      } catch {
        return undefined; // being written elsewhere, or damaged: computed again
      }
    },
    put(job, answer) {
      try {
        if (!existsSync(folder)) {
          mkdirSync(folder, { recursive: true });
          prune(dir);
        }
        const f = join(folder, `${jobKey(job)}.json`);
        const tmp = `${f}.${process.pid}.tmp`;
        writeFileSync(tmp, JSON.stringify(answer));
        renameSync(tmp, f);
        stats.writes++;
      } catch {
        // only a cache
      }
    },
  };
}

/** Keeps the CACHE_KEEP most recently used code keys. */
function prune(dir: string): void {
  const keys = readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => ({ d: join(dir, e.name), t: statSync(join(dir, e.name)).mtimeMs }))
    .sort((a, b) => b.t - a.t);
  for (const k of keys.slice(CACHE_KEEP)) rmSync(k.d, { recursive: true, force: true });
}

/** One line per code key: its answers and size, the most recently used first. */
export function cacheStatus(dir = answerCacheDir()): string[] {
  if (!existsSync(dir)) return [`answer cache: empty (${dir})`];
  const keys = readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => {
      const d = join(dir, e.name);
      const files = readdirSync(d).filter((f) => f.endsWith(".json"));
      return { name: e.name, t: statSync(d).mtimeMs, n: files.length, bytes: files.reduce((s, f) => s + statSync(join(d, f)).size, 0) };
    })
    .sort((a, b) => b.t - a.t);
  const mb = (b: number) => `${(b / 1e6).toFixed(1)} MB`;
  return [`answer cache: ${keys.length} code key(s) (at most ${CACHE_KEEP}), ${mb(keys.reduce((s, k) => s + k.bytes, 0))} in ${dir}`, ...keys.map((k) => `  ${k.name.slice(0, 12)}  ${String(k.n).padStart(4)} answer(s)  ${mb(k.bytes).padStart(9)}  used ${new Date(k.t).toISOString().slice(0, 16)}`)];
}

/** scripts/measure-worker.ts's blob id now (what tests/answer-cache.test.ts compares with measure-format.ts WORKER_BLOB). */
export const workerBlobNow = (root = ROOT) => blobId(readFileSync(join(root, "scripts/measure-worker.ts")));

/**
 * measure-format.ts's text with WORKER_BLOB set to `blob` (only that line: ANSWER_FORMAT and JOB_FORMATS are the
 * change's decision); throws when the line isn't there in its one form.
 */
export function withWorkerBlob(formatText: string, blob: string): string {
  const re = /^export const WORKER_BLOB = "[0-9a-f]*";$/m;
  if (!re.test(formatText)) throw new Error('measure-format.ts: no line `export const WORKER_BLOB = "…";`');
  return formatText.replace(re, `export const WORKER_BLOB = "${blob}";`);
}

/** `--worker-blob [--write]`: the lines it prints (and, with write, measure-format.ts rewritten). */
function workerBlobMain(write: boolean): string[] {
  const now = workerBlobNow();
  if (now === WORKER_BLOB) return [`WORKER_BLOB ${now}: measure-format.ts names scripts/measure-worker.ts's text already`];
  const decide = `ANSWER_FORMAT (${ANSWER_FORMAT}) and JOB_FORMATS untouched: bump one by hand if an answer is computed differently (scripts/measure-format.ts's header)`;
  if (!write) return [`WORKER_BLOB ${WORKER_BLOB} in scripts/measure-format.ts; scripts/measure-worker.ts is ${now} now`, `set it: node scripts/answer-cache.ts --worker-blob --write (${decide})`];
  const file = join(ROOT, "scripts/measure-format.ts");
  writeFileSync(file, withWorkerBlob(readFileSync(file, "utf8"), now));
  return [`WORKER_BLOB set to ${now} in scripts/measure-format.ts (was ${WORKER_BLOB}); ${decide}`];
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  if (printHelp(argv, import.meta.url)) process.exit(0);
  if (argv[0] === "--worker-blob") process.stdout.write(workerBlobMain(argv.includes("--write")).join("\n") + "\n");
  else if (argv[0] === "--clear") {
    rmSync(answerCacheDir(), { recursive: true, force: true });
    process.stdout.write("answer cache: cleared\n");
  } else if (argv[0] === "--status" || !argv.length) process.stdout.write(cacheStatus().join("\n") + "\n");
  else {
    process.stderr.write("usage: node scripts/answer-cache.ts [--status | --clear | --worker-blob [--write]]\n");
    process.exitCode = 2;
  }
}
