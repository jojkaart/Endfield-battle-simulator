// A scenario's damage-taken windows (TimelineScenario.damageFactors; round 70, the round-69-census report point 2):
// the unaided simulation of a stage log takes the stage factors the log check reads at each logged hit (packages/logs
// stage.ts stageDamageFactors, from stageFactorsOf), as multiplicative modifiers on every damage the enemy takes in a
// window (engine situation.ts scenarioFactorModifiers), so landedTotal stays the simulation's one total.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { breakPhaseModifiers, breakPhasePoise, createContext, FPS, init, landedHits, landedTotal, replayCast, advance, scenarioFactorModifiers, setPoise, simulate, type Build, type DamageFactor, type TimelineScenario } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { stageBreakPhaseStarts, stageDamageFactors, stageFactorsOf, unaidedScenario } from "@efsim/logs";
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
  it("gives the unaided scenario a break phase as an enemy action at its start, not a window to the log's break (8bca: Hard 11's ×0.1)", () => {
    const fx = devFixture("8bca");
    const windows = stageFactorsOf(fx);
    const [w] = windows;
    if (!w?.endsAtBreak) throw new Error("8bca has a break phase");
    // The backlog-after-round-70 point 1: its end is the simulation's own Stagger break.
    expect(stageDamageFactors(fx)).toEqual([]);
    expect(stageBreakPhaseStarts(fx)).toEqual([Math.round((w.from * FPS) / 1000)]);
    const s = unaidedScenario(data, fx, undefined);
    expect(s.damageFactors).toBeUndefined();
    expect(s.enemyActions).toContainEqual({ kind: "breakPhase", at: stageBreakPhaseStarts(fx), logTimed: true });
  });

  it("keeps another stage's windows (a shield's) and gives a fight without stage factors none", () => {
    const shield = { stageFactors: [{ from: 1000, to: 2000, factor: 0.5, why: "a shield" }] };
    expect(stageDamageFactors(shield)).toEqual([{ from: 30, to: 60, factor: 0.5, why: "stageFactors" }]);
    expect(stageBreakPhaseStarts(shield)).toEqual([]);
    const fx = devFixture("40d9");
    expect(stageDamageFactors(fx)).toEqual([]);
    expect(unaidedScenario(data, fx, undefined).damageFactors).toBeUndefined();
  });
});

// The backlog-after-round-70 point 1: a simulation's break phase (EnemyData.breakPhases) enters at an enemy action
// `breakPhase` and ends at the simulation's own first Stagger break (stagerules.ts breakPhaseModifiers).
describe("a break phase in a simulation", () => {
  const HARD11 = "eny_0090_wgabyss_hdg011";
  const hard11 = (enemyActions?: TimelineScenario["enemyActions"]): TimelineScenario => ({ ...scenario(), target: { enemy: HARD11, level: 90 }, ...(enemyActions ? { enemyActions } : {}) });
  const phaseOf = (h: { readonly modifiers: readonly { readonly source: string; readonly value: number }[] }) => h.modifiers.filter((m) => m.source.startsWith("break phase ")).reduce((f, m) => f * (1 + m.value), 1);

  it("scales the boss's damage taken by the phase's from the action to the simulation's Stagger break, the breaking hit included", () => {
    const phases = data.enemies[HARD11]?.breakPhases ?? [];
    expect(phases.map((p) => p.buff)).toEqual(["buff_eny_0090_wgabyss_State_Cold_hdg010"]);
    const ctx = createContext(data, hard11([{ kind: "breakPhase", at: [0] }]));
    // The bar one point from its break: her battle skill's first Stagger breaks it.
    const st = advance(ctx, replayCast(ctx, setPoise(ctx, init(ctx), 1), L, `${L}_normal_skill`, 0), 10 * FPS);
    const [phase] = st.breakPhase ?? [];
    expect(phase?.from).toBe(0);
    expect(phase?.until).toBeGreaterThan(0);
    const until = phase?.until as number;
    const hits = landedHits(st).filter((h) => h.exact > 0);
    // Its first landing breaks the bar: that hit reads the phase (its damage before its Stagger), every later one not.
    const [breaking] = hits;
    expect(breaking?.frame).toBe(until);
    expect(hits.some((h) => h.frame > until)).toBe(true);
    const fire = phases[0]?.damageTaken.fire as number;
    expect(fire).toBeCloseTo(0.1, 6);
    expect(phaseOf(breaking as NonNullable<typeof breaking>)).toBeCloseTo(fire, 9);
    for (const h of hits) if (h.frame > until) expect(phaseOf(h), `frame ${h.frame}`).toBe(1);
    // Ether takes ×1 in it; none before the action, none after the break.
    expect(breakPhaseModifiers(ctx, st, until - 1).some((m) => m.element === "ether")).toBe(false);
    expect(breakPhaseModifiers(ctx, st, until)).toEqual([]);
    expect(breakPhaseModifiers(ctx, { ...st, breakPhase: [{ from: 50 }] }, 49)).toEqual([]);
    // It takes the phase's Stagger (PoiseDamageTakenScalar +0.5) while it lasts.
    expect(phases[0]?.poiseDamageTaken).toBeCloseTo(1.5, 6);
    expect(breakPhasePoise(ctx, st, until - 1)).toBeCloseTo(1.5, 6);
    // After its break, its calm state's ×0.2 (round 74: EnemyBreakPhase.calmPoiseTaken), as before the phase.
    expect(breakPhasePoise(ctx, st, until)).toBeCloseTo(0.2, 6);
  });

  // The round-71-versions-casts-leadfiles report point 1: the unaided run's phase starts at the log's frame
  // (EnemyActionSpec.logTimed), where on the enemy's clock her ultimate's stop had moved it later.
  it("enters at its frame through a time stop when log-timed, later on the enemy's clock", () => {
    const at = 10;
    const phaseFrom = (logTimed: boolean) => {
      const ctx = createContext(data, hard11([{ kind: "breakPhase", at: [at], ...(logTimed ? { logTimed: true as const } : {}) }]));
      const st = advance(ctx, replayCast(ctx, init(ctx), L, `${L}_ultimate_skill`, 0), 10 * FPS);
      return st.breakPhase?.[0]?.from;
    };
    expect(phaseFrom(true)).toBe(at);
    expect(phaseFrom(false)).toBeGreaterThan(at);
  });

  it("enters none without the action, and refuses it against an enemy without a break phase", () => {
    expect(simulate(data, { ...hard11(), rotation: [{ operator: L, skill: `${L}_normal_skill` }] }).hits.every((h) => phaseOf(h) === 1)).toBe(true);
    // With it and no break: every hit of hers in the phase, none before the action.
    const inPhase = simulate(data, { ...hard11([{ kind: "breakPhase", at: [20] }]), rotation: [{ operator: L, skill: `${L}_normal_skill` }] });
    const damaging = inPhase.hits.filter((h) => h.exact > 0);
    expect(damaging.some((h) => h.frame >= 20)).toBe(true);
    for (const h of damaging) expect(phaseOf(h), `frame ${h.frame}`).toBeCloseTo(h.frame >= 20 ? 0.1 : 1, 6);
    expect(() => simulate(data, { ...scenario(), enemyActions: [{ kind: "breakPhase", at: [0] }], rotation: [{ operator: L, skill: `${L}_normal_skill` }] })).toThrow(/has no break phase/);
  });
});
