// Round 45 (resources): the team's ultimate energy a stage starts it with (GameData.stageEnergy: full on every
// boss-rush stage, from the logs, and on Tower 19, by its text) and the Si boss's revival (EnemyData.revival: its life's
// end sends the level `bossturn`, which the logs show refilling every operator's bar; engine resources.ts reviveTeam).
// The log check's replay reads both from the fixture (packages/logs stage.ts fixtureStartEnergy and
// fixtureRevivals); a simulation from its scenario (startEnergy, an enemy action `revival`).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { advance, apply, createContext, init, levelRevivalAnswer, maxEnergy, REVIVAL_SOURCE, REVIVAL_SP_SOURCE, secondsOf, spAt, spStart, type Build, type RotationAction, type TimelineScenario } from "@efsim/engine";
import { BOSS_RUSH_CATEGORY, levelScriptSignals, loadGameData, readTable } from "@efsim/data";
import { devFixtures, fixtureData, fixtureRevivals, fixtureStartEnergy, logBuffReplay } from "@efsim/logs";

const data = loadGameData();
const SI_BOSS = "eny_0134_jsspsi";

describe("a stage's start energy in the data", () => {
  it("is full on every boss-rush stage and Tower 19's three, on no other", () => {
    const stages = readTable("rmxlinux", "DungeonTable") as Record<string, { dungeonCategory?: string }>;
    const rush = Object.keys(stages).filter((id) => stages[id]?.dungeonCategory === BOSS_RUSH_CATEGORY);
    expect(rush.length).toBeGreaterThan(20);
    expect(Object.keys(data.stageEnergy ?? {}).sort()).toEqual([...rush, "indie_battletower019", "indie_battletower019_ex", "indie_battletower019_s"].sort());
    expect(Object.values(data.stageEnergy ?? {}).every((e) => e.start === "full")).toBe(true);
  });

  it("Tower 19's stages say so in their feature text", () => {
    const stages = readTable("rmxlinux", "DungeonTable") as Record<string, { featureDesc: { id: number } }>;
    const i18n = readTable("rmxlinux", "I18nTextTable_EN") as Record<string, string>;
    for (const id of ["indie_battletower019", "indie_battletower019_ex", "indie_battletower019_s"]) {
      const text = String(i18n[String(stages[id]?.featureDesc.id)] ?? "").replace(/<@[^>]*>|<\/>/g, "");
      expect(text, id).toContain("Operators enter battle with max Ultimate Energy");
    }
  });

  it("a fixture's start energy is its stage's: full for 3f78's team (a boss rush) and 9c0b's (Tower 19), none on Tower 15 (00ae)", () => {
    const of = (id: string) => {
      const [d] = devFixtures({ ids: [id] });
      if (!d) throw new Error(`${id} is a development log`);
      return { fx: d.fx, energy: fixtureStartEnergy(data, d.fx) };
    };
    const rush = of("3f78");
    expect(rush.energy).toEqual(Object.fromEntries(rush.fx.team.map((b) => [b.operator, "full"])));
    expect(of("9c0b").energy).toBeDefined();
    expect(of("00ae").energy).toBeUndefined();
  });

  it("verified dbae (a mini boss rush, full from the start): Liino's 2.95 s press isn't inferred beside her 5.70 s placed ultimate", () => {
    const [d] = devFixtures({ ids: ["dbae"] });
    if (!d) throw new Error("dbae is a development log");
    expect(fixtureStartEnergy(data, d.fx)).toBeDefined();
    const { replay } = logBuffReplay(fixtureData(data, d.fx), d.fx);
    // replayrun.ts inferredPress: a placed cast of the same skill before the evidence hit gives the buff itself.
    expect([...replay.inferred.values()].filter((why) => why.includes("liino"))).toEqual([]);
  });
});

