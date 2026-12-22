// The lean core against the engine over more than tests/lean-comparison.test.ts plays: seeds, the state every 10 s, and
// the example team's other weapons, gear sets and controlled operators (`node scripts/lean.ts match | builds` for more).
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import { ComparedFight } from "@efsim/lean";
import { TEAM, otherBuilds, readFight, supported } from "../../scripts/lean.ts";

const EVERY_10_SECONDS = Array.from({ length: 29 }, (_, i) => (i + 1) * 300);

describe("the lean core against the engine", () => {
  it.each([TEAM, `${TEAM}-zero`])("plays %s as the engine does with other seeds", (team) => {
    const { data, scenario, list } = readFight(team);
    const fight = new ComparedFight(data, scenario, list);
    const seeds = Array.from({ length: 8 }, (_, i) => 2001 + i);
    expect(seeds.flatMap((seed) => fight.compare(seed).problems)).toEqual([]);
    expect(fight.compareAt(2001, EVERY_10_SECONDS)).toEqual([]);
  });

  it("plays the team's other builds as the engine does", () => {
    const { data, scenario, list } = readFight();
    const builds = otherBuilds(data, { ...scenario, durationFrames: 1800 }).filter((build) => supported(data, build.scenario));
    expect(builds.length).toBeGreaterThan(100);
    const ofTheMean = { name: "crit mode expected", scenario: { ...scenario, options: { ...scenario.options, crit: "expected" as const } } };
    const differ = [ofTheMean, ...builds].flatMap((build) => new ComparedFight(data, build.scenario, list).compare(1001).problems.slice(0, 1).map((problem) => `${build.name}: ${problem}`));
    expect(differ).toEqual([]);
  });
});
