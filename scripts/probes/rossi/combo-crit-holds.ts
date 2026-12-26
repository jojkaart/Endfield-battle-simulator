// Round 30 (2026-12-01): which stops hold Rossi's combo crit buff (buff_chr_0028_wulfa_combo_criticalrate, Moment of
// Blazing Shadow's Crit Rate and Crit DMG; no log lists it). Each replay instance's end read from her crit hits' damage
// (logged ÷ predicted at the replay's crit: ×1 the replay's side, its Crit DMG's ×(C ± 0.5)/C the other), so the last hit
// with it and the first hit without it after that; then, for each rule of what holds it, the hidden hold that window
// asks: [need, allow] (s) past the end the rule's stops give with no hidden hold. allow < 0: no hidden hold can fit
// ("!"). Rules: A every stop (the engine's, but for rounds 30 to 142), B not her own slow-downs (her combos'),
// C none of her own stops (her ultimate's time stop too). The replay's applied stops and its placed holds (printed).
//
//   node scripts/probes/rossi/combo-crit-holds.ts [fixture…]
//
// Development logs with Rossi (devFixtures). Writes nothing. 2026-12-01 at 3792ee1: A 6 of 32 windows allow no hidden
// hold, B 1 (8f32 85.30 s, off by 8 s: a refresh the replay makes, not the clock), C 1, but C asks 2–6 s of hidden hold
// in every window with her ultimate. Read before round 89 placed her sequence 2 where it is: 0.33 s too late, which is what
// A misses.
import { loadGameData } from "@efsim/data";
import { FPS } from "@efsim/engine";
import { devFixtures, hitsOf, logBuffReplay } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const KEY = "chr_0028_wulfa:combo_crit";
const ROSSI = "chr_0028_wulfa";
/** The buff's Crit DMG at the logs' levels (crit_damage_increase_rate): a hit read with it differs by (C ± this) / C. */
const CRIT_DMG = 0.5;
const D = 15 * FPS;
const data = loadGameData();
interface Stop { readonly start: number; readonly scales: readonly number[]; readonly operator: string | null; readonly ultimate: boolean }
const rules: Record<string, (s: Stop) => boolean> = { A: () => true, B: (s) => !(s.operator === ROSSI && !s.ultimate), C: (s) => s.operator !== ROSSI };
const fr = (ms: number) => (ms * FPS) / 1000;
const sec = (f: number) => (f / FPS).toFixed(2);
function world(stops: readonly Stop[], from: number, to: number): number {
  let w = 0;
  for (let f = Math.floor(from); f < to; f++) {
    let m = 1;
    for (const s of stops) if (f >= s.start && f < s.start + s.scales.length) m = Math.min(m, s.scales[f - s.start] as number);
    w += m;
  }
  return w;
}
const ids = process.argv.slice(2);
const bad: Record<string, number> = { A: 0, B: 0, C: 0 };
let windows = 0;
for (const { short, fx } of devFixtures({ withAllOperators: [ROSSI], ...(ids.length ? { ids } : {}) })) {
  const r = logBuffReplay(data, fx, { trace: [KEY] }).replay;
  const starts = [...new Set(r.traces.filter((t) => t.buff === KEY).map((t) => t.appliedAt))].sort((a, b) => a - b);
  const hits = (await hitsOf(() => data, short)).filter((x) => x.operator === ROSSI && x.crit !== false && x.replayCrit === true && x.predicted && x.landing);
  starts.forEach((start, n) => {
    const lim = Math.min(starts[n + 1] ?? Infinity, start + fr(32000));
    const on: number[] = [];
    const off: number[] = [];
    for (const h of hits) {
      if (fr(h.t) < start || fr(h.t) >= lim || !h.landing) continue;
      const replayOn = h.landing.modifiers.some((m) => m.kitBuff === KEY);
      const C = h.landing.zones.crit;
      const ratio = h.value / (h.predicted as number);
      const same = Math.abs(ratio - 1) < 0.02;
      const other = Math.abs(ratio - (replayOn ? (C - CRIT_DMG) / C : (C + CRIT_DMG) / C)) < 0.02;
      if (same !== other) (replayOn === same ? on : off).push(h.t);
    }
    const lo = on.length ? Math.max(...on) : null;
    const after = off.filter((t) => lo === null || t > lo);
    const hi = after.length ? Math.min(...after) : null;
    if (hi === null && (lo === null || fr(lo) < start + D)) return;
    windows++;
    const parts = Object.entries(rules).map(([k, keep]) => {
      const stops = r.appliedStops.filter(keep);
      let e = start + D;
      while (world(stops, start, e) < D && e < start + 5000) e++;
      const ask = (t: number | null, none: number) => (t === null ? none : fr(t) >= e ? world([], e, fr(t)) : -(e - fr(t)));
      const [need, allow] = [ask(lo, -Infinity), ask(hi, Infinity)];
      if (allow < -1) bad[k]!++;
      return `${k} [${sec(need)}, ${sec(allow)}]${allow < -1 ? "!" : ""}`;
    });
    const placed = (r.hiddenHolds?.holds ?? []).filter((h) => h.frame >= start && (hi === null || h.frame < fr(hi))).reduce((s, h) => s + h.frames, 0);
    process.stdout.write(`${short} ${sec(start).padStart(6)}: on to ${lo === null ? "-" : (lo / 1000).toFixed(2)}, off from ${hi === null ? "-" : (hi / 1000).toFixed(2)}; ${parts.join("  ")}; placed holds ${sec(placed)}\n`);
  });
}
for (const [k, n] of Object.entries(bad)) process.stdout.write(`rule ${k}: ${n} of ${windows} windows allow no hidden hold\n`);
