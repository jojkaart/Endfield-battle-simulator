// scripts/probes/datafield/cycle.ts: what a pass owes, and the steps moved as one (round 168). The search itself needs
// datafield.cc's list, which isn't in the repository.
import { expect, it } from "vitest";
import type { TimelineState } from "@efsim/engine";
import { group, owed, ungroup } from "../scripts/probes/datafield/cycle.ts";

const state = (sp: number, energy: Record<string, number>, stacks: Record<string, number>) => ({ sp, energy, stacks: { t: stacks } }) as unknown as TimelineState;

it("a pass owes the SP and energy it ends short of, a surplus of one never paying for the other", () => {
  expect(owed(state(200, { a: 50, b: 10 }, {}), state(150, { a: 20, b: 90 }, {}))).toBe(50 + 30);
  expect(owed(state(100, { a: 50 }, {}), state(100, { a: 50 }, {}))).toBe(0);
});

it("an arrow is worth two Signs, and one pays for the other", () => {
  expect(owed(state(0, {}, { arrows: 2, signs: 0 }), state(0, {}, { arrows: 0, signs: 4 }))).toBe(0);
  expect(owed(state(0, {}, { arrows: 2, signs: 1 }), state(0, {}, { arrows: 1, signs: 0 }))).toBe(30);
});

it("steps that belong together are grouped, longest first, and come apart again as they were", () => {
  const shot = "Typhoeus:Power Shot", steps = ["Arcane:Skill", "Typhoeus:Skill", shot, shot, shot, shot, "Typhoeus:Final Power Shot", shot];
  expect(group(steps)).toEqual(["Arcane:Skill", "VOLLEY", shot]);
  expect(ungroup(group(steps))).toEqual(steps);
});
