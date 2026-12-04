// The unpinned landings' offsets from their logged hits, by kind (scripts/probes/trigger-offsets/dump.ts writes the
// file): per operator, landing kind and key (skill/hit, a status's event) with its trigger, the count and a histogram
// of landing frame − the logged hit's frame (its ms rounded), and the same against the hits alone at their ms (batch 1:
// a ms no other hit shares, so not a flush of several).
//
//   node scripts/probes/trigger-offsets/offsets.ts <file.jsonl> [--op <name>] [--min n] [--logs]
//
// --logs adds each group's offsets per log (a shared offset or one log's). --min: groups of at least n (default 10).

import { readFileSync } from "node:fs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

interface Row {
  log: string;
  t: number;
  exact: number;
  batch: number;
  frame: number;
  op: string;
  kind: string;
  key: string;
  trigger?: string;
  firedAt?: number;
  firedBy?: string;
}

const args = process.argv.slice(2);
if (args.includes("--help") || !args[0]) {
  process.stdout.write("node scripts/probes/trigger-offsets/offsets.ts <file.jsonl> [--op <name>] [--min n] [--logs]: offsets by kind\n");
  process.exit(0);
}
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const rows: Row[] = readFileSync(args[0]!, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Row);
const op = opt("--op");
const min = Number(opt("--min") ?? 10);
const perLog = args.includes("--logs");

const groups = new Map<string, Row[]>();
for (const r of rows) {
  if (op && r.op !== op) continue;
  const k = `${r.op} ${r.kind} ${r.key}${r.trigger ? ` [${r.trigger}]` : ""}`;
  groups.set(k, [...(groups.get(k) ?? []), r]);
}
const hist = (xs: readonly number[]) => {
  const m = new Map<number, number>();
  for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1);
  return [...m].sort((a, b) => a[0] - b[0]).map(([o, n]) => `${o > 0 ? "+" : ""}${o}:${n}`).join(" ");
};
const off = (r: Row) => r.frame - Math.round(r.exact);
for (const [k, rs] of [...groups].sort((a, b) => b[1].length - a[1].length)) {
  if (rs.length < min) continue;
  const alone = rs.filter((r) => r.batch === 1);
  process.stdout.write(`${k}: ${rs.length}\n  all    ${hist(rs.map(off))}\n  alone  ${hist(alone.map(off))} (${alone.length})\n`);
  if (perLog) {
    const logs = new Map<string, Row[]>();
    for (const r of rs) logs.set(r.log, [...(logs.get(r.log) ?? []), r]);
    for (const [l, xs] of logs) process.stdout.write(`    ${l} ${hist(xs.map(off))}\n`);
  }
}
