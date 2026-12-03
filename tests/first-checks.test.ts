// scripts/first-checks.ts: a refresh's first-checks row per development log (round 34, the round-36-refresh report
// point 3: two refreshes built their open-problems tables by scratch scripts over measure's verdicts).
import { describe, expect, it } from "vitest";
import { FIRST_CHECKS_HEAD, firstCheckRow, stageLabel } from "../scripts/first-checks.ts";

describe("scripts/first-checks.ts", () => {
  it("names a stage as the tables do", () => {
    expect(stageLabel("indie_battletower025_ex")).toBe("Tower 25");
    expect(stageLabel("indie_hard032")).toBe("Hard 32");
    expect(stageLabel("dung02_bossrush04_03")).toBe("dung02_bossrush04_03");
    expect(stageLabel(undefined)).toBe("?");
  });

  it("writes plain share, mismatches, total, per operator, the kinds and SP 5% or more off", () => {
    const entry = {
      a: { plain: 8, assumed: 1, fallback: 0, mismatch: 1, unvalued: 0, unquantified: 0, uncovered: 0 },
      b: { plain: 10, assumed: 0, fallback: 0, mismatch: 0, unvalued: 0, unquantified: 0, uncovered: 0 },
      totals: { damage: -1.7, "operator a": -8.1, "operator b": 2, "kind combo": -17.4, "kind basic": 1, "kind none": 20, "sp short": 41, "sp short casts": 4 },
    };
    expect(firstCheckRow("6271", "indie_battletower025_ex", entry, new Map([["a", "Si"]]))).toBe("| 6271 | Tower 25 | 90.0% (1) | −1.7% | Si 8/10, 1 (−8.1%); b 10/10, 0 | combo −17.4% | 41 SP over 4 cast(s) |");
    expect(FIRST_CHECKS_HEAD[0]?.split("|").length).toBe(9);
  });
});
