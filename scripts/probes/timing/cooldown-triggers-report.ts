// Round 94 (engine assumption combo-window-cooldown): reads the lines cooldown-triggers.ts collected (no replay) and
// compares what each reading says of a combo trigger inside its combo's cooldown with every logged combo press.
//   1. how often an icon is pressed, by its trigger's time against the cooldown's end (an ordinary icon: after it);
//   2. each option's icons against the presses: no icon at a press, a press past an older icon (the shared key fires
//      the oldest, in-game test 126), one past an icon whose operator is inside her ultimate (the owner, 2026-12-22:
//      nobody's combo fires then);
//   3. each option's likelihood, alone and with the replay's cooldown ending late by an amount fitted on half a of the
//      logs and judged on half b (the parity of the log id's first four characters);
//   4. whether the presses after a trigger inside the cooldown follow the trigger (the cooldown was over in the game: an
//      ordinary icon) or our cooldown's end (a kept icon), at the ordinary icons' delays;
//   5. an icon under its operator's own ultimate (combo-window-ultimate, in-game test 140);
//   6. a window a press ran in, its combo ready again before the window's 6 s are over: is it pressed (round 102,
//      combo-window-press)?
// Run: node scripts/probes/timing/cooldown-triggers-report.ts <rows.jsonl> [--cases] [--again] [--operator <name>]
//   --again     section 6's windows, a line each
//   --cases     the disputed presses, a line each: shut (no icon under `shut`) and passed (an older icon only `trigger` has)
//   --operator  section 1 for one operator, or for all but one (-Typhoeus)
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { COMBO_WINDOW_FRAMES, FPS } from "@efsim/engine";
import { printHelp } from "../../usage.ts";
import type { CastRow, LogRow, OpeningRow, PressRow, StateRow } from "./cooldown-triggers.ts";

/** Presses this many world frames apart are one slow-down's, whose order the placement can't tell (combo-order.ts). */
const SAME_STOP = 3;
const sec = (f: number, digits = 2): string => (f / FPS).toFixed(digits);
const pct = (k: number, n: number): string => `${k}/${n}${n ? ` ${Math.round((100 * k) / n)}%` : ""}`;
const real = (o: OpeningRow): boolean => o.kind !== "forced" && o.kind !== "ahead";
/** The regular windows: a window of an operator's own next sequence (Rossi's combo 3) has no trigger of the team's. */
const regular = (key: string): boolean => !key.includes(">");
export const half = (log: string): "a" | "b" => (parseInt(log.slice(0, 4), 36) % 2 === 0 ? "a" : "b");
/** Tower 25's combo rate moves the cooldowns there: the replay's ready frame is the least sure in these fights. */
const comboRate = (row: LogRow): boolean => row.keys.some((k) => k.readies.some((r) => r.source.includes("tower_025")));

/** World frames at a replay frame, between the rows' own pairs. */
export function clockOf(row: LogRow): (f: number) => number {
  const at = new Map<number, number>([[0, 0]]);
  for (const x of [...row.casts, ...row.presses, ...row.keys.flatMap((k) => k.openings)]) at.set(x.f, x.w);
  for (const r of row.keys.flatMap((k) => k.readies)) { at.set(r.f, r.w); at.set(r.to, r.wTo); }
  const xs = [...at].sort((p, q) => p[0] - q[0]);
  return (f) => {
    let lo = 0, hi = xs.length - 1;
    const end = xs[hi]!;
    if (f >= end[0]) return end[1] + f - end[0];
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xs[m]![0] <= f) lo = m; else hi = m; }
    const [a, wa] = xs[lo]!, [b, wb] = xs[hi]!;
    return wa + ((f - a) * (wb - wa)) / (b - a);
  };
}

/** From one press of a combo to the next: its cooldown's end, the last trigger inside it and the first after it. */
export interface Episode {
  readonly row: LogRow;
  readonly name: string;
  readonly key: string;
  readonly ready: number;
  readonly wReady: number;
  readonly source: string;
  readonly state?: StateRow;
  readonly inside?: OpeningRow;
  readonly fresh?: OpeningRow;
  readonly press?: PressRow;
  /** The world frame the next press, trigger or the fight's end stops the wait at. */
  readonly wEnd: number;
}

