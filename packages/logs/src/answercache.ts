// The measure workers' answers kept by what decides them (round 25: the test lock's queue was the round's largest
// cost, and half of every measure was a base run some measure had made before: the merge base with main, measured by
// every agent on it, or the same --base twice in one task, the cooldowns report point 3). An answer (a log's snapshot
// entry, its placement signature, its negative control, its identity hashes) depends only on
//   - the code: every file under the measured tree's packages/ (node_modules and dot folders left out, this module
//     and measuredrecords.ts: KEY_LEFT_OUT, and packages/cli and packages/lean, which no worker reads: KeyFor) and
//     schemas/, the workers' answer format (ANSWER_FORMAT below, since round
//     30 in place of the worker's text: a describing extra added keeps every kept answer) and scripts/code-errors.ts,
//     the game data the tree reads (its commit's gitlinks, and its packages/data/versions.json among the files: each
//     tree reads its own commit's data, scripts/at-commit.ts linkTreeData; EFSIM_DATA_DIR when set), what tables.json
//     lists and no fetch has brought yet (listedNotFetched, round 127) and Node's version;
//   - the job: its kind and options (hits, factors), the kind's own format (JOB_FORMATS below, round 33: one kind
//     reworked keeps the others' answers), the fixture file's content, the readings (--assume, a variant's).
// The replay is deterministic in these (scripts/identity.ts rests on it), so a kept answer is the run's exact result.
// A hits job is keyed apart from the plain one, so measure --hits measures every log plain first and the moved logs'
// hits jobs after (measure.ts hitsPass; round 40, the round-39-combo-hold report point 1): a plain base run serves it.
// Kept under the main checkout's node_modules/.cache/efsim/measure-answers/<code key>/<job key>.json, shared by every
// worktree; file names are hashes, so a listing names no log (a hold-out's entry is kept like the others, its key
// inside the file only, never printed). The CACHE_KEEP most recently used code keys are kept. EFSIM_NO_ANSWER_CACHE=1
// (or measure --fresh) neither reads nor writes it; errors are never kept.
//
// Round 46 (the round-44-tools report point 1: the CLI reached the answer cache only by importing scripts/ at run
// time): a module of @efsim/logs, so packages/cli/src/measured.ts reads measure's kept records with one typed call;
// scripts/answer-cache.ts re-exports it (its --status, --clear and --worker-blob stay there). What writes the answers
// (scripts/measure-worker.ts, scripts/measure-jobs/) stays in scripts/; the formats a change there decides are here,
// because the key reads them (scripts/measure-format.ts says when to bump which).

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { findPinsDir, mainCheckoutOf, parseRegistry, SOURCE_REPOS } from "@efsim/data";

/** The repository root this module is in (packages/logs/src → the root). */
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

/**
 * The workers' answer format: bumped when every kind's answer is computed differently (scripts/measure-format.ts's
 * header says when). The code key reads its value, not this file (KEY_LEFT_OUT).
 */
export const ANSWER_FORMAT = 1;

/**
 * Each job kind's own format (MeasureJob.what): bumped when only that kind's answer is computed differently. A kind at
 * 1 keys as it did before the field existed (cacheAt's jobKey), so adding a kind here invalidates nothing.
 */
export const JOB_FORMATS: Readonly<Record<string, number>> = { entry: 1, placement: 1, negative: 1, identity: 2, data: 1, "data-parts": 1, totals: 1, unaided: 1 };

/** Code keys kept (the most recently used first). */
export const CACHE_KEEP = 24;

/**
 * Files under the code folders the code key leaves out (round 46): the answer cache's own modules, which key and read
 * the answers but compute none (the formats they hold are hashed by value: ANSWER_FORMAT in keyOf, a kind's format in
 * its job key), so moving them into packages/ or editing them keeps every kept answer. Nothing a replay runs may import
 * them (tests/answer-cache.test.ts checks it).
 */
export const KEY_LEFT_OUT: ReadonlySet<string> = new Set(["packages/logs/src/answercache.ts", "packages/logs/src/measuredrecords.ts"]);

