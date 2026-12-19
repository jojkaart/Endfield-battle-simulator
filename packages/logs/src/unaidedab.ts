// Two unaided simulations of the same fights paired (round 70, the round-69-team-chains report point 1): the plain runs
// and the runs under a code variant or a reading (`zmdlogs unaided <fixture…> --against <id>=<r> | --against-patch
// <diff> | --against-edits <file>`), per fight the error before → after, per operator its mean, median and mean |·|
// before → after, the presses held and dropped by gate on each side, and the presses whose start or gate moved. Round
// 69 B judged five combo-queue variants this way by hand: two text dumps of about 150 lines a side compared by eye.
// UnaidedAb is the record a measure of the same pair prints too (measure --unaided per variant, agent C's half).
// Development fights only: the unaided run reads no hold-out.

import type { GameData } from "@efsim/engine";
import { FPS } from "@efsim/engine";
import { gateCounts, unaidedOperatorRows, unaidedPct, UNAIDED_GATES, type UnaidedGate, type UnaidedGateCount, type UnaidedPress, type UnaidedRun } from "./unaided.ts";

/** One fight's error on each side (simulated ÷ logged − 1, %; null: no logged damage or the fight on one side only). */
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
}

const stats = (r: { fights: number; mean: number; median: number; meanAbs: number }): UnaidedAbStats => ({ fights: r.fights, mean: r.mean, median: r.median, meanAbs: r.meanAbs });
const err = (r: UnaidedRun | undefined) => (r ? unaidedPct(r.simulated.total, r.logged.total) : null);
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

/** The plain runs (`before`) and the variant's (`after`) paired by fight (UnaidedAb); a fight on one side only counts in neither mean. */
export function unaidedAb(against: string, before: readonly UnaidedRun[], after: readonly UnaidedRun[]): UnaidedAb {
  const afterOf = new Map(after.map((r) => [r.log, r]));
  const beforeOf = new Map(before.map((r) => [r.log, r]));
  const logs = [...new Set([...before.map((r) => r.log), ...after.map((r) => r.log)])];
  const fights = logs.map((log): UnaidedAbFight => ({ log, several: (beforeOf.get(log) ?? afterOf.get(log))?.several === true, before: err(beforeOf.get(log)), after: err(afterOf.get(log)) }));
  const both = fights.filter((f): f is UnaidedAbFight & { before: number; after: number } => !f.several && f.before !== null && f.after !== null);
  const avg = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  const paired = new Set(both.map((f) => f.log));
  const [b, a] = [before.filter((r) => paired.has(r.log)), after.filter((r) => paired.has(r.log))];
  const rowsB = new Map(unaidedOperatorRows(b).map((r) => [r.operator, r]));
  const rowsA = new Map(unaidedOperatorRows(a).map((r) => [r.operator, r]));
  const operators = [...new Set([...rowsB.keys(), ...rowsA.keys()])].map((operator): UnaidedAbOperator => {
    const [x, y] = [rowsB.get(operator), rowsA.get(operator)];
    return { operator, before: x ? stats(x) : null, after: y ? stats(y) : null };
  });
  operators.sort((p, q) => Math.abs((q.after?.mean ?? 0) - (q.before?.mean ?? 0)) - Math.abs((p.after?.mean ?? 0) - (p.before?.mean ?? 0)));
  const presses: UnaidedAbPress[] = [];
  for (const log of logs) {
    const [pb, pa] = [pressKeys(beforeOf.get(log)?.presses ?? []), pressKeys(afterOf.get(log)?.presses ?? [])];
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
    gates: { before: gateCounts(b.flatMap((r) => r.presses)), after: gateCounts(a.flatMap((r) => r.presses)) },
    presses,
  };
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
