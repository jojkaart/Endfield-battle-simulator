// The physical statuses' attacker freezes against the attacker's next press (round 35, the freezes lead 1; beside
// physical-freeze.ts, whose spanning casts are few: a Crush or Breach mostly comes with its cast's last hit). Per
// development log, per applying hit (the logged hit at the status hit's ms by the same operator, of the skill the
// status hit's Stagger `origin` names), every occurrence of that hit event: with a status at its ms (Crush, Breach, a
// Shatter credited to the same operator) or without (the same hit adding a Vulnerable stack, consuming none), and the
// time to the operator's next own landing of another cast (an event not of the applying skill), in world ms (the
// replay's stops of other operators taken out). If the status's layer-1 dilation held the attacker (0.1–0.65 s by the
// stacks consumed: up to 15 frames), her next press could come no sooner than that much later than without it: the
// lower edges of the two distributions are the test (players mash; the minimum is what the game allows).
//   node scripts/probes/freezes/attacker-next.ts [--rows]
// Writes nothing. Development logs only. 2026-12-02 (main 57931b9): no group's gaps with a status sit above its gaps
// without (Pogranichnik's battle skill → combo 1142–1512 ms with a Breach, 1627–2404 without; Mi Fu's
// normalskill_2 → attack 1 655–1387 with, 1156–2112 without). Against the kit: a27b 32.47 s Mi Fu's attack 1 655 ms
// after a 4-stack Crush (her mangle at frame 24, the skill's window at 28, attack 1's hit at 9: 433 ms unheld, 900 ms
// held 14 frames, 767 ms even with no window); d4fb 112.35 s the Endministrator's attack 4 595 ms after a 4-stack
// Crush (attack 4's first hit at frame 7: held, no sooner than 700 ms): not held.
import { loadGameData } from "@efsim/data";
import { devFixtures, placeHits, replayTimeStops, worldMs, operatorLabel } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const data = loadGameData();
const rowsOut = process.argv.includes("--rows");
const STATUS = new Set(["buff_physical_do_crushed", "buff_physical_do_fracture", "buff_common_cryst_triggered_physical_break"]);
type G = { with: number[]; without: number[] };
const groups = new Map<string, G>();
for (const { short, fx } of devFixtures({})) {
  if (fx.hits.some((h) => h.target)) continue;
  const statusHits = fx.hits.filter((h) => STATUS.has(h.event));
  if (!statusHits.length) continue;
  const stops = replayTimeStops(data, fx, placeHits(data, fx));
  const hits = [...fx.hits].sort((a, b) => a.t - b.t);
  // The applying hit events: by the status's operator, at its ms, of the skill its origin names.
  const appliers = new Map<string, string>(); // applying event -> origin skill
  const statusAt = new Set<string>();
  for (const s of statusHits) {
    const origin = (s.poise as { origin?: string } | undefined)?.origin;
    if (!origin) continue;
    const app = hits.find((h) => h.t === s.t && h.operator === s.operator && !STATUS.has(h.event) && h.event.startsWith(origin));
    if (!app) continue;
    appliers.set(`${s.operator}|${app.event}`, origin);
    statusAt.add(`${s.operator}|${app.event}|${s.t}`);
  }
  for (const [key, origin] of appliers) {
    const [op, ev] = key.split("|") as [string, string];
    const others = stops.filter((st) => st.operator !== op);
    const occ = [...new Set(hits.filter((h) => h.operator === op && h.event === ev).map((h) => h.t))];
    for (const t of occ) {
      const next = hits.find((h) => h.operator === op && h.t > t && !h.event.startsWith(origin) && !STATUS.has(h.event) && !h.event.startsWith("buff_"));
      if (!next || next.t - t > 3000) continue;
      const gap = worldMs(t, next.t, others);
      const withStatus = statusAt.has(`${op}|${ev}|${t}`);
      const g = `${operatorLabel(data, op)} ${ev.replace(/^chr_\d+_[a-z0-9]+_/, "")} → ${next.event.replace(/^chr_\d+_[a-z0-9]+_/, "")}`;
      const x = groups.get(g) ?? { with: [], without: [] };
      (withStatus ? x.with : x.without).push(Math.round(gap));
      groups.set(g, x);
      if (rowsOut) process.stdout.write(`${short} ${(t / 1000).toFixed(2)} ${g} ${withStatus ? "STATUS" : "-"} ${Math.round(gap)} ms\n`);
    }
  }
}
for (const [g, x] of [...groups].sort()) {
  if (!x.with.length) continue;
  const s = (xs: number[]) => xs.sort((a, b) => a - b).join(" ");
  process.stdout.write(`${g}\n  with a status (n ${x.with.length}): ${s(x.with)}\n  without (n ${x.without.length}): ${s(x.without)}\n`);
}
