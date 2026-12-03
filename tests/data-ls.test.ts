// scripts/data-ls.ts (round 28, the stages report point 1): the data sources' files at a kept version's pins, fetched
// or not, from the checkouts' git trees (blob-filtered, so offline).
import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fetchGlob, pathMatches, sourceFilesNamed } from "../packages/data/src/sourcetree.ts";

describe("data-ls", () => {
  it("matches a substring case-insensitively, a glob against the whole path", () => {
    expect(pathMatches("Json/BuffData/buff_tower_023_no_guard.json", "BUFF_TOWER_023")).toBe(true);
    expect(pathMatches("Json/BuffData/buff_tower_023_no_guard.json", "Json/BuffData/buff_tower_*")).toBe(true);
    expect(pathMatches("Json/BuffData/buff_tower_023_no_guard.json", "buff_tower_*")).toBe(false);
    expect(pathMatches("Json/SkillData/x.json", "BuffData")).toBe(false);
  });

  // Round 29 (the round-30 stages report point 1): `--show --local` names the glob that would fetch a file not here.
  it("names the tables.json glob for a file: its folder and name to the first number", () => {
    expect(fetchGlob("Json/BuffData/buff_tower_023_no_guard_on_consume_inflict_enemy.json")).toBe("Json/BuffData/buff_tower_023*");
    expect(fetchGlob("Json/BuffData/buff_eny_0091_wgshoal_hdg010.json")).toBe("Json/BuffData/buff_eny_0091*");
    expect(fetchGlob("Json/Table/DungeonTable.json")).toBe("Json/Table/DungeonTable*");
  });

  // Round 35 (the round-37-stage report point 1): `gamedata enemy` counts a name's files the checkout's tree holds unfetched.
  it("splits a source's files of a name by fetched or not, from the checkout's tree", () => {
    const dir = mkdtempSync(join(tmpdir(), "sourcetree-"));
    const git = (...args: string[]) => execFileSync("git", args, { cwd: dir, encoding: "utf8" });
    try {
      git("init", "-q");
      git("config", "user.email", "t@example.invalid");
      git("config", "user.name", "t");
      mkdirSync(join(dir, "Json/BuffData"), { recursive: true });
      mkdirSync(join(dir, "Json/SkillData"), { recursive: true });
      for (const f of ["Json/BuffData/buff_eny_0127_bigents_a.json", "Json/SkillData/eny_0127_bigents_skill01.json", "Json/SkillData/eny_0127_bigents_skill02.json", "Json/BuffData/buff_other.json"]) writeFileSync(join(dir, f), "{}\n");
      git("add", ".");
      git("commit", "-q", "-m", "tree");
      rmSync(join(dir, "Json/SkillData"), { recursive: true });
      expect(sourceFilesNamed("BIGENTS", undefined, "rmxlinux", dir)).toEqual({ fetched: ["Json/BuffData/buff_eny_0127_bigents_a.json"], unfetched: ["Json/SkillData/eny_0127_bigents_skill01.json", "Json/SkillData/eny_0127_bigents_skill02.json"], globs: ["Json/SkillData/eny_0127*"] });
      expect(sourceFilesNamed("bigents", undefined, "rmxlinux", join(dir, "..", "no-such-checkout-here"))).toBeNull();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
