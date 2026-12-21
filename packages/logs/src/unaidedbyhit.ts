// The unaided simulation's damage by operator, skill and hit against the log's (round 84, the round-74-c-typhoeus-signs
// report point 2: "fewer hits or weaker hits" is the first split of every operator's unaided error, and it took a
// locked replay and unaided run per fight, scripts/probes/unaided/skill-counts.ts). Every UnaidedRun carries its hits
// this way (UnaidedRun.byHit), so measure's kept runs (`measure --unaided`) answer with nothing replayed.
// - byHitOf: the record, per landing key the logged hits, the check's landings of them and the simulation's landings,
//   each landing a frame and a value (about 10 numbers a landing key, 20–40 KB a fight).
// - byHitRows / byHitLines (`zmdlogs unaided … --by-hit`): the error split exactly in three, over the fights and per
//   operator, then the landing keys with the largest gaps: `count` (the simulation's landings less the check's, at the
//   check's value a hit), `value` (the simulation's landings at their value less the check's a hit) and `check` (what
//   the check itself is off by: its landings' value less the logged damage, and the logged hits no landing takes).
// - runLandingMoves / runMoveLines (after `--against…`'s lines): two runs of a fight landing by landing, the ones only
//   one has, those the other lands past the fight's end marked, and the ones whose value changed.

import type { GameData, LandedHit } from "@efsim/engine";
import { FPS, landedTotal, parseReactionEvent } from "@efsim/engine";
import type { BuffReplay } from "./buffreplay.ts";
import type { LogFixture } from "./zmdlogs.ts";
import { engineCheck, landingCheckValue } from "./enginecheck.ts";
import { fixtureData } from "./fixturedata.ts";
import { shortSkill } from "./labels.ts";
import type { UnaidedRun } from "./unaided.ts";

/** How far past the log's end (frames) a simulated landing of a cast begun before it is still recorded (UnaidedHits.past). */
export const PAST_END_FRAMES = 5 * FPS;

/** The skill part of a key whose logged hits no landing of the check's takes (UnaidedByHit): the hit part is the logged event. */
export const UNPLACED_HIT = "(no landing)";

/** One landing key's hits in one fight; a landing list is flat, frame and value (rounded) by turns, in frame order. */
export interface UnaidedHits {
  /** The logged hits the check's landings of this key take: their count and damage (uncapped). */
  readonly log: readonly [number, number];
  /** The check's landings of those logged hits, each at the check's value (enginecheck.ts landingCheckValue). */
  readonly check: readonly number[];
  /** The simulation's landings over the log's length, each at its own value (engine landedTotal). */
  readonly sim: readonly number[];
  /** The simulation's landings past the log's end (by PAST_END_FRAMES) of casts it had begun by then: in no total. */
  readonly past?: readonly number[];
}

/** A fight's hits by landing key, `<operator>|<skillId>|<hitId>` (or `<operator>|(no landing)|<logged event>`: hitKey). */
export type UnaidedByHit = Readonly<Record<string, UnaidedHits>>;

/** A landing key (UnaidedByHit) and back. */
export const hitKey = (operator: string, skillId: string, hitId: string): string => `${operator}|${skillId}|${hitId}`;
export function hitKeyParts(key: string): { readonly operator: string; readonly skillId: string; readonly hitId: string } {
  const [operator, skillId, ...hit] = key.split("|");
  return { operator: operator ?? "", skillId: skillId ?? "", hitId: hit.join("|") };
}

