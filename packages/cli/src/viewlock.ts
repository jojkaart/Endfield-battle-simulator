// A zmdlogs view that replays many logs takes the test lock (round 35, the round-34-friction report point 2: an
// 18-minute `zmdlogs replay --all --sp --summary` ran outside the lock, the identity check queued after it took three
// times its estimate and smoke waited behind it on a stale estimate). scripts/testlock.ts's queue knows the CPU only of
// the jobs that queue, so a view given --all (or more than LOCK_FIXTURES fixtures) runs again under it, as a
// single-threaded job (`--kind single`: beside other single-threaded jobs, after a running premerge or test suite; a
// view with --workers n > 1 as a long job), with a line saying so and to run it in the background. The views that read
// the hit-record cache (hits, totals, differences, groups, assumed, boundaries, offsets: seconds when cached) don't,
// unless --no-cache. EFSIM_NO_TEST_LOCK=1 skips the lock, as everywhere; inside it (EFSIM_TEST_LOCK_HELD=1) nothing
// waits again, so `node scripts/with-lock.ts … npm run -s efsim -- zmdlogs <view> --all` is one ticket.
//
// The run under the lock is this CLI started again by scripts/testlock.ts when the turn comes (lockedRerun), so it
// loads the working tree's code then, not at queue time: only the arguments' checks and a kept-records view's
// `replays` ran on the queue-time code (round 66, the round-65-unaided report point 1; lockedRerunLine says so).
//
// Round 50 (the round-49-mismatched-kits report point 4: a foreground `zmdlogs hits --all --json` ran past the Bash
// tool's 600 s limit, its estimate a stderr line seen only at the end): such a cached view's work is said before its
// first replay (cachedWork, cachedWorkLine: the logs, how many the hit-record cache holds, the minutes of the rest),
// and scripts/bash-guard.ts refuses it in the foreground when the rest is over CACHED_FOREGROUND_MINUTES.

import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { cacheReadPaths, hitsCacheDir, resolveFixture, selectedFiles } from "@efsim/logs";

/** More fixtures named than this (or --all) and a replaying view takes the lock. */
export const LOCK_FIXTURES = 10;

/** The views whose --all reads the hit-record cache (scratch/hits-cache/): no lock unless --no-cache. */
export const CACHED_VIEWS: ReadonlySet<string> = new Set(["hits", "totals", "differences", "groups", "assumed", "boundaries", "offsets"]);

/**
 * How a zmdlogs view's run takes the lock: the lock kind, or null (none). `left`: for a view reading measure's kept
 * records, the logs its module's `replays` says it still replays (round 44): the lock goes by those, not by --all or
 * the fixtures named. zmdlogs.ts and scripts/bash-guard.ts both pass it (round 62, the round-61-arcane report point 3:
 * the guard refused a foreground `resources --all --kept-from <ref>`, which replays nothing).
 */
export function viewLockKind(o: { readonly sub: string; readonly replaying: boolean; readonly all: boolean; readonly named: number; readonly left?: number | undefined; readonly cache: boolean; readonly workers: string | undefined; readonly env?: NodeJS.ProcessEnv }): "single" | "job" | null {
  const env = o.env ?? process.env;
  if (env["EFSIM_NO_TEST_LOCK"] === "1" || env["EFSIM_TEST_LOCK_HELD"] === "1") return null;
  const all = o.left === undefined && o.all;
  const named = o.left ?? o.named;
  if (!o.replaying || !(all || named > LOCK_FIXTURES)) return null;
  if (CACHED_VIEWS.has(o.sub) && o.cache) return null;
  return o.workers !== undefined && Number(o.workers) > 1 ? "job" : "single";
}

/** About how long a log's hit records take on one worker, in seconds (packages/logs reports.ts SECONDS_PER_LOG). */
export const SECONDS_PER_LOG = 8;
/** A cached view's replays over this many minutes: refused in the foreground (the Bash call's 2-minute default). */
export const CACHED_FOREGROUND_MINUTES = 2;

/** Whether the hit-record cache (this checkout's or a sibling worktree's, at this code) holds a fixture's records. */
export function hitsCached(file: string): boolean {
  const own = join(hitsCacheDir(), `${basename(file, ".json")}-${createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 12)}.json`);
  return cacheReadPaths(own).some((p) => existsSync(p));
}

/**
 * A cached view's work before it starts (CACHED_VIEWS with the cache, --all or named fixtures): the logs, how many the
 * cache holds, and the minutes the rest take on `workers`; null for another view, a refused selection or --no-cache.
 */
