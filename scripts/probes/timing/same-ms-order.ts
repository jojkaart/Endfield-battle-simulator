// Round 99: does the order of two cast events the log gives one ms say who acted first? Per pair of operators, over the
// development logs: how often each comes first in the fixture's order, combos and other skills apart. An order that never
// turns round, whichever icon was older, is the export's (or the import's) own sort, and no evidence of the presses.
// With --rows (cooldown-triggers.ts's lines) also: the combo pairs whose icons differ in age, older first against newer.
// Run: node scripts/probes/timing/same-ms-order.ts [--rows <rows.jsonl>]
// Reads the fixtures only, seconds; the hold-outs aren't read.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { FPS } from "@efsim/engine";
import { devFixtures } from "@efsim/logs";
import { printHelp } from "../../usage.ts";
import { clockOf } from "./cooldown-triggers-report.ts";
import type { LogRow, PressRow } from "./cooldown-triggers.ts";

export interface PairCount { readonly a: string; readonly b: string; ab: number; ba: number }

/** Counts each unordered pair of neighbours in a list of (time, operator) events sharing a time. */
export function pairCounts(events: readonly { readonly t: number; readonly operator: string }[], into = new Map<string, PairCount>()): Map<string, PairCount> {
  for (const [i, x] of events.entries()) for (let j = i + 1; j < events.length && events[j]!.t === x.t; j++) {
    const y = events[j]!;
    if (y.operator === x.operator) continue;
    const [a, b] = x.operator < y.operator ? [x.operator, y.operator] : [y.operator, x.operator];
    const c = into.get(`${a} ${b}`) ?? { a, b, ab: 0, ba: 0 };
    if (x.operator === a) c.ab++; else c.ba++;
    into.set(`${a} ${b}`, c);
  }
  return into;
}

function main(): void {
  const args = process.argv.slice(2), at = args.indexOf("--rows"), file = at < 0 ? undefined : args[at + 1];
  const data = loadGameData(), nm = (id: string): string => data.operators[id]?.name ?? id;
  const combos = new Map<string, PairCount>(), rest = new Map<string, PairCount>();
  const rows = new Map(file ? readFileSync(file, "utf8").trim().split("\n").map((l) => JSON.parse(l) as LogRow).map((r) => [r.log, r]) : []);
  let older = 0, newer = 0, tie = 0;
  for (const { short, fx } of devFixtures()) {
    const casts = fx.casts ?? [], isCombo = (s: string): boolean => /combo/.test(s);
    pairCounts(casts.filter((c) => isCombo(c.skill)), combos);
    pairCounts(casts.filter((c) => !isCombo(c.skill)), rest);
    const row = rows.get(short);
    if (!row) continue;
    const w = clockOf(row), near = (operator: string, t: number): PressRow | undefined => row.presses.filter((p) => p.operator === operator && !p.key.includes(">") && Math.abs(p.f - (t * FPS) / 1000) < 3 * FPS).sort((p, q) => Math.abs(p.f - (t * FPS) / 1000) - Math.abs(q.f - (t * FPS) / 1000))[0];
    const cs = casts.filter((c) => isCombo(c.skill));
    for (const [i, x] of cs.entries()) for (let j = i + 1; j < cs.length && cs[j]!.t === x.t; j++) {
      if (cs[j]!.operator === x.operator) continue;
      const a = near(x.operator, x.t)?.own, b = near(cs[j]!.operator, x.t)?.own;
      if (!a || !b) continue;
      const d = (w(b.at) - w(a.at)) / FPS;
      if (Math.abs(d) <= 0.2) tie++; else if (d > 0) older++; else newer++;
    }
  }
  for (const [name, m] of [["combo casts", combos], ["other casts", rest]] as const) {
    const all = [...m.values()], n = all.reduce((s, c) => s + c.ab + c.ba, 0), against = all.reduce((s, c) => s + Math.min(c.ab, c.ba), 0);
    console.log(`${name} of one ms: ${n} pairs of two operators, ${all.filter((c) => c.ab + c.ba > 1).length} pairs seen more than once; ${against} in the rarer order of their pair`);
    console.log(`  ${all.sort((p, q) => q.ab + q.ba - p.ab - p.ba).slice(0, 24).map((c) => (c.ab >= c.ba ? `${nm(c.a)} before ${nm(c.b)} ${c.ab}:${c.ba}` : `${nm(c.b)} before ${nm(c.a)} ${c.ba}:${c.ab}`)).join("; ")}`);
  }
  if (file) console.log(`combo pairs by their icons' ages in the replay: the older first ${older}, the newer first ${newer}, within 0.2 s of each other ${tie}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main();
}