/** A fight's UnaidedByHit: from its logged hits, the check's replay, and the simulation's landings by (`sim`) and past (`past`) the log's end. */
export function byHitOf(data: GameData, fx: LogFixture, replay: BuffReplay, sim: readonly LandedHit[], past: readonly LandedHit[]): UnaidedByHit {
  data = fixtureData(data, fx);
  const c = engineCheck(data, fx, replay);
  const out: Record<string, { log: [number, number]; check: [number, number][]; sim: [number, number][]; past: [number, number][] }> = {};
  const of = (k: string) => (out[k] ??= { log: [0, 0], check: [], sim: [], past: [] });
  for (const hit of fx.hits) {
    const l = parseReactionEvent(hit.event) ? replay.statusLanding(hit) : replay.landing(hit);
    const e = of("unknown" in l ? hitKey(hit.operator, UNPLACED_HIT, hit.event) : hitKey(l.operator, l.skillId, l.hitId));
    e.log[0]++;
    e.log[1] += hit.uncapped ?? hit.value;
    if (!("unknown" in l)) e.check.push([l.frame, Math.round(landingCheckValue(c, l))]);
  }
  for (const l of sim) of(hitKey(l.operator, l.skillId, l.hitId)).sim.push([l.frame, Math.round(landedTotal([l]))]);
  for (const l of past) of(hitKey(l.operator, l.skillId, l.hitId)).past.push([l.frame, Math.round(landedTotal([l]))]);
  const flat = (xs: [number, number][]) => xs.sort((a, b) => a[0] - b[0]).flat();
  return Object.fromEntries(Object.entries(out).map(([k, e]): [string, UnaidedHits] => [k, { log: [e.log[0], Math.round(e.log[1])], check: flat(e.check), sim: flat(e.sim), ...(e.past.length ? { past: flat(e.past) } : {}) }]));
}

/** A flat landing list's count and summed value. */
export function flatSum(xs: readonly number[]): { readonly n: number; readonly v: number } {
  let v = 0;
  for (let i = 1; i < xs.length; i += 2) v += xs[i] as number;
  return { n: xs.length / 2, v };
}

/** One landing key (or an operator's or the whole) over fights: each side's count and damage, and the gap (simulated − logged) in its three parts. */
export interface ByHitRow {
  readonly key: string;
  readonly fights: number;
  readonly logged: number;
  readonly check: { readonly n: number; readonly v: number };
  readonly sim: { readonly n: number; readonly v: number };
  /** (sim n − check n) × the check's value a hit; a key the check never lands: the simulation's whole damage. */
  readonly count: number;
  /** sim n × (the simulation's value a hit − the check's); 0 where either side has none. */
  readonly value: number;
  /** The check's damage − the logged damage (its own error and, on a `(no landing)` key, the logged hits it doesn't place). */
  readonly own: number;
}

/** The landing keys over the fights against one target that carry byHit, summed (count and value split on the sums), the largest |gap| first. */
export function byHitRows(runs: readonly Pick<UnaidedRun, "several" | "byHit">[], opts: { readonly operators?: readonly string[] } = {}): ByHitRow[] {
  const by = new Map<string, { fights: number; logged: number; cn: number; cv: number; sn: number; sv: number }>();
  for (const r of runs) {
    if (r.several) continue;
    for (const [k, h] of Object.entries(r.byHit ?? {})) {
      if (opts.operators?.length && !opts.operators.includes(hitKeyParts(k).operator)) continue;
      const e = by.get(k) ?? { fights: 0, logged: 0, cn: 0, cv: 0, sn: 0, sv: 0 };
      const [c, s] = [flatSum(h.check), flatSum(h.sim)];
      by.set(k, { fights: e.fights + 1, logged: e.logged + h.log[1], cn: e.cn + c.n, cv: e.cv + c.v, sn: e.sn + s.n, sv: e.sv + s.v });
    }
  }
  const rows = [...by].map(([key, e]): ByHitRow => {
    const value = e.cn && e.sn ? e.sv - (e.sn * e.cv) / e.cn : 0;
    return { key, fights: e.fights, logged: e.logged, check: { n: e.cn, v: e.cv }, sim: { n: e.sn, v: e.sv }, count: e.sv - e.cv - value, value, own: e.cv - e.logged };
  });
  return rows.sort((a, b) => Math.abs(byHitGap(b)) - Math.abs(byHitGap(a)) || a.key.localeCompare(b.key));
}

