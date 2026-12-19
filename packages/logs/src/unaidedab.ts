// Two unaided simulations of the same fights paired (round 70, the round-69-team-chains report point 1): the plain runs
// and the runs under a code variant or a reading (`zmdlogs unaided <fixture…> --against <id>=<r> | --against-patch
// <diff> | --against-edits <file>`), per fight the error before → after, per operator its mean, median and mean |·|
// before → after, the presses held and dropped by gate on each side, and the presses whose start or gate moved. Round
// 69 B judged five combo-queue variants this way by hand: two text dumps of about 150 lines a side compared by eye.
//
// UnaidedAb is the one pairing of two sides' unaided runs (round 71, the backlog-after-round-70 point 3: round 70 had
// built it twice, here and as measuredrecords.ts compareUnaided, and `--against <ref>` a third time in
// unaidedlocks.ts): the view's `--against…` (unaidedAbLines), its `--against <ref>` (unaidedlocks.ts
// unaidedAgainstLines, with the lock holds beside) and measure's `--unaided` per --base, --variant and --split part
// (unaidedComparisonLines, through measuredrecords.ts compareUnaided: measure's kept runs by file) all read it, so a
// new column is one field here. Development fights only: the unaided run reads no hold-out.

import type { GameData } from "@efsim/engine";
import { FPS } from "@efsim/engine";
import { gateCounts, unaidedPct, UNAIDED_GATES, type UnaidedGate, type UnaidedGateCount, type UnaidedPress, type UnaidedRun } from "./unaided.ts";

/** What a pairing reads of a fight's unaided run: its totals, team and (for the gates, combos and moved presses) its presses, where kept. */
export type UnaidedCompared = Pick<UnaidedRun, "several" | "simulated" | "logged" | "team"> & { readonly presses?: UnaidedRun["presses"] };

/** The combos a gate held (started late) or dropped. */
export interface UnaidedComboCount {
  readonly held: number;
  readonly dropped: number;
}

/** The combos a gate held or dropped among presses (UnaidedPress: a combo with its gate set, started late or never). */
export function unaidedComboCount(presses: UnaidedRun["presses"]): UnaidedComboCount {
  let held = 0;
  let dropped = 0;
  for (const p of presses) {
    if (p.kind !== "combo" || !p.gate) continue;
    if (p.start === null) dropped++;
    else if (p.own > 0) held++;
  }
  return { held, dropped };
}

/** One fight's error on each side (simulated ÷ logged − 1, %; null: no logged damage or the fight on one side only), `log` its key (a run's log id, or measure's fixture file). */
export interface UnaidedAbFight {
  readonly log: string;
  readonly several: boolean;
  readonly before: number | null;
  readonly after: number | null;
}

/** One side's per-operator error over the fights (unaidedOperatorRows'). */
export interface UnaidedAbStats {
  readonly fights: number;
  readonly mean: number;
  readonly median: number;
  readonly meanAbs: number;
}

/** One operator's error before and after (null: not in that side's fights against one target). */
export interface UnaidedAbOperator {
  readonly operator: string;
  readonly before: UnaidedAbStats | null;
  readonly after: UnaidedAbStats | null;
}

/** A press's fate on one side: its start (null: dropped), its own hold and gate. */
export interface UnaidedAbSide {
  readonly start: number | null;
  readonly own: number;
  readonly gate?: UnaidedGate;
  readonly words?: string;
}

/**
 * A press whose start or gate the variant moved, paired by fight, operator, skill, logged frame and its place among
 * those: `fate` where its gate, its own hold or its drop changed (or it is on one side only), `start` where only its
 * start moved (a press before it held longer or shorter).
 */
export interface UnaidedAbPress {
  readonly change: "fate" | "start";
  readonly log: string;
  readonly operator: string;
  readonly skillId: string;
  readonly logged: number;
  /** null: the press is on the other side only (the variant's replay made another press list). */
  readonly before: UnaidedAbSide | null;
  readonly after: UnaidedAbSide | null;
}

