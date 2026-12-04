// The totals' damage-only leave-out (packages/logs enginecheck.ts totalsLeaveOuts; round 36 of the friction rounds, the
// round-38-slow-downs report point 3): a stretch whose landings the totals leave out by their damage alone, the replay
// not reading it, so their effects (SP, statuses) stay. Its first producer: replay assumption fight-opening `damage`,
// `absent`'s totals with `there`'s replay.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { checkLog, engineHits, engineReport, fixtureData, logBuffReplay, openingAway, readLogFixture, totalsLeaveOuts } from "@efsim/logs";
import { logHitOf, syntheticFixture } from "./helpers/synthetic.ts";
import { plainBuild } from "./helpers/zmdlogs.ts";
import { ROOT } from "./logverdicts.ts";

describe("the totals' damage-only leave-out", () => {
  const SI = "chr_0036_jsspsi";
  const fx = syntheticFixture([logHitOf(SI, 4150, "x", 100), logHitOf(SI, 6000, "x", 100)], [plainBuild(SI)], { enemy: "e", level: 1 });

  it("has fight-opening `damage` leave the frames before the first logged hit out of the totals, not out of the replay", () => {
    expect(totalsLeaveOuts(fx, {})).toEqual([]);
    expect(totalsLeaveOuts(fx, { "fight-opening": "absent" })).toEqual([]);
    expect(totalsLeaveOuts(fx, { "fight-opening": "damage" })).toEqual([{ reason: "opening", from: 0, to: 120 }]);
    expect(openingAway(fx, "damage")).toBeNull();
    expect(openingAway(fx, "absent")).toEqual({ from: 0, to: 120 });
  });

  // 9d9b: Liino's opening landings before the first logged hit at 4.15 s. The replay is the same under `damage` as under
  // the default, so the simulated total moves by exactly the damage left out.
  it("moves the simulated total by the damage it leaves out, and nothing else (9d9b's opening)", () => {
    const raw = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-9d9b79c18de9.json"));
    const data = fixtureData(loadGameData(), raw);
    const totals = (assume: Record<string, string>) => {
      const replay = logBuffReplay(data, raw, undefined, { assume });
      const byHit = engineHits(data, raw, replay);
      return engineReport(data, raw, replay, byHit, checkLog(data, raw, { replay, engineHits: byHit })).totals;
    };
    const plain = totals({});
    const damage = totals({ "fight-opening": "damage" });
    expect(plain.leftOut).toEqual([]);
    const opening = damage.leftOut.find((x) => x.reason === "opening");
    expect(opening?.landings ?? 0).toBeGreaterThan(0);
    expect(plain.simulated.damage - damage.simulated.damage).toBeCloseTo(opening?.damage ?? 0, 3);
  });
});