/** A row's gap: simulated − logged damage, count + value + own. */
export const byHitGap = (r: Pick<ByHitRow, "sim" | "logged">): number => r.sim.v - r.logged;

/** Rows summed under `key`: the parts too (each key's split, not the sum's own: a key's fewer hits aren't another's weaker ones). */
export function byHitSum(key: string, rows: readonly ByHitRow[]): ByHitRow {
  const sum = (f: (r: ByHitRow) => number) => rows.reduce((a, r) => a + f(r), 0);
  return { key, fights: Math.max(0, ...rows.map((r) => r.fights)), logged: sum((r) => r.logged), check: { n: sum((r) => r.check.n), v: sum((r) => r.check.v) }, sim: { n: sum((r) => r.sim.n), v: sum((r) => r.sim.v) }, count: sum((r) => r.count), value: sum((r) => r.value), own: sum((r) => r.own) };
}

const millions = (x: number) => (x / 1e6).toFixed(2);
const signed = (x: number) => `${x < 0 ? "−" : "+"}${millions(Math.abs(x))}`;
const share = (x: number, of: number) => (of > 0 ? `${x < 0 ? "−" : "+"}${Math.abs((100 * x) / of).toFixed(1)}%` : "-");
const each = (s: { readonly n: number; readonly v: number }) => (s.n ? String(Math.round(s.v / s.n)) : "-");

/**
 * `zmdlogs unaided … --by-hit`'s lines: the fights' gap and its three parts in all and per operator (M and % of the
 * logged damage), then the `top` (25) landing keys by |gap|, each with both sides' counts and values a hit.
 */
export function byHitLines(data: Pick<GameData, "operators">, runs: readonly Pick<UnaidedRun, "log" | "several" | "byHit">[], opts: { readonly operators?: readonly string[]; readonly top?: number } = {}): string[] {
  const one = runs.filter((r) => !r.several);
  const withHits = one.filter((r) => r.byHit);
  const rows = byHitRows(withHits, opts);
  const name = (op: string) => data.operators[op]?.name ?? op;
  const out = [
    `${withHits.length} fight(s) against one target${runs.length > one.length ? ` (${runs.length - one.length} several-targets left out)` : ""}${one.length > withHits.length ? `; ${one.length - withHits.length} left out, their runs kept before round 84 carry no hits (measure --unaided again, or --fresh)` : ""}: the simulation's damage less the log's, in M and % of the logged, = count (more or fewer landings than the check's, at the check's value a hit) + value (its landings' value against the check's a hit) + check (the check's own: its landings against the logged damage, and the logged hits no landing takes)`,
    `  ${"".padEnd(16)} ${"logged M".padStart(9)} ${"gap".padStart(16)} ${"count".padStart(16)} ${"value".padStart(16)} ${"check".padStart(16)}`,
  ];
  const cell = (x: number, of: number) => `${signed(x)} ${share(x, of)}`.padStart(16);
  const line = (label: string, r: ByHitRow) => `  ${label.padEnd(16)} ${millions(r.logged).padStart(9)} ${cell(byHitGap(r), r.logged)} ${cell(r.count, r.logged)} ${cell(r.value, r.logged)} ${cell(r.own, r.logged)}`;
  const ops = [...new Set(rows.map((r) => hitKeyParts(r.key).operator))].map((op) => byHitSum(op, rows.filter((r) => hitKeyParts(r.key).operator === op)));
  if (ops.length > 1) out.push(line("all", byHitSum("all", rows)));
  for (const r of ops.sort((a, b) => Math.abs(byHitGap(b)) - Math.abs(byHitGap(a)))) out.push(line(name(r.key), r));
  const shown = rows.slice(0, opts.top ?? 25);
  out.push(`The ${shown.length} landing keys with the largest gap of ${rows.length} (landings and M: the check's / the simulation's; a hit: each side's value; the gap and its parts in M):`);
  for (const r of shown) {
    const k = hitKeyParts(r.key);
    const label = `${name(k.operator)} ${shortSkill(k.skillId)}:${k.hitId}`;
    out.push(`  ${label.padEnd(52)} ${`${r.check.n} / ${r.sim.n}`.padStart(13)} ${`${millions(r.check.v)} / ${millions(r.sim.v)}`.padStart(15)}  a hit ${`${each(r.check)} / ${each(r.sim)}`.padStart(17)}  gap ${signed(byHitGap(r)).padStart(7)} = count ${signed(r.count)}, value ${signed(r.value)}, check ${signed(r.own)}`);
  }
  return out;
}

