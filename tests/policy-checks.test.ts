// The checks on a rules run (engine policydiag.ts checkRuleRun; docs/design/rules.md "Checks on a run"): what a player
// of each example list would do. Split from tests/policy-stepping.test.ts in round 59 (the Kay team made it 41 s).
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { checkRuleRun, playRules, resolveRuleList, ultimateBuffs } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { readRuleList } from "../packages/cli/src/rules.ts";

const data = loadGameData();
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const EXAMPLE_TEAMS = ["estella-si-akekuri-arcane", "ink-melt", "typhoeus-arcane-liino-perlica", "typhoeus-arcane-liino-kay", "si-mimino-rossi-endmin"] as const;
const example = (t: string, zero = false) => {
  const sc = readScenario(join(ROOT, "examples", `${t}${zero ? "-zero" : ""}.scenario.json`));
  return { sc, list: resolveRuleList(data, sc.team.map((b) => b.operator), readRuleList(join(ROOT, "examples", `${t}.rules.json`))) };
};

describe("rules runs: what a player of the list would do", () => {
  it.each(EXAMPLE_TEAMS)("%s: no press casts another skill than its button showed, none cuts its operator's own ultimate state, and `simulate` replays it", (t) => {
    for (const [zero, seed] of [[false, 1], [false, 2], [true, 3]] as const) {
      const { sc, list: l } = example(t, zero);
      const fight120 = { ...sc, durationFrames: 120 * 30, rotation: [] };
      const r = playRules(data, fight120, l, { seed });
      const c = checkRuleRun(data, fight120, r);
      expect(c.wrongSkill).toEqual([]);
      expect(c.cutsOwnUltimate).toEqual([]);
      expect(c.replays).toBe(true);
      expect(r.presses.length).toBe(r.rotation.length);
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
