// `efsim zmdlogs record <fixture>`: a recording buff's bursts, the log's record against the replay's, hit by hit (round
// 25, the same-ms report point 3; packages/logs/src/recordview.ts), and each burst's two values: what the fight's totals
// count (its record's landings at the check's values: stage factors, log-only buffs, a matched hit's reading) beside
// the replay landing's own (round 36 of the friction rounds, the round-38-stages report point 1: 8915's Artful Intent
// bursts read 81,675 in the replay against 39,395 logged, and `record` printed only the landing's own value).

import { checkLog, engineHits, engineReport, fixtureData, logBuffReplay, readDevFixture, recordView, type LogFixture, type RecordedValue } from "@efsim/logs";
import type { GameData } from "@efsim/engine";
import { subcommand } from "./subcommand.ts";

/** The recorded bursts' values in the fight's totals (TotalsComparison.recordedValues), as `zmdlogs totals` reads them. */
function recordedValues(raw: GameData, fx: LogFixture, assume: Readonly<Record<string, string>>): readonly RecordedValue[] {
  const data = fixtureData(raw, fx);
  const replay = Object.keys(assume).length ? logBuffReplay(data, fx, undefined, { assume }) : logBuffReplay(data, fx);
  const byHit = engineHits(data, fx, replay);
  return engineReport(data, fx, replay, byHit, checkLog(data, fx, { replay, engineHits: byHit })).totals.recordedValues;
}

export default subcommand({
  name: "record",
  replaying: true,
  usage: `  efsim zmdlogs record <fixture>          A recording buff's bursts (Si's Artful Intent): the logged value, the log's
                                          record nearest it (its window and lag) and the replay's landing; by hitter
                                          the log's record and the replay's; each logged hit of the window with its
                                          landing's damage in the replay's record (logged ÷ replay), and the
                                          replay's record's landings no logged hit of the window stands for; then
                                          each burst's value in the fight's totals (its record's landings at the
                                          check's values) beside the landing's own
                [--from s] [--to s]       Only the bursts logged in this window
`,
  options: {
    from: { type: "string" },
    to: { type: "string" },
  },
  run: ({ values, args, data, assume }) => {
    if (args.length !== 1) throw new Error("zmdlogs record takes one fixture (an id such as c3c7; --from s, --to s, --assume id=reading)");
    const sec = (x: string | undefined) => (x === undefined ? undefined : Number(x) * 1000);
    const [from, to] = [sec(values.from), sec(values.to)];
    if ([from, to].some((x) => x !== undefined && !Number.isFinite(x))) throw new Error("--from / --to take seconds");
    const fx = readDevFixture(args[0] as string);
    const view = recordView(data(), fx, { assume, ...(from !== undefined ? { from } : {}), ...(to !== undefined ? { to } : {}) });
    const values2 = recordedValues(data(), fx, assume).filter((v) => (from === undefined || v.t >= from) && (to === undefined || v.t <= to));
    if (!values2.length) return view;
    const n = (x: number) => Math.round(x).toLocaleString("en-US");
    const name = (op: string) => data().operators[op]?.name ?? op;
    return [
      view,
      "",
      "Each burst in the fight's totals (enginecheck.ts fightTotals: its record's landings at the check's values, landingCheckValue) beside the replay landing's own (LandedHit.exact, the engine's values):",
      ...values2.map((v) => `  ${(v.t / 1000).toFixed(2)} s ${name(v.operator)}: totals ${n(v.counted)}, the landing's own ${n(v.own)}${v.own ? ` (×${(v.counted / v.own).toFixed(3)})` : ""}`),
    ].join("\n");
  },
});