/** How far apart (frames) two runs' landings of one key may be and still be the same hit (runLandingMoves). */
export const RUN_MOVE_FRAMES = 5 * FPS;

/** A landing one of two runs of a fight has and the other lacks, or both have at another value (runLandingMoves). */
export interface RunLandingMove {
  readonly log: string;
  readonly key: string;
  /** `lost`: the before run's alone; `gained`: the after run's; `changed`: both, its value apart. */
  readonly move: "lost" | "gained" | "changed";
  /** Its frame in the run that has it (`changed`: the after run's; `from` the before run's where it differs). */
  readonly frame: number;
  readonly from?: number;
  /** The after run's damage less the before run's. */
  readonly delta: number;
  /** The run that lacks it lands it past the fight's end, at this frame (UnaidedHits.past). */
  readonly pastEnd?: number;
}

/**
 * Two runs of one fight compared landing by landing (round 84, the round-74-b-stagger report point 3: a variant's worse
 * fight took four commands to trace to one final hit a break hold had pushed past the fight's end): each key's landings
 * paired nearest first within RUN_MOVE_FRAMES; the rest lost or gained, each with the other run's landing of the
 * key past the end where it has one left; the largest |delta| first. Empty where either run carries no hits.
 */
export function runLandingMoves(before: Pick<UnaidedRun, "log" | "byHit">, after: Pick<UnaidedRun, "log" | "byHit">, opts: { readonly operators?: readonly string[] } = {}): RunLandingMove[] {
  if (!before.byHit || !after.byHit) return [];
  const list = (xs: readonly number[] | undefined) => Array.from({ length: (xs?.length ?? 0) / 2 }, (_, i) => ({ frame: xs?.[2 * i] as number, value: xs?.[2 * i + 1] as number }));
  const out: RunLandingMove[] = [];
  for (const key of new Set([...Object.keys(before.byHit), ...Object.keys(after.byHit)])) {
    if (opts.operators?.length && !opts.operators.includes(hitKeyParts(key).operator)) continue;
    const [hb, ha] = [before.byHit[key], after.byHit[key]];
    // The landings past the end pair too: one side's inside the fight against the other's past it is a hit pushed out.
    const [b, a] = [[...list(hb?.sim), ...list(hb?.past)], [...list(ha?.sim), ...list(ha?.past)]];
    const [bIn, aIn] = [list(hb?.sim).length, list(ha?.sim).length];
    const [pb, pa] = [new Map<number, number>(), new Set<number>()];
    const near = b.flatMap((x, i) => a.map((y, j) => ({ i, j, d: Math.abs(x.frame - y.frame) }))).filter((x) => x.d <= RUN_MOVE_FRAMES).sort((x, y) => x.d - y.d || x.i - y.i || x.j - y.j);
    for (const { i, j } of near) if (!pb.has(i) && !pa.has(j)) {
      pb.set(i, j);
      pa.add(j);
    }
    const alone = (move: "lost" | "gained", x: { frame: number; value: number }, past?: { frame: number }) => out.push({ log: after.log, key, move, frame: x.frame, delta: move === "lost" ? -x.value : x.value, ...(past ? { pastEnd: past.frame } : {}) });
    b.slice(0, bIn).forEach((x, i) => !pb.has(i) && alone("lost", x));
    a.slice(0, aIn).forEach((y, j) => !pa.has(j) && alone("gained", y));
    for (const [i, j] of pb) {
      const [x, y] = [b[i], a[j]] as [(typeof b)[number], (typeof a)[number]];
      if (i >= bIn && j >= aIn) continue;
      if (j >= aIn) alone("lost", x, y);
      else if (i >= bIn) alone("gained", y, x);
      else if (x.value !== y.value) out.push({ log: after.log, key, move: "changed", frame: y.frame, ...(x.frame !== y.frame ? { from: x.frame } : {}), delta: y.value - x.value });
    }
  }
  return out.sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta) || x.frame - y.frame || x.key.localeCompare(y.key));
}

