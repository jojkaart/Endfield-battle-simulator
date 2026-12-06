// Which of a stage's paramList keys a reader models (packages/logs stagereads.ts; round 34, the round-36-refresh report
// point 1: Tower 25's combo +50% was found from a ×1.500 mismatch, 40 minutes into a refresh's first checks).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { screenDetail, stageParamReads, unreadStageParams } from "@efsim/logs";
import { stageCensusView, unfetchedEnemyLines } from "../packages/cli/src/enemyview.ts";

const data = loadGameData();

// Round 54 (the round-53-stage report point 4): the census ends with the fought enemies' files not fetched, as globs.
describe("the stages census's unfetched enemy files", () => {
  it("names each enemy's unfetched BuffData and SkillData by its number and short name, and their globs", () => {
    const files = ["Json/BuffData/buff_eny_0081_guard.json", "Json/SkillData/eny_0081_ruanyi_skill1.json", "Json/BuffData/buff_common_mini_poise_break_ruanyi.json", "Json/SkillData/eny_0075_lbroshan_a.json", "Json/BuffData/buff_tower_024.json", "Json/Other/eny_0081.json"];
    const lines = unfetchedEnemyLines(["eny_0081_ruanyi", "eny_0099_none"], files, (f) => f.includes("poise_break"));
    expect(lines[0]).toMatch(/^The fought enemies' BuffData \/ SkillData not fetched \(1 of 2 enemies/);
    expect(lines.slice(1)).toEqual(["  eny_0081_ruanyi: 2 file(s): Json/BuffData/buff_eny_0081*, Json/SkillData/eny_0081*", "  the globs for tables.json: Json/BuffData/buff_eny_0081* Json/SkillData/eny_0081*"]);
    expect(unfetchedEnemyLines(["eny_0081_ruanyi"], files, () => true)[0]).toMatch(/every file the source holds is fetched/);
    expect(unfetchedEnemyLines(["eny_0081_ruanyi"], null, () => true)[0]).toMatch(/no git tree/);
  });
});

describe("a stage's params by their readers", () => {
  it("names the reader of each modelled key: team buff, status rules, team SP, SP gain modifier, the enemy's attributes", () => {
    const reader = (stage: string, enemy: string) => Object.fromEntries(stageParamReads(data, stage, enemy).map((r) => [r.key, r.reader?.split(" (")[0] ?? null]));
    expect(reader("indie_battletower025_ex", "eny_0048_hvybow_tower025")).toEqual({ dmg: "stage team buff buff_tower_025_combo_cd_down_on_combo", cd: "stage team buff buff_tower_025_combo_cd_down_on_combo", max_stack: "stage team buff buff_tower_025_combo_cd_down_on_combo", atb: "stage team buff buff_tower_025_combo_cd_down_on_combo" });
    expect(reader("indie_battletower024_ex", "eny_0075_lbroshan_tower024")).toEqual({ atb1: "stage status rules", atb2: "stage status rules" });
    expect(reader("indie_battletower016_ex", "eny_0124_kltdcap_tower016")).toEqual({ atb_max: "stage SP", get_atb_reduce: "stage SP" });
    expect(reader("indie_battletower021_ex", "eny_0114_jzmking_tower021")).toEqual({ atb: "stage SP gain modifier" });
    expect(reader("indie_battletower007_ex", "eny_0082_hsbear_race007")).toEqual({ resist_enhance: "the enemy's own attributes" });
  });

  it("says NOT READ for a key no reader takes, in the census and the screen (Tower 19's shield stacks, read since round 38, under data whose shield holds 5)", () => {
    expect(unreadStageParams(stageParamReads(data, "indie_battletower019_ex", "eny_0127_bigents_tower019"))).toBe("");
    const id = "eny_0127_bigents_tower019";
    const enemy = data.enemies[id];
    if (!enemy?.openingShield) throw new Error(`${id}: no opening shield`);
    const other = { ...data, enemies: { ...data.enemies, [id]: { ...enemy, openingShield: { ...enemy.openingShield, stacks: 5 } } } };
    const reads = stageParamReads(other, "indie_battletower019_ex", id);
    expect(unreadStageParams(reads)).toBe("shieldstack 3");
    // The census reads each log with its own version's data, so it takes the real data: Tower 19 modelled now.
    const census = stageCensusView(data);
    expect(census).not.toMatch(/^NOT MODELLED indie_battletower019_ex/m);
    expect(census).not.toMatch(/^NOT MODELLED indie_battletower025_ex/m);
    const detail = { battle: { id: "x", dungeonContextId: "indie_battletower019_ex", bossKey: "eny_0127_bigents_tower019" } };
    const check = screenDetail(other, "x", detail).checks.find((c) => c.rule === "stage rules");
    expect(check).toMatchObject({ ok: false, required: false });
    expect(check?.text).toContain("shieldstack 3");
  });
});
