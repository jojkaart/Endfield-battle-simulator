// The rule tooling around the driver (cli rules.ts, assume.ts; docs/design/rules.md "Rule-based rotations"): comparing two
// lists on common and fresh seeds, the kits' assumption switches (in-game test 109's alternative for Si's Haste), and
// the zero-energy companion scenario the guided search and gear on rules judge by default.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { describe, expect, it, vi } from "vitest";
import { loadGameData, operatorId } from "@efsim/data";
import {
  FPS, PLAYER_PROFILES, advance, apply, createContext, distributionCritMode, init, kitAssumptions, playRules, policyDistribution, resolveRuleList, rulesFight, simulate,
  type PlayerProfile, type PolicyRun, type ResolvedRuleList, type RuleList, type TimelineScenario,
} from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { builtCore } from "@efsim/lean";
import { buildVariant, caseGrid, controlledVariant, foundText, objectiveText, orders, pairedText, readRuleList, ruleListText, rulesCommand, rulesTable, slot1Variant, splitCase, teamCases, variantNotes, variantSecondStart, writeRuleList, type RulesOptions, type RulesRecord, type TableCaseRecord } from "../packages/cli/src/rules.ts";
import rulesModule from "../packages/cli/src/commands/rules.ts";
import { CorePlayer, SearchRuns } from "../packages/cli/src/ruleruns.ts";
import { paired } from "../packages/cli/src/diagnose.ts";
import { readRules } from "../scripts/team-ab.ts";
import { checksLines, compareGuided, COMPARE_SEED, deletionEdits, formatComparison, formatGuided, guidedOutList, guidedSearch, outChangeLines, partialPath, repairInput, ruleListDiff, rungPath, unconfirmedPath, writeGuided, type GuidedResult } from "../packages/cli/src/guided.ts";
import { alternatives, holds, parseAssume, underAssume } from "../packages/cli/src/assume.ts";
import { zeroCompanion } from "../packages/cli/src/companion.ts";
import { fixedRules } from "./helpers/rule-lists.ts";
import { testTimeout } from "./helpers/timeout.ts";

// Built here, where no time limit of a test counts it.
builtCore();
const data = loadGameData();
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OWNER = join(ROOT, "examples/estella-si-akekuri-arcane.scenario.json");
const owner = readScenario(OWNER);
const SI = "chr_0036_jsspsi";