/** Two unaided simulations of the same fights paired (unaidedAb). */
export interface UnaidedAb {
  /** What the after side is: the reading, the patch or the edits file. */
  readonly against: string;
  readonly fights: readonly UnaidedAbFight[];
  /** Over the fights against one target both sides ran: the mean and mean |·| of the fight's error. */
  readonly mean: { readonly before: number; readonly after: number };
  readonly meanAbs: { readonly before: number; readonly after: number };
  readonly operators: readonly UnaidedAbOperator[];
  /** Per gate over every press of the fights against one target, each side's. */
  readonly gates: { readonly before: Record<UnaidedGate, UnaidedGateCount>; readonly after: Record<UnaidedGate, UnaidedGateCount> };
  readonly presses: readonly UnaidedAbPress[];
  /** The combos a gate held or dropped over every fight both sides have, where every one of them carries its presses on both sides. */
  readonly combos?: { readonly before: UnaidedComboCount; readonly after: UnaidedComboCount };
}

const err = (r: UnaidedCompared | undefined) => (r ? unaidedPct(r.simulated.total, r.logged.total) : null);

/**
 * Each operator's error over the fights against one target, per fight simulated ÷ logged − 1 of its own damage: its
 * fights, mean, median and mean |·| (unaided.ts unaidedOperatorRows' numbers and order, the largest |mean| first, from
 * the totals alone, so measure's kept runs without presses pair too).
 */
function operatorStats(runs: Iterable<UnaidedCompared>): Map<string, UnaidedAbStats> {
  const by = new Map<string, number[]>();
  for (const r of runs) {
    if (r.several) continue;
    for (const op of r.team) {
      const e = unaidedPct(r.simulated.perOperator[op] ?? 0, r.logged.perOperator[op] ?? 0);
      if (e !== null) by.set(op, [...(by.get(op) ?? []), e]);
    }
  }
  const rows = [...by].map(([op, errs]): [string, UnaidedAbStats] => {
    const sorted = [...errs].sort((a, b) => a - b);
    const mean = errs.reduce((a, b) => a + b, 0) / errs.length;
    return [op, { fights: errs.length, mean, median: sorted[Math.floor((sorted.length - 1) / 2)] as number, meanAbs: errs.reduce((a, b) => a + Math.abs(b), 0) / errs.length }];
  });
  return new Map(rows.sort((a, b) => Math.abs(b[1].mean) - Math.abs(a[1].mean)));
}

/** A side as runs by key: a list of runs by their log id, a map as it is (measure's kept runs by fixture file). */
const byKey = (side: readonly UnaidedRun[] | ReadonlyMap<string, UnaidedCompared>): ReadonlyMap<string, UnaidedCompared> => (Array.isArray(side) ? new Map((side as readonly UnaidedRun[]).map((r) => [r.log, r])) : (side as ReadonlyMap<string, UnaidedCompared>));
const side = (p: UnaidedPress): UnaidedAbSide => ({ start: p.start, own: p.own, ...(p.gate ? { gate: p.gate } : {}), ...(p.words ? { words: p.words } : {}) });

/** Each press keyed by operator, skill, logged frame and its place among presses of that key. */
function pressKeys(presses: readonly UnaidedPress[]): Map<string, UnaidedPress> {
  const seen = new Map<string, number>();
  const out = new Map<string, UnaidedPress>();
  for (const p of presses) {
    const k = `${p.operator}|${p.skillId}|${p.logged}`;
    const n = seen.get(k) ?? 0;
    seen.set(k, n + 1);
    out.set(`${k}|${n}`, p);
  }
  return out;
}

/** How a press differs between the sides (UnaidedAbPress.change), or null: the same. */
function moved(a: UnaidedPress | undefined, b: UnaidedPress | undefined): UnaidedAbPress["change"] | null {
  if (!a || !b) return "fate";
  if ((a.start === null) !== (b.start === null) || (a.gate ?? "") !== (b.gate ?? "") || a.own !== b.own) return "fate";
  return a.start !== b.start ? "start" : null;
}

