// Where a search for a rotation begins (cli searchstarts.ts; docs/design/rules.md "Where a search begins"): the simple lists of a
// team, the best of several starts, and the search from each of some lists.
import { join } from "node:path";
import { parseArgs } from "node:util";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadGameData, operatorId } from "@efsim/data";
import { resolveRuleList, stepsOf, type ResolvedRuleList, type RuleList } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { builtCore } from "@efsim/lean";
import rulesCommand from "../packages/cli/src/commands/rules.ts";
import { guidedSearch } from "../packages/cli/src/guided.ts";
import { SearchRuns, type ListRun } from "../packages/cli/src/ruleruns.ts";
import { bestStarts, plainLists, searchFromEach, simpleStarts, type Start } from "../packages/cli/src/searchstarts.ts";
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

  it("press every ultimate as it is ready, its own last, then every combo as it lights, and one battle skill at 100 SP last", () => {
    for (const { opener, rules } of lists) {
      expect(opener).toEqual([]);
      const casts = rules.map((rule) => stepsOf(rule).map(({ cast }) => cast).join());
      expect(casts.slice(0, 8)).toEqual([...Array<string>(4).fill("ultimate"), ...Array<string>(4).fill("combo")]);
      expect(rules.slice(0, 8).map(({ when }) => Object.keys(when).join())).toEqual(casts.slice(0, 8));
      const operators = rules.map((rule) => stepsOf(rule)[0]?.operator);
      expect(operators[3]).toBe(operators.at(-1));
      expect(rules.at(-1)).toMatchObject({ when: { sp: { atLeast: 100 } }, do: [{ cast: "battle" }] });
    }
    expect(new Set(lists.map(({ rules }) => JSON.stringify(rules.at(-1)?.do)))).toEqual(new Set(TEAM.map((operator) => JSON.stringify([{ operator, cast: "battle" }]))));
  });

  it("have before it the battle skills of up to two others, by the clock or as a state their operator shows ends", () => {
    const before = lists.map(({ rules }) => rules.slice(8, -1));
    expect(new Set(before.map((some) => some.length))).toEqual(new Set([0, 1, 2]));
    const when = new Set(before.flat().map((rule) => JSON.stringify(rule.when)));
    for (const every of [15, 30]) expect(when).toContain(JSON.stringify({ all: [{ since: { operator: id("Rossi"), cast: "battle", atLeast: every } }, { sp: { atLeast: 100 } }] }));
    expect([...when].some((one) => one.startsWith(`{"all":[{"not":{"buff":{"operator":"${id("Si")}"`))).toBe(true);
  });
});