describe("the Si boss's revival", () => {
  it("is read from its passive: CheckHp ≤ 1 sends the level bossturn; no other enemy has one", () => {
    expect(Object.values(data.enemies).filter((e) => e.revival).map((e) => e.id)).toEqual([SI_BOSS]);
    // Round 47: the level script's answer on the cutscene's exit (dung02_bdg007, the three stages' scene).
    expect(data.enemies[SI_BOSS]?.revival).toEqual({ skill: "eny_0134_jsspsi_passive_phase_ctrl", signal: "bossturn", level: { comboReset: true, sp: "start" } });
  });

  it("the level script's team effects: ResetComboSkill and SetAtbValue to the initial value on the cutscene's exit", () => {
    const r = levelScriptSignals("dung02_bdg007", "bossturn");
    if (r.kind !== "read") throw new Error(`dung02_bdg007: ${r.kind}`);
    expect(r.handlers.map((h) => h.team)).toEqual([{ comboReset: true, sp: "start", atExit: true }]);
  });

  it("spStart is the fight's starting SP: drivers.ts initialState's, under sp-start and a stage's own SP", () => {
    const build = JSON.parse(readFileSync(new URL("../examples/si-jade-vessel.json", import.meta.url), "utf8")) as Build;
    const base: TimelineScenario = { team: [build], target: { enemy: SI_BOSS, level: 90, controlImmune: false }, durationFrames: 30 * 30, rotation: [], options: { crit: "never", assume: {} } };
    for (const scenario of [base, { ...base, options: { ...base.options, assume: { "sp-start": "full" } } }, { ...base, stageSp: { start: 700, max: 700 } }]) {
      const ctx = createContext(data, scenario);
      expect(spStart(ctx)).toBe(init(ctx).sp);
    }
  });

  it("is at the first away stretch where the damage reaches its Max HP: one in every development Si-boss fight", () => {
    const si = devFixtures({ dirs: ["verified", "pending"] }).filter(({ fx }) => fx.enemy.id === SI_BOSS);
    expect(si.length).toBeGreaterThanOrEqual(9);
    for (const { short, fx } of si) expect(fixtureRevivals(data, fx), short).toHaveLength(1);
    const [d] = devFixtures({ ids: ["3f78"] });
    expect(fixtureRevivals(data, d?.fx as NonNullable<typeof d>["fx"])).toEqual([{ lifeEnd: 22689, back: 43459 }]);
    // Another enemy has none.
    const [tower] = devFixtures({ ids: ["00ae"] });
    expect(fixtureRevivals(data, tower?.fx as NonNullable<typeof tower>["fx"])).toEqual([]);
  });

  it("in a simulation: an enemy action `revival` fills every bar; an enemy without one refuses it", () => {
    const build = JSON.parse(readFileSync(new URL("../examples/si-jade-vessel.json", import.meta.url), "utf8")) as Build;
    const scenario = (enemy: string, enemyActions?: TimelineScenario["enemyActions"]): TimelineScenario => ({
      team: [build],
      target: { enemy, level: 90, controlImmune: false },
      durationFrames: 30 * 30,
      rotation: [],
      options: { crit: "never", assume: {} },
      ...(enemyActions ? { enemyActions } : {}),
    });
    const ctx = createContext(data, scenario(SI_BOSS, [{ kind: "revival", at: [60] }]));
    const battle: RotationAction = { operator: build.operator, skill: "chr_0036_jsspsi_normal_skill" };
    const st = apply(ctx, init(ctx), battle);
    expect(st.energy[build.operator]).toBeLessThan(maxEnergy(ctx, build.operator));
    // The action runs on the enemy's clock: the battle skill's own stop holds it past frame 60.
    const after = advance(ctx, st, 30 * 10);
    expect(after.energy[build.operator]).toBe(maxEnergy(ctx, build.operator));
    expect(after.energyGained[build.operator]?.[REVIVAL_SOURCE]).toBeGreaterThan(0);
    const rodin = createContext(data, scenario("eny_0051_rodin", [{ kind: "revival", at: [60] }]));
    expect(() => advance(rodin, init(rodin), 30 * 10)).toThrow(/has no revival/);
  });

  it("in a simulation: the revival's level answer sets the team's SP to its start and resets the combo skills", () => {
    const build = JSON.parse(readFileSync(new URL("../examples/si-jade-vessel.json", import.meta.url), "utf8")) as Build;
    const scenario: TimelineScenario = { team: [build], target: { enemy: SI_BOSS, level: 90, controlImmune: false }, durationFrames: 30 * 30, rotation: [], options: { crit: "never", assume: {} } };
    const ctx = createContext(data, scenario);
    const combo = ctx.kits.get(build.operator)?.skills.find((s) => s.kind === "combo");
    if (!combo) throw new Error("Si has a combo skill");
    const st = { ...init(ctx), frame: 90, sp: 40, spReturned: 20, readyAt: { [combo.skillId]: 600 }, comboWindow: { [build.operator]: { from: 80, until: 200, count: 1 } } };
    const out = levelRevivalAnswer(ctx, st, 90);
    expect(out.sp).toBe(spStart(ctx));
    expect(out.spReturned).toBe(0);
    expect(out.readyAt[combo.skillId]).toBe(90);
    expect(out.comboWindow[build.operator]).toBeUndefined();
    expect(out.spSets).toEqual([{ frame: 90, from: 40, to: spStart(ctx), source: REVIVAL_SP_SOURCE }]);
    // Regeneration goes on from the set value.
    expect(spAt(out, 90 + 30 * 5)).toBeGreaterThan(spStart(ctx));
    // An enemy without a revival's level answer: nothing.
    const rodin = createContext(data, { ...scenario, target: { ...scenario.target, enemy: "eny_0051_rodin" } });
    expect(levelRevivalAnswer(rodin, st, 90)).toBe(st);
  });

  it("3f78: the team's SP set to 200 the frame after the life's end, and the two battle skills after the return paid (no TOPUP)", () => {
    const [d] = devFixtures({ ids: ["3f78"] });
    if (!d) throw new Error("3f78 is a development log");
    const { replay } = logBuffReplay(fixtureData(data, d.fx), d.fx);
    // Round 46: 2 TOPUPs, 20 SP, at 51.07 and 52.00 s, the team's SP regenerated from 52.7 through the stretch.
    expect(replay.spTopUps).toEqual([]);
    const last = replay.stateAt(Math.max(...replay.hits.map((h) => h.frame)));
    expect(last?.spSets?.map((s) => ({ s: secondsOf(s.frame).toFixed(2), to: s.to }))).toEqual([{ s: "22.73", to: 200 }]);
  });

  it("3f78 and 4a64: every later ultimate has a full bar at its logged press, the first ones too", () => {
    for (const id of ["3f78", "4a64"]) {
      const [d] = devFixtures({ ids: [id] });
      if (!d) throw new Error(`${id} is a development log`);
      const { replay } = logBuffReplay(fixtureData(data, d.fx), d.fx);
      const ults = replay.ultimates ?? [];
      expect(ults.length, id).toBeGreaterThanOrEqual(7);
      for (const u of ults) expect(u.energy, `${id} ${u.operator} at ${secondsOf(u.frame).toFixed(2)} s`).toBeGreaterThan(u.cost - 0.01);
      // The presses after the boss's return took the revival's energy.
      expect(ults.some((u) => !u.first && (u.sources[REVIVAL_SOURCE] ?? 0) > 0), id).toBe(true);
    }
  });
});
