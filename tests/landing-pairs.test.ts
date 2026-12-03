// The replay's trigger landings paired with the logged hits they stand for (landingpairs.ts pairKitLandings): one
// order-kept assignment per operator and logged event, the most pairs and then the closest (round 37). The nearest
// landing in the logged hits' time order took a series' next landing when the game's series ran a few frames later
// than the replay's: pending/zmdlogs-00ae0a364ad4.json at 47.07 s, Arcane's INT lasers (four lasers and the final,
// seal_finisher_wisd) 0.06–0.08 s behind the replay's, left the first replay laser and the logged final one-sided.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { devFixtures, logBuffReplay, orderedPairs } from "@efsim/logs";

describe("orderedPairs", () => {
  it("pairs a series running behind the replay's in order, where the nearest-first pairing loses its last", () => {
    // The replay's lasers at frames 0, 3, 6, 9 and the final at 15; the log's each 2 frames later.
    expect(orderedPairs([2, 5, 8, 11, 17], [0, 3, 6, 9, 15], [16, 16, 16, 16, 16])).toEqual([[0, 0], [1, 1], [2, 2], [3, 3], [4, 4]]);
  });
  it("keeps the most pairs, then the least distance, each landing within its own window", () => {
    expect(orderedPairs([10], [0, 12], [16, 16])).toEqual([[0, 1]]);
    expect(orderedPairs([10, 40], [0, 12], [16, 16])).toEqual([[0, 1]]);
    expect(orderedPairs([10, 25], [0, 12], [16, 16])).toEqual([[0, 0], [1, 1]]);
    expect(orderedPairs([100], [0], [60])).toEqual([]);
    expect(orderedPairs([], [1, 2], [16, 16])).toEqual([]);
  });
});

describe("00ae's 47.07 s INT lasers", () => {
  const data = loadGameData();
  const fx = (devFixtures({ ids: ["00ae"] })[0] as { fx: Parameters<typeof logBuffReplay>[1] }).fx;
  const { replay } = logBuffReplay(data, fx);
  it("gives each of the five logged hits a landing, the final the replay's final", () => {
    const logged = fx.hits.flatMap((h, i) => (h.event === "buff_chr_0032_lizhiyan_combo_skill_seal_finisher_wisd" && h.t > 47000 && h.t < 47800 ? [{ h, i }] : []));
    expect(logged.length).toBe(5);
    const hits = logged.map(({ h }) => {
      const x = replay.landing(h);
      return x && "hitId" in x ? x.hitId : undefined;
    });
    expect(hits).toEqual(["laser", "laser", "laser", "laser", "laser_final"]);
  });
});
