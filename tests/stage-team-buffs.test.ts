// A stage's buff on the team (EnemyData.teamBuff; packages/data stageRules.ts STAGE_TEAM_BUFFS; the timeline's hooks
// stage.ts stageTeamModifiers and timeline/stagerules.ts withStageCast). Tower 25's Pierced File stages (round 36):
// buff_tower_025_combo_cd_down_on_combo, "Combo Skill DMG Dealt +50% [dmg 0.5]. When casting a combo skill, the entire
// team gains Combo Skill Cooldown Reduction +4% [cd 0.04] (max stacks of this effect: 40 [max_stack 40]) and recovers
// 10 [atb 10] SP." Its evidence, the six development logs on the stage: 589 of 798 non-crit combo hits at exactly +0.5
// in the DMG-bonus zone before it (scripts/probes/stages/tower25-combo.ts), 100 combo casts before the replay's own
// cooldown had them ready (`zmdlogs decisions --kind COOLDOWN`), 9 with the layers added up, 1 with each ×0.96 (round 95).
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { advance, apply, Attr, createContext, fightModifiers, init, STAGE_CAST_SP_SOURCE, withStageCast, type TimelineScenario } from "@efsim/engine";
import { devFixtures, unlistedModifiers, type LogFixture } from "@efsim/logs";
import { loadGameData, readTable, STAGE_TEAM_BUFFS } from "@efsim/data";
import { readScenario } from "@efsim/cli";
import { enemyView } from "../packages/cli/src/enemyview.ts";

const data = loadGameData();
const ENEMY = "eny_0048_hvybow_tower025";
const ROOT = new URL("..", import.meta.url).pathname;

describe("the stage team buffs in the data", () => {
  it("only Tower 25's enemy carries one, read from its BuffData with the stages' numbers (not the buff's own 1, 0.06, 30)", () => {
    const withBuff = Object.values(data.enemies).filter((e) => e.teamBuff).map((e) => e.id);
    expect(withBuff).toEqual([ENEMY]);
    expect(data.enemies[ENEMY]?.teamBuff).toEqual({
      buff: "buff_tower_025_combo_cd_down_on_combo",
      damage: { skillType: "combo", value: 0.5 },
      onCast: { skillType: "combo", sp: 10, spKind: "natural", layer: { buff: "buff_tower_025_combo_cd_down", attr: Attr.ComboSkillCooldownReduction, value: 0.04, maxLayers: 40 } },
    });
    // Its template, which other stages list (the takestwo and actmonster stages, Tower 8), has none.
    expect(data.enemies["eny_0048_hvybow"]?.teamBuff).toBeUndefined();
  });

  it("every stage it stands for says so in its feature text, and only those list its enemy", () => {
    const stages = readTable("rmxlinux", "DungeonTable") as Record<string, { enemyIds: string[]; featureDesc: { id: number } }>;
    const i18n = readTable("rmxlinux", "I18nTextTable_EN") as Record<string, string>;
    const tower25 = ["indie_battletower025", "indie_battletower025_ex", "indie_battletower025_s"];
    for (const [buff, spec] of Object.entries(STAGE_TEAM_BUFFS)) {
      const own = Object.entries(stages).filter(([id]) => id.startsWith(spec.stages));
      expect(own.map(([id]) => id).sort(), buff).toEqual(tower25);
      for (const [id, s] of own) {
        const text = String(i18n[String(s.featureDesc.id)] ?? "").replace(/<@[^>]*>|<\/>/g, "");
        for (const line of spec.text) expect(text, id).toContain(line);
      }
    }
    expect(Object.entries(stages).filter(([, s]) => s.enemyIds.includes(ENEMY)).map(([id]) => id).sort()).toEqual(tower25);
  });

  it("`gamedata enemy` says it is modelled, with its numbers (the round-36-refresh report point 1)", () => {
    expect(enemyView(data, ENEMY)).toContain("  stage team buff (modelled: packages/data stageRules.ts loadStageTeamBuffs): buff_tower_025_combo_cd_down_on_combo: combo DMG +0.5 (damageBonus zone, engine stage.ts stageTeamModifiers); each combo cast: 10 natural SP, a layer of buff_tower_025_combo_cd_down on the team (attribute 100 +0.04, at most 40)");
  });
});

