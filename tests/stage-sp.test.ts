// A stage's own team-SP settings (GameData.stageSp, packages/data loadStageSp; TimelineScenario.stageSp; the stage-SP
// round, 2026-11-28, in-game test 113): the tower's Glaiver File starts the team at 700 SP of 700 and halves every
// gain; the log check's replay takes them from the fixture's stage (packages/logs stage.ts). Ordinary stages: none.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { advance, apply, createContext, init, SP, spAt, spMax, type Build, type RotationAction, type TimelineScenario } from "@efsim/engine";
import { loadGameData, readTable } from "@efsim/data";
import { devFixtures, fixtureStage, fixtureStageOf, fixtureStageSp } from "@efsim/logs";

const data = loadGameData();
const GLAIVER = { start: 700, max: 700, regenScale: 0.5, gainScale: 0.5 };

// Tower 21's Dominance File (2026-12-01, the stages round): "SP Regen Rate: {atb:0%}", atb −0.3.
const DOMINANCE = { regenScale: 0.7 };

describe("stage SP in the data", () => {
  it("reads the Glaiver File stages' atb_max and get_atb_reduce, Tower 21's atb, and no other stage", () => {
    expect(data.stageSp).toEqual({
      indie_battletower016: GLAIVER, indie_battletower016_s: GLAIVER, indie_battletower016_ex: GLAIVER,
      indie_battletower021: DOMINANCE, indie_battletower021_s: DOMINANCE, indie_battletower021_ex: DOMINANCE,
    });
  });

  it("each stage read says so in its feature text (the placeholders the keys fill)", () => {
    const stages = readTable("rmxlinux", "DungeonTable") as Record<string, { featureDesc: { id: number } }>;
    const i18n = readTable("rmxlinux", "I18nTextTable_EN") as Record<string, string>;
    for (const [id, sp] of Object.entries(data.stageSp ?? {})) {
      const text = String(i18n[String(stages[id]?.featureDesc.id)] ?? "").replace(/<@[^>]*>|<\/>/g, "");
      if (sp.max !== undefined) expect(text, id).toContain("starting SP and Max SP are increased to {atb_max");
      if (sp.gainScale !== undefined) expect(text, id).toContain("All SP recovery and regeneration {get_atb_reduce");
      else expect(text, id).toContain("SP Regen Rate: {atb:0%}");
    }
  });
});

describe("a fixture's stage", () => {
  it("the importer's note, else the one stage listing its enemy id at its level", () => {
    const stage = (id: string) => fixtureStage(data, devFixtures({ ids: [id] })[0]?.fx as Parameters<typeof fixtureStage>[1]);
    expect(stage("79cc")).toBe("indie_battletower016_ex");
    // Imported without the note: by the enemy id at 90, not the takestwo stages listing its template at 50 and 85.
    expect(stage("0eef")).toBe("indie_hard021_s");
    expect(stage("bdf2")).toBe("indie_hard016_s");
  });

  // Round 25 (the stage-SP report point 3): the fixture's `stage` field first, then the note, then the enemy id.
  it("says where it came from: the fixture's field, the note, or the enemy id at its level", () => {
    const of = (id: string) => fixtureStageOf(data, devFixtures({ ids: [id] })[0]?.fx as Parameters<typeof fixtureStageOf>[1]);
    expect(of("79cc")).toEqual({ stage: "indie_battletower016_ex", from: "field" });
    expect(of("0eef")).toEqual({ stage: "indie_hard021_s", from: "enemy" });
    const fx = devFixtures({ ids: ["79cc"] })[0]?.fx as Parameters<typeof fixtureStageOf>[1];
    const { stage: _s, ...noField } = fx;
    expect(fixtureStageOf(data, noField)).toEqual({ stage: "indie_battletower016_ex", from: "note" });
  });

  it("the development fixtures with a stage SP setting: the four Glaiver File fights and the Dominance File's", () => {
    const withSp = devFixtures({ dirs: ["verified", "pending"] }).filter(({ fx }) => fixtureStageSp(data, fx)).map(({ short }) => short).sort();
    expect(withSp).toEqual(["1b17", "1d91", "4360", "79cc", "802e", "9c13", "9d9b", "af7b", "af7c", "bb80", "d7fb", "e30b", "f00d"]);
  });
});

describe("the timeline under a stage's SP", () => {
  const build = JSON.parse(readFileSync(new URL("../examples/laevatain-forgeborn.json", import.meta.url), "utf8")) as Build;
  const scenario = (stageSp?: TimelineScenario["stageSp"], assume: Record<string, string> = {}): TimelineScenario => ({
    team: [build],
    target: { enemy: "eny_0051_rodin", level: 90, controlImmune: false },
    durationFrames: 30 * 60,
    rotation: [],
    options: { crit: "never", assume },
    ...(stageSp ? { stageSp } : {}),
  });
  const battle: RotationAction = { operator: build.operator, skill: "chr_0016_laevat_normal_skill" };

  it("starts at the stage's start, caps at its max, whatever sp-start says", () => {
    for (const assume of [{}, { "sp-start": "full" }]) {
      const s = init(createContext(data, scenario(GLAIVER, assume)));
      expect(s.sp).toBe(700);
      expect(spMax(s)).toBe(700);
      expect(spAt(s, 30 * 10)).toBe(700);
    }
    const ordinary = init(createContext(data, scenario()));
    expect(ordinary.sp).toBe(SP.start);
    expect(spMax(ordinary)).toBe(SP.max);
  });

  it("regenerates at the scaled rate after a spend's pause, on the step grid", () => {
    const c = createContext(data, scenario(GLAIVER));
    const s = apply(c, init(c), battle);
    const after = spAt(s, s.frame);
    expect(spAt(s, s.spPausedUntil + 30)).toBe(after + SP.perSecond * 0.5);
    let t = s;
    for (let f = s.frame + 1; f <= s.spPausedUntil + 45; f++) t = advance(c, t, f);
    expect(spAt(t, t.frame)).toBe(spAt(s, s.spPausedUntil + 45));
  });

  it("halves a grant (the Final Strike's SP), the ticks reading too", () => {
    const chain = [1, 2, 3, 4, 5].map((n): RotationAction => ({ operator: build.operator, skill: `chr_0016_laevat_attack${n}` }));
    for (const assume of [{}, { "sp-regen": "ticks" }]) {
      const full = createContext(data, scenario({ start: 100, max: 700 }, assume));
      const half = createContext(data, scenario({ start: 100, max: 700, gainScale: 0.5 }, assume));
      // The chain's grants (its Final Strike's SP): half as much under the scale.
      const gained = (c: ReturnType<typeof createContext>) => {
        const s = advance(c, chain.reduce((st, a) => apply(c, st, a), init(c)), 30 * 10);
        return Object.values(s.spGained).reduce((t, o) => t + Object.values(o).reduce((a, b) => a + b, 0), 0);
      };
      expect(gained(full)).toBeGreaterThan(0);
      expect(gained(half)).toBeCloseTo(gained(full) / 2, 9);
    }
  });
});
