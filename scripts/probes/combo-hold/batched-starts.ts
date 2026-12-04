// Probe (scripts/probes/README.md): round 38's slow-downs agent (2026-12-03), docs/open-problems.md "Replay-only and
// log-only trigger landings" item 2. node scripts/probes/combo-hold/batched-starts.ts [--rows <skill part>]; reads
// the development logs, writes nothing.
// Per skill with its own slow-down (combos), over its placed casts with no other cast's stop from 200 ms before the
// slow-down to its last landing: the start each landing gives (logged ms less its kit frame) against the start its
// landings after the slow-down's end give (their median, the reference), for casts whose first landing the log batches
// with the cast's next landing of its key (one ms) and for the others; and the placed start against the reference.
// A batch inside the slow-down dated by its first slot puts the cast late (Si's combo: slashes at frames 14, 17, 20,
// 23 at one ms, "300 200 100 0"); docs/tried/2026-12-03-si-batched-combo-starts.diff dates it by its latest slot.
import { loadGameData } from "@efsim/data";
import { FPS } from "@efsim/engine";
import { castTimeStops, devFixtures, placeHits } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

if (process.argv.includes("--help")) {
  process.stdout.write("node scripts/probes/combo-hold/batched-starts.ts [--rows <skill part>]: see its header\n");
  process.exit(0);
}
const data = loadGameData();
const msOf = (f: number) => (f * 1000) / FPS;
const med = (xs: number[]) => [...xs].sort((x, y) => x - y)[Math.floor(xs.length / 2)] ?? NaN;
const rowsOf = process.argv[process.argv.indexOf("--rows") + 1];
type Row = { batched: boolean; first: number; placed: number; each: number[]; tag: string; frame: number; ramp: boolean };
const bySkill = new Map<string, Row[]>();
for (const { short, fx } of devFixtures({ dirs: ["verified", "pending"] })) {
  if (fx.severalTargets) continue;
  const placement = placeHits(data, fx);
  const stops = castTimeStops(data, placement.casts);
  const byCast = new Map<(typeof placement.casts)[number], { t: number; frame: number }[]>();
  for (const [h, p] of placement.hits) if (p.frame !== undefined && p.cast.kind === "combo") byCast.set(p.cast, [...(byCast.get(p.cast) ?? []), { t: h.t, frame: p.frame }]);
  for (const [c, list0] of byCast) {
    const own = stops.find((s) => s.operator === c.operator && s.skillId === c.skillId && Math.abs(msOf(s.start) - c.start) < 40);
    if (!own) continue;
    const list = [...list0].sort((a, b) => a.frame - b.frame || a.t - b.t);
    const last = list.at(-1) as { t: number; frame: number };
    if (stops.some((s) => s !== own && msOf(s.start) < last.t + 100 && msOf(s.start + s.scales.length) > msOf(own.start) - 200)) continue;
    const end = own.scales.findLastIndex((x) => x < 1) + 1;
    const after = list.filter((l) => l.frame > end);
    if (after.length < 2) continue;
    const ref = med(after.map((l) => l.t - msOf(l.frame)));
    const [first, second] = list as [{ t: number; frame: number }, { t: number; frame: number } | undefined];
    const row: Row = { batched: second !== undefined && second.t === first.t, first: first.t - msOf(first.frame) - ref, placed: c.start - ref, each: list.map((l) => l.t - msOf(l.frame) - ref), tag: `${short} ${(c.start / 1000).toFixed(2)}`, frame: first.frame, ramp: first.frame < end };
    bySkill.set(c.skillId, [...(bySkill.get(c.skillId) ?? []), row]);
  }
}
const ms = (x: number) => (Number.isNaN(x) ? "  -" : x.toFixed(0).padStart(4));
for (const [k, rs] of [...bySkill].sort()) {
  const b = rs.filter((r) => r.batched);
  const u = rs.filter((r) => !r.batched);
  process.stdout.write(`${k.padEnd(38)} first frame ${String(rs[0]?.frame).padStart(3)}${rs[0]?.ramp ? " (in its slow-down)" : "                  "} casts ${String(rs.length).padStart(3)}: batched ${String(b.length).padStart(3)} first − ref ${ms(med(b.map((r) => r.first)))} ms, placed − ref ${ms(med(b.map((r) => r.placed)))}; alone ${String(u.length).padStart(3)} first − ref ${ms(med(u.map((r) => r.first)))}, placed − ref ${ms(med(u.map((r) => r.placed)))}\n`);
  if (rowsOf && k.includes(rowsOf)) for (const r of rs) process.stdout.write(`   ${r.tag} ${r.batched ? "batched" : "alone  "} placed ${ms(r.placed)} each ${r.each.map((x) => x.toFixed(0)).join(" ")}\n`);
}
