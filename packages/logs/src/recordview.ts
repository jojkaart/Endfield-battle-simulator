// `efsim zmdlogs record <fixture>`: a recording buff's bursts (Si's Artful Intent: KitBuff.records), the log's record
// against the replay's, hit by hit (round 25, the same-ms report point 3: whether c3c7's 62.07 s record held the log's
// window took summing the replay's landings by hand in a scratch script; scripts/probes/same-ms/inksoul.ts gave the
// hitters' sums only). Per burst: the logged value, the log's reading nearest it (recordedburst.ts recordedBurst: its
// window's end and lag) and the replay's landing; per hitter, the log's record and the replay's run (replayRecordRun:
// the run of its landings whose total gives the landing's damage); then each logged hit of the log's window with the
// damage of its landing in the replay's run (ratio logged ÷ replay), or why it isn't in the run, and each landing of the
// run no logged hit of the window stands for (replay-only: a buff the replay put on it, a hit the log doesn't have).

import { effectiveKit, FPS, kitHitEntries, parseReactionEvent, type GameData, type LandedHit } from "@efsim/engine";
import { checkLog, engineHits, engineReport, logBuffReplay } from "./logcheck.ts";
import { shortId } from "./logs.ts";
import { landingsOf } from "./decisionsview.ts";
import { teamPanels } from "./logeffects.ts";
import { isRecordedBurst, recordedBurst, replayRecordRun } from "./recordedburst.ts";
import type { LogFixture, LogHit } from "./zmdlogs.ts";
import { fixtureData } from "./fixturedata.ts";

const s = (ms: number) => (ms / 1000).toFixed(2);

/**
 * One recorded burst as a row (round 42, the round-41-si-record report point 1: "is the record rule right everywhere"
 * took a scratch script matching each burst's logged hit by operator and ms, and a shell loop parsing `record`'s
 * prose). The logged burst (ms, value: uncapped where the log has it), the log's record nearest it (recordedburst.ts
 * recordedBurst: its value, window and lag, hits counted; or why it is unknown; null: no reading), the replay's landing
 * of that very logged hit (replay.landing, not a hit at the same ms: ms, LandedHit.exact), the value the fight's
 * totals count for it (TotalsComparison.recordedValues: its record's landings at the check's values) and dt, the
 * landing's ms less the logged one. What a burst's value is stays recordedburst.ts' and the totals'; this only reads.
 */
export interface RecordRow {
  /** The fixture's short id (shortId). */
  readonly fixture: string;
  readonly t: number;
  readonly operator: string;
  readonly event: string;
  readonly logged: number;
  readonly record: { readonly value: number; readonly from: number; readonly last: number; readonly lag: number; readonly hits: number } | { readonly unknown: string } | null;
  readonly landing: { readonly t: number; readonly value: number } | null;
  readonly counted: number | null;
  readonly dt: number | null;
}

/** Whether a log's team has a recording buff's burst in its kits (KitBuff.records' hits: recordedburst.ts isRecordedBurst), without a replay. */
export function hasRecordingKit(data: GameData, fx: LogFixture): boolean {
  data = fixtureData(data, fx);
  return fx.team.some((b) => {
    const kit = effectiveKit(data, b);
    return kit ? kitHitEntries(kit).some((e) => isRecordedBurst(e.hit)) : false;
  });
}

