// `efsim zmdlogs clocks`: how late each clock of known pace runs across each kind of time stop (the enemy-clock report
// point 1: "every clock runs late across a combo's stop, on time across an ultimate's" took five scratch probes, one per
// clock, each rebuilding the same plumbing: the logs, the stops, worldMs by stop kind, the log's Stagger spans).
//
// A clock here is a stretch of a log whose world time is known without the replay's buffs:
// - tick: an enemy tick chain (holds.ts HOLD_SERIES: Combustion, Rossi's bleed, ...): consecutive ticks a period apart,
//   n periods of world time; a chain is cut where the log's Stagger starts or ends (query.ts loggedStaggerSpans), so a
//   row is all in the Stagger or all out of it;
// - cast: one placed cast's first and last logged landings outside every other operator's stop: their kit frames'
//   distance (the placement's PlacedHit.frame) of world time;
// - burst: a logged Arts Burst after its cause (burstsview.ts burstRows: the logged hit standing for the replay's
//   recorded infliction since round 14, else the nearest candidate; a replay per log, so only with `--clock burst`):
//   the element's burst delay of world time.
// Each row: the clock's world time under the replay's casts' stops (query.ts replayTimeStops, the views' one list) less
// the time it should take (the residual: positive, the clock ran late, so something held it more than the stop list),
// and the time the stops inside hold, by the stops' kind and operator. Rows whose span a stop straddles (one that starts
// before it and ends inside, or the other way) are counted and left out: such a stop's time splits between neighbouring
// rows, which made per-pair numbers alternate ±0.2 s in d572 (the enemy-clock round). Chains are summed whole.
//
// The summary per clock kind and what holds inside (no stop, combos only, an ultimate, other stops only): rows, the
// residual's median, the held time's median and Σ residual ÷ Σ held (the share of the held time the clock runs late by);
// `by: "operator"` the same per combo operator over the rows with one operator's combos only.
//
// A row whose span holds a logged Stagger break (the start of one of the log's Stagger spans: query.ts
// loggedStaggerSpans) is marked, and each clock kind's summary gives those rows apart (round 18, the placement-cases
// report point 3: 5082's Yvonne held about 0.5 s at a break, found by the replay, the stagger view and the holds side
// by side): a hold the stop list lacks at a break (the data's enablePoiseBreakTimeDilation?) shows as their residual.

import { FPS, type ArtsElement, type GameData } from "@efsim/engine";
import { burstRows } from "./burstsview.ts";
import { breakStops, loggedBreaks, tickChains } from "./holds.ts";
import { placeHits, worldMs, type LoggedCast } from "./logcasts.ts";
import { loggedStaggerSpans, replayTimeStops, type ReplayTimeStop } from "./query.ts";
import type { LogFixture } from "./zmdlogs.ts";
import { operatorLabel, secondsText as s } from "./labels.ts";
import { fixtureData } from "./fixturedata.ts";

const msOf = (frames: number) => (frames * 1000) / FPS;
const frameOf = (ms: number) => Math.round((ms * FPS) / 1000);

/** The clock kinds of `zmdlogs clocks` (`--clock`). */
export const CLOCK_KINDS = ["tick", "cast", "burst"] as const;
export type ClockKind = (typeof CLOCK_KINDS)[number];

/** What a row's stops are, for the summary: none inside, combos only, an ultimate (with or without others), other kinds only. */
export type HeldBy = "no stop" | "combos only" | "an ultimate" | "other stops only";

