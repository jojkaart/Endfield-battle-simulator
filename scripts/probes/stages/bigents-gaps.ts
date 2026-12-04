// Gloomwald's Rage's later number shields (round 39, the stages agent): SkillData eny_0127_bigents_skill11 re-creates
// the boss's number shield mid-fight, and every hit while it holds deals 0 and isn't logged, so a later shield would
// show as a hitless stretch after the first logged hit. Per bigents fight, its stretches over 3 s between logged hits
// (round 39, seven logs: only 1cd1 34.39–37.97 s and 9847 50.47–53.53 s, both Liino's ultimate stops: `zmdlogs replay
// <fixture> --sp`, its EVENT line "a 2.57 s stop"; and 9555 69.59–72.69 s, Last Rite's ultimate, Si's combo hits on
// either side of it: a stop too).
//
//   node scripts/probes/stages/bigents-gaps.ts [fixture…]
//
// Read with docs/open-problems.md "The bigents' opening number shield". Development logs only (devFixtures).

import { devFixtures } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

if (process.argv.includes("--help")) {
  process.stdout.write("node scripts/probes/stages/bigents-gaps.ts [fixture…]: each Gloomwald's Rage log's stretches over 3 s between logged hits (a mid-fight number shield's unlogged hits)\n");
  process.exit(0);
}
const ids = process.argv.slice(2);
for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
  if (!fx.enemy?.id.startsWith("eny_0127_bigents")) continue;
  const ts = [...new Set(fx.hits.map((h) => h.t))].sort((a, b) => a - b);
  const gaps: string[] = [];
  for (let i = 1; i < ts.length; i++) if ((ts[i] ?? 0) - (ts[i - 1] ?? 0) > 3000) gaps.push(`${((ts[i - 1] ?? 0) / 1000).toFixed(2)}–${((ts[i] ?? 0) / 1000).toFixed(2)}`);
  process.stdout.write(`${short} ${fx.enemy.id}: first hit ${((ts[0] ?? 0) / 1000).toFixed(2)} s, last ${((ts.at(-1) ?? 0) / 1000).toFixed(2)} s; stretches over 3 s: ${gaps.join(", ") || "none"}\n`);
}
