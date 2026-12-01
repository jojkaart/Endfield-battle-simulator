// `efsim zmdlogs record <fixture>`: a recording buff's bursts (Si's Artful Intent: KitBuff.records), the log's record
// against the replay's, hit by hit (round 25, the same-ms report point 3: whether c3c7's 62.07 s record held the log's
// window took summing the replay's landings by hand in a scratch script; scripts/probes/same-ms/inksoul.ts gave the
// hitters' sums only). Per burst: the logged value, the log's reading nearest it (recordedburst.ts recordedBurst: its
// window's end and lag) and the replay's landing; per hitter, the log's record and the replay's run (replayRecordRun:
// the run of its landings whose total gives the landing's damage); then each logged hit of the log's window with the
// damage of its landing in the replay's run (ratio logged ÷ replay), or why it isn't in the run, and each landing of the
// run no logged hit of the window stands for (replay-only: a buff the replay put on it, a hit the log doesn't have).

import { effectiveKit, FPS, kitHitEntries, parseReactionEvent, type GameData, type LandedHit } from "@efsim/engine";
import { logBuffReplay } from "./logcheck.ts";
import { landingsOf } from "./decisionsview.ts";
import { teamPanels } from "./logeffects.ts";
import { isRecordedBurst, recordedBurst, replayRecordRun } from "./recordedburst.ts";
import type { LogFixture, LogHit } from "./zmdlogs.ts";
import { fixtureData } from "./fixturedata.ts";

const s = (ms: number) => (ms / 1000).toFixed(2);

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