export function episodesOf(row: LogRow): Episode[] {
  const out: Episode[] = [];
  for (const k of row.keys) {
    if (!regular(k.key)) continue;
    const presses = row.presses.filter((p) => p.key === k.key).sort((a, b) => a.f - b.f);
    const opens = k.openings.filter(real);
    for (const [i, before] of presses.entries()) {
      const press = presses[i + 1];
      const limit = press?.f ?? row.end;
      // The press's own setting, then each later one made while it still ran (a cut, a rate's change): the last is the
      // cooldown's end. A set after the end is ignored (2 cases).
      let r: (typeof k.readies)[number] | undefined;
      for (const x of k.readies.filter((y) => y.f >= before.f && y.f < limit).sort((a, b) => a.f - b.f)) if (!r || x.f < r.to) r = x;
      if (!r || r.to >= row.end) continue;
      const inside = opens.filter((o) => o.f > before.f && o.f < Math.min(r.to, limit)).at(-1);
      const fresh = opens.find((o) => o.f >= r.to && o.f <= limit);
      out.push({ row, name: k.name, key: k.key, ready: r.to, wReady: r.wTo, source: r.source, ...(r.state ? { state: r.state } : {}), ...(inside ? { inside } : {}), ...(fresh ? { fresh } : {}), ...(press ? { press } : {}), wEnd: r.wTo + (row.end - r.to) });
    }
  }
  return out;
}

/** Whether what the trigger saw is still true in a state: the enemy still has the status, the Signs are still full. */
export function stillTrue(o: OpeningRow, st: StateRow | undefined): boolean {
  const e = o.event;
  if (!e || !st) return false;
  if (e.type === "status" && e.kind === "reaction") return st.statuses.includes(e.what ?? "");
  if (e.type === "status" && e.kind === "inflicted") return st.infliction?.[0] === e.what;
  if (e.type === "status" && e.kind === "vulnerable") return st.vulnerable > 0;
  if (e.type === "status" && e.kind === "physical") return st.physical.includes(e.what ?? "");
  return (o.by?.includes("sign") ?? false) && (st.stacks["signs"] ?? 0) >= 8;
}
const kindOf = (o: OpeningRow): string => (o.event?.type === "status" ? (o.event.kind ?? "status") : (o.event?.type ?? "?"));

/** What an option makes of a trigger inside the cooldown, its lead (seconds before the cooldown's end) given. */
export interface Option {
  readonly name: string;
  readonly keeps: (o: OpeningRow, lead: number, st: StateRow | undefined) => boolean;
  /** The icon's 6 s count from the cooldown's end, not from the trigger. */
  readonly fromEnd?: true;
  /** Its place in the queue is the trigger's, not the cooldown's end. */
  readonly placeAtTrigger?: true;
  /** The cooldown ends this many seconds before the replay's. */
  readonly shorter?: number;
}
export const OPTIONS: readonly Option[] = [
  { name: "trigger", keeps: () => true },
  { name: "trigger, queued from the trigger", keeps: () => true, placeAtTrigger: true },
  { name: "ready", keeps: () => true, fromEnd: true },
  ...[3, 2, 1.5, 1, 0.75, 0.5, 0.25].map((n): Option => ({ name: `kept in the last ${n} s`, keeps: (_o, lead) => lead <= n })),
  { name: "kept while still true", keeps: (o, _lead, st) => stillTrue(o, st) },
  { name: "kept while still true, 6 s from the end", keeps: (o, _lead, st) => stillTrue(o, st), fromEnd: true },
  { name: "shut", keeps: () => false },
  ...[0.25, 0.5, 1, 1.5].map((n): Option => ({ name: `shut, cooldowns ${n} s shorter`, keeps: () => false, shorter: n })),
];

export interface Icon {
  readonly key: string;
  readonly name: string;
  readonly operator: string;
  readonly at: number;
  readonly atW: number;
  readonly place: number;
  readonly untilW: number;
  /** Seconds from its trigger to the cooldown's end: over 0, a trigger inside the cooldown. */
  readonly lead: number;
  readonly opening: OpeningRow;
  end: number;
  how: "pressed" | "replaced" | "ran out" | "open";
  press?: PressRow;
}