/**
 * Two sides' unaided runs paired by fight (UnaidedAb): `before` the plain or older side, `after` the variant or newer
 * one, each a list of runs (by their log id) or measure's kept runs by fixture file; a fight on one side only counts in
 * neither mean, nor does a several-targets fight (its totals aren't comparable).
 */
export function unaidedAb(against: string, beforeSide: readonly UnaidedRun[] | ReadonlyMap<string, UnaidedCompared>, afterSide: readonly UnaidedRun[] | ReadonlyMap<string, UnaidedCompared>): UnaidedAb {
  const [beforeOf, afterOf] = [byKey(beforeSide), byKey(afterSide)];
  const logs = [...new Set([...beforeOf.keys(), ...afterOf.keys()])];
  const fights = logs.map((log): UnaidedAbFight => ({ log, several: beforeOf.get(log)?.several === true || afterOf.get(log)?.several === true, before: err(beforeOf.get(log)), after: err(afterOf.get(log)) }));
  const both = fights.filter((f): f is UnaidedAbFight & { before: number; after: number } => !f.several && f.before !== null && f.after !== null);
  const avg = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  const paired = new Set(both.map((f) => f.log));
  const [b, a] = [[...beforeOf].filter(([k]) => paired.has(k)).map(([, r]) => r), [...afterOf].filter(([k]) => paired.has(k)).map(([, r]) => r)];
  const [rowsB, rowsA] = [operatorStats(b), operatorStats(a)];
  const operators = [...new Set([...rowsB.keys(), ...rowsA.keys()])].map((operator): UnaidedAbOperator => ({ operator, before: rowsB.get(operator) ?? null, after: rowsA.get(operator) ?? null }));
  operators.sort((p, q) => Math.abs((q.after?.mean ?? 0) - (q.before?.mean ?? 0)) - Math.abs((p.after?.mean ?? 0) - (p.before?.mean ?? 0)));
  // The combos over every fight both sides have, several-targets ones too, where each carries its presses.
  const common = logs.filter((k) => beforeOf.has(k) && afterOf.has(k));
  const withPresses = common.length > 0 && common.every((k) => beforeOf.get(k)?.presses && afterOf.get(k)?.presses);
  const comboSum = (of: ReadonlyMap<string, UnaidedCompared>) => common.map((k) => unaidedComboCount(of.get(k)?.presses ?? [])).reduce((x, y) => ({ held: x.held + y.held, dropped: x.dropped + y.dropped }), { held: 0, dropped: 0 });
  const presses: UnaidedAbPress[] = [];
  for (const log of logs) {
    // A run kept without its presses (a pairing of totals alone) moves none.
    const [rb, ra] = [beforeOf.get(log), afterOf.get(log)];
    if ((rb && !rb.presses) || (ra && !ra.presses)) continue;
    const [pb, pa] = [pressKeys(rb?.presses ?? []), pressKeys(ra?.presses ?? [])];
    for (const key of new Set([...pb.keys(), ...pa.keys()])) {
      const [x, y] = [pb.get(key), pa.get(key)];
      const change = moved(x, y);
      if (!change) continue;
      const p = (x ?? y) as UnaidedPress;
      presses.push({ change, log, operator: p.operator, skillId: p.skillId, logged: p.logged, before: x ? side(x) : null, after: y ? side(y) : null });
    }
  }
  return {
    against,
    fights,
    mean: { before: avg(both.map((f) => f.before)), after: avg(both.map((f) => f.after)) },
    meanAbs: { before: avg(both.map((f) => Math.abs(f.before))), after: avg(both.map((f) => Math.abs(f.after))) },
    operators,
    gates: { before: gateCounts(b.flatMap((r) => r.presses ?? [])), after: gateCounts(a.flatMap((r) => r.presses ?? [])) },
    presses,
    ...(withPresses ? { combos: { before: comboSum(beforeOf), after: comboSum(afterOf) } } : {}),
  };
}

/** How many moved fights unaidedComparisonLines lists by default (the rest a count). */
export const UNAIDED_FIGHTS_LISTED = 8;
/** An operator's mean that moved less than this many points isn't listed by unaidedComparisonLines (the census's "more than a point"). */
export const UNAIDED_OPERATOR_POINTS = 1;

