// Engine assumption combo-operator-hold read by the log placement too (round 36 of the friction rounds, the
// round-38-slow-downs report point 2): clock.ts operatorHeldStops gives other operators' combo slow-downs as they hold
// an operator, with the timeline's extra-frames rule (comboExtraHold), for logcasts.ts's held starts. Under `none`, the
// default, the stops are the same array, so no placement moves.
import { describe, expect, it } from "vitest";
import { COMBO_CURVE, comboExtraHold, operatorHeldStops } from "@efsim/engine";

describe("a combo's slow-down as it holds an operator (combo-operator-hold)", () => {
  const combo = { start: 100, scales: [1, 0.01, 0.01, 0.5, 1], combo: true };
  const ult = { start: 0, scales: [0, 0], combo: false };
  const held = (stops: readonly (typeof combo)[], reading?: string) => operatorHeldStops(stops, reading, (s) => s.combo, () => COMBO_CURVE);

  it("leaves the stops as they are under `none`", () => {
    const stops = [combo, ult];
    expect(held(stops)).toBe(stops);
    expect(held(stops, "none")).toBe(stops);
  });

  it("adds the reading's frames at scale 0 from a combo's first held frame, not to other stops", () => {
    const [c, u] = held([combo, ult], "4f");
    expect(c?.scales).toEqual([1, 0, 0, 0, 0, 0.01, 0.01, 0.5, 1]);
    expect(u).toBe(ult);
  });

  it("per episode, adds none to a combo that starts inside another's slow-down", () => {
    expect(comboExtraHold({ frames: 4, episode: true }, true)).toBe(0);
    expect(comboExtraHold({ frames: 4, episode: true }, false)).toBe(4);
    const inside = { start: 101, scales: [0.01, 1], combo: true };
    const [, second] = held([combo, inside], "4f-episode");
    expect(second?.scales).toEqual([0.01, 1]);
  });

  it("holds by the operators' own curve under a curve reading", () => {
    const [c] = held([combo], "flat");
    expect(c?.scales).toEqual([0.01, 0.01, 0.01, 0.01, 0.01]);
  });
});