/** One clock of a log (times in ms). */
export interface PaceRow {
  readonly log: string;
  readonly kind: ClockKind;
  /** Whose clock: the tick series' event and applier, the cast's operator and skill, the burst's operator and element. */
  readonly what: string;
  readonly a: number;
  readonly b: number;
  /** How much world time it should take (n periods, the kit frames' distance, the burst delay). */
  readonly expected: number;
  /** Its world time under the stops counted (worldMs) less `expected`: positive when the clock ran late. */
  readonly residual: number;
  /** The time the stops counted inside hold (real less world), per stop kind ("other" for a stop of no known kind). */
  readonly held: Readonly<Record<string, number>>;
  /** The same per operator and kind ("<operator>|<kind>"). */
  readonly heldByOperator: Readonly<Record<string, number>>;
  /** All of it inside the log's Stagger (loggedStaggerSpans). */
  readonly staggered: boolean;
  /** The logged Stagger breaks (a Stagger span's start) inside it, ms. */
  readonly breaks: readonly number[];
  /**
   * The combo stops counted inside it, and their episodes (overlapping combo stops one episode: the combo-hold round's
   * unit, 2026-11-28), for `--fit`'s per-combo and per-episode fits and `--json` (round 23, the combo-hold report point 3).
   */
  readonly combos: number;
  readonly episodes: number;
}

/** The rows of a log, and how many were left out because a stop straddles them. */
export interface LogPaces {
  readonly rows: readonly PaceRow[];
  readonly straddled: number;
}

/** A stop's kind for the rows' held time: its cast kind, "break" for a Stagger break's hold (holds.ts breakStops), else "other". */
const kindOf = (st: ReplayTimeStop) => st.kind ?? (st.skillId === "stagger-break" ? "break" : "other");

/** The time the stops inside [a, b] hold, per kind and per operator and kind; whether one straddles an end. */
function heldInside(a: number, b: number, stops: readonly ReplayTimeStop[]): { held: Record<string, number>; byOp: Record<string, number>; straddled: boolean; combos: number; episodes: number } {
  const [fa, fb] = [frameOf(a), frameOf(b)];
  const inside = stops.filter((st) => st.start < fb && st.start + st.scales.length > fa && st.scales.some((x) => x < 1));
  const straddled = inside.some((st) => st.start < fa || st.start + st.scales.length > fb);
  const held: Record<string, number> = {};
  const byOp: Record<string, number> = {};
  for (const k of new Set(inside.map(kindOf))) held[k] = b - a - worldMs(a, b, inside.filter((st) => kindOf(st) === k));
  for (const key of new Set(inside.map((st) => `${st.operator}|${kindOf(st)}`))) byOp[key] = b - a - worldMs(a, b, inside.filter((st) => `${st.operator}|${kindOf(st)}` === key));
  // The combo stops and their episodes: a stop that starts before the episode's last one ends joins it.
  const combos = inside.filter((st) => kindOf(st) === "combo").sort((x, y) => x.start - y.start);
  let episodes = 0;
  let end = -Infinity;
  for (const st of combos) {
    if (st.start >= end) episodes++;
    end = Math.max(end, st.start + st.scales.length);
  }
  return { held, byOp, straddled, combos: combos.length, episodes };
}

