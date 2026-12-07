// scripts/probes/planning/rule-runs.ts --base (round 58, the round-57-speed report point 1): both sides of a speed
// change's sameness check in one run, each list's "all" digest side by side.
import { describe, expect, it } from "vitest";
import { allLines, compareLines, splitBase } from "../scripts/probes/planning/rule-runs.ts";

describe("rule-runs --base", () => {
  it("takes --base out of the arguments the two sides share", () => {
    expect(splitBase(["--all", "--base", "abc", "--quiet"])).toEqual({ base: "abc", own: ["--all", "--quiet"] });
    expect(splitBase(["--all"])).toEqual({ base: undefined, own: ["--all"] });
    expect(() => splitBase(["--base", "--all"])).toThrow(/takes a ref/);
  });
  it("reads each list's all line and says same or DIFFERS, with each side's CPU", () => {
    const base = allLines("x seed 1001: total 1.000, 3 presses, aaaaaaaaaaaa\nx: all 0123456789ab, cpu 2.00 s\nx zero: all 111111111111, cpu 1.00 s\ncpu 3.00 s\n");
    const tree = allLines("x: all 0123456789ab, cpu 1.00 s\nx zero: all 222222222222, cpu 0.50 s\ncpu 1.50 s\n");
    expect([...base.keys()]).toEqual(["x", "x zero"]);
    const { lines, differ } = compareLines("b", base, tree);
    expect(differ).toBe(1);
    expect(lines[0]).toBe("rule-runs at b → here: 1 list(s) DIFFER; cpu 3.00 → 1.50 s (×0.50)");
    expect(lines.slice(1)).toEqual(["  x: 0123456789ab → 0123456789ab same, cpu 2.00 → 1.00 s", "  x zero: 111111111111 → 222222222222 DIFFERS, cpu 1.00 → 0.50 s"]);
    expect(compareLines("b", base, base).lines[0]).toMatch(/every list the same/);
  });
});
