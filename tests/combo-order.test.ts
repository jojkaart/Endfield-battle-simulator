// The player's combo priority setting as a log's tied icons show it (packages/logs comboorder.ts; round 124), which the
// unaided run plays the fight in.
import { describe, expect, it } from "vitest";
import type { WindowEvent } from "@efsim/engine";
import { loggedComboPriority, tiedPresses, type TiedPresses, type WindowStretchRecord } from "@efsim/logs";

const stretch = (operator: string, up: number, press: number, more: Partial<WindowStretchRecord> = {}): WindowStretchRecord => {
  const ev = (kind: WindowEvent["kind"], frame: number, cast?: number): WindowEvent => ({ key: operator, kind, frame, ...(cast !== undefined ? { cast } : {}) });
  return { key: operator, operator, first: ev("opened", up), refreshes: [], shut: [], press: ev("used", press, press), end: { frame: press, how: "used", from: up }, ...more };
};

describe("tiedPresses", () => {
  it("pairs the presses of icons that came up on one frame, the first pressed first", () => {
    const ties = tiedPresses([stretch("a", 10, 60), stretch("b", 10, 40), stretch("c", 11, 30)]);
    expect(ties).toEqual([{ first: "b", second: "a", frame: 10 }]);
  });

  it("reads the last opening before the press, and none the log replay made itself", () => {
    const refreshed = stretch("a", 5, 60, { refreshes: [{ key: "a", kind: "refreshed", frame: 10 }] });
    expect(tiedPresses([refreshed, stretch("b", 10, 40)])).toEqual([{ first: "b", second: "a", frame: 10 }]);
    const forced = stretch("a", 10, 60, { first: { key: "a", kind: "forced", frame: 10 } });
    expect(tiedPresses([forced, stretch("b", 10, 40)])).toEqual([]);
  });
});

describe("loggedComboPriority", () => {
  const tie = (first: string, second: string): TiedPresses => ({ first, second, frame: 0 });
  const team = ["a", "b", "c", "d"];

  it("is the order most tied presses follow, the rest in team order", () => {
    expect(loggedComboPriority(team, [tie("d", "a"), tie("d", "a"), tie("a", "d")])).toEqual(["b", "c", "d", "a"]);
    expect(loggedComboPriority(team, [tie("a", "b")])).toEqual(team);
  });

  it("is none where the log has no tie: the team order", () => {
    expect(loggedComboPriority(team, [])).toBeUndefined();
  });
});