/**
 * The landings two sides' runs of the same fights part by, in lines (after `--against…`'s): the damage lost, gained and
 * changed in value; one fight: its `top` (20) moves, each with its frame (`past the fight's end` where the other run
 * lands it after); several: the keys whose damage moved most.
 */
export function runMoveLines(data: Pick<GameData, "operators">, before: readonly Pick<UnaidedRun, "log" | "several" | "byHit">[], after: readonly Pick<UnaidedRun, "log" | "several" | "byHit">[], opts: { readonly operators?: readonly string[]; readonly top?: number } = {}): string[] {
  const of = new Map(before.map((r) => [r.log, r]));
  const pairs = after.flatMap((r) => (of.has(r.log) && (!r.several || after.length === 1) ? [[of.get(r.log) as (typeof before)[number], r] as const] : []));
  const read = pairs.filter(([x, y]) => x.byHit && y.byHit);
  if (!read.length) return pairs.length ? ["Landings: a side's runs were kept before round 84 and carry no hits (measure --unaided there again)"] : [];
  const moves = read.flatMap(([x, y]) => runLandingMoves(x, y, opts));
  const top = opts.top ?? 20;
  const name = (k: string) => ((p) => `${data.operators[p.operator]?.name ?? p.operator} ${shortSkill(p.skillId)}:${p.hitId}`)(hitKeyParts(k));
  const sum = (ms: readonly RunLandingMove[]) => `${ms.length} (${signed(ms.reduce((a, m) => a + m.delta, 0))} M)`;
  const kind = (ms: readonly RunLandingMove[], move: RunLandingMove["move"]) => ms.filter((m) => m.move === move);
  const sec = (f: number) => (f / FPS).toFixed(2);
  const past = moves.filter((m) => m.pastEnd !== undefined);
  const out = [`The simulation's landings over ${read.length} fight(s)${pairs.length > read.length ? ` (${pairs.length - read.length} left out: kept before round 84)` : ""}, before → after: lost ${sum(kind(moves, "lost"))}, gained ${sum(kind(moves, "gained"))}, at another value ${sum(kind(moves, "changed"))}${past.length ? `; of the lost and gained, ${sum(past)} land past the fight's end in the other run` : ""}`];
  if (read.length === 1) {
    for (const m of moves.slice(0, top)) out.push(`  ${sec(m.frame).padStart(7)} s  ${name(m.key).padEnd(48)} ${m.move}${m.from !== undefined ? ` (from ${sec(m.from)} s)` : ""}  ${signed(m.delta)} M${m.pastEnd !== undefined ? `  past the fight's end ${m.move === "lost" ? "after" : "before"} (${sec(m.pastEnd)} s)` : ""}`);
    return out;
  }
  const by = new Map<string, RunLandingMove[]>();
  for (const m of moves) by.set(m.key, [...(by.get(m.key) ?? []), m]);
  const total = (ms: readonly RunLandingMove[]) => Math.abs(ms.reduce((a, m) => a + m.delta, 0));
  for (const [k, ms] of [...by].sort((x, y) => total(y[1]) - total(x[1]) || x[0].localeCompare(y[0])).slice(0, top)) out.push(`  ${name(k).padEnd(48)} ${signed(ms.reduce((a, m) => a + m.delta, 0))} M: lost ${sum(kind(ms, "lost"))}, gained ${sum(kind(ms, "gained"))}, at another value ${sum(kind(ms, "changed"))}`);
  return out;
}
