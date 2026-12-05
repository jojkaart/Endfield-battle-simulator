// `efsim zmdlogs fit-build --levels` (packages/logs/src/buildfit.ts fitBuild's `levels`): the operator's level as a
// build input. 2026-12-01 (Purrchena round): 99fb3c35fda2's export has her at level 1, promotion 0, from a roster entry
// unlike any other development log's (docs/open-problems.md "Hard 27"); the fixture's buildOverrides is this fit.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData, weaponLevelBounds } from "@efsim/data";
import { buildChanges, fitBuild, readLogFixtureRaw, weaponLevelsAllowed, withEndminVariant } from "@efsim/logs";
import { ROOT } from "./logverdicts.ts";

const data = loadGameData();
const exported = (id: string) => {
  const fx = readLogFixtureRaw(join(ROOT, `fixtures/pending/zmdlogs-${id}.json`));
  const { buildOverrides: _overrides, ...rest } = fx;
  void _overrides;
  return rest;
};

describe("the build fitter's levels", () => {
  // The ridge has several fits (one constant); the one at the record's weapon level 90 and the cap's level 90 is one
  // attribute node.
  it("fits 99fb's Purrchena at level 90 with one attribute node", () => {
    const fx = exported("99fb3c35fda2");
    const fit = fitBuild(data, fx, "chr_0038_purrche", { foods: false, levels: true, top: 20 });
    expect(fit.exported.fits).toBe(0);
    const at90 = fit.best.find((c) => c.set.level === 90 && c.set.weapon === undefined);
    expect(at90?.set).toEqual({ level: 90, promotion: 4, attributeNodes: 1 });
    expect(at90?.inputs).toBe(2);
    expect(at90?.cleanFits).toBeGreaterThanOrEqual(fit.clean - 1);
    expect(at90?.fits).toBe(fit.best[0]?.fits);
    // Without `levels` nothing fits: her level isn't searched.
    expect(fitBuild(data, fx, "chr_0038_purrche", { foods: false }).best.every((c) => c.fits < 5)).toBe(true);
  });

  // Round 46 (the round-45-bias report point 2): at a cap level the import assumes the lower promotion (zmdlogs.ts
  // promotionFor); fit-build tries the other without `levels`. 04d4's Snowshine (level 80, an open offset from round 9
  // to round 45's --levels fit, the fixture's buildOverrides) fits at promotion 4 with weapon level 80.
  it("tries the other promotion at a cap level without `levels` (04d4's Snowshine)", () => {
    const fx = exported("04d401ad257e");
    const fit = fitBuild(data, fx, "chr_0014_aurora", { foods: false });
    expect(fit.exported.fits).toBe(0);
    expect(fit.best[0]?.set).toEqual({ level: 80, promotion: 4, weapon: { level: 80 } });
    expect(fit.best[0]?.inputs).toBe(2);
    expect(fit.best[0]?.cleanFits).toBe(fit.clean);
  });

  // Round 28 (the 1.7 builds report point 2): the virtual Endministrator's roster entry has no skill levels (12
  // assumed); her basic attacks fit at 9, which the probe found rerunning the check per level.
  it("fits 1b17's Endministrator's basic skills at level 9 with `skillLevels`", () => {
    const fx = withEndminVariant(exported("1b17f8c66a82"));
    const fit = fitBuild(data, fx, "chr_0002_endminm", { foods: false, skillLevels: true, top: 40 });
    const basic9 = fit.best.find((c) => c.set.skillLevels?.basic === 9);
    expect(basic9?.set).toEqual({ skillLevels: { basic: 9 } });
    expect(basic9?.fits).toBe(fit.best[0]?.fits);
    expect(basic9?.fits).toBeGreaterThan(fit.exported.fits + 50);
  });

  it("counts a level past the build's promotion's cap at the next promotion (buildChanges)", () => {
    const base = exported("99fb3c35fda2").team.find((b) => b.operator === "chr_0038_purrche");
    const c = buildChanges(data, base as NonNullable<typeof base>, 2.4794);
    expect(c.pairs.map((p) => p.what)).toContain("level 90 promotion 4 + attributeNodes 1");
  });

  // Round 35 (the backlog-after-round-34 point 4): `--pairs` drops a weapon level its skill levels, as the change leaves
  // them, rule out. 04d4's Snowshine's 4/3/6 allow no stage (so a level alone isn't judged); a skill level change with a
  // level change is.
  it("drops a pair whose weapon level the changed skill levels' breakthrough stages rule out (buildChanges)", () => {
    const fx = exported("04d401ad257e");
    const base = fx.team.find((b) => b.operator === "chr_0014_aurora") as NonNullable<(typeof fx.team)[number]>;
    const weapon = base.weapon as NonNullable<typeof base.weapon>;
    const allowed = weaponLevelsAllowed(fx, weapon.id);
    const free = buildChanges(data, base, 0.9624);
    const bounded = buildChanges(data, base, 0.9624, undefined, allowed);
    expect(free.dropped).toEqual({ singles: 0, pairs: 0 });
    expect(bounded.dropped.singles).toBe(0);
    expect(bounded.dropped.pairs).toBeGreaterThan(0);
    expect(bounded.tried).toEqual(free.tried);
    for (const p of bounded.pairs) expect(free.pairs.map((x) => x.what)).toContain(p.what);
    for (const p of bounded.pairs) {
      const skill = /weapon skill (\d) level (\d)/.exec(p.what);
      const level = /weapon level (\d+)/.exec(p.what);
      if (!skill || !level) continue;
      const skills = weapon.skillLevels.map((x, i) => (i === Number(skill[1]) - 1 ? Number(skill[2]) : x));
      const levels = allowed(skills);
      if (levels?.length) expect(levels).toContain(Number(level[1]));
    }
    // A single weapon level change stays: the skill levels as read allow no stage, so nothing bounds it.
    expect(allowed(weapon.skillLevels)).toEqual([]);
  });
});

// Round 34 (the round-36-refresh report point 4): a weapon level the breakthrough stages rule out is never fitted.
describe("the weapon levels its skill levels allow (WeaponBreakThroughTemplateTable)", () => {
  it("bounds the level by the stages whose skill bounds hold every logged skill level", () => {
    const levels = (skills: number[]) => weaponLevelBounds("rmxlinux", "wpn_funnel_0016", skills);
    expect(levels([9, 9, 4])).toMatchObject({ template: "weapon_breakthrough_456star_E_3", stages: [4] });
    expect(levels([9, 9, 4])?.levels).toEqual(Array.from({ length: 11 }, (_, i) => 80 + i));
    expect(levels([1, 1, 1])?.levels).toEqual(Array.from({ length: 20 }, (_, i) => 1 + i));
    expect(levels([3, 3, 1])?.stages).toEqual([0, 1, 2, 3, 4]);
    expect(weaponLevelBounds("rmxlinux", "wpn_no_such_weapon", [1])).toBeUndefined();
  });
});