/**
 * A pair's short lines, measure's (indented two spaces; `measure --unaided` per --base, --variant and --split part):
 * the fights' mean and mean |·| before → after, the moved fights (the largest UNAIDED_FIGHTS_LISTED by id, the rest a
 * count; `listed`), the operators whose mean moved more than UNAIDED_OPERATOR_POINTS (`points`) with their mean |·|,
 * and the held and dropped combos per side. `id` names a fight (default: its key's file name), `name` an operator.
 * Development logs only, as the runs are. unaidedAbLines is the view's long form of the same record.
 */
export function unaidedComparisonLines(c: UnaidedAb, o: { readonly beforeLabel: string; readonly afterLabel: string; readonly id?: (key: string) => string; readonly name?: (op: string) => string; readonly listed?: number; readonly points?: number }): string[] {
  const w = (p: number) => `${p >= 0 ? "+" : "−"}${Math.abs(p).toFixed(1)}%`;
  const id = o.id ?? ((k: string) => (k.split("/").pop() as string).replace(/\.json$/, ""));
  const name = o.name ?? ((op: string) => op);
  const listed = o.listed ?? UNAIDED_FIGHTS_LISTED;
  const points = o.points ?? UNAIDED_OPERATOR_POINTS;
  const both = c.fights.filter((f): f is UnaidedAbFight & { before: number; after: number } => !f.several && f.before !== null && f.after !== null);
  const moved = both.filter((f) => f.before !== f.after).sort((x, y) => Math.abs(y.after - y.before) - Math.abs(x.after - x.before) || x.log.localeCompare(y.log));
  const out = [`  ${o.afterLabel} against ${o.beforeLabel}, the ${both.length} fights against one target both have: mean ${w(c.mean.before)} → ${w(c.mean.after)}, mean |·| ${c.meanAbs.before.toFixed(1)}% → ${c.meanAbs.after.toFixed(1)}%`];
  if (!moved.length) out.push("    no fight's total moved");
  else {
    const shown = moved.slice(0, listed);
    out.push(`    ${moved.length} fight(s) moved: ${shown.map((f) => `${id(f.log)} ${w(f.before)} → ${w(f.after)}`).join(", ")}${moved.length > shown.length ? `, and ${moved.length - shown.length} more` : ""}`);
  }
  const ops = c.operators
    .filter((x): x is UnaidedAbOperator & { before: UnaidedAbStats; after: UnaidedAbStats } => x.before !== null && x.after !== null && Math.abs(x.after.mean - x.before.mean) > points)
    .sort((x, y) => Math.abs(y.after.mean - y.before.mean) - Math.abs(x.after.mean - x.before.mean) || x.operator.localeCompare(y.operator));
  if (ops.length) out.push(`    operators whose mean moved more than ${points} point(s): ${ops.map((x) => `${name(x.operator)} ${w(x.before.mean)} → ${w(x.after.mean)} (${x.before.fights} fight(s), mean |·| ${x.before.meanAbs.toFixed(1)}% → ${x.after.meanAbs.toFixed(1)}%)`).join("; ")}`);
  else if (moved.length) out.push(`    no operator's mean moved more than ${points} point(s)`);
  if (c.combos) out.push(`    combos a gate held or dropped: held ${c.combos.before.held} → ${c.combos.after.held}, dropped ${c.combos.before.dropped} → ${c.combos.after.dropped}`);
  return out;
}

const pct = (p: number | null) => (p === null ? "-" : `${p >= 0 ? "+" : "−"}${Math.abs(p).toFixed(1)}%`);
const delta = (a: number | null, b: number | null) => (a === null || b === null ? "" : ` (${b - a >= 0 ? "+" : "−"}${Math.abs(b - a).toFixed(1)})`);
const sec = (f: number) => (f / FPS).toFixed(2);

/** A press's side in words: `12.30 s held 0.40 s by window`, `dropped by sp`, `none`. */
function sideWords(s: UnaidedAbSide | null): string {
  if (!s) return "none";
  const by = s.gate ? ` by ${s.gate}` : "";
  return s.start === null ? `dropped${by}` : `${sec(s.start)} s${s.own ? ` held ${sec(s.own)} s${by}` : ""}`;
}

