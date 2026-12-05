// A stage's level script (packages/data levelScript.ts; round 46, the round-45-resources report point 4): what the Si
// boss's level does with its life's-end signal `bossturn`, read from Json/LevelScriptData/dung02_bdg007 (tables.json
// json.LevelScriptData), and `gamedata enemy`'s line for it; fetch-data's --union of two tables.json lists.
import { describe, expect, it } from "vitest";
import { isLevelScriptListed, levelScriptGlob, levelScriptSignals } from "@efsim/data";
import { levelScriptLines } from "../packages/cli/src/enemyview.ts";
import { tablesUnion } from "../scripts/fetch-data.ts";

describe("level scripts", () => {
  it("reads the Si boss's bossturn: a cutscene, the boss's second phase, and on its exit the combo skills and team SP reset", () => {
    const r = levelScriptSignals("dung02_bdg007", "bossturn");
    expect(r.kind).toBe("read");
    if (r.kind !== "read") return;
    // The three script files of the fight hold the same handler; none of its actions gives ultimate energy.
    expect(r.handlers).toHaveLength(1);
    const h = r.handlers[0] as (typeof r.handlers)[number];
    expect(h.files).toEqual(["54200010001", "54200010002", "54200010003"]);
    expect(h.actions).toContain("AddBuffToTargetFromGodEntity buff_eny_0134_jsspsi_second");
    expect(h.actions).toContain("StartCutsceneAndTeleportAction cutscene_e12m5_2");
    expect(h.onCutsceneExit).toEqual([{ cutscene: "cutscene_e12m5_2", actions: ["ResetComboSkill", "SetAtbValue (the team's SP to its initial value)"] }]);
    expect([...h.actions, ...h.onCutsceneExit.flatMap((c) => c.actions)].filter((a) => /energy|usp|ultimate/i.test(a))).toEqual([]);
  });

  it("says a scene tables.json doesn't list isn't fetched, with its glob", () => {
    expect(isLevelScriptListed("dung02_bdg007")).toBe(true);
    expect(isLevelScriptListed("no_such_scene")).toBe(false);
    expect(levelScriptSignals("no_such_scene")).toEqual({ kind: "not listed", scene: "no_such_scene", glob: levelScriptGlob("no_such_scene") });
    expect(levelScriptLines("no_such_scene", "bossturn", new Set())[0]).toMatch(/not fetched: packages\/data\/tables\.json lists no Json\/LevelScriptData\/no_such_scene\/\*/);
  });

  it("gamedata enemy prints a scene's handler once per scene", () => {
    const shown = new Set<string>();
    const first = levelScriptLines("dung02_bdg007", "bossturn", shown);
    expect(first[0]).toMatch(/level script dung02_bdg007 .*on `bossturn` \(54200010001, 54200010002, 54200010003\): DoOnce → StartCutsceneAndTeleportAction/);
    expect(first[1]).toMatch(/on the exit of cutscene_e12m5_2: ResetComboSkill → SetAtbValue/);
    expect(levelScriptLines("dung02_bdg007", "bossturn", shown)).toEqual(["      level script dung02_bdg007 (DungeonTable sceneId) on `bossturn`: as above"]);
  });

  it("fetch-data --union joins two tables.json lists, each entry once", () => {
    const main = { tables: ["A", "B"], json: { SkillData: ["x*"], BuffData: ["b*"] } };
    const tree = { tables: ["B", "C"], json: { SkillData: ["x*", "y*"], LevelScriptData: ["scene/*"] } };
    expect(tablesUnion(main, tree)).toEqual({ tables: ["A", "B", "C"], json: { SkillData: ["x*", "y*"], BuffData: ["b*"], LevelScriptData: ["scene/*"] } });
  });
});
