// `zmdlogs casts --gaps <operator> <fixture…|--all>` (round 32, the round-33-typhoeus report point 2): an operator's
// placed casts, each landing's lag from its own cast's first landing and from the operator's previous cast's first
// landing, per key with each anchor's spread. Rounds 3 and 29 measured Typhoeus's 5th shot's burst and hover end from
// the 5th arrow's logged ms ("0.25–0.72 s, varying": a dead end); from the 4th shot both were constant (1.47–1.63 s)
// and only the arrow's ms moved, inside its hit-stop. A log-ms grain coarser than the frames in question (a hit-stop, a
// flush) is a recurring cause, and the anchor decides whether it shows: the tighter spread names the anchor.

import { type GameData } from "@efsim/engine";
import { fixtureData } from "./fixturedata.ts";
import { placeHits, type LoggedCast } from "./logcasts.ts";
import type { DevFixture } from "./logs.ts";
import { operatorLabel, secondsText as s, shortSkill } from "./labels.ts";
import type { LogHit } from "./zmdlogs.ts";

/** One landing of a cast with its lags (ms): from its cast's first landing and from the operator's previous cast's first. */
export interface CastGap {
  readonly fixture: string;
  readonly t: number;
  /** The landing's key: its cast's group, its event and its index in the cast's landings of that event, after the previous cast's group. */
  readonly key: string;
  readonly fromOwn: number;
  /** null: the operator's first cast. */
  readonly fromPrevious: number | null;
}

/** Each landing of an operator's placed casts in one fight with its lags (castGaps' rows). */
export function castGaps(data: GameData, d: Pick<DevFixture, "short" | "fx">, operator: string): CastGap[] {
  const fd = fixtureData(data, d.fx);
  const placement = placeHits(fd, d.fx);
  const byCast = new Map<LoggedCast, LogHit[]>();
  for (const [h, p] of placement.hits) if (p.cast.operator === operator) byCast.set(p.cast, [...(byCast.get(p.cast) ?? []), h]);
  const casts = [...byCast.keys()].sort((a, b) => (byCast.get(a)?.[0]?.t ?? a.start) - (byCast.get(b)?.[0]?.t ?? b.start));
  for (const c of casts) byCast.get(c)?.sort((a, b) => a.t - b.t);
  const out: CastGap[] = [];
  // The previous cast is the operator's previous skill cast: a kit trigger's group (`trigger:<id>`) is no press.
  let prev: LoggedCast | undefined;
  for (const c of casts) {
    const hits = byCast.get(c) ?? [];
    const first = hits[0]?.t;
    if (first === undefined) continue;
    const prevFirst = prev ? byCast.get(prev)?.[0]?.t : undefined;
    const seen = new Map<string, number>();
    for (const h of hits) {
      const n = seen.get(h.event) ?? 0;
      seen.set(h.event, n + 1);
      out.push({ fixture: d.short, t: h.t, key: `${shortSkill(c.group)} ${shortSkill(h.event)} #${n}${prev ? ` after ${shortSkill(prev.group)}` : " (first cast)"}`, fromOwn: h.t - first, fromPrevious: prevFirst !== undefined ? h.t - prevFirst : null });
    }
    if (!c.group.startsWith("trigger:")) prev = c;
  }
  return out;
}

/** A sorted list's quantile (nearest rank). */
const quantile = (xs: readonly number[], q: number) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.max(0, Math.round(q * (xs.length - 1))))] as number;
/** The 10–90% spread of a lag (a player's late press is an outlier of the previous-cast anchor, not its grain). */
const spread = (xs: readonly number[]) => (xs.length ? quantile(xs, 0.9) - quantile(xs, 0.1) : 0);
const range = (xs: readonly number[]) => (xs.length ? `${s(quantile(xs, 0.1))}–${s(quantile(xs, 0.9))} (median ${s(quantile(xs, 0.5))}, all ${s(Math.min(...xs))}–${s(Math.max(...xs))})` : "-");

/** The view: per key (with at least `min` landings) each anchor's lag range and spread, the tighter marked; `verbose` each landing. */
export function castGapsView(data: GameData, logs: readonly Pick<DevFixture, "short" | "fx">[], operator: string, opts: { readonly verbose?: boolean; readonly min?: number; readonly progress?: (line: string) => void } = {}): string {
  const rows: CastGap[] = [];
  for (const d of logs) {
    if (!d.fx.team.some((b) => b.operator === operator)) continue;
    opts.progress?.(`casts --gaps ${d.short}`);
    rows.push(...castGaps(fixtureData(data, d.fx), d, operator));
  }
  const byKey = new Map<string, CastGap[]>();
  for (const r of rows) byKey.set(r.key, [...(byKey.get(r.key) ?? []), r]);
  const min = opts.min ?? 2;
  const out = [
    `${operatorLabel(data, operator)}'s placed casts over ${new Set(rows.map((r) => r.fixture)).size} fight(s): per landing key (cast, event, its index in the cast, after which skill cast: a kit trigger's group is none), the lag from its own cast's first landing and from the operator's previous cast's first landing (log ms, in s): 10–90% range, median, all, and the 10–90% spread; ← the tighter anchor where they differ by more than 0.1 s. A lag constant from the previous cast and varying from its own is the log's grain moving its own anchor (a hit-stop, a flush); a cast's first landing is 0 from its own by definition`,
  ];
  for (const [key, rs] of [...byKey].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))) {
    if (rs.length < min) continue;
    const own = rs.map((r) => r.fromOwn);
    const prev = rs.flatMap((r) => (r.fromPrevious === null ? [] : [r.fromPrevious]));
    const [so, sp] = [spread(own), prev.length === rs.length ? spread(prev) : Infinity];
    const mark = (a: number, b: number) => (a + 100 < b ? "  ←" : "");
    out.push(`  ${key}: n ${rs.length}; from its cast's first ${range(own)} (spread ${s(so)})${mark(so, sp)}; from the previous cast's first ${range(prev)}${Number.isFinite(sp) ? ` (spread ${s(sp)})` : ""}${mark(sp, so)}`);
    if (opts.verbose) for (const r of rs) out.push(`      ${r.fixture} ${s(r.t)}: ${s(r.fromOwn)} from its own, ${r.fromPrevious === null ? "-" : s(r.fromPrevious)} from the previous`);
  }
  if (out.length === 1) out.push(`  no key with ${min} landings or more`);
  return out.join("\n");
}
