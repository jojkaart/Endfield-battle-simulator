// `zmdlogs unaided` (packages/logs/src/unaided.ts), round 69 agent B: a press its kit makes unavailable at its logged
// frame waits for the state up to its operator's next press, as an ultimate waits for energy and a combo for its window.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { unaidedRun, type UnaidedPress } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();
const ULT2 = "chr_0032_lizhiyan_ultimate_skill2";

describe("unaidedRun, an unavailable press", () => {
  it("waits for its kit's state up to the operator's next press (8915 96.13 s: Arcane's Gloompurge Arcana a strike later)", () => {
    // The check's second Cluster Strike is attack 5's at 95.37 s; the simulation's attack 5, held 0.6 s by its lock,
    // lands it after the logged press of Gloompurge Arcana at 96.13 s, which dropped the press until round 69.
    const r = unaidedRun(data, "8915", { ...devFixture("8915") });
    const ult2 = r.presses.find((p) => p.skillId === ULT2 && p.logged > 96 * 30) as UnaidedPress;
    expect(ult2.start).not.toBeNull();
    expect(ult2.start as number).toBeGreaterThan(ult2.logged);
    expect(ult2.gate).toBe("other");
    expect(ult2.words).toMatch(/^unavailable to frame \d+/);
  });
});
