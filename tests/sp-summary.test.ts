// `zmdlogs replay <fixture…|--all> --sp --summary` (packages/logs/src/views.ts spSummaryView; round 34, the
// round-36-stage report point 4): per fight, the TOPUP casts and the SP they lacked, and a total line.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { devFixtures, logBuffReplay, spSummaryView } from "@efsim/logs";

describe("replay --sp --summary", () => {
  it("counts each fight's TOPUP casts and their SP as the replay records them", () => {
    const data = loadGameData();
    const logs = devFixtures({ ids: ["6339"] });
    const { replay } = logBuffReplay(data, (logs[0] as (typeof logs)[number]).fx);
    const lacked = replay.spTopUps.reduce((a, x) => a + x.sp, 0);
    const lines = spSummaryView(data, logs).split("\n");
    expect(lines[1]).toBe(`  ${(logs[0] as (typeof logs)[number]).short}  ${String(replay.spTopUps.length).padStart(3)} cast(s)  ${lacked.toFixed(1).padStart(7)} SP`);
    expect(lines.at(-1)).toBe(`Over 1 fight(s): ${replay.spTopUps.length} cast(s) short in ${replay.spTopUps.length ? 1 : 0}, ${lacked.toFixed(1)} SP in all (each cast's lines: zmdlogs replay <fixture>)`);
  });
});
