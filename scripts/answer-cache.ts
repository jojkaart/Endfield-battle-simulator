// The measure workers' answers kept by what decides them: packages/logs/src/answercache.ts (round 46, the
// round-44-tools report point 1: a module of @efsim/logs since, so packages/cli reads kept answers with one typed
// call), re-exported here for scripts/measure.ts, scripts/identity.ts and the probes; its header says what a key reads.
// This script keeps the cache's command line and the check of the worker's scripts against scripts/measure-format.ts
// WORKER_FILES (which kinds' formats a change to each decides).
//
// Usage (a library: scripts/measure.ts and scripts/identity.ts pass it to pool()):
//   node scripts/answer-cache.ts --status      the cache's code keys, their answers and sizes
//   node scripts/answer-cache.ts --clear       empties it
//   node scripts/answer-cache.ts --count [--at <ref>] [--assume <id>=<r>]…
//                                              how many of a commit's logs (HEAD's by default) have their plain entry kept
//                                              at its code (a measure's whole plain run), and its development logs'
//                                              unaided runs (measure --unaided): counts only, from git and the cache, no
//                                              replay (round 68, the round-66-engine report point 4: a round's base had
//                                              no kept measure, so every agent's first full measure replayed both sides;
//                                              the lead's round start checks the base here)
//   node scripts/answer-cache.ts --snapshots [--at <ref>]
//                                              whether tests/snapshots' log verdicts are a commit's (HEAD's by default):
//                                              its kept plain entries against them (round 72, the
//                                              round-71-versions-casts-leadfiles report point 3: a snapshots:update
//                                              waited 47 min and changed nothing); `premerge --preflight` prints it
//   node scripts/answer-cache.ts --worker-blob [--write]
//                                              each script of measure-format.ts WORKER_FILES against its blob id there,
//                                              the kinds whose formats a changed one decides; --write sets the blob ids,
//                                              ANSWER_FORMAT and JOB_FORMATS untouched (the bump stays the change's
//                                              decision: measure-format.ts's header; round 44, the round-42-tools report
//                                              point 2: the blob was read off a failing test)

import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { answerCacheDir, blobId, cacheStatus, commitAnswerCache, commitBlobs } from "../packages/logs/src/answercache.ts";
import { entryJobOf, unaidedJobOf } from "../packages/logs/src/measuredrecords.ts";
import { holdoutEntry, isHoldoutKey, readSnapshots, type Entry, type Snapshots } from "./accuracy.ts";
import { ANSWER_FORMAT, JOB_FORMATS, WORKER_FILES } from "./measure-format.ts";
import { printHelp } from "./usage.ts";

export { answerCache, answerCacheDir, answerCacheOff, blobId, CACHE_KEEP, cacheStatus, commitAnswerCache, commitBlobs, commitCodeKey, jobFormat, KEY_LEFT_OUT, listedNotFetched, readAtCommit, readOnDisk, treeCodeKey, type AnswerCache, type CacheableJob } from "../packages/logs/src/answercache.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** Each WORKER_FILES script's blob id now (what tests/answer-cache.test.ts compares with measure-format.ts). */
export const workerBlobsNow = (root = ROOT): Record<string, string> => Object.fromEntries(Object.keys(WORKER_FILES).map((f) => [f, blobId(readFileSync(join(root, f)))]));

/** The WORKER_FILES scripts whose text moved from their blob id, with the kinds whose formats each decides. */
export function staleWorkerFiles(now: Readonly<Record<string, string>> = workerBlobsNow(), files = WORKER_FILES): { readonly file: string; readonly kinds: readonly string[]; readonly blob: string }[] {
  return Object.entries(files).flatMap(([file, f]) => (now[file] !== undefined && now[file] !== f.blob ? [{ file, kinds: f.kinds, blob: now[file] as string }] : []));
}

