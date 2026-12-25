// The lean core against the engine over more than tests/lean-comparison.test.ts plays: seeds, and the state every 10 s
// (`node scripts/lean.ts match` for more). The team's other builds are lean-builds.test.ts's.
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import { PLAYER_PROFILES, resolveRuleList, rulesScenario, type PlayerProfile } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { loadGameData } from "@efsim/data";
import { ComparedFight } from "@efsim/lean";
import { TEAM, readFight } from "../../scripts/lean-fights.ts";

const EVERY_10_SECONDS = Array.from({ length: 29 }, (_, i) => (i + 1) * 300);

describe("the lean core against the engine", () => {
  it.each([TEAM, `${TEAM}-zero`])("plays %s as the engine does with other seeds", (team) => {
    const { data, scenario, list } = readFight(team);
    const fight = new ComparedFight(data, scenario, list);
    const seeds = Array.from({ length: 8 }, (_, i) => 2001 + i);
    expect(seeds.flatMap((seed) => fight.compare(seed).problems)).toEqual([]);
    expect(fight.compareAt(2001, EVERY_10_SECONDS)).toEqual([]);
  });

  it("plays an enemy the data gives no rank as the engine does", () => {
    const { data, scenario, list } = readFight();
    const enemy = "eny_0090_wgabyss_hdg010";
    expect(data.enemies[enemy]?.rank).toBeUndefined();
    const fight = new ComparedFight(data, { ...scenario, target: { enemy, level: 90 } }, list);
    expect([1, 2].flatMap((seed) => fight.compare(seed).problems)).toEqual([]);
  });

  it.each([["akekuri-laevatain", "Akekuri", "Laevatain"], ["si-laevatain", "Si", "Laevatain"], ["yvonne-fluorite", "Fluorite", "Yvonne"]])("plays %s, whose ultimate takes control, as the engine does", (team, controlled, takes) => {
    const data = loadGameData();
    const read = readScenario(`examples/${team}.scenario.json`);
    const names = read.team.map((build) => build.operator);
    const list = resolveRuleList(data, names, {
      opener: [],
      rules: [
        ...(["ultimate", "combo"] as const).map((cast) => ({ when: cast === "combo" ? { combo: takes } : { ultimate: takes }, do: { operator: takes, cast } })),
        { when: { finalStrikes: { atLeast: 2 } }, do: { operator: controlled, cast: "battle" } },
      ],
    });
    const scenario = { ...rulesScenario(data, read), controlled: names.find((id) => data.operators[id]?.name === controlled) as string };
    const player = PLAYER_PROFILES["casual"] as PlayerProfile;
    const fight = new ComparedFight(data, scenario, list, player);
    expect([1, 2, 3].flatMap((seed) => fight.compare(seed).problems)).toEqual([]);
  });
});
