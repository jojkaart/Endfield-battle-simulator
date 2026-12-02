// `efsim zmdlogs groups --operator <op> --runs` (round 27, the Typhoeus ranking report point 1): an operator's non-plain
// hits as runs in time, ranked by damage. `groups` is built around the mismatch verdict (per log, by skill event, by
// difference); an operator lead's first step ("rank the groups by hits and by damage") also needs the listing-only,
// assumed and unquantified hits (2ca3's 84 listing-only matches were Typhoeus's largest group) and where they sit. The
// Typhoeus round wrote four scratch scripts over the hit cache for it, about an hour.
//
// A run: one log's hits of the classes asked, each within RUN_GAP_MS of the one before. Its damage: Σ |logged − the
// primary reading| (the replay's own number, the one the totals count; the verdict's reading where the replay has
// none), and its share of the operator's over every run shown. A killing blow's logged value is the HP that was left:
// its uncapped value is compared, as the check does (HitRecord.graded), and the run says so (round 31, the round-32-kay
// report point 1: two of Kay's top three runs were capped kills, ranked at −75% where the uncapped hit was +7.6%).

import type { HitRecord } from "./hitexport.ts";
import { VERDICT_COUNTS, type VerdictCount } from "./logcheck.ts";
import { secondsText as s, shortSkill } from "./labels.ts";

/** Two hits of one run are at most this far apart (ms). */
export const RUN_GAP_MS = 2000;
/** The classes a run takes by default: every non-plain one with a reading. */
export const RUN_CLASSES: readonly VerdictCount[] = ["mismatch", "fallback", "assumed", "unquantified"];

/** One run of an operator's non-plain hits. */
export interface HitRun {
  readonly fixture: string;
  readonly from: number;
  readonly to: number;
  readonly hits: readonly HitRecord[];
  /** Per class, how many. */
  readonly classes: Readonly<Partial<Record<VerdictCount, number>>>;
  /** Median logged ÷ reading (null: no hit has a reading). */
  readonly ratio: number | null;
  /** Σ |logged − reading|. */
  readonly error: number;
  /** The run's skill events (short) by count. */
  readonly events: readonly (readonly [string, number])[];
  /** The log-replay differences on its hits (their `what` and side) by count. */
  readonly differences: readonly (readonly [string, number])[];
  /** Its killing blows whose logged value is capped at the HP left: the logged and the uncapped value compared. */
  readonly capped: readonly { readonly logged: number; readonly uncapped: number }[];
}

/** The number a hit is read against: the primary reading, else the verdict's. */
const readingOf = (r: HitRecord): number | null => (typeof r.predicted === "number" && r.predicted > 0 ? r.predicted : typeof r.verdictReading === "number" && r.verdictReading > 0 ? r.verdictReading : null);

/** The logged value a hit is compared by: a capped killing blow's uncapped value (HitRecord.graded), else its value. */
export const comparedValue = (r: HitRecord): number => (r.graded && r.graded.logged > r.value ? r.graded.logged : r.value);