/**
 * The pair in lines: the fights' mean and mean |·| before → after; each fight whose error moved by at least `min`
 * points (0.05 by default), the rest counted; per operator its fights, mean, median and mean |·| before → after, the
 * largest change of mean first; held and dropped presses by gate before → after; the presses whose fate (gate, own hold,
 * drop) moved and those whose start alone moved, counted, and with `presses` each of the first listed. `operators`:
 * only theirs.
 */
export function unaidedAbLines(data: GameData, ab: UnaidedAb, opts: { readonly presses?: boolean; readonly operators?: readonly string[]; readonly min?: number } = {}): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const min = opts.min ?? 0.05;
  const one = ab.fights.filter((f) => !f.several && f.before !== null && f.after !== null);
  const movedFights = one.filter((f) => Math.abs((f.after as number) - (f.before as number)) >= min).sort((x, y) => Math.abs((y.after as number) - (y.before as number)) - Math.abs((x.after as number) - (x.before as number)));
  const out = [
    `Against ${ab.against}: ${one.length} fights against one target, the fight's total simulated ÷ logged − 1, mean ${pct(ab.mean.before)} → ${pct(ab.mean.after)}${delta(ab.mean.before, ab.mean.after)}, mean |·| ${ab.meanAbs.before.toFixed(1)}% → ${ab.meanAbs.after.toFixed(1)}%`,
    `Fights whose error moved (at least ${min} points; ${one.length - movedFights.length} didn't):${movedFights.length ? "" : " none"}`,
    ...movedFights.map((f) => `  ${f.log.padEnd(6)} ${pct(f.before).padStart(8)} → ${pct(f.after).padStart(8)}${delta(f.before, f.after)}`),
  ];
  const left = ab.fights.filter((f) => f.several || f.before === null || f.after === null);
  if (left.length) out.push(`Left out of the means: ${left.map((f) => `${f.log} (${f.several ? "several targets" : f.before === null ? "no plain run" : "no variant run"})`).join(", ")}`);
  out.push("Per operator (fights; mean, median, mean |·| before → after; the largest change of mean first):");
  for (const o of ab.operators) {
    if (opts.operators?.length && !opts.operators.includes(o.operator)) continue;
    const s = (x: UnaidedAbStats | null) => (x ? `${pct(x.mean)} ${pct(x.median)} ${x.meanAbs.toFixed(1)}%` : "-");
    out.push(`  ${name(o.operator).padEnd(16)} ${String(o.before?.fights ?? o.after?.fights ?? 0).padStart(3)}  ${s(o.before)} → ${s(o.after)}${delta(o.before?.mean ?? null, o.after?.mean ?? null)}`);
  }
  const gate = (c: UnaidedGateCount) => `${c.held} held (${sec(c.frames)} s), ${c.dropped} dropped`;
  const gates = UNAIDED_GATES.filter((g) => ab.gates.before[g].held || ab.gates.before[g].dropped || ab.gates.after[g].held || ab.gates.after[g].dropped);
  out.push(`Presses held and dropped by gate (before → after):${gates.length ? "" : " none"}`);
  for (const g of gates) out.push(`  ${g.padEnd(9)} ${gate(ab.gates.before[g])} → ${gate(ab.gates.after[g])}`);
  const presses = ab.presses.filter((p) => !opts.operators?.length || opts.operators.includes(p.operator));
  const fate = presses.filter((p) => p.change === "fate");
  out.push(`Presses whose gate, own hold or drop moved: ${fate.length}${opts.presses || !fate.length ? "" : " (--presses lists them)"}; whose start alone moved (a press before them): ${presses.length - fate.length}`);
  if (opts.presses) for (const p of fate) out.push(`  ${p.log} ${name(p.operator)} ${p.skillId} at ${sec(p.logged)} s: ${sideWords(p.before)} → ${sideWords(p.after)}${p.after?.words && p.after.words !== p.before?.words ? ` (${p.after.words})` : ""}`);
  return out;
}
