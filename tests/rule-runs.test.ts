// scripts/probes/planning/rule-runs.ts --base (round 58, the round-57-speed report point 1): both sides of a speed
// change's sameness check in one run, each list's "all" digest side by side.
import { describe, expect, it } from "vitest";
import { allLine, allLines, compareLines, splitBase } from "../scripts/probes/planning/rule-runs.ts";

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
  // Round 84 (the round-78-b-rule-run-speed report point 4).
  it("tells the play's, the checks' and the guide's CPU apart, per list and on both sides", () => {
    const runs = { digest: "0123456789ab", cpu: 3, phases: { play: 1.5, check: 0.5, guide: 1 } };
    expect(allLine("x", runs)).toBe("x: all 0123456789ab, cpu 3.00 s (play 1.50, check 0.50, guide 1.00)");
    expect(allLines(allLine("x", runs)).get("x")).toEqual(runs);
    expect(allLine("x", { ...runs, cpu: 1.5, phases: { play: 1.5 } })).toBe("x: all 0123456789ab, cpu 1.50 s");
    // Round 84 (the round-81-a-buffs-per-hit report point 3): the play's CPU for each landing.
    const landed = { ...runs, landings: 5000 };
    expect(allLine("x", landed)).toBe("x: all 0123456789ab, cpu 3.00 s (play 1.50, check 0.50, guide 1.00); 5000 landings: play 300 µs each, check 100");
    expect(allLines(allLine("x", landed)).get("x")).toEqual(landed);
    // Round 84 (the round-78-b-rule-run-speed report point 1): which part of a list's run moved.
    const parts = (check: string) => ({ ...landed, digest: check === "bbbbbbbb" ? "0123456789ab" : "ba9876543210", parts: { play: "aaaaaaaa", check, guide: "cccccccc" } });
    expect(allLine("x", parts("bbbbbbbb"))).toMatch(/, check 100; parts play aaaaaaaa, check bbbbbbbb, guide cccccccc$/);
    expect(allLines(allLine("x", parts("bbbbbbbb"))).get("x")).toEqual(parts("bbbbbbbb"));
    expect(compareLines("b", allLines(allLine("x", parts("bbbbbbbb"))), allLines(allLine("x", parts("dddddddd")))).lines[1]).toContain(" DIFFERS (check alone), cpu ");
    const plain = (cpu: number) => allLines(allLine("x", { digest: "0123456789ab", cpu, phases: { play: cpu }, landings: 5000 }));
    expect(compareLines("b", plain(1.5), plain(1.2)).lines.at(-1)).toBe("  play per landing: 300 → 240 µs (×0.80; 5000 landings)");
    const tree = allLines("x: all 0123456789ab, cpu 2.00 s (play 1.50, check 0.25, guide 0.25)");
    expect(compareLines("b", allLines(allLine("x", runs)), tree).lines.at(-1)).toBe("  cpu by phase: play 1.50 → 1.50 s (×1.00), check 0.50 → 0.25 s (×0.50), guide 1.00 → 0.25 s (×0.25)");
  });
});