describe("the plain report", () => {
  it("has the numbers of the seeds it was asked for, as the old engine's runs come to", () => {
    // Rossi's crit triggers have the crits they read rolled; from zero there is an opener, and presses are given up.
    const scenario = readScenario(join(ROOT, "examples/si-mimino-rossi-akekuri-zero.scenario.json"));
    const written = readRuleList(join(ROOT, "examples/si-mimino-rossi-akekuri.rules.json"));
    const r = JSON.parse(rulesCommand(data, scenario, written, "l", { seconds: 80, seeds: 2, firstSeed: 5, json: true })) as RulesRecord;
    const fight = rulesFight(scenario, 80);
    const crit = distributionCritMode(data, fight);
    const list = resolveRuleList(data, fight.team.map((x) => x.operator), written);
    const runs = [5, 6].map((seed) => playRules(data, { ...fight, options: { ...fight.options, crit, seed } }, list, { seed }));
    const [first, second] = runs as [PolicyRun, PolicyRun];
    const { sd, sdDelays, sdCrits, p5, p95 } = policyDistribution(runs.map((x) => x.moments));
    const mean = (of: (run: PolicyRun) => number) => (of(first) + of(second)) / 2;
    const shares = Object.entries(first.perOperator).sort(([, a], [, b]) => b - a).map(([operator, damage]) => ({ operator, share: damage / first.total }));
    const told = {
      perSeed: runs.map((x) => x.dps), totals: runs.map((x) => x.total), distribution: { sd, sdDelays, sdCrits, p5, p95 }, shares,
      whole: { total: mean((x) => x.total), seconds: 80, openerEnd: first.openerEnd / FPS }, first60: mean((x) => x.first60),
      byMinute: first.byMinute, givenUp: first.givenUp.length, fired: first.fired,
    };
    expect(r).toMatchObject(JSON.parse(JSON.stringify(told), (_key, x: unknown) => (typeof x === "number" ? expect.closeTo(x, 2) : x)) as object);
  }, testTimeout(60_000));

  it("says what a run skipped", () => {
    // The SP of the start pays for two or three of Ardelia's battle skills; the rule's cue never holds.
    const battle = { operator: "Ardelia", cast: "battle" } as const;
    const lit = { combo: "Ardelia" };
    const list: RuleList = { opener: [battle, battle, battle, battle], rules: [{ when: { all: [lit, { not: lit }] }, do: { operator: "Ardelia", cast: "combo" } }] };
    const text = rulesCommand(data, readScenario(join(ROOT, "examples/ink-melt.scenario.json")), list, "l", { seconds: 30, seeds: 1 });
    expect(text).toMatch(/^Skipped .*\d press(es)? given up.*first at \d+\.\d s: Ardelia's battle skill\); rule 1 never fired\.$/m);
  });

  it("its robustness line plays the bot and the slow player as the other runs: on the same seeds, with the same rolled crits", () => {
    // Rossi's crit triggers make the fight's crits rolled: at expected crits none of them would fire.
    const scenario = readScenario(join(ROOT, "examples/si-mimino-rossi-akekuri.scenario.json"));
    const list = readRuleList(join(ROOT, "examples/si-mimino-rossi-akekuri.rules.json"));
    const at = (reactionSeconds: number) => JSON.parse(rulesCommand(data, scenario, list, "l", { seconds: 40, seeds: 2, json: true, reactionSeconds })) as RulesRecord;
    const [bot, normal, slow] = [at(0), at(0.3), at(0.6)];
    expect(normal.robust).toEqual({ bot: bot.dps.mean, normal: normal.dps.mean, slow: slow.dps.mean });
  });
});

describe("assumption switches", () => {
  it("the kits register test 109's question for Si, with the data's reading as the default", () => {
    const a = kitAssumptions(data).find((x) => x.id === "si-haste-every-end");
    expect(a?.operator).toBe(SI);
    expect(a?.test).toBe("109");
    expect(a?.default).toBe("data");
    expect(Object.keys(a?.readings ?? {})).toEqual(["data", "every-end"]);
    expect(alternatives(data, owner).map((x) => `${x.id}=${x.reading}`)).toEqual(["si-haste-every-end=every-end"]);
    expect(alternatives(data, underAssume(owner, { "si-haste-every-end": "every-end" })).map((x) => x.reading)).toEqual(["data"]);
  });
  it("Artful Intent ending with no Inksoul gives the Haste only under the alternative", () => {
    const hasted = (sc: TimelineScenario) => {
      const ctx = createContext(data, { ...sc, durationFrames: 30 * 30, rotation: [] });
      const st = apply(ctx, init(ctx), { operator: SI, skill: "chr_0036_jsspsi_normal_skill" });
      for (let f = st.frame; f <= 30 * 30; f += 15) if (advance(ctx, st, f).buffs.some((b) => b.id === "talent_haste" && b.owner === SI)) return true;
      return false;
    };
    expect(hasted(owner)).toBe(false);
    expect(hasted(underAssume(owner, parseAssume(data, ["si-haste-every-end=every-end"])))).toBe(true);
  });
  it("Laevatain's own time stop holds Twilight (engine assumption buff-in-stop: 2 s less under runs)", () => {
    const LAEV = "chr_0016_laevat";
    const inkMelt = readScenario(join(ROOT, "examples/ink-melt.scenario.json"));
    const twilightEnd = (sc: TimelineScenario) => {
      const ctx = createContext(data, { ...sc, durationFrames: 30 * 30, rotation: [] });
      const st = apply(ctx, init(ctx), { operator: LAEV, skill: "chr_0016_laevat_ultimate_skill" });
      return st.buffs.find((b) => b.id === "twilight" && b.owner === LAEV)?.expiresAt;
    };
    const held = twilightEnd(inkMelt);
    expect(held).toBeDefined();
    expect((held ?? 0) - (twilightEnd(underAssume(inkMelt, parseAssume(data, ["buff-in-stop=runs"]))) ?? 0)).toBe(61);
    // laevatain-twilight-clock (2026-11-22): the data's length by default; `forgeborn` adds the logs' window-clock excess, 1.8 s.
    expect(kitAssumptions(data).find((x) => x.id === "laevatain-twilight-clock")?.default).toBe("model");
    expect((twilightEnd(underAssume(inkMelt, parseAssume(data, ["laevatain-twilight-clock=forgeborn"]))) ?? 0) - (held ?? 0)).toBe(54);
  });
  it("refuses unknown assumptions and readings", () => {
    expect(() => parseAssume(data, ["nope=x"])).toThrow(/assumptions: .*si-haste-every-end/);
    expect(() => parseAssume(data, ["si-haste-every-end=maybe"])).toThrow(/no reading maybe/);
    expect(() => createContext(data, { ...owner, options: { ...owner.options, assume: { nope: "x" } } })).toThrow(/no kit or engine rule has an assumption nope/);
  });
  it("a verdict holds, flips or is unclear under another reading", () => {
    expect(holds({ gain: 0.03, se: 0.005 }, { gain: 0.02, se: 0.005 })).toBe("holds");
    expect(holds({ gain: 0.03, se: 0.005 }, { gain: -0.03, se: 0.005 })).toBe("flips");
    expect(holds({ gain: 0.03, se: 0.005 }, { gain: 0.001, se: 0.005 })).toBe("unclear");
  });
});

describe("efsim rules --compare and --assumptions", () => {
  it("gives the paired gain on the usual and fresh seeds, and whether it holds under each other reading", () => {
    const l = fixedRules("estella-flat");
    const other = { ...l, rules: l.rules.slice(0, -1) };
    const text = rulesCommand(data, owner, l, "owner", { seconds: 20, seeds: 2, fresh: 2, compare: { list: other, file: "other" }, assumptions: true });
    expect(text).toMatch(/Compared with other/);
    expect(text).toMatch(/seeds 1–2: [+-]\d/);
    expect(text).toMatch(/fresh seeds 1001–1002: [+-]\d/);
    expect(text).toMatch(/test 109's alternative \(every-end: .*\): DPS/);
    expect(text).toMatch(/In short: the comparison (holds|flips|is unclear) under test 109/);
    expect(text.split("\n")[0]).toMatch(/code /);
  });

  // Round 103: the other list had played seeds 1…k whatever the first seed.
  it("gives a list against itself nothing, whatever the first seed, and names the seeds", () => {
    const l = fixedRules("estella-flat");
    const also = { scenario: readScenario(join(ROOT, "examples/estella-si-akekuri-arcane-zero.scenario.json")), label: "zero" };
    const o = { seconds: 20, seeds: 3, firstSeed: 41 };
    const text = rulesCommand(data, owner, l, "owner", { ...o, fresh: 0, also, compare: { list: l, file: "itself" } });
    const nothing = "\\+0\\.00% ± 0\\.00 \\(within the noise\\)";
    expect(text).toMatch(new RegExp(`^  seeds 41–43: .*${nothing}`, "m"));
    expect(text).toMatch(/^ {2}by start, seeds 41–43: \+0\.00% ± 0\.00.* on the given start, \+0\.00% ± 0\.00.* on zero$/m);
    const table = rulesTable(data, owner, [{ label: "a", list: l }, { label: "itself", list: l }], { ...o, also });
    expect(table).toMatch(new RegExp(`^  #2 itself: the objective ${nothing}`, "m"));
  }, testTimeout(60_000));

  it("plays the other readings on the report's own seeds as well", () => {
    const l = fixedRules("estella-flat");
    const other = { ...l, rules: l.rules.slice(3) };
    const o = { seconds: 20, seeds: 3, firstSeed: 41 };
    const text = rulesCommand(data, owner, l, "owner", { ...o, fresh: 0, compare: { list: other, file: "other" }, assumptions: true });
    const [reading] = alternatives(data, owner);
    const there = underAssume(owner, reading?.assume ?? {});
    const dps = (list: RuleList) => {
      const { perSeed } = JSON.parse(rulesCommand(data, there, list, "owner", { ...o, json: true })) as RulesRecord;
      return perSeed.reduce((a, x) => a + x, 0) / perSeed.length;
    };
    const [a, b] = [dps(l), dps(other)];
    const gain = b / a - 1;
    expect(text).toContain(`: DPS ${Math.round(a).toLocaleString("en-US")} (`);
    expect(text).toMatch(new RegExp(`against the reading in use, seeds 41–43\\); the comparison there: \\${gain < 0 ? "-" : "+"}${Math.abs(gain * 100).toFixed(2)}% ±`));
  }, testTimeout(60_000));
});

// Round 62 (the round-60-lock-team-ab-rules report point 1): the plain report as a record, which team-ab reads.
describe("efsim rules --json", () => {
  it("gives the report's numbers as one record, which team-ab reads", () => {
    const l = fixedRules("estella-flat");
    const o = { seconds: 20, seeds: 2, firstSeed: 1001 };
    const json = rulesCommand(data, owner, l, "owner", { ...o, json: true });
    expect(json.split("\n")).toHaveLength(1);
    const r = JSON.parse(json) as RulesRecord;
    expect([r.kind, r.file, r.firstSeed, r.perSeed.length, r.team]).toEqual(["rules", "owner", 1001, 2, owner.team.map((b) => b.operator)]);
    // Round 71 (the si-mimino-rossi-endmin-team report point 1): the example checks on each seed's run.
    expect([r.checks.runs, r.checks.failing]).toEqual([2, 0]);
    // Round 71 (the si-mimino-rossi-endmin-team report point 4): each seed's whole-fight damage, and the damage per
    // operator and skill kind over the seeds, which sums to the team's mean.
    expect(r.totals).toHaveLength(2);
    expect(r.byKind.reduce((a, k) => a + k.mean, 0)).toBeCloseTo(r.whole.total, 3);
    expect(r.byKind.reduce((a, k) => a + k.share, 0)).toBeCloseTo(1, 9);
    expect(r.byKind.some((k) => k.name === "Si" && k.kind === "combo" && k.se >= 0)).toBe(true);
    const kinds = rulesCommand(data, owner, l, "owner", { ...o, byKind: true });
    expect(kinds).toMatch(/^By operator and skill kind \(the whole 20 s fight's damage, mean over 2 seeds ± its standard error; a hit no cast made under what made it: [^)]*\):\n/m);
    expect(kinds).toMatch(/^Si +combo +[\d,]+ +[\d,]+ +\d+\.\d%$/m);
    // Round 75 (the owner: "how much is this operator contributing to the total damage?"): the contribution report,
    // asked for, its operators' credits summing to the team's damage.
    expect(r.contribution).toBeUndefined();
    const cr = JSON.parse(rulesCommand(data, owner, l, "owner", { ...o, json: true, contribution: true })) as RulesRecord;
    expect(cr.contribution?.operators.reduce((a, x) => a + x.contribution.mean, 0)).toBeCloseTo(cr.whole.total, 0);
    expect(cr.contribution?.sources.reduce((a, x) => a + x.share, 0)).toBeCloseTo(1, 9);

    // Round 76 (the owner: "have the effect size shown in the report"): the SP income, each operator's split and SP
    // share, and the controlled-operator effect, one row per operator, the current one's difference 0.
    for (const x of cr.contribution?.operators ?? []) expect(x.split.mean + x.spShare.mean).toBeCloseTo(x.contribution.mean, 3);
    const sp = cr.contribution?.sp;
    expect(sp?.income).toBeGreaterThan(0);
    expect(sp?.controlled?.map((x) => x.operator).sort()).toEqual(owner.team.map((b) => b.operator).sort());
    expect(sp?.controlled?.filter((x) => x.current).map((x) => [x.operator, x.difference])).toEqual([[owner.controlled ?? owner.team[0]?.operator, 0]]);
    const contribution = rulesCommand(data, owner, l, "owner", { ...o, contribution: true });
    expect(contribution).toMatch(/^Contribution \(the whole 20 s fight's damage, mean over 2 seeds ± its standard error; [^)]*\):$/m);
    expect(contribution).toMatch(/^SP income \(SP a second, mean over the seeds\): \d+\.?\d*\. The common pool /m);
    expect(contribution).toMatch(/^Controlled operator \(each controlled with nonstop basic attacks, seed 1; .*\(controlled\)/m);
    const text = rulesCommand(data, owner, l, "owner", o);
    expect(text).toMatch(/^Example checks \(no press cuts its operator's own ultimate short; .*; the first of these runs\): pass \(2 runs\)$/m);
    expect(readRules(json).starts).toEqual([r.perSeed]);
    expect(() => rulesCommand(data, owner, l, "owner", { ...o, json: true, compare: { list: l, file: "x" } })).toThrow(/--json is the plain report's record/);
  }, testTimeout(60_000));
});

describe("what a report plays", () => {
  const l = fixedRules("estella-flat");
  const o = { seconds: 20, seeds: 2 };

  it("is the rotation it is measured against too", () => {
    const r = JSON.parse(rulesCommand(data, owner, l, "owner", { ...o, json: true })) as RulesRecord;
    // The old engine's rotation, landing for landing (tests/lean-comparison.test.ts compares the fights of rules).
    expect(r.reference?.total).toBeCloseTo(simulate(data, owner).total, 3);
  });

  it("has no reference where the core can't play the rotation", () => {
    const swaps = { ...owner, rotation: [{ operator: owner.team[1]?.operator as string, skill: "swap" }] };
    const text = rulesCommand(data, swaps, l, "owner", o);
    expect(text).toMatch(/^Reference: the scenario's own rotation can't be played with this team \(.*a swap to another operator.*\)\.$/m);
  });

  it("says which press cuts its operator's own ultimate short", () => {
    const team = readScenario(join(ROOT, "examples/si-mimino-rossi-akekuri.scenario.json"));
    const text = rulesCommand(data, team, fixedRules("akekuri-unguarded"), "unguarded", { seconds: 20, seeds: 1 });
    expect(text).toMatch(/^Example checks \(.*; the first of these runs\): 1 of 1 runs fail: Akekuri's battle \(rule 11\) cut squad_atk, zone_hold/m);
  });

  // Round 105: the plain report gave 5 seeds of one start, and nothing said which, where every page quotes both starts' mean.
  it("gives both starts and their mean with their errors, on 48 seeds, and says who plays without the profile", () => {
    const zero = readScenario(join(ROOT, "examples/estella-si-akekuri-arcane-zero.scenario.json"));
    const options = { seconds: 20, player: PLAYER_PROFILES["casual"] as PlayerProfile, also: { scenario: zero, label: "zero" } };
    const text = rulesCommand(data, owner, l, "owner", options);
    const r = JSON.parse(rulesCommand(data, owner, l, "owner", { ...options, json: true })) as RulesRecord;
    const there = JSON.parse(rulesCommand(data, zero, l, "owner", { ...options, json: true })) as RulesRecord;
    expect([r.perSeed.length, r.checks.runs, r.secondStart]).toEqual([48, 10, there.perSeed]);
    const both = r.perSeed.map((x, i) => (x + (there.perSeed[i] as number)) / 2);
    const lines = text.split("\n");
    const at = lines.findIndex((x) => x.startsWith("DPS over the whole fight"));
    expect(lines[at]).toContain(`expected crits, 48 seeds of the reaction delay) from full ultimate bars: ${objectiveText(r.perSeed)} (sd `);
    expect(lines[at + 1]).toBe(`  from empty ultimate bars: ${objectiveText(there.perSeed)}; the mean of both starts, as the team pages have it: ${objectiveText(both)}; everything below is from full ultimate bars`);
    expect(text).toMatch(/^Robustness: delay 0 \(a bot\) [\d,]+; player casual [\d,]+ \(.*%\); 0\.6 s for every cue, without the profile: [\d,]+ \(/m);
  });

});

// Round 171 (docs/design/rules.md "A fight with one Stagger"). The fight itself: tests/lean-stagger-fight.test.ts.
describe("rules --to-stagger", () => {
  const l = fixedRules("estella-flat");
  const o = { seeds: 3, toStagger: true };
  const record = (options: RulesOptions) => JSON.parse(rulesCommand(data, owner, l, "owner", { ...options, json: true })) as RulesRecord;

  it("tells the DPS up to the first Stagger's end, when that is, and what falls in it", () => {
    const r = record(o);
    const { from = 0, to = 0, fights, share = 0, perOperator = {}, inFightsOf, startingWith } = r.stagger ?? {};
    expect([r.seconds, fights]).toEqual([120, 3]);
    expect(r.whole.seconds).toBeCloseTo(to / FPS, 9);
    expect(r.dps.mean).toBeCloseTo(r.whole.total / r.whole.seconds, -3);
    expect([from > 0, to > from, share > 0, share < 1]).toEqual([true, true, true, true]);
    expect(Object.values(perOperator).reduce((a, b) => a + b, 0)).toBeCloseTo(share, 9);
    expect(inFightsOf).toEqual([65, 300].map((seconds) => ({ seconds, dps: record({ seeds: 3, seconds }).dps.mean })));
    // Seed 1 begins with 20 SP less than usual, 2 with 20 more and 3 as usual: a search's fights.
    expect(startingWith).toEqual([[0, 2], [-20, 0], [20, 1]].map(([sp, i]) => ({ sp, dps: r.perSeed[i as number] })));
    expect(r.perSeed).toEqual(new SearchRuns(data, { seconds: 120, toStagger: true, reaction: 0.3 }).dps(owner, resolveRuleList(data, owner.team.map(({ operator }) => operator), l), 3));
    const text = rulesCommand(data, owner, l, "owner", { ...o, byKind: true });
    expect(text).toMatch(/controlled; fight up to the end of the first Stagger \(120 s without one; begun with 20 SP less, 20 more and as many as usual in turn\); /);
    expect(text).toMatch(/^ {2}by the SP the fight begins with: as usual [\d,]+, 20 less [\d,]+, 20 more [\d,]+ /m);
    expect(text).toMatch(/^DPS over the whole fight \(up to the end of the first Stagger, expected crits, 3 seeds/m);
    expect(text).toMatch(/^The first Stagger: from [\d.]+ s \(sd [\d.]+ s\) to [\d.]+ s: [\d.]+% of the time and [\d.]+% of the damage \(/m);
    expect(text).toMatch(/^ {2}the fights take [\d.]+ s; the same list in a 65 s fight: [\d,]+, in a 300 s fight: [\d,]+ /m);
    expect(text).toMatch(/^By operator and skill kind \(the damage up to the first Stagger's end, [\d.]+ s, mean over 3 seeds/m);
    // The rules' first 60 s would be more than the whole fight.
    expect(text).toMatch(/^Reference: the scenario's own rotation .* DPS over its \d+ s\)$/m);
  }, testTimeout(60_000));

  it("says so where there is none, and nothing of it in another fight", () => {
    const none = rulesCommand(data, owner, l, "owner", { ...o, seconds: 5 });
    expect(none).toMatch(/^The first Stagger: none in any of these fights/m);
    expect(record({ ...o, seconds: 5 })).toMatchObject({ stagger: null, whole: { seconds: 5 } });
    expect(record({ seeds: 3, seconds: 5 }).stagger).toBeUndefined();
  });

  it("is every list's in a table", () => {
    const rows = [{ label: "a", list: l }, { label: "b", list: l }];
    const table = rulesTable(data, owner, rows, { ...o, firstSeed: 1, json: true }).split("\n").map((line) => JSON.parse(line) as { toStagger?: boolean; perSeed?: number[][] });
    expect(table[0]?.toStagger).toBe(true);
    expect(table.slice(1).map(({ perSeed }) => perSeed)).toEqual([[record(o).perSeed], [record(o).perSeed]]);
  });
});

// Round 116 (docs/design/rules.md "What can't be played"). Which things the core lacks: tests/lean-border.test.ts.
describe("what no rule list can be played with", () => {
  const l = fixedRules("estella-flat");
  const o = { seconds: 20, seeds: 1 };
  const refused = (change: Partial<TimelineScenario>, list = l, options: RulesOptions = o) => {
    const played = vi.spyOn(CorePlayer.prototype, "runs");
    try {
      rulesCommand(data, { ...owner, ...change }, list, "owner", options);
      return "played";
    } catch (error) {
      expect(played).not.toHaveBeenCalled();
      return (error as Error).message;
    } finally {
      played.mockRestore();
    }
  };
  const dodging = { options: { ...owner.options, dodge: { chance: 0.5 } } };
  const diving = { ...l, filler: "dive" } as const;

  it("is refused before the first fight in one line, with what to do instead", () => {
    const cant = "a rule list can't be played with";
    expect(refused(dodging)).toBe(`${cant} the option dodge: leave it out, or play the scenario's rotation with efsim simulate`);
    expect(refused({}, diving)).toBe(`${cant} filler dive (the rule list): change it`);
    expect(refused({ options: { ...owner.options, assume: { "combo-queue": "free" } } })).toBe(`${cant} the engine reading combo-queue=free: leave it out (whoever reopens that reading builds it for rule lists)`);
    const another = "fight another enemy";
    expect(refused({ target: { ...owner.target, enemy: "eny_0048_hvybow_tower025" } })).toBe(`${cant} the stage's buff on the team (Bonekrusher Ballista, eny_0048_hvybow_tower025): ${another}`);
    // An enemy the data has no name for.
    expect(refused({ target: { ...owner.target, enemy: "eny_0090_wgabyss_hdg011" } })).toBe(`${cant} the enemy's break phase (eny_0090_wgabyss_hdg011): ${another}`);
  });

  it("names both sides of kits that clash, once, by the game's names", () => {
    const files = ["estella-si-akekuri-arcane", "ink-melt", "typhoeus-arcane-liino-kay", "arclight-solo", "camille-gilberta", "catcher-counter", "tangtang-whirlpools"];
    const builds = files.flatMap((x) => readScenario(join(ROOT, `examples/${x}.scenario.json`)).team);
    const wearing = (name: string, weapon?: string) => {
      const own = builds.find((x) => x.operator === operatorId(data, name)) as (typeof builds)[number];
      return weapon === undefined ? own : ({ ...own, weapon: { ...own.weapon, id: weapon } } as typeof own);
    };
    const together = (...team: ReturnType<typeof wearing>[]) => refused({ team, controlled: team[0]?.operator as string }, { opener: [], rules: [] });
    const said = (what: string) => `a rule list can't be played with ${what}: take another operator, weapon or gear set`;
    expect(together(wearing("Si"), wearing("Tangtang"))).toBe(said("a control that stops the enemy and that Tangtang can end early (Si's Battle skill (Artful Intent))"));
    expect(together(wearing("Liino", "wpn_lance_0012"))).toBe(
      said("a value of an attribute changed by Liino's Mountain Bearer (Liino's Cosmovoice Stance (ultimate), Liino's Cosmovoice Stance at its finale's landing (team ATK and Electric and Nature Amp))"),
    );
    expect(together(wearing("Akekuri", "wpn_claym_0007"), wearing("Laevatain"))).toBe(said("a buff for whoever is controlled, which changes with the ultimate of Laevatain (Akekuri's Thunderberge)"));
    expect(together(wearing("Catcher"), wearing("Arclight", "wpn_sword_0026"), wearing("Camille", "wpn_sword_0026"))).toBe(
      said("several buffs on an attribute Catcher uses, of which only the strongest counts (Arclight's Farsight, Camille's Farsight)"),
    );
  });

  it("isn't a scenario's own rolled crits, which a list's seeds stand for", () => {
    const crits = (crit: TimelineScenario["options"]["crit"]) => {
      const { code: _code, ...told } = JSON.parse(rulesCommand(data, { ...owner, options: { ...owner.options, crit } }, l, "owner", { ...o, json: true })) as RulesRecord;
      return told;
    };
    expect(crits("rolled")).toEqual(crits("expected"));
    expect(refused({ options: { ...owner.options, crit: "never" } })).toMatch(/^a rule list can't be played with crit mode never: leave it out/);
  });

  it("is each thing by what to do about it, and which list or row it is of where another could be played", () => {
    expect(refused({ ...dodging, target: { ...owner.target, enemy: "eny_0048_hvybow_tower025" } })).toMatch(/^a rule list can't be played with the option dodge: leave it out[^;]*; nor with the stage's buff on the team \([^)]*\): fight another enemy$/);
    expect(refused({}, l, { ...o, compare: { list: diving, file: "other" } })).toBe("a rule list can't be played with filler dive (the rule list) [other]: change it");
    expect(() => rulesTable(data, owner, [{ label: "a", list: l }, { label: "dodging", list: l, scenario: { ...owner, ...dodging } }], o)).toThrow("with the option dodge [dodging]: leave it out");
  });
});

// Round 60 (the round-57-teams report point 1): several lists on common seeds and both starts, one table.
describe("efsim rules with several lists", () => {
  it("tables each list's mean per start and the objective, and the paired change against the first", () => {
    const l = fixedRules("estella-flat");
    const zero = readScenario(join(ROOT, "examples/estella-si-akekuri-arcane-zero.scenario.json"));
    const other = { ...l, rules: l.rules.slice(0, -1) };
    const text = rulesTable(data, owner, [{ label: "a", list: l }, { label: "a again", list: l }, { label: "b", list: other }], { seconds: 20, seeds: 2, also: { scenario: zero, label: "zero" } });
    expect(text.split("\n")[0]).toMatch(/seeds 1001–1002 common to every list; start 1: the given start, start 2: zero; the objective: their mean per seed; code /);
    expect(text).toMatch(/^ {2}#2 a again: the objective \+0\.00% ± 0\.00 \(within the noise\); \+0\.00% ± 0\.00 \(within the noise\) on start 1; \+0\.00% ± 0\.00 \(within the noise\) on start 2$/m);
    expect(text).toMatch(/^ {2}#3 b: the objective [+-]\d+\.\d\d% ± \d+\.\d\d \(/m);
    // Round 71: each list's example checks, on its first seeds of each start (TABLE_CHECK_SEEDS).
    expect(text).toMatch(/^1 +a +.* pass$/m);
    expect(text).toMatch(/^Example checks \(no press cuts .*\): seeds 1001–1002 of each start; every list passes\.$/m);
    // The first row's mean is `efsim rules`' DPS on the same seeds.
    const plain = rulesCommand(data, owner, l, "a", { seconds: 20, seeds: 2, firstSeed: 1001 });
    const mean = /DPS over the whole fight[^:]*: ([\d,]+)/.exec(plain)?.[1] as string;
    expect(text).toMatch(new RegExp(`^1 +a +${mean} \\(`, "m"));
    // Round 72 (the round-71-rossi-combo-ultimate report point 5): the objective as a page quotes it, mean ± se.
    expect(text).toMatch(/^1 +a +[\d,]+ \([\d,]+\) +[\d,]+ \([\d,]+\) +[\d,]+ ± [\d,]+ +\d+ +pass$/m);
    expect(objectiveText([10, 12, 14])).toBe("12 ± 1");
    // One seed says nothing of the others.
    expect(objectiveText([5])).toBe("5");
    expect(pairedText(paired([100], [102]))).toBe("+2.00% (one seed settles nothing)");
    // --priorities' rows: one list under each combo priority order.
    expect(orders(["a", "b", "c"])).toHaveLength(6);
    const team = owner.team.map((b) => b.operator);
    const p = rulesTable(data, owner, [{ label: "own", list: l, comboPriority: team }, { label: "reversed", list: l, comboPriority: [...team].reverse() }], { seconds: 20, seeds: 1 });
    expect(p).toMatch(/^ {2}#2 reversed: [+-]\d/m);
    // Round 62 (the round-61-teams report point 1): one list against itself under a reading and on a scenario variant,
    // the cases paired against the first on the same seeds and both starts, as JSON lines.
    const grid = caseGrid([{ label: "a", list: l }], [{ label: "same", scenario: owner, alsoScenario: variantSecondStart(owner, zero) }], [{ label: "si-haste-every-end=every-end", assume: { "si-haste-every-end": "every-end" } }]);
    expect(grid.map((r) => r.label)).toEqual(["a", "a under si-haste-every-end=every-end", "a on same", "a on same under si-haste-every-end=every-end"]);
    const json = rulesTable(data, owner, grid, { seconds: 20, seeds: 2, also: { scenario: zero, label: "zero" }, json: true }).split("\n").map((x) => JSON.parse(x) as TableCaseRecord);
    expect(json.map((x) => x.kind)).toEqual(["rules-table", "rules-case", "rules-case", "rules-case", "rules-case"]);
    const [c1, c2, c3, c4] = json.slice(1) as [TableCaseRecord, TableCaseRecord, TableCaseRecord, TableCaseRecord];
    expect([c1.paired, c2.variant, c3.scenario, c4.list, c1.perSeed.length, c1.perSeed[0]?.length]).toEqual([undefined, "si-haste-every-end=every-end", "same", "a", 2, 2]);
    expect([c1.checks.runs, c1.checks.failing]).toEqual([4, 0]);
    // The given scenario as its own variant (its second start rebuilt from it with the companion's start energy): the same runs.
    expect(c3.perSeed).toEqual(c1.perSeed);
    expect(c3.paired?.objective).toEqual({ gain: 0, se: 0, verdict: "noise" });
    expect(c4.perSeed).toEqual(c2.perSeed);
    expect(variantSecondStart(owner, zero).startEnergy).toBeUndefined();
    expect(variantSecondStart(zero, owner).startEnergy).toEqual(owner.startEnergy);
    // Round 71 (the si-mimino-rossi-endmin-team report point 5): a controlled operator and a build field as variants of
    // both starts, no file; a build variant to the value it has is the same runs.
    const ctl = controlledVariant(data, owner, zero, "Si");
    expect([ctl.label, ctl.scenario.controlled, ctl.alsoScenario?.controlled, ctl.alsoScenario?.startEnergy]).toEqual(["Si controlled", SI, SI, zero.startEnergy]);
    // Round 72 (the round-71-rules-searches report point 4): the variant changes who basic-attacks, and says so; the
    // given start's own controlled operator as a variant changes nothing and has no note.
    const ownControlled = owner.controlled ?? (owner.team[0]?.operator as string);
    expect(variantNotes([ctl])).toEqual([expect.stringMatching(/^Note \(Si controlled\): a list's filler \(its basic attacks, or dives\) follows the controlled operator: Si's on this variant, \w+'s on the given start/)]);
    expect(variantNotes([controlledVariant(data, owner, zero, ownControlled)])).toEqual([]);
    const siBasic = owner.team.find((b) => b.operator === SI)?.skillLevels?.basic as number;
    const same = buildVariant(data, owner, zero, `Si.skillLevels.basic=${siBasic}`);
    const lower = buildVariant(data, owner, zero, "si.skillLevels.basic=9");
    expect([lower.scenario.team.find((b) => b.operator === SI)?.skillLevels?.basic, lower.alsoScenario?.team.find((b) => b.operator === SI)?.skillLevels?.basic, owner.team.find((b) => b.operator === SI)?.skillLevels?.basic]).toEqual([9, 9, siBasic]);
    expect(() => buildVariant(data, owner, zero, "Si.skilLevels.basic=9")).toThrow(/no longer valid \(schemas\/build\.schema\.json\)/);
    expect(() => buildVariant(data, owner, zero, "Nobody.level=90")).toThrow(/isn't an operator of the team/);
    expect(() => buildVariant(data, owner, zero, "Si=9")).toThrow(/give <operator>\.<path>=<value>/);
    const derived = rulesTable(data, owner, caseGrid([{ label: "a", list: l }], [same, ctl], []), { seconds: 20, seeds: 2, also: { scenario: zero, label: "zero" }, json: true }).split("\n").map((x) => JSON.parse(x) as TableCaseRecord);
    expect(derived.slice(1).map((x) => x.label)).toEqual(["a", `a on Si.skillLevels.basic=${siBasic}`, "a on Si controlled"]);
    expect((derived[2] as TableCaseRecord).perSeed).toEqual((derived[1] as TableCaseRecord).perSeed);
    // The fight a list plays: 300 s, no rotation (an example scenario's 60 s is its timeline's).
    expect([rulesFight(owner).durationFrames, rulesFight(owner).rotation, rulesFight(owner, 20).durationFrames]).toEqual([300 * 30, [], 20 * 30]);
  }, testTimeout(120_000));
});

describe("another operator in slot 1", () => {
  it("is every list's variant on both starts, with each controlled one too, and changes neither who is controlled nor the others' order", async () => {
    const team = owner.team.map(({ operator }) => operator);
    const [akekuri, estella, si, arcane] = ["Akekuri", "Estella", "Si", "Arcane"].map((name) => operatorId(data, name)) as [string, string, string, string];
    expect([team[0], owner.controlled]).toEqual([akekuri, estella]);
    vi.spyOn(process.stderr, "write").mockImplementation(() => true);
    const played = vi.spyOn(CorePlayer.prototype, "runs");
    try {
      const asked = parseArgs({ args: [OWNER, OWNER.replace(".scenario.", ".rules."), "--duration", "5", "--seeds", "2", "--json", "--slot1-variant", "Arcane", "--slot1-variant", "Si", "--controlled-variant", "Si"], options: rulesModule.options, allowPositionals: true });
      const said = await rulesModule.run({ values: asked.values, args: asked.positionals, data: () => data, need: () => undefined } as unknown as Parameters<typeof rulesModule.run>[0]);
      const rows = String(said).split("\n").slice(1).map((line) => (JSON.parse(line) as TableCaseRecord).scenario);
      expect(rows).toEqual([undefined, "Arcane in slot 1", "Si in slot 1", "Si controlled", "Si controlled, Arcane in slot 1", "Si controlled, Si in slot 1"]);
      const fights = played.mock.calls.map(([{ scenario }]) => scenario);
      const orders = [team, [arcane, ...team.filter((one) => one !== arcane)], [si, ...team.filter((one) => one !== si)]];
      const each = [estella, si].flatMap((controlled) => orders.map((order) => [controlled, ...order]));
      expect(fights.map((fight) => [fight.controlled, ...fight.team.map(({ operator }) => operator)])).toEqual(each.flatMap((one) => [one, one]));
      const zero = readScenario(zeroCompanion(OWNER) as string);
      expect(fights.map(({ startEnergy }) => startEnergy)).toEqual(each.flatMap(() => [owner.startEnergy, zero.startEnergy]));
    } finally {
      vi.restoreAllMocks();
    }
    // Without a word on it slot 1 is controlled, and stays so further down.
    const { controlled: _, ...unsaid } = owner;
    expect(slot1Variant(data, unsaid, undefined, "Si").scenario.controlled).toBe(akekuri);
  }, testTimeout(60_000));
});

// Round 60 (the round-57-teams report point 2): the searches' --out in the examples' form, and a never-fired rule.
describe("the rules searches' --out", () => {
  it("writes a list in the examples' form (names, a bare do for one press, one rule a line) that reads back the same", () => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-rules-text-"));
    try {
      for (const f of readdirSync(join(ROOT, "examples")).filter((x) => x.endsWith(".rules.json"))) {
        const team = readScenario(join(ROOT, "examples", f.replace(".rules.json", ".scenario.json"))).team.map((b) => b.operator);
        const resolved = resolveRuleList(data, team, readRuleList(join(ROOT, "examples", f)));
        const text = ruleListText(data, resolved);
        const file = join(dir, f);
        writeFileSync(file, text);
        expect(resolveRuleList(data, team, readRuleList(file))).toEqual(resolved);
        expect(text).not.toMatch(/chr_\d/);
        expect(text.split("\n").filter((l) => l.startsWith('    {"when"')).length).toBe(resolved.rules.length);
      }
      const kay = readFileSync(join(ROOT, "examples/typhoeus-arcane-liino-kay.rules.json"), "utf8");
      const team = readScenario(join(ROOT, "examples/typhoeus-arcane-liino-kay.scenario.json")).team.map((b) => b.operator);
      expect(ruleListText(data, resolveRuleList(data, team, readRuleList(join(ROOT, "examples/typhoeus-arcane-liino-kay.rules.json"))))).toBe(kay);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("names the schema from the folder the list is written to, and says once how it was found", () => {
    mkdirSync(join(ROOT, "scratch"), { recursive: true });
    const dir = mkdtempSync(join(ROOT, "scratch", "rules-schema-"));
    try {
      const file = join(dir, "x.rules.json");
      writeRuleList(data, file, fixedRules("estella-flat"));
      expect((JSON.parse(readFileSync(file, "utf8")) as { $schema: string }).$schema).toBe("../../schemas/rules.schema.json");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
    const [earlier, now] = ["Found by efsim rules --guided from a.rules.json: 90,000 DPS at a 0.3 s delay (+1.2% ± 0.3); complexity 50.", "Found by efsim gear-loop from b.rules.json (player tight; 2 rounds): +0.4% ± 0.1."];
    expect(foundText(`For Kay. ${earlier} ${now} The owner plays it.`, earlier)).toBe(`For Kay. The owner plays it. ${earlier}`);
    expect(foundText(earlier, now)).toBe(now);
    expect(foundText(undefined, now)).toBe(now);
  });

  it("the guided search flags a rule that never fired and leaves it out of --out when the runs are the same without it", async () => {
    const l = fixedRules("estella-flat");
    // A cue that never holds (five ultimates ready in a team of four): the rule can't fire, and changes no run.
    const never = { when: { ultimates: { atLeast: 5 } }, do: { operator: "Si", cast: "battle" as const } };
    const g = guidedSearch(data, { ...owner, durationFrames: 20 * 30 }, { ...l, rules: [never, ...l.rules] }, { seconds: 20, screenSeeds: 2, confirmSeeds: 2, maxSeeds: 2, rounds: 1, extend: 1, checkSeeds: 0, verifySeeds: 0 });
    const i = g.final.list.rules.findIndex((r) => JSON.stringify(r.when) === JSON.stringify(never.when));
    expect(g.final.fired[i]).toBe(0);
    expect(g.unfired).toContainEqual({ index: i, same: true });
    expect(guidedOutList(g).rules).toHaveLength(g.final.list.rules.length - g.unfired.filter((u) => u.same).length);
    // The report says what --out carries against the input list (round 62): the never-firing rule removed.
    expect(formatGuided(data, g, "t", "owner")).toMatch(/What --out carries[^\n]*\n {2}rule 1 removed: /);
    const dir = mkdtempSync(join(tmpdir(), "efsim-guided-out-"));
    try {
      writeGuided(data, g, join(dir, "out.rules.json"), "owner");
      const back = readRuleList(join(dir, "out.rules.json"));
      expect(back.description).toMatch(/^.*Found by efsim rules --guided from owner: .*left out \(the same runs without\)\.$/);
      expect(back.rules.some((r) => JSON.stringify(r.when) === JSON.stringify(never.when))).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, testTimeout(120_000));
});

// Round 71 (the si-mimino-rossi-endmin-team report point 3): one search scores a list under every scenario variant's
// starts, and several start lists' final lists are paired on seeds no search played.
describe("the guided search over scenario variants and several start lists", () => {
  it("plays every list on each variant's starts, and pairs the lists against the best", async () => {
    const l = fixedRules("estella-flat");
    const zero = readScenario(join(ROOT, "examples/estella-si-akekuri-arcane-zero.scenario.json"));
    const also = { scenario: zero, label: "zero" };
    const variants = [controlledVariant(data, owner, zero, "Si")];
    const g = guidedSearch(data, owner, l, { seconds: 20, screenSeeds: 2, confirmSeeds: 2, maxSeeds: 2, rounds: 1, extend: 1, checkSeeds: 0, verifySeeds: 0, also, label: "owner", variants });
    expect(g.starts).toEqual(["owner", "zero", "Si controlled", "Si controlled, zero"]);
    expect(g.start.perStart).toHaveLength(4);
    expect(() => guidedSearch(data, owner, l, { seconds: 20, also, objective: "first", variants })).toThrow(/not with --objective first/);
    const other = { ...l, rules: l.rules.slice(0, -1) };
    const c = compareGuided(data, owner, [{ file: "a", list: l }, { file: "b", list: other }, { file: "a again", list: l }], { seconds: 20, seeds: 2, also, label: "owner", variants });
    expect([c.first, c.seeds, c.starts]).toEqual([COMPARE_SEED, 2, g.starts]);
    expect(c.rows[c.best]?.gain).toBe(0);
    expect(c.rows[2]?.mean).toBe(c.rows[0]?.mean);
    expect(c.rows.every((r) => r.perStart.length === 4 && Math.abs(r.mean - r.perStart.reduce((a, b) => a + b, 0) / 4) < 1e-6)).toBe(true);
    const text = formatComparison(c).join("\n");
    expect(text).toMatch(/^The searches' final lists on 2 seeds from 3001 \(no search played them\), by the mean over 4 starts/);
    expect(text).toMatch(/\n\* (a|b|a again) +[\d,]+ .* best$/m);
  }, testTimeout(120_000));
});

// Round 81 C (the lead's suspicion 4): the staged screen plays a candidate below the bar on its first seeds no further,
// the others' numbers are the one-stage screen's (the same seeds), and a search is deterministic (gearloop.ts reuses a
// search on a setup it has seen).
describe("the guided search's staged seeds", () => {
  it("drops only candidates below the bar on the first seeds, keeps the others' gains, and plays the same twice", async () => {
    const l = fixedRules("estella-flat");
    const base = { seconds: 20, screenSeeds: 4, confirmSeeds: 6, maxSeeds: 6, rounds: 1, extend: 2, checkSeeds: 0, verifySeeds: 0 };
    const staged = guidedSearch(data, owner, l, { ...base, screenFirst: 2 });
    const whole = guidedSearch(data, owner, l, { ...base, screenFirst: 4 });
    const tried = (g: GuidedResult) => g.rounds.flatMap((r) => r.tried);
    expect(tried(whole).every((t) => t.screened === 4)).toBe(true);
    expect(tried(staged).length).toBe(tried(whole).length);
    expect(tried(staged).some((t) => t.screened === 2)).toBe(true);
    for (const t of tried(staged)) {
      const w = tried(whole).find((x) => x.text === t.text);
      if (t.screened === 4) expect(t.screen).toEqual(w?.screen);
      else expect([t.screened, t.screen.gain + t.credit + 2 * t.screen.se < 0]).toEqual([2, true]);
    }
    const again = guidedSearch(data, owner, l, { ...base, screenFirst: 2 });
    const digest = (g: GuidedResult) => JSON.stringify([g.runs, g.rounds, g.final.list, g.final.dps]);
    expect(digest(again)).toBe(digest(staged));
  }, testTimeout(120_000));
});

// Round 84 (the round-80-slot-swap report point 1): lists on different teams, each case its own scenario and list, paired
// against the first seed by seed, and the player profile (`--player`) for the table and the plain report.
describe("efsim rules on several teams, under a player", () => {
  const files = (t: string) => ({ scenario: join(ROOT, `examples/${t}.scenario.json`), rules: join(ROOT, `examples/${t}.rules.json`) });
  it("reads <scenario.json>:<rules.json> cases, each with its own start from zero", () => {
    expect(splitCase("a/x.scenario.json:b/y.rules.json")).toEqual({ scenario: "a/x.scenario.json", rules: "b/y.rules.json" });
    expect(splitCase("a/x.scenario.json")).toBeUndefined();
    const ownGear = { scenario: join(ROOT, "examples/variants/si-mimino-rossi-endmin-owner-gear.scenario.json"), rules: files("variants/si-mimino-rossi-endmin").rules };
    const rows = teamCases([files("ink-melt"), ownGear], readScenario, true);
    expect(rows.map((r) => r.label)).toEqual(["ink-melt", "si-mimino-rossi-endmin-owner-gear (si-mimino-rossi-endmin)"]);
    // Its companion where it has one, else the scenario without its start energy.
    expect(rows.map((r) => [r.scenario?.startEnergy !== undefined, r.alsoScenario?.startEnergy])).toEqual([[true, undefined], [true, undefined]]);
    expect(rows[1]?.alsoScenario?.team).toEqual(rows[1]?.scenario?.team);
    expect(teamCases([files("ink-melt")], readScenario, false)[0]?.alsoScenario).toBeUndefined();
    const zero = { ...files("ink-melt"), scenario: join(ROOT, "examples/ink-melt-zero.scenario.json") };
    expect(() => teamCases([files("ink-melt"), zero], readScenario, true)).toThrow(/ink-melt-zero.scenario.json already starts from zero energy/);
  });
  it("plays each case on its own team, as the plain report plays it, under the player", () => {
    const player = PLAYER_PROFILES["casual"] as PlayerProfile;
    const rows = teamCases([files("ink-melt"), files("estella-si-akekuri-arcane")], readScenario, false);
    const [first, second] = rows as [(typeof rows)[number], (typeof rows)[number]];
    const o = { seconds: 20, seeds: 2, firstSeed: 1001, player };
    const json = rulesTable(data, first.scenario as TimelineScenario, rows, { ...o, json: true }).split("\n").map((x) => JSON.parse(x) as TableCaseRecord & { player?: string });
    expect([json[0]?.player, json[1]?.team, json[2]?.team]).toEqual(["casual", first.scenario?.team.map((b) => b.operator), second.scenario?.team.map((b) => b.operator)]);
    const plain = (r: typeof first, p = {}) => JSON.parse(rulesCommand(data, r.scenario as TimelineScenario, r.list, "x", { ...o, ...p, json: true })) as RulesRecord;
    const b = plain(second);
    expect([b.player, json[2]?.perSeed[0]]).toEqual(["casual", b.perSeed]);
    const { player: _p, ...tight } = o;
    expect((JSON.parse(rulesCommand(data, second.scenario as TimelineScenario, second.list, "x", { ...tight, json: true })) as RulesRecord).perSeed).not.toEqual(b.perSeed);
    const text = rulesTable(data, first.scenario as TimelineScenario, rows, o);
    expect(text).toMatch(/^Rules lists compared: each case on its own team \(below the table\); 20 s fight; player casual \(/);
    expect(text).toMatch(/\nTeams:\n {2}#1 ink-melt: Laevatain, .*\n {2}#2 estella-si-akekuri-arcane: /);
    expect(text).toMatch(/\n {2}#2 estella-si-akekuri-arcane: [+-]\d/);
  }, testTimeout(60_000));
});

// Round 84 (the round-80-slot-swap report point 4): an input list that fails the example checks starts the search with its
// own cuts guarded, whatever that costs: Liino's battle button in Cosmovoice ends her stance (tests/policy-checks.test.ts).
describe("the guided search from a list that cuts its operator's own ultimate state", () => {
  it("guards the input list's cuts before the first round and says so", async () => {
    const sc = { ...readScenario(join(ROOT, "examples/typhoeus-arcane-liino-perlica.scenario.json")), startEnergy: { chr_0035_liino: "full" as const } };
    const cuts: RuleList = { opener: [{ operator: "Liino", cast: "ultimate" }], rules: [{ when: { buff: { operator: "Liino", buff: "cosmovoice_amp" } }, do: { operator: "Liino", cast: "battle" } }] };
    const g = guidedSearch(data, sc, cuts, { seconds: 20, screenSeeds: 2, confirmSeeds: 2, maxSeeds: 2, rounds: 1, extend: 1, checkSeeds: 0, verifySeeds: 0 });
    expect(g.screenChecks).toEqual({ runs: 2, input: 2, final: 0, problems: [] });
    const zero = g.rounds[0];
    expect([zero?.round, zero?.kept?.kind]).toEqual([0, "guard"]);
    expect(zero?.kept?.text).toMatch(/^Guards: rule 1 only when .*Liino.*$/);
    expect(JSON.stringify(zero?.kept?.list.rules[0]?.when)).toContain('"not":{"buff"');
    const text = formatGuided(data, g, "t", "in");
    expect(text).toMatch(/\nThe input list fails the example checks on 2 of 2 runs, so the search starts from it with its cuts guarded, whatever that costs \([^)]*\)\. Guards: rule 1 only/);
    expect(text).toMatch(/\nafter the guards: /);
    expect(text).not.toMatch(/still fails/);
    expect(formatGuided(data, { ...g, screenChecks: { runs: 2, input: 2, final: 1, problems: [{ text: "x", runs: 1 }] } }, "t", "in")).toMatch(/The final list still fails the example checks on 1 of the 2 screening runs \(the input list on 2\): x \(1 run\)\./);
  }, testTimeout(120_000));

  it("takes the guards one at a time while a cut goes away, and a longer guard replaces the rule's own", () => {
    const list = { opener: [], rules: ["a", "b"].map((operator) => ({ when: { combo: operator }, do: { operator, cast: "combo" as const } })) } as RuleList as ResolvedRuleList;
    const wait = (l: RuleList, i: number) => Number(/"atLeast":(\d+)/.exec(JSON.stringify(l.rules[i]))?.[1] ?? 0);
    // Rule 1 cuts until it waits 6 s (its first guard is 5), rule 2 until 3; a run fails while either cuts.
    const checksOf = (l: RuleList) => {
      const cut = (rule: number, operator: string, until: number, ends: number) => (wait(l, rule) < until ? [{ frame: 60, operator, skill: "s", buff: "x", rule, ultimate: 0, ends }] : []);
      const cuts = [...cut(0, "a", 6, 150), ...cut(1, "b", 3, 90)];
      return { fails: cuts.length > 0 ? 1 : 0, cuts: [cuts] };
    };
    const r = repairInput(data, list, checksOf(list), checksOf);
    expect([r.fails, wait(r.list, 0), wait(r.list, 1)]).toEqual([0, 7, 3]);
    expect(r.guards.map((x) => [x.rule, x.operator, x.cue])).toEqual([[0, "a", 7], [1, "b", 3]].map(([rule, operator, atLeast]) => [rule, operator, { since: { operator, cast: "ultimate", atLeast } }]));
  });
});

// Round 62 (the round-61-teams report point 2): what --out carries, rule by rule, and a kept edit that acted as a deletion.
describe("the guided search's effective change", () => {
  it("diffs the input list against the --out list and flags a kept edit whose own rule --out left out", () => {
    const team = owner.team.map((b) => b.operator);
    const start = resolveRuleList(data, team, fixedRules("estella-flat"));
    const never = resolveRuleList(data, team, { opener: [], rules: [{ when: { ultimates: { atLeast: 5 } }, do: { operator: "Si", cast: "battle" } }] }).rules[0] as RuleList["rules"][number];
    // The kept edit replaced rule 3 with one that never fires; --out leaves that one out.
    const kept = { ...start, rules: start.rules.map((r, i) => (i === 2 ? never : r)) };
    const g = { start: { list: start }, final: { list: kept }, unfired: [{ index: 2, same: true }], rounds: [{ round: 1, kept: { text: "move rule 3 into set 1", list: kept } }] } as unknown as GuidedResult;
    expect(guidedOutList(g).rules).toHaveLength(start.rules.length - 1);
    const diff = ruleListDiff(data, start, guidedOutList(g));
    expect(diff).toHaveLength(1);
    expect(diff[0]).toMatch(/^rule 3 removed: /);
    expect(deletionEdits(g)).toEqual([{ round: 1, text: "move rule 3 into set 1" }]);
    expect(outChangeLines(data, g).join("\n")).toMatch(/Round 1's kept edit acted as a deletion \("move rule 3 into set 1"\)/);
    // A kept edit whose rule --out keeps is no deletion; the same list diffs to nothing.
    expect(deletionEdits({ ...g, unfired: [] } as GuidedResult)).toEqual([]);
    expect(ruleListDiff(data, start, start)).toEqual([]);
    expect(ruleListDiff(data, start, { ...start, rules: [never, ...start.rules] })).toEqual([expect.stringMatching(/^rule 1 added: /)]);
  });

  // Round 62 (the round-61-teams report point 3): --out only for a list confirmed on seeds the search never played.
  it("writes --out only when the confirmation on seeds from 2001 clears twice its standard error", () => {
    const team = owner.team.map((b) => b.operator);
    const list = resolveRuleList(data, team, fixedRules("estella-flat"));
    const learn = { complexity: 1 };
    const base = { settings: { seconds: 20, reaction: 0.3 }, confirmSeeds: 2, starts: ["a"], start: { list, dps: [1, 1] }, given: list, final: { list, dps: [2, 2], learn }, unfired: [], rounds: [], check: null };
    const dir = mkdtempSync(join(tmpdir(), "efsim-guided-verify-"));
    try {
      const out = join(dir, "out.rules.json");
      writeFileSync(out, "the input\n");
      writeFileSync(partialPath(out), "a round's list\n");
      const no = { ...base, verify: { seeds: 4, first: 2001, gain: 0.001, se: 0.002, credit: 0, start: 1, final: 1, confirmed: false } } as unknown as GuidedResult;
      expect(writeGuided(data, no, out, "in")).toBe(unconfirmedPath(out));
      expect(readFileSync(out, "utf8")).toBe("the input\n");
      expect(readRuleList(unconfirmedPath(out)).description).toMatch(/not confirmed on 4 seeds from 2001 \+0\.10% ± 0\.20/);
      expect(existsSync(partialPath(out))).toBe(false);
      const yes = { ...base, verify: { seeds: 4, first: 2001, gain: 0.03, se: 0.002, credit: -0.01, start: 1, final: 1, confirmed: true } } as unknown as GuidedResult;
      expect(writeGuided(data, yes, out, "in")).toBe(out);
      expect(readRuleList(out).description).toMatch(/; confirmed on 4 seeds from 2001 \+3\.00% ± 0\.20, -1\.0% for a harder list/);
      // Round 71 (the si-mimino-rossi-endmin-team report point 1): a confirmed gain that fails the example checks more
      // often than the input list goes beside --out too.
      const problems = [{ text: "Rossi's combo (rule 4) cut ult_crit_damage, a state of Rossi's own ultimate", runs: 3 }];
      const checks = { example: { runs: 3, input: 0, final: 0, problems: [] }, verify: { runs: 8, input: 0, final: 3, problems }, pass: false };
      const cut = { ...yes, checks } as unknown as GuidedResult;
      writeFileSync(out, "the input\n");
      expect(writeGuided(data, cut, out, "in")).toBe(unconfirmedPath(out));
      expect(readFileSync(out, "utf8")).toBe("the input\n");
      expect(readRuleList(unconfirmedPath(out)).description).toMatch(/; fails the example checks more often than the input list;/);
      expect(checksLines(checks).join("\n")).toMatch(/so --out is not written[\s\S]*the verify runs: the list --out writes fails 3 of 8 runs, the input list 0: Rossi's combo \(rule 4\) cut ult_crit_damage, a state of Rossi's own ultimate \(3 runs\)$/);
      for (const n of [1, 2, 3]) writeFileSync(rungPath(out, n), "an earlier run's");
      const rung = { text: "Without x", list: { ...list, rules: list.rules.slice(1) }, complexity: 7, gain: -0.012, se: 0.003, dps: 98, step: { gain: 0.012, se: 0.003 } };
      expect(writeGuided(data, { ...cut, checks: { ...checks, pass: true }, ladder: { of: "final", seeds: 96, top: { complexity: 9, dps: 100 }, rungs: [rung], play: 1, ends: null } } as unknown as GuidedResult, out, "in")).toBe(out);
      expect([1, 2, 3].map((n) => existsSync(rungPath(out, n)))).toEqual([true, false, false]);
      const written = readRuleList(rungPath(out, 1));
      expect([written.rules.length, written.description]).toEqual([list.rules.length - 1, expect.stringMatching(/^Rung 1 .* complexity 7, 98 DPS in a 20 s fight \(-1\.20% ± 0\.30 against the search's list on 96 seeds from 7001\), the version to play\. Without x\.$/)]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("the zero-energy companion", () => {
  it("is the -zero scenario beside a team's example, when there is one", () => {
    expect(zeroCompanion(OWNER)).toBe(join(ROOT, "examples/estella-si-akekuri-arcane-zero.scenario.json"));
    expect(zeroCompanion(join(ROOT, "examples/estella-si-akekuri-arcane-zero.scenario.json"))).toBeUndefined();
    expect(zeroCompanion(join(ROOT, "examples/chen-solo.scenario.json"))).toBeUndefined();
  });
});
