// Probe (round 41, e82d's final; scripts/probes/README.md): Si's hitless battle-button presses (Initial / Final
// Stroke) inside Arcane's Doubles Susceptibility runs: does the run outlive the press's Inksoul pull (press + 8
// frames)? And was the run a replacement (started where an earlier run of hers ended: a second touch inside a seal)?
// `node scripts/probes/kits/si-press-doubles.ts`, one line per press and run on stdout.
import { loadGameData } from "@efsim/data";
import { buffLanes, devFixtures, replayTimeStops, worldMs } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const data = loadGameData();
const ARC = "chr_0032_lizhiyan";
const SI = "chr_0036_jsspsi";
for (const { short, fx } of devFixtures({ dirs: ["verified", "pending", "multi"], withAllOperators: [ARC, SI] })) {
  const hits = [...fx.hits].sort((a, b) => a.t - b.t);
  const ultTimes = new Set(hits.filter((h) => h.operator === ARC && /ultimate_skill/.test(h.event)).map((h) => h.t));
  const lanes = buffLanes(fx, /vulnerable_natural/).filter((l) => l.source === ARC && l.since !== null && !ultTimes.has(l.since));
  let stops: ReturnType<typeof replayTimeStops> = [];
  try {
    stops = replayTimeStops(data, fx);
  } catch {
    stops = [];
  }
  const presses = (fx.casts ?? []).filter((c) => c.operator === SI && c.skill === `${SI}_normal_skill`).map((c) => c.t);
  const hitless = presses.filter((t) => !hits.some((h) => h.operator === SI && /normal_skill_abilityrange/.test(h.event) && h.t >= t && h.t <= t + 1200));
  for (const l of lanes) {
    const since = l.since as number;
    const end = l.nextUnlisted;
    const replaced = lanes.some((o) => o !== l && o.nextUnlisted !== null && Math.abs((o.lastListed ?? 0) - since) <= 120 && (o.since as number) < since);
    for (const p of hitless) {
      if (p < since - 100 || p > (end ?? l.lastListed)) continue;
      const pull = p + 267;
      const verdict = end !== null && pull > l.lastListed && pull <= end ? "ENDS AT PULL?" : pull <= l.lastListed ? "kept past pull" : "pull after run";
      process.stdout.write(
        `${short} run ${(since / 1000).toFixed(2)}–${(l.lastListed / 1000).toFixed(2)} (next ${end === null ? "end" : (end / 1000).toFixed(2)}, world ${(worldMs(since, l.lastListed, stops) / 1000).toFixed(2)})${replaced ? " REPLACEMENT" : ""}: press ${(p / 1000).toFixed(2)}, pull ~${(pull / 1000).toFixed(2)}: ${verdict}\n`,
      );
    }
  }
}
