// A landing the log check paired with a logged hit takes that hit's crit (TimelineScenario.pairedCrits; round 25, the
// lost-crits task: round 24's LOST lines, trigger-made landings 2 or more frames from their logged hit took none, so
// the triggers on crits there read the replay's own, none). Keyed by the landing's operator, skill, hit id (a status
// landing's element) and exact frame, a kit landing also by its place among its unpinned twins there (`nth`), before
// the nearest-frame lookup of loggedCrits; several pairs at one key that disagree give none.
import { describe, expect, it } from "vitest";
import { advance, apply, createContext, init, type LandedHit, type TimelineScenario, type TimelineState, landedHits } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { readScenario } from "@efsim/cli";

const data = loadGameData();
const example = readScenario(new URL("../examples/snowshine-counter.scenario.json", import.meta.url).pathname);
const replayed: TimelineScenario = { ...example, options: { ...example.options, crit: "never" }, loggedCrits: [] };

const run = (sc: TimelineScenario): TimelineState => {
  const ctx = createContext(data, sc);
  let st = init(ctx);
  for (const a of sc.rotation) st = apply(ctx, st, a);
  return advance(ctx, st, sc.durationFrames);
};
const keyOf = (h: LandedHit) => ({ operator: h.operator, skillId: h.skillId, hitId: h.hitId, frame: h.frame, nth: 0 });

describe("TimelineScenario.pairedCrits", () => {
  const plain = run(replayed);
  const target = landedHits(plain).find((h) => h.fixed === undefined && h.loggedCrit === null && landedHits(plain).filter((x) => x.skillId === h.skillId && x.hitId === h.hitId && x.frame === h.frame).length === 1) as LandedHit;

  it("gives a paired landing its hit's crit, and no other landing", () => {
    expect(target).toBeDefined();
    const st = run({ ...replayed, pairedCrits: [{ ...keyOf(target), crit: true }] });
    const same = landedHits(st).filter((h) => h.skillId === target.skillId && h.hitId === target.hitId && h.frame === target.frame);
    expect(same).toHaveLength(1);
    expect(same[0]?.loggedCrit).toBe(true);
    expect((same[0] as LandedHit).damage).toBeGreaterThan(target.damage);
    expect(landedHits(st).filter((h) => h !== same[0] && h.loggedCrit === true)).toHaveLength(0);
  });

  it("is exact on the frame and the twin: a pair a frame off, or for a second twin the run hasn't, gives nothing", () => {
    for (const pair of [{ ...keyOf(target), frame: target.frame + 1, crit: true }, { ...keyOf(target), nth: 1, crit: true }, { operator: target.operator, skillId: target.skillId, hitId: target.hitId, frame: target.frame, crit: true }]) {
      const st = run({ ...replayed, pairedCrits: [pair] });
      expect(landedHits(st).every((h) => h.loggedCrit === null || h.loggedCrit === undefined)).toBe(true);
    }
  });

  it("gives none where two pairs at one key disagree", () => {
    const st = run({ ...replayed, pairedCrits: [{ ...keyOf(target), crit: true }, { ...keyOf(target), crit: false }] });
    expect(landedHits(st).find((h) => h.skillId === target.skillId && h.hitId === target.hitId && h.frame === target.frame)?.loggedCrit).toBeNull();
  });
});
