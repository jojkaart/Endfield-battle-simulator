// Round 42 (the round-41-several-targets report point 5): how many frames scripts/order-meets.ts orderMeets finds per
// development log, a sample spread over the list: the meeting frames (two operators' acting landings, unordered by the
// log's ms and the bars) and the tiered ones (a landing there consumes an infliction or forces a reaction), so the
// reach of `measure --only-decided ORDER:meets` / `ORDER:tiered` reads before a variant run. At 3abe499, 20 logs: 16
// with a meeting frame, 10 with a tiered one.
//
// Usage: node scripts/probes/order/meets-sample.ts [<n logs, default 8>]   (a replay per log, seconds each; development
// logs only, devFixtures)
import { loadGameData } from "@efsim/data";
import { effectiveKit } from "@efsim/engine";
import { batchOrder, devFixtures, logBuffReplay } from "@efsim/logs";
import { kitApplies, orderMeets } from "../../order-meets.ts";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const n = Number(process.argv[2] ?? 8);
const data = loadGameData();
const all = devFixtures();
const step = Math.max(1, Math.floor(all.length / n));
let meeting = 0;
let tieredLogs = 0;
let seen = 0;
for (let i = 0; i < all.length && seen < n; i += step) {
  const { short, fx } = all[i] as (typeof all)[number];
  seen++;
  const { replay: r } = logBuffReplay(data, fx);
  const applies = new Map(fx.team.map((b) => [b.operator, kitApplies(effectiveKit(data, b))]));
  const bars = batchOrder(fx.hits);
  const rec = new Set(r.reactions.map((e) => `${e.frame}|${e.operator}`));
  const m = orderMeets(r.hits, {
    applies: (h) => applies.get(h.operator)?.get(`${h.skillId}|${h.hitId}`) ?? applies.get(h.operator)?.get(h.hitId) ?? [],
    recorded: (f, op) => rec.has(`${f}|${op}`),
    loggedMs: (ref) => fx.hits[ref]?.t,
    barOrdered: (ref) => bars.has(fx.hits[ref] as never),
  });
  if (m.meets) meeting++;
  if (m.tiered) tieredLogs++;
  process.stdout.write(`${short}: ${m.meets} meeting frame(s), ${m.tiered} tiered${fx.severalTargets ? " (several targets)" : ""}\n`);
}
process.stdout.write(`${meeting} of ${seen} logs with a meeting frame, ${tieredLogs} with a tiered one (of ${all.length} development logs)\n`);
