// The lean core against the engine over more than tests/lean-comparison.test.ts plays: seeds, and the state every 10 s
// (`node scripts/lean.ts match` for more). The team's other builds are lean-builds.test.ts's.
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import { ComparedFight } from "@efsim/lean";
import { TEAM, readFight } from "../../scripts/lean.ts";

const EVERY_10_SECONDS = Array.from({ length: 29 }, (_, i) => (i + 1) * 300);

describe("the lean core against the engine", () => {
  it.each([TEAM, `${TEAM}-zero`])("plays %s as the engine does with other seeds", (team) => {
    const { data, scenario, list } = readFight(team);
    const fight = new ComparedFight(data, scenario, list);
    const seeds = Array.from({ length: 8 }, (_, i) => 2001 + i);
    expect(seeds.flatMap((seed) => fight.compare(seed).problems)).toEqual([]);
    expect(fight.compareAt(2001, EVERY_10_SECONDS)).toEqual([]);
  });
});