const counted = <K extends string>(keys: readonly K[]): (readonly [K, number])[] => {
  const n = new Map<K, number>();
  for (const k of keys) n.set(k, (n.get(k) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
};

const median = (xs: readonly number[]): number | null => {
  if (!xs.length) return null;
  const v = [...xs].sort((a, b) => a - b);
  const m = v.length >> 1;
  return v.length % 2 ? (v[m] as number) : ((v[m - 1] as number) + (v[m] as number)) / 2;
};

/** The classes `--classes` names (comma-separated), checked: an unknown one is refused. */
export function runClasses(spec: string | undefined): VerdictCount[] {
  if (spec === undefined) return [...RUN_CLASSES];
  const out = spec.split(",").map((x) => x.trim()).filter(Boolean);
  for (const c of out) if (!(VERDICT_COUNTS as readonly string[]).includes(c)) throw new Error(`--classes ${c}: a verdict class is one of ${VERDICT_COUNTS.join(", ")}`);
  return out as VerdictCount[];
}

/** An operator's hits of `classes` as runs per log (hits within `gapMs` of the previous), the largest damage first. */
export function hitRuns(records: readonly HitRecord[], operator: string, classes: readonly VerdictCount[] = RUN_CLASSES, gapMs = RUN_GAP_MS): HitRun[] {
  const mine = records.filter((r) => r.operator === operator && classes.includes(r.class));
  const byFixture = new Map<string, HitRecord[]>();
  for (const r of mine) byFixture.set(r.fixture, [...(byFixture.get(r.fixture) ?? []), r]);
  const runs: HitRun[] = [];
  for (const [fixture, rs] of byFixture) {
    const sorted = [...rs].sort((a, b) => a.t - b.t);
    let cur: HitRecord[] = [];
    const close = () => {
      if (!cur.length) return;
      const withReading = cur.filter((r) => readingOf(r) !== null);
      runs.push({
        fixture,
        from: (cur[0] as HitRecord).t,
        to: (cur.at(-1) as HitRecord).t,
        hits: cur,
        classes: Object.fromEntries(counted(cur.map((r) => r.class))),
        ratio: median(withReading.map((r) => comparedValue(r) / (readingOf(r) as number))),
        error: withReading.reduce((sum, r) => sum + Math.abs(comparedValue(r) - (readingOf(r) as number)), 0),
        events: counted(cur.map((r) => shortSkill(r.event))),
        differences: counted(cur.flatMap((r) => (r.differences ?? []).map((d) => `${d.what} (${d.kind === "engine" ? "replay only" : d.kind === "log" ? "log only" : "other values"})`))),
        capped: cur.filter((r) => comparedValue(r) !== r.value).map((r) => ({ logged: r.value, uncapped: comparedValue(r) })),
      });
      cur = [];
    };
    for (const r of sorted) {
      if (cur.length && r.t - (cur.at(-1) as HitRecord).t > gapMs) close();
      cur.push(r);
    }
    close();
  }
  return runs.sort((a, b) => b.error - a.error || a.fixture.localeCompare(b.fixture) || a.from - b.from);
}

/** The runs as text: a header with the totals per class, then a row per run (`top`: how many; 0 every one). */
export function runsView(runs: readonly HitRun[], operator: string, opts: { readonly name?: string; readonly classes?: readonly VerdictCount[]; readonly top?: number; readonly fixtureLabel?: (fixture: string) => string; readonly allHits?: number } = {}): string {
  const label = opts.fixtureLabel ?? ((x: string) => x);
  const total = runs.reduce((sum, r) => sum + r.error, 0);
  const perClass = new Map<string, { hits: number; error: number }>();
  for (const r of runs)
    for (const h of r.hits) {
      const c = perClass.get(h.class) ?? { hits: 0, error: 0 };
      const reading = readingOf(h);
      perClass.set(h.class, { hits: c.hits + 1, error: c.error + (reading !== null ? Math.abs(comparedValue(h) - reading) : 0) });
    }
  const pct = (x: number) => (total > 0 ? `${((100 * x) / total).toFixed(1)}%` : "-");
  const top = opts.top ?? 25;
  const shown = top > 0 ? runs.slice(0, top) : runs;
  const hits = runs.reduce((n, r) => n + r.hits.length, 0);
  const out = [
    `${opts.name ?? operator}: ${hits} hits of ${(opts.classes ?? RUN_CLASSES).join(", ")}${opts.allHits !== undefined ? ` (of ${opts.allHits})` : ""} in ${runs.length} runs (one log's hits within ${RUN_GAP_MS / 1000} s of the one before), by damage: Σ |logged − the primary reading| (the verdict's where the replay has none; a capped killing blow's uncapped value) ${Math.round(total)}`,
    `  by class: ${[...perClass].sort((a, b) => b[1].error - a[1].error).map(([c, v]) => `${c} ${v.hits} hits ${pct(v.error)}`).join(", ") || "none"}`,
    "  log      span (s)          n  classes                          ratio   |error|  share  events; differences",
  ];
  for (const r of shown) {
    const classes = Object.entries(r.classes).map(([c, n]) => `${c} ${n}`).join(", ");
    const events = r.events.slice(0, 3).map(([e, n]) => `${e} ×${n}`).join(", ");
    const diffs = r.differences.slice(0, 3).map(([d, n]) => `${d} ×${n}`).join(", ");
    const kill = r.capped.length ? `; kill, capped: ${r.capped.map((c) => `logged ${c.logged}, uncapped ${c.uncapped}`).join("; ")}` : "";
    out.push(`  ${label(r.fixture).slice(0, 7).padEnd(7)}  ${`${s(r.from)}–${s(r.to)}`.padEnd(16)} ${String(r.hits.length).padStart(3)}  ${classes.slice(0, 31).padEnd(31)}  ${r.ratio !== null ? r.ratio.toFixed(3).padStart(6) : "     -"}  ${String(Math.round(r.error)).padStart(7)}  ${pct(r.error).padStart(5)}  ${events}${diffs ? `; ${diffs}` : ""}${kill}`);
  }
  if (shown.length < runs.length) out.push(`  … ${runs.length - shown.length} more (--top 0 for every run)`);
  return out.join("\n");
}
