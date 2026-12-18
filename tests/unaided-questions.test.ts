// The unaided view's per-press questions (round 70, agent A; the round-69 cast-locks, fire-chains, team-chains and
// census reports): the placement's marks on a press (UnaidedPress placedBy, sharedKey, split).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { placementMarks, pressPlacementWords, unaidedRun } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();

describe("placement marks", () => {
  it("marks a press whose skill the placement chose among a shared key's, or opened beside its key's running cast", () => {
    expect(placementMarks({})).toEqual({});
    const shared = placementMarks({ chosen: { rule: "window", candidates: ["a2", "a4"] } });
    expect(shared).toEqual({ placedBy: "window", sharedKey: true });
    expect(pressPlacementWords(shared)).toBe("placement: a shared key, chosen by window");
    const split = placementMarks({ notJoined: { cast: 0, skillId: "a4", elapsed: 0, span: 0, longest: 0, slot: 3, slots: 16, failed: [] } });
    expect(split).toEqual({ split: true });
    expect(pressPlacementWords(split)).toBe("placement: opened beside its key's running cast");
    expect(pressPlacementWords({})).toBe("");
  });

  it("carries them on the run's presses (b7b3: Tangtang's ultimate and battle skill share keys with their variants)", () => {
    const run = unaidedRun(data, "b7b3", { ...devFixture("b7b3") });
    const tangtang = run.presses.filter((p) => p.sharedKey);
    expect(tangtang.map((p) => p.skillId)).toContain("chr_0027_tangtang_normal_skill");
    for (const p of tangtang) expect(p.placedBy).toBeDefined();
    expect(run.presses.some((p) => !p.sharedKey && p.placedBy === undefined)).toBe(true);
  });
});
