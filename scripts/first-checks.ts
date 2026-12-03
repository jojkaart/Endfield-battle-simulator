// A log refresh's first-checks table, one markdown row per development log, from the verdicts a run wrote (round 34,
// the round-36-refresh report point 3: the open-problems tables of the 2026-12-01 and 2026-12-03 refreshes were each
// assembled by a scratch script over measure's log-verdicts-pending.json, with operator names from the game data).
//
// Usage:
//   node scripts/first-checks.ts <fixture id…> [--from <scratch/measure/<time>>]
//
// The verdicts are the snapshots' (tests/snapshots/), or a measure run's folder with --from (its log-verdicts*.json:
// the code it measured). Per log: its stage (the fixture's `stage`, Tower n / Hard n where the id says so), the plain
// share of its hits with the mismatch count, the total damage error, per operator plain/hits and mismatches with the
// operator's own total where it is 5% or more off, the hit kinds 5% or more off, and the SP the replay ran short at
// logged casts. A hold-out is refused (CLAUDE.md: a hold-out's output is aggregates only), told apart by isHoldoutKey.

import { readFileSync, existsSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { isHoldoutKey, operatorNames, readSnapshots, ROOT, SP_SHORT, type Entry } from "./accuracy.ts";
import { printHelp } from "./usage.ts";

/** The counts' fields an operator's verdicts have (snapshotEntry's counts): their sum is the operator's hits. */
const COUNT_FIELDS = ["plain", "assumed", "fallback", "mismatch", "unvalued", "unquantified", "uncovered"] as const;
/** A total or a kind this far off (percent) is shown. */
export const OFF_PERCENT = 5;

/** A stage id as the tables name it: indie_battletower025_ex → Tower 25, indie_hard032 → Hard 32, else the id. */
export function stageLabel(stage: string | undefined): string {
  if (!stage) return "?";
  const tower = /^indie_battletower0*(\d+)/.exec(stage);
  if (tower) return `Tower ${tower[1]}`;
  const hard = /^indie_hard0*(\d+)/.exec(stage);
  return hard ? `Hard ${hard[1]}` : stage;
}

const pct = (x: number) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x).toFixed(1)}%`;

/** One log's row (`short`: its 4-character id; `names`: operator id → name). */
export function firstCheckRow(short: string, stage: string | undefined, entry: Entry, names: ReadonlyMap<string, string>): string {
  const totals = entry["totals"] ?? {};
  const ops = Object.keys(entry).filter((k) => k !== "totals");
  const hitsOf = (c: Readonly<Record<string, number | null>>) => COUNT_FIELDS.reduce((s, f) => s + (c[f] ?? 0), 0);
  const all = ops.reduce((s, op) => s + hitsOf(entry[op] ?? {}), 0);
  const plain = ops.reduce((s, op) => s + (entry[op]?.["plain"] ?? 0), 0);
  const mismatch = ops.reduce((s, op) => s + (entry[op]?.["mismatch"] ?? 0), 0);
  const perOp = ops.map((op) => {
    const c = entry[op] ?? {};
    const own = totals[`operator ${op}`];
    return `${names.get(op) ?? op} ${c["plain"] ?? 0}/${hitsOf(c)}, ${c["mismatch"] ?? 0}${typeof own === "number" && Math.abs(own) >= OFF_PERCENT ? ` (${pct(own)})` : ""}`;
  });
  const kinds = Object.entries(totals).filter(([k, v]) => k.startsWith("kind ") && k !== "kind none" && typeof v === "number" && Math.abs(v) >= OFF_PERCENT).map(([k, v]) => `${k.slice(5)} ${pct(v as number)}`);
  const sp = totals[SP_SHORT.sp];
  const damage = totals["damage"];
  return `| ${short} | ${stageLabel(stage)} | ${all ? ((100 * plain) / all).toFixed(1) : "?"}% (${mismatch}) | ${typeof damage === "number" ? pct(damage) : "?"} | ${perOp.join("; ")} | ${kinds.join(", ")} | ${typeof sp === "number" && sp > 0 ? `${sp} SP over ${totals[SP_SHORT.casts] ?? "?"} cast(s)` : ""} |`;
}

export const FIRST_CHECKS_HEAD = ["| Log | Stage | Plain (mism.) | Total | Per operator (plain/hits, mismatches) | Kinds off | SP short |", "|---|---|---|---|---|---|---|"];

async function main(argv: readonly string[]): Promise<number> {
  const fromAt = argv.indexOf("--from");
  const from = fromAt >= 0 ? argv[fromAt + 1] : undefined;
  if (fromAt >= 0 && from === undefined) throw new Error("--from takes a measure run's folder (scratch/measure/<time>)");
  const ids = argv.filter((a, i) => !a.startsWith("--") && !(fromAt >= 0 && i === fromAt + 1));
  if (!ids.length) throw new Error("usage: node scripts/first-checks.ts <fixture id…> [--from <scratch/measure/<time>>]");
  // The snapshots' files, or the measure folder's of the same names (the split stays the repository's).
  const read = (p: string) => {
    const file = from !== undefined && p.startsWith("tests/snapshots/") ? join(resolve(from), basename(p)) : join(ROOT, p);
    return existsSync(file) ? readFileSync(file, "utf8") : undefined;
  };
  const s = readSnapshots(read);
  const entries: [string, Entry][] = [...Object.entries(s.verified), ...Object.entries(s.pending)];
  const names = await operatorNames();
  const rows: string[] = [];
  for (const id of ids) {
    const bare = id.replace(/^zmdlogs-/, "");
    const found = entries.filter(([k]) => basename(k).startsWith(`zmdlogs-${bare}`));
    if (found.some(([k]) => isHoldoutKey(k, s.split))) throw new Error(`${id}: a hold-out log is never shown per log (its aggregates: measure, scripts/accuracy.ts)`);
    if (found.length !== 1) throw new Error(`${id}: ${found.length ? `${found.length} logs start so` : `no verdicts for it${from !== undefined ? ` in ${from}` : " in the snapshots (a new log: measure it, then --from)"}`}`);
    const [key, entry] = found[0] as [string, Entry];
    const fixture = join(ROOT, "fixtures", key);
    const stage = existsSync(fixture) ? (JSON.parse(readFileSync(fixture, "utf8")) as { stage?: string }).stage : undefined;
    rows.push(firstCheckRow(bare.slice(0, 4), stage, entry, names));
  }
  process.stdout.write(`${[...FIRST_CHECKS_HEAD, ...rows].join("\n")}\n`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === new URL(import.meta.url).pathname) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  try {
    process.exitCode = await main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`first-checks: ${e instanceof Error ? e.message : String(e)}\n`);
    process.exitCode = 1;
  }
}
