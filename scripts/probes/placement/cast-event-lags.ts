// Cast events placed as a placed cast's own (round 74, agent D: Si's Initial Stroke events taken by her next battle
// skill): over every development log, each logged cast event whose fate is `placed` (castassembly.ts loggedCastFates),
// the world ms from the event to its placed cast's start (negative: the cast before the event), counted per skill kind
// in buckets, and the events at least `--min` ms before their cast listed. Run: node
// scripts/probes/placement/cast-event-lags.ts [--min <ms>] [--kind battle|combo|ultimate] (a few minutes, placement
// only). 2026-12-20 at 63499072: battle 0–500 ms 282, 500–1000 33, ≥1000 19, 17 of them Si's normal_skill (0.87–2.49
// s before a battle skill placed from its hit); in 6a02 69.98, c779 59.04 and f4d7 63.82 s the event was her
// Initial Stroke (the burst at Artful Intent's end is inkmove_2, the Inksoul's path), so the check placed no Initial
// Stroke and forced the Final Stroke, which the unaided simulation drops (no Inksoul).
import { loadGameData } from "@efsim/data";
import { devFixtures, loggedCastFates, fixtureData } from "@efsim/logs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { printHelp } from "../../usage.ts";

export function main(): void {
  const args = process.argv.slice(2);
  const min = Number(args.includes("--min") ? args[args.indexOf("--min") + 1] : 1000);
  const kindArg = args.includes("--kind") ? args[args.indexOf("--kind") + 1] : undefined;
  const base = loadGameData();
  const buckets = new Map<string, number>();
  for (const f of devFixtures()) {
    const data = fixtureData(base, f.fx);
    for (const fate of loggedCastFates(data, f.fx)) {
      if (fate.fate !== "placed" || !fate.cast) continue;
      const kind = data.kits.operators[fate.operator]?.skills.find((s) => s.skillId === (fate.as ?? fate.skill))?.kind ?? "?";
      if (kindArg && kind !== kindArg) continue;
      const before = fate.cast.start > fate.t ? fate.cast.world : -fate.cast.world;
      const b = before >= 2000 ? "≥2000" : before >= 1500 ? "1500–2000" : before >= 1000 ? "1000–1500" : before >= 500 ? "500–1000" : before >= 0 ? "0–500" : "after";
      buckets.set(`${kind} ${b}`, (buckets.get(`${kind} ${b}`) ?? 0) + 1);
      if (before >= min) console.log(`${f.short} ${(fate.t / 1000).toFixed(2)} s ${data.operators[fate.operator]?.name} ${fate.skill.replace(/^chr_\d+_[a-z]+_/, "")}${fate.variant ? ` (variant ${fate.variant})` : ""}: the cast at ${(fate.cast.start / 1000).toFixed(2)} s, ${before.toFixed(0)} world ms after`);
    }
  }
  for (const [k, n] of [...buckets].sort()) console.log(`  ${k}: ${n}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main();
}
