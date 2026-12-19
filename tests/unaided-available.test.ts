// `zmdlogs unaided` (packages/logs/src/unaided.ts), round 69 agent B: a press its kit makes unavailable at its logged
// frame waits for the state up to its operator's next press, as an ultimate waits for energy and a combo for its window.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { unaidedRun, unavailableCounts, unavailableLines, type UnaidedPress } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();
const ULT2 = "chr_0032_lizhiyan_ultimate_skill2";

describe("unaidedRun, an unavailable press", () => {
  it("waits for its kit's state up to the operator's next press (c779 24.00 s: Arcane's Gloompurge Arcana 2.4 s later)", () => {
    // The simulation reaches the state Gloompurge Arcana needs (the second Cluster Strike's buff) after its logged press
    // at 24.00 s, which dropped the press until round 69; it now starts at 26.37 s. B's first example, 8915 96.13 s (an
    // attack 5 held 0.6 s by its lock), starts on time since round 69 A's chain rule.
    const r = unaidedRun(data, "c779", { ...devFixture("c779") });
    const ult2 = r.presses.find((p) => p.skillId === ULT2 && p.logged === 24 * 30) as UnaidedPress;
    expect(ult2.start).not.toBeNull();
    expect(ult2.start as number).toBeGreaterThan(ult2.logged);
    expect(ult2.gate).toBe("other");
    expect(ult2.words).toMatch(/^unavailable to frame \d+/);
    // Round 71 (the backlog-after-round-70 point 2): the failed part as a field, counted per skill over the fights.
    expect(ult2.unavailable).toBe("buffActive gloompurge_arcana");
    const row = unavailableCounts(r.presses).find((c) => c.skillId === ULT2);
    expect(row).toMatchObject({ operator: "chr_0032_lizhiyan", part: "buffActive gloompurge_arcana", dropped: 0 });
    expect(row?.held).toBeGreaterThanOrEqual(1);
    expect(unavailableLines(data, r.presses).join("\n")).toMatch(/ultimate_skill2: buffActive gloompurge_arcana: \d+ held \(\d+\.\d\d s\)/);
    // A press another gate held carries none.
    expect(r.presses.filter((p) => p.unavailable !== undefined).every((p) => p.gate === "other")).toBe(true);
  });
});

describe("unavailableCounts", () => {
  const press = (skillId: string, part: string | undefined, start: number | null, own: number): UnaidedPress => ({ operator: "op", skillId, kind: "battle", logged: 0, start, own, ...(part !== undefined ? { unavailable: part, gate: "other" as const } : {}) });

  it("counts held (their own hold summed) and dropped presses per skill and failed part, the most first", () => {
    const rows = unavailableCounts([press("a", "buffActive x", 10, 6), press("a", "buffActive x", null, 0), press("a", "not (buffActive y)", 20, 3), press("b", "buffActive x", 5, 30), press("b", "buffActive x", 5, 30), press("b", "buffActive x", 5, 30), press("c", undefined, 4, 9)]);
    expect(rows.map((c) => [c.skillId, c.part, c.held, c.frames, c.dropped])).toEqual([
      ["b", "buffActive x", 3, 90, 0],
      ["a", "buffActive x", 1, 6, 1],
      ["a", "not (buffActive y)", 1, 3, 0],
    ]);
    expect(unavailableLines(data, [])).toEqual([]);
  });
});
