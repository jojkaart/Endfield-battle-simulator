// scripts/data-ls.ts (round 28, the stages report point 1): the data sources' files at a kept version's pins, fetched
// or not, from the checkouts' git trees (blob-filtered, so offline).
import { describe, expect, it } from "vitest";
import { pathMatches } from "../scripts/data-ls.ts";

describe("data-ls", () => {
  it("matches a substring case-insensitively, a glob against the whole path", () => {
    expect(pathMatches("Json/BuffData/buff_tower_023_no_guard.json", "BUFF_TOWER_023")).toBe(true);
    expect(pathMatches("Json/BuffData/buff_tower_023_no_guard.json", "Json/BuffData/buff_tower_*")).toBe(true);
    expect(pathMatches("Json/BuffData/buff_tower_023_no_guard.json", "buff_tower_*")).toBe(false);
    expect(pathMatches("Json/SkillData/x.json", "BuffData")).toBe(false);
  });
});
