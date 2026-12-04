// Probe (scripts/probes/README.md): accuracy round 31, Arcane (2026-12-02): each listed run on one operator's hits
// (buff, source, since) with the first and last hit listing it, by since; it read Solemn Phalanx's INT buffs running
// once in 00ae, a7a7, d7fb (docs/open-problems.md "Arcane's remaining error" item 1). Prints to stdout.
// node scripts/probes/arcane/listed-runs.ts <fixture.json> <operator id> [fromMs] [toMs]
import { readFileSync } from "node:fs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const [file, operator, from, to] = process.argv.slice(2);
if (!file || !operator) throw new Error("usage: node scripts/probes/arcane/listed-runs.ts <fixture.json> <operator> [fromMs] [toMs]");
type Effect = { buff: string; source: string | null; since: number | null; value: number | null };
const fx = JSON.parse(readFileSync(file, "utf8")) as { hits: { t: number; operator: string; effects: Effect[] }[] };
const seen = new Map<string, { since: number; first: number; last: number; n: number }>();
for (const h of fx.hits) {
  if (h.operator !== operator) continue;
  for (const e of h.effects) {
    const k = `${e.buff} ${e.source ?? "-"} ${e.since ?? "-"}`;
    const s = seen.get(k);
    if (s) {
      s.last = h.t;
      s.n++;
    } else seen.set(k, { since: e.since ?? -1, first: h.t, last: h.t, n: 1 });
  }
}
const lo = from ? Number(from) : -Infinity;
const hi = to ? Number(to) : Infinity;
const rows = [...seen].filter(([, s]) => s.since >= lo && s.since <= hi).sort((a, b) => a[1].since - b[1].since);
process.stdout.write(rows.map(([k, s]) => `${(s.since / 1000).toFixed(2)}  ${k.split(" ").slice(0, 2).join(" ")}  listed ${(s.first / 1000).toFixed(2)}–${(s.last / 1000).toFixed(2)} (${s.n})`).join("\n") + "\n");
