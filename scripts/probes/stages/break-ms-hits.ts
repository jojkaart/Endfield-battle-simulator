// The hits at a Stagger break's ms and in the 600 ms after it, per development log, 2026-12-02 (round 33, stages: is
// the game's Stagger multiplier on from the break itself, for every hit of its ms? open-problems' Hard 11 leftover). A
// break: a hit listing bar 0 after one listing a bar above 0. Per hit: the log, the break (s), the ms after it,
// whether it lists a bar, its verdict class, its error against the engine's primary reading, its verdict error, the
// operator and event. 2026-12-02: at the break's ms, the hits listing no bar read ×1 where the replay has them
// Staggered at 13 logs' breaks (19 hits at −0.231: 7910's Tangtang after Ardelia's breaking bomb, 2fd9, 8555, c83c,
// f879, …) and ×1.3 where it hasn't at others (12: c627, 8bca, 0c14, 1b17, c4f3, d572), the same operator and event
// either way; in the 600 ms after, none is off by ×1.3. Several-targets fights left out.
//
//   node scripts/probes/stages/break-ms-hits.ts [fixture ids…]        (every development log: under with-lock, ~10 min)
//
// Since round 32 (the round-33-stages report point 2) a view: `efsim zmdlogs hits <fixture…|--all> --at-breaks 600`
// (packages/logs/src/breakhits.ts: the same breaks and hits, with counts by class and error shape, from the cache).
//
// Development logs only (devFixtures). Writes nothing.
import { loadGameData } from "@efsim/data";
import { devFixtures, hitsOf } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const data = loadGameData();
const AFTER_MS = 600;
const only = process.argv.slice(2);
for (const { short, fx } of devFixtures(only.length ? { ids: only } : {})) {
  if (fx.severalTargets) continue;
  const breaks: number[] = [];
  let prev = Infinity;
  for (const h of fx.hits) {
    const bar = h.poise?.bar;
    if (bar === undefined || bar === null) continue;
    if (bar === 0 && prev > 0) breaks.push(h.t);
    prev = bar;
  }
  if (breaks.length === 0) continue;
  const recs = await hitsOf(() => data, short);
  for (const b of breaks) {
    for (const r of recs.filter((x) => x.t >= b && x.t < b + AFTER_MS)) {
      const h = fx.hits.find((x) => x.t === r.t && x.event === r.event && x.value === r.value);
      const err = (v: number | null | undefined) => (v === null || v === undefined ? "-" : v.toFixed(3));
      process.stdout.write(`${short}\t${(b / 1000).toFixed(2)}\t+${r.t - b}\t${h?.poise ? "bar" : "-"}\t${r.class}\t${err(r.error)}\t${err(r.verdictError as number | null | undefined)}\t${r.operator}\t${r.event}\n`);
    }
  }
}
process.stdout.write("EFSIM-DONE break-ms-hits pass\n");
