// A stage-rule loader's shape it doesn't know (round 36 of the friction rounds, the round-38-stages report point 3):
// the entry goes to StageLoad.notRead with why and the build goes on (packages/data stageRules.ts readEach); `gamedata
// enemy` and `gamedata stages --census` print it (stageRulesNotRead).
import { describe, expect, it } from "vitest";
import { DataError, loadEnemyAliases, loadGameData, stageRulesNotRead } from "@efsim/data";
import { readEach } from "../packages/data/src/stageRules.ts";
import { enemyView } from "../packages/cli/src/enemyview.ts";

describe("a stage loader's entries read alone", () => {
  it("takes back what a refused entry wrote, names it with why, and reads the others", () => {
    const load = readEach<number, number>([["a", 1], ["b", 2], ["c", 3]], (id, n, out) => {
      out[`${id}1`] = n;
      if (id === "b") throw new DataError("rmxlinux", "BuffData/x", "a shape not read");
      out[`${id}2`] = n * 10;
    });
    expect(load).toEqual({ rules: { a1: 1, a2: 10, c1: 3, c2: 30 }, notRead: { b: "BuffData/x: a shape not read" } });
    expect(() => readEach([["a", 1]], () => { throw new TypeError("a bug"); })).toThrow("a bug");
  });

  it("today: only the story slugs' opening shields are not read (each Gloomwald's Rage count reads), and gamedata enemy says why", () => {
    const notRead = stageRulesNotRead("rmxlinux", loadEnemyAliases("rmxlinux"));
    expect(new Set(notRead.map((n) => n.loader))).toEqual(new Set(["loadOpeningShields"]));
    expect(notRead.map((n) => n.id)).toContain("eny_0129_slwood");
    expect(notRead.every((n) => !n.id.startsWith("eny_0127_bigents"))).toBe(true);
    expect(enemyView(loadGameData(), "eny_0129_slwood")).toContain("  stage rule NOT READ (stageRules.ts loadOpeningShields, eny_0129_slwood): buff_eny_0129_slwood_numshield: 1 cast path(s), 1 Final Strike path(s)");
  });
});
