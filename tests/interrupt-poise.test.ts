// Round 74 (agent B): an enemy's interrupted weakness deals Stagger (EnemyData.weaknessPoise: SkillData
// SetWeaknessAction's interrupted buff, its DamageAction's poise_value). Hard 11's boss takes 100 four times a fight
// inside its ×1.5 break phase (each log's four unlisted 150 drops: 600 of the 980 bar), which the unaided simulation
// never dealt, so it never left the ×0.1 phase. The simulation deals it as an enemy action `interrupt` (timeline
// resources.ts interruptPoise) at the frames the log's bar shows (packages/logs stage.ts loggedInterrupts).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { advance, createContext, FPS, init, setPoise, type Build, type EnemyActionSpec, type TimelineScenario } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { loggedInterrupts, stageFactorsOf, type LogFixture } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();
const HARD11 = "eny_0090_wgabyss_hdg011";
const RODIN = "eny_0051_rodin";
const laevatain = JSON.parse(readFileSync(new URL("../examples/laevatain-forgeborn.json", import.meta.url), "utf8")) as Build;

describe("EnemyData.weaknessPoise", () => {
  it("reads each weakness skill's poise_value: Hard 11's boss 100, the Rodin 20, the Si boss 15 and 20", () => {
    expect(data.enemies[HARD11]?.weaknessPoise).toEqual([100]);
    expect(data.enemies[RODIN]?.weaknessPoise).toEqual([20]);
    expect(data.enemies["eny_0134_jsspsi"]?.weaknessPoise).toEqual([15, 20]);
  });
});

describe("an enemy action `interrupt`", () => {
  const scenario = (enemyActions: readonly EnemyActionSpec[]): TimelineScenario => ({
    team: [laevatain],
    target: { enemy: HARD11, level: 90 },
    durationFrames: 20 * FPS,
    rotation: [],
    options: { crit: "never" },
    controlled: laevatain.operator,
    enemyActions,
  });
  const barAt = (actions: readonly EnemyActionSpec[], poise?: number) => {
    const ctx = createContext(data, scenario(actions));
    const st = advance(ctx, poise === undefined ? init(ctx) : setPoise(ctx, init(ctx), poise), 5 * FPS);
    return st;
  };

  it("deals its poise × the enemy's Stagger taken, the break phase's ×1.5 included", () => {
    expect(barAt([{ kind: "interrupt", at: [10], poise: 100, logTimed: true }]).stagger.poise).toBeCloseTo(880, 6);
    const st = barAt([{ kind: "breakPhase", at: [0], logTimed: true }, { kind: "interrupt", at: [10], poise: 100, logTimed: true }]);
    expect(st.stagger.poise).toBeCloseTo(830, 6);
  });

  // Hard 11's boss before its phase: State_Normal_hdg010's PoiseDamageTakenScalar formulaItem 4 × 0.2 (the logs'
  // Stagger before the phase: Perlica's combo 2 for 10). Only where the scenario plays the phase (an enemy action
  // `breakPhase`): the log check's replay, which follows the log's bars, keeps ×1.
  it("takes the calm state's ×0.2 before a phase the scenario plays", () => {
    expect(data.enemies[HARD11]?.breakPhases?.map((p) => p.calmPoiseTaken)).toEqual([0.2]);
    const st = barAt([{ kind: "breakPhase", at: [100], logTimed: true }, { kind: "interrupt", at: [10], poise: 100, logTimed: true }]);
    expect(st.stagger.poise).toBeCloseTo(960, 6);
  });

  it("breaks the bar, ending the break phase, and deals nothing while the enemy is Staggered", () => {
    const st = barAt([{ kind: "breakPhase", at: [0], logTimed: true }, { kind: "interrupt", at: [10, 20], poise: 100, logTimed: true }], 100);
    expect(st.stagger.until).not.toBeNull();
    expect(st.breakPhase?.[0]?.until).toBe(10);
    expect(st.stagger.poise).toBe(0);
  });
});

describe("loggedInterrupts", () => {
  // A logged hit with a Stagger record: the bar after it and what it dealt.
  const hit = (t: number, bar: number, dealt: number) => ({ t, poise: { bar, dealt } }) as unknown as LogFixture["hits"][number];

  it("finds Hard 11's 100 (×1.5 in the phase) in a bar drop no kit Stagger explains, and none in one that fits no value", () => {
    const fx = devFixture("c6d8");
    const phase = stageFactorsOf(fx).find((w) => w.endsAtBreak !== undefined);
    if (!phase) throw new Error("c6d8 has a break phase");
    const t = phase.from + 1000;
    const hits = [hit(t, 900, 10), hit(t + 2000, 740, 10), hit(t + 4000, 690, 10)];
    const found = loggedInterrupts(data, { ...fx, hits }, () => 0);
    expect(found).toEqual([{ t: t + 2000, from: t, poise: 100, count: 1, drop: 150, kit: 0 }]);
    // The kit's own Stagger between the two bars is taken out first: 150 of kit Stagger leaves no interrupt.
    expect(loggedInterrupts(data, { ...fx, hits }, (a) => (a === t ? 100 : 0))).toEqual([]);
  });

  it("finds the Rodin's 20 (two at once too), and nothing for an enemy without a weakness skill", () => {
    const fx = devFixture("7e19");
    expect(fx.enemy.id.startsWith(RODIN)).toBe(true);
    const hits = [hit(1000, 500, 10), hit(2000, 480, 0), hit(3000, 440, 0)];
    expect(loggedInterrupts(data, { ...fx, hits }, () => 0).map((x) => [x.poise, x.count])).toEqual([[20, 1], [20, 2]]);
    const other = Object.keys(data.enemies).find((id) => !data.enemies[id]?.weaknessPoise);
    if (!other) throw new Error("an enemy without a weakness skill");
    expect(loggedInterrupts(data, { ...fx, enemy: { ...fx.enemy, id: other }, hits }, () => 0)).toEqual([]);
  });
});