export function cachedWork(o: { readonly sub: string; readonly all: boolean; readonly named: readonly string[]; readonly cache: boolean; readonly workers: string | undefined }, cached: (file: string) => boolean = hitsCached): { readonly total: number; readonly cached: number; readonly minutes: number } | null {
  if (!CACHED_VIEWS.has(o.sub) || !o.cache) return null;
  let files: string[];
  try {
    files = o.all && !o.named.length ? selectedFiles({ named: [], all: true }, o.sub) : o.named.map((n) => resolveFixture(n));
  } catch {
    return null;
  }
  const have = files.filter(cached).length;
  const workers = Math.max(1, Number(o.workers ?? 1) || 1);
  return { total: files.length, cached: have, minutes: Math.ceil(((files.length - have) * SECONDS_PER_LOG) / workers / 60) };
}

/** The line a cached view prints before its first replay (round 50). */
export function cachedWorkLine(sub: string, w: { readonly total: number; readonly cached: number; readonly minutes: number }, workers: string | undefined): string {
  const left = w.total - w.cached;
  return `zmdlogs ${sub}: ${w.total} log(s), ${w.cached} in the hit-record cache, ${left} to replay${left ? `: about ${w.minutes} min on ${workers ?? 1} worker(s) (~${SECONDS_PER_LOG} s a log)` : ""}${w.minutes > CACHED_FOREGROUND_MINUTES ? `; over ${CACHED_FOREGROUND_MINUTES} min: run it in the background with its output to a file (--workers n to share it out)` : ""}`;
}

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

/**
 * The line a locked view prints as it queues (round 66, the round-65-unaided report point 1: an agent stopped and
 * queued a view again three times, an hour of queue each, believing it kept the code it loaded; the run under the lock
 * is a new process started when the turn comes, so it reads the tree then, and nothing said so).
 */
export function lockedRerunLine(kind: "single" | "job", sub: string): string {
  return `zmdlogs ${sub}: a replay per log, so it takes the test lock as a ${kind === "single" ? "single-threaded" : "long"} job (its estimate below while it waits; EFSIM_NO_TEST_LOCK=1 skips it): run it in the background with its output to a file. The view runs as a new process when its turn comes, reading the working tree then: a fix made while it waits reaches it, no requeue (a tree that doesn't load then fails then; with-lock --at <ref> npm run -s efsim -- zmdlogs ${sub} … pins the code now, one ticket); it ends with \`${viewDoneLine(sub, 0).replace(/ pass$/, " pass|fail")}\` on stderr: \`node scripts/runstate.ts wait <its output file> zmdlogs-${sub}\` waits on it`;
}

/**
 * The line a locked view prints on stderr at its end (round 68, the round-67-world-hold report point 6: a background
 * `zmdlogs unaided --all` had no done line, so after a summary `runstate.ts wait` had nothing to wait on): `EFSIM-DONE
 * zmdlogs-<view> pass|fail`, as with-lock's `EFSIM-DONE <name> exit <n>`.
 */
export const viewDoneLine = (sub: string, code: number) => `EFSIM-DONE zmdlogs-${sub} ${code === 0 ? "pass" : "fail"}`;

/**
 * This CLI run again under the lock (scripts/testlock.ts, which waits its turn with heartbeat lines on stderr and runs
 * the command with EFSIM_TEST_LOCK_HELD=1), its output its own; the exit status, after viewDoneLine on stderr. Null
 * where the checkout has no scripts/testlock.ts (the run goes on unlocked).
 */
export async function lockedRerun(kind: "single" | "job", sub: string, argv: readonly string[]): Promise<number | null> {
  const script = join(ROOT, "scripts", "testlock.ts");
  if (!existsSync(script) || process.argv[1] === undefined) return null;
  process.stderr.write(`${lockedRerunLine(kind, sub)}\n`);
  const child = spawn(process.execPath, [script, "--kind", kind, "--who", `zmdlogs ${sub}`, "--label", `zmdlogs ${sub}${argv.includes("--all") ? " --all" : ""}`, "--", process.execPath, process.argv[1], ...argv], { cwd: process.cwd(), stdio: "inherit" });
  const code = await new Promise<number>((done) => {
    child.on("error", () => done(1));
    child.on("exit", (code) => done(code ?? 1));
  });
  process.stderr.write(`${viewDoneLine(sub, code)}\n`);
  return code;
}