/** The clocks of one log (`kinds`: which; `assume`: the readings of the burst clock's replay). */
export function logClocks(data: GameData, log: { readonly short: string; readonly fx: LogFixture }, opts: { readonly kinds?: readonly ClockKind[]; readonly assume?: Readonly<Record<string, string>>; readonly breaks?: boolean } = {}): LogPaces {
  data = fixtureData(data, log.fx);
  const { short, fx } = log;
  const kinds = new Set(opts.kinds ?? ["tick", "cast"]);
  const placement = placeHits(data, fx);
  const listed = replayTimeStops(data, fx, placement);
  // With `breaks` (round 22, the backlog after round 20's point 1 brought back by the barrage-array report point 1):
  // the engine's holds at the log's Stagger breaks (break-hold, holds.ts breakStops) as stops too, so a row across a
  // break stops reading the hold as lateness. Not in the views' one list: the placement reads that list.
  const stops: ReplayTimeStop[] = opts.breaks ? [...listed, ...breakStops(fx, listed, opts.assume).map((st) => ({ ...st, placed: true }))] : listed;
  const spans = loggedStaggerSpans(fx);
  const spanOf = (t: number) => spans.findIndex((x) => x.from <= t && t <= x.to);
  const rows: PaceRow[] = [];
  let straddled = 0;
  const add = (r: Omit<PaceRow, "log" | "residual" | "held" | "heldByOperator" | "staggered" | "breaks" | "combos" | "episodes">, counted: readonly ReplayTimeStop[]) => {
    const h = heldInside(r.a, r.b, counted);
    if (h.straddled) {
      straddled++;
      return;
    }
    rows.push({ ...r, log: short, residual: worldMs(r.a, r.b, counted) - r.expected, held: h.held, heldByOperator: h.byOp, staggered: spanOf(r.a) >= 0 && spanOf(r.a) === spanOf(r.b), breaks: spans.map((x) => x.from).filter((t) => t > r.a && t < r.b), combos: h.combos, episodes: h.episodes });
  };
  if (kinds.has("tick")) {
    // The enemy's clock: every stop counts (holds.ts tickBounds' chains, cut at the log's Stagger's edges).
    for (const { event, operator: op, period, chains } of tickChains(fx, { split: (prev, t) => spanOf(t) !== spanOf(prev) })) {
      for (const c of chains) if (c.length >= 2) add({ kind: "tick", what: `${event.replace(/^buff_/, "")} by ${operatorLabel(data, op)}`, a: c[0] as number, b: c.at(-1) as number, expected: (c.length - 1) * period }, stops);
    }
  }
  if (kinds.has("cast")) {
    // The operators' clocks: within a cast, its landings outside every other operator's stop (±2 frames), against the
    // kit frames' distance; the cast's own stops are in its frames, so only the others' count.
    const byCast = new Map<LoggedCast, { t: number; frame: number }[]>();
    for (const [h, p] of placement.hits) if (p.frame !== undefined && p.cast.kind !== null) byCast.set(p.cast, [...(byCast.get(p.cast) ?? []), { t: h.t, frame: p.frame }]);
    for (const [c, list] of byCast) {
      const others = stops.filter((st) => st.operator !== c.operator);
      const inStop = (t: number) => others.some((st) => frameOf(t) >= st.start - 2 && frameOf(t) < st.start + st.scales.length + 2);
      const ok = list.filter((x) => !inStop(x.t)).sort((x, y) => x.t - y.t);
      const [first, last] = [ok[0], ok.at(-1)];
      if (!first || !last || last.frame <= first.frame || last.t - first.t > 6000) continue;
      add({ kind: "cast", what: `${operatorLabel(data, c.operator)} ${c.skillId.replace(/^chr_\d+_[a-z0-9]+_/, "")}`, a: first.t, b: last.t, expected: msOf(last.frame - first.frame) }, others);
    }
  }
  if (kinds.has("burst")) {
    for (const r of burstRows(data, fx, opts.assume ? { assume: opts.assume } : {})) {
      const c = r.logged?.cause;
      if (!r.logged || !c) continue;
      const delay = msOf(data.constants.burstDelayFrames?.[r.element as ArtsElement] ?? 0);
      add({ kind: "burst", what: `${operatorLabel(data, r.operator)} ${r.element} burst`, a: c.t, b: r.logged.t, expected: delay }, stops.filter((st) => st.operator !== r.operator));
    }
  }
  return { rows, straddled };
}

/** What holds a row inside (HeldBy). */
export function heldBy(r: Pick<PaceRow, "held">): HeldBy {
  const ks = Object.keys(r.held).filter((k) => (r.held[k] ?? 0) > 0);
  if (!ks.length) return "no stop";
  if (ks.includes("ultimate")) return "an ultimate";
  return ks.every((k) => k === "combo") ? "combos only" : "other stops only";
}

const total = (r: Pick<PaceRow, "held">) => Object.values(r.held).reduce((x, y) => x + y, 0);
const median = (xs: readonly number[]) => (xs.length ? ([...xs].sort((x, y) => x - y)[Math.floor((xs.length - 1) / 2)] as number) : NaN);

/**
 * How far off (ms) a row's residual may be and count in a summary's sums: a cast whose landings the placement put in
 * another cast, a burst on an older cause, are seconds off and would swamp the sums (the enemy-clock probes trimmed at
 * the same 0.4 s). The medians take every row.
 */
export const PACE_TRIM_MS = 400;

