// What a simulation says it played otherwise than asked (round 102): `efsim simulate`'s Steps line (simulate.ts
// lateSteps) and `efsim rules`' Skipped line (rules.ts skippedLine), both printed whether or not there is anything.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { simulate } from "@efsim/engine";
import { formatResult, lateSteps, readScenario } from "../packages/cli/src/simulate.ts";
import { skippedLine } from "../packages/cli/src/rules.ts";

const data = loadGameData();
const cast = (operator: string, skill: string, frame: number, teammate = false) => ({ operator, skill, frame, ...(teammate ? { teammate: true as const } : {}) });

describe("a fixed rotation's steps", () => {
  it("are late where their cast came after their `at`, a teammate's own attack never being one", () => {
    const rotation = [{ operator: "a", skill: "x", at: 10 }, { operator: "a", skill: "x", at: 30 }, { operator: "b", skill: "y" }, { operator: "a", skill: "x", at: 100 }];
    const casts = [cast("a", "x", 10), cast("a", "x", 20, true), cast("a", "x", 45), cast("b", "y", 50), cast("a", "x", 130)];
    expect(lateSteps({ rotation, durationFrames: 120 }, { casts } as unknown as Parameters<typeof lateSteps>[1])).toEqual({ late: [{ operator: "a", skill: "x", frame: 45, late: 15 }, { operator: "a", skill: "x", frame: 130, late: 30 }], pastEnd: 1 });
  });

  it("are said under the total, late or not", () => {
    const scenario = readScenario("examples/ink-melt.scenario.json");
    const text = (s: typeof scenario) => formatResult(data, s, simulate(data, s), false).split("\n")[1];
    expect(text(scenario)).toBe(`Steps: all ${scenario.rotation.length} played (one that can't start refuses the whole run); none started later than its \`at\`.`);
    // Laevatain's second attack asked for at 0 s, before her first lets it.
    const attacks = { ...scenario, rotation: scenario.rotation.filter((a) => /_laevat_attack[12]$/.test(a.skill)).slice(0, 2).map((a) => ({ ...a, at: 0 })) };
    expect(text(attacks)).toMatch(/^Steps: all 2 played .*; 1 started later than its `at` \(the most \d+\.\d\d s: /);
  });
});

it("a rule run says its given-up presses and the rules that never fired, or that there are none", () => {
  const step = { operator: "chr_0032_lizhiyan", kind: "combo" } as const;
  expect(skippedLine(data, { givenUp: [], fired: [3, 1] })).toBe("Skipped (seed 1): nothing; every press started within its wait and every rule fired.");
  expect(skippedLine(data, { givenUp: [{ frame: 90, step }], fired: [3, 0, 1, 0] } as unknown as Parameters<typeof skippedLine>[1])).toMatch(/^Skipped \(seed 1\): 1 press given up, as it couldn't start within the wait \(first at 3\.0 s: .*\); rules 2, 4 never fired\.$/);
});
