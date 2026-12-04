// Round 41 (Tangtang's one-sided landings): a detached series' remainder logged after a quiet stretch joins the running
// cast it is the rest of (PlacedJoin.by "remainder", logcasts.ts placeWith), where opening a new cast of its key would
// give one whose own landings the log never shows. 62715798beb4: the Riot Bringer Waterspouts after Si's dive at
// 59.80 s, the twelfth logged at 69.16 s, 1.24 s after the eleventh with no hit between; opened as a battle skill at
// 68.40 s (no logged shot) it spent her Whirlpool, and the 72.13 s battle skill's spouts came out one Whirlpool short.

import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { readLogFixture, type LogHit } from "@efsim/logs";
import { placeHits } from "../packages/logs/src/logcasts.ts";
import { joinWords, notJoinedWords } from "../packages/logs/src/placementwords.ts";
import { JOIN_RULES } from "../packages/logs/src/joins.ts";

const data = loadGameData();
const fixture = (path: string) => readLogFixture(new URL(`../fixtures/${path}.json`, import.meta.url).pathname);
const T = "chr_0027_tangtang";

describe("a detached series' remainder joins its running cast (PlacedJoin.by remainder)", () => {
  it("joins 6271's 69.16 s riot spout to the trigger, no battle skill opened for it", () => {
    const fx = fixture("pending/zmdlogs-62715798beb4");
    const p = placeHits(data, fx);
    const spout = fx.hits.find((h) => h.operator === T && h.t === 69164) as LogHit;
    const placed = p.hits.get(spout);
    expect(placed?.cast.group).toBe("trigger:olden_stare_dive");
    expect(placed?.joined?.by).toBe("remainder");
    expect(placed?.joined?.rule).toBe("remainder");
    expect(placed?.joined && joinWords(placed.joined)).toMatch(/^joined: remainder, a detached series' remainder/);
    const battle = p.casts.filter((c) => c.operator === T && c.skillId === `${T}_normal_skill` && c.start >= 66000 && c.start <= 74000);
    expect(battle.map((c) => Math.round(c.start / 100) / 10)).toEqual([72.1]);
  });
  it("joins all of c28e's twelve riot spouts after her combo's stop at 60.14–60.76 s, six of them at one ms", () => {
    const fx = fixture("pending/zmdlogs-c28e9ea4f0fe");
    const p = placeHits(data, fx);
    const spouts = fx.hits.filter((h) => h.operator === T && h.t >= 60100 && h.t <= 60800 && h.event === `${T}_normal_skill_water_projhit_1`);
    expect(spouts.length).toBe(12);
    expect(spouts.every((h) => p.hits.get(h)?.cast.group === "trigger:olden_stare_dive")).toBe(true);
  });
  it("leaves a new cast's first landing to it by value (6339's 31.62 s Magma Fragment explosion, ×11 the tick before)", () => {
    const fx = fixture("pending/zmdlogs-63398339803e");
    const p = placeHits(data, fx);
    const L = "chr_0016_laevat";
    const explosion = fx.hits.find((h) => h.operator === L && h.t >= 31600 && h.t <= 31650 && h.event === `${L}_normal_skill_abilityentity`) as LogHit;
    const placed = p.hits.get(explosion);
    expect(placed?.joined?.by).toBeUndefined();
    expect(Math.round((placed?.cast.start ?? 0) / 100) / 10).toBe(30.9);
  });
  it("joins cb92's 122.49 s spouts to the 112.28 s battle skill", () => {
    const fx = fixture("pending/zmdlogs-cb929151487d");
    const p = placeHits(data, fx);
    const spout = fx.hits.find((h) => h.operator === T && h.t >= 122400 && h.t <= 122600 && h.event.startsWith(`${T}_normal_skill_water_projhit`)) as LogHit;
    const placed = p.hits.get(spout);
    expect(placed?.cast.skillId).toBe(`${T}_normal_skill`);
    expect(Math.round((placed?.cast.start ?? 0) / 100) / 10).toBe(112.3);
    expect(p.casts.some((c) => c.operator === T && c.skillId === `${T}_normal_skill` && c.start >= 120000 && c.start <= 123000)).toBe(false);
  });
});

// Round 42 (the round-41-tangtang report point 2): the join rules are a list (joins.ts JOIN_RULES), the first that holds
// taking the landing; a cast that opened records the channel's failed conditions, and when explaining, every other rule
// within its reach with its own (NotJoined.rules), as the twin rules' misses are.
describe("the join rules as a list (joins.ts JOIN_RULES)", () => {
  it("in their order: the ultimate's first (its own record), the channel's, the exceptions where it fails, the remainder last", () => {
    expect(JOIN_RULES.map((r) => r.id)).toEqual(["same ultimate", "channel", "cooldown", "cooling", "own uncuttable", "remainder"]);
  });
  it("6271's 86.33 s battle skill: not joined to the 82.39 s one, its own-uncuttable rule's failed condition when explaining", () => {
    const fx = fixture("pending/zmdlogs-62715798beb4");
    const at = (explain: boolean) => placeHits(data, fx, undefined, explain ? { explainTwins: true } : {}).casts.find((c) => c.operator === T && c.notJoined?.cast !== undefined && Math.round(c.notJoined.cast / 10) === 8239);
    const plain = at(false)?.notJoined;
    expect(plain?.failed.some((w) => /^past its channel's end/.test(w))).toBe(true);
    expect(plain?.rules).toBeUndefined();
    const explained = at(true);
    expect(explained?.notJoined?.rules).toEqual([{ rule: "own uncuttable", failed: ["inside its uncuttable frames (world ms into its action, every stop held)"] }]);
    expect(explained && notJoinedWords(explained)).toMatch(/; other rules: own uncuttable \(failed: inside its uncuttable frames/);
  });
});
