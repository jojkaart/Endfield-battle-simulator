// replayedhits.ts replayOnlyChanges: `zmdlogs hits --against`'s replay-only part (round 36, the round-38-window-element
// report point 3: 6271's two status landings moved by window-reaction printed "0 hit(s) changed").
import { describe, expect, it } from "vitest";
import { replayOnlyChanges, type ReplayOnlyLanding } from "@efsim/logs";

const at = (operator: string, key: string, frame: number, damage: number): ReplayOnlyLanding => ({ operator, key, frame, damage });

describe("replayOnlyChanges", () => {
  it("names a landing one side has alone, and a pair whose damage or frame moved, by time", () => {
    const without = [at("tt", "reaction:cryst", 3022, 44201), at("ar", "skill/1", 100, 500), at("ar", "skill/1", 200, 700)];
    const withIt = [at("lz", "reaction:burst", 3151, 18866), at("ar", "skill/1", 101, 500), at("ar", "skill/1", 200, 760)];
    expect(replayOnlyChanges(without, withIt)).toEqual([
      "6.67 s ar skill/1: 700 → 760",
      "100.73 s tt reaction:cryst: 44,201 → - (only without the reading)",
      "105.03 s lz reaction:burst: - → 18,866 (only with the reading)",
    ]);
  });

  it("pairs only within the frame bound and by operator and key", () => {
    expect(replayOnlyChanges([at("a", "k", 0, 10)], [at("a", "k", 31, 10)])).toHaveLength(2);
    expect(replayOnlyChanges([at("a", "k", 0, 10)], [at("b", "k", 0, 10)])).toHaveLength(2);
    expect(replayOnlyChanges([at("a", "k", 0, 10)], [at("a", "k", 0, 11)])).toEqual([]);
  });
});
