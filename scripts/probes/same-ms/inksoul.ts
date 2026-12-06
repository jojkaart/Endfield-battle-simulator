// Round 25 (same-ms task, 2026-11-28): Si's Artful Intent bursts, the logged burst, the log's record (recordedburst.ts
// recordedBurst, its reading nearest the burst, by hitter) and the replay's (replayRecord: a run of its landings, by
// hitter; the run can start elsewhere, so a hitter's share is approximate), per development log with Si.
//
//   node scripts/probes/same-ms/inksoul.ts [--ids a,b]      (prints to stdout)
import { loadGameData } from "@efsim/data";
import { effectiveKit, kitHitEntries, type LandedHit } from "@efsim/engine";
import { devFixtures, isRecordedBurst, logBuffReplay, recordedBurst, replayRecord, teamPanels } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const args = process.argv.slice(2);
const idsAt = args.indexOf("--ids");
const ids = idsAt >= 0 ? (args[idsAt + 1] ?? "").split(",") : undefined;
const data = loadGameData();
const name = (op: string) => data.operators[op]?.name ?? op;
const SI = "chr_0036_jsspsi";
for (const { short, fx } of devFixtures({ withAllOperators: ["Si"], ...(ids ? { ids } : {}) })) {
  const { replay } = logBuffReplay(data, fx);
  const team = teamPanels(data, fx);
  const b = fx.team.find((x) => x.operator === SI);
  const kit = b ? effectiveKit(data, b) : undefined;
  const events = new Set(kit ? kitHitEntries(kit).filter((e) => isRecordedBurst(e.hit)).flatMap((e) => e.hit.events) : []);
  for (const h of fx.hits) {
    if (h.operator !== SI || !events.has(h.event)) continue;
    const member = team.at(SI, h.t);
    if (!member) continue;
    const burst = recordedBurst(data, fx, member, h);
    const l = replay.landing(h);
    const lv = "unknown" in l ? null : (l as LandedHit);
    if ("unknown" in burst) {
      process.stdout.write(`${short} ${(h.t / 1000).toFixed(2)} logged ${h.uncapped ?? h.value} replay ${lv ? Math.round(lv.exact) : "-"}: ${burst.unknown}\n`);
      continue;
    }
    const reading = [...burst.readings].sort((x, y) => Math.abs(x.predicted - (h.uncapped ?? h.value)) - Math.abs(y.predicted - (h.uncapped ?? h.value)))[0];
    const start = replay.landing(burst.start);
    const rec = lv && !("unknown" in start) ? replayRecord(replay.hits, lv, burst.rate, (start as LandedHit).frame) : null;
    const ops = new Set([...Object.keys(reading?.byOperator ?? {}), ...Object.keys(rec ?? {})]);
    const parts = [...ops].map((op) => `${name(op)} log ${Math.round(reading?.byOperator[op] ?? 0)} replay ${rec ? Math.round(rec[op] ?? 0) : "?"}`).join("; ");
    process.stdout.write(`${short} ${(h.t / 1000).toFixed(2)} logged ${h.uncapped ?? h.value} log-read ${reading?.predicted ?? "-"} (lag ${reading?.lag}) replay ${lv ? Math.round(lv.exact) : "-"} rate ${burst.rate}: ${parts}\n`);
  }
}
