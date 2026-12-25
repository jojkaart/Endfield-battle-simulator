// `zmdlogs unaided` (packages/logs/src/unaided.ts), round 69 agent B: a press its kit makes unavailable at its logged
// frame waits for the state up to its operator's next press, as an ultimate waits for energy and a combo for its window.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { unaidedRun, unavailableCounts, unavailableLines, type UnaidedPress } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();
const PLAIN = "chr_0036_jsspsi_normal_skill";

describe("unaidedRun, an unavailable press", () => {
  it("waits for its kit's state up to the operator's next press (0c14 139.67 s: Si's plain battle skill once Artful Intent has ended)", () => {
    // The simulation still has Artful Intent, whose battle skill is another one, at the logged press; until round 69 that
    // dropped the press.
    const r = unaidedRun(data, "0c14", { ...devFixture("0c14") });
    const press = r.presses.find((p) => p.skillId === PLAIN && p.logged === 4190) as UnaidedPress;
    expect(press.start).not.toBeNull();
    expect(press.start as number).toBeGreaterThan(press.logged);
    expect(press.gate).toBe("other");
    expect(press.words).toMatch(/^unavailable to frame \d+/);
    // Round 71 (the backlog-after-round-70 point 2): the failed part as a field, counted per skill over the fights.
    expect(press.unavailable).toBe("not (buffActive artful_intent)");
    const row = unavailableCounts(r.presses).find((c) => c.skillId === PLAIN);
    expect(row).toMatchObject({ operator: "chr_0036_jsspsi", part: "not (buffActive artful_intent)", dropped: 0 });
    expect(row?.held).toBeGreaterThanOrEqual(1);
    expect(unavailableLines(data, r.presses).join("\n")).toMatch(/normal_skill: not \(buffActive artful_intent\): \d+ held \(\d+\.\d\d s\)/);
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