/**
 * What an answer comes from: a "log" by the measure workers (measure, identity and the views reading their records),
 * which reach nothing of packages/cli and packages/lean (tests/answer-cache.test.ts), so that a change there alone
 * keeps the logs' answers; or a "fight" the CLI's code or the lean core plays (scripts/team-pages.ts), which goes by
 * all of packages/.
 */
export type KeyFor = "log" | "fight";
/** The packages only a fight's key reads. */
const FIGHTS_ONLY = /^packages\/(?:cli|lean)\//;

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
/** Whether a path under the code folders is code a key reads (node_modules and dot entries aren't: filesUnder; nor KEY_LEFT_OUT). */
const codePath = (p: string, of: KeyFor) => !KEY_LEFT_OUT.has(p) && !(of === "log" && FIGHTS_ONLY.test(p)) && !p.split("/").some((part) => part === "node_modules" || part.startsWith("."));
/** Whether a changed file makes the logs' kept answers stale. */
export const inLogKey = (p: string): boolean => CODE_DIRS.some((dir) => p.startsWith(`${dir}/`)) && codePath(p, "log");

/**
 * The code key of a list of (path, blob id) pairs (sorted by path), with the worker's own files and the game data: the
 * commit's gitlinks (`git ls-tree <commit> data/`; its registry, packages/data/versions.json, is among the files).
 */
function keyOf(files: readonly (readonly [string, string])[], gitlinks: string, notFetched: readonly string[]): string {
  const h = createHash("sha256").update(`efsim-measure-answers 4\0${process.version}\0`);
  for (const [p, b] of files) h.update(`${p}\0${b}\0`);
  // The worker by its answer format, not its text (scripts/measure-format.ts: a new describing extra keeps the key).
  h.update(`answer format\0${ANSWER_FORMAT}\0`);
  for (const f of ["scripts/code-errors.ts"]) h.update(`${f}\0${blobId(readFileSync(join(ROOT, f)))}\0`);
  h.update(`gitlinks\0${gitlinks}\0EFSIM_DATA_DIR\0${process.env["EFSIM_DATA_DIR"] ?? ""}\0`);
  // Nothing is added where everything listed is there, so the answers kept before round 127 stand.
  if (notFetched.length) h.update(`not fetched\0${notFetched.join("\0")}\0`);
  return h.digest("hex").slice(0, 32);
}

/**
 * What a tree's packages/data/tables.json lists that a kept version's data folder hasn't fetched, as "<version>
 * <pattern>" (`read`: a repository file's text in that tree or commit, undefined where it has none). The loaders
 * compile what is there and skip a listed file that isn't, so the same code gives other data once `fetch-data` has
 * run: an answer or a test's pass kept before would come back wrong after (round 127, shown with the "data" job and
 * one boss's SkillData). A sparse checkout is asked for its patterns, not for each file: files removed or edited by
 * hand aren't seen. A checkout without patterns is a whole one, and a version without a folder is no version anything
 * was computed on.
 */
export function listedNotFetched(read: (path: string) => string | undefined, root = ROOT): string[] {
  const [registry, listed] = [read("packages/data/versions.json"), read("packages/data/tables.json")];
  if (registry === undefined || listed === undefined) return [];
  const t = JSON.parse(listed) as { readonly tables: readonly string[]; readonly json: Readonly<Record<string, readonly string[]>> };
  const { newest, versions } = parseRegistry(registry);
  const out: string[] = [];
  for (const v of versions) {
    const dir = (v.id === newest && process.env["EFSIM_DATA_DIR"]) || findPinsDir(v.pins, root);
    if (!dir) continue;
    for (const s of Object.values(SOURCE_REPOS)) {
      const sparse = join(dir, s.repo, ".git", "info", "sparse-checkout");
      if (!existsSync(sparse)) continue;
      const has = new Set(readFileSync(sparse, "utf8").split("\n"));
      // The patterns scripts/fetch-data.ts sets (patternsOf); only rmxlinux has the Json/ files.
      const want = [...t.tables.map((n) => `/${s.tables}/${n}.json`), ...(s === SOURCE_REPOS.rmxlinux ? Object.entries(t.json).flatMap(([d, globs]) => globs.map((g) => `/Json/${d}/${g}.json`)) : [])];
      out.push(...want.filter((p) => !has.has(p)).map((p) => `${v.id} ${p}`));
    }
  }
  return out;
}

