// A shared key's press a cast lock held in the unaided run (round 71, the round-70-unaided-views report point 5):
// UnaidedPress.otherFits, whether another of its key's skills would have started on time from the same state, which
// `zmdlogs unaided --locks` splits the placement's roots by (unaidedlocks.ts unaidedLocks `shared`). A fight's replay
// of its own (about 15 s), apart from tests/unaided-questions.test.ts's pure lock-root tests.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { unaidedRun } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();

describe("lock roots (unaidedLocks)", () => {
  it("judges otherFits on a run's lock-held shared-key presses only (c6d8: Zhuang Fangyi's attack4 after attack3; attack2, a chain step the chain isn't at, never starts there)", () => {
    const r = unaidedRun(data, "c6d8", { ...devFixture("c6d8") });
    const judged = r.presses.filter((p) => p.otherFits !== undefined);
    expect(judged.length).toBeGreaterThan(0);
    for (const p of judged) expect([p.sharedKey, p.gate, p.own > 0]).toEqual([true, "lock", true]);
    expect(r.presses.filter((p) => p.sharedKey && p.gate === "lock" && p.own > 0 && p.start !== null).length).toBe(judged.length);
    expect(judged.find((p) => p.skillId === "chr_0030_zhuangfy_attack4")?.otherFits).toBeNull();
  });
});
