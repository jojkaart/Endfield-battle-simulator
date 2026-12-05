// scripts/fetch-data.ts (round 10: from fetch-data.sh): the sparse patterns and the "every file there" check.

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { globMatches, nodeTypeLines, patternsOf, withWorktreeTables, worktreePaths } from "../scripts/fetch-data.ts";

const dir = mkdtempSync(join(tmpdir(), "efsim-fetch-data-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("fetch-data", () => {
  it("makes a pattern per table and per JSON glob, from the submodule's root", () => {
    const t = { tables: ["SkillPatchTable", "CharacterTable"], json: { SkillData: ["wpn_*"], BuffData: ["buff_common_*"] } };
    expect(patternsOf(t, "TableCfg", "Json")).toEqual({
      files: ["/TableCfg/SkillPatchTable.json", "/TableCfg/CharacterTable.json"],
      globs: ["/Json/SkillData/wpn_*.json", "/Json/BuffData/buff_common_*.json"],
    });
    expect(patternsOf(t, "tableCfg").globs).toEqual([]);
  });

  // Round 48 (the round-46-structure report point 3): the main checkout's plain run kept a worktree's --union only
  // until its next run; now its sparse paths take every live worktree's tables.json, until the worktree is removed.
  it("keeps every live worktree's tables.json entries in the main checkout's list, naming the worktrees that add one", () => {
    expect(worktreePaths("worktree /m\nHEAD abc\nbranch refs/heads/main\n\nworktree /m/.claude/worktrees/a\nHEAD def\ndetached\n")).toEqual(["/m", "/m/.claude/worktrees/a"]);
    const own = { tables: ["SkillPatchTable"], json: { SkillData: ["wpn_*"] } };
    const r = withWorktreeTables(own, [
      { path: "/w/a", tables: { tables: ["SkillPatchTable"], json: { SkillData: ["wpn_*"], LevelScriptData: ["dung02_bdg007/*"] } } },
      { path: "/w/b", tables: own },
      { path: "/w/gone", tables: null },
    ]);
    expect(r.tables).toEqual({ tables: ["SkillPatchTable"], json: { SkillData: ["wpn_*"], LevelScriptData: ["dung02_bdg007/*"] } });
    expect(r.adding).toEqual([{ path: "/w/a", added: ["LevelScriptData/dung02_bdg007/*"] }]);
    expect(withWorktreeTables(own, [])).toEqual({ tables: own, adding: [] });
  });

  it("matches a glob's last part against the files of its folder", () => {
    mkdirSync(join(dir, "Json", "SkillData"), { recursive: true });
    writeFileSync(join(dir, "Json", "SkillData", "wpn_sword_01.json"), "{}");
    expect(globMatches(dir, "/Json/SkillData/wpn_*.json")).toBe(true);
    expect(globMatches(dir, "/Json/SkillData/chr_*.json")).toBe(false);
    expect(globMatches(dir, "/Json/BuffData/buff_*.json")).toBe(false);
    // A dot in the name is literal.
    expect(globMatches(dir, "/Json/SkillData/wpn_sword_01xjson")).toBe(false);
  });

  // Round 29 (the lead's 2026-12-01 episodes: buff_tower_* and the Hard 11 boss buffs each broke skillTypes.test.ts in
  // every worktree): the fetch names the node types its covered files bring that skillTypes.ts doesn't list.
  it("names the covered files' node types skillTypes.ts doesn't list, and only the covered files'", () => {
    const data = join(dir, "types");
    mkdirSync(join(data, "Json", "BuffData"), { recursive: true });
    writeFileSync(join(data, "Json", "BuffData", "buff_tower_023_x.json"), JSON.stringify({ a: [{ $type: "Beyond.Gameplay.Actions.BrandNewAction, Assembly" }, { $type: "Beyond.X.DamageAction", isEnable: true }] }));
    writeFileSync(join(data, "Json", "BuffData", "buff_other_x.json"), JSON.stringify({ a: { $type: "Beyond.Gameplay.Actions.OtherNewAction, Assembly" } }));
    const lines = nodeTypeLines(data, { tables: [], json: { BuffData: ["buff_tower_*"] } });
    expect(lines[0]).toContain("node types not listed in packages/data/src/skillTypes.ts");
    expect(lines[0]).toContain("BrandNewAction (e.g. BuffData/buff_tower_023_x.json)");
    expect(lines.join("\n")).not.toContain("OtherNewAction");
    expect(lines[1]).toContain("no covered file holds");
    expect(nodeTypeLines(data, { tables: [], json: { BuffData: ["buff_none_*"] } })).toEqual([`node types: no covered SkillData or BuffData file under ${data}`]);
  });
});