/** One summary line over some rows: count, the residual's median, the held time's median, Σ residual ÷ Σ held over the rows within PACE_TRIM_MS. */
function summaryLine(label: string, rows: readonly PaceRow[]): string {
  const kept = rows.filter((r) => Math.abs(r.residual) < PACE_TRIM_MS);
  const held = kept.reduce((x, r) => x + total(r), 0);
  const res = kept.reduce((x, r) => x + r.residual, 0);
  const out = rows.length - kept.length;
  return `  ${label.padEnd(34)} ${String(rows.length).padStart(5)} rows  residual median ${median(rows.map((r) => r.residual)).toFixed(0).padStart(5)} ms  held median ${median(rows.map(total)).toFixed(0).padStart(5)} ms  Σ residual ${s(res)} s${held > 0 ? ` = ${(res / held).toFixed(2)} × Σ held ${s(held)} s` : ""}${out ? ` (${out} row(s) off by ${PACE_TRIM_MS / 1000} s or more not summed)` : ""}`;
}

/** How far before and after a break `clocks --around break` looks for a clock's pair spanning it (ms). */
const AROUND_BEFORE_MS = 2500;
const AROUND_AFTER_MS = 1500;

/** One clock's pair spanning a logged break (`zmdlogs clocks --around break`). */
export interface BreakPair {
  readonly log: string;
  readonly break: number;
  readonly kind: "cast" | "tick";
  readonly what: string;
  /** The breaker's own cast (the hit that emptied the bar is one of its operator's). */
  readonly breaker: boolean;
  readonly a: number;
  readonly b: number;
  /** Its world time less its expected time, under the replay's stops alone, and with the engine's break holds too. */
  readonly residual: number;
  readonly withHolds: number;
}

/**
 * `zmdlogs clocks --around break`: per logged Stagger break (holds.ts loggedBreaks), each clock's pair spanning it,
 * with no Stagger cut (the tick chains of `clocks` stop at the log's Stagger's edges, so none spans a break): each
 * placed cast's last landing before it (within 2.5 s) and first after it (within 1.5 s), outside the other
 * operators' stops, and each tick series' pair; the residual under the replay's casts' stops and with the engine's
 * break holds (breakStops) too. The rows scripts/probes/stagger/break-hold.ts printed, as a view (round 23, the
 * backlog after round 22's point 1).
 */
export function breakPairs(data: GameData, log: { readonly short: string; readonly fx: LogFixture }, assume?: Readonly<Record<string, string>>): BreakPair[] {
  data = fixtureData(data, log.fx);
  const { short, fx } = log;
  const placement = placeHits(data, fx);
  const stops = replayTimeStops(data, fx, placement);
  const holds = breakStops(fx, stops, assume).map((st) => ({ ...st, placed: true }));
  const out: BreakPair[] = [];
  const straddles = (list: readonly ReplayTimeStop[], a: number, b: number) => {
    const [fa, fb] = [frameOf(a), frameOf(b)];
    return list.some((st) => st.scales.some((x) => x < 1) && st.start < fb && st.start + st.scales.length > fa && (st.start < fa || st.start + st.scales.length > fb));
  };
  const byCast = new Map<LoggedCast, { t: number; frame: number }[]>();
  for (const [h, p] of placement.hits) if (p.frame !== undefined && p.cast.kind !== null) byCast.set(p.cast, [...(byCast.get(p.cast) ?? []), { t: h.t, frame: p.frame }]);
  const breakerOf = (t: number) => fx.hits.find((h) => h.t === t && h.poise?.bar === 0)?.operator;
  for (const at of loggedBreaks(fx)) {
    const breaker = breakerOf(at);
    for (const [c, list] of byCast) {
      const others = stops.filter((st) => st.operator !== c.operator);
      const inStop = (t: number) => others.some((st) => frameOf(t) >= st.start - 2 && frameOf(t) < st.start + st.scales.length + 2);
      const ok = list.filter((x) => !inStop(x.t)).sort((x, y) => x.t - y.t);
      const last = ok.filter((x) => x.t <= at && x.t >= at - AROUND_BEFORE_MS).at(-1);
      const next = ok.find((x) => x.t > at && x.t <= at + AROUND_AFTER_MS);
      if (!last || !next || next.frame <= last.frame || straddles(others, last.t, next.t)) continue;
      const expected = msOf(next.frame - last.frame);
      out.push({ log: short, break: at, kind: "cast", what: `${operatorLabel(data, c.operator)} ${c.skillId.replace(/^chr_\d+_[a-z0-9]+_/, "")}`, breaker: c.operator === breaker, a: last.t, b: next.t, residual: worldMs(last.t, next.t, others) - expected, withHolds: worldMs(last.t, next.t, [...others, ...holds]) - expected });
    }
    for (const { event, operator: op, period, chains } of tickChains(fx)) {
      const ts = chains.flat().sort((x, y) => x - y);
      const i = ts.findIndex((t) => t > at);
      if (i <= 0) continue;
      const [p, n] = [ts[i - 1] as number, ts[i] as number];
      if (n - p < 0.5 * period || n - p > period + AROUND_AFTER_MS || straddles(stops, p, n)) continue;
      out.push({ log: short, break: at, kind: "tick", what: `${event.replace(/^buff_/, "")} by ${operatorLabel(data, op)}`, breaker: false, a: p, b: n, residual: worldMs(p, n, stops) - period, withHolds: worldMs(p, n, [...stops, ...holds]) - period });
    }
  }
  return out;
}

