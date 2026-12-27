// The guided-search A/B probe's lists and table (scripts/probes/planning/guided-ab.ts).
// scans: scripts/probes/planning/weak/
// scans: examples/
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { readScenario } from "@efsim/cli";
import { allCases, cpuBefore, endsOf, listOf, spreadLines, tableLines, withBefore } from "../scripts/probes/planning/guided-ab.ts";
import { trustLines } from "../scripts/probes/planning/slot-shortfall.ts";

const listOfPresses = (presses: number) => ({ opener: Array.from({ length: presses }, () => ({ operator: "a", cast: "battle" as const })), rules: [] });

describe("guided-ab", () => {
  it("has each weakened and each bare list beside the finished one it is made from, all of them other lists", () => {
    const data = loadGameData();
    const cases = allCases();
    const rules = (name: string) => {
      const found = cases.find((one) => one.name === name);
      return found && JSON.stringify(listOf(data, found, readScenario(`${found.scenario}.scenario.json`).team).rules);
    };
    const weak = cases.filter(({ name }) => name.endsWith(" weak")).map(({ name }) => name.slice(0, -" weak".length));
    expect(weak.length).toBeGreaterThan(3);
    for (const team of weak) expect(new Set(["", " weak", " bare"].map((kind) => rules(`${team}${kind}`))).size, team).toBe(3);
    expect(cases.every(({ name }) => rules(name) !== undefined)).toBe(true);
  });

  it("pairs each side's final lists with the first side's by seed", () => {
    const row = (name: string, side: string, final: readonly number[], cpu: number) => ({ case: name, player: "tight", side, cpu, fights: 1, kept: [], input: [100, 100], final, given: listOfPresses(6), list: listOfPresses(side === "base" ? 3 : 2) });
    const lines = tableLines([row("a", "base", [100, 110], 10), row("b", "base", [100, 100], 10), row("a", "tree", [103, 113], 2), row("b", "tree", [99, 99], 2)]);
    expect(lines[2]).toMatch(/^a, tight +5\.00 ± 5\.00 +8\.00 ± 5\.00 +2\.86 ± 0\.00 +0\.2 +3\.1 +6, 3, 2; 10, 2$/);
    expect(lines[4]).toBe("mean of 2: 0.93 ± 1.93; worst -1.00 ± 0.00; worth 1.13 ± 1.93, 0 worse by over 3% beyond the price; complexity 6.0, 3.0, 2.0; CPU 20 s against 4 s");
    const lost = (dps: number) => tableLines([row("a", "base", [100, 100], 1), row("a", "tree", [dps, dps], 1)])[3];
    expect([lost(96.9), lost(96.7)].map((line) => line?.match(/, (\d) worse by over/)?.[1])).toEqual(["0", "1"]);
  });

  it("tells how far the lucks of one search end apart, the quick searches' for themselves, and over all of them", () => {
    const row = (name: string, luck: number, dps: number, presses: number, quick?: number) => ({ case: name, player: "tight", side: "tree", luck, cpu: 10, fights: 1, kept: [], input: [100], given: listOfPresses(1), final: [dps - 10, dps + 10], list: listOfPresses(presses), ...(quick !== undefined && { quick: { cpu: 3, final: [quick], list: listOfPresses(1) } }) });
    const lines = spreadLines([row("a", 0, 98, 1, 90), row("a", 1, 102, 11, 110), row("b", 0, 100, 1), row("b", 1, 100, 1), row("b", 2, 100, 1), row("alone", 0, 100, 1)]);
    // The harder one deals 4% more for 10 points, 2% of them their price.
    expect(lines[2]).toMatch(/^a, tight, tree +2 +100 +2\.83 +1\.41 +4\.00 +10 {2}-2\.0 \(1\), 2\.0 \(11\)$/);
    expect(lines[4]).toBe("all 2: spread 1.63, of worth 0.82; two ends of one search are 0.0 apart in half of 4 pairs, over 4.0 in a tenth, at most 4.0");
    expect(lines.slice(6).join("\n")).toMatch(/^The quick searches.*\n.*\na, tight, tree +2 +100 +14\.14 .*\nall 1: spread 14\.14/);
    expect(lines.join("\n")).not.toContain("alone");
  });

  it("pairs a search with itself without the stage on trial, one that never came to it with the same", () => {
    const row = (name: string, before?: { cpu: number; final: readonly number[]; list: ReturnType<typeof listOfPresses>; kept: readonly string[] }) => ({ case: name, player: "tight", side: "tree", cpu: 10, fights: 1, kept: ["near: it"], input: [100, 100], final: [110, 110], given: listOfPresses(1), list: listOfPresses(1), ...(before && { before }) });
    const lines = tableLines(withBefore([row("a", { cpu: 8, final: [100, 100], list: listOfPresses(1), kept: [] }), row("b")]));
    expect(lines[0]).toContain("tree against before");
    expect(lines[4]).toMatch(/^mean of 2: 5\.00 .*CPU 18 s against 20 s$/);
    expect(lines).toContain("  a, tight, before: nothing");
    expect(() => withBefore([row("b")])).toThrow("on trial");
  });

  it("counts a round's CPU from the end of the one before it, in the last of the searches in a row", () => {
    const said = [["round 1: rollouts", 1], ["round 1: kept", 2], ["round 2: rollouts", 3], ["round 2: nothing", 4], ["start", 5], ["round 2: rollouts", 7], ["round 2: 9 candidates", 8], ["round 12: rollouts", 9]] as const;
    expect([cpuBefore(said, 2), cpuBefore(said, 12), cpuBefore(said, 1)]).toEqual([5, 8, 0]);
  });

  it("takes each list the rows end with once, by the team's list and the player, whatever the searches began with", () => {
    const row = (name: string, player: string, luck: number, presses: number, words: string) => ({ case: name, player, side: "tree", luck, list: { ...listOfPresses(presses), description: words } });
    const ends = endsOf([row("a", "tight", 0, 1, "one"), row("a", "tight", 1, 1, "the same in other words"), row("a from nothing", "tight", 2, 2, ""), row("a weak", "tight", 0, 1, ""), row("a", "casual", 0, 1, ""), row("a-casual", "casual", 0, 1, "")]);
    expect(ends.map(({ name, player, ends }) => [name, player, ends.map(({ whose, list }) => [whose, list.opener.length])])).toEqual([
      ["a", "tight", [["tree 0, tree 1, weak tree 0", 1], ["from nothing tree 2", 2]]],
      ["a", "casual", [["tree 0", 1]]],
      ["a-casual", "casual", [["tree 0", 1]]],
    ]);
  });
});

