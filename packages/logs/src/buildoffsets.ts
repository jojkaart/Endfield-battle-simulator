// The screen for build offsets: per (log, operator), the median of logged ÷ the engine's primary reading over the
// operator's non-crit kit hits, and how many of them sit within 1% of it. A tight median away from 1 is one factor on
// every hit of the operator, all fight: a missing food, an attribute node or a weapon level the export got wrong, which
// `zmdlogs fit-build` then names (fight totals 2 report point 1: a9d7's −18.5% "fight-wide factor" was a missing food;
// a scratch screen of these medians found six more in minutes, sitting in the logs for weeks while the totals were
// blamed on kits). A spread-out median isn't one factor: the replay's timing, a stage's shield (×0.1–0.7 by phase).
//
// `efsim zmdlogs offsets` prints it over the development logs (from the hit records' cache); tests/slow/'s pending
// suite fails on a candidate no fixture `buildOverrides` or `openOffsets` entry, nor an OFFSETS_EXPLAINED one,
// accounts for. `zmdlogs import` prints the new log's screen (round 27, the 1.7 log refresh report point 1: found
// only after a 9-minute snapshots run, then recorded in this file's code).

import { parseReactionEvent, type GameData, type SkillType } from "@efsim/engine";
import type { HitRecord } from "./hitexport.ts";
import type { EngineHits, HitVerdict, VerdictCount } from "./logcheck.ts";
import type { LogFixture, LogHit } from "./zmdlogs.ts";

/**
 * One hit's part in the screen: its operator, logged ÷ primary, and (where known) logged ÷ the log's own reading, the
 * logged value and whether the hit is a mismatch.
 */
export interface OffsetHit {
  readonly operator: string;
  readonly ratio: number;
  readonly logRatio?: number;
  readonly value?: number;
  readonly mismatch?: boolean;
}

/** An operator's offset in one log. */
export interface OperatorOffset {
  readonly operator: string;
  /** Hits counted (non-crit kit hits with a primary reading and a verdict that rests on one). */
  readonly n: number;
  /** Median logged ÷ primary. */
  readonly median: number;
  /** Share of the hits within `OFFSET_SCREEN.tight` of the median. */
  readonly tight: number;
  /** Median logged ÷ the log's reading (the log's listing in place of the replay's buffs), where the records have it. */
  readonly logMedian?: number;
  /** The median logged value of the counted hits, and how many of them are mismatches, where the hits have them. */
  readonly medianValue?: number;
  readonly mismatched?: number;
}

/**
 * The screen's thresholds: a candidate has at least `minHits`, its median off by `minOff` or more, `minTight` of its
 * hits within `tight` of it, and the median's offset worth `minDamage` or more on its median hit (where the hits carry
 * their values). Round 20 (the build-fits report point 1): `minOff` was 3%, but the check's tolerance is ±1 damage, so
 * any offset over a few tenths of a percent on a tight row makes most of its hits mismatches: 04d4's Ember (×1.0226,
 * 80% mismatched) and 4e36's Alesh (×0.9745, 100%) sat under it for weeks, each fitted in minutes once looked at.
 */
export const OFFSET_SCREEN = { minHits: 20, minOff: 0.003, minTight: 0.6, tight: 0.01, minDamage: 2 } as const;

/** The verdict classes whose primary reading means something for a build (not an unvalued or unquantified listing's). */
const COUNTED: ReadonlySet<VerdictCount> = new Set(["plain", "assumed", "fallback", "mismatch"]);

/** Whether a logged hit counts: a kit hit (not a reaction or status event), logged as no crit, with a primary reading. */
export function countsForOffset(hit: LogHit, verdictClass: VerdictCount, primary: number | null | undefined): primary is number {
  return hit.crit === false && parseReactionEvent(hit.event) === null && COUNTED.has(verdictClass) && typeof primary === "number" && primary > 0;
}

/** The same from a log's hit records (`zmdlogs hits`' cache): their predicted value is the primary reading, rounded. */
export function offsetHitsOfRecords(records: readonly HitRecord[]): OffsetHit[] {
  return records.flatMap((r) =>
    r.crit === false && r.kind === "skill" && COUNTED.has(r.class) && typeof r.predicted === "number" && r.predicted > 0
      ? [{ operator: r.operator, ratio: r.value / r.predicted, value: r.value, mismatch: r.class === "mismatch", ...(typeof r.logReading === "number" && r.logReading > 0 ? { logRatio: r.value / r.logReading } : {}) }]
      : [],
  );
}

/** A log's offset hits from the check's own computation (snapshotEntry's byHit and verdicts). */
export function offsetHits(fx: LogFixture, byHit: EngineHits, verdicts: readonly HitVerdict[]): OffsetHit[] {
  const cls = new Map(verdicts.map((v) => [v.hit, v.kind === "match" ? v.class : v.kind]));
  return fx.hits.flatMap((h) => {
    const p = byHit.get(h)?.primary;
    const c = cls.get(h);
    return c !== undefined && countsForOffset(h, c, p) ? [{ operator: h.operator, ratio: h.value / p, value: h.value, mismatch: c === "mismatch" }] : [];
  });
}

