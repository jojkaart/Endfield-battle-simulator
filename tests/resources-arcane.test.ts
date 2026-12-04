// Round 43 (resources): Arcane's second ultimate ends Gloompurge Arcana at its cast (ultimate_skill2's FinishBuffAdvanced
// at frame 0 on the listener; in-game test 32), so her bar refills from the cast: fc63's next ultimate (82.57 s) was
// pressed at a full bar, which the replay showed at 56.6 of 100 while the window blocked her gains for its whole 10 s.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { devFixtures, fixtureData, logBuffReplay } from "@efsim/logs";
import { secondsOf } from "@efsim/engine";

const data = loadGameData();
const ARCANE = "chr_0032_lizhiyan";

describe("Arcane's energy after Gloompurge Arcana (fc63)", () => {
  it("her ultimate after the second ultimate has a full bar at the logged press", () => {
    const [log] = devFixtures({ ids: ["fc63"] });
    if (!log) throw new Error("fc63 is a development log");
    const { replay } = logBuffReplay(fixtureData(data, log.fx), log.fx);
    const ults = (replay.ultimates ?? []).filter((u) => u.operator === ARCANE);
    const after = ults.find((u) => u.skillId === `${ARCANE}_ultimate_skill` && Math.abs(secondsOf(u.frame) - 82.57) < 0.2);
    expect(after?.first).toBe(false);
    expect(after?.energy).toBeGreaterThan(99.5);
    // Her gains after the second ultimate's cast count: the combos' energy among them (hits 39.2, was 19.6).
    expect(after?.sources["hits"]).toBeGreaterThan(30);
  });
});