/** The decision a stale script calls for, in one sentence (its kinds' formats, or ANSWER_FORMAT for "*"). */
export function decisionLine(file: string, kinds: readonly string[]): string {
  const formats = kinds.includes("*") ? `ANSWER_FORMAT (now ${ANSWER_FORMAT}): every kind's answer` : `JOB_FORMATS ${kinds.map((k) => `${k} (now ${JOB_FORMATS[k] ?? 1})`).join(", ")}`;
  return `${file} changed: bump ${formats} in packages/logs/src/answercache.ts if an answer is computed differently (the verdicts, an extra's meaning, a hashed part); a new describing extra, a comment or a type needs no bump (kept answers lack it, as an older commit's code would: a new entry extra adds its name to scripts/measure-jobs/entry.ts WORKER_EXTRAS, so measure.ts predatesLines counts the kept answers without it); \`node scripts/identity.ts --base <ref> --worker\` compares every kind's answers at both trees' own workers, the evidence for "no bump"`;
}

/**
 * measure-format.ts's text with each named script's blob id set (only those entries' `blob`: ANSWER_FORMAT and
 * JOB_FORMATS are the change's decision); throws when an entry isn't there in its one form.
 */
export function withWorkerBlobs(formatText: string, blobs: Readonly<Record<string, string>>): string {
  let text = formatText;
  for (const [file, blob] of Object.entries(blobs)) {
    const re = new RegExp(`^(  "${file.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}": \\{ blob: ")[0-9a-f]*(", kinds: )`, "m");
    if (!re.test(text)) throw new Error(`measure-format.ts: no WORKER_FILES line \`  "${file}": { blob: "…", kinds: … },\``);
    text = text.replace(re, `$1${blob}$2`);
  }
  return text;
}