const median = (xs: readonly number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? (s[m] as number) : ((s[m - 1] as number) + (s[m] as number)) / 2;
};

/** Per operator (in order of first hit): the median, its tightness and the hit count. */
export function screenOffsets(hits: readonly OffsetHit[]): OperatorOffset[] {
  const by = new Map<string, OffsetHit[]>();
  for (const h of hits) by.set(h.operator, [...(by.get(h.operator) ?? []), h]);
  return [...by].map(([operator, hs]) => {
    const m = median(hs.map((h) => h.ratio));
    const logs = hs.flatMap((h) => (h.logRatio !== undefined ? [h.logRatio] : []));
    const values = hs.flatMap((h) => (h.value !== undefined ? [h.value] : []));
    const flagged = hs.filter((h) => h.mismatch !== undefined);
    return {
      operator,
      n: hs.length,
      median: m,
      tight: hs.filter((h) => Math.abs(h.ratio / m - 1) <= OFFSET_SCREEN.tight).length / hs.length,
      ...(logs.length ? { logMedian: median(logs) } : {}),
      ...(values.length === hs.length ? { medianValue: median(values) } : {}),
      ...(flagged.length === hs.length ? { mismatched: flagged.filter((h) => h.mismatch).length } : {}),
    };
  });
}

/** Whether an offset is a fit-build candidate by the screen's thresholds. */
export function isOffsetCandidate(o: OperatorOffset): boolean {
  const off = Math.abs(o.median - 1);
  return o.n >= OFFSET_SCREEN.minHits && off >= OFFSET_SCREEN.minOff && o.tight >= OFFSET_SCREEN.minTight && (o.medianValue === undefined || off * o.medianValue >= OFFSET_SCREEN.minDamage);
}

/** One operator's (or one event's) factor interval: the factors that put every clean hit within ±1 of its log value. */
export interface FactorBound {
  readonly operator: string;
  /** null: every event of the operator together. */
  readonly event: string | null;
  readonly n: number;
  /** The interval every hit allows (null: empty, no one factor fits them all). */
  readonly bound: readonly [number, number] | null;
  /** The factor that fits most hits within ±1, and how many it fits (the best overlap of their intervals). */
  readonly best: { readonly factor: number; readonly fits: number };
}

/** The check's tolerance on a logged value (±1 damage: a value is the game's rounding of the exact one). */
export const BOUND_TOLERANCE = 1;

/** Per hit [lo, hi]: the factors f with |f × exact − value| ≤ BOUND_TOLERANCE. */
function hitInterval(value: number, exact: number): [number, number] {
  return [(value - BOUND_TOLERANCE) / exact, (value + BOUND_TOLERANCE) / exact];
}

/** The best overlap of intervals (a sweep over their ends): the point most intervals hold, and how many. */
function bestOverlap(intervals: readonly (readonly [number, number])[]): { factor: number; fits: number } {
  const ends = intervals.flatMap(([a, b]) => [{ x: a, d: 1 }, { x: b, d: -1 }]).sort((p, q) => p.x - q.x || q.d - p.d);
  let [cur, best, at] = [0, 0, 1];
  for (const [i, e] of ends.entries()) {
    cur += e.d;
    if (cur > best) {
      best = cur;
      const next = ends[i + 1];
      at = next ? (e.x + next.x) / 2 : e.x;
    }
  }
  return { factor: at, fits: best };
}

/**
 * `zmdlogs offsets --bound` (round 20, the build-fits report point 3: Snowshine's [0.96232, 0.96258] and Catcher's DEF
 * strikes [1.02649, 1.02786] came from a scratch script over `hits --json`): per operator and per event, the interval of
 * factors that put every clean hit (non-crit kit hits with a primary reading the verdict rests on: plain, assumed,
 * fallback, mismatch) within ±1 of its logged value, from the primary reading's unrounded damage; empty when no one
 * factor fits them all, with the factor that fits most. A build candidate is checked against one interval.
 */
export function factorBounds(records: readonly Pick<HitRecord, "operator" | "event" | "kind" | "value" | "crit" | "class" | "landing">[]): FactorBound[] {
  const clean = records.filter((r) => r.crit === false && r.kind === "skill" && COUNTED.has(r.class) && (r.landing?.exact ?? 0) > 0);
  const groups = new Map<string, { operator: string; event: string | null; iv: [number, number][] }>();
  for (const r of clean) {
    const iv = hitInterval(r.value, (r.landing as { exact: number }).exact);
    for (const event of [null, r.event]) {
      const k = `${r.operator}|${event ?? ""}`;
      const g = groups.get(k) ?? { operator: r.operator, event, iv: [] };
      g.iv.push(iv);
      groups.set(k, g);
    }
  }
  // Per operator (in order of first hit) its whole set, then its events by hit count.
  const order = [...new Set(clean.map((r) => r.operator))];
  const sorted = [...groups.values()].sort((a, b) => order.indexOf(a.operator) - order.indexOf(b.operator) || (a.event === null ? -1 : b.event === null ? 1 : b.iv.length - a.iv.length || a.event.localeCompare(b.event)));
  return sorted.map((g) => {
    const lo = Math.max(...g.iv.map((x) => x[0]));
    const hi = Math.min(...g.iv.map((x) => x[1]));
    return { operator: g.operator, event: g.event, n: g.iv.length, bound: lo <= hi ? ([lo, hi] as const) : null, best: bestOverlap(g.iv) };
  });
}

