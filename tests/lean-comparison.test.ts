// The lean core against the engine (docs/design/lean-core.md, principle 11): every example team it can play, landing by
// landing, at the end and in the middle of a fight; and every example written as a rotation, each made for what its kit has
// of its own. More seeds and other builds: tests/slow/lean-comparison.test.ts and `node scripts/lean.ts match | builds`.
// scans: packages/lean/
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readScenario } from "@efsim/cli";
import { createContext, replayStates, type RuleList, type TimelineScenario } from "@efsim/engine";
import { ComparedFight, LeanCore, USUAL_PLAYER, Unsupported, builtCore, compareFight, compileFight, compileRules, energyAtStart, engineReplay, pressesOf } from "@efsim/lean";
import { exampleTeams } from "../packages/cli/src/exampleteams.ts";
import { readFight } from "../scripts/lean-fights.ts";

// Built here, where no time limit of a test counts it.
builtCore("checked");

/** The example teams the core has every feature for; one a line, sorted. */
const PLAYED = [
  "estella-si-akekuri-arcane",
  "ink-melt",
  "si-mimino-rossi-akekuri",
  "typhoeus-arcane-liino-kay",
  "typhoeus-arcane-liino-perlica",
];

/** Both starts of each example team. */
const teams = exampleTeams().flatMap((team) => [`examples/${team}`, `examples/${team}-zero`]);
const compile = (team: string) => {
  const { data, scenario, list } = readFight(team);
  compileRules(compileFight(data, scenario).names, list, USUAL_PLAYER);
};
const played = teams.filter((team) => {
  try {
    compile(team);
    return true;
  } catch (error) {
    if (error instanceof Unsupported) return false;
    throw error;
  }
});

describe("the lean core against the engine", () => {
  it("plays the example teams it has every feature for", () => {
    expect(played.toSorted()).toEqual(PLAYED.flatMap((team) => [`examples/${team}`, `examples/${team}-zero`]));
  });

  it.each(teams.filter((team) => !played.includes(team)))("refuses %s by what it lacks", (team) => {
    expect(() => compile(team)).toThrow(/(chr_\d+_\w+ (stack|trigger|hit|buff|skill) \w+.*|rule \d+): .+ isn't supported/);
  });

  it("finds the frame on which two fights come apart", () => {
    const { data, scenario } = readFight();
    const list: RuleList = { opener: [{ operator: "chr_0036_jsspsi", cast: "battle" }], rules: [] };
    const fight = new ComparedFight(data, { ...scenario, durationFrames: 900 }, list);
    const { model, names } = fight.compiled;
    const artfulIntent = names.buffs.findIndex(({ id }) => id === "artful_intent");
    const longer = (_field: string, x: { buff?: number; duration?: number } | null) => (x?.buff === artfulIntent && x.duration ? { ...x, duration: x.duration + 7 } : x);
    Object.assign(model, JSON.parse(JSON.stringify(model), longer));
    const name = "chr_0036_jsspsi artful_intent from 15 to";
    expect(fight.firstDifference(1001)).toEqual([
      "the states are equal at frame 14",
      expect.stringMatching(`at frame 15, buffs: \\["${name} 645, .*"\\] in the engine, \\["${name} 652, .*"\\] in the core`),
      "pressed at 0: chr_0036_jsspsi_normal_skill",
      "landed at 15: chr_0036_jsspsi chr_0036_jsspsi_normal_skill hit of cast 0",
    ]);
  });

  it.each(played)("plays %s as the engine does, by its presses and by its rules", (team) => {
    const { data, scenario, list } = readFight(team);
    const fight = new ComparedFight(data, scenario, list);
    const { end, worst, problems } = fight.compare(1001);
    expect(problems).toEqual([]);
    // The whole fight was compared: hits land up to its end.
    expect(end).toBeGreaterThan(scenario.durationFrames - 300);
    expect(worst).toBeLessThan(1e-14);
    expect(fight.compareAt(1002, [500, 1234, 2750, 4321, 6010, 7777])).toEqual([]);
  });

  const { data } = readFight();
  const rotations = readdirSync("examples")
    .filter((file) => file.endsWith(".scenario.json"))
    .map((file) => ({ file, example: readScenario(`examples/${file}`) }))
    .filter(({ example }) => example.rotation.length > 0);

  it.each(rotations)("plays the rotation of $file as the engine does", ({ example }) => {
    const { enemyActions: _attacks, enemyHp: _hp, ...rest } = example;
    const scenario: TimelineScenario = { ...rest, rotation: [], options: { ...example.options, crit: "distribution", seed: 1 } };
    // Each press on the frame the engine starts it, but dives and swaps, which the core has none of; nor has it the
    // example's own enemy attacks, so without them both play a combo that only they would light.
    const rotation = replayStates(data, { ...example, options: scenario.options }).presses.flatMap(({ action, after }) => {
      if (/plunging|^swap$/.test(action.skill)) return [];
      return [{ ...action, at: after.casts.findLast(({ operator }) => operator === action.operator)?.frame as number }];
    });
    expect(rotation.length).toBeGreaterThan(5);
    const { model, names } = compileFight(data, scenario);
    const report = new LeanCore(model, "checked").playOne(1, { presses: pressesOf(names, rotation) }, { energy: energyAtStart(names, scenario), record: true, looks: true, endState: true });
    expect(compareFight(engineReplay(createContext(data, scenario), rotation), report, names).problems).toEqual([]);
  });
});