/** The icons an option has up over a fight, the logged presses taking them. */
export function iconsOf(row: LogRow, opt: Option, w = clockOf(row)): Icon[] {
  const out: Icon[] = [];
  for (const k of row.keys) {
    if (!regular(k.key)) continue;
    const presses = row.presses.filter((p) => p.key === k.key);
    const events = [...k.openings.filter(real).map((o) => ({ f: o.f, o, p: undefined })), ...presses.map((p) => ({ f: p.f, o: undefined, p }))].sort((a, b) => a.f - b.f || (a.o ? -1 : 1));
    let up: Icon[] = [];
    for (const { f, o, p } of events) {
      if (p) {
        const mine = up.filter((i) => i.how === "open" && i.at <= f && i.untilW >= p.w - 1).at(-1);
        for (const i of up) if (i.how === "open") { i.how = i === mine ? "pressed" : i.at <= f ? "ran out" : "replaced"; i.end = Math.max(i.at, f); if (i === mine) i.press = p; }
        up = [];
        continue;
      }
      if (!o) continue;
      const next = presses.find((x) => x.f > f)?.f ?? row.end;
      let ready = o.ready, state: StateRow | undefined;
      for (const r of k.readies) if (r.f > f ? r.f < Math.min(ready, next) : r.to === ready) { ready = r.to; state = r.state; }
      ready -= Math.round((opt.shorter ?? 0) * FPS);
      const lead = (ready - f) / FPS;
      if (lead > 0 && !opt.keeps(o, lead, state)) continue;
      const at = Math.max(f, ready), atW = lead > 0 ? w(ready) : o.w;
      const untilW = (lead > 0 && opt.fromEnd ? atW : o.w) + COMBO_WINDOW_FRAMES;
      if (untilW < atW) continue;
      for (const i of up) if (i.how === "open") { i.how = i.untilW < atW ? "ran out" : "replaced"; i.end = Math.max(i.at, at); }
      const icon: Icon = { key: k.key, name: k.name, operator: k.operator, at, atW, place: lead > 0 && !opt.placeAtTrigger ? at : f, untilW, lead, opening: o, end: row.end, how: "open" };
      out.push(icon);
      up.push(icon);
    }
  }
  return out;
}
export const iconsUpAt = (icons: readonly Icon[], p: PressRow): Icon[] => icons.filter((i) => i.at < p.f && i.untilW >= p.w && (i.how === "open" || i.end >= p.f));
/** The operator's own action that keeps her combo out at a frame (CastRow.free). */
const lockAt = (row: LogRow, operator: string, f: number): CastRow | undefined => row.casts.find((c) => c.operator === operator && c.f <= f && (c.free ?? c.f) > f);

interface Judged { readonly none: PressRow[]; readonly passed: { p: PressRow; own: Icon; older: Icon }[]; readonly first: Icon[]; sameStop: number; underUltimate: number }
function judge(row: LogRow, opt: Option, w?: (f: number) => number): Judged {
  const icons = iconsOf(row, opt, w), r: Judged = { none: [], passed: [], first: [], sameStop: 0, underUltimate: 0 };
  for (const p of row.presses) {
    if (!regular(p.key)) continue;
    const up = iconsUpAt(icons, p), own = up.find((i) => i.key === p.key);
    if (!own) { r.none.push(p); continue; }
    const others = up.filter((i) => i.key !== p.key);
    for (const older of others.filter((i) => i.place < own.place)) {
      if (older.press && older.press.w - p.w <= SAME_STOP) { r.sameStop++; continue; }
      r.passed.push({ p, own, older });
      if (lockAt(row, older.operator, p.f)?.kind === "ultimate") r.underUltimate++;
    }
    if (others.some((i) => i.place > own.place)) r.first.push(own);
  }
  return r;
}