/** The `--bound` section: per operator its interval over every event, then each event's (events with `minHits` or fewer hits too). */
export function factorBoundLines(data: { readonly operators: Readonly<Record<string, { readonly name?: string } | undefined>> }, logs: readonly { readonly short: string; readonly bounds: readonly FactorBound[] }[], opts: { readonly operators?: readonly string[] } = {}): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const f5 = (x: number) => x.toFixed(5);
  const out = ["", `Factor bounds (--bound): per log and operator, then per event, the factors that put every clean hit (non-crit kit hits with a primary reading: plain, assumed, fallback, mismatch) within ±${BOUND_TOLERANCE} of its logged value, from the primary reading's unrounded damage; empty: no one factor, with the factor that fits most:`];
  for (const l of logs) {
    const mine = l.bounds.filter((b) => !opts.operators?.length || opts.operators.includes(b.operator));
    for (const b of mine) {
      const what = b.event === null ? `${l.short.padEnd(5)} ${name(b.operator)}` : `        ${b.event}`;
      const iv = b.bound ? `[${f5(b.bound[0])}, ${f5(b.bound[1])}]` : "empty";
      out.push(`  ${what}  n ${b.n}  ${iv}  best ×${f5(b.best.factor)} fits ${b.best.fits} of ${b.n}`);
    }
  }
  if (out.length === 2) out.push("  none");
  return out;
}

/**
 * Candidates the screen finds that aren't a build input, each with why (log id's first four hex digits and operator
 * id → the reason): the slow test leaves them. A fixture's `buildOverrides` for the operator accounts for its own,
 * and its `openOffsets` (LogFixture.openOffsets) for a candidate left open: an undecided one goes there, beside the
 * log, not here (round 27: the 1.7 refresh's ten "open:" entries and 04d4's moved to their fixtures).
 */
export const OFFSETS_EXPLAINED: Readonly<Record<string, string>> = {
  // The stage logs: the stages' shields and phase factors (×0.1–0.7 on whole stretches: docs/open-problems.md "Fight
  // totals", the stage logs), tight where one phase holds most of an operator's hits. A stage's round factor is the
  // fixture's stageFactors instead (8915, c6d8: no offset left).
  "7b54 chr_0032_lizhiyan": "the stage's shield and phase factors: a stage log (under the log's reading ×1.00: the listing has them)",
  "6339 chr_0032_lizhiyan": "the stage's shield and phase factors: a stage log",
};

/** What accounts for a log's candidate, if anything: its buildOverrides, its openOffsets entry, an OFFSETS_EXPLAINED one. */
export function offsetAccount(fx: LogFixture, operator: string): { readonly kind: "override" | "open" | "explained"; readonly why: string } | null {
  if ((fx.buildOverrides ?? []).some((b) => b.operator === operator)) return { kind: "override", why: "buildOverrides set" };
  const open = (fx.openOffsets ?? []).find((o) => o.operator === operator);
  if (open) return { kind: "open", why: open.why };
  const explained = OFFSETS_EXPLAINED[`${fx.id.replace(/^zmdlogs-/, "").slice(0, 4)} ${operator}`];
  return explained !== undefined ? { kind: "explained", why: explained } : null;
}

/** A stretch where every operator's hits sit at one ratio (factorStretches): a stage factor's evidence. */
export interface FactorStretch {
  readonly from: number;
  readonly to: number;
  /** The median logged ÷ reading of the hits at it. */
  readonly factor: number;
  readonly at: number;
  readonly inside: number;
  readonly operators: readonly string[];
}

/** How factorStretches reads a run: within `tol` of its first hit's ratio, up to `gap` hits off in a row, at least `min` hits from two operators, the ratio off 1 by `off`. */
export const FACTOR_STRETCH = { tol: 0.02, gap: 6, min: 12, off: 0.04 } as const;

/**
 * Runs of a fight's logged hits whose logged ÷ reading sits at one factor across operators (round 17, the Arcane
 * stage-factors report point 2: a stage's shield phases, 8915 ×0.5 / ×0.05 / ×0.2 and c6d8 ×0.1, were "out of scope"
 * for months; scripts/probes/stage/stage-factors.ts as a view). A hit's ratio is logged ÷ the nearer to it of its
 * primary and log readings, and of the reading its verdict rests on where that isn't a mismatch (an assumed crit or
 * boundary: 4e5e's ×1.083 at 61–67 s was Rossi's crit-unknown ultimate hits, each matched by its verdict's reading);
 * a run is FACTOR_STRETCH's. The check's readings carry the fixture's stageFactors, so a stretch a fixture holds is
 * gone: what is printed isn't in the fixture yet.
 */
