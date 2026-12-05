// A fight's category for the scoreboard (packages/logs fightcategory.ts, round 49): "kit" fights, whose error is the
// kits' and the replay's general rules', and "stage" fights, whose stage or enemy has scripted mechanics. Decided from
// the fixture's stage and enemy only (a hold-out's too), never from a hit or a verdict.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { devFixtures, fightCategory, snapshotEntry, STAGE_CATEGORY_KEY, stageFight, type CategoryFixture, type LogFixture } from "@efsim/logs";

const data = loadGameData();
const dev = devFixtures();
const fixture = (short: string): LogFixture => {
  const d = dev.find((x) => x.short === short);
  if (!d) throw new Error(`no development fixture ${short}`);
  return d.fx;
};
/** Only what the category may read: the stage and the enemy (and the game version). */
const stageAndEnemy = (fx: LogFixture): CategoryFixture => ({ enemy: fx.enemy, provenance: fx.provenance, ...(fx.stage !== undefined ? { stage: fx.stage } : {}) });
const criteria = (short: string) => fightCategory(data, stageAndEnemy(fixture(short))).why.map((w) => w.criterion);

describe("a fight's category (fightCategory)", () => {
  it("is kit on a stage that adds nothing beyond the enemy's attributes, its team SP or its start energy", () => {
    // Tower 15 (the enemy's stats only), Tower 21 (stage SP gain −30%), Rhodagn's boss rush (full start energy).
    for (const short of ["4d60", "bb80", "40d9"]) expect(fightCategory(data, stageAndEnemy(fixture(short))), short).toEqual({ category: "kit", why: [] });
  });

  it("is stage by a high-difficulty stage, a stage rule on the enemy, a rule a loader left out or a stage enemy", () => {
    expect(criteria("207f")).toEqual(["high-difficulty"]); // Hard 27: its Electrification is no table's
    expect(criteria("6271")).toEqual(["stage rule"]); // Tower 25's team buff
    expect(criteria("0c14")).toEqual(["stage rule"]); // the Si boss's revival
    expect(criteria("9c6e")).toEqual(["high-difficulty", "rule not read"]); // Hard 31's number shield
    expect(criteria("94e2")).toEqual(["stage enemy"]); // Ruan Yi's guard
    // Round 50 (the round-49-categories report point 1): a game 1.6 Tower 19 fight's shieldstack is read against 1.6's
    // own DungeonTable (5, its compiled 5 stacks), not the newest (3).
    expect(criteria("489c")).toEqual(["stage rule"]);
    expect(fightCategory(data, stageAndEnemy(fixture("6271"))).why[0]?.detail).toMatch(/teamBuff/);
  });

  it("reads no hit: the whole fixture and its stage and enemy alone give the same category", () => {
    for (const short of ["4d60", "207f", "c6d8", "94e2"]) expect(fightCategory(data, fixture(short)), short).toEqual(fightCategory(data, stageAndEnemy(fixture(short))));
  });

  it("marks every development fight enginecheck.ts stageFight marks (the scoreboard's `stage` key) a stage fight", () => {
    const marked = dev.filter((d) => stageFight(d.fx) !== null);
    expect(marked.length).toBeGreaterThan(10);
    expect(marked.filter((d) => fightCategory(data, d.fx).category !== "stage").map((d) => d.short)).toEqual([]);
  });

  it("is the snapshots' `category stage` key: present on a stage fight only", () => {
    const key = (short: string) => (snapshotEntry(data, fixture(short)).totals as Record<string, unknown>)[STAGE_CATEGORY_KEY];
    expect(key("0eef")).toBe(1); // Hard 21, a 10 s fight
    expect(key("8f32")).toBeUndefined(); // Tower 7: its resistances are the enemy's own
  });

  it("splits the development logs into two parts of some size each", () => {
    const stage = dev.filter((d) => fightCategory(data, d.fx).category === "stage").length;
    expect(stage).toBeGreaterThan(dev.length / 4);
    expect(dev.length - stage).toBeGreaterThan(dev.length / 4);
  });
});
