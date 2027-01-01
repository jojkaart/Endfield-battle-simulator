// The searches on rule lists (guided search, gear on rules, marginal values, the gear loop) on fights of 20 s: that each
// number they report is of the lists, gear and seeds they say, which no other number tells; what they refuse and leave out.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadGameData } from "@efsim/data";
import { FPS, learnability, PLAYER_PROFILES, resolveRuleList, rulesFight, type Build, type CutUltimate, type EquipmentKit, type GameData, type PlayerProfile, type PolicyStep, type ResolvedRuleList, type RuleList, type TimelineScenario } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { RuleFight, builtCore } from "@efsim/lean";
import { diagnose, gearProbes, mvText, paired, probePiece, wearing } from "../packages/cli/src/diagnose.ts";
import { formatGearLoop, gearLoop, partsInTeam, type GearLoopResult, type LoopAlternative } from "../packages/cli/src/gearloop.ts";
import { TAKE_SEED } from "../packages/cli/src/gearrace.ts";
import { formRow, parseForms } from "../packages/cli/src/forms.ts";
import { gearParts, partForms, withPart, type GearPart, type PieceChange } from "../packages/cli/src/gearparts.ts";
import { gearOnRules, leastSeen, unseenWords } from "../packages/cli/src/gearrules.ts";
import { formatStarts, gearLoopFromStarts } from "../packages/cli/src/gearstarts.ts";
import { compareGuided, formatGuided, guidedOutList, guidedSearch, type GuidedOptions } from "../packages/cli/src/guided.ts";
import { exampleChecks, SearchRuns, withReportCrits, type ListRun } from "../packages/cli/src/ruleruns.ts";
import { fixedRules } from "./helpers/rule-lists.ts";
import { testTimeout } from "./helpers/timeout.ts";
import { ROOT } from "./logverdicts.ts";

builtCore();
const data = loadGameData();
type Fight = Omit<TimelineScenario, "rotation">;
const example = (name: string) => readScenario(join(ROOT, `examples/${name}.scenario.json`));
const liinos = example("typhoeus-arcane-liino-perlica");
const fromZero = { scenario: example("typhoeus-arcane-liino-perlica-zero"), label: "zero" };
const TEAM = liinos.team.map((build) => build.operator);
const [LIINO, ARCANE, TYPHOEUS] = ["chr_0035_liino", "chr_0032_lizhiyan", "chr_0034_typhoea"] as const;
const PERLICA = TEAM.find((id) => ![LIINO, ARCANE, TYPHOEUS].some((other) => other === id)) as string;

/** Its search adds Liino's battle skill. */
const ultimateAlone = resolveRuleList(data, TEAM, { opener: [], rules: [{ when: { ultimate: LIINO }, do: { operator: LIINO, cast: "ultimate" } }] });
const whole = resolveRuleList(data, TEAM, fixedRules("perlica-flat"));
const withFiller: RuleList = { ...ultimateAlone, filler: "dive" };
const given = { ...liinos, startEnergy: {} };
/** So much energy that her ultimate comes too late in 20 s for a battle skill to cut it, and in the checks' 300 s one does. */
const lateUltimate = { ...liinos, startEnergy: { [LIINO]: 154 } };

const short = { seconds: 20 };
const search: GuidedOptions = { ...short, screenSeeds: 2, confirmSeeds: 4, maxSeeds: 4, rounds: 1, extend: 2, checkSeeds: 2, verifySeeds: 3 };

const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
/** The DPS of seeds first, first + 1, …, by what no search has a hand in. */
const dps = (scenario: Fight, list: ResolvedRuleList, seeds: number, first: number, of: GameData = data, seconds = 20) => new SearchRuns(of, { seconds, reaction: 0.3 }).dps(scenario, list, seeds, first);
const bothStarts = (list: ResolvedRuleList, seeds: number, first: number) => {
  const [a, b] = [given, fromZero.scenario].map((scenario) => dps(scenario, list, seeds, first)) as [number[], number[]];
  return a.map((x, i) => (x + (b[i] as number)) / 2);
};

/** Fights that speak for these presses wherever another cue holds each time they are asked: the first after every rule, the others before them. */
const speakingFor = (presses: readonly PolicyStep[], onAsk: (list: RuleList) => void = () => undefined) => {
  let round = 0;
  vi.spyOn(SearchRuns.prototype, "rollouts").mockImplementation((_, list, cues, fights) => {
    onAsk(list);
    round++;
    const moments = (press: PolicyStep, place: number) => Array.from({ length: 12 }, (__, i) => ({ frame: 200 * i, rule: place === 0 ? null : 0, cues: cues.map((___, cue) => cue === round && i % 2 === 0), press, gain: i % 2 === 0 ? 0.1 : -0.1 }));
    return Array.from({ length: fights }, () => presses.flatMap(moments)) as unknown as ReturnType<SearchRuns["rollouts"]>;
  });
};

afterEach(() => void vi.restoreAllMocks());

