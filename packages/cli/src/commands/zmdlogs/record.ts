// `efsim zmdlogs record <fixture>`: a recording buff's bursts, the log's record against the replay's, hit by hit (round
// 25, the same-ms report point 3; packages/logs/src/recordview.ts), and each burst's two values: what the fight's totals
// count (its record's landings at the check's values: stage factors, log-only buffs, a matched hit's reading) beside
// the replay landing's own (round 36 of the friction rounds, the round-38-stages report point 1: 8915's Artful Intent
// bursts read 81,675 in the replay against 39,395 logged, and `record` printed only the landing's own value).
// `--summary` / `--json` over many fixtures or `--all` (round 42, the round-41-si-record report point 1): a row per
// recorded burst (recordview.ts recordRows), development logs only (selectedFiles), the fights without a recording
// kit skipped unreplayed.

import { checkLog, engineHits, engineReport, fixtureData, hasRecordingKit, logBuffReplay, readDevFixture, readLogFixture, recordRows, recordSummaryLines, recordView, selectedFiles, type LogFixture, type RecordedValue, type RecordRow } from "@efsim/logs";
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
  efsim zmdlogs record <fixture…|--all> --summary  A line per recorded burst over the fights (development logs only;
                                          a fight without a recording kit isn't replayed): the logged value, the
                                          log's record nearest it (window, lag, hits), the replay's landing of that
                                          logged hit (its ms − the logged ms), the totals' counted value; then the
                                          counts off by more than 1%
                [--json]                  The same rows as JSON lines (recordview.ts RecordRow: fixture, t, operator,
                                          event, logged, record, landing, counted, dt; recordRows for a script)
`,
  options: {
    from: { type: "string" },
    to: { type: "string" },
    summary: { type: "boolean", default: false },
    json: { type: "boolean", default: false },
  },
  run: ({ values, args, data, assume, selection, progress }) => {
    const sec = (x: string | undefined) => (x === undefined ? undefined : Number(x) * 1000);
    const [from, to] = [sec(values.from), sec(values.to)];
    if ([from, to].some((x) => x !== undefined && !Number.isFinite(x))) throw new Error("--from / --to take seconds");
    const window = { ...(from !== undefined ? { from } : {}), ...(to !== undefined ? { to } : {}) };
    if (values.summary || values.json) {
      const files = selectedFiles(selection, "record");
      const rows: RecordRow[] = [];
      let skipped = 0;
      for (const file of files) {
        const fx = readLogFixture(file);
        // Only a fight whose team has a recording kit is replayed (recordRows would find no burst in the others).
        if (!hasRecordingKit(data(), fx)) {
          skipped++;
          continue;
        }
        rows.push(...recordRows(data(), fx, { assume, ...window }));
      }
      if (files.length > 1) progress(`zmdlogs record: ${files.length - skipped} of ${files.length} fight(s) with a recording kit replayed`);
      return values.json ? rows.map((r) => JSON.stringify(r)).join("\n") : recordSummaryLines(data(), rows).join("\n");
    }
    if (args.length !== 1 || selection.all) throw new Error("zmdlogs record takes one fixture (an id such as c3c7; --from s, --to s, --assume id=reading), or fixtures / --all with --summary or --json");
    const fx = readDevFixture(args[0] as string);
    const view = recordView(data(), fx, { assume, ...window });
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
