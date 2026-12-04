// Round 36 (2026-12-03, the hold-outs' one-sided kinds): how many development logs each kit operator is in, and how
// many physical-status hits (Lift, Knock Down, Crush, Breach, Shatter) the logs credit them with: a kit no development
// log has can carry a hold-out kind no development log shows (Da Pan and Antal: 0 logs). Run: node
// scripts/probes/onesided/roster.ts (stdout, a line per operator).
import { devFixtures } from "@efsim/logs";
import { parseReactionEvent } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const data = loadGameData();
const logs = new Map<string, number>();
const phys = new Map<string, number>();
for (const { fx } of devFixtures({})) {
  for (const b of fx.team) logs.set(b.operator, (logs.get(b.operator) ?? 0) + 1);
  for (const h of fx.hits) {
    const r = parseReactionEvent(h.event);
    if (r && ["lift", "knockdown", "crush", "breach", "shatter"].includes(r.kind)) phys.set(h.operator, (phys.get(h.operator) ?? 0) + 1);
  }
}
for (const op of Object.keys(data.kits.operators).sort()) process.stdout.write(`${op} ${data.operators[op]?.name ?? ""}: ${logs.get(op) ?? 0} logs, ${phys.get(op) ?? 0} physical statuses\n`);
