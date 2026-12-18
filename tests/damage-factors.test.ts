// A scenario's damage-taken windows (TimelineScenario.damageFactors; round 70, the round-69-census report point 2):
// the unaided simulation of a stage log takes the stage factors the log check reads at each logged hit (packages/logs
// stage.ts stageDamageFactors, from stageFactorsOf), as multiplicative modifiers on every damage the enemy takes in a
// window (engine situation.ts scenarioFactorModifiers), so landedTotal stays the simulation's one total.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createContext, FPS, init, landedHits, landedTotal, replayCast, advance, scenarioFactorModifiers, type Build, type DamageFactor, type TimelineScenario } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { stageDamageFactors, stageFactorsOf, unaidedScenario } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();
const laevatain = JSON.parse(readFileSync(new URL("../examples/laevatain-forgeborn.json", import.meta.url), "utf8")) as Build;
const L = laevatain.operator;
const scenario = (damageFactors?: readonly DamageFactor[]): TimelineScenario => ({
  team: [laevatain],
  target: { enemy: "eny_0051_rodin", level: 90 },
  durationFrames: 20 * FPS,
  rotation: [],
  options: { crit: "never" },
  controlled: L,
  ...(damageFactors ? { damageFactors } : {}),
});

/** Her battle skill's landings over 10 s under the scenario's windows. */
function landings(damageFactors?: readonly DamageFactor[]) {
  const ctx = createContext(data, scenario(damageFactors));
  return advance(ctx, replayCast(ctx, init(ctx), L, `${L}_normal_skill`, 0), 10 * FPS);
}

describe("TimelineScenario.damageFactors", () => {
  const plain = landings();
  const hits = landedHits(plain).filter((h) => h.exact > 0);

  it("scales every landing inside a window by its factor, none outside, and landedTotal with them", () => {
    expect(hits.length).toBeGreaterThan(1);
    const cut = (hits[1] as (typeof hits)[number]).frame;
    const halved = landings([{ from: 0, to: cut, factor: 0.5, why: "test" }]);
    const byKey = new Map(landedHits(halved).map((h) => [`${h.frame}:${h.skillId}:${h.hitId}`, h.exact]));
    for (const h of hits) expect(byKey.get(`${h.frame}:${h.skillId}:${h.hitId}`)).toBeCloseTo(h.frame < cut ? h.exact * 0.5 : h.exact, 6);
    const inside = hits.filter((h) => h.frame < cut).reduce((s, h) => s + h.exact, 0);
    expect(landedTotal(landedHits(halved))).toBeCloseTo(landedTotal(landedHits(plain)) - inside * 0.5, 4);
  });

  it("takes an element's own factor (byElement) and leaves an element at ×1 alone", () => {
    const ctx = createContext(data, scenario([{ from: 0, to: 30, factor: 0.1, byElement: { ether: 1, fire: 0.2 }, why: "phase" }]));
    const mods = scenarioFactorModifiers(ctx, 10);
    expect(mods.find((m) => m.element === "fire")?.value).toBeCloseTo(-0.8, 9);
    expect(mods.find((m) => m.element === "physical")?.value).toBeCloseTo(-0.9, 9);
    expect(mods.some((m) => m.element === "ether")).toBe(false);
    expect(scenarioFactorModifiers(ctx, 30)).toEqual([]);
    expect(scenarioFactorModifiers(createContext(data, scenario()), 10)).toEqual([]);
  });
});

describe("stageDamageFactors", () => {
  it("gives the unaided scenario the fixture's stage factor windows in frames (8bca: Hard 11's break phase ×0.1 to the log's Stagger break)", () => {
    const fx = devFixture("8bca");
    const windows = stageFactorsOf(fx);
    const frames = stageDamageFactors(fx);
    expect(frames.length).toBe(windows.length);
    const [w, f] = [windows[0], frames[0]];
    if (!w || !f) throw new Error("8bca has a break phase");
    expect(f.factor).toBe(w.factor);
    expect(f.from).toBe(Math.round((w.from * FPS) / 1000));
    expect(f.to).toBe(Math.round((w.to * FPS) / 1000));
    expect(f.byElement?.ether).toBe(1);
    expect(unaidedScenario(data, fx, undefined).damageFactors).toEqual(frames);
  });

  it("gives a fight without stage factors none", () => {
    const fx = devFixture("40d9");
    expect(stageDamageFactors(fx)).toEqual([]);
    expect(unaidedScenario(data, fx, undefined).damageFactors).toBeUndefined();
  });
});