export function factorStretches(records: readonly (Pick<HitRecord, "t" | "operator" | "value" | "predicted" | "logReading"> & Partial<Pick<HitRecord, "class" | "verdictReading">>)[]): FactorStretch[] {
  const rs = [...records].sort((a, b) => a.t - b.t).flatMap((h) => {
    const r = stretchRatio(h);
    return r === null ? [] : [{ h, r }];
  });
  const out: FactorStretch[] = [];
  let i = 0;
  while (i < rs.length) {
    const v = (rs[i] as (typeof rs)[number]).r;
    if (Math.abs(v - 1) < FACTOR_STRETCH.off) {
      i++;
      continue;
    }
    let [j, on, off, lastOn] = [i, 0, 0, i];
    const ops = new Set<string>();
    while (j < rs.length) {
      const x = rs[j] as (typeof rs)[number];
      if (Math.abs(x.r / v - 1) <= FACTOR_STRETCH.tol) {
        on++;
        lastOn = j;
        ops.add(x.h.operator);
        off = 0;
      } else if (++off > FACTOR_STRETCH.gap) break;
      j++;
    }
    if (on >= FACTOR_STRETCH.min && ops.size >= 2) {
      const [a, b] = [(rs[i] as (typeof rs)[number]).h.t, (rs[lastOn] as (typeof rs)[number]).h.t];
      const inside = rs.filter((x) => x.h.t >= a && x.h.t <= b);
      const at = inside.filter((x) => Math.abs(x.r / v - 1) <= FACTOR_STRETCH.tol).map((x) => x.r).sort((p, q) => p - q);
      out.push({ from: a, to: b, factor: at[Math.floor(at.length / 2)] as number, at: at.length, inside: inside.length, operators: [...ops] });
      i = lastOn + 1;
    } else i++;
  }
  return out;
}

/** How close to its logged value a counterfactual reading must come to explain a hit (counterfactualTally). */
export const COUNTERFACTUAL_FIT = 0.004;

/** One counterfactual's count over a window: the hits it puts on their logged value, and their operators. */
export interface CounterfactualCount {
  readonly what: string;
  readonly hits: number;
  readonly operators: readonly string[];
}

/**
 * Which single counterfactual reading (HitRecord.counterfactuals: a kit buff off or on, a boundary, a value, the crit
 * flipped) puts each kit hit of a window that is off its primary reading by more than COUNTERFACTUAL_FIT on its logged
 * value, counted per counterfactual over the window, most hits first; "(the log's reading)" counts the hits the log's
 * own listing fits (round 25, the factor-stretches report point 2: scripts/probes/factors/cf-tally.ts named Arcane's
 * WILL burst buff for 108 of fc63's 119 off hits, after an hour of reading zones by hand).
 */
export function counterfactualTally(records: readonly Pick<HitRecord, "t" | "operator" | "kind" | "value" | "predicted" | "logReading" | "counterfactuals">[], window: { readonly from?: number; readonly to?: number } = {}): { readonly total: number; readonly off: number; readonly counts: readonly CounterfactualCount[] } {
  const tally = new Map<string, { hits: number; ops: Set<string> }>();
  const add = (k: string, op: string) => {
    const e = tally.get(k) ?? { hits: 0, ops: new Set<string>() };
    e.hits++;
    e.ops.add(op);
    tally.set(k, e);
  };
  let [total, off] = [0, 0];
  for (const h of records) {
    if ((window.from !== undefined && h.t < window.from) || (window.to !== undefined && h.t > window.to) || h.kind !== "skill" || !h.predicted) continue;
    total++;
    if (Math.abs(h.value / h.predicted - 1) < COUNTERFACTUAL_FIT) continue;
    off++;
    const seen = new Set<string>();
    for (const c of h.counterfactuals ?? []) {
      if (c.reading == null || Math.abs(c.reading / h.value - 1) > COUNTERFACTUAL_FIT) continue;
      const k = `${c.kind}: ${c.what}`;
      if (seen.has(k)) continue;
      seen.add(k);
      add(k, h.operator);
    }
    if (h.logReading && Math.abs(h.logReading / h.value - 1) < COUNTERFACTUAL_FIT) add("(the log's reading)", h.operator);
  }
  const counts = [...tally].map(([what, e]) => ({ what, hits: e.hits, operators: [...e.ops].sort() })).sort((a, b) => b.hits - a.hits || (a.what < b.what ? -1 : 1));
  return { total, off, counts };
}

/** A tally's lines: how many kit hits are off, then the top counterfactuals with their hits and operators. */
export function counterfactualTallyLines(data: { readonly operators: Readonly<Record<string, { readonly name?: string } | undefined>> }, tally: ReturnType<typeof counterfactualTally>, top = 15, indent = "  "): string[] {
  const name = (o: string) => data.operators[o]?.name ?? o;
  return [`${indent}${tally.off} of ${tally.total} kit hit(s) off their primary reading by more than ${100 * COUNTERFACTUAL_FIT}%; the single counterfactual readings that put them on their logged value:`, ...(tally.counts.length ? tally.counts.slice(0, top).map((c) => `${indent}  ${String(c.hits).padStart(4)}  ${c.what}  (${c.operators.map(name).join(", ")})`) : [`${indent}  none`])];
}