describe("the guided search", () => {
  it("checks and confirms on the seeds it names, which it didn't choose on", () => {
    const g = guidedSearch(data, given, ultimateAlone, { ...search, also: fromZero });
    const written = guidedOutList(g);
    expect(g.rounds[0]?.kept?.text).toContain("Liino's battle skill");
    expect(new Set([1, 1001, 2001].map((first) => mean(bothStarts(written, 2, first)))).size).toBe(3);
    expect([g.start.dps, g.final.dps]).toEqual([ultimateAlone, g.final.list].map((list) => bothStarts(list, 4, 1)));
    expect(g.check).toMatchObject({ seeds: 2, ...paired(bothStarts(ultimateAlone, 2, 1001), bothStarts(g.final.list, 2, 1001)) });
    expect(g.verify).toMatchObject({ seeds: 3, first: 2001, ...paired(bothStarts(ultimateAlone, 3, 2001), bothStarts(written, 3, 2001)), confirmed: true });
    expect(g.checks).toEqual({ example: { runs: 3, input: 0, final: 0, problems: [] }, verify: { runs: 6, input: 0, final: 0, problems: [] }, pass: true });
  });

  it("counts its fights", () => {
    const played = vi.spyOn(SearchRuns.prototype, "play");
    const g = guidedSearch(data, given, ultimateAlone, search);
    const [ofChecks, ofRollouts] = [6, 3];
    expect(g.runs + ofChecks - ofRollouts).toBe(played.mock.calls.reduce((all, [, , seeds]) => all + seeds, 0));
  });

  it("asks other fights in every round what other decisions would have brought, and stops after two rounds that keep nothing", () => {
    const asked = vi.spyOn(SearchRuns.prototype, "rollouts");
    const none = { ...search, confirmSeeds: 2, maxSeeds: 2, extend: 0, also: fromZero };
    const g = guidedSearch(data, given, ultimateAlone, { ...none, rounds: 5 });
    expect(g.rounds.map(({ kept }) => kept)).toEqual([null, null]);
    expect(asked.mock.calls.map(([, , , fights, first]) => [fights, first])).toEqual([[3, 5001], [3, 5001], [3, 5004], [3, 5004]]);
  });

  it("judges a list at several reactions in turn, the same ones for every list", () => {
    const reactions = [0.2, 0.5];
    const at = (reaction: number, seed: number) => new SearchRuns(data, { seconds: 20, reaction }).dps(given, whole, 1, seed)[0];
    const inTurn = [3, 4, 5].map((seed) => at(reactions[seed % 2] as number, seed));
    const runs = new SearchRuns(data, { seconds: 20, reaction: 0.3, reactions });
    expect(runs.dps(given, whole, 3, 3)).toEqual(inTurn);
    expect(runs.play(given, whole, 3, 3, { checked: 2 }).map(({ cuts }) => cuts !== undefined)).toEqual([true, true, false]);
    const g = guidedSearch(data, given, ultimateAlone, { ...search, rounds: 0, reactions });
    expect(g.start.dps).toEqual(new SearchRuns(data, { seconds: 20, reaction: 0.3, reactions }).dps(given, ultimateAlone, 4, 1));
    expect(formatGuided(data, g, "t", "in")).toContain("reaction 0.2, 0.5 s ± 50%");
  });

  it("tells what a list found at one delay gains at others, on the confirmation's seeds", () => {
    const g = guidedSearch(data, given, ultimateAlone, { ...search, reaction: 0.3, also: fromZero, delays: true });
    const at = (reaction: number, list: ResolvedRuleList) => {
      const runs = new SearchRuns(data, { seconds: 20, reaction });
      const [a, b] = [given, fromZero.scenario].map((scenario) => runs.dps(scenario, list, 3, 2001)) as [number[], number[]];
      return a.map((x, i) => (x + (b[i] as number)) / 2);
    };
    const told = [0.2, 0.45].map((delay) => {
      const [before, after] = [at(delay, ultimateAlone), at(delay, guidedOutList(g))];
      return { delay, ...paired(before, after), start: mean(before), final: mean(after) };
    });
    expect(g.delays).toEqual(told);
    expect(new Set([...told.map(({ final }) => final), g.verify?.final]).size).toBe(3);
    expect(formatGuided(data, g, "t", "in")).toMatch(/\nThe same lists and seeds at other delays than the 0\.3 s [^\n]*\n {2}0\.2 s: [\d,]+ → [\d,]+: [+-][^\n]*\n {2}0\.45 s: /);
    // Nothing found, several delays already, a player with delays of their own, or not asked for: no such lines.
    const none = [{ rounds: 0, delays: true }, { reactions: [0.2, 0.5], delays: true }, { player: PLAYER_PROFILES.casual as PlayerProfile, delays: true }, {}];
    for (const options of none) expect(guidedSearch(data, given, ultimateAlone, { ...search, ...options }).delays).toEqual([]);
  });

  it("names what the core lacks, and counts the edits it left out for that", () => {
    speakingFor([{ operator: TYPHOEUS, cast: "dive" }]);
    const g = guidedSearch(data, given, ultimateAlone, { ...search, checkSeeds: 0, verifySeeds: 0 });
    expect(g.lacks.features).toEqual(["a dive press"]);
    expect(g.lacks.lists.length).toBeGreaterThan(0);
    expect(formatGuided(data, g, "t", "in")).toMatch(/\nNot tried, for the lean core lacks it: a dive press \(\d+ edits? left out\)\.\n/);
  });

  it("fails a confirmed list that the example checks' longer fights find cutting an ultimate", () => {
    const g = guidedSearch(data, lateUltimate, ultimateAlone, search);
    expect([g.verify?.confirmed, g.screenChecks.final, g.checks?.verify?.final]).toEqual([true, 0, 0]);
    expect([g.checks?.example.input, g.checks?.example.final, g.checks?.pass]).toEqual([0, 3, false]);
  });
});

describe("the guided search for a fight with one Stagger", () => {
  const settingsOf = (played: { readonly mock: { readonly contexts: readonly unknown[] } }) => (played.mock.contexts as SearchRuns[]).map(({ settings }) => settings);

  it("judges, checks and writes by the DPS up to its end", () => {
    const played = vi.spyOn(SearchRuns.prototype, "play");
    const g = guidedSearch(data, given, ultimateAlone, { ...search, seconds: 90, toStagger: true });
    const runs = new SearchRuns(data, { seconds: 90, toStagger: true, reaction: 0.3 });
    expect(g.rounds[0]?.kept).not.toBeNull();
    expect(g.final.dps).toEqual(runs.dps(given, g.final.list, 4, 1));
    expect(runs.play(given, g.final.list, 1).map(({ frames }) => frames < 90 * FPS)).toEqual([true]);
    // The example checks too.
    expect(new Set(settingsOf(played).map(({ seconds, toStagger }) => `${seconds} ${toStagger}`))).toEqual(new Set(["90 true"]));
    const words = "fight up to the end of the first Stagger (90 s without one; begun with 20 SP less, 20 more and as many as usual in turn), ";
    const text = formatGuided(data, g, "t", "in");
    expect([text.includes(`; ${words}`), text.includes(`(exampleChecks: ${words}seeds`)]).toEqual([true, true]);
  });

  it("begins each fight with its seed's SP, those with other decisions too, and plays the same on several threads", () => {
    const runs = () => new SearchRuns(data, { seconds: 90, toStagger: true, reaction: 0.3 });
    const spending = resolveRuleList(data, TEAM, { opener: [], rules: [{ when: { sp: { atLeast: 210 } }, do: { operator: LIINO, cast: "battle" } }] });
    const fightFrom = (start: number) => new RuleFight(data, withReportCrits(data, { ...rulesFight({ ...given, rotation: [] }, 90), stageSp: { start } }), { toStagger: true });
    const begunWith = (start: number, seed: number) => {
      const fight = fightFrom(start);
      return fight.play(fight.list(spending, null, 0.3), given, seed).dps;
    };
    expect(runs().dps(given, spending, 3)).toEqual([begunWith(180, 1), begunWith(220, 2), begunWith(200, 3)]);
    expect(begunWith(180, 1)).not.toBe(begunWith(200, 1));
    const triedFrom = (start: number, seed: number) => fightFrom(start).rollouts(spending, given, null, 0.3, []).samples([seed]);
    expect(runs().rollouts(given, spending, [], 3, 1)).toEqual([...triedFrom(180, 1), ...triedFrom(220, 2), ...triedFrom(200, 3)]);
    const wanted = [1, 5].map((first) => ({ scenario: given, list: spending, seeds: 4, first }));
    expect(runs().each(wanted)).toEqual(wanted.map(({ first }) => runs().play(given, spending, 4, first)));
  });

  it("is the gear loop's too, from waiting lists as well, and the report says so", async () => {
    const played = vi.spyOn(SearchRuns.prototype, "play");
    const fight = example("variants/si-gilberta-rossi-akekuri");
    const operators = fight.team.map((build) => build.operator);
    const list = resolveRuleList(data, operators, { opener: [], rules: operators.map((operator) => ({ when: { ultimate: operator }, do: { operator, cast: "ultimate" as const } })) });
    const r = await gearLoopFromStarts(data, fight, list, new Map(), { ...short, toStagger: true, keep: new Set(operators), rounds: 1, gear: ascent, guided: { rounds: 0 }, finalSeeds: 2, ties: 0, waiting: 1, startSeeds: 2, choiceSeeds: 2 });
    expect(settingsOf(played).filter(({ toStagger }) => !toStagger)).toEqual([]);
    expect(formatGearLoop(data, r.result, "t")).toContain("; fight up to the end of the first Stagger (20 s without one; begun with 20 SP less, 20 more and as many as usual in turn); ");
  });
});