/* 1. The press rate by the trigger's time. */
function rates(episodes: readonly Episode[], logs: readonly LogRow[], operator?: string): string[] {
  const chosen = episodes.filter((e) => !operator || (operator.startsWith("-") ? e.name !== operator.slice(1) : e.name === operator));
  interface Case { readonly x: number; readonly iconW: number; readonly stopW: number; readonly e: Episode; readonly o: OpeningRow }
  const cases: Case[] = [];
  for (const e of chosen) {
    if (e.inside) cases.push({ x: (e.inside.f - e.ready) / FPS, iconW: e.wReady, stopW: Math.min(e.fresh?.w ?? Infinity, e.wEnd), e, o: e.inside });
    // An ordinary icon: no trigger in the cooldown's last 2 s blurs it.
    if (e.fresh && !(e.inside && e.ready - e.inside.f <= 2 * FPS)) {
      const fresh = e.fresh, next = logs.find((l) => l === e.row)?.keys.find((k) => k.key === e.key)?.openings.find((o) => o.f > fresh.f + 1 && real(o));
      cases.push({ x: (fresh.f - e.ready) / FPS, iconW: fresh.w, stopW: Math.min(next?.w ?? Infinity, e.wEnd), e, o: fresh });
    }
  }
  const within = (xs: readonly Case[], s: number): string => {
    let n = 0, k = 0;
    for (const c of xs) { const p = c.e.press?.w ?? Infinity; if (p <= c.stopW && p - c.iconW <= s * FPS) { n++; k++; } else if (c.stopW - c.iconW >= s * FPS) n++; }
    return pct(k, n);
  };
  const median = (v: number[]): string => (v.length ? sec(v.sort((a, b) => a - b)[Math.floor(v.length / 2)]!) : "-");
  const line = (name: string, xs: readonly Case[]): string => {
    const hit = xs.filter((c) => c.e.press && c.e.press.w <= c.stopW && c.e.press.w - c.iconW <= 2 * FPS);
    return `${name.padEnd(22)} ${String(xs.length).padStart(5)} | ${within(xs, 1).padEnd(12)} ${within(xs, 2).padEnd(12)} | ${String(hit.filter((c) => c.e.press!.f < c.e.ready).length).padStart(3)} | ${median(hit.map((c) => c.e.press!.f - c.o.f)).padStart(6)} ${median(hit.map((c) => c.e.press!.f - c.e.ready)).padStart(6)}`;
  };
  const edges = [-6, -4, -3, -2, -1.5, -1, -0.5, -0.25, 0, 0.25, 0.5, 1, 2, 4, 10, Infinity];
  const out = ["trigger − cooldown end   icons | pressed within 1 s, 2 s of coming up, before another trigger | before the cooldown's end | median press − trigger, press − cooldown end"];
  for (const [i, a] of edges.slice(0, -1).entries()) { const b = edges[i + 1]!; out.push(line(`${a} to ${b} s`, cases.filter((c) => c.x >= a && c.x < b))); }
  const own = (c: Case): boolean => c.o.controlled !== undefined && c.o.event?.operator === c.o.controlled;
  const ordinary = cases.filter((c) => c.x >= 0), kept = cases.filter((c) => c.x < 0 && c.x > -6);
  out.push("the same, inside the cooldown (the last 6 s) against after it:");
  for (const [name, f] of [["controlled's trigger", own], ["another's trigger", (c: Case) => !own(c)]] as const) out.push(line(`${name}, in`, kept.filter(f)), line(`${name}, after`, ordinary.filter(f)));
  // The log's own player: those who press an ordinary icon soonest.
  const quick = new Map<LogRow, number>();
  for (const row of logs) { const xs = ordinary.filter((c) => c.e.row === row && c.stopW - c.iconW >= FPS / 2); if (xs.length >= 4) quick.set(row, xs.filter((c) => c.e.press && c.e.press.w - c.iconW <= FPS).length / xs.length); }
  const order = [...quick].sort((a, b) => b[1] - a[1]).map(([r]) => r), third = Math.ceil(order.length / 3);
  for (const [name, rows] of [["quickest third", order.slice(0, third)], ["middle third", order.slice(third, 2 * third)], ["slowest third", order.slice(2 * third)]] as const) { const s = new Set(rows); out.push(line(`${name}, in`, kept.filter((c) => s.has(c.e.row))), line(`${name}, after`, ordinary.filter((c) => s.has(c.e.row)))); }
  return out;
}

