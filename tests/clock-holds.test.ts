// A scenario's clock holds (TimelineScenario.clockHolds; round 68, the round-67-world-hold report point 2): a hold timed
// from outside the fight (a log's whole-game pause or hidden hold in the unaided simulation, a stage's scripted stop)
// is applied by advance itself when an advance reaches its frame, so earliestStart's look-ahead and a rotation's
// presses see it, where the unaided run had stepped its own advances through engine pauseHold / holdWorld.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { advance, createContext, earliestStart, FPS, holdWorld, init, landedHits, pauseHold, replayCast, simulate, type Build, type ClockHold, type TimelineScenario, type TimelineState } from "@efsim/engine";
import { loadGameData } from "@efsim/data";

const data = loadGameData();
const build = (f: string) => JSON.parse(readFileSync(new URL(`../examples/${f}`, import.meta.url), "utf8")) as Build;
const laevatain = build("laevatain-forgeborn.json");
const L = laevatain.operator;
const SKILL = `${L}_normal_skill`;
// Antal's battle skill gives buffs on the world's clock (Focus, his weapon's ATK), which a world hold lengthens.
const antal = build("antal-p5-roc.json");
const A = antal.operator;
const scenario = (clockHolds?: readonly ClockHold[], who: Build = laevatain): TimelineScenario => ({
  team: [who],
  target: { enemy: "eny_0051_rodin", level: 90 },
  durationFrames: 20 * FPS,
  rotation: [],
  options: { crit: "never" },
  controlled: who.operator,
  ...(clockHolds ? { clockHolds } : {}),
});

/** What a hold moves: the landings' frames, the buffs' ends, the enemy's statuses' ends. */
const shape = (st: TimelineState) =>
  JSON.stringify({
    hits: landedHits(st).map((h) => [h.frame, h.skillId, h.exact]),
    buffs: st.buffs.map((b) => [b.id, b.owner, b.appliedAt, b.expiresAt]),
    statuses: st.enemy.statuses.map((s) => [s.status, s.expiresAt]),
    infliction: st.enemy.infliction ? [st.enemy.infliction.element, st.enemy.infliction.expiresAt] : null,
  });

describe("TimelineScenario.clockHolds", () => {
  const plain = createContext(data, scenario());
  const cast = replayCast(plain, init(plain), L, SKILL, 0);

  it("`all` holds every clock as pauseHold at its frame does: her battle skill's landings 60 frames later, its next start too", () => {
    const held = createContext(data, scenario([{ frame: 20, frames: 60, clocks: "all" }]));
    const st = replayCast(held, init(held), L, SKILL, 0);
    const manual = advance(plain, pauseHold(plain, advance(plain, cast, 20), 20, 60), 300);
    expect(shape(advance(held, st, 300))).toBe(shape(manual));
    expect(shape(manual)).not.toBe(shape(advance(plain, cast, 300)));
    // earliestStart's look-ahead advances through the hold: the next press waits as long.
    const next = (c: typeof plain, s: TimelineState) => earliestStart(c, s, { operator: L, skill: `${L}_attack1` });
    const before = next(plain, cast);
    const after = next(held, st);
    if (!("frame" in before) || !("frame" in after)) throw new Error("no start");
    expect(after.frame - before.frame).toBe(60);
    // A rotation's presses: the second battle skill starts 60 frames later.
    const casts = (c?: readonly ClockHold[]) => simulate(data, { ...scenario(c), rotation: [{ operator: L, skill: SKILL }, { operator: L, skill: `${L}_attack1` }] }).casts.map((x) => x.frame);
    expect(casts([{ frame: 20, frames: 60, clocks: "all" }])).toEqual(casts().map((f, i) => (i === 0 ? f : f + 60)));
  });

  it("`world` holds the world's clock alone, as holdWorld does; two holds at one frame both apply, and a state past a hold never takes it again", () => {
    const own = createContext(data, scenario(undefined, antal));
    const start = replayCast(own, init(own), A, `${A}_normal_skill`, 0);
    const held = createContext(data, scenario([{ frame: 30, frames: 20, clocks: "world" }], antal));
    const st = replayCast(held, init(held), A, `${A}_normal_skill`, 0);
    const manual = advance(own, holdWorld(advance(own, start, 30), 30, 20), 400);
    expect(shape(advance(held, st, 400))).toBe(shape(manual));
    expect(shape(manual)).not.toBe(shape(advance(own, start, 400)));
    // Stepped through the hold's frame or not: the same state.
    expect(shape(advance(held, advance(held, advance(held, st, 30), 31), 400))).toBe(shape(manual));
    const twice = createContext(data, scenario([{ frame: 30, frames: 10, clocks: "world" }, { frame: 30, frames: 10, clocks: "world" }], antal));
    expect(shape(advance(twice, replayCast(twice, init(twice), A, `${A}_normal_skill`, 0), 400))).toBe(shape(manual));
  });

  it("are whole frames from frame 1, in frame order", () => {
    expect(() => createContext(data, scenario([{ frame: 0, frames: 10, clocks: "all" }]))).toThrow(/at least 1/);
    expect(() => createContext(data, scenario([{ frame: 10, frames: 1.5, clocks: "all" }]))).toThrow(/whole frames/);
    expect(() => createContext(data, scenario([{ frame: 50, frames: 10, clocks: "all" }, { frame: 40, frames: 10, clocks: "world" }]))).toThrow(/frame order/);
  });
});
