// Round 36 (2026-12-03, the hold-outs' one-sided kinds): the logged physical statuses at each kill's ms (the log's last
// ms and every killGaps start), and whether their operator has another hit at that ms (none: the status killed before
// its skill's own hit landed; castsFromKillingStatuses). Development logs only. Run: node
// scripts/probes/onesided/killing-statuses.ts (stdout, a line per status).
import { devFixtures, killGaps } from "@efsim/logs";
import { parseReactionEvent } from "@efsim/engine";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const PHYSICAL = new Set(["lift", "knockdown", "crush", "breach", "shatter"]);
for (const { short, fx } of devFixtures({})) {
  const last = Math.max(...fx.hits.map((h) => h.t));
  const kills = [last, ...killGaps(fx).map((k) => k.from)];
  for (const t of kills) {
    const at = fx.hits.filter((h) => h.t === t);
    for (const h of at) {
      const r = parseReactionEvent(h.event);
      if (!r || !PHYSICAL.has(r.kind)) continue;
      const own = at.filter((x) => x.operator === h.operator && x !== h).map((x) => x.event.replace(/^chr_\d+_[a-z0-9]+_/, ""));
      process.stdout.write(`${short}${fx.severalTargets ? " [several]" : ""} ${t === last ? "end" : "kill"} ${(t / 1000).toFixed(3)} ${h.operator} ${h.event} ${h.value}${h.uncapped ? ` (uncapped ${h.uncapped})` : ""}; own at the ms: ${own.join(", ") || "none"}\n`);
    }
  }
}