describe("a simulation against the stage's enemy", () => {
  const base = readScenario(join(ROOT, "examples/si-laevatain-liino-gilberta.scenario.json"));
  const scenario: TimelineScenario = { ...base, target: { ...base.target, enemy: ENEMY } };
  const ctx = createContext(data, scenario);
  let st = init(ctx);
  for (const a of scenario.rotation) st = apply(ctx, st, a);
  st = advance(ctx, st, scenario.durationFrames);
  const combos = st.casts.filter((c) => ctx.kits.get(c.operator)?.skills.find((s) => s.skillId === c.skill)?.kind === "combo");
  const cast = (frame: number, operator: string, kind: "combo" | "battle") => ({ type: "cast" as const, frame, operator, skillId: "x", kind, finisher: false, controlled: true });

  it("has combo casts to read", () => {
    // Three since round 53 (Liino's combo after her own Cosmovoice bomb left the example: her reaction opens no window of hers).
    expect(combos.length).toBeGreaterThanOrEqual(3);
  });

  it("gives every member's combo hits +0.5 in the DMG-bonus zone, and no other enemy's fight", () => {
    for (const b of scenario.team) expect(ctx.modifiers.get(b.operator)).toContainEqual({ zone: "damageBonus", value: 0.5, skillType: "combo", source: "stage buff_tower_025_combo_cd_down_on_combo" });
    const plain = createContext(data, base);
    for (const b of scenario.team) expect(plain.modifiers.get(b.operator)?.some((m) => m.source.startsWith("stage "))).toBe(false);
    expect(plain.comboRates).toBeUndefined();
  });

  // Round 34 (the round-36-stage report point 1): one assembly of the fight-wide modifiers, read by the timeline and
  // by the log check's listing readings (enginecheck.ts unlistedModifiers), so a new one reaches both.
  it("gives the timeline and the listing's readings the same fight-wide modifiers (stage.ts fightModifiers)", () => {
    for (const b of scenario.team) expect(ctx.modifiers.get(b.operator)).toEqual(fightModifiers(data.enemies[ENEMY], scenario.options));
    const fx = (devFixtures({ ids: ["6271"] })[0] as { fx: LogFixture }).fx;
    expect(fx.enemy.id).toBe(ENEMY);
    expect(unlistedModifiers(fx, data.enemies[fx.enemy.id], 1000)).toEqual([...fightModifiers(data.enemies[ENEMY])]);
    expect(unlistedModifiers(fx, data.enemies[fx.enemy.id], 1000)).toContainEqual({ zone: "damageBonus", value: 0.5, skillType: "combo", source: "stage buff_tower_025_combo_cd_down_on_combo" });
  });

  it("gives 10 natural SP at each combo cast, credited to the caster", () => {
    const sp = Object.values(st.spGained).reduce((s, by) => s + (by[STAGE_CAST_SP_SOURCE] ?? 0), 0);
    expect(sp).toBe(10 * combos.length);
    for (const c of new Set(combos.map((x) => x.operator))) expect(st.spGained[c]?.[STAGE_CAST_SP_SOURCE]).toBe(10 * combos.filter((x) => x.operator === c).length);
  });

  it("puts a cooldown layer (attribute 100, +0.04) on the team at each combo cast, for the rest of the fight", () => {
    const layers = st.buffs.filter((b) => b.id === "buff_tower_025_combo_cd_down");
    expect(layers).toHaveLength(Math.min(40, combos.length));
    expect(layers.map((b) => b.appliedAt)).toEqual(combos.map((c) => c.frame).slice(-40));
    expect(layers.every((b) => b.target === "team" && b.expiresAt === Infinity && b.attrs?.[0]?.attr === 100 && b.attrs[0].value === 0.04)).toBe(true);
    expect(ctx.comboRates).toBe(true);
  });

  it("keeps at most 40 layers on a holder, whoever cast them, the oldest going; another skill type's cast gives nothing", () => {
    let s = init(ctx);
    for (let i = 0; i < 45; i++) s = withStageCast(ctx, s, cast(i, scenario.team[i % 2]?.operator as string, "combo"));
    const layers = s.buffs.filter((b) => b.id === "buff_tower_025_combo_cd_down");
    expect(layers).toHaveLength(40);
    expect(layers[0]?.appliedAt).toBe(5);
    expect(withStageCast(ctx, s, cast(50, scenario.team[0]?.operator as string, "battle"))).toBe(s);
  });

  it("multiplies a combo cooldown's length by 0.96 a layer, a layer added meanwhile shortening the rest (resources.ts comboRate)", () => {
    const op = scenario.team.find((b) => ctx.kits.get(b.operator)?.skills.some((s) => s.kind === "combo"))?.operator as string;
    const combo = ctx.kits.get(op)?.skills.find((s) => s.kind === "combo")?.skillId as string;
    // 10 layers: a 300-frame cooldown started at frame 100 lasts 300 × 0.96^10 = 199.4 frames.
    let s = init(ctx);
    for (let i = 0; i < 10; i++) s = withStageCast(ctx, s, cast(i, op, "combo"));
    s = { ...s, readyAt: { ...s.readyAt, [combo]: 100 + 300 * 0.96 ** 10 } };
    // Five more layers at frame 150: the 149.4 frames left shorten by 0.96^5 (not to a sum's 1.4 / 1.6).
    for (let i = 0; i < 5; i++) s = withStageCast(ctx, s, cast(150, op, "combo"));
    expect(s.readyAt[combo]).toBeCloseTo(150 + (300 * 0.96 ** 10 - 50) * 0.96 ** 5, 6);
  });

  it("at the cap of 40 layers a cooldown lasts 0.96^40 of its length, about a fifth", () => {
    const op = scenario.team.find((b) => ctx.kits.get(b.operator)?.skills.some((s) => s.kind === "combo"))?.operator as string;
    const combo = ctx.kits.get(op)?.skills.find((s) => s.kind === "combo")?.skillId as string;
    let s = init(ctx);
    s = { ...s, readyAt: { ...s.readyAt, [combo]: 1100 } };
    for (let i = 0; i < 45; i++) s = withStageCast(ctx, s, cast(100, op, "combo"));
    expect(s.readyAt[combo]).toBeCloseTo(100 + 1000 * 0.96 ** 40, 6);
  });
});