/* 3. The likelihood: an icon is pressed at the ordinary icons' rate, a dark combo almost never. */
const STEP = 3, BINS = 60, DARK = 0.0012;
const LATE = [0, 0.15, 0.3, 0.45, 0.6, 0.8, 1, 1.25, 1.5, 1.75, 2, 2.5];
function hazardOf(episodes: readonly Episode[]): number[] {
  const at = new Array<number>(BINS).fill(0), hit = new Array<number>(BINS).fill(0);
  for (const e of episodes) {
    if (!e.fresh || (e.inside && e.wReady - e.inside.w <= COMBO_WINDOW_FRAMES)) continue;
    const p = e.press ? e.press.w - e.fresh.w : Infinity, c = Math.min(COMBO_WINDOW_FRAMES, e.wEnd - e.fresh.w);
    for (let i = 0; i < BINS && i * STEP <= c; i++) { at[i]!++; if (p < (i + 1) * STEP) { hit[i]!++; break; } }
  }
  return at.map((_, i) => { let n = 0, k = 0; for (let j = Math.max(0, i - 1); j <= Math.min(BINS - 1, i + 1); j++) { n += at[j]!; k += hit[j]!; } return Math.max(0.01, k / Math.max(1, n)); });
}
/** The chance of an episode's wait and press under an option, the cooldown ending `late` seconds before the replay's. */
function chance(e: Episode, opt: Option, late: number, hazard: readonly number[], w: (f: number) => number): number {
  const o = e.inside!, ready = e.ready - late * FPS, lead = (ready - o.f) / FPS, wReady = late ? w(ready) : e.wReady;
  let from = Infinity, until = 0;
  if (lead <= 0) { from = o.w; until = from + COMBO_WINDOW_FRAMES; } else if (opt.keeps(o, lead, e.state)) { from = wReady; until = (opt.fromEnd ? wReady : o.w) + COMBO_WINDOW_FRAMES; }
  const end = Math.min(e.fresh?.w ?? Infinity, e.wEnd, e.wReady + 10 * FPS), p = e.press?.w ?? Infinity;
  let log = 0;
  for (let t = o.w; t < end; t += STEP) {
    const h = t >= from - 2 && t < until ? hazard[Math.min(BINS - 1, Math.max(0, Math.floor((t - from) / STEP)))]! : DARK;
    if (p < t + STEP) return Math.exp(log) * h;
    log += Math.log(1 - h);
  }
  return Math.exp(log);
}
function likelihoods(episodes: readonly Episode[]): string[] {
  const hazard = hazardOf(episodes), clocks = new Map<LogRow, (f: number) => number>();
  const w = (row: LogRow): ((f: number) => number) => { const c = clocks.get(row) ?? clockOf(row); clocks.set(row, c); return c; };
  const es = episodes.filter((e) => e.inside && !(e.press && e.press.f <= e.inside.f));
  const table = (opt: Option): Map<Episode, number[]> => new Map(es.map((e) => [e, LATE.map((d) => chance(e, opt, d, hazard, w(e.row)))]));
  const fit = (t: Map<Episode, number[]>, on: readonly Episode[]): number[] => {
    let x = LATE.map(() => 1 / LATE.length);
    for (let i = 0; i < 200; i++) { const n = LATE.map(() => 0); for (const e of on) { const r = t.get(e)!, s = r.reduce((a, v, j) => a + v * x[j]!, 0); r.forEach((v, j) => (n[j] = n[j]! + (v * x[j]!) / s)); } x = n.map((v) => v / on.length); }
    return x;
  };
  const score = (t: Map<Episode, number[]>, x: readonly number[], on: readonly Episode[]): number => on.reduce((a, e) => a + Math.log(t.get(e)!.reduce((s, v, j) => s + v * x[j]!, 0)), 0);
  const a = es.filter((e) => half(e.row.log) === "a"), b = es.filter((e) => half(e.row.log) === "b"), exact = LATE.map((d) => (d ? 0 : 1));
  const opts = OPTIONS.filter((o) => !o.shorter && !o.placeAtTrigger), shut = opts.find((o) => o.name === "shut")!, T = new Map(opts.map((o) => [o.name, table(o)]));
  const base = T.get("shut")!, x0 = fit(base, a), all = fit(base, es);
  const out = [`${es.length} cooldowns with a trigger inside, half a ${a.length} in ${new Set(a.map((e) => e.row)).size} logs, half b ${b.length} in ${new Set(b.map((e) => e.row)).size}; log-likelihood against shut (below 0: worse)`,
    "option                                    our cooldowns exact | some ending late: half a (fitted)  half b (checked) | the share exact"];
  for (const o of [shut, ...opts.filter((y) => y !== shut)]) { const t = T.get(o.name)!, x = fit(t, a); out.push(`${o.name.padEnd(42)} ${(score(t, exact, es) - score(base, exact, es)).toFixed(1).padStart(8)}            | ${(score(t, x, a) - score(base, x0, a)).toFixed(1).padStart(8)} ${(score(t, x, b) - score(base, x0, b)).toFixed(1).padStart(18)}            | ${Math.round(100 * x[0]!)}%`); }
  out.push(`shut's late ends (half a): ${LATE.map((d, i) => (x0[i]! >= 0.01 ? `${d} s ${Math.round(100 * x0[i]!)}%` : "")).filter(Boolean).join(", ")}`);
  const split = (name: string, by: (e: Episode) => string): void => {
    const g = new Map<string, Episode[]>();
    for (const e of es) g.set(by(e), [...(g.get(by(e)) ?? []), e]);
    const d = (o: string, v: readonly Episode[]): string => (score(T.get(o)!, all, v) - score(base, all, v)).toFixed(1);
    out.push(`${name}: trigger, kept in the last 0.5 s, still true, each against shut`, `  ${[...g].sort((p, q) => q[1].length - p[1].length).map(([n, v]) => `${n} (${v.length}) ${d("trigger", v)}, ${d("kept in the last 0.5 s", v)}, ${d("kept while still true", v)}`).join("; ")}`);
  };
  split("by the trigger's kind", (e) => kindOf(e.inside!));
  split("by operator", (e) => e.name);
  const perLog = [...new Set(es.map((e) => e.row))].map((row) => { const v = es.filter((e) => e.row === row); return score(T.get("trigger")!, all, v) - score(base, all, v); });
  out.push(`by log: ${perLog.filter((x) => x < -0.5).length} prefer shut, ${perLog.filter((x) => x > 0.5).length} trigger (at most +${Math.max(...perLog).toFixed(1)}), ${perLog.filter((x) => Math.abs(x) <= 0.5).length} neither`);
  return out;
}

