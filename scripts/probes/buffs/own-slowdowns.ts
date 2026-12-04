// Round 30 (2026-12-01): does a skill's slow-down hold the buffs on the operator it spares (engine assumption
// own-slowdown)? For each listed buff run the hold placement kept as a clock (holdClocks, verdict "bound"), on a holder
// other than the enemy: the log's last listed hit and the next unlisted hit on the holder as world time past the replay's
// expiry without hidden holds (lo, hi; s), and X: what the holder's own non-ultimate slow-downs held inside the instance
// beyond the other stops (Xsrc: the buff's owner's). Rule A (every stop holds it): no hidden hold fits where hi < 0;
// rule B (not the holder's own): where hi + X < 0. Prints the counts per group and the runs one rule can't fit.
//
//   node scripts/with-lock.ts --name own-slowdowns --kind single node scripts/probes/buffs/own-slowdowns.ts [fixture]
//
// Every development log (devFixtures), about 40 min. Writes nothing. 2026-12-01 at 3792ee1 (1,751 runs): own buffs with
// X > 0.1 s (279) A 2 impossible, B 0, but the median ask rises 0.10 → 0.63 s; others' buffs with the holder's own
// slow-downs (663) A 3, B 0; listed buffs barely tell the rules apart (the hidden holds absorb 0.4 s), Rossi's unlisted
// crit buff does (combo-crit-holds.ts).
import { loadGameData } from "@efsim/data";
import { FPS } from "@efsim/engine";
import { devFixtures, logBuffReplay } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const data = loadGameData();
interface Stop { readonly start: number; readonly scales: readonly number[]; readonly operator: string | null; readonly ultimate: boolean }
interface Row { log: string; clock: string; holder: string; own: boolean; S: number; E: number; lo: number; hi: number; X: number; Xsrc: number }
const fr = (ms: number) => Math.round((ms * FPS) / 1000);
function held(stops: readonly Stop[], a: number, b: number): number {
  let h = 0;
  for (let f = a; f < b; f++) {
    let m = 1;
    for (const s of stops) if (f >= s.start && f < s.start + s.scales.length) m = Math.min(m, s.scales[f - s.start] as number);
    h += 1 - m;
  }
  return h;
}
const world = (stops: readonly Stop[], a: number, b: number) => (b >= a ? b - a - held(stops, a, b) : -(a - b)) / FPS;
const rows: Row[] = [];
const ids = process.argv.slice(2);
for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
  const r = logBuffReplay(data, fx).replay;
  const stops = r.appliedStops as readonly Stop[];
  const hits = [...fx.hits].sort((a, b) => a.t - b.t);
  for (const w of r.holdClocks ?? []) {
    if (!w.instance || !w.run || !w.verdict.startsWith("bound") || w.holder === "enemy") continue;
    const { start: S, end: E } = w.instance;
    const run = w.run;
    const owner = w.clock.slice(0, w.clock.indexOf(":"));
    const off = hits.find((h) => h.t > run.lastListed && h.operator === w.holder && ![...h.effects, ...h.boundaryEffects].some((e) => e.buff === run.name && (e.source ?? owner) === owner));
    const mine = (op: string) => (held(stops, S, E) - held(stops.filter((s) => !(s.operator === op && !s.ultimate)), S, E)) / FPS;
    rows.push({ log: short, clock: w.clock, holder: w.holder, own: owner === w.holder, S: S / FPS, E: E / FPS, lo: world(stops, E, fr(run.lastListed)), hi: off ? world(stops, E, fr(off.t)) : Infinity, X: mine(w.holder), Xsrc: mine(owner) });
  }
}
const TOL = 0.2;
const groups: [string, (r: Row) => boolean][] = [
  ["own buffs, X > 0.1 s", (r) => r.own && r.X > 0.1],
  ["own buffs, X ≤ 0.1 s", (r) => r.own && r.X <= 0.1],
  ["others' buffs, holder's own X > 0.1 s", (r) => !r.own && r.X > 0.1],
  ["others' buffs, owner's own Xsrc > 0.1 s", (r) => !r.own && r.Xsrc > 0.1],
];
for (const [label, f] of groups) {
  const sel = rows.filter(f);
  for (const [rule, shift] of [["A", () => 0], ["B holder", (r: Row) => r.X], ["B owner", (r: Row) => r.Xsrc]] as const) {
    const asks = sel.map((r) => r.lo + shift(r)).sort((a, b) => a - b);
    process.stdout.write(`${rule.padEnd(9)} ${label.padEnd(40)} runs ${String(sel.length).padStart(4)}, impossible ${sel.filter((r) => r.hi + shift(r) < -TOL).length}, median ask ${(asks[Math.floor(asks.length / 2)] ?? NaN).toFixed(2)} s\n`);
  }
}
for (const r of rows.filter((r) => r.X > 0.1 && (r.hi < -TOL || r.hi + r.X < -TOL))) process.stdout.write(`  ${r.hi < -TOL ? "A" : "B"} can't fit: ${r.log} ${r.clock} on ${r.holder} ${r.S.toFixed(2)}–${r.E.toFixed(2)} s, lo ${r.lo.toFixed(2)} hi ${r.hi.toFixed(2)} X ${r.X.toFixed(2)}\n`);
process.stdout.write(`${rows.length} runs\n`);
