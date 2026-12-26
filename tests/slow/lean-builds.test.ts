// The example team's other builds on the lean core and the engine: every weapon and gear set the compiler takes, on an
// operator of the team, the others controlled, and crit mode `expected` (`node scripts/lean.ts builds` plays them whole).
// scans: packages/lean/
import { expect, it } from "vitest";
import { ComparedFight } from "@efsim/lean";
import { census, otherBuilds, readFight, supported, type NamedBuild } from "../../scripts/lean-fights.ts";

const fight = readFight();
const { data, scenario, list } = fight;
const builds = otherBuilds(data, { ...scenario, durationFrames: 1800 }).filter((build) => supported(data, build.scenario));
const ofTheMean: NamedBuild = { name: "crit mode expected", scenario: { ...scenario, options: { ...scenario.options, crit: "expected" } } };

it("plays the team's other builds as the engine does", () => {
  const differ = [ofTheMean, ...builds].flatMap((build) => new ComparedFight(data, build.scenario, list).compare(1001).problems.slice(0, 1).map((problem) => `${build.name}: ${problem}`));
  expect(differ).toEqual([]);
});

it("has every weapon and gear set that plays among them", () => {
  const worn = new Set([scenario, ...builds.map((build) => build.scenario)].flatMap(({ team }) => team.flatMap(({ weapon, gear }) => [weapon?.id, ...gear.map((x) => data.gear[x.id]?.setId)])));
  const equipment = [...Object.values(data.weapons), ...Object.values(data.gearSets)].filter((x) => data.kits.equipment[x.id]);
  const lacks = census(fight);
  expect(equipment.filter((x) => lacks.get(x.name)?.size === 0 && !worn.has(x.id)).map((x) => x.name)).toEqual([]);
});