/**
 * `zmdlogs offsets`' closing section: each log's factor stretches (factorStretches), or that there are none; with a
 * log's records, under each stretch the three counterfactuals that fit most of its off hits (counterfactualTally).
 */
/** A hit's ratio and time as the edges view prints it. */
export interface EdgeHit {
  readonly t: number;
  readonly operator: string;
  readonly ratio: number;
}

/**
 * A factor stretch's edges (round 28, the stages report point 3: four fixtures' stageFactors took a ratio dump of each
 * hit and a hand count of the why's numbers): the last hit before it at another ratio and the first after it (the
 * stretch's `to` is that hit's ms: stageFactors' [from, to) ends there), the hits inside at another ratio, and a
 * ready stageFactors entry with a why skeleton holding the counts.
 */
export interface StretchEdges {
  readonly before?: EdgeHit;
  readonly after?: EdgeHit;
  readonly offInside: readonly EdgeHit[];
  readonly entry: { readonly from: number; readonly to: number; readonly factor: number; readonly why: string };
}

/** The ratio factorStretches reads of a hit (logged ÷ the nearest of its readings), or null. */
function stretchRatio(h: Pick<HitRecord, "value" | "predicted" | "logReading"> & Partial<Pick<HitRecord, "class" | "verdictReading">>): number | null {
  const found = h.class !== undefined && h.class !== "mismatch" ? h.verdictReading : null;
  const c = [h.predicted, h.logReading, found].filter((x): x is number => typeof x === "number" && x > 20);
  if (!c.length || h.value < 20) return null;
  return c.map((x) => h.value / x).sort((a, b) => Math.abs(Math.log(a)) - Math.abs(Math.log(b)))[0] ?? null;
}

export function stretchEdges(records: readonly (Pick<HitRecord, "t" | "operator" | "value" | "predicted" | "logReading"> & Partial<Pick<HitRecord, "class" | "verdictReading">>)[], st: FactorStretch): StretchEdges {
  const rs = [...records].sort((a, b) => a.t - b.t).flatMap((h) => {
    const r = stretchRatio(h);
    return r === null ? [] : [{ t: h.t, operator: h.operator, ratio: r }];
  });
  const at = (x: EdgeHit) => Math.abs(x.ratio / st.factor - 1) <= FACTOR_STRETCH.tol;
  const before = rs.filter((x) => x.t < st.from && !at(x)).at(-1);
  const after = rs.find((x) => x.t > st.to && !at(x));
  const offInside = rs.filter((x) => x.t >= st.from && x.t <= st.to && !at(x));
  const to = after?.t ?? st.to + 1;
  const ops = st.operators.length;
  const why = `${st.at} of ${st.inside} hits from ${st.from / 1000} s to ${(st.to / 1000).toFixed(3)} s, ${ops} operators, at ×${st.factor.toFixed(4)} (logged ÷ reading); ${offInside.length} inside at another ratio; the hit before at ×${before ? before.ratio.toFixed(3) : "-"} (${before ? before.t / 1000 : "-"} s), the first after at ×${after ? after.ratio.toFixed(3) : "-"} (${after ? after.t / 1000 : "-"} s). <the stage's text or phase: efsim gamedata enemy>`;
  return { ...(before ? { before } : {}), ...(after ? { after } : {}), offInside, entry: { from: st.from, to, factor: Math.round(st.factor * 1e4) / 1e4, why } };
}

export function factorStretchLines(data: { readonly operators: Readonly<Record<string, { readonly name?: string } | undefined>> }, logs: readonly { readonly short: string; readonly stretches: readonly FactorStretch[]; readonly records?: readonly HitRecord[] }[], opts: { readonly edges?: boolean } = {}): string[] {
  const name = (o: string) => data.operators[o]?.name ?? o;
  const rows = logs.flatMap((l) =>
    l.stretches.flatMap((st) => {
      const line = `  ${l.short.padEnd(5)} ${(st.from / 1000).toFixed(2)}–${(st.to / 1000).toFixed(2)} s  ×${st.factor.toFixed(4)}  ${st.at} of ${st.inside} hits at it  ${st.operators.map(name).join(", ")}`;
      if (!l.records) return [line];
      const t = counterfactualTally(l.records, { from: st.from, to: st.to });
      const best = t.counts.slice(0, 3).map((c) => `${c.what} ${c.hits}`);
      const out = [line, `        explains most of its ${t.off} off hit(s): ${best.length ? best.join("; ") : "no single counterfactual"} (zmdlogs counterfactuals ${l.short} --from ${(st.from / 1000).toFixed(2)} --to ${(st.to / 1000).toFixed(2)})`];
      if (opts.edges) {
        const e = stretchEdges(l.records, st);
        const hit = (x: EdgeHit | undefined) => (x ? `${(x.t / 1000).toFixed(3)} s ${name(x.operator)} ×${x.ratio.toFixed(3)}` : "none");
        out.push(
          `        edges: the hit before at another ratio ${hit(e.before)}; the first after ${hit(e.after)}`,
          `        inside at another ratio (${e.offInside.length}): ${e.offInside.slice(0, 8).map((x) => hit(x)).join("; ") || "none"}${e.offInside.length > 8 ? "; …" : ""}`,
          `        stageFactors entry (rewriteFixture): ${JSON.stringify(e.entry)}`,
        );
      }
      return out;
    }),
  );
  return [
    "",
    `Fight-wide factors not in the fixtures (every operator's hits at one ratio, ≥ ${FACTOR_STRETCH.min} hits from two operators within ${100 * FACTOR_STRETCH.tol}%: a stage's shield or phase factor is the fixture's stageFactors, with this as its evidence: docs/design/data.md):`,
    ...(rows.length ? rows : ["  none"]),
  ];
}

