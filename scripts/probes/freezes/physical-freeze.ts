// The physical statuses' attacker freezes (round 35, the freezes lead 1): buff_physical_do_crushed (Crush),
// buff_physical_do_fracture (Breach) and buff_physical_handle_cryst_break (a Shatter's handler) each run, at their
// start, a layer-1 TimeDilationAction on the enemy and on the status's source (effectTargets targetSource 4 and 1),
// curve interrupt_weakness (inline keys: about 0 for most of it, up to 1 at its end), 0.1 / 0.1 / 0.25 / 0.5 / 0.65 s
// by the Vulnerable stacks consumed (0–4): 2–15 frames held if it held a clock. The same slot and priority (-693798243,
// count 0) as buff_common_interrupted's and the Stagger Node's (buff_common_mini_poise_break), which hold no clock the
// logs show (scripts/probes/stagger/break-hold.ts NODES=1). Per logged status hit of every development log: each
// placed cast spanning it, its next landing after the hit against its last one before, in log ms less the kit frames
// and the replay's stops (`*` the attacker's own casts: held by the curve's frames if the dilation held her clock),
// and the enemy's tick series (holds.ts HOLD_SERIES). The count: the replay's status record at the hit's frame
// (Crush and Breach: stacks consumed; a Shatter: its level), `?` where none pairs.
//   node scripts/probes/freezes/physical-freeze.ts [ms after the hit, default 1500] [fixture id] [--quiet]
// Writes nothing. Development logs only. 2026-12-02 (main 57931b9): 107 status hits (41 Crush, 21 Breach, 46
// Shatter); one attacker row (her cast's landings rarely span her status: it comes with her cast's last hit; see
// attacker-next.ts), others' casts at 4 stacks n 14, median +23 ms; the enemy's ticks at 4 stacks n 17, median +24 ms
// (Rossi's bleed and Combustion, which a freeze doesn't hold anyway: not a test of the enemy's debuffs).
import { loadGameData } from "@efsim/data";
import { FPS } from "@efsim/engine";
import { devFixtures, hitsOf, placeHits, replayTimeStops, worldMs, HOLD_SERIES, operatorLabel } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const data = loadGameData();
const msOf = (f: number) => (f * 1000) / FPS;
const frameOf = (ms: number) => Math.round((ms * FPS) / 1000);
const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const quiet = process.argv.includes("--quiet");
const AFTER_MS = Number(args[0] ?? 1500);
const only = args[1];
const EVENTS: Record<string, string> = { buff_physical_do_crushed: "crush", buff_physical_do_fracture: "breach", buff_common_cryst_triggered_physical_break: "shatter" };
// Frames each count holds if the curve held a clock (interrupt_weakness, Σ 1 − scale over its frames; see the header).
const DUR = [0.1, 0.1, 0.25, 0.5, 0.65];
const med = (xs: number[]) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) / 2)]! : NaN);
const rows: { role: string; kind: string; count: number | null; res: number; log: string }[] = [];
const ticks: { kind: string; count: number | null; res: number; log: string }[] = [];
for (const { short, fx } of devFixtures(only ? { ids: [only] } : {})) {
  if (fx.hits.some((h) => h.target)) continue;
  const hitsHere = fx.hits.filter((h) => EVENTS[h.event]);
  if (!hitsHere.length) continue;
  const placement = placeHits(data, fx);
  const stops = replayTimeStops(data, fx, placement);
  // The check's landing of each logged status hit: its hitId `physical:<stacks>` (Crush, Breach) or the Shatter's.
  const counts = new Map<number, number>();
  for (const r of await hitsOf(() => data, short)) {
    const m = EVENTS[r.event] ? /:(\d+)$/.exec(r.landing?.hitId ?? "") : null;
    if (m) counts.set(r.t, Number(m[1]));
  }
  const countAt = (_kind: string, t: number): number | null => counts.get(t) ?? null;
  const seen = new Set<string>();
  for (const b of hitsHere) {
    const kind = EVENTS[b.event]!;
    if (seen.has(`${kind}@${b.t}`)) continue;
    seen.add(`${kind}@${b.t}`);
    const count = countAt(kind, b.t);
    const parts: string[] = [];
    const byCast = new Map<any, { t: number; frame: number }[]>();
    for (const [h, p] of placement.hits) if (p.frame !== undefined && p.cast.kind !== null && !EVENTS[h.event]) byCast.set(p.cast, [...(byCast.get(p.cast) ?? []), { t: h.t, frame: p.frame }]);
    for (const [c, list] of byCast) {
      const others = stops.filter((st) => st.operator !== c.operator);
      const inStop = (t: number) => others.some((st) => frameOf(t) >= st.start - 2 && frameOf(t) < st.start + st.scales.length + 2);
      const ok = list.filter((x) => !inStop(x.t)).sort((x, y) => x.t - y.t);
      const before = ok.filter((x) => x.t <= b.t && x.t >= b.t - 2500);
      const after = ok.filter((x) => x.t > b.t && x.t <= b.t + AFTER_MS);
      const last = before.at(-1);
      const next = after[0];
      if (!last || !next || next.frame <= last.frame) continue;
      const fa = frameOf(last.t), fz = frameOf(next.t);
      const straddle = others.some((st) => st.scales.some((x) => x < 1) && st.start < fz && st.start + st.scales.length > fa && (st.start < fa || st.start + st.scales.length > fz));
      if (straddle) continue;
      const res = worldMs(last.t, next.t, others) - msOf(next.frame - last.frame);
      const role = c.operator === b.operator ? "attacker" : "other";
      rows.push({ role, kind, count, res, log: short });
      parts.push(`${role === "attacker" ? "*" : ""}${operatorLabel(data, c.operator)} ${c.skillId.replace(/^chr_\d+_[a-z0-9]+_/, "")} ${(last.t / 1000).toFixed(2)}→${(next.t / 1000).toFixed(2)} ${res >= 0 ? "+" : ""}${res.toFixed(0)} (next ${(next.t - b.t).toFixed(0)} ms after)`);
    }
    const series = new Map<string, number[]>();
    for (const h of fx.hits) if (HOLD_SERIES[h.event]) series.set(`${h.event}|${h.operator}`, [...(series.get(`${h.event}|${h.operator}`) ?? []), h.t]);
    for (const [k, ts] of series) {
      const { period } = HOLD_SERIES[k.split("|")[0]!]!;
      const u = [...new Set(ts)].sort((x, y) => x - y);
      const i = u.findIndex((t) => t > b.t);
      if (i <= 0) continue;
      const [p, n] = [u[i - 1]!, u[i]!];
      if (n - p > period + 1500 || n - p < 0.5 * period) continue;
      const fa = frameOf(p), fz = frameOf(n);
      const straddle = stops.some((st) => st.scales.some((x) => x < 1) && st.start < fz && st.start + st.scales.length > fa && (st.start < fa || st.start + st.scales.length > fz));
      if (straddle) continue;
      const res = worldMs(p, n, stops) - period;
      ticks.push({ kind, count, res, log: short });
      parts.push(`tick ${k.split("|")[0]!.replace(/^buff_/, "").slice(0, 22)} ${(p / 1000).toFixed(2)}→${(n / 1000).toFixed(2)} ${res >= 0 ? "+" : ""}${res.toFixed(0)}`);
    }
    if (!quiet) process.stdout.write(`${short} ${(b.t / 1000).toFixed(2)} ${kind}${count === null ? "?" : ` ${count}`} by ${operatorLabel(data, b.operator)} (held if it held: ${count === null ? "?" : `${Math.round(DUR[Math.min(4, count)]! * 30 * 0.75)} f`})\n    ${parts.join("\n    ")}\n`);
  }
}
for (const role of ["attacker", "other"]) {
  for (const c of [null, 0, 1, 2, 3, 4]) {
    const r = rows.filter((x) => x.role === role && x.count === c).map((x) => x.res);
    if (!r.length) continue;
    process.stdout.write(`${role} count ${c ?? "?"}: n=${r.length} median ${med(r).toFixed(0)} ms; |r|<100: ${r.filter((x) => Math.abs(x) < 100).length}; > +150: ${r.filter((x) => x > 150).length}; values ${r.map((x) => x.toFixed(0)).join(" ")}\n`);
  }
}
for (const c of [null, 0, 1, 2, 3, 4]) {
  const r = ticks.filter((x) => x.count === c).map((x) => x.res);
  if (r.length) process.stdout.write(`ticks count ${c ?? "?"}: n=${r.length} median ${med(r).toFixed(0)} ms; values ${r.map((x) => x.toFixed(0)).join(" ")}\n`);
}
