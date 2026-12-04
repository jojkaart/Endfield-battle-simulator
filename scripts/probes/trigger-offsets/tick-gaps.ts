// The logged gaps between consecutive hits of one event per operator (a tick series: Combustion's
// buff_common_burning_status, Rossi's bleed), development logs only: the histogram of gaps under a limit, in 10 ms
// bins, and their mean, so a tick interval in the game (1 s) shows beside the log's grain.
//
//   node scripts/probes/trigger-offsets/tick-gaps.ts <event> [--max ms] [--operator <name>]

import { loadGameData } from "@efsim/data";
import { devFixtures } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const args = process.argv.slice(2);
if (args.includes("--help") || !args[0]) {
  process.stdout.write("node scripts/probes/trigger-offsets/tick-gaps.ts <event> [--max ms] [--operator <name>]: logged gaps of a tick series\n");
  process.exit(0);
}
const event = args[0];
const opt = (n: string) => {
  const i = args.indexOf(n);
  return i >= 0 ? args[i + 1] : undefined;
};
const max = Number(opt("--max") ?? 1300);
const who = opt("--operator");
const data = loadGameData();
const bins = new Map<number, number>();
const gaps: number[] = [];
for (const { fx } of devFixtures()) {
  const byOp = new Map<string, number[]>();
  for (const h of fx.hits) if (h.event === event) byOp.set(h.operator, [...(byOp.get(h.operator) ?? []), h.t]);
  for (const [op, ts] of byOp) {
    if (who && data.operators[op]?.name !== who) continue;
    const s = [...new Set(ts)].sort((a, b) => a - b);
    for (let i = 1; i < s.length; i++) {
      const g = (s[i] as number) - (s[i - 1] as number);
      if (g > max) continue;
      gaps.push(g);
      const b = Math.floor(g / 10) * 10;
      bins.set(b, (bins.get(b) ?? 0) + 1);
    }
  }
}
for (const [b, n] of [...bins].sort((a, c) => a[0] - c[0])) process.stdout.write(`${String(b).padStart(5)} ${"#".repeat(Math.min(n, 100))} ${n}\n`);
const sorted = [...gaps].sort((a, b) => a - b);
process.stdout.write(`${gaps.length} gaps, mean ${(gaps.reduce((a, b) => a + b, 0) / gaps.length).toFixed(1)} ms, median ${sorted[Math.floor(sorted.length / 2)]} ms\n`);