/** `zmdlogs clocks --around break`: breakPairs over the logs, a line per pair under its break, medians per kind and role. */
export function breakPairsView(data: GameData, logs: readonly { readonly short: string; readonly fx: LogFixture }[], opts: { readonly assume?: Readonly<Record<string, string>>; readonly progress?: (line: string) => void } = {}): string {
  const all: BreakPair[] = [];
  const out: string[] = [`Each clock's pair spanning a logged Stagger break (clocksview.ts breakPairs; ${logs.length} logs): a cast's last landing within ${AROUND_BEFORE_MS / 1000} s before and first within ${AROUND_AFTER_MS / 1000} s after it (outside the other operators' stops; * the breaker's), a tick series' pair; residual under the replay's casts' stops, then with the engine's break holds (break-hold) too (ms):`];
  for (const log of logs) {
    opts.progress?.(`clocks ${log.short}`);
    const rows = breakPairs(fixtureData(data, log.fx), log, opts.assume);
    all.push(...rows);
    for (const at of [...new Set(rows.map((r) => r.break))]) {
      out.push(`  ${log.short} ${s(at)} s:`);
      for (const r of rows.filter((x) => x.break === at)) out.push(`    ${r.breaker ? "*" : " "}${r.kind} ${r.what} ${s(r.a)}⇒${s(r.b)}: ${r.residual >= 0 ? "+" : ""}${r.residual.toFixed(0)} → ${r.withHolds >= 0 ? "+" : ""}${r.withHolds.toFixed(0)}`);
    }
  }
  const line = (label: string, rs: readonly BreakPair[]) => (rs.length ? [`  ${label.padEnd(16)} ${String(rs.length).padStart(4)} pairs  residual median ${median(rs.map((r) => r.residual)).toFixed(0)} ms, with the holds ${median(rs.map((r) => r.withHolds)).toFixed(0)} ms`] : []);
  out.push("", "Medians:", ...line("breaker's casts", all.filter((r) => r.kind === "cast" && r.breaker)), ...line("other casts", all.filter((r) => r.kind === "cast" && !r.breaker)), ...line("ticks", all.filter((r) => r.kind === "tick")));
  return out.join("\n");
}

/** A least-squares fit through 0 of y on x: the coefficient and the rms of what is left; null without an x. */
export function fitThroughZero(xs: readonly number[], ys: readonly number[]): { readonly c: number; readonly rms: number } | null {
  const sxx = xs.reduce((a, x) => a + x * x, 0);
  if (!(sxx > 0)) return null;
  const c = xs.reduce((a, x, i) => a + x * (ys[i] as number), 0) / sxx;
  return { c, rms: Math.sqrt(xs.reduce((a, x, i) => a + ((ys[i] as number) - c * x) ** 2, 0) / xs.length) };
}