describe("the best start", () => {
  const runs = new SearchRuns(data, { seconds: 5, reaction: 0.3 });
  const startsOf = (sps: readonly number[]): Start[] => sps.map((sp) => ({ list: waiting(sp), fights: [scenario], words: `${sp}` }));

  it("is told on 16 seeds, the best eight of many after three", () => {
    // On the first seeds alone 100 is the best.
    const played = dealing((list, seed) => spOf(list) + (spOf(list) === 100 && seed <= 3 ? 100 : 0));
    const sps = [100, 110, 120, 130, 140, 150, 160, 170, 180, 190];
    // The same list twice is played once.
    expect(bestStarts(runs, startsOf([...sps, 100]), 2).map(({ words }) => words)).toEqual(["190", "180"]);
    expect(played.mock.calls.map(([, , seeds]) => seeds)).toEqual([...sps.map(() => 3), ...Array<number>(8).fill(16)]);
  });

  it("is told on other seeds with other luck", () => {
    const played = dealing(spOf);
    bestStarts(runs, startsOf([120, 150]), 1, undefined, 3);
    expect(new Set(played.mock.calls.map(([, , , first]) => first))).toEqual(new Set([300_001]));
  });

  it("without a list is one of the best simple ones, twice, each time told and searched from with other luck", () => {
    const played = dealing(spOf);
    const starts = simpleStarts(data, runs, [scenario]);
    // Three of them are worth something else here.
    expect(starts.map(({ file, luck }) => [file, luck])).toEqual([["simple list 1", 0], ["simple list 2", 0], ["simple list 3", 0], ["simple list 4", 1], ["simple list 5", 1], ["simple list 6", 1]]);
    expect(new Set(played.mock.calls.map(([, , , first]) => first))).toEqual(new Set([1, 100_001]));
    expect(simpleStarts(data, runs, [scenario], 3).map(({ luck }) => luck)).toEqual([6, 6, 6, 7, 7, 7]);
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
  const options = { seconds: 5, screenSeeds: 2, confirmSeeds: 32, maxSeeds: 32, extend: 1, rounds: 4, checkSeeds: 0, verifySeeds: 2, walk: true };
  /** Of these lists 190 deals most, and an opener, which only a walk tries, a tenth more; any other list next to nothing. */
  const pressing = () => {
    const begun = [100, 190, 150];
    dealing((list) => (list.rules.length === 1 && begun.includes(spOf(list)) ? spOf(list) : 10) * (list.opener.length > 0 ? 1.1 : 1));
    vi.spyOn(SearchRuns.prototype, "rollouts").mockImplementation((_, __, ___, fights) => Array.from({ length: fights }, () => []));
  };
  const lists = [100, 190, 150].map((sp) => ({ file: `${sp}`, list: waiting(sp) }));

  it("goes on from what the search that found most has, and finds what one search from that list does", () => {
    pressing();
    const said: string[] = [];
    const { file, g, compared } = searchFromEach(data, scenario, lists, { ...options, progress: (line) => said.push(line) });
    expect([file, compared?.rows.map((row) => row.file)]).toEqual(["190", ["100", "190", "150"]]);
    // The quick searches' first two rounds each, and what the walk adds.
    expect(said.filter((line) => /^round \d+: \d+ candidates/.test(line)).map((line) => line.includes("the best on more"))).toEqual([...Array<boolean>(6).fill(false), ...g.rounds.slice(1).map(({ wide }) => wide !== undefined)]);
    const alone = guidedSearch(data, scenario, waiting(190), options);
    expect(alone.rounds.some(({ wide, kept }) => wide !== undefined && kept !== null)).toBe(true);
    const found = ({ start, given, final, rounds, unfired, screenChecks, check, verify, checks, lacks }: typeof g) => ({ start, given, final, rounds, unfired, screenChecks, check, verify, checks, lacks: { ...lacks, lists: [...lacks.lists].sort() } });
    expect(found(g)).toEqual(found(alone));
  });

  it("searches from a list with the luck named beside it, and goes on with it", () => {
    pressing();
    const { file, g } = searchFromEach(data, scenario, [{ file: "a", list: waiting(100), luck: 0 }, { file: "b", list: waiting(190), luck: 1 }], options);
    expect(file).toBe("b");
    const [own, other] = [1, 0].map((luck) => guidedSearch(data, scenario, waiting(190), { ...options, luck }));
    expect(g.start).toEqual(own?.start);
    expect(g.rounds).toEqual(own?.rounds);
    expect(g.rounds).not.toEqual(other?.rounds);
  });

  it("ends with that search where it isn't to walk", () => {
    pressing();
    const said: string[] = [];
    const quick = { ...options, walk: false };
    const { g } = searchFromEach(data, scenario, lists, { ...quick, ladder: 1, progress: (line) => said.push(line) });
    expect(said.filter((line) => /^round \d+: \d+ candidates/.test(line))).toHaveLength(6);
    expect(g.rounds).toEqual(guidedSearch(data, scenario, waiting(190), quick).rounds);
    expect(g.ladder).not.toBeNull();
  });

  // Round 151: 114 searches of finished lists went through a comparison probe and two scratch scripts.
  it("is a whole one each where that is asked for, and the best one's result is the search's own", () => {
    pressing();
    const said: string[] = [];
    const { file, g, compared } = searchFromEach(data, scenario, [0, 1].map((luck) => ({ file: `luck ${luck}`, list: waiting(190), luck })), { ...options, progress: (line) => said.push(line) }, true);
    const each = [0, 1].map((luck) => guidedSearch(data, scenario, waiting(190), { ...options, luck }));
    expect(compared?.rows.map((row) => row.file)).toEqual(["luck 0", "luck 1"]);
    const best = each[Number(file.at(-1))];
    expect([g.rounds, g.final, g.verify]).toEqual([best?.rounds, best?.final, best?.verify]);
    expect(said.filter((line) => /^round \d+: \d+ candidates/.test(line))).toHaveLength(each.flatMap(({ rounds }) => rounds).length);
  });

  it("from one is one search", () => {
    pressing();
    const said: string[] = [];
    const { file, compared } = searchFromEach(data, scenario, [{ file: "100", list: waiting(100) }], { ...options, progress: (line) => said.push(line) });
    expect([file, compared, said.filter((line) => line.startsWith("start:")).length]).toEqual(["100", null, 1]);
  });
});

describe("efsim rules --guided without a rules file", () => {
  const run = async (...more: string[]) => {
    const { values, positionals } = parseArgs({ args: [join(ROOT, "examples/si-mimino-rossi-akekuri.scenario.json"), "--guided", "--duration", "5", "--verify-seeds", "2", ...more], options: rulesCommand.options, allowPositionals: true });
    return rulesCommand.run({ values, args: positionals, data: () => data, need: () => undefined } as unknown as Parameters<typeof rulesCommand.run>[0]);
  };
  const silent = () => vi.spyOn(process.stderr, "write").mockImplementation(() => true);

  it("begins with the best simple lists of the team", async () => {
    silent();
    expect(await run("--rounds", "0")).toMatch(/simple list 1[^]*simple list 2[^]*simple list 3[^]*\(from simple list [123]\)/);
  });

  it("takes another luck, several only from a list", async () => {
    silent();
    const example = "HEAD:examples/si-mimino-rossi-akekuri.rules.json";
    const lucks = await run(example, "--rounds", "0", "--luck", "1,2");
    expect(lucks).toContain(`${example}, luck 1`);
    expect(lucks).toContain(`${example}, luck 2`);
    expect(await run("--rounds", "0", "--luck", "1")).not.toBe(await run("--rounds", "0"));
    await expect(run("--luck", "1,2")).rejects.toThrow("--luck takes several only with a rules file");
    await expect(run(example, "--luck", "1,")).rejects.toThrow("--luck must be a whole number");
  });

  it("says what the core can't play before it ranks them", async () => {
    silent();
    const played = vi.spyOn(SearchRuns.prototype, "play");
    await expect(run("--rounds", "0", "--assume", "combo-queue=free")).rejects.toThrow("a rule list can't be played with the engine reading combo-queue=free");
    expect(played).not.toHaveBeenCalled();
  });
});