/* 4. The pressed triggers from inside the cooldown: a constant delay from the trigger, or from the cooldown's end? */
function anchors(episodes: readonly Episode[]): string[] {
  const seconds = episodes.filter((e) => e.fresh && e.press && !(e.inside && e.ready - e.inside.f < 2 * FPS)).map((e) => (e.press!.w - e.fresh!.w) / FPS).filter((x) => x <= 3).sort((a, b) => a - b);
  const share = (n: number): number => n / seconds.length, near = 0.2;
  const density = (x: number): number => Math.max(share(seconds.filter((y) => Math.abs(y - x) <= near).length) / (2 * near), 0.005);
  const later = (x: number): number => Math.max(share(seconds.filter((y) => y >= x).length), 0.005);
  const quartile = (v: readonly number[], p: number): string => [...v].sort((a, b) => a - b)[Math.floor(p * v.length)]?.toFixed(2) ?? "-";
  const out = [`an ordinary icon: pressed ${[0.25, 0.5, 0.75].map((p) => quartile(seconds, p)).join(" / ")} s after its trigger (quartiles)`, "lead (Typhoeus left out)          pressed within 3 s, no newer trigger | before our cooldown's end | median press − trigger, press − end | the rest: log-likelihood of a delay from the trigger against one from the end"];
  for (const rate of [false, true]) for (const [lo, hi] of [[0, 0.25], [0.25, 0.5], [0.5, 1], [1, 1.5], [1.5, 2]] as const) {
    const es = episodes.filter((e) => {
      if (!e.inside || !e.press || e.name === "Typhoeus" || e.press.f <= e.inside.f || (e.fresh && e.fresh.f < e.press.f) || comboRate(e.row) !== rate) return false;
      const lead = (e.ready - e.inside.f) / FPS;
      return lead >= lo && lead < hi && e.press.w - e.inside.w <= 3 * FPS;
    });
    const fromTrigger = es.map((e) => (e.press!.w - e.inside!.w) / FPS), fromEnd = es.map((e) => (e.press!.w - e.wReady) / FPS);
    const early = es.map((e) => e.press!.f < e.ready - 2);
    const gain = es.reduce((a, _, i) => (early[i] ? a : a + Math.log(density(fromTrigger[i]!) / later(fromTrigger[i]! - fromEnd[i]!)) - Math.log(density(Math.max(0, fromEnd[i]!)))), 0);
    out.push(`${(rate ? "Tower 25, " : "") + `${lo} to ${hi} s`}`.padEnd(34) + `${String(es.length).padStart(3)} | ${String(early.filter(Boolean).length).padStart(3)} | ${quartile(fromTrigger, 0.5)}, ${quartile(fromEnd, 0.5)} | ${gain.toFixed(1)}`);
  }
  return out;
}