/** A row of the offsets view: a log (its short id), its fixture and an operator's offset there. */
export interface OffsetRow {
  readonly short: string;
  readonly fx: LogFixture;
  readonly offset: OperatorOffset;
  /** For a candidate: the build inputs whose ATK gives its median (logcheck.ts offsetExplanations: a weapon level, nodes). */
  readonly fits?: readonly string[];
}

/**
 * `efsim zmdlogs offsets`: every (log, operator) with at least OFFSET_SCREEN.minHits counted hits, the candidates
 * first (`*`: a tight median off by OFFSET_SCREEN's share and damage, by mismatches), then by |median − 1| × tightness; `top` rows (0: every one). Each says
 * what accounts for it (a buildOverride, an OFFSETS_EXPLAINED entry) or that fit-build is the next step, and when most
 * of a log's operators are off together (a team-wide factor: a food, the stage).
 */
export function offsetsView(data: { readonly operators: Readonly<Record<string, { readonly name?: string } | undefined>> } & Partial<Pick<GameData, "weapons" | "skills" | "kits">>, rows: readonly OffsetRow[], opts: { readonly top?: number; readonly operators?: readonly string[] } = {}): string {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const pct = (x: number) => `${x >= 1 ? "+" : ""}${(100 * (x - 1)).toFixed(1)}%`;
  const shown = rows.filter((r) => r.offset.n >= OFFSET_SCREEN.minHits && (!opts.operators?.length || opts.operators.includes(r.offset.operator)));
  // Candidates by the hits they cost (round 20: a 2% offset on a tight row costs as many as a 20% one), then by size.
  const score = (o: OperatorOffset) => (isOffsetCandidate(o) ? 10 + (o.mismatched ?? 0) / 1e4 : 0) + Math.abs(o.median - 1) * o.tight;
  const sorted = [...shown].sort((a, b) => score(b.offset) - score(a.offset) || a.short.localeCompare(b.short));
  const top = opts.top ?? 25;
  const teamOff = (short: string) => {
    const of = rows.filter((r) => r.short === short && r.offset.n >= OFFSET_SCREEN.minHits);
    const off = of.filter((r) => Math.abs(r.offset.median - 1) >= OFFSET_SCREEN.minOff && r.offset.tight >= OFFSET_SCREEN.minTight / 2);
    // Round 28 (the 1.7 builds report point 1 (c): 9d9b's four operators off were a team buff listed at another skill
    // level, on `differences`' first line): the listing first, then a food or the stage.
    return of.length >= 2 && off.length >= Math.max(2, Math.ceil((of.length * 3) / 4)) ? ` (${off.length} of ${of.length} operators off: a team-wide factor? first zmdlogs differences ${short} (a listed buff at another value: a team buff's level), then a food, the stage)` : "";
  };
  const out = [
    `Build offsets: per log and operator, the median of logged ÷ the primary reading over non-crit kit hits with a reading (n), and the share within ${100 * OFFSET_SCREEN.tight}% of it (tight); log: the same under the log's reading; mism: the counted hits that are mismatches. * a fit-build candidate (n ≥ ${OFFSET_SCREEN.minHits}, off ≥ ${100 * OFFSET_SCREEN.minOff}% and ≥ ${OFFSET_SCREEN.minDamage} on its median hit, tight ≥ ${100 * OFFSET_SCREEN.minTight}%; candidates by mism first): one factor on every hit (a food, a node, a weapon level); a loose median is timing or a stage.`,
    "  id    operator                    n   median   tight     log  mism",
  ];
  const lines = top > 0 ? sorted.slice(0, top) : sorted;
  for (const r of lines) {
    const o = r.offset;
    const cand = isOffsetCandidate(o);
    const account = offsetAccount(r.fx, o.operator);
    const fits = r.fits?.length ? ` (its ATK fits ${r.fits.join(" or ")})` : "";
    const note = cand
      ? account?.kind === "override"
        ? "  buildOverrides set (fit-build again?)"
        : account?.kind === "open"
          ? `  open (the fixture's openOffsets): ${account.why}`
          : account?.kind === "explained"
            ? `  explained: ${account.why}`
            : `  → zmdlogs fit-build ${r.short} --operator ${o.operator}${fits}`
      : account?.kind === "override"
        ? "  (buildOverrides set)"
        : "";
    out.push(`${cand ? "*" : " "} ${r.short.padEnd(5)} ${name(o.operator).slice(0, 24).padEnd(24)} ${String(o.n).padStart(4)}  ${pct(o.median).padStart(7)}  ${`${(100 * o.tight).toFixed(0)}%`.padStart(5)}  ${o.logMedian !== undefined ? pct(o.logMedian).padStart(7) : "      -"}  ${o.mismatched !== undefined ? String(o.mismatched).padStart(4) : "   -"}${note}${cand ? teamOff(r.short) : ""}`);
  }
  if (top > 0 && sorted.length > top) out.push(`  … ${sorted.length - top} more (--top 0 for every row)`);
  const cands = shown.filter((r) => isOffsetCandidate(r.offset));
  const open = cands.filter((r) => offsetAccount(r.fx, r.offset.operator) === null);
  out.push("", `${cands.length} candidate(s) over ${new Set(rows.map((r) => r.short)).size} logs, ${open.length} with nothing accounting for them (tests/slow/ fails on those: fit-build, then a buildOverrides entry, or the fixture's openOffsets with why; each below). Hold-outs: never screened.`);
  if (open.length) out.push(...openOffsetHints(open.map((r) => ({ file: r.short, operator: r.offset.operator, median: r.offset.median }))));
  // The weapon buffs whose listed value names another skill level (with the game data: the CLI's view and the import's screen).
  const { weapons, skills, kits } = data;
  if (weapons && skills && kits) {
    const operators = data.operators as GameData["operators"];
    const logs = [...new Map(rows.map((r) => [r.short, r.fx])).entries()].map(([short, fx]) => ({ short, found: listedSkillLevels({ weapons, skills, kits, operators }, fx).filter((f) => !opts.operators?.length || opts.operators.includes(f.operator)) }));
    out.push(...listedSkillLevelLines(data, logs));
  }
  return out.join("\n");
}