/** Every recorded burst of a log as rows (RecordRow), in the log's order per recording operator; `from` / `to` as recordView's. */
export function recordRows(data: GameData, fx: LogFixture, opts: { readonly assume?: Readonly<Record<string, string>>; readonly from?: number; readonly to?: number } = {}): RecordRow[] {
  data = fixtureData(data, fx);
  const bursts = fx.team.flatMap((b) => {
    const kit = effectiveKit(data, b);
    const events = new Set(kit ? kitHitEntries(kit).filter((e) => isRecordedBurst(e.hit)).flatMap((e) => e.hit.events) : []);
    return fx.hits.filter((h) => h.operator === b.operator && events.has(h.event) && (opts.from === undefined || h.t >= opts.from) && (opts.to === undefined || h.t <= opts.to));
  });
  if (!bursts.length) return [];
  const assume = opts.assume ?? {};
  const run = Object.keys(assume).length ? logBuffReplay(data, fx, undefined, { assume }) : logBuffReplay(data, fx);
  const { replay } = run;
  const byHit = engineHits(data, fx, run);
  const values = engineReport(data, fx, run, byHit, checkLog(data, fx, { replay: run, engineHits: byHit })).totals.recordedValues;
  const team = teamPanels(data, fx);
  const id = shortId(fx.id);
  return bursts.flatMap((h): RecordRow[] => {
    const member = team.at(h.operator, h.t);
    if (!member) return [];
    const logged = h.uncapped ?? h.value;
    const burst = recordedBurst(data, fx, member, h);
    const l = replay.landing(h);
    const landing = "unknown" in l ? null : (l as LandedHit);
    const landingMs = landing ? Math.round((landing.frame * 1000) / FPS) : null;
    const reading = "unknown" in burst ? undefined : [...burst.readings].sort((x, y) => Math.abs(x.predicted - logged) - Math.abs(y.predicted - logged))[0];
    const counted = values.find((v) => v.operator === h.operator && v.t === h.t)?.counted;
    return [
      {
        fixture: id,
        t: h.t,
        operator: h.operator,
        event: h.event,
        logged,
        record: "unknown" in burst ? { unknown: burst.unknown } : reading ? { value: reading.predicted, from: burst.start.t, last: reading.last, lag: reading.lag, hits: reading.counted } : null,
        landing: landing && landingMs !== null ? { t: landingMs, value: Math.round(landing.exact) } : null,
        counted: counted === undefined ? null : Math.round(counted),
        dt: landingMs === null ? null : landingMs - h.t,
      },
    ];
  });
}

/** recordRows' rows as `zmdlogs record --summary` prints them: a line each, then the counts. */
export function recordSummaryLines(data: GameData, rows: readonly RecordRow[]): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const n = (x: number) => Math.round(x).toLocaleString("en-US");
  const pct = (a: number, b: number) => `${a >= b ? "+" : ""}${((100 * (a - b)) / b).toFixed(1)}%`;
  const lines = rows.map((r) => {
    const rec = r.record === null ? "no reading" : "unknown" in r.record ? `unknown (${r.record.unknown})` : `${n(r.record.value)} (${s(r.record.from)}–${s(r.record.last)} s, ${r.record.lag} ms before, ${r.record.hits} hits)`;
    const land = r.landing ? `${n(r.landing.value)} at ${s(r.landing.t)} s (dt ${r.dt !== null && r.dt >= 0 ? "+" : ""}${r.dt} ms)` : "no landing";
    const counted = r.counted === null ? "none" : `${n(r.counted)}${r.logged ? ` (${pct(r.counted, r.logged)})` : ""}`;
    return `  ${r.fixture} ${s(r.t).padStart(7)} s ${name(r.operator)}: logged ${n(r.logged)}; the log's record ${rec}; the replay's landing ${land}; totals ${counted}`;
  });
  const off = rows.filter((r) => r.counted !== null && r.logged && Math.abs(r.counted / r.logged - 1) > 0.01).length;
  return [
    `Recorded bursts (${rows.length} in ${new Set(rows.map((r) => r.fixture)).size} log(s)): the logged value, the log's record nearest it (its window, lag, hits), the replay's landing of that logged hit (dt: its ms − the logged ms), the totals' counted value (± the logged):`,
    ...lines,
    `${off} of ${rows.filter((r) => r.counted !== null).length} counted bursts off the logged value by more than 1%; ${rows.filter((r) => r.landing === null).length} without a landing; ${rows.filter((r) => r.record !== null && "unknown" in r.record).length} with the log's record unknown`,
  ];
}

