// A combo the replay placed inside a teammate's ultimate stop runs its cooldown from the earliest frame the game could
// have taken its press (replay reading combo-press-in-stop `press`, replayrun.ts heldPress, CastSkillOptions.cooldownFrom;
// round 59, docs/open-problems.md "Time gates" item 4).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { FPS } from "@efsim/engine";
import { logBuffReplay, operatorWindows } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();
const frameOf = (s: number) => Math.round(s * FPS);
const ENDMIN = "chr_0003_endminf";

describe("a combo placed inside a teammate's ultimate stop (combo-press-in-stop)", () => {
  it("8f32 69.70 s: the Endministrator's combo inside Alesh's stop (67.33–69.90 s) runs its cooldown from the stop's start, so her 80.63 s combo is no COOLDOWN", () => {
    const fx = devFixture("8f32");
    const { replay } = logBuffReplay(data, fx);
    const second = replay.made.find((m) => m.cast.operator === ENDMIN && m.cast.kind === "combo" && Math.abs(m.frame - frameOf(80.63)) <= 1);
    expect(second).toBeDefined();
    expect(second?.early).toBeUndefined();
    // Its ready frame: 12.77 s (15 s × Qingbo's 0.85) from the stop's start, before the logged press.
    const ready = replay.stateAt((second?.frame ?? 0) - 1)?.readyAt[`${ENDMIN}_combo_skill`] ?? Infinity;
    expect(ready).toBeLessThanOrEqual(frameOf(80.63));
    expect(ready).toBeGreaterThan(frameOf(67.33 + 12.7));
  });

  it("asks only a window still open when it opened: c4f3's Gilberta at 84.20 s has none, and finds her next two icons lit", () => {
    const GILBERTA = "chr_0013_aglina";
    const { replay } = logBuffReplay(data, devFixture("c4f3"));
    const pressed = operatorWindows(replay.windowHistory, GILBERTA).filter((w) => w.press && w.press.frame > frameOf(84) && w.press.frame < frameOf(121));
    expect(pressed.map((w) => [w.first.kind, w.press?.frame])).toEqual([["forced", 2526], ["opened", 3065], ["opened", 3606]]);
    expect((replay.stateAt(frameOf(85))?.readyAt[`${GILBERTA}_combo_skill`] ?? 0) / FPS).toBeCloseTo(99.07, 1);
  });

  it("under `cast` the cooldown runs from the placed start: the 80.63 s combo is 1.83 s early", () => {
    const { replay } = logBuffReplay(data, { ...devFixture("8f32") }, { assume: { "combo-press-in-stop": "cast" } });
    const second = replay.made.find((m) => m.cast.operator === ENDMIN && m.cast.kind === "combo" && Math.abs(m.frame - frameOf(80.63)) <= 1);
    expect(((second?.early?.readyAt ?? 0) - (second?.frame ?? 0)) / FPS).toBeCloseTo(1.83, 1);
  });
});
