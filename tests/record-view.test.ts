// Round 25 (the same-ms report point 3): `zmdlogs record` (packages/logs/src/recordview.ts), a recording buff's burst,
// the log's record against the replay's run of landings, hit by hit.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { checkLog, engineHits, engineReport, hasRecordingKit, logBuffReplay, readLogFixture, recordRows, recordSummaryLines, recordView } from "@efsim/logs";
import { ROOT } from "./logverdicts.ts";

describe("zmdlogs record", () => {
  it("prints c3c7's 62.50 s Inksoul burst: the log's record, the replay's, by hitter and hit by hit", () => {
    const v = recordView(loadGameData(), readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-c3c735dbb022.json")), { from: 62_000, to: 63_000 });
    expect(v).toMatch(/^62\.50 s Si chr_0036_jsspsi_normal_skill_inkmove_2 logged \d+; the log's record \d+ \(its window [\d.]+–[\d.]+ s/m);
    expect(v).toMatch(/^ {2}by hitter: Si log \d+ replay \d+; .*Xaihi log \d+ replay \d+/m);
    expect(v).toMatch(/^ {2}the log's window, hit by hit/m);
    expect(v).toMatch(/^ {4}41\.08 Si +chr_0036_jsspsi_normal_skill_abilityrange_1 +\d+ \| \d+ {2}×[\d.]+$/m);
    expect(v).toMatch(/^ {2}the replay's record's landings no logged hit of the window stands for:/m);
    expect(v).not.toMatch(/^6[01]\./m);
  });

  // Round 36 of the friction rounds, the round-38-stages report point 1: a recorded burst's two values, what the totals
  // count (its record's landings at the check's values) and the landing's own. 8915 (Hard 18): the record's hits under
  // the boss's ×0.5 shield, which the engine never sees, so the landing's own is about twice the counted.
  it("gives each recorded burst's totals value beside the landing's own (8915's 27.11 s burst)", () => {
    const data = loadGameData();
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-891566c224f8.json"));
    const replay = logBuffReplay(data, fx);
    const byHit = engineHits(data, fx, replay);
    const values = engineReport(data, fx, replay, byHit, checkLog(data, fx, { replay, engineHits: byHit })).totals.recordedValues;
    const first = values.find((v) => Math.abs(v.t - 27_110) < 50);
    expect(first).toBeDefined();
    expect((first?.counted ?? 0) / (first?.own ?? 1)).toBeLessThan(0.6);
  });
});

// Round 42 (the round-41-si-record report point 1): every recorded burst as a row, the logged hit's own landing.
describe("zmdlogs record --summary / --json (recordRows)", () => {
  it("gives c3c7's three bursts with the log's record, the landing of the logged hit itself and the totals' value", () => {
    const data = loadGameData();
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-c3c735dbb022.json"));
    expect(hasRecordingKit(data, fx)).toBe(true);
    const rows = recordRows(data, fx);
    expect(rows.map((r) => r.t)).toEqual([33_733, 62_504, 100_084].map((t) => expect.closeTo(t, -2)));
    const r = rows[1];
    expect(r).toMatchObject({ fixture: "c3c7", operator: "chr_0036_jsspsi", logged: 20_256, record: { value: 20_259, from: 41_084, hits: 114 } });
    expect(r?.landing?.t).toBe((r?.t ?? 0) + (r?.dt ?? NaN));
    expect(r?.counted).toBeGreaterThan(0);
    const lines = recordSummaryLines(data, rows);
    expect(lines[1]).toMatch(/^ {2}c3c7 +33\.73 s Si: logged 297,885; the log's record 297,887 \(19\.73–32\.34 s, 1397 ms before, 63 hits\); the replay's landing [\d,]+ at 33\.73 s \(dt [+-]\d+ ms\); totals [\d,]+ \([+-][\d.]+%\)$/);
    expect(lines.at(-1)).toMatch(/of 3 counted bursts off the logged value by more than 1%/);
  });
});
