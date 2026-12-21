// What a measure runs beside its own replays, in its one ticket (round 50, the round-49-combo-gates report point 1 and
// the round-49-statuses report point 4: a reading's evaluation took a measure, a variant, smoke and team-ab, each its
// own 10–45 min wait in the lock's queue).
//
// - `--with-smoke` and `--with-team-ab <base>`: smoke (scripts/smoke.ts --at) and team-ab (scripts/team-ab.ts --now)
//   at the measured code, run inside measure's ticket after its replays: one wait for the three. extraCommands says
//   which; measure prints their own EFSIM-DONE lines before its own.
// - `--logs-moved-by "<zmdlogs view> [args]"` with one --variant-patch: the view (one that reads the log, not a replay:
//   `control`, `casts`, `raw`) per development log at the measured code and at the patched code, at queue time and
//   outside the lock; the variant is then measured only on the development logs whose output differs (and every
//   hold-out, never run through the view). At most SMALL_MEASURE_LOGS moved: a `--logs` measure of them, at once,
//   outside the lock (the hold-outs at the final full measure). viewMovedLogs runs the view.
//
// Usage: a module of scripts/measure.ts (npm run measure -- --help); node scripts/measure-gate.ts --help prints this.

import { spawn } from "node:child_process";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { printHelp } from "./usage.ts";
import { youngGenerationEnv } from "./young-generation.ts";

/** The commands --with-smoke and --with-team-ab add after a measure's replays: smoke and team-ab at the measured `code`. */
export function extraCommands(o: { readonly smoke: boolean; readonly teamAb?: string | undefined; readonly code?: string | undefined }, scripts: string): { readonly name: "smoke" | "team-ab"; readonly argv: readonly string[] }[] {
  const out: { name: "smoke" | "team-ab"; argv: string[] }[] = [];
  const at = o.code !== undefined ? ["--at", o.code] : [];
  if (o.smoke) out.push({ name: "smoke", argv: [process.execPath, join(scripts, "smoke.ts"), ...at] });
  if (o.teamAb !== undefined) out.push({ name: "team-ab", argv: [process.execPath, join(scripts, "team-ab.ts"), "--base", o.teamAb, ...(o.code !== undefined ? ["--now", o.code] : [])] });
  return out;
}

/** A development log key's short id for a view (`pending/zmdlogs-0c14….json` → `0c14…`). */
export const viewId = (key: string) => basename(key).replace(/^zmdlogs-/, "").replace(/\.json$/, "");

/** The view's words: `"control --verbose"` → ["control", "--verbose"]; a leading `zmdlogs` is dropped. */
export function viewWords(view: string): string[] {
  const words = view.trim().split(/\s+/).filter(Boolean);
  if (words[0] === "zmdlogs") words.shift();
  if (!words.length) throw new Error(`--logs-moved-by "${view}": names no zmdlogs view`);
  if (words.includes("--all")) throw new Error(`--logs-moved-by "${view}": runs the view per development log itself: leave --all out`);
  return words;
}

/** A side's output for comparing: stdout with its tree's root read as `/<tree>`, and a failed run's exit and last stderr line. */
export function sideOutput(r: { readonly status: number | null; readonly stdout: string; readonly stderr: string }, tree: string): string {
  const out = r.stdout.split(tree).join("<tree>");
  if (r.status === 0) return out;
  const last = r.stderr.split("\n").map((l) => l.trimEnd()).filter(Boolean).at(-1) ?? "";
  return `${out}\n[exit ${r.status ?? "signal"}] ${last.split(tree).join("<tree>")}`;
}

function run(tree: string, args: readonly string[]): Promise<{ status: number | null; stdout: string; stderr: string }> {
  return new Promise((done) => {
    const child = spawn(process.execPath, [join(tree, "packages/cli/src/main.ts"), ...args], { cwd: tree, env: youngGenerationEnv({ ...process.env, EFSIM_NO_TEST_LOCK: "1" }) });
    const [out, err]: [Buffer[], Buffer[]] = [[], []];
    child.stdout.on("data", (b: Buffer) => out.push(b));
    child.stderr.on("data", (b: Buffer) => err.push(b));
    child.on("close", (status) => done({ status, stdout: Buffer.concat(out).toString("utf8"), stderr: Buffer.concat(err).toString("utf8") }));
  });
}

/**
 * The development logs (keys) whose `zmdlogs <view> <id> [args]` output differs between two trees, each log's two runs
 * side by side, `concurrency` logs at once. `failed`: the logs whose view failed on both sides the same way (counted
 * as not moved, said). Never given a hold-out: the caller passes development keys only.
 */
export async function viewMovedLogs(a: string, b: string, keys: readonly string[], view: string, concurrency = 4, progress?: (done: number) => void): Promise<{ readonly moved: string[]; readonly failed: string[] }> {
  const [name, ...rest] = viewWords(view);
  const moved: string[] = [];
  const failed: string[] = [];
  let next = 0;
  let done = 0;
  const worker = async () => {
    while (next < keys.length) {
      const key = keys[next++] as string;
      const args = ["zmdlogs", name as string, viewId(key), ...rest];
      const [ra, rb] = await Promise.all([run(a, args), run(b, args)]);
      const [ta, tb] = [sideOutput(ra, a), sideOutput(rb, b)];
      if (ta !== tb) moved.push(key);
      else if (ra.status !== 0) failed.push(key);
      progress?.(++done);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(concurrency, keys.length)) }, worker));
  const order = new Map(keys.map((k, i) => [k, i]));
  const byOrder = (x: string, y: string) => (order.get(x) as number) - (order.get(y) as number);
  return { moved: moved.sort(byOrder), failed: failed.sort(byOrder) };
}

/**
 * The gate's verdict line and what the measure does next: `none` (no development log moved: nothing to measure now),
 * `logs` (at most `small`: a --logs measure of them, outside the lock), `queue` (more: the variant on them and every
 * hold-out, queued).
 */
export function gatePlan(moved: readonly string[], total: number, failed: number, view: string, small: number): { readonly next: "none" | "logs" | "queue"; readonly line: string } {
  const ids = moved.map(viewId);
  const failedNote = failed ? `; the view failed the same way at both codes on ${failed} log(s), counted as not moved` : "";
  const head = `measure: --logs-moved-by "${view}": ${moved.length} of ${total} development log(s) print differently at the patched code${ids.length ? ` (${ids.join(", ")})` : ""}${failedNote}`;
  if (!moved.length) return { next: "none", line: `${head}: nothing to measure on the development logs now; the hold-outs at the final full measure (or measure without --logs-moved-by)` };
  if (moved.length <= small) return { next: "logs", line: `${head}: measured with --logs ${ids.join(",")} at once, outside the lock (the hold-outs at the final full measure)` };
  return { next: "queue", line: `${head}: the variant measured on those and every hold-out (counted only), the other development logs the plain tree's` };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.stderr.write("measure-gate: a module of scripts/measure.ts (npm run measure -- --help)\n");
  process.exit(2);
}