/**
 * `zmdlogs clocks --fit`: per clock kind and what holds it (HeldBy, rows with a hold), the residual fitted through 0 on
 * the combos inside (a constant per combo), their episodes (a constant per episode) and the held time (a share), each
 * with its rms (ms), over the rows within PACE_TRIM_MS: "a constant or a share" in one command (round 23, the
 * combo-hold report point 3: scratch/rows-fit.ts parsed `--rows` back).
 */
export function clockFits(rows: readonly PaceRow[], kinds: readonly ClockKind[], byOperator?: (op: string) => string): string[] {
  const out: string[] = [];
  const fitLine = (label: string, sel: readonly PaceRow[]) => {
    const ys = sel.map((r) => r.residual);
    const fits = ([["per combo", sel.map((r) => r.combos), "ms"], ["per episode", sel.map((r) => r.episodes), "ms"], ["share of the held time", sel.map(total), "×"]] as const).map(([name, xs, unit]) => {
      const f = fitThroughZero(xs, ys);
      return f ? `${name} ${unit === "ms" ? `${f.c.toFixed(0)} ms` : `${f.c.toFixed(3)} ×`} (rms ${f.rms.toFixed(0)} ms)` : `${name} -`;
    });
    return `  ${label} (${sel.length} rows): ${fits.join("; ")}`;
  };
  for (const k of kinds) {
    for (const g of ["combos only", "an ultimate", "other stops only"] as const) {
      const sel = rows.filter((r) => r.kind === k && heldBy(r) === g && Math.abs(r.residual) < PACE_TRIM_MS);
      if (sel.length) out.push(fitLine(`${k}, ${g}`, sel));
    }
    // `--by operator` (round 40, the round-39-combo-hold report point 4: "is this operator's hold its own"): the same
    // fits per combo operator, over the rows held by that one operator's combos only.
    if (byOperator) for (const [op, sel] of oneOperatorRows(rows.filter((r) => r.kind === k && Math.abs(r.residual) < PACE_TRIM_MS))) out.push(fitLine(`${k}, ${byOperator(op)}'s combos only`, sel));
  }
  return out;
}

/** The rows held by one operator's combos only (no other stop), by that operator, the most rows first. */
function oneOperatorRows(rows: readonly PaceRow[]): [string, PaceRow[]][] {
  const byOp = new Map<string, PaceRow[]>();
  for (const r of rows) {
    const ops = Object.keys(r.heldByOperator).filter((x) => x.endsWith("|combo"));
    if (heldBy(r) !== "combos only" || ops.length !== 1) continue;
    const op = (ops[0] as string).split("|")[0] as string;
    byOp.set(op, [...(byOp.get(op) ?? []), r]);
  }
  return [...byOp].sort((x, y) => y[1].length - x[1].length);
}

/** An operator's name, with its id where two ids share it (the Endministrator's), over these operators. */
function operatorNames(data: GameData, ops: readonly string[]): (op: string) => string {
  const names = ops.map((op) => operatorLabel(data, op));
  return (op: string) => (names.filter((n) => n === operatorLabel(data, op)).length > 1 ? `${operatorLabel(data, op)} (${op})` : operatorLabel(data, op));
}

/** A row in full (`rows`). */
function rowLine(data: GameData, r: PaceRow): string {
  const by = Object.entries(r.heldByOperator).map(([k, v]) => {
    const [op, kind] = k.split("|") as [string, string];
    return `${operatorLabel(data, op)} ${kind} ${s(v)}`;
  });
  return `  ${r.log} ${r.kind} ${r.what} ${s(r.a)}⇒${s(r.b)}: expected ${s(r.expected)}, residual ${r.residual >= 0 ? "+" : ""}${s(r.residual)} s; held ${by.length ? by.join(", ") : "nothing"}${r.staggered ? " [in the log's Stagger]" : ""}${r.breaks.length ? ` [a Stagger break inside at ${r.breaks.map(s).join(", ")}]` : ""}`;
}

