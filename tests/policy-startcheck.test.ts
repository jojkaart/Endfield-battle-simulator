// One "can this start now" (timeline drivers.ts canStartAt; docs/design/rules.md "Rule-based rotations"): the start check a
// frame-stepping driver asks agrees with earliestStart's `at`, so `simulate` replays what the rule driver pressed.
// Round 65 (the suites' time, 41 s in premerge): the Typhoeus team's case is tests/policy-startcheck-typhoeus.test.ts,
// the check itself tests/helpers/start-check.ts.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { playRules, withSeconds, type PolicyStartCheck, type RotationAction } from "@efsim/engine";
import { agreesOnExample, example } from "./helpers/start-check.ts";
import { testTimeout } from "./helpers/timeout.ts";

const data = loadGameData();
const EXAMPLE_TEAMS = ["estella-si-akekuri-arcane", "ink-melt"] as const;

describe("one start check (canStartAt)", () => {
  it.each(EXAMPLE_TEAMS)("%s: on the scenario's own rotation and on a rules run", (t) => agreesOnExample(t), testTimeout(120_000));
});

describe("the observer's start-check and press hooks", () => {
  it("see every press with the check that let it start, and never change the run", () => {
    const { sc, list: l } = example("ink-melt");
    const fight = withSeconds(sc, 20);
    const checks: PolicyStartCheck[] = [];
    const pressed: RotationAction[] = [];
    const watched = playRules(data, fight, l, { seed: 3, observer: { check: (c) => checks.push(c), press: (a, frame) => pressed.push({ ...a, at: frame }) } });
    const plain = playRules(data, fight, l, { seed: 3 });
    expect(watched.rotation).toEqual(plain.rotation);
    expect(watched.total).toBe(plain.total);
    expect(pressed).toEqual(watched.rotation);
    expect(checks.length).toBeGreaterThan(pressed.length);
    // Each press follows a passing check of that action at its frame (the basic attack's too since round 55).
    for (const p of pressed) expect(checks.some((c) => c.frame === p.at && c.action.skill === p.skill && c.result === true)).toBe(true);
  }, testTimeout(60_000));
});