/** A commit's log keys as measure names them (measure.ts logKeys over git: fixtures/, pending/, holdout/ zmdlogs-*.json). */
export function commitLogKeys(blobs: ReadonlyMap<string, string>): string[] {
  return [...blobs.keys()].map((p) => p.replace(/^fixtures\//, "")).filter((k) => /^(?:(?:pending|holdout)\/)?zmdlogs-[^/]*\.json$/.test(k)).sort();
}

/**
 * How many of a commit's logs have their plain entry kept at its code under `assume` (every log, hold-outs counted
 * only), and how many of its development logs (outside holdout/) their unaided run: from git and the cache's files.
 */
export function keptCounts(ref: string, assume: Readonly<Record<string, string>> = {}, root = ROOT): { readonly entries: number; readonly logs: number; readonly unaided: number; readonly development: number; readonly seconds?: { readonly entry: number; readonly unaided: number } } | null {
  const blobs = commitBlobs(ref, ["fixtures"], root);
  const cache = commitAnswerCache(ref, assume, (j) => blobs.get(`fixtures/${j.key}`) ?? "none", undefined, root);
  if (!cache) return null;
  const keys = commitLogKeys(blobs);
  const dev = keys.filter((k) => !k.startsWith("holdout/"));
  // The kept answers' worker seconds (measure-jobs/context.ts KeptAnswer: every kind's answer carries them; round 72).
  const secondsOf = (job: Parameters<typeof cache.get>[0]) => ((a) => (typeof a?.seconds === "number" ? a.seconds : 0))(cache.get(job) as { readonly seconds?: unknown } | undefined);
  const entryKept = keys.filter((key) => cache.has({ key, what: "entry" }));
  const unaidedKept = dev.filter((key) => cache.has(unaidedJobOf(key)));
  const seconds = { entry: entryKept.reduce((s, key) => s + secondsOf(entryJobOf(key)), 0), unaided: unaidedKept.reduce((s, key) => s + secondsOf(unaidedJobOf(key)), 0) };
  return { entries: entryKept.length, logs: keys.length, unaided: unaidedKept.length, development: dev.length, seconds };
}

/** --count's line (keptCounts), with what keeps the rest. */
export function keptCountLine(ref: string, c: ReturnType<typeof keptCounts>): string {
  if (!c) return `answer cache: off (EFSIM_NO_ANSWER_CACHE): nothing kept for ${ref}`;
  const full = c.entries === c.logs;
  const secs = (s: number) => (c.seconds && s > 0 ? `, ${Math.round(s)} s of worker time kept` : "");
  return `answer cache at ${ref}'s code: ${c.entries} of ${c.logs} logs' plain entries kept${secs(c.seconds?.entry ?? 0)}${full ? "" : ` (\`npm run measure -- --at ${ref}\` keeps them, in the background: every later measure against ${ref} reads them, nothing replayed there)`}; ${c.unaided} of ${c.development} development logs' unaided runs${secs(c.seconds?.unaided ?? 0)}${c.unaided === c.development ? "" : ` (\`--unaided\` on that measure keeps them: \`zmdlogs unaided --all --kept-from ${ref}\`)`}`;
}

/** Kept plain entries of a commit's logs against the snapshots' log verdicts (snapshotsAgainstKept). */
export interface KeptAgainstSnapshots {
  readonly logs: number;
  readonly kept: number;
  /** The development logs whose kept entry differs from (or is missing in) the snapshots, by key. */
  readonly development: readonly string[];
  /** The hold-outs whose kept entry differs: a count only. */
  readonly holdouts: number;
}

/**
 * Each log's kept plain entry (`kept(key)`: the answer cache's entry answer at a commit's code, undefined when not kept)
 * against the snapshots' entry of the same key, as measure writes it (a hold-out's through holdoutEntry), compared as
 * the snapshot file holds it (its fields' JSON, in order); hold-outs counted only.
 */
export function snapshotsAgainstKept(keys: readonly string[], kept: (key: string) => Entry | undefined, snapshots: Snapshots): KeptAgainstSnapshots {
  const development: string[] = [];
  let holdouts = 0;
  let n = 0;
  for (const key of keys) {
    const e = kept(key);
    if (e === undefined) continue;
    n++;
    const holdout = isHoldoutKey(key, snapshots.split);
    const now = key.includes("/") ? snapshots.pending[key] : snapshots.verified[key];
    if (JSON.stringify(holdout ? holdoutEntry(e) : e) === JSON.stringify(now)) continue;
    if (holdout) holdouts++;
    else development.push(key);
  }
  return { logs: keys.length, kept: n, development, holdouts };
}

/** snapshotsAgainstKept over a commit's logs, by the answers kept at its code; undefined: the cache is off. */
export function keptAt(ref = "HEAD", root = ROOT, snapshots: Snapshots = readSnapshots()): KeptAgainstSnapshots | undefined {
  const blobs = commitBlobs(ref, ["fixtures"], root);
  const cache = commitAnswerCache(ref, {}, (j) => blobs.get(`fixtures/${j.key}`) ?? "none", undefined, root);
  return cache ? snapshotsAgainstKept(commitLogKeys(blobs), (key) => (cache.get(entryJobOf(key)) as { readonly entry?: Entry } | undefined)?.entry, snapshots) : undefined;
}

/**
 * Whether tests/snapshots' log verdicts need a snapshots:update at a commit (round 72, the
 * round-71-versions-casts-leadfiles report point 3: a snapshots:update waited 47 minutes in the queue, ran 10 and
 * changed nothing; whether a change moves a verdict is known only after a replay, which a kept measure of the code is):
 * "matches" (every log's entry kept and the same: no update needed for the logs), "stale" (a kept entry differs) or
 * "unknown" (not every entry kept: premerge's logs suite will tell). The examples' and kits' snapshots are the test
 * suite's, as always.
 */
export function snapshotsNeed(ref = "HEAD", root = ROOT, snapshots: Snapshots = readSnapshots()): { readonly need: "matches" | "stale" | "unknown"; readonly line: string } {
  const c = keptAt(ref, root, snapshots);
  if (!c) return { need: "unknown", line: "snapshots: the answer cache is off (EFSIM_NO_ANSWER_CACHE): premerge's logs suite will tell" };
  const moved = c.development.length + c.holdouts;
  if (moved) {
    const named = c.development.slice(0, 5).join(", ") + (c.development.length > 5 ? `, … ${c.development.length - 5} more` : "");
    return { need: "stale", line: `snapshots: stale: a kept measure of ${ref}'s code differs from tests/snapshots in ${c.development.length} development log(s)${named ? ` (${named})` : ""} and ${c.holdouts} hold-out(s)${c.kept < c.logs ? ` (${c.kept} of ${c.logs} logs kept)` : ""}: run snapshots:update (\`-- --from-measure <its folder>\` takes a complete measure's files)` };
  }
  if (c.kept < c.logs) return { need: "unknown", line: `snapshots: no complete kept measure of ${ref}'s code (${c.kept} of ${c.logs} logs' entries kept, those the same): premerge's logs suite will tell (\`npm run measure -- --at ${ref}\` keeps one in about a minute's work)` };
  return { need: "matches", line: `snapshots: a kept measure of ${ref}'s code matches tests/snapshots' log verdicts (${c.logs} logs, hold-outs counted): no snapshots:update needed for them (the examples' and kits' snapshots are premerge's test suite's)` };
}

/** `--worker-blob [--write]`: the lines it prints (and, with write, measure-format.ts rewritten). */
function workerBlobMain(write: boolean): string[] {
  const stale = staleWorkerFiles();
  if (!stale.length) return [`WORKER_FILES: measure-format.ts names every script's text already (${Object.keys(WORKER_FILES).length} scripts)`];
  const decide = stale.map((s) => `  ${decisionLine(s.file, s.kinds)}`);
  if (!write) return [`WORKER_FILES: ${stale.length} script(s) changed since their blob id in scripts/measure-format.ts:`, ...decide, "set them: node scripts/answer-cache.ts --worker-blob --write (the formats stay the change's decision)"];
  const file = join(ROOT, "scripts/measure-format.ts");
  writeFileSync(file, withWorkerBlobs(readFileSync(file, "utf8"), Object.fromEntries(stale.map((s) => [s.file, s.blob]))));
  return [`WORKER_FILES: blob ids set in scripts/measure-format.ts for ${stale.map((s) => s.file).join(", ")}; the formats untouched, decide each:`, ...decide];
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  if (printHelp(argv, import.meta.url)) process.exit(0);
  if (argv[0] === "--worker-blob") process.stdout.write(workerBlobMain(argv.includes("--write")).join("\n") + "\n");
  else if (argv[0] === "--snapshots") process.stdout.write(snapshotsNeed(argv.indexOf("--at") >= 0 ? (argv[argv.indexOf("--at") + 1] ?? "HEAD") : "HEAD").line + "\n");
  else if (argv[0] === "--count") {
    const at = argv.indexOf("--at") >= 0 ? (argv[argv.indexOf("--at") + 1] ?? "HEAD") : "HEAD";
    const assume: Record<string, string> = {};
    for (let i = 0; i < argv.length; i++) {
      if (argv[i] !== "--assume") continue;
      const [id, r] = (argv[++i] ?? "").split("=");
      if (!id || !r) throw new Error("--assume takes <id>=<reading>");
      assume[id] = r;
    }
    process.stdout.write(keptCountLine(at, keptCounts(at, assume)) + "\n");
  } else if (argv[0] === "--clear") {
    rmSync(answerCacheDir(), { recursive: true, force: true });
    process.stdout.write("answer cache: cleared\n");
  } else if (argv[0] === "--status" || !argv.length) process.stdout.write(cacheStatus().join("\n") + "\n");
  else {
    process.stderr.write("usage: node scripts/answer-cache.ts [--status | --clear | --count [--at <ref>] [--assume <id>=<r>]… | --snapshots [--at <ref>] | --worker-blob [--write]]\n");
    process.exitCode = 2;
  }
}