/** How a candidate the round doesn't fit is recorded (the screen's footer, `zmdlogs import`'s). */
export const OPEN_OFFSETS_HINT = 'a fixture field `"openOffsets": [{ "operator": "<id>", "why": "<the evidence>" }]` (schemas/log-fixture.schema.json; rewriteFixture for a script)';

/** Per open candidate, the line to act on: fit-build, or an openOffsets entry (round 27, the 1.7 log refresh report point 1). */
export function openOffsetHints(open: readonly { readonly file: string; readonly operator: string; readonly median: number }[]): string[] {
  return open.map((o) => `  open: ${o.file} ${o.operator} ×${o.median.toFixed(4)}: zmdlogs fit-build ${o.file} --operator ${o.operator}, then buildOverrides; or left open: ${OPEN_OFFSETS_HINT}`);
}

/** A weapon's or an operator skill's kit buff whose listed value is another level's of its skill than the build's (listedSkillLevels). */
export interface ListedSkillLevel {
  readonly operator: string;
  /** The weapon, for a weapon kit buff; absent for one of the operator's own skills (`group`). */
  readonly weapon?: string;
  /** The weapon skill (1–3) whose blackboard key the kit buff's modifier reads (0 for an operator skill). */
  readonly skill: number;
  /** For an operator kit buff: the skill group whose level the build gives it (basic, battle, combo, ultimate) and the skill. */
  readonly group?: SkillType;
  readonly skillId?: string;
  readonly buff: string;
  readonly key: string;
  readonly value: number;
  /** The build's level of that skill (overrides applied) and the levels whose value the listing has. */
  readonly level: number;
  readonly fits: readonly number[];
}

/**
 * The weapons whose listed team or self buff values name a skill level other than the build's (round 28, the 1.7
 * builds branch: 9d9b's Arclight exported with skill 3 at 7, his OBJ Edge of Lightness listed at 0.084 a layer, level
 * 9's dmg_up; every teammate's hits ×1.004–1.034 until fitted, which fit-build can't see: it scores the wielder's panel,
 * not a kit buff's value). Per weapon kit buff with a logged name and a modifier whose value is one blackboard key of
 * one of the weapon's skills: the values the log lists for it from the wearer, against the key at the build's level
 * (a listed value that is the build's value times 1–5 layers fits), and the levels whose value it is otherwise.
 * Values a formula makes (a key times a count, a sum) aren't read: only a plain key's.
 */
