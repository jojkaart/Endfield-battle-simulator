// scripts/data-ls.ts (round 28, the stages report point 1): the data sources' files at a kept version's pins, fetched
// or not, from the checkouts' git trees (blob-filtered, so offline).
import { describe, expect, it } from "vitest";
import { fetchGlob, pathMatches } from "../scripts/data-ls.ts";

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
});
