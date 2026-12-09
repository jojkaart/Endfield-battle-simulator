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
import { unaidedJobOf } from "../packages/logs/src/measuredrecords.ts";
import { ANSWER_FORMAT, JOB_FORMATS, WORKER_FILES } from "./measure-format.ts";
import { printHelp } from "./usage.ts";

export { answerCache, answerCacheDir, answerCacheOff, blobId, CACHE_KEEP, cacheStatus, commitAnswerCache, commitBlobs, commitCodeKey, jobFormat, KEY_LEFT_OUT, treeCodeKey, type AnswerCache, type CacheableJob } from "../packages/logs/src/answercache.ts";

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
export function keptCounts(ref: string, assume: Readonly<Record<string, string>> = {}, root = ROOT): { readonly entries: number; readonly logs: number; readonly unaided: number; readonly development: number } | null {
  const blobs = commitBlobs(ref, ["fixtures"], root);
  const cache = commitAnswerCache(ref, assume, (j) => blobs.get(`fixtures/${j.key}`) ?? "none", undefined, root);
  if (!cache) return null;
  const keys = commitLogKeys(blobs);
  const dev = keys.filter((k) => !k.startsWith("holdout/"));
  return { entries: keys.filter((key) => cache.has({ key, what: "entry" })).length, logs: keys.length, unaided: dev.filter((key) => cache.has(unaidedJobOf(key))).length, development: dev.length };
}

/** --count's line (keptCounts), with what keeps the rest. */
export function keptCountLine(ref: string, c: ReturnType<typeof keptCounts>): string {
  if (!c) return `answer cache: off (EFSIM_NO_ANSWER_CACHE): nothing kept for ${ref}`;
  const full = c.entries === c.logs;
  return `answer cache at ${ref}'s code: ${c.entries} of ${c.logs} logs' plain entries kept${full ? "" : ` (\`npm run measure -- --at ${ref}\` keeps them, in the background: every later measure against ${ref} reads them, nothing replayed there)`}; ${c.unaided} of ${c.development} development logs' unaided runs${c.unaided === c.development ? "" : ` (\`--unaided\` on that measure keeps them: \`zmdlogs unaided --all --kept-from ${ref}\`)`}`;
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
    process.stderr.write("usage: node scripts/answer-cache.ts [--status | --clear | --count [--at <ref>] [--assume <id>=<r>]… | --worker-blob [--write]]\n");
    process.exitCode = 2;
  }
}