/** The lines of `zmdlogs record` for one log (`from` / `to`: only the bursts logged in that window, ms). */
export function recordView(data: GameData, fx: LogFixture, opts: { readonly assume?: Readonly<Record<string, string>>; readonly from?: number; readonly to?: number } = {}): string {
  data = fixtureData(data, fx);
  const name = (op: string) => data.operators[op]?.name ?? op;
  const { replay } = logBuffReplay(data, fx, Object.keys(opts.assume ?? {}).length ? { assume: opts.assume ?? {} } : undefined);
  const team = teamPanels(data, fx);
  const { byLanding } = landingsOf(replay, fx);
  const out: string[] = [];
  for (const b of fx.team) {
    const kit = effectiveKit(data, b);
    const events = new Set(kit ? kitHitEntries(kit).filter((e) => isRecordedBurst(e.hit)).flatMap((e) => e.hit.events) : []);
    if (!events.size) continue;
    for (const h of fx.hits) {
      if (h.operator !== b.operator || !events.has(h.event) || (opts.from !== undefined && h.t < opts.from) || (opts.to !== undefined && h.t > opts.to)) continue;
      const member = team.at(b.operator, h.t);
      if (!member) continue;
      const logged = h.uncapped ?? h.value;
      const burst = recordedBurst(data, fx, member, h);
      const l = replay.landing(h);
      const landing = "unknown" in l ? null : (l as LandedHit);
      if ("unknown" in burst) {
        out.push(`${s(h.t)} s ${name(h.operator)} ${h.event} logged ${logged}, the replay's ${landing ? Math.round(landing.exact) : "no landing"}: the log's record unknown (${burst.unknown})`);
        continue;
      }
      const reading = [...burst.readings].sort((x, y) => Math.abs(x.predicted - logged) - Math.abs(y.predicted - logged))[0];
      const start = replay.landing(burst.start);
      const run = landing && !("unknown" in start) ? replayRecordRun(replay.hits, landing, burst.rate, (start as LandedHit).frame) : null;
      out.push(
        `${s(h.t)} s ${name(h.operator)} ${h.event} logged ${logged}; the log's record ${reading ? `${reading.predicted} (its window ${s(burst.start.t)}–${s(reading.last)} s, ${reading.lag} ms before the burst, ${reading.counted} hits)` : "no reading"}; the replay's landing ${landing ? `${Math.round(landing.exact)} at ${s((landing.frame * 1000) / FPS)} s` : "none"} (rate ${burst.rate}, ${burst.buff})`,
      );
      if (!reading) continue;
      const ops = [...new Set([...Object.keys(reading.byOperator), ...Object.keys(run?.byOperator ?? {})])];
      out.push(`  by hitter: ${ops.map((op) => `${name(op)} log ${Math.round(reading.byOperator[op] ?? 0)} replay ${run ? Math.round(run.byOperator[op] ?? 0) : "?"}`).join("; ")}`);
      if (!run) {
        out.push(`  the replay's record: no run of its landings gives its landing's damage (replayRecordRun)`);
        continue;
      }
      const inRun = new Set(run.landings);
      const window = fx.hits.filter((x) => x.t >= burst.start.t && x.t <= reading.last && !events.has(x.event) && !(reading.withoutEarly && x.t === burst.start.t && fx.hits.indexOf(x) < fx.hits.indexOf(burst.start)));
      const landingOf = (x: LogHit) => {
        const y = parseReactionEvent(x.event) ? replay.statusLanding(x) : replay.landing(x);
        return "unknown" in y ? null : (y as LandedHit);
      };
      out.push(`  the log's window, hit by hit (logged | its landing in the replay's record | logged ÷ replay):`);
      for (const x of window) {
        const y = landingOf(x);
        const v = x.uncapped ?? x.value;
        const where = !y ? "no landing" : !inRun.has(y) ? `landing at ${s((y.frame * 1000) / FPS)} s outside the replay's record` : `${Math.round(y.exact)}  ×${(v / y.exact).toFixed(3)}`;
        out.push(`    ${s(x.t)} ${name(x.operator).padEnd(14)} ${x.event.padEnd(40)} ${String(v).padStart(7)} | ${where}`);
      }
      const windowSet = new Set(window);
      const extra = run.landings.filter((y) => {
        const x = byLanding.get(y);
        return !x || !windowSet.has(x);
      });
      out.push(`  the replay's record's landings no logged hit of the window stands for: ${extra.length ? "" : "none"}`);
      for (const y of extra) {
        const x = byLanding.get(y);
        out.push(`    ${s((y.frame * 1000) / FPS)} ${name(y.operator).padEnd(14)} ${`${y.skillId}/${y.hitId}`.padEnd(40)} ${String(Math.round(y.exact)).padStart(7)} | ${x ? `the logged hit at ${s(x.t)} s (outside the log's window)` : "replay-only"}`);
      }
    }
  }
  return out.length ? out.join("\n") : "No recording buff's burst in this log (KitBuff.records: Si's Artful Intent)";
}
