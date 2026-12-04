// One trigger's landings per firing (scripts/probes/trigger-offsets/dump.ts writes the file): for each firing (log,
// trigger, firing frame), the replay's landing frames and the logged hits' exact frames, both from the firing, so a
// trigger's delay in the game shows beside the kit's (Arcane's lasers: the kit's 15, 19, 23, 27 after her Final Strike
// until 2026-11-28, the logs' first at 12.0 on average: now 12, 16, 20, 24).
//
//   node scripts/probes/trigger-offsets/series.ts <file.jsonl> <trigger> [--op <name>]
//
// Each line ends with the firing's event (its hit's operator and skill). Ends with the histogram of (logged exact −
// firing) per landing's place in its firing (0 first), rounded.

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
  trigger?: string;
  firedAt?: number;
  firedBy?: string;
}

const args = process.argv.slice(2);
if (args.includes("--help") || args.length < 2) {
  process.stdout.write("node scripts/probes/trigger-offsets/series.ts <file.jsonl> <trigger> [--op <name>]: a trigger's landings per firing, from the firing\n");
  process.exit(0);
}
const [file, trigger] = args as [string, string];
const opAt = args.indexOf("--op");
const op = opAt >= 0 ? args[opAt + 1] : undefined;
const rows = readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Row).filter((r) => r.trigger === trigger && r.firedAt !== undefined && (!op || r.op === op));
const firings = new Map<string, Row[]>();
for (const r of rows) {
  const k = `${r.log} ${r.firedAt}`;
  firings.set(k, [...(firings.get(k) ?? []), r]);
}
const byPlace = new Map<number, Map<number, number>>();
for (const [k, rs] of firings) {
  rs.sort((a, b) => a.frame - b.frame);
  const f = rs[0]!.firedAt as number;
  process.stdout.write(`${k}: replay ${rs.map((r) => r.frame - f).join(" ")} | logged ${rs.map((r) => (r.exact - f).toFixed(1) + (r.batch > 1 ? `(b${r.batch})` : "")).join(" ")} | ${rs[0]!.firedBy ?? ""}\n`);
  rs.forEach((r, i) => {
    const m = byPlace.get(i) ?? new Map<number, number>();
    const d = Math.round(r.exact - f);
    m.set(d, (m.get(d) ?? 0) + 1);
    byPlace.set(i, m);
  });
}
for (const [i, m] of [...byPlace].sort((a, b) => a[0] - b[0])) process.stdout.write(`place ${i}: ${[...m].sort((a, b) => a[0] - b[0]).map(([d, n]) => `${d}:${n}`).join(" ")}\n`);
