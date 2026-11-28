// Factor-stretches round (2026-11-28): for a window of one fight, which counterfactual reading (a kit buff off, a
// boundary on or off, a value) puts each hit off by more than 0.4% on its logged value. Input: one fixture's
// `efsim zmdlogs hits <fixture> --json [--assume id=r] > scratch/x.jsonl`; run:
// node scripts/probes/factors/cf-tally.ts scratch/x.jsonl <from s> <to s> (stdout only).
import { readFileSync } from "node:fs";

const [file, from, to] = process.argv.slice(2);
const lines = readFileSync(file as string, "utf8").split("\n").filter((l) => l.startsWith("{"));
const tally = new Map<string, { n: number; ops: Set<string> }>();
let off = 0;
let total = 0;
for (const l of lines) {
  const h = JSON.parse(l);
  if (h.t < Number(from) * 1000 || h.t > Number(to) * 1000 || h.kind !== "skill" || !h.predicted) continue;
  total++;
  if (Math.abs(h.value / h.predicted - 1) < 0.004) continue;
  off++;
  const seen = new Set<string>();
  for (const c of h.counterfactuals ?? []) {
    if (c.reading == null || Math.abs(c.reading / h.value - 1) > 0.004) continue;
    const k = `${c.kind}: ${c.what}`;
    if (seen.has(k)) continue;
    seen.add(k);
    const e = tally.get(k) ?? { n: 0, ops: new Set() };
    e.n++;
    e.ops.add(h.operator.replace(/^chr_\d+_/, ""));
    tally.set(k, e);
  }
  if (h.logReading && Math.abs(h.logReading / h.value - 1) < 0.004) {
    const e = tally.get("(log reading)") ?? { n: 0, ops: new Set() };
    e.n++;
    e.ops.add(h.operator.replace(/^chr_\d+_/, ""));
    tally.set("(log reading)", e);
  }
}
process.stdout.write(`${off} of ${total} hits off by > 0.4% in ${from}–${to} s\n`);
for (const [k, e] of [...tally].sort((a, b) => b[1].n - a[1].n).slice(0, 15)) process.stdout.write(`  ${String(e.n).padStart(4)}  ${k}  (${[...e.ops].join(", ")})\n`);
