// A Combustion tick's attacker side (round 35, the order agent's lead 2): does a tick read the buffs the log lists at
// itself, at its Combustion's application, or at the tick before it? Every development log's logged Combustion ticks
// (one enemy; several-targets fights left out), checked twice: combustion-snapshot `last-tick` (the engine's snapshot
// retaken at each tick, the check's listing from the tick before: logcheck.ts tickSnapshotSource) with
// combustion-snapshot-zones `atk` (`--zones attacker`: the whole attacker side), against `application` with the whole
// attacker side (the check until round 35). A tick "moves" where its attacker-side entries (SNAPSHOT_ZONES: ATK, DMG
// bonus, Amp) differ between its own listing and the tick before's. Prints per moving tick both verdicts, then the
// counts. Round 35 (docs/design/assumptions.md combustion-snapshot-zones). Run (minutes: two replays per log with a
// Combustion): node scripts/with-lock.ts --name tick-listings node scripts/probes/ticks/listing-snapshots.ts
// [--ids a,b] [--zones attacker]
import { loadGameData } from "@efsim/data";
import { SNAPSHOT_ZONES, parseReactionEvent } from "@efsim/engine";
import { checkLog, devFixtures, logBuffReplay, tickSnapshotSource, type HitVerdict, type LogHit } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const data = loadGameData();
const ids = process.argv.includes("--ids") ? (process.argv[process.argv.indexOf("--ids") + 1] ?? "").split(",") : undefined;
// combustion-snapshot-zones beside `last-tick` (`--zones attacker` for the whole attacker side); the other side is
// always `application` with the whole attacker side, the check until round 35.
const zones = process.argv.includes("--zones") ? (process.argv[process.argv.indexOf("--zones") + 1] ?? "atk") : "atk";
const zoneEntries = (h: LogHit) =>
  h.effects
    .filter((e) => SNAPSHOT_ZONES.has(e.zone))
    .map((e) => `${e.buff}|${e.zone}|${e.element ?? ""}|${e.value}`)
    .sort()
    .join(";");
const plain = (v: HitVerdict | undefined) => v?.kind === "match" && v.class === "plain";
const label = (v: HitVerdict | undefined) => (v ? (v.kind === "match" ? v.class : v.kind) : "-");
const tally = { ticks: 0, moving: 0, lastTick: 0, application: 0, both: 0, neither: 0 };
for (const { short, fx } of devFixtures(ids ? { ids } : {})) {
  if (fx.severalTargets) continue;
  const ticks = fx.hits.filter((h) => parseReactionEvent(h.event)?.kind === "combustionTick");
  if (!ticks.length) continue;
  const run = (assume: Record<string, string>) => {
    const replay = logBuffReplay(data, fx, { assume });
    return { replay, verdicts: new Map(checkLog(data, fx, { replay }).map((v) => [v.hit, v])) };
  };
  const last = run({ "combustion-snapshot": "last-tick", "combustion-snapshot-zones": zones });
  const app = run({ "combustion-snapshot": "application", "combustion-snapshot-zones": "attacker" });
  for (const t of ticks) {
    tally.ticks++;
    const src = tickSnapshotSource(fx, t, last.replay.replay);
    if (!src || src.application || zoneEntries(src.hit) === zoneEntries(t)) continue;
    tally.moving++;
    const a = plain(last.verdicts.get(t));
    const b = plain(app.verdicts.get(t));
    if (a && b) tally.both++;
    else if (a) tally.lastTick++;
    else if (b) tally.application++;
    else tally.neither++;
    process.stdout.write(`${short} ${(t.t / 1000).toFixed(3)} ${data.operators[t.operator]?.name ?? t.operator} ${t.value}: the tick before at ${(src.hit.t / 1000).toFixed(3)}; last-tick ${label(last.verdicts.get(t))}, application ${label(app.verdicts.get(t))}\n`);
  }
  process.stderr.write(`${short} `);
}
process.stdout.write(
  `\n${tally.ticks} logged ticks; ${tally.moving} whose attacker-side listing differs from the tick before's: plain under last-tick only ${tally.lastTick}, application only ${tally.application}, both ${tally.both}, neither ${tally.neither}\n`,
);
