// A zmdlogs view that replays many logs takes the test lock (round 35, the round-34-friction report point 2: an
// 18-minute `zmdlogs replay --all --sp --summary` ran outside the lock, the identity check queued after it took three
// times its estimate and smoke waited behind it on a stale estimate). scripts/testlock.ts's queue knows the CPU only of
// the jobs that queue, so a view given --all (or more than LOCK_FIXTURES fixtures) runs again under it, as a
// single-threaded job (`--kind single`: beside other single-threaded jobs, after a running premerge or test suite; a
// view with --workers n > 1 as a long job), with a line saying so and to run it in the background. The views that read
// the hit-record cache (hits, totals, differences, groups, assumed, boundaries, offsets: seconds when cached) don't,
// unless --no-cache. EFSIM_NO_TEST_LOCK=1 skips the lock, as everywhere; inside it (EFSIM_TEST_LOCK_HELD=1) nothing
// waits again.

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** More fixtures named than this (or --all) and a replaying view takes the lock. */
export const LOCK_FIXTURES = 10;

/** The views whose --all reads the hit-record cache (scratch/hits-cache/): no lock unless --no-cache. */
export const CACHED_VIEWS: ReadonlySet<string> = new Set(["hits", "totals", "differences", "groups", "assumed", "boundaries", "offsets"]);

/** How a zmdlogs view's run takes the lock: the lock kind, or null (none). */
export function viewLockKind(o: { readonly sub: string; readonly replaying: boolean; readonly all: boolean; readonly named: number; readonly cache: boolean; readonly workers: string | undefined; readonly env?: NodeJS.ProcessEnv }): "single" | "job" | null {
  const env = o.env ?? process.env;
  if (env["EFSIM_NO_TEST_LOCK"] === "1" || env["EFSIM_TEST_LOCK_HELD"] === "1") return null;
  if (!o.replaying || !(o.all || o.named > LOCK_FIXTURES)) return null;
  if (CACHED_VIEWS.has(o.sub) && o.cache) return null;
  return o.workers !== undefined && Number(o.workers) > 1 ? "job" : "single";
}

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

/**
 * This CLI run again under the lock (scripts/testlock.ts, which waits its turn with heartbeat lines on stderr and runs
 * the command with EFSIM_TEST_LOCK_HELD=1), its output its own; the exit status. Null where the checkout has no
 * scripts/testlock.ts (the run goes on unlocked).
 */
export async function lockedRerun(kind: "single" | "job", sub: string, argv: readonly string[]): Promise<number | null> {
  const script = join(ROOT, "scripts", "testlock.ts");
  if (!existsSync(script) || process.argv[1] === undefined) return null;
  process.stderr.write(`zmdlogs ${sub}: a replay per log, so it takes the test lock as a ${kind === "single" ? "single-threaded" : "long"} job (its estimate below while it waits; EFSIM_NO_TEST_LOCK=1 skips it): run it in the background with its output to a file\n`);
  const child = spawn(process.execPath, [script, "--kind", kind, "--who", `zmdlogs ${sub}`, "--label", `zmdlogs ${sub}${argv.includes("--all") ? " --all" : ""}`, "--", process.execPath, process.argv[1], ...argv], { cwd: process.cwd(), stdio: "inherit" });
  return await new Promise<number>((done) => {
    child.on("error", () => done(1));
    child.on("exit", (code) => done(code ?? 1));
  });
}
