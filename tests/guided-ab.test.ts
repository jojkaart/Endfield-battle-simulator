// The guided-search A/B probe's lists and table (scripts/probes/planning/guided-ab.ts).
// scans: scripts/probes/planning/weak/
// scans: examples/
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { readScenario } from "@efsim/cli";
import { allCases, listOf, tableLines } from "../scripts/probes/planning/guided-ab.ts";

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
    const listOfPresses = (presses: number) => ({ opener: Array.from({ length: presses }, () => ({ operator: "a", cast: "battle" as const })), rules: [] });
    const row = (name: string, side: string, final: readonly number[], cpu: number) => ({ case: name, player: "tight", side, cpu, fights: 1, kept: [], input: [100, 100], final, given: listOfPresses(6), list: listOfPresses(side === "base" ? 3 : 2) });
    const lines = tableLines([row("a", "base", [100, 110], 10), row("b", "base", [100, 100], 10), row("a", "tree", [103, 113], 2), row("b", "tree", [99, 99], 2)]);
    expect(lines[2]).toMatch(/^a, tight +5\.00 ± 5\.00 +8\.00 ± 5\.00 +2\.86 ± 0\.00 +0\.2 +3\.1 +6, 3, 2; 10, 2$/);
    expect(lines[4]).toBe("mean of 2: 0.93 ± 1.93; worst -1.00 ± 0.00; worth 1.13 ± 1.93, 0 worse by over 3% beyond the price; complexity 6.0, 3.0, 2.0; CPU 20 s against 4 s");
    const lost = (dps: number) => tableLines([row("a", "base", [100, 100], 1), row("a", "tree", [dps, dps], 1)])[3];
    expect([lost(96.9), lost(96.7)].map((line) => line?.match(/, (\d) worse by over/)?.[1])).toEqual(["0", "1"]);
  });
});
