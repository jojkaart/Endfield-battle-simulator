// The lean core against the engine (docs/design/lean-core.md, principle 11): every example team it can play, landing by
// landing, at the end and in the middle of a fight. More seeds and other builds: tests/slow/lean-comparison.test.ts and
// `node scripts/lean.ts match | builds`.
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import { ComparedFight, Unsupported, builtCore } from "@efsim/lean";
import { exampleTeams } from "../packages/cli/src/rules.ts";
import { supported } from "../scripts/lean.ts";
import { fightWithoutHitStops } from "./helpers/lean.ts";

// Built here, where no time limit of a test counts it.
builtCore();

/** Both starts of each example team. */
const teams = exampleTeams().flatMap((team) => [`examples/${team}`, `examples/${team}-zero`]);
const played = teams.filter((team) => {
  const { data, scenario } = fightWithoutHitStops(team);
  return supported(data, scenario);
});

describe("the lean core against the engine (operators without their own hit-stops: waiting for the port of round 91's rules)", () => {
  it("plays the example teams it has every feature for", () => {
    expect(played).toEqual(["examples/si-mimino-rossi-akekuri", "examples/si-mimino-rossi-akekuri-zero"]);
  });

  it.each(teams.filter((team) => !played.includes(team)))("refuses %s by what it lacks", (team) => {
    const { data, scenario, list } = fightWithoutHitStops(team);
    const refusal = () => new ComparedFight(data, scenario, list);
    expect(refusal).toThrow(Unsupported);
    expect(refusal).toThrow(/chr_\d+_\w+ (stack|trigger|hit|buff|skill) \w+.*: .+ isn't supported/);
  });

  it.each(played)("plays %s as the engine does, by its presses and by its rules", (team) => {
    const { data, scenario, list } = fightWithoutHitStops(team);
    const fight = new ComparedFight(data, scenario, list);
    const { landings, worst, problems } = fight.compare(1001);
    expect(problems).toEqual([]);
    expect(landings).toBeGreaterThan(2500);
    expect(worst).toBeLessThan(1e-14);
    expect(fight.compareAt(1002, [500, 1234, 2750, 4321, 6010, 7777])).toEqual([]);
  });
});
