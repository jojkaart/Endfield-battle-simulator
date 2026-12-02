// `zmdlogs hits <fixture…|--all> --at-breaks <ms>` (round 32, the round-33-stages report point 2): the hit records at
// each logged Stagger break's ms and within <ms> after it, with each hit's listed bar, class and errors, then a count
// by class and by the error's shape (×1.3: the replay lacks the Stagger the damage has; ×1/1.3: the reverse). Round 33
// asked "is the Stagger multiplier on for every hit of a break's ms?" with a ten-minute probe over every log's hit
// records (scripts/probes/stages/break-ms-hits.ts: 19 hits ×1 where the replay has the Stagger, 12 ×1.3 where it
// hasn't, the same operator and event either way); the question comes up in every Stagger round (23, 32, 33).
//
// A break: a hit listing bar 0 after one listing a bar above 0 (the probe's reading). Several-targets fights are left
// out (one id's bar is several targets'), as the probe did.

import { formatRecord, type HitRecord } from "./hitexport.ts";
import { hitOfRecord } from "./listingview.ts";
import { secondsText as s } from "./labels.ts";
import type { LogFixture } from "./zmdlogs.ts";

/** The Stagger multiplier the break-ms question tells apart. */
export const STAGGER_FACTOR = 1.3;
/** How close (relative) an error must be to ×1.3 or ×1/1.3 to count as that shape. */
const SHAPE_TOLERANCE = 0.01;

/** Each logged break's ms (bar 0 after a hit listing a bar above 0), in time order. */
export function loggedBreakMs(fx: Pick<LogFixture, "hits">): number[] {
  const out: number[] = [];
  let prev = Infinity;
  for (const h of [...fx.hits].sort((a, b) => a.t - b.t)) {
    const bar = h.poise?.bar;
    if (bar === undefined || bar === null) continue;
    if (bar === 0 && prev > 0) out.push(h.t);
    prev = bar;
  }
  return out;
}

/** A record at a break: the break's ms, how long after it, whether the hit lists a bar. */
export interface BreakHit {
  readonly record: HitRecord;
  readonly at: number;
  readonly after: number;
  readonly bar: boolean;
}

/** The records of one fight at each break's ms and within `after` ms past it. */
export function breakHits(fx: Pick<LogFixture, "hits">, records: readonly HitRecord[], after: number): BreakHit[] {
  const of = hitOfRecord(fx);
  return loggedBreakMs(fx).flatMap((b) => records.filter((r) => r.t >= b && r.t <= b + after).map((r) => ({ record: r, at: b, after: r.t - b, bar: of(r)?.poise !== undefined })));
}

/** The shape of a hit's error against the primary reading: ×1.3, ×1/1.3, fits (within 0.4%) or other. */
export function errorShape(error: number | null | undefined): "×1.3" | "×1/1.3" | "fits" | "other" | "-" {
  if (error === null || error === undefined) return "-";
  if (Math.abs(error) < 0.004) return "fits";
  if (Math.abs(1 + error - STAGGER_FACTOR) < SHAPE_TOLERANCE * STAGGER_FACTOR) return "×1.3";
  if (Math.abs(1 + error - 1 / STAGGER_FACTOR) < SHAPE_TOLERANCE) return "×1/1.3";
  return "other";
}

/** The view's lines: a line per hit, then counts by class and error shape, at the break's ms and after it. */
export function breakHitLines(rows: readonly (BreakHit & { readonly short: string })[], after: number, skipped: readonly string[]): string[] {
  const pct = (e: number | null | undefined) => (e === null || e === undefined ? "-" : `${(100 * e).toFixed(1)}%`);
  const out = [
    `The hits at each logged Stagger break's ms (a hit listing bar 0 after one listing a bar above 0) and within ${after} ms after it: the log, the break (s), +ms after it, whether the hit lists a bar, then the hit's record (class, primary reading's error, verdict error); the error's shape against the primary reading (×1.3: the damage has a Stagger the replay lacks; ×1/1.3 the reverse)${skipped.length ? `; several-targets fights left out: ${skipped.join(", ")}` : ""}`,
    ...rows.map((r) => `  ${r.short} ${s(r.at)} +${r.after} ${r.bar ? "bar" : "-  "}  ${errorShape(r.record.error).padEnd(6)}  ${formatRecord(r.record, false)}  verdict error ${pct(r.record.verdictError)}`),
  ];
  for (const [name, part] of [["at the break's ms", rows.filter((r) => r.after === 0)], [`within ${after} ms after it`, rows.filter((r) => r.after > 0)]] as const) {
    const count = (f: (r: BreakHit) => string) => {
      const m = new Map<string, number>();
      for (const r of part) m.set(f(r), (m.get(f(r)) ?? 0) + 1);
      return [...m].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", ") || "none";
    };
    out.push(`${name}: ${part.length} hit(s) in ${new Set(part.map((r) => r.short)).size} log(s); by class ${count((r) => r.record.class)}; by error shape ${count((r) => errorShape(r.record.error))}; by listed bar ${count((r) => (r.bar ? "bar" : "no bar"))}`);
  }
  return out;
}