describe("slot-shortfall", () => {
  it("tells how far a row's gap to who is there comes out apart, and how far the rows are short of the best list known", () => {
    const row = (who: string, dps: readonly number[], known?: number) => ({ question: "q", who, incumbent: who === "old", dps, known });
    const lines = trustLines([row("old", [100, 200], 200), row("new", [110, 212], 100), row("other", [90, 180]), row("empty-slot", [50, 180]), { ...row("old", [100, 100]), question: "p" }, { ...row("new", [110, 110]), question: "p" }]);
    expect(lines.slice(1, 4).map((line) => line.replace(/ +/g, " "))).toEqual(["q, old there: 100 200; −50.0% +0.0%", "q, new 2.8% +10.0% +6.0%; +10.0% +112.0%", "q, other 0.0% −10.0% −10.0%"]);
    expect(lines.slice(7, 10)).toEqual(["q, asked again: a gap's spread is 2.0% over 2 rows", "p, asked again: a gap's spread is 0.0% over 1 rows", "Two answers are 0.0 apart in half of 3 pairs, over 4.0 in a tenth, at most 4.0"]);
    expect(lines[10]).toBe("Short of the best list known, 0 for one that is ahead: 12.5% in the mean of 4, over 5% in 1, at most 50.0%");
  });
});
