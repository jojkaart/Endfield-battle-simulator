// Writes tests/slow/pending-costs.json: the seconds each pending (and hold-out) log's check took in the last
// `npm run snapshots:update`, read from that run's vitest JSON report. tests/logverdicts.ts `shard()` balances the
// test:logs shards by these times (a log's cost doesn't follow its hit count: 340 hits took 59 s, 1,134 took 21 s);
// a log without a time falls back to its hits. Only times are written, never a verdict. A hold-out log is keyed by a
// hash of its key (costKey: `holdout:<12 hex>`), never its file name (round 50, the round-48-views-and-records report
// point 4: `head` on the file printed hold-out names beside their seconds); costOf reads a log's time by its key either
// way. scripts/snapshots.ts runs it.
//
// Usage: node scripts/pending-costs.ts <vitest-json-report>
//        node scripts/pending-costs.ts --rekey   rewrite the file's hold-out keys (a file from before round 50, or a
//                                                merge's side) as hashes; prints counts only

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { VitestReport } from "./premerge.ts";
import { printHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const PENDING_COSTS = join(ROOT, "tests", "slow", "pending-costs.json");

/** The hold-out logs' keys in the order their tests count them ("hold-out log N" is the Nth: tests/slow/pending.ts testTitle). */
export function holdoutKeys(root: string = ROOT): string[] {
  const dir = join(root, "fixtures", "holdout");
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.startsWith("zmdlogs-") && f.endsWith(".json")).sort().map((f) => `holdout/${f}`) : [];
}

/** The key a log's time is written under: a hold-out's (`holdout/…`) a hash of it, `holdout:<12 hex>`; any other its own. */
export function costKey(key: string): string {
  return key.startsWith("holdout/") ? `holdout:${createHash("sha256").update(key).digest("hex").slice(0, 12)}` : key;
}

/** A log's check time by its key (`holdout/…` read under its hash, or under its name in a file from before round 50). */
export function costOf(costs: Readonly<Record<string, number>>, key: string): number | undefined {
  return costs[costKey(key)] ?? costs[key];
}

/** The costs with every hold-out key (`holdout/…`) as its hash (costKey), sorted, and how many were rekeyed. */
export function rekeyed(costs: Readonly<Record<string, number>>): { readonly costs: Record<string, number>; readonly n: number } {
  let n = 0;
  const out = Object.entries(costs).map(([k, v]): [string, number] => {
    if (k.startsWith("holdout/")) n++;
    return [costKey(k), v];
  });
  return { costs: Object.fromEntries(out.sort(([a], [b]) => a.localeCompare(b))), n };
}

/** Each log's check time in seconds (to 0.1), by its key under fixtures/ ("pending/zmdlogs-….json"; a hold-out's as costKey). */
export function pendingCosts(report: VitestReport, holdouts: readonly string[] = holdoutKeys()): Record<string, number> {
  const out: Record<string, number> = {};
  for (const f of report.testResults) {
    for (const a of f.assertionResults) {
      const m = /^((?:pending|holdout)\/zmdlogs-[^ ]+\.json|hold-out log (\d+)) checks as its snapshot says$/.exec(a.fullName);
      const key = m?.[2] !== undefined ? holdouts[Number(m[2]) - 1] : m?.[1];
      if (key && typeof a.duration === "number") out[costKey(key)] = Math.round(a.duration / 100) / 10;
    }
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}

function main(argv: string[]): number {
  if (argv[0] === "--rekey") {
    if (!existsSync(PENDING_COSTS)) return 0;
    const r = rekeyed(JSON.parse(readFileSync(PENDING_COSTS, "utf8")) as Record<string, number>);
    writeFileSync(PENDING_COSTS, JSON.stringify(r.costs, null, 1) + "\n");
    process.stdout.write(`pending-costs: ${r.n} hold-out key(s) written as hashes, ${Object.keys(r.costs).length} entries in all\n`);
    return 0;
  }
  const file = argv[0];
  if (!file || !existsSync(file)) {
    process.stderr.write(`pending-costs: no report at ${file ?? "(none given)"}; tests/slow/pending-costs.json left as it was\n`);
    return 0;
  }
  const costs = pendingCosts(JSON.parse(readFileSync(file, "utf8")) as VitestReport);
  const n = Object.keys(costs).length;
  if (!n) {
    process.stderr.write("pending-costs: the report has no pending log's time; tests/slow/pending-costs.json left as it was\n");
    return 0;
  }
  writeFileSync(PENDING_COSTS, JSON.stringify(costs, null, 1) + "\n");
  const total = Object.values(costs).reduce((s, x) => s + x, 0);
  process.stdout.write(`pending-costs: ${n} logs' check times written (${total.toFixed(0)} s in all)\n`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
