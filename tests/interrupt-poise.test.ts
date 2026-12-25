// Round 74 (agent B): an enemy's interrupted weakness deals Stagger (EnemyData.weaknessPoise: SkillData
// SetWeaknessAction's interrupted buff, its DamageAction's poise_value). Hard 11's boss takes 100 four times a fight
// inside its ×1.5 break phase (each log's four unlisted 150 drops: 600 of the 980 bar), which the unaided simulation
// never dealt, so it never left the ×0.1 phase. The simulation deals it as an enemy action `interrupt` (timeline
// resources.ts interruptPoise) at the frames the log's bar shows (packages/logs stage.ts loggedInterrupts).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { advance, createContext, FPS, init, setPoise, type Build, type EnemyActionSpec, type LandedHit, type TimelineScenario } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { fixtureData, landedStaggerByMoment, landingStatusStagger, logBuffReplay, loggedInterrupts, loggedRefills, stageFactorsOf, type LogFixture } from "@efsim/logs";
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

  // Round 124: the logged bars show klbear's 30 (nine times) and 20, hvybow's 20, jzmking's 10, the other two's 20.
  it("reads what a weakness deals by itself or through a buff with a value of its own", () => {
    const of = (id: string) => data.enemies[id]?.weaknessPoise;
    expect(of("eny_0120_klbear_tower015")).toEqual([20, 30, 40, 80]);
    expect(of("eny_0048_hvybow_tower025")).toEqual([20]);
    expect(of("eny_0114_jzmking_tower021")).toEqual([10, 25]);
    expect(of("eny_0125_fdcentur")).toEqual([20]);
    expect(of("eny_0124_kltdcap")).toEqual([20]);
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

describe("loggedRefills", () => {
  const hit = (t: number, bar: number, dealt = 10, staggered = false) => ({ t, poise: { bar, dealt }, effects: staggered ? [{ buff: "buff_common_poise_break_damage_taken_scale" }] : [] }) as unknown as LogFixture["hits"][number];
  const refills = (hits: LogFixture["hits"], id = "7e19") => loggedRefills(data, { ...devFixture(id), hits });

  it("are the bar full again from above empty, or out of a Stagger shorter than the enemy's, not one that ran its length", () => {
    const start = hit(1000, 270);
    expect(refills([start, hit(5000, 100), hit(9000, 270)])).toEqual([9000]);
    expect(refills([start, hit(5000, 0), hit(8000, 270)])).toEqual([8000]);
    expect(refills([start, hit(5000, 0), hit(20000, 270)])).toEqual([]);
  });

  it("aren't the end of a Stagger that no line's bar shows, as a Lift's own breaks it", () => {
    const listing = { ...hit(5000, 0, 0, true), poise: undefined } as unknown as LogFixture["hits"][number];
    expect(refills([hit(1000, 270), hit(4000, 5), listing, hit(20000, 270)])).toEqual([]);
  });

  it("are Rhodagn's, a Stagger cut and his phase change (4e5e: both), and none where the simulation plays a revival", () => {
    const of = (id: string) => loggedRefills(data, devFixture(id)).map((t) => Math.round(t / 100) / 10);
    expect(of("7e19")).toEqual([33.2]);
    expect(of("4e5e")).toEqual([29.5, 42.2]);
    expect(of("3f78")).toEqual([]);
  });
});

describe("loggedInterrupts", () => {
  // A logged hit with a Stagger record: the bar after it and what it dealt.
  const none = () => [];
  const hit = (t: number, bar: number, dealt: number) => ({ t, poise: { bar, dealt } }) as unknown as LogFixture["hits"][number];

  it("finds Hard 11's 100 (×1.5 in the phase) in a bar drop no kit Stagger explains, and none in one that fits no value", () => {
    const fx = devFixture("c6d8");
    const phase = stageFactorsOf(fx).find((w) => w.endsAtBreak !== undefined);
    if (!phase) throw new Error("c6d8 has a break phase");
    const t = phase.from + 1000;
    const hits = [hit(t, 900, 10), hit(t + 2000, 740, 10), hit(t + 4000, 690, 10)];
    const found = loggedInterrupts(data, { ...fx, hits }, none);
    expect(found).toEqual([{ t: t + 2000, from: t, poise: 100, count: 1, drop: 150, kit: 0 }]);
    // The kit's own Stagger between the two bars is taken out first: 150 of kit Stagger leaves no interrupt.
    expect(loggedInterrupts(data, { ...fx, hits }, () => [0, 100, 0].map((before) => ({ at: 0, before })))).toEqual([]);
  });

  it("takes from a drop what lands at the later moment beyond what its lines account for", () => {
    const fx = devFixture("7e19");
    const hits = [hit(1000, 500, 10), hit(2000, 470, 10)];
    const read = (at: number) => loggedInterrupts(data, { ...fx, hits }, () => [{ at: 10, before: 0 }, { at, before: 0 }]).map((x) => [x.count, x.kit]);
    // The line's own 10 is no part of the drop above it; a Lift's 20 beside it is.
    expect(read(10)).toEqual([[1, 0]]);
    expect(read(30)).toEqual([]);
  });

  it("reads neither a Knock Down's own Stagger nor a triggered hit's as an interrupt", () => {
    // 7e19 6.32 and 25.81 s: a Knock Down's 10 and the guard's 10 beside the battle skill's; 3f78 9.69 s: 15 of
    // triggered hits that no line lists.
    const read = (id: string, of: (h: LandedHit) => boolean = () => true) => {
      const fx = devFixture(id);
      const versioned = fixtureData(data, fx);
      return loggedInterrupts(versioned, fx, landedStaggerByMoment(versioned, logBuffReplay(data, fx).replay.hits.filter(of))).map((x) => x.t / 1000);
    };
    expect(read("7e19")).toEqual([]);
    expect(read("7e19", (h) => h.inputs?.kind !== "status")).toHaveLength(2);
    expect(read("3f78")).toEqual([expect.closeTo(58.9, 1)]);
    expect(read("3f78", (h) => !h.fired)).toHaveLength(2);
  });

  it("finds the Rodin's 20 (two at once too), and nothing for an enemy without a weakness skill", () => {
    const fx = devFixture("7e19");
    expect(fx.enemy.id.startsWith(RODIN)).toBe(true);
    const hits = [hit(1000, 500, 10), hit(2000, 480, 0), hit(3000, 440, 0)];
    expect(loggedInterrupts(data, { ...fx, hits }, none).map((x) => [x.poise, x.count])).toEqual([[20, 1], [20, 2]]);
    const other = Object.keys(data.enemies).find((id) => !data.enemies[id]?.weaknessPoise);
    if (!other) throw new Error("an enemy without a weakness skill");
    expect(loggedInterrupts(data, { ...fx, enemy: { ...fx.enemy, id: other }, hits }, none)).toEqual([]);
  });
});

describe("landedStaggerByMoment", () => {
  it("counts each landing once: at the nearest moment within a frame, else before the next one", () => {
    const fx = devFixture("7e19");
    const hits = logBuffReplay(data, fx).replay.hits;
    const lift = hits.find((h) => h.inputs?.kind === "status" && h.inputs.reaction.kind === "knockdown");
    if (!lift) throw new Error("7e19 has a Knock Down");
    const ms = (frame: number) => (frame * 1000) / FPS;
    const read = (...frames: number[]) => landedStaggerByMoment(data, [lift])(frames.map(ms)).map((m) => [m.at, m.before]);
    const own = landingStatusStagger(data, lift);
    expect(own).toBeGreaterThanOrEqual(10);
    expect(read(lift.frame - 1, lift.frame)).toEqual([[0, 0], [own, 0]]);
    expect(read(lift.frame - 1, lift.frame + 1)).toEqual([[own, 0], [0, 0]]);
    expect(read(lift.frame - 9, lift.frame + 9)).toEqual([[0, 0], [0, own]]);
  });
});