/** listedNotFetched's `read` of a checkout's files. */
export const readOnDisk = (tree: string) => (path: string): string | undefined => (existsSync(join(tree, path)) ? readFileSync(join(tree, path), "utf8") : undefined);
/** listedNotFetched's `read` of a commit's files. */
export const readAtCommit = (commit: string, cwd: string) => (path: string): string | undefined => {
  const shown = spawnSync("git", ["show", `${commit}:${path}`], { cwd, encoding: "utf8" });
  return shown.status === 0 ? shown.stdout : undefined;
};

/** A commit's data gitlinks as one text (git ls-tree <commit> data/, the submodules only), run in `cwd`; "none" outside git (a test's folder). */
function gitlinksOf(commit: string, cwd: string): string {
  const out = spawnSync("git", ["ls-tree", commit, "data/"], { cwd, encoding: "utf8" });
  if (out.status !== 0) return "none";
  return out.stdout.split("\n").filter((l) => l.startsWith("160000 ")).sort().join("\n");
}

const byPath = (a: readonly [string, string], b: readonly [string, string]) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);

/** The key of a tree's code (see the top of this file, and KeyFor): its files on disk. */
export function treeCodeKey(tree: string, of: KeyFor = "log"): string {
  const files = CODE_DIRS.flatMap((dir) => filesUnder(join(tree, dir)).map((f) => `${dir}/${f}`).filter((p) => codePath(p, of)).map((p) => [p, blobId(readFileSync(join(tree, p)))] as const));
  return keyOf(files.sort(byPath), gitlinksOf("HEAD", tree), listedNotFetched(readOnDisk(tree), tree));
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

/** The key treeCodeKey gives a checkout of a commit for its logs, from git alone (measure's queue-time check, round 25). */
export function commitCodeKey(commit: string, root = ROOT): string {
  return keyOf([...commitBlobs(commit, CODE_DIRS, root)].filter(([p]) => codePath(p, "log")).sort(byPath), gitlinksOf(commit, root), listedNotFetched(readAtCommit(commit, root), root));
}

/**
 * What a job's key reads: the job without its fixtures folder (the fixture's content instead) and without a totals
 * job's variant trees' paths (their code keys, `variantCodes`, instead: round 62), every other field of it (its
 * options: hits, factors), and the readings.
 */
export interface CacheableJob {
  readonly key: string;
  readonly what: string;
  readonly fixtures?: string | undefined;
  readonly variants?: readonly string[] | undefined;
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
 * The cache of one tree's answers under some readings, or undefined when it is off. A job's fixture is read from the
 * tree's own fixtures/ unless the job names another folder. Answers played by the CLI or the lean core: `code` is
 * treeCodeKey(tree, "fight").
 */
export function answerCache(tree: string, assume: Readonly<Record<string, string>>, dir = answerCacheDir(), code = treeCodeKey(tree)): AnswerCache | undefined {
  if (answerCacheOff()) return undefined;
  const fixtureHash = new Map<string, string>();
  // A job without a fixture (identity.ts's "data": the compiled data) hashes none.
  const fixtureOf = (job: CacheableJob) => {
    const file = join(job.fixtures ?? join(tree, "fixtures"), job.key);
    let fx = fixtureHash.get(file);
    if (fx === undefined) fixtureHash.set(file, (fx = existsSync(file) && statSync(file).isFile() ? blobId(readFileSync(file)) : "none"));
    return fx;
  };
  return cacheAt(code, assume, fixtureOf, dir);
}

/**
 * The cache of a commit's answers, keyed from git alone (commitCodeKey, the fixtures' blob ids), for measure's check
 * at queue time of how much of a run is kept already, and a view reading another commit's kept records (measuredrecords.ts
 * keptRecords' `from`); `fixtureBlob(job)` gives a job's fixture's blob id.
 */
export function commitAnswerCache(commit: string, assume: Readonly<Record<string, string>>, fixtureBlob: (job: CacheableJob) => string, dir = answerCacheDir(), root = ROOT): AnswerCache | undefined {
  if (answerCacheOff()) return undefined;
  return cacheAt(commitCodeKey(commit, root), assume, fixtureBlob, dir);
}

/** How many first-parent commits nearestKeptCommit walks (the ref itself included). */
export const KEPT_ANCESTOR_DEPTH = 30;

/**
 * The newest of `commits` (a ref first, then its first-parent ancestors) whose code has kept answers (`kept(commit,
 * code)`), its index (how many back) and that answer, or null: the walk stops at the first commit whose code is
 * `stopAtCode` (a base's: older code than that is the base's own or its ancestors'), a code met before is asked once,
 * and a commit whose code key fails (`codeOf` throws) is skipped. nearestKeptCommit's walk, apart for a test.
 */
export function nearestKept<T>(commits: readonly string[], stopAtCode: string | undefined, codeOf: (commit: string) => string, kept: (commit: string, code: string) => T | undefined): { readonly commit: string; readonly back: number; readonly found: T } | null {
  const seen = new Set<string>();
  for (let back = 0; back < commits.length; back++) {
    const commit = commits[back] as string;
    let code: string;
    try {
      code = codeOf(commit);
    } catch {
      continue;
    }
    if (code === stopAtCode) return null;
    if (seen.has(code)) continue;
    seen.add(code);
    const found = kept(commit, code);
    if (found !== undefined) return { commit, back, found };
  }
  return null;
}

/**
 * The nearest commit with kept answers (round 62, the round-60-test-reach report point 3: smoke's moved logs and the
 * views' kept records each walked the ancestors): `ref` and its first-parent ancestors (`depth`, KEPT_ANCESTOR_DEPTH),
 * the first whose code key has a folder in the answer cache and that `kept(commit, code)` accepts (a commit without a
 * folder costs one `git ls-tree`), never past a commit whose code is `stopAtCode`; null where none (or git fails).
 */
export function nearestKeptCommit<T>(ref: string, kept: (commit: string, code: string) => T | undefined, opts: { readonly root?: string; readonly depth?: number; readonly stopAtCode?: string; readonly dir?: string } = {}): { readonly commit: string; readonly back: number; readonly found: T } | null {
  const root = opts.root ?? ROOT;
  const log = spawnSync("git", ["rev-list", "--first-parent", `--max-count=${opts.depth ?? KEPT_ANCESTOR_DEPTH}`, ref], { cwd: root, encoding: "utf8" });
  if (log.status !== 0) return null;
  const dir = opts.dir ?? answerCacheDir(root);
  return nearestKept(log.stdout.split("\n").filter(Boolean), opts.stopAtCode, (c) => commitCodeKey(c, root), (c, code) => (existsSync(join(dir, code)) ? kept(c, code) : undefined));
}

/** How far back a kept commit is, in the words smoke's and the views' older-code lines share. */
export const commitsBackWords = (back: number) => `${back} commit(s) back`;

/** A job kind's own answer format (JOB_FORMATS; 1 for a kind not listed). */
export function jobFormat(what: string, formats: Readonly<Record<string, number>> = JOB_FORMATS): number {
  return formats[what] ?? 1;
}

function cacheAt(code: string, assume: Readonly<Record<string, string>>, fixtureOf: (job: CacheableJob) => string, dir: string): AnswerCache {
  const folder = join(dir, code);
  const readings = Object.entries(assume).sort(([a], [b]) => (a < b ? -1 : 1));
  const jobKey = (job: CacheableJob): string => {
    const fx = fixtureOf(job);
    const { fixtures: _f, variants: _v, ...rest } = job;
    const options = Object.entries(rest).sort(([a], [b]) => (a < b ? -1 : 1));
    // The kind's own format (JOB_FORMATS, round 33): at 1 the key is the one before it existed.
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
