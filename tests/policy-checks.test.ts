// The checks on a rules run (engine policydiag.ts checkRuleRun; docs/design/rules.md "Checks on a run"): what a player
// of each example list would do. Split from tests/policy-stepping.test.ts in round 59 (the Kay team made it 41 s).
// The example teams are rules.ts exampleTeams (round 71): a new examples/ team is checked by being there.
// scans: examples/
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { checkProblems, checkRuleRun, exampleChecks, guardEdits, playRules, resolveRuleList, rulesScenario, ultimateBuffs } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { exampleTeams, readRuleList } from "../packages/cli/src/rules.ts";

const data = loadGameData();
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const EXAMPLE_TEAMS = exampleTeams();
const example = (t: string, zero = false) => {
  const sc = readScenario(join(ROOT, "examples", `${t}${zero ? "-zero" : ""}.scenario.json`));
  return { sc, list: resolveRuleList(data, sc.team.map((b) => b.operator), readRuleList(join(ROOT, "examples", `${t}.rules.json`))) };
};

describe("rules runs: what a player of the list would do", () => {
  // The runs are policydiag.ts exampleChecks' (EXAMPLE_CHECK_RUNS), which the guided search and `efsim rules` apply too.
  it.each(EXAMPLE_TEAMS)("%s: no press casts another skill than its button showed, none cuts its operator's own ultimate state, and `simulate` replays it", (t) => {
    const { sc, list: l } = example(t);
    const runs = exampleChecks(data, sc, example(t, true).sc, l);
    expect(runs.map((r) => [r.start, r.seed])).toEqual([[0, 1], [0, 2], [1, 3]]);
    for (const { checks: c, pressesMatch } of runs) {
      expect(c.wrongSkill).toEqual([]);
      expect(c.cutsOwnUltimate).toEqual([]);
      expect(c.replays).toBe(true);
      expect(pressesMatch).toBe(true);
    }
  });
  it("catches the End Stance class: Liino's battle button pressed in Cosmovoice ends her ultimate's stance", () => {
    const { sc } = example("typhoeus-arcane-liino-perlica");
    const l = resolveRuleList(data, sc.team.map((b) => b.operator), {
      opener: [{ operator: "Liino", cast: "ultimate" }],
      rules: [{ when: { buff: { operator: "Liino", buff: "cosmovoice_amp" } }, do: { operator: "Liino", cast: "battle" } }],
    });
    const fight20 = { ...sc, durationFrames: 20 * 30, rotation: [], startEnergy: { chr_0035_liino: "full" as const } };
    const r = playRules(data, fight20, l, { seed: 1 });
    const c = checkRuleRun(data, fight20, r);
    expect(c.cutsOwnUltimate.some((x) => x.operator === "chr_0035_liino" && x.skill === "chr_0035_liino_normal_skill_end")).toBe(true);
    expect(c.wrongSkill).toEqual([]);
    // Round 71 (the si-mimino-rossi-endmin-team report point 1): the cut in words, by its rule, and the guards a search tries.
    expect(c.cutsOwnUltimate.every((x) => x.rule === 0 && x.ends > x.frame && x.ultimate < x.frame)).toBe(true);
    expect(checkProblems(data, [c, c]).map((p) => p.runs)).toEqual([2]);
    expect(checkProblems(data, [c])[0]?.text).toMatch(/^Liino's battle \(rule 1\) cut cosmovoice_amp, .*states of Liino's own ultimate$/);
    const guards = guardEdits(l, [c]);
    expect(guards.map((g) => [g.rule, g.operator, g.seconds - (guards[0]?.seconds ?? 0)])).toEqual([[0, "chr_0035_liino", 0], [0, "chr_0035_liino", 2]]);
    const guarded = guards[0]?.list.rules[0]?.when;
    expect(guarded).toEqual({ all: [{ buff: { operator: "chr_0035_liino", buff: "cosmovoice_amp" } }, { since: { operator: "chr_0035_liino", cast: "ultimate", atLeast: guards[0]?.seconds } }] });
    const r2 = playRules(data, fight20, guards[1]?.list as typeof l, { seed: 1 });
    expect(checkRuleRun(data, fight20, r2).cutsOwnUltimate).toEqual([]);
  });
  // Round 71 (the si-mimino-rossi-endmin-team report point 4): a scratch replay of playRules on rulesFight played
  // expected crits, which mute Rossi's crit triggers; rulesScenario is the fight with `efsim rules`' crit mode.
  it("rulesScenario plays a list in efsim rules' crit mode, and a run's damage by kind sums to its operators'", () => {
    const { sc, list: l } = example("si-mimino-rossi-endmin");
    const fight = rulesScenario(data, sc, 30);
    expect([fight.durationFrames, fight.rotation, sc.options.crit, fight.options.crit]).toEqual([30 * 30, [], "expected", "distribution"]);
    const r = playRules(data, fight, l, { seed: 1 });
    for (const [op, d] of Object.entries(r.perOperator)) expect(Object.values(r.byKind[op] ?? {}).reduce((a, x) => a + x, 0)).toBeCloseTo(d, 6);
    expect(Object.keys(r.byKind.chr_0036_jsspsi ?? {})).toContain("battle");
  });
  it("a buff the kit ends into the ultimate's own follow-up isn't a cut: Arcane's array goes on into Gloompurge Arcana; Liino's stance into nothing", () => {
    const arcane = ultimateBuffs(data.kits.operators.chr_0032_lizhiyan, "chr_0032_lizhiyan_ultimate_skill");
    // The second Cluster Strike ends the array and gives Gloompurge Arcana, which her ultimate sequence 2 needs.
    expect(arcane.has("gloompurger_array")).toBe(false);
    const liino = ultimateBuffs(data.kits.operators.chr_0035_liino, "chr_0035_liino_ultimate_skill");
    // End Stance ends Cosmovoice and gives cosmovoice_cut, which no skill needs: a cut (the test above).
    expect(liino.has("cosmovoice_amp")).toBe(true);
  });
  it("a buff that ends with its cast and reaches only ultimate hits isn't a cut: Rossi's ult_crit_damage (round 71)", () => {
    // Her stabs and slashes land by frame 131, her combo starts from 155 (her channel's end; five logged combos do).
    expect(ultimateBuffs(data.kits.operators.chr_0028_wulfa, "chr_0028_wulfa_ultimate_skill").has("ult_crit_damage")).toBe(false);
  });
});