/**
 * `efsim zmdlogs clocks <fixture…|--all>`: every clock of the logs (logClocks) summed by clock kind and what holds it
 * (`by` "operator": per combo operator too), the tick chains also split by the log's Stagger; `rows`: each row.
 */
export function clocksView(data: GameData, logs: readonly { readonly short: string; readonly fx: LogFixture }[], opts: { readonly kinds?: readonly ClockKind[]; readonly by?: "kind" | "operator"; readonly rows?: boolean; readonly json?: boolean; readonly fit?: boolean; readonly assume?: Readonly<Record<string, string>>; readonly breaks?: boolean; readonly progress?: (line: string) => void } = {}): string {
  const kinds = opts.kinds ?? ["tick", "cast"];
  const all: PaceRow[] = [];
  let straddled = 0;
  for (const log of logs) {
    opts.progress?.(`clocks ${log.short}`);
    const got = logClocks(fixtureData(data, log.fx), log, { kinds, ...(opts.assume && Object.keys(opts.assume).length ? { assume: opts.assume } : {}), ...(opts.breaks ? { breaks: true } : {}) });
    all.push(...got.rows);
    straddled += got.straddled;
  }
  // A line per row (round 23, the combo-hold report point 3: the rows were parsed back from text for a fit).
  if (opts.json) return all.map((r) => JSON.stringify(r)).join("\n");
  if (opts.fit) {
    const byOperator = opts.by === "operator" ? operatorNames(data, oneOperatorRows(all).map(([op]) => op)) : undefined;
    return [`How each clock's lateness fits, per clock kind and what holds it${byOperator ? " (and per combo operator, the rows held by one operator's combos only)" : ""} (clocksview.ts clockFits; ${kinds.join(", ")}; ${logs.length} logs; rows off by ${PACE_TRIM_MS / 1000} s or more left out): residual ≈ c × the combos inside, c × their episodes (overlapping combo stops one), or c × the held time (a share), each through 0 with its rms:`, ...clockFits(all, kinds, byOperator)].join("\n");
  }
  const out = [
    `How late each clock runs across the time stops inside it (clocksview.ts; ${kinds.join(", ")}; ${logs.length} logs): residual = its world time under the replay's casts' stops (replayTimeStops${opts.breaks ? ", and the engine's holds at the log's Stagger breaks: kind break" : ""}; tick: every stop, cast and burst: other operators') less what it should take; held = real less world time of the stops inside; the sums leave out rows off by ${PACE_TRIM_MS / 1000} s or more. ${straddled} row(s) left out: a stop straddles an end (its time would split between rows).`,
  ];
  const groups: HeldBy[] = ["no stop", "combos only", "an ultimate", "other stops only"];
  for (const k of kinds) {
    const mine = all.filter((r) => r.kind === k);
    out.push("", `${k} (${mine.length} rows):`);
    for (const g of groups) {
      const sel = mine.filter((r) => heldBy(r) === g);
      if (!sel.length) continue;
      out.push(summaryLine(g, sel));
      if (k === "tick") for (const [label, st] of [["  in the log's Stagger", true], ["  outside it", false]] as const) if (sel.some((r) => r.staggered === st)) out.push(summaryLine(label, sel.filter((r) => r.staggered === st)));
    }
    // The rows with a logged Stagger break inside, whatever holds them, against those without one.
    const broken = mine.filter((r) => r.breaks.length);
    if (broken.length) out.push(summaryLine("a Stagger break inside", broken), summaryLine("no Stagger break inside", mine.filter((r) => !r.breaks.length)));
    if (opts.by === "operator") {
      const byOp = oneOperatorRows(mine);
      if (byOp.length) out.push("  one operator's combos only:");
      // Two ids of one name (the Endministrator's) apart by id.
      const named = operatorNames(data, byOp.map(([op]) => op));
      for (const [op, rs] of byOp) out.push(summaryLine(`  ${named(op)}`, rs));
    }
  }
  if (opts.rows) out.push("", "Each row (times in s):", ...all.map((r) => rowLine(data, r)));
  return out.join("\n");
}