/* 5. An icon under its operator's own ultimate. */
function ultimates(logs: readonly LogRow[], opt: Option): string {
  let ults = 0, lit = 0;
  const gone: string[] = [];
  for (const row of logs) {
    const w = clockOf(row), icons = iconsOf(row, opt, w);
    for (const c of row.casts) {
      if (c.kind !== "ultimate" || c.unlogged || !c.free || c.free <= c.f) continue;
      ults++;
      const mine = icons.filter((i) => i.operator === c.operator && i.at < c.free! && i.untilW > c.w && i.end > c.f).at(-1);
      if (!mine) continue;
      lit++;
      const wFree = w(c.free);
      if (mine.untilW >= wFree || mine.how === "replaced") continue;
      const next = row.presses.find((p) => p.operator === c.operator && p.f >= c.free!), other = row.presses.find((p) => p.operator !== c.operator && p.f > c.free!);
      gone.push(`${row.log} ${mine.name} ${sec(c.f)}–${sec(c.free)} s (next own press ${next ? `${sec(next.w - wFree)} s after` : "none"}, another's ${other ? `${sec(other.w - wFree)} s after` : "none"})`);
    }
  }
  return `${opt.name}: ${ults} ultimates, ${lit} with their operator's icon up; it ran out before she was free in ${gone.length}${gone.length ? `: ${gone.join("; ")}` : ""}`;
}

/** 6. A window a press ran in, its combo ready again while the window's 6 s last (combo-window-press `kept`): is it
 * pressed? `tally`: [pressed, windows] of those up under 2 s, then of the rest. */
export function pressedAgain(logs: readonly LogRow[], list: boolean): { readonly tally: readonly (readonly [number, number])[]; readonly lines: readonly string[] } {
  const tally: [number, number][] = [[0, 0], [0, 0]], out: string[] = [];
  for (const row of logs) {
    const w = clockOf(row);
    for (const k of row.keys.filter((x) => regular(x.key))) {
      const presses = row.presses.filter((p) => p.key === k.key), opens = k.openings.filter(real);
      for (const [i, p] of presses.entries()) {
        const next = presses[i + 1], limit = next?.f ?? row.end, from = opens.filter((o) => o.f <= p.f).at(-1);
        if (!from || p.w - from.w > COMBO_WINDOW_FRAMES) continue;
        let ready: number | undefined;
        for (const r of k.readies.filter((x) => x.f >= p.f && x.f < limit).sort((a, b) => a.f - b.f)) if (ready === undefined || r.f < ready) ready = r.to;
        if (ready === undefined || ready >= row.end) continue;
        // A trigger in the cooldown's last 2 s or after it is a new icon's: the wait ends there.
        const back = ready, fresh = opens.find((o) => o.f > p.f + 1 && o.f >= back - 2 * FPS);
        const up = w(back), end = Math.min(from.w + COMBO_WINDOW_FRAMES, fresh?.w ?? Infinity, w(row.end));
        if (end - up < 20) continue;
        const again = next !== undefined && next.w >= up - 5 && next.w <= end, t = tally[end - up >= 2 * FPS ? 1 : 0]!;
        t[0] += again ? 1 : 0;
        t[1] += 1;
        if (list) out.push(`  ${row.log} ${k.name} pressed ${sec(p.f)}, up again ${sec(back)} for ${sec(end - up, 1)} s: ${again ? `pressed ${sec(next.f)}` : "not"}`);
      }
    }
  }
  return { tally, lines: [`a window a press ran in, its combo ready again, no new trigger: pressed ${tally.map((t, i) => `${pct(...t)} (up ${i ? "2 s or more" : "0.7 to 2 s"})`).join(", ")}; an ordinary icon: section 1, after the cooldown's end`, ...out] };
}

