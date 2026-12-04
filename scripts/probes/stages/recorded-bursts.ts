// Each logged recorded burst's part in the fight totals (Si's Artful Intent: rate × what her record holds) against
// the replay landing's own damage and the logged value (round 38, the stages agent). The totals value such a burst
// from its record's landings as they count them (enginecheck.ts recordedBurstRuns); the landing's own `exact` sums the
// replay's raw damage, without the fixture's stage factors or the log-only buffs (8915's three bursts under Hard 18's
// ×0.5 and ×0.2 shields: 81,675 against the log's 39,395 at 27.11 s).
//
//   node scripts/probes/stages/recorded-bursts.ts <fixture…>
//
// One line per totals part within 150 ms of a logged inkmove_2 or inkmark_projhit hit of its operator. Development
// logs only (devFixtures).

import { loadGameData } from "@efsim/data";
import { devFixtures, logBuffReplay } from "@efsim/logs";
import { engineHits, engineReport } from "@efsim/cli";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

if (process.argv.includes("--help")) {
  process.stdout.write("node scripts/probes/stages/recorded-bursts.ts <fixture…>: each recorded burst's totals part against the replay landing's own damage and the logged value\n");
  process.exit(0);
}
const data = loadGameData();
const BURST = /inkmove_2|inkmark_projhit/;
for (const { short, fx } of devFixtures({ ids: process.argv.slice(2) })) {
  const replay = logBuffReplay(data, fx);
  const totals = engineReport(data, fx, replay, engineHits(data, fx, replay)).totals;
  for (const p of totals.parts) {
    const ms = (p.frame * 1000) / 30;
    if (!fx.hits.some((h) => h.operator === p.operator && BURST.test(h.event) && Math.abs(h.t - ms) < 150)) continue;
    const l = replay.replay.hits.find((x) => x.frame === p.frame && x.operator === p.operator && x.skillId === p.skillId && x.hitId === p.hitId);
    process.stdout.write(`${short} ${(ms / 1000).toFixed(2)} s ${p.skillId} ${p.hitId}: part ${Math.round(p.damage)}, the landing's own ${l ? Math.round(l.exact) : "-"}, logged ${p.logged?.value ?? "-"}\n`);
  }
}