export function listedSkillLevels(data: Pick<GameData, "weapons" | "skills" | "kits"> & Partial<Pick<GameData, "operators">>, fx: LogFixture): ListedSkillLevel[] {
  const near = (a: number, b: number) => Math.abs(a - b) <= 1e-4 * Math.max(1, Math.abs(b));
  const out: ListedSkillLevel[] = [];
  /** The values the log lists for a game buff from an operator (the wearer or caster). */
  const listedOf = (gameBuff: string, operator: string) => {
    const listed = new Set<number>();
    for (const h of fx.hits) for (const e of h.effects) if (e.buff === gameBuff && (e.source === undefined || e.source === null || e.source === operator)) listed.add(e.value);
    return listed;
  };
  // Round 28 (the 1.7 builds report point 1 (a)): an operator's own skill buffs the same way, a skill of one of her
  // groups at the build's level of that group (a roster entry's level the export got wrong shows as here).
  for (const b of fx.team) {
    const op = data.operators?.[b.operator];
    const kit = data.kits.operators[b.operator];
    if (!op || !kit) continue;
    for (const buff of kit.buffs) {
      if (!buff.gameBuff) continue;
      const skillId = kit.triggers.find((t) => t.do.some((a) => a.kind === "buff" && a.buff === buff.id))?.skill;
      const group = skillId ? op.skillGroups[skillId] : undefined;
      if (!skillId || !group) continue;
      const levels = data.skills[skillId]?.levels ?? [];
      const level = b.skillLevels[group];
      const keys = [...new Set(buff.modifiers.flatMap((m) => (typeof m.value === "string" ? [m.value] : [])))];
      const listed = listedOf(buff.gameBuff, b.operator);
      for (const key of keys)
        for (const value of listed) {
          const mine = levels.find((x) => x.level === level)?.blackboard[key];
          if (mine === undefined || [1, 2, 3, 4, 5].some((n) => near(value, n * mine))) continue;
          const fits = levels.filter((x) => x.blackboard[key] !== undefined && near(value, x.blackboard[key] as number)).map((x) => x.level);
          if (fits.length) out.push({ operator: b.operator, skill: 0, group, skillId, buff: buff.gameBuff, key, value, level, fits });
        }
    }
  }
  for (const b of fx.team) {
    const w = b.weapon;
    const kit = w ? data.kits.equipment[w.id] : undefined;
    const skills = w ? (data.weapons[w.id]?.skills ?? []) : [];
    if (!w || !kit) continue;
    for (const buff of kit.buffs) {
      if (!buff.gameBuff) continue;
      // The buff's skill: the trigger that makes it names it (KitTrigger.skill).
      const skill = kit.triggers.find((t) => t.do.some((a) => a.kind === "buff" && a.buff === buff.id))?.skill;
      const index = skill ? skills.indexOf(skill) : -1;
      if (index < 0) continue;
      const levels = data.skills[skill as string]?.levels ?? [];
      const level = w.skillLevels[index] as number;
      const keys = [...new Set(buff.modifiers.flatMap((m) => (typeof m.value === "string" ? [m.value] : [])))];
      const listed = listedOf(buff.gameBuff, b.operator);
      for (const key of keys)
        for (const value of listed) {
          const at = (l: number) => levels.find((x) => x.level === l)?.blackboard[key];
          const mine = at(level);
          if (mine === undefined || [1, 2, 3, 4, 5].some((n) => near(value, n * mine))) continue;
          const fits = levels.filter((x) => x.blackboard[key] !== undefined && near(value, x.blackboard[key] as number)).map((x) => x.level);
          if (fits.length) out.push({ operator: b.operator, weapon: w.id, skill: index + 1, buff: buff.gameBuff, key, value, level, fits });
        }
    }
  }
  return out;
}

/** listedSkillLevels as the offsets view's lines (none: no line). */
export function listedSkillLevelLines(data: { readonly operators: Readonly<Record<string, { readonly name?: string } | undefined>> }, logs: readonly { readonly short: string; readonly found: readonly ListedSkillLevel[] }[]): string[] {
  const rows = logs.flatMap((l) =>
    l.found.map((f) =>
      f.weapon !== undefined
        ? `  ${l.short.padEnd(5)} ${(data.operators[f.operator]?.name ?? f.operator).slice(0, 24).padEnd(24)} ${f.weapon} skill ${f.skill} at ${f.level}: ${f.buff} listed at ${f.value}, its ${f.key} at level ${f.fits.join(" or ")} → a buildOverrides entry (weapon skillLevels) with this as its evidence`
        : `  ${l.short.padEnd(5)} ${(data.operators[f.operator]?.name ?? f.operator).slice(0, 24).padEnd(24)} ${f.group} skills (${f.skillId}) at ${f.level}: ${f.buff} listed at ${f.value}, its ${f.key} at level ${f.fits.join(" or ")} → fit-build ${l.short} --operator ${f.operator} --skill-levels, then a buildOverrides entry (skillLevels)`,
    ),
  );
  return rows.length ? ["", "Weapon and skill buffs listed at another level of their skill than the build's (fit-build scores the wielder's panel only, skill levels with --skill-levels):", ...rows] : [];
}

/** The candidates of a log that nothing accounts for (offsetAccount: no buildOverride, openOffsets or OFFSETS_EXPLAINED entry). */
export function unexplainedOffsets(fx: LogFixture, offsets: readonly OperatorOffset[]): OperatorOffset[] {
  return offsets.filter((o) => isOffsetCandidate(o) && offsetAccount(fx, o.operator) === null);
}