/* The disputed presses. */
function cases(logs: readonly LogRow[]): string[] {
  const trigger = OPTIONS[0]!, shut = OPTIONS.find((o) => o.name === "shut")!, out: string[] = [];
  const about = (row: LogRow, i: Icon, p: PressRow): string => {
    const ready = i.at, between = row.casts.filter((c) => c.f > i.opening.f && c.f < p.f && (c.kind === "combo" || c.kind === "ultimate") && c.operator !== i.operator).length;
    const r = row.keys.find((k) => k.key === i.key)?.readies.find((x) => x.to === ready);
    return `trigger ${i.lead.toFixed(2)} s before the cooldown's end (${sec(ready)} s, set by ${r?.source ?? "?"}), ${kindOf(i.opening)}${i.opening.event?.what ? ` ${i.opening.event.what}` : ""} by ${i.opening.event?.operator.split("_").at(-1) ?? "?"}, logged ${i.opening.logged ?? "untold"}, ${stillTrue(i.opening, r?.state) ? "still true" : "not true"} at the end, ${between} other combo(s) or ultimates since${comboRate(row) ? ", Tower 25's combo rate" : ""}`;
  };
  for (const row of logs) {
    const w = clockOf(row), t = judge(row, trigger, w), icons = iconsOf(row, trigger, w), dark = new Set(judge(row, shut, w).none);
    for (const p of dark) { const own = iconsUpAt(icons, p).find((i) => i.key === p.key) ?? icons.find((i) => i.key === p.key && i.press === p); if (own && own.lead > 0) out.push(`shut   ${row.log} ${sec(p.f)} s ${own.name}: pressed ${sec(p.f - own.at)} s after the end, ${sec(p.f - own.opening.f)} s after its trigger; ${about(row, own, p)}`); }
    for (const x of t.passed) if (x.older.lead > 0) { const l = lockAt(row, x.older.operator, x.p.f); out.push(`passed ${row.log} ${sec(x.p.f)} s ${x.own.name} past ${x.older.name}'s icon, up ${sec(x.p.f - x.older.at)} s, then ${x.older.how}${l ? `, its owner in her ${l.kind} to ${sec(l.free!)} s` : ""}; ${about(row, x.older, x.p)}`); }
  }
  return out.sort();
}

function main(): void {
  const args = process.argv.slice(2), file = args.find((x) => x.endsWith(".jsonl"));

  if (!file) { console.error("cooldown-triggers-report: name the rows cooldown-triggers.ts wrote (<rows.jsonl>)"); process.exit(2); }
  const at = args.indexOf("--operator"), operator = at < 0 ? undefined : args[at + 1];
  const logs = readFileSync(file, "utf8").trim().split("\n").map((l) => JSON.parse(l) as LogRow);
  if (args.includes("--cases")) { console.log(cases(logs).join("\n")); return; }
  const episodes = logs.flatMap(episodesOf);
  console.log(`${logs.length} logs, ${logs.reduce((n, l) => n + l.presses.filter((p) => regular(p.key)).length, 0)} combo presses, ${episodes.length} cooldowns\n\n1. ${operator ?? "every operator"}`);
  console.log(rates(episodes, logs, operator).join("\n"));
  console.log("\n2. option: presses with no icon | presses past an older icon from inside the cooldown, from an ordinary trigger (the same slow-down's left out) | the older pressed first: from inside, ordinary | past an icon whose owner was in her ultimate");
  for (const opt of OPTIONS) {
    const js = logs.map((row) => judge(row, opt)), sum = (f: (j: Judged) => number): number => js.reduce((n, j) => n + f(j), 0);
    console.log(`${opt.name.padEnd(42)} ${String(sum((j) => j.none.length)).padStart(4)} | ${sum((j) => j.passed.filter((x) => x.older.lead > 0).length)}, ${sum((j) => j.passed.filter((x) => x.older.lead <= 0).length)} (${sum((j) => j.sameStop)}) | ${sum((j) => j.first.filter((i) => i.lead > 0).length)}, ${sum((j) => j.first.filter((i) => i.lead <= 0).length)} | ${sum((j) => j.underUltimate)}`);
  }
  console.log(`\n3. ${likelihoods(episodes).join("\n")}`);
  console.log(`\n4. ${anchors(episodes).join("\n")}`);
  console.log(`\n5. ${[OPTIONS.find((o) => o.name === "shut")!, OPTIONS[0]!].map((o) => ultimates(logs, o)).join("\n")}`);
  console.log(`\n6. ${pressedAgain(logs, args.includes("--again")).lines.join("\n")}`);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main();
}