describe("what the guided search keeps", () => {
  interface Edit {
    /** Over the input list, by seed. */
    readonly gain: (seed: number) => number;
    readonly cuts?: boolean;
  }
  const flat: Edit = { gain: () => 0 };
  const cut: CutUltimate = { frame: 1, operator: LIINO, skill: "x", buff: "x", rule: null, ultimate: 0, ends: 2 };
  /** A search of fights nobody plays: what a list is worth is said by the round it is first seen in and its place there. */
  const searchOf = (worth: (round: number, place: number) => Edit | undefined, options: GuidedOptions) => {
    const edits = new Map([[JSON.stringify(ultimateAlone), flat]]);
    const asked: RuleList[] = [];
    let place = 0;
    speakingFor([ARCANE, TYPHOEUS, LIINO].map((operator) => ({ operator, cast: "battle" })), (list) => {
      asked.push(list);
      place = 0;
    });
    vi.spyOn(SearchRuns.prototype, "play").mockImplementation((_, list, seeds, first = 1) => {
      const key = JSON.stringify(list);
      const edit = edits.get(key) ?? worth(asked.length, place++) ?? flat;
      edits.set(key, edit);
      return Array.from({ length: seeds }, (__, i) => ({ dps: 100 * (1 + edit.gain(first + i)), fired: list.rules.map(() => 1), cuts: edit.cuts ? [cut] : [] }) as unknown as ListRun);
    });
    const g = guidedSearch(data, given, ultimateAlone, { ...short, screenSeeds: 2, confirmSeeds: 4, maxSeeds: 4, checkSeeds: 0, verifySeeds: 0, ...options });
    return { g, asked, gains: g.rounds.map(({ kept }) => kept && Math.round(100 * (kept.judged?.gain ?? 0))) };
  };

  it("is no edit that only the seeds it was picked on speak for", () => {
    const pickedLucky: Edit[] = [{ gain: (seed) => (seed <= 6 ? 0.1 : -0.4) }, { gain: (seed) => (seed <= 6 ? 0.1 : -0.01) }];
    expect(searchOf((round, place) => (round === 1 ? pickedLucky[place] : flat), { screenSeeds: 6, confirmSeeds: 8, maxSeeds: 8, rounds: 1 }).gains).toEqual([null]);
  });

  it("is the best edit that cuts no more ultimates than the list does, and the report says why a better one isn't", () => {
    const first: Edit[] = [{ gain: () => 0.1 }, { gain: () => 0.2, cuts: true }, { gain: () => 0.15 }];
    const { g, gains } = searchOf((round, place) => (round === 1 ? first[place] : place === 0 ? { gain: () => 0.5, cuts: true } : flat), { rounds: 2 });
    expect(gains).toEqual([15, null]);
    expect(g.rounds.map(({ refused }) => refused.length)).toEqual([1, 1]);
    const [, one, two] = formatGuided(data, g, "t", "in").split(/\nRound \d/) as [string, string, string];
    expect([one, two].map((text) => ["Kept: ", "Nothing kept.", "Nothing clears", "  Refused ", "  Also passed "].map((words) => text.split(`\n${words}`).length - 1))).toEqual([[1, 0, 0, 1, 1], [0, 1, 0, 1, 0]]);
  });

  it("is an edit that more seeds decide for, where the first ones nearly do", () => {
    const { g } = searchOf((round, place) => (round === 1 && place === 0 ? { gain: (seed) => [0.1, 0.1, -0.02, 0.02][seed - 1] ?? 0.05 } : flat), { maxSeeds: 8, rounds: 1 });
    expect(g.rounds[0]?.kept?.judged?.seeds).toBe(8);
  });

  it("is searched on from: its rollouts are the kept list's, and two more rounds may keep nothing", () => {
    const { g, asked, gains } = searchOf((round, place) => (round === 2 && place === 0 ? { gain: () => 0.1 } : round > 2 ? { gain: () => 0.05 } : flat), {});
    expect(gains).toEqual([null, 10, null, null]);
    expect(asked).toEqual([ultimateAlone, ultimateAlone, g.final.list, g.final.list]);
  });

  it("is searched on from twelve times at most", () => {
    expect(searchOf((round) => ({ gain: () => round }), {}).gains).toHaveLength(12);
  });

  const [ultimate] = ultimateAlone.rules as [RuleList["rules"][number]];
  const guarded: RuleList = { ...ultimateAlone, rules: [{ ...ultimate, when: { all: [ultimate.when, { sp: { atLeast: 0 } }] } }] };
  /** Fights nobody plays: what a list deals over 100 DPS, by seed, and what it cuts. */
  const dealing = (of: (list: RuleList, seed: number) => number, cutsOf: (list: RuleList, seed: number) => readonly CutUltimate[] = () => []) => {
    vi.spyOn(SearchRuns.prototype, "rollouts").mockImplementation((_, __, ___, fights) => Array.from({ length: fights }, () => []));
    vi.spyOn(SearchRuns.prototype, "play").mockImplementation((_, list, seeds, first = 1) =>
      Array.from({ length: seeds }, (__, i) => ({ dps: 100 * (1 + of(list, first + i)), fired: list.rules.map(() => 1), cuts: cutsOf(list, first + i) }) as unknown as ListRun),
    );
  };
  const few: GuidedOptions = { ...short, screenSeeds: 3, screenFirst: 2, confirmSeeds: 5, maxSeeds: 5, checkSeeds: 0, verifySeeds: 2, ladder: 1 };
  const byComplexity = (of: (complexity: number) => number) => {
    dealing((list) => of(learnability(list).complexity));
    return { given: guarded, g: guidedSearch(data, given, guarded, few) };
  };

  it("is a list that deals as much and asks less, and is written", () => {
    const { given: guarded, g } = byComplexity(() => 0);
    expect(guidedOutList(g)).toEqual(ultimateAlone);
    expect(g.verify).toMatchObject({ gain: 0, confirmed: true });
    expect(g.verify?.credit).toBeCloseTo(0.002 * (learnability(guarded).complexity - learnability(ultimateAlone).complexity), 9);
    expect(formatGuided(data, g, "t", "in")).toMatch(/\nConfirmed on 2 seeds .*: \+0\.00% ± 0\.00, \+0\.4% for a plainer list: better/);
    expect(g.ladder).toMatchObject({ of: "final", rungs: [], ends: "there is nothing left to take away" });
  });

  it("is a plainer list that deals less, where that costs less than its points are worth", () => {
    const { g } = byComplexity((complexity) => 0.0005 * complexity);
    expect(guidedOutList(g)).toEqual(ultimateAlone);
    expect(g.verify?.gain).toBeLessThan(0);
    expect(g.verify?.confirmed).toBe(true);
    // Its first seeds don't rule it out either.
    expect(g.rounds[0]?.tried.find(({ kind }) => kind === "plainer")?.screened).toBe(3);
  });

  it("is a harder list that deals more than its points are worth", () => {
    const { given: guarded, g } = byComplexity((complexity) => 0.003 * complexity);
    expect(learnability(g.final.list).complexity).toBeGreaterThan(learnability(guarded).complexity);
    expect(g.verify?.credit).toBeLessThan(0);
    expect(g.verify?.confirmed).toBe(true);
  });

  it("is the edit worth most, not the one that gains most", () => {
    dealing((list) => {
      const more = learnability(list).complexity - learnability(guarded).complexity;
      return more === 0 ? 0 : more > 0 ? 0.002 * more + 0.003 : 0.0025;
    });
    const { kept, alternatives } = guidedSearch(data, given, guarded, { ...few, rounds: 1 }).rounds[0] as NonNullable<ReturnType<typeof guidedSearch>["rounds"][number]>;
    expect(kept?.list).toEqual(ultimateAlone);
    expect(Math.max(...alternatives.map((other) => other.judged?.gain ?? 0))).toBeGreaterThan(kept?.judged?.gain as number);
  });

  describe("where it walks", () => {
    const walk: GuidedOptions = { ...few, confirmSeeds: 32, maxSeeds: 32, verifySeeds: 0, ladder: 0, walk: true };
    const opens = (list: RuleList) => list.opener.length === 1;
    const presses = (list: RuleList) => (Array.isArray(list.rules[0]?.do) ? list.rules[0].do.length : 1);
    /** Any list deals half as much again on a wide round's seeds, so two are told apart on the same ones alone. */
    const lucky = (seed: number) => (seed > 11000 ? 0.5 : 0);

    it("is found among all lists a step away once a round keeps nothing, on seeds of its own, and the next best one is tried on it", () => {
      dealing((list, seed) => lucky(seed) + (opens(list) ? 0.1 : 0) + (presses(list) > 1 ? 0.05 : 0));
      const g = guidedSearch(data, given, ultimateAlone, walk);
      expect([opens(g.final.list), presses(g.final.list)]).toEqual([true, 2]);
      expect(g.rounds.slice(0, 3).map(({ first, wide, kept }) => [first, wide !== undefined, kept?.kind])).toEqual([[1, false, undefined], [11001, true, "near"], [11101, false, "near"]]);
      expect(g.rounds[2]?.kept?.text).toMatch(/ \(of round 2's list\)$/);
      // Each time it is stuck, other seeds; the last time nothing is a step away.
      expect(g.rounds.filter(({ wide }) => wide !== undefined).map(({ first, kept }) => [first, kept !== null])).toEqual([[11001, true], [11201, false]]);
      expect(g.rounds.at(-1)?.wide).toBeDefined();
      for (const [{ dps }, dealt] of [[g.start, 100], [g.final, 115]] as const) expect(dps).toEqual(Array.from({ length: 32 }, () => expect.closeTo(dealt, 9) as number));
    });

    it("keeps nothing of the next best ones that only the seeds they were found on speak for", () => {
      dealing((list, seed) => lucky(seed) + (opens(list) ? 0.1 : 0) + (presses(list) > 1 && seed > 11000 && seed <= 11016 ? 0.05 : 0));
      const g = guidedSearch(data, given, ultimateAlone, walk);
      expect([opens(g.final.list), presses(g.final.list)]).toEqual([true, 1]);
      expect(g.rounds[2]?.tried.some(({ text }) => text.endsWith(" (of round 2's list)"))).toBe(true);
    });

    it("takes enough seeds to judge what it picked, and no more than a round has", () => {
      const refused = /takes 32 to 100 seeds, not (\d+) \(--confirm-seeds\) to (\d+) \(--max-seeds\)/;
      for (const [confirmSeeds, maxSeeds] of [[31, 64], [32, 101]] as const) expect(() => guidedSearch(data, given, ultimateAlone, { ...walk, confirmSeeds, maxSeeds })).toThrow(refused);
      expect(() => guidedSearch(data, given, ultimateAlone, { ...walk, confirmSeeds: 2, maxSeeds: 2, rounds: 0, walk: false })).not.toThrow();
    });

    it("is none that only the seeds it was picked on speak for", () => {
      dealing((list, seed) => lucky(seed) + (opens(list) ? (seed % 100 <= 16 ? 0.1 : -0.02) : 0));
      const g = guidedSearch(data, given, ultimateAlone, walk);
      expect(g.rounds.map(({ kept }) => kept)).toEqual([null, null]);
      expect(formatGuided(data, g, "t", "in")).toMatch(/\nRound 2 \(base 150\): the \d+ best of all \d+ lists a step away, after 2, then 6, then 16 seeds from 11001, the best played on 11001–11032:\n/);
    });
  });

  it("is judged on other fights with other luck, each of its own, and confirmed on the same", () => {
    /** The first of the seeds of each time it plays or tries something, with a kept edit in a wide round and in the one after. */
    const firsts = (luck?: number) => {
      vi.restoreAllMocks();
      const better = (list: RuleList) => (list.opener.length === 1 ? 0.1 : 0) + (Array.isArray(list.rules[0]?.do) && list.rules[0].do.length > 1 ? 0.05 : 0);
      dealing((list) => better(list));
      const options: GuidedOptions = { ...few, confirmSeeds: 32, maxSeeds: 32, checkSeeds: 2, ladder: 0, walk: true, ...(luck !== undefined && { luck }) };
      const { rounds, check, verify, final } = guidedSearch(data, given, ultimateAlone, options);
      const compared = compareGuided(data, given, [{ file: "a", list: final.list }], options);
      expect(rounds.filter(({ kept }) => kept).length).toBe(2);
      expect([check?.gain, verify?.first]).toEqual([expect.closeTo(0.15, 9) as number, 2001]);
      // One seed alone is an example check's (exampleChecks).
      return { played: vi.mocked(SearchRuns.prototype.play).mock.calls.flatMap(([, , seeds, first = 1]) => (seeds === 1 ? [] : first)), tried: vi.mocked(SearchRuns.prototype.rollouts).mock.calls.map(([, , , , first]) => first), rounds: rounds.map(({ first }) => first), compared: compared.first };
    };
    const [usual, other] = [firsts(), firsts(2)];
    const moved = (first: number) => first + 200_000;
    /** The check's, the confirmation's. */
    const stay = new Set([1001, 2001]);
    expect([...stay, 1, 11001].filter((first) => !usual.played.includes(first))).toEqual([]);
    expect(other).toEqual({ played: usual.played.map((first) => (stay.has(first) ? first : moved(first))), tried: usual.tried.map(moved), rounds: usual.rounds.map(moved), compared: moved(usual.compared) });
    expect(usual.tried[0]).toBe(5001);
    expect(firsts(0)).toEqual(usual);
  });

  it("is no list whose guard asks more than it brings", () => {
    const isGuarded = (list: RuleList) => JSON.stringify(list).includes('"since"');
    const cuts = (list: RuleList) => (list.rules.length > 1 && !isGuarded(list) ? [{ ...cut, rule: 1 }] : []);
    dealing((list) => (list.rules.length > 1 ? 0.03 : 0), cuts);
    const g = guidedSearch(data, given, ultimateAlone, { ...few, rounds: 1 });
    expect(g.rounds[0]?.refused[0]?.guards).toBeGreaterThan(0);
    expect(g.rounds[0]?.kept).toBeNull();
  });

  it("is held against the list with the guard it couldn't do without, by DPS and points alike, also where that guard goes again", () => {
    const has = (list: RuleList, cue: string) => JSON.stringify(list).includes(`"${cue}"`);
    // The guard costs 5%, and only the list with both conditions needs it.
    dealing((list) => (JSON.stringify(list) === JSON.stringify(guarded) ? 0 : has(list, "since") && has(list, "sp") ? -0.05 : -0.045), (list) => (has(list, "sp") && !has(list, "since") ? [{ ...cut, rule: 0 }] : []));
    const g = guidedSearch(data, given, guarded, { ...few, checkSeeds: 2 });
    expect(g.final.list).toEqual(ultimateAlone);
    const withGuard = g.rounds[0]?.kept?.list as RuleList;
    expect([has(withGuard, "since"), g.rounds[0]?.round]).toEqual([true, 0]);
    expect(g.given).toEqual(withGuard);
    const gain = expect.closeTo(0.955 / 0.95 - 1, 9) as number;
    expect(g.verify).toMatchObject({ start: expect.closeTo(95, 9) as number, gain, credit: expect.closeTo(0.002 * (learnability(withGuard).complexity - learnability(ultimateAlone).complexity), 9) as number });
    expect(g.check).toMatchObject({ start: expect.closeTo(95, 9) as number, gain });
    expect(formatGuided(data, g, "t", "in")).toMatch(/\nConfirmed on 2 seeds .* the list --out writes against the input list with its cuts guarded: 95 → 96: /);
  });

  // Round 135: two searches' best lists were refused for a cut that only the verify seeds showed.
  it("is guarded where only the verify seeds show what it cuts, and then confirmed and written", () => {
    const has = (list: RuleList, cue: string) => JSON.stringify(list).includes(`"${cue}"`);
    dealing((list) => (has(list, "sp") ? 0 : 0.1), (list, seed) => (seed === 2002 && !has(list, "sp") && !has(list, "since") ? [{ ...cut, rule: 0 }] : []));
    const g = guidedSearch(data, given, guarded, few);
    expect(g.rounds.map(({ kept }) => kept?.kind ?? null)).toEqual(["plainer", null, null, "guard"]);
    expect(has(guidedOutList(g), "since")).toBe(true);
    expect([g.verify?.confirmed, g.checks?.pass, g.ladder?.of]).toEqual([true, true, "final"]);
    // Its plainest version is the list without the guard, which its three fights of the example checks don't refuse.
    expect(g.ladder).toMatchObject({ rungs: [], play: 0, ends: "whatever goes next, an ultimate is cut short" });
  });

  it("is no better than its input where only that guard was kept", () => {
    dealing(() => 0, (list) => (JSON.stringify(list).includes('"since"') ? [] : [{ ...cut, rule: 0 }]));
    const g = guidedSearch(data, given, ultimateAlone, { ...few, rounds: 1 });
    expect(g.rounds.map(({ round, kept }) => [round, kept !== null])).toEqual([[0, true], [1, false]]);
    expect(g.verify).toMatchObject({ gain: 0, credit: 0, confirmed: false });
    // Its ladder goes down from the guarded one too, and says so.
    const withGuard = g.rounds[0]?.kept?.list as RuleList;
    expect(g.ladder).toMatchObject({ of: "input", top: { complexity: learnability(withGuard).complexity } });
    expect(formatGuided(data, g, "t", "in")).toContain("the input list with its cuts guarded (the final one isn't written)");
  });

  /** A list with more to take away, at no loss, than there are places. */
  const wordy: RuleList = { ...ultimateAlone, rules: [{ ...ultimate, when: { all: [ultimate.when, ...[0, 1, 2, 3, 4].map((atLeast) => ({ sp: { atLeast } }))] } }] };
  const battles = (list: RuleList) => JSON.stringify(list.rules).split('"cast":"battle"').length - 1;

  it("is two edits that are worth their points only together, however many take something away", () => {
    dealing((list) => [0, 0.004, 0.06][battles(list)] ?? 0.06);
    speakingFor([ARCANE, TYPHOEUS].map((operator) => ({ operator, cast: "battle" })));
    const { kept, tried } = guidedSearch(data, given, wordy, { ...few, rounds: 1 }).rounds[0] as NonNullable<ReturnType<typeof guidedSearch>["rounds"][number]>;
    expect(kept?.kind).toBe("merge");
    expect(battles(kept?.list as RuleList)).toBe(2);
    // Neither alone is worth its points, and the four best of each kind were judged.
    const adds = tried.filter((edit) => edit.kind === "rollout");
    expect(adds.every((edit) => edit.screen.gain + edit.credit < 0 && edit.screened === 3)).toBe(true);
    expect([true, false].map((asksMore) => tried.filter((edit) => edit.judged && edit.credit < 0 === asksMore).length)).toEqual([expect.any(Number), 4]);
  });

  it("is an edit of any gain at no price", () => {
    const by = (price: number) => {
      dealing((list) => (battles(list) > 0 ? 0.001 : 0));
      speakingFor([{ operator: ARCANE, cast: "battle" }]);
      return guidedSearch(data, given, ultimateAlone, { ...few, rounds: 1, price }).rounds[0]?.kept?.judged?.gain ?? null;
    };
    expect([by(0), by(0.002)]).toEqual([expect.closeTo(0.001, 9), null]);
  });

  it("has no rung on which its own player cuts an ultimate short, though the 0.3 s one doesn't", () => {
    const fight = example("variants/si-mimino-rossi-akekuri-new-gear");
    const list = resolveRuleList(data, fight.team.map((build) => build.operator), fixedRules("akekuri-casual"));
    const player = PLAYER_PROFILES.casual as PlayerProfile;
    const failing = (l: ResolvedRuleList, by?: PlayerProfile) => exampleChecks(data, fight, undefined, l, { player: by }).filter((cuts) => cuts.length > 0).length;
    /** Her combo, whether or not she is in her ultimate. */
    const combo = { combo: "chr_0019_karin" };
    const without = { ...list, rules: list.rules.map((rule) => (JSON.stringify(rule.when).includes(JSON.stringify(combo)) ? { ...rule, when: combo } : rule)) };
    // What the rest needs, not what it checks: a kit's change can take it from this fight (round 129).
    expect([failing(list), failing(list, player), failing(without), failing(without, player) > 0], "this fight no longer shows a cut only the casual player makes: take another of FIXED_RULES").toEqual([0, 0, 0, true]);
    // Only that one is as good as the list; the checks' fights are played.
    const play = SearchRuns.prototype.play;
    vi.spyOn(SearchRuns.prototype, "play").mockImplementation(function (this: SearchRuns, scenario, l, seeds, first, more) {
      if (more?.checked) return play.call(this, scenario, l, seeds, first, more);
      const rules = JSON.stringify(l.rules.map(({ when, do: press }) => [when, press]));
      const good = [list, without].some((x) => JSON.stringify(x.rules.map(({ when, do: press }) => [when, press])) === rules);
      return Array.from({ length: seeds }, () => ({ dps: good ? 100 : 90, fired: l.rules.map(() => 1) }) as unknown as ListRun);
    });
    const ladder = (options: GuidedOptions) => guidedSearch(data, fight, list, { ...search, ...options, rounds: 0, ladder: 1 }).ladder?.rungs.map((rung) => rung.list.rules.map((rule) => rule.when));
    expect(ladder({})).toEqual([without.rules.map((rule) => rule.when)]);
    expect(ladder({ player })).toEqual([]);
  });

  it("has a ladder only where it is written, else the input list has", () => {
    dealing((list, seed) => (list.rules.length > 1 && seed < 2001 ? 0.1 : 0));
    const g = guidedSearch(data, given, guarded, few);
    expect([g.verify?.confirmed, g.ladder?.of]).toEqual([false, "input"]);
    expect(g.ladder?.rungs[0]?.list).toEqual(ultimateAlone);
  });

  it("is, of several lists compared, the one worth most", () => {
    dealing((list) => (learnability(list).complexity > learnability(ultimateAlone).complexity ? 0.003 : 0));
    const files = [{ file: "guarded", list: guarded }, { file: "alone", list: ultimateAlone }];
    expect([undefined, 0].map((price) => compareGuided(data, given, files, { ...short, seeds: 2, ...(price === undefined ? {} : { price }) }).best)).toEqual([1, 0]);
  });
});

describe("a search the core can't play", () => {
  const nobodys = { scenario: { ...given, enemyActions: [{ kind: "attack", at: [30] }] } satisfies Fight, label: "attacked" };
  const everySearch: Readonly<Record<string, (list: RuleList, also?: typeof nobodys) => Promise<unknown>>> = {
    guided: async (list, also) => guidedSearch(data, given, list, { ...search, ...(also && { also }) }),
    diagnose: (list, also) => diagnose(data, also?.scenario ?? given, list, short),
    "gear on rules": (list, also) => gearOnRules(data, given, list, new Map(), { ...short, ...(also && { also }) }),
    "gear loop": (list, also) => gearLoop(data, given, list, new Map(), { ...short, ...(also && { also }) }),
  };
  it.each(Object.entries(everySearch))("is refused before its first fight, by what is lacking: %s", async (_name, run) => {
    const played = vi.spyOn(SearchRuns.prototype, "play");
    await expect(run(withFiller)).rejects.toThrow("a rule list can't be played with filler dive (the rule list): change it");
    await expect(run(ultimateAlone, nobodys)).rejects.toThrow("can't be played with an enemy action attack at a time of its own: leave it out");
    expect(played).not.toHaveBeenCalled();
  });

  it("isn't begun from the lists before the one refused either", () => {
    const folder = mkdtempSync(join(tmpdir(), "efsim-searches-"));
    try {
      const files = [ultimateAlone, withFiller].map((list, i) => join(folder, `${i}.rules.json`));
      files.forEach((file, i) => writeFileSync(file, JSON.stringify([ultimateAlone, withFiller][i])));
      const { status, stderr } = spawnSync(process.execPath, [join(ROOT, "packages/cli/src/main.ts"), "rules", join(ROOT, "examples/typhoeus-arcane-liino-perlica.scenario.json"), ...files, "--guided", "--duration", "20"], { encoding: "utf8" });
      expect(status).not.toBe(0);
      expect(stderr).toContain("can't be played with filler dive");
      expect(stderr).not.toContain("search 1 of 2");
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  }, testTimeout(30_000));
});

describe("a marginal value", () => {
  it("is taken on the same seeds as what it is compared with, the later ones too", async () => {
    // Long enough that some step's gain differs between two seeds (MARGINAL_NOISY), which gets it the later ones.
    const seconds = 40;
    const { marginal } = await diagnose(data, given, whole, { seconds, seeds: 3, marginalSeeds: 2, marginalMaxSeeds: 5, operators: [ARCANE] });
    const probes = new Map(gearProbes(data).map((probe) => [probe.key, probe]));
    const seen = new Set(marginal.map(({ seeds }) => seeds));
    expect([...seen].sort()).toEqual([2, 5]);
    for (const { operator, probe, seeds, gain, se } of marginal) {
      const id = `probe:${probe.key}`;
      const with1 = { ...data, gear: { ...data.gear, [id]: probePiece(probes.get(probe.key) as typeof probe) } };
      expect({ gain, se }).toEqual(paired(dps(given, whole, seeds, 1, data, seconds), dps(wearing(given, operator, [id]), whole, seeds, 1, with1, seconds)));
    }
  });
});

/** Typhoeus in gear that heals; her own is a candidate. */
const herGear = (liinos.team.find((build) => build.operator === TYPHOEUS) as Build).gear.map((piece) => piece.id).sort();
const healing = { id: "item_equip_t4_suit_heal01_edc_03", artifice: [3, 3, 3] as const };
const inHealingGear: Fight = { ...given, team: given.team.map((build) => (build.operator === TYPHOEUS ? { ...build, gear: herGear.map(() => healing) } : build)) };
const from = (gear: readonly string[]) => ({ operator: TYPHOEUS, gear, sources: [{ kind: "file" as const, label: "test" }] });
const onlyHers = { ...short, keep: new Set(TEAM.filter((operator) => operator !== TYPHOEUS)) };
const ascent = { seeds: 3, marginalSeeds: 0, passes: 1, generated: 0, sets: 0 };

describe("gear on rules", () => {
  it("tells the chosen gear on seeds from 1001, and lists what the core can't play", async () => {
    const { buffs = [], ...set } = data.kits.equipment.suit_atk02 as EquipmentKit;
    const kits = { ...data.kits, equipment: { ...data.kits.equipment, suit_atk02: { ...set, buffs: buffs.map((buff) => ({ ...buff, madeUp: 1 })) } } };
    const strange = Object.keys(data.gear).filter((id) => id.startsWith("item_equip_t4_suit_atk02_edc")).slice(0, 1).flatMap((id) => [id, id, id, id]);
    const r = await gearOnRules({ ...data, kits }, inHealingGear, whole, new Map([[TYPHOEUS, [from(herGear), from(strange)]]]), { ...onlyHers, ...ascent, maxSeeds: 3, noAfter: true });
    expect(r.changes.map(({ to }) => [...to].sort())).toEqual([herGear]);
    const [start, final] = [inHealingGear, { ...inHealingGear, team: r.team }].map((fight) => dps(fight, whole, 3, 1001)) as [number[], number[]];
    expect(start).not.toEqual(dps(inHealingGear, whole, 3, 1));
    expect(r.confirm).toEqual({ start, final, ...paired(start, final) });
    expect(r.lacks).toEqual([{ operator: TYPHOEUS, gear: strange, features: ["buff.madeUp"] }]);
  });

  it("says how small a gain could have been missed: twice the largest error of the loadouts not clearly behind", () => {
    const row = (gear: readonly string[], gain: number, se: number, behind = false) => ({ gear, sources: ["test"], dps: 1, gain, se, seeds: 6, behind });
    const team = given.team;
    const tables = new Map([
      [TYPHOEUS, [row(herGear, 0, 0), row(["a"], 0.01, 0.012), row(["b"], -0.01, 0.02), row(["c"], -0.02, 0.05, true)]],
      [ARCANE, [row(["a"], 0.0001, 0.00001)]],
      [LIINO, [row(team.find((build) => build.operator === LIINO)?.gear.map(({ id }) => id) ?? [], 0, 0)]],
      [PERLICA, [row(["a"], -0.2, 0.01, true)]],
    ]);
    expect([...leastSeen({ team, tables })]).toEqual([[TYPHOEUS, 0.04], [ARCANE, 0.001], [LIINO, Infinity], [PERLICA, 0]]);
    expect(unseenWords(data, { team, tables })).toMatch(/: Typhoeus 4\.0%, Arcane 0\.1%; .* below that\. Every other one compared was clearly behind: Perlica\. Nothing else was tried: Liino\.$/);
  });
});

describe("a change of gear", () => {
  const candidates = new Map([[TYPHOEUS, [from(herGear)]]]);

  it("is taken by its gain on fresh seeds, both starts together", async () => {
    const { changes, rejected } = await gearOnRules(data, inHealingGear, whole, candidates, { ...onlyHers, ...ascent, maxSeeds: 4, noAfter: true, also: fromZero });
    const starts = [inHealingGear, fromZero.scenario];
    const seeds = [4, 16].map((n) => {
      const [worn, hers] = [inHealingGear.team, inHealingGear.team.map((build) => (build.operator === TYPHOEUS ? { ...build, gear: herGear.map((id) => liinos.team.flatMap((b) => b.gear).find((piece) => piece.id === id) as Build["gear"][number]) } : build))].map((team) => {
        const [a, b] = starts.map((scenario) => dps({ ...scenario, team }, whole, n, TAKE_SEED)) as [number[], number[]];
        return a.map((x, i) => (x + (b[i] as number)) / 2);
      }) as [number[], number[]];
      return paired(worn, hers);
    });
    expect(rejected).toEqual([]);
    expect(changes).toHaveLength(1);
    expect(seeds).toContainEqual({ gain: changes[0]?.gain, se: changes[0]?.se });
  });
});

describe("the gear loop", () => {
  const loop = (scenario: Fight, also?: typeof fromZero) =>
    gearLoop(data, scenario, ultimateAlone, new Map([[TYPHOEUS, [from(herGear)]]]), { ...onlyHers, rounds: 1, gear: ascent, guided: search, finalSeeds: 3, ...(also && { also }) });

  it("compares its result with the start on seeds from 3001", async () => {
    const r = await loop(inHealingGear, fromZero);
    expect([r.rounds[0]?.gearChanged, r.rounds[0]?.listChanged]).toEqual([true, true]);
    const starts = [inHealingGear, fromZero.scenario];
    const [start, final] = [{ team: inHealingGear.team, list: ultimateAlone }, r].map(({ team, list }) => {
      const [a, b] = starts.map((scenario) => dps({ ...scenario, team }, list, 3, 3001)) as [number[], number[]];
      return a.map((x, i) => (x + (b[i] as number)) / 2);
    }) as [number[], number[]];
    expect(r.gain).toMatchObject({ seeds: 3, start: mean(start), final: mean(final), ...paired(start, final) });
  });

  it("tells each change of gear alone against the given gear, both with the final list, and as cases that play the same", async () => {
    const scenario = "examples/typhoeus-arcane-liino-perlica.scenario.json";
    const loopOn = (fight: Fight, gear: readonly string[]) => gearLoop(data, fight, whole, new Map([[TYPHOEUS, [from(gear)]]]), { ...onlyHers, rounds: 1, gear: ascent, guided: { rounds: 0 }, finalSeeds: 3, ties: 0, also: fromZero });
    // Both her kits were healing ones: only they are changes, whatever order the new loadout is written in.
    const hers = (liinos.team.find((build) => build.operator === TYPHOEUS) as Build).gear;
    const kitSlots = hers.flatMap(({ id }, i) => (data.gear[id]?.part === 2 ? [i] : []));
    const worn = { ...liinos, team: liinos.team.map((build) => (build.operator === TYPHOEUS ? { ...build, gear: hers.map((piece, i) => (kitSlots.includes(i) ? { ...healing } : piece)) } : build)) };
    const r = await loopOn(worn, herGear);
    expect(r.rounds[0]?.gearChanged).toBe(true);
    const objective = (team: readonly Build[]) => {
      const [a, b] = [worn, fromZero.scenario].map((start) => dps({ ...start, team }, r.list, 3, 3001)) as [number[], number[]];
      return a.map((x, i) => (x + (b[i] as number)) / 2);
    };
    const [all, ...single] = r.parts.each;
    expect(all?.changes.map(({ slot }) => slot).sort()).toEqual(kitSlots);
    expect(all?.changes.map(({ is }) => is.id).sort()).toEqual(kitSlots.map((slot) => hers[slot]?.id).sort());
    expect(single.map(({ changes }) => changes)).toEqual(all?.changes.map((change) => [change]));
    // Which of two kits goes in which of the two places is all the same.
    const wears = (changes: readonly PieceChange[]) => worn.team.map((build) => (build.operator === TYPHOEUS ? { ...build, gear: build.gear.map((piece, i) => changes.find(({ slot }) => slot === i)?.is ?? piece) } : build));
    for (const { changes, gain, se } of r.parts.each) expect({ gain, se }).toEqual(paired(objective(worn.team), objective(wears(changes))));
    expect(new Set(r.parts.each.map(({ gain }) => gain)).size).toBe(3);
    expect(r.parts.all).toEqual(paired(objective(worn.team), objective(r.team)));

    const text = formatGearLoop(data, r, "t", { scenario, rules: "examples/typhoeus-arcane-liino-perlica.rules.json" });
    expect(text).toMatch(/The new gear taken apart.*\n.*\n.*\n *Typhoeus .*both pieces/);
    const forms = parseForms(text.slice(text.indexOf("  @scenario"), text.indexOf("The last round's shortlists")));
    const builds = forms.slice(1).map((form) => formRow(data, form, () => worn).scenario.team);
    expect(builds).toEqual(r.parts.each.map(({ changes }) => wears(changes)));
  });

  // Round 154: a set that pays in one team and costs in three others was found out by hand.
  it("tells the same changes in another team, with its list, for whoever is there", () => {
    const hers = (liinos.team.find(({ operator }) => operator === TYPHOEUS) as Build).gear;
    const changed = liinos.team.map((build) => (build.operator === TYPHOEUS ? { ...build, gear: hers.map((piece, i) => (i === 0 ? { ...healing } : piece)) } : build));
    const result = { parts: { each: [{ operator: TYPHOEUS, changes: [], gain: 0, se: 0 }], all: { gain: 0, se: 0 } }, team: changed, gain: { seeds: 3 } } as unknown as GearLoopResult;
    const other = { label: "the other", list: ultimateAlone, scenario: { ...liinos, rotation: [] }, alsoScenario: { ...fromZero.scenario, rotation: [] } };
    const played = [liinos.team, changed].map((team) => {
      const [a, b] = [liinos, fromZero.scenario].map((start) => dps({ ...start, team }, ultimateAlone, 3, 3001)) as [number[], number[]];
      return a.map((x, i) => (x + (b[i] as number)) / 2);
    }) as [number[], number[]];
    const text = partsInTeam(data, result, other, short).join("\n");
    expect(text).toMatch(/^The same in the other, with its own list on both sides:\n/);
    expect(text).toContain(mvText(paired(...played)));
    expect(paired(...played).gain).not.toBe(0);
    const without = { ...liinos, rotation: [], team: liinos.team.filter(({ operator }) => operator !== TYPHOEUS) };
    expect(partsInTeam(data, result, { label: "another", list: ultimateAlone, scenario: without }, short)).toEqual(["In another it changes nothing: nobody there would wear a new piece."]);
  });

  it("puts a piece where one of its part was, or at the end where that place was empty", () => {
    const hers = liinos.team.find((build) => build.operator === TYPHOEUS) as Build;
    const bare = { ...hers, gear: hers.gear.slice(2) };
    const parts = gearParts(data, [bare], [{ ...hers, gear: [...hers.gear].reverse() }]);
    expect(parts.map(({ changes }) => changes.length)).toEqual([2, 1, 1]);
    const ids = (gear: Build["gear"] | undefined) => gear?.map(({ id }) => id).sort();
    expect(ids(withPart([bare], parts[0] as GearPart)[0]?.gear)).toEqual(ids(hers.gear));
    expect(withPart([bare], parts[2] as GearPart)[0]?.gear).toHaveLength(3);
    expect(partForms(data, parts.slice(0, 1), "x.scenario.json", "y").filter((line) => line.startsWith("build: "))).toEqual([2, 3].map((slot) => expect.stringMatching(new RegExp(`^build: Typhoeus\\.gear\\.${slot}=\\{"id"`)) as unknown));
  });

  it("settles without another ascent once the list search and the ascent's last pass changed nothing", async () => {
    const rounds = async (passes: number) =>
      (await gearLoop(data, inHealingGear, whole, new Map([[TYPHOEUS, [from(herGear)]]]), { ...onlyHers, rounds: 2, gear: { ...ascent, passes }, guided: { rounds: 0 }, finalSeeds: 2, ties: 0 }));
    const [twice, once] = [await rounds(2), await rounds(1)];
    expect([twice.stop, twice.rounds.map((x) => x.gearChanged)]).toEqual(["settled", [true]]);
    expect([once.stop, once.rounds.map((x) => x.gearChanged)]).toEqual(["settled", [true, false]]);
  });

  it("takes no list that rules --guided wouldn't write, though confirmed", async () => {
    const r = await loop(lateUltimate);
    expect([r.rounds[0]?.guided?.verify?.confirmed, r.rounds[0]?.listChanged]).toEqual([true, false]);
    expect(r.list).toEqual(ultimateAlone);
    expect(formatGearLoop(data, r, "t")).toMatch(/ confirmed on 3 seeds from 2001 \([^)]*, -[\d.]+% for a harder list\), but failing the example checks more often than the list before, so not taken\./);
  });

  it("says of a runner-up whether it is better, tied or worse", () => {
    const runnerUp = (gain: number, tied: boolean): LoopAlternative => ({ operator: TYPHOEUS, gear: herGear, sources: ["test"], gain, se: 0.001, tied });
    const made = (alternatives: readonly LoopAlternative[], starts = ["given", "zero"]) =>
      ({ rounds: [], stop: "settled", startTeam: liinos.team, startList: ultimateAlone, team: liinos.team, list: ultimateAlone, gain: { gain: 0, se: 0, start: 1, final: 1, seeds: 3, perStart: [] }, alternatives, tieSeeds: 3, parts: { each: [], all: { gain: 0, se: 0 } }, starts, reaction: 0.3, fight: "20 s fight", runs: 0, secondsTaken: 0, code: "x" }) satisfies GearLoopResult;
    const words = (...result: Parameters<typeof made>) => formatGearLoop(data, made(...result), "t");
    const [better, tied, worse] = [runnerUp(0.02, false), runnerUp(0.001, true), runnerUp(-0.02, false)];
    const all = words([better, tied, worse]);
    expect([...all.matchAll(/^ {4}(better|tied|worse): .*?, ([+-][\d.]+%)/gm)].map((x) => [x[1], x[2]])).toEqual([["better", "+2.00%"], ["tied", "+0.10%"], ["worse", "-2.00%"]]);
    expect(all).toMatch(/The chosen gear isn't the best on these seeds: .* did better beyond the noise\. The ascent chooses on fewer seeds \(more --seeds may take it\), and leaves a loadout that is worse from the second start\.\n/);
    expect(words([better], ["given"])).toMatch(/\(more --seeds may take it\)\.\n/);
    expect(words([tied, worse])).toMatch(/Not one clear best: 1 loadout tied/);
    expect(words([worse])).toMatch(/One clear best/);
  });
});

describe("the gear loop from waiting lists", () => {
  it("tries none that fails the example checks more often than the given list", async () => {
    const fight = example("variants/si-gilberta-rossi-akekuri");
    const operators = fight.team.map((build) => build.operator);
    const list = resolveRuleList(data, operators, { opener: [], rules: operators.map((operator) => ({ when: { ultimate: operator }, do: { operator, cast: "ultimate" as const } })) });
    // Every list that presses Akekuri's together with another is said to cut something, no other one.
    const cut: CutUltimate = { frame: 1, operator: LIINO, skill: "x", buff: "x", rule: null, ultimate: 0, ends: 2 };
    const play = SearchRuns.prototype.play;
    const played = vi.spyOn(SearchRuns.prototype, "play").mockImplementation(function (this: SearchRuns, scenario, l, seeds, first, more) {
      const runs = play.call(this, scenario, l, seeds, first, more);
      const withHers = l.rules.some((rule) => Array.isArray(rule.do) && rule.do.length > 1 && rule.do.some((step) => step.operator === "chr_0019_karin"));
      return more?.checked ? runs.map((run) => ({ ...run, cuts: withHers ? [cut] : [] })) : runs;
    });
    const r = await gearLoopFromStarts(data, fight, list, new Map(), { ...short, keep: new Set(operators), rounds: 1, gear: ascent, guided: { rounds: 0 }, finalSeeds: 2, ties: 0, waiting: 1, startSeeds: 2, choiceSeeds: 2 });
    played.mockRestore();
    expect(r.screened.map((x) => x.text).sort()).toEqual(["Gilberta waits for Rossi's ultimate", "Si and Gilberta wait for Rossi's ultimate", "Si waits for Rossi's ultimate"]);
    expect(r.left.filter((x) => /^.*Akekuri.*: it cuts an operator's own ultimate short/.test(x))).toHaveLength(4);
  });

  it("starts from the best one and comes back with that loop's gear and list, its gain told over the given list", async () => {
    const fight = example("variants/si-gilberta-rossi-akekuri");
    const operators = fight.team.map((build) => build.operator);
    const rossi = "chr_0028_wulfa";
    const energy = Object.fromEntries(operators.map((operator) => [operator, 1000]));
    // All four ultimates ready at the start, hers pressed first: a list that has her wait for the others' does better.
    const pressed = [rossi, ...operators.filter((operator) => operator !== rossi)];
    const list = resolveRuleList(data, operators, { opener: [], rules: pressed.map((operator) => ({ when: { ultimate: operator }, do: { operator, cast: "ultimate" as const } })) });
    const worn = { ...fight, startEnergy: energy, team: fight.team.map((build) => (build.operator === rossi ? { ...build, gear: build.gear.slice(1) } : build)) };
    const own = fight.team.find((build) => build.operator === rossi)?.gear.map((piece) => piece.id) ?? [];
    const r = await gearLoopFromStarts(data, worn, list, new Map([[rossi, [from(own)]]]), {
      ...short, keep: new Set(operators.filter((operator) => operator !== rossi)), rounds: 1, gear: ascent, guided: { rounds: 0 }, finalSeeds: 2, ties: 0, waiting: 1, startSeeds: 2, choiceSeeds: 4,
    });
    expect(r.screened.length).toBeGreaterThan(2);
    const best = Math.max(...r.screened.map((x) => x.gain));
    expect(r.screened.filter((x) => x.start).map((x) => x.gain)).toEqual([best]);
    expect(r.ends.map((x) => x.text)).toEqual(["the given list", r.screened.find((x) => x.gain === best)?.text]);

    const [first, second] = r.ends.map((x) => x.result);
    const on = (setup: { team: readonly Build[]; list: ResolvedRuleList } | undefined, seeds: number, from1: number) => dps({ ...worn, team: setup?.team ?? [] }, setup?.list ?? list, seeds, from1);
    expect(r.ends[1]).toMatchObject(paired(on(first, 4, 4001), on(second, 4, 4001)));
    expect(r.kept).toBe(1);
    expect(r.result.list).toEqual(second?.list);
    expect(r.result.list).not.toEqual(first?.list);
    // Each loop put her missing piece back on, in a team of its own.
    expect(r.result.team).toBe(second?.team);
    expect(r.result.team.find((build) => build.operator === rossi)?.gear.map((piece) => piece.id).sort()).toEqual([...own].sort());
    expect(r.result.gain).toMatchObject(paired(on({ team: worn.team, list }, 2, 3001), on(second, 2, 3001)));

    const loops = r.ends.reduce((a, x) => a + x.result.runs, 0);
    expect(r.runs).toBeGreaterThan(loops);
    expect(formatStarts(data, { ...r, runs: 1234, secondsTaken: 2820 }).join("\n")).toContain("The whole command: 1234 runs in 47 min");
  });
});
