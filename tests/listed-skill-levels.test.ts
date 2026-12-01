// A weapon buff's listed value against its skill's level in the build (packages/logs/src/buildoffsets.ts
// listedSkillLevels; round 28, the 1.7 builds branch): 9d9b's Arclight was exported with OBJ Edge of Lightness's skill 3
// at 7, the log lists its team buff at 0.084 a layer (level 9's dmg_up), and every teammate's hits read ×1.004–1.034;
// fit-build scores the wielder's panel only, so the screen said "not a build". Every development log's listed weapon
// buffs fit their build's levels (overrides applied): a new log that doesn't gets a buildOverrides entry.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { devFixtures, listedSkillLevelLines, listedSkillLevels, readLogFixtureRaw, type LogFixture } from "@efsim/logs";

const data = loadGameData();

describe("weapon buffs listed at another skill level", () => {
  it("names 9d9b's Arclight as exported (skill 3 at 7, listed at level 9's value) and nothing once fitted", () => {
    const found = devFixtures({ ids: ["9d9b"] })[0];
    if (!found) throw new Error("9d9b is a development log");
    const exported: LogFixture = { ...found.fx, team: readLogFixtureRaw(found.file).team };
    const listed = listedSkillLevels(data, exported);
    expect(listed.map((f) => [f.operator, f.weapon, f.skill, f.level, f.key, f.value, f.fits])).toEqual([["chr_0007_ikut", "wpn_sword_0019", 3, 7, "dmg_up", 0.084, [9]]]);
    expect(listedSkillLevelLines(data, [{ short: "9d9b", found: listed }]).join("\n")).toContain("wpn_sword_0019 skill 3 at 7: buff_wpn_sword_0019_up listed at 0.084, its dmg_up at level 9");
    expect(listedSkillLevels(data, found.fx)).toEqual([]);
  });

  // Round 28 (the 1.7 builds report point 1 (a)): an operator skill's kit buff read from one blackboard key too.
  it("names an operator skill's buff listed at another level of its group (d4fb's Lifeng, battle skill moved to 9)", () => {
    const found = devFixtures({ ids: ["d4fb"] })[0];
    if (!found) throw new Error("d4fb is a development log");
    const lifeng = "chr_0015_lifeng";
    const team = found.fx.team.map((b) => (b.operator === lifeng ? { ...b, skillLevels: { ...b.skillLevels, battle: 9 } } : b));
    const listed = listedSkillLevels(data, { ...found.fx, team }).filter((f) => f.operator === lifeng);
    expect(listed.map((f) => [f.group, f.skillId, f.level, f.key, f.value, f.fits])).toEqual([["battle", "chr_0015_lifeng_normal_skill", 9, "phy_resist_down", 0.12, [12]]]);
    expect(listedSkillLevelLines(data, [{ short: "d4fb", found: listed }]).join("\n")).toContain("battle skills (chr_0015_lifeng_normal_skill) at 9: buff_common_affixes_vulnerable_physical listed at 0.12, its phy_resist_down at level 12 → fit-build d4fb --operator chr_0015_lifeng --skill-levels");
  });

  it("finds none in any development log as read", () => {
    const off = devFixtures().flatMap(({ short, fx }) => listedSkillLevels(data, fx).map((f) => `${short} ${f.operator} ${f.weapon} skill ${f.skill} at ${f.level}: ${f.value} is level ${f.fits.join("/")}`));
    expect(off).toEqual([]);
  });
});
