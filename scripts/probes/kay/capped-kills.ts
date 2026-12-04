// Capped kills (round 34, the Kay lead "2495's capped killing blow"): is a hit's uncapped value (the log's damage above
// the HP that was left) the hit's own damage or the log's overkill estimate? Every development log's hits with an
// uncapped value above their value, beside the replay's primary reading (the `zmdlogs hits` record, from its cache):
// unc/pred 1.0000 is the hit's own damage within ±1. Round 34: 54 of the 63 single-target last-ms ones with a reading
// plain, 3 matched by the log's listing; 2495's 64.18 s Kay bash ×1.543 is Hot Work's Nature DMG (plain under
// window-reaction press). Its numbers back logcheck.ts killingBlows (a capped kill judged by its uncapped value).
// Run: node scripts/with-lock.ts --name capped-kills node scripts/probes/kay/capped-kills.ts (prints; a hit cache miss
// checks the log, ~8 s each).
import { loadGameData } from "@efsim/data";
import { devFixtures, hitsOf } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const data = loadGameData();
const rows: string[] = [];
for (const { short, fx, file } of devFixtures()) {
  const capped = fx.hits.filter((h) => h.uncapped !== undefined && h.uncapped > h.value);
  if (capped.length === 0) continue;
  const last = Math.max(...fx.hits.map((h) => h.t));
  const recs = await hitsOf(() => data, file);
  for (const h of capped) {
    const r = recs.find((x) => x.t === h.t && x.event === h.event && x.operator === h.operator && x.value === h.value);
    const p = r?.predicted ?? null;
    const name = data.operators[h.operator]?.name ?? h.operator;
    const several = fx.severalTargets ? " several" : "";
    rows.push(
      `${short}${several} t=${h.t}${h.t === last ? " LAST" : ""} ${name} ${h.event} crit=${h.crit} value=${h.value} uncapped=${h.uncapped} ` +
        `predicted=${p === null ? "-" : Math.round(p)} unc/pred=${p ? (h.uncapped! / p).toFixed(4) : "-"} val/pred=${p ? (h.value / p).toFixed(4) : "-"} ` +
        `verdict=${r?.verdict ?? "?"}/${r?.class ?? ""} log=${r?.logReading ? Math.round(r.logReading) : "-"}`,
    );
  }
}
process.stdout.write(rows.join("\n") + "\n");
