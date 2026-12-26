// Where a search for a rotation begins (cli searchstarts.ts; docs/design/rules.md "Where a search begins"): the simple lists of a
// team, the best of several starts, and the search from each of some lists.
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadGameData, operatorId } from "@efsim/data";
import { resolveRuleList, stepsOf, type ResolvedRuleList, type RuleList } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { builtCore } from "@efsim/lean";
import { SearchRuns, type ListRun } from "../packages/cli/src/ruleruns.ts";
import { bestStarts, plainLists, searchFromEach, type Start } from "../packages/cli/src/searchstarts.ts";
import { ROOT } from "./logverdicts.ts";

builtCore();
const data = loadGameData();
const id = (name: string) => operatorId(data, name);
const scenario = readScenario(join(ROOT, "examples/si-mimino-rossi-akekuri.scenario.json"));
const TEAM = scenario.team.map(({ operator }) => operator);

/** A list told from others by the SP its one press waits for. */
const waiting = (sp: number): ResolvedRuleList => resolveRuleList(data, TEAM, { opener: [], rules: [{ when: { sp: { atLeast: sp } }, do: { operator: "Rossi", cast: "battle" } }] });
const spOf = (list: RuleList) => Number(/"atLeast":(\d+)/.exec(JSON.stringify(list.rules))?.[1]);
/** Fights nobody plays. */
const dealing = (dps: (list: RuleList, seed: number) => number) =>
  vi.spyOn(SearchRuns.prototype, "play").mockImplementation((_, list, seeds, first = 1) => Array.from({ length: seeds }, (__, i) => ({ dps: dps(list, first + i), fired: list.rules.map(() => 1), cuts: [] }) as unknown as ListRun));
afterEach(() => void vi.restoreAllMocks());

describe("the simple lists of a team", () => {
  const lists = plainLists(data, TEAM);

  it("press every combo and ultimate as soon as it is ready, in either order, and one battle skill at 100 SP last", () => {
    for (const { opener, rules } of lists) {
      expect(opener).toEqual([]);
      const casts = rules.map((rule) => stepsOf(rule).map(({ cast }) => cast).join());
      expect(casts.slice(0, 8).sort()).toEqual([...Array<string>(4).fill("combo"), ...Array<string>(4).fill("ultimate")]);
      expect(rules.at(-1)).toMatchObject({ when: { sp: { atLeast: 100 } }, do: [{ cast: "battle" }] });
    }
    expect(new Set(lists.map(({ rules }) => stepsOf(rules[0] as RuleList["rules"][number])[0]?.cast))).toEqual(new Set(["combo", "ultimate"]));
    expect(new Set(lists.map(({ rules }) => JSON.stringify(rules.at(-1)?.do)))).toEqual(new Set(TEAM.map((operator) => JSON.stringify([{ operator, cast: "battle" }]))));
  });

  it("have before it nothing, another's at 200 SP, or the one that renews a state its operator shows", () => {
    const before = lists.map(({ rules }) => rules.slice(8, -1));
    expect(before.every((some) => some.length < 2)).toBe(true);
    const when = before.flat().map((rule) => JSON.stringify(rule.when));
    expect(when).toContain('{"sp":{"atLeast":200}}');
    expect(when.some((one) => one.startsWith(`{"not":{"buff":{"operator":"${id("Si")}"`))).toBe(true);
  });
});

describe("the best start", () => {
  const runs = new SearchRuns(data, { seconds: 5, reaction: 0.3 });
  const startsOf = (sps: readonly number[]): Start[] => sps.map((sp) => ({ list: waiting(sp), fights: [scenario], words: `${sp}` }));

  it("is told on 16 seeds, the best eight of many after three", () => {
    // On the first seeds alone 100 is the best.
    const played = dealing((list, seed) => spOf(list) + (spOf(list) === 100 && seed <= 3 ? 100 : 0));
    const sps = [100, 110, 120, 130, 140, 150, 160, 170, 180, 190];
    expect(bestStarts(runs, startsOf(sps), 2).map(({ words }) => words)).toEqual(["190", "180"]);
    expect(played.mock.calls.map(([, , seeds]) => seeds)).toEqual([...sps.map(() => 3), ...Array<number>(8).fill(16)]);
  });

  it("is none that a search has begun or ended with, in whatever words, and no two are the same", () => {
    dealing((list) => Math.min(spOf(list), 150));
    const [best, next] = bestStarts(runs, startsOf([120, 150, 160]), 3);
    expect([best?.words, next?.words]).toEqual(["150", "120"]);
    expect(bestStarts(runs, startsOf([120, 150, 160]), 3, new Set([(best?.dps ?? []).join()])).map(({ words }) => words)).toEqual(["120"]);
  });

  it("is none that the core can't play", () => {
    dealing(spOf);
    vi.spyOn(SearchRuns.prototype, "lacks").mockImplementation((_, list) => (spOf(list) === 200 ? ["a thing"] : []));
    expect(bestStarts(runs, startsOf([100, 200]), 3).map(({ words }) => words)).toEqual(["100"]);
  });
});

describe("a search from each of some lists", () => {
  const options = { seconds: 5, screenSeeds: 2, confirmSeeds: 2, maxSeeds: 2, extend: 0, rounds: 2, checkSeeds: 0, verifySeeds: 2, walk: true };

  it("goes on from the list whose search found most, which alone walks", () => {
    dealing(spOf);
    vi.spyOn(SearchRuns.prototype, "rollouts").mockImplementation((_, __, ___, fights) => Array.from({ length: fights }, () => []));
    const said: string[] = [];
    const { file, g, compared } = searchFromEach(data, scenario, [100, 190, 150].map((sp) => ({ file: `${sp}`, list: waiting(sp) })), { ...options, progress: (line) => said.push(line) });
    expect(said.filter((line) => line.includes("the best on more"))).toHaveLength(1);
    expect([file, compared?.rows.map((row) => row.file), g.rounds.map(({ wide }) => wide !== undefined)]).toEqual(["190", ["100", "190", "150"], [false, true]]);
  });

  it("from one is one search", () => {
    dealing(spOf);
    vi.spyOn(SearchRuns.prototype, "rollouts").mockImplementation((_, __, ___, fights) => Array.from({ length: fights }, () => []));
    const said: string[] = [];
    const { file, compared } = searchFromEach(data, scenario, [{ file: "100", list: waiting(100) }], { ...options, progress: (line) => said.push(line) });
    expect([file, compared, said.filter((line) => line.startsWith("start:")).length]).toEqual(["100", null, 1]);
  });
});
