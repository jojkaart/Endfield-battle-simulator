// The logged cast events that aren't presses, each by its predicate (docs/design/data.md "Cast events that aren't
// presses"; the batch-6-mimino report point 4): a slot swapped back (KitTrigger.loggedCastEvent) is told from an
// entity's start (entityevents.ts entityEventKind), and loggedCastFates names the trigger, as `zmdlogs casts --fates`
// prints it with LOGGED_CAST_FATE_RULES.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { entityEventKind, LOGGED_CAST_FATE_RULES, loggedCastFates } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();
const MIMINO = "chr_0039_mimino";

describe("cast events that aren't presses", () => {
  it("reads Mimino's swap back at her combo's projectile as a swap, its trigger named (2523 5.17 s)", () => {
    const fx = devFixture("2523");
    const at = (t: number) => (fx.casts ?? []).find((c) => c.operator === MIMINO && c.skill === `${MIMINO}_normal_skill` && Math.abs(c.t - t) < 10);
    const swap = at(5170);
    expect(swap).toBeDefined();
    expect(entityEventKind(data, fx, swap as NonNullable<typeof swap>)).toEqual({ kind: "swap", trigger: "defender_set_off" });
    // Her press at 1.74 s is neither.
    expect(entityEventKind(data, fx, at(1740) as NonNullable<typeof swap>)).toBeNull();
    const fates = loggedCastFates(data, fx).filter((e) => e.operator === MIMINO && e.swap !== undefined);
    expect(fates.length).toBeGreaterThan(0);
    expect(fates.every((e) => e.fate === "entity" && e.swap === "defender_set_off")).toBe(true);
  });

  it("names a rule for every fate", () => {
    for (const fate of ["placed", "tick", "press", "cast", "follow-up", "move", "entity", "swap", "unknown"] as const) expect(LOGGED_CAST_FATE_RULES[fate]).toMatch(/\w/);
  });
});
