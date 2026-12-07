// The rule driver's event stepping against its frame-by-frame reference, and the checks on a rules run (engine
// policy.ts playRules, policydiag.ts checkRuleRun; docs/design/rules.md "Rule-based rotations").
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import {
  checkRuleRun,
  framesOf,
  playRules,
  resolveRuleList,
  ultimateBuffs,
} from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { readRuleList } from "../packages/cli/src/rules.ts";

const data = loadGameData();
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const EXAMPLE_TEAMS = ["estella-si-akekuri-arcane", "ink-melt", "typhoeus-arcane-liino-perlica", "typhoeus-arcane-liino-kay"] as const;
const example = (t: string, zero = false) => {
  const sc = readScenario(join(ROOT, "examples", `${t}${zero ? "-zero" : ""}.scenario.json`));
  return { sc, list: resolveRuleList(data, sc.team.map((b) => b.operator), readRuleList(join(ROOT, "examples", `${t}.rules.json`))) };
};

describe("event stepping", () => {
  it.each(EXAMPLE_TEAMS)("%s: the same run as stepping frame by frame (several seeds, full energy and from zero)", (t) => {
    for (const [zero, seed] of [[false, 1], [false, 2], [false, 3], [true, 4]] as const) {
      const { sc, list: l } = example(t, zero);
      const fight90 = { ...sc, durationFrames: 90 * 30, rotation: [] };
      const a = playRules(data, fight90, l, { seed });
      const b = playRules(data, fight90, l, { seed, stepping: "frames" });
      expect(a.rotation).toEqual(b.rotation);
      expect(a.sustainedDps).toBe(b.sustainedDps);
      expect(a.fired).toEqual(b.fired);
    }
  });
});

describe("event stepping with rule sets and the cues of 2026-11-22", () => {
  it("a Corrosion setup set, the ultimates-ready count and the ultimate gauge: the same run frame by frame", () => {
    const { sc, list: base } = example("typhoeus-arcane-liino-perlica", true);
    const l = resolveRuleList(data, sc.team.map((b) => b.operator), {
      ...base,
      sets: [{ name: "corrosion setup", when: { statusLevel: { status: "corrosion", below: 4 } } }],
      rules: [
        { when: { all: [{ ultimates: { atLeast: 2 } }, { ultimate: "Arcane" }] }, do: { operator: "Arcane", cast: "ultimate" } },
        { when: { energy: { operator: "Liino", atLeast: 60 } }, do: { operator: "Liino", cast: "combo" } },
        { when: { infliction: { element: "electric", atLeast: 2 } }, do: { operator: "Arcane", cast: "battle" }, set: "corrosion setup" },
        { when: { sp: { atLeast: 100 } }, do: { operator: "Perlica", cast: "battle" }, set: "corrosion setup" },
        ...base.rules,
      ],
    });
    const fight90 = { ...sc, durationFrames: framesOf(90), rotation: [] };
    const a = playRules(data, fight90, l, { seed: 5 });
    const b = playRules(data, fight90, l, { seed: 5, stepping: "frames" });
    expect(a.rotation).toEqual(b.rotation);
    expect(a.fired).toEqual(b.fired);
    expect(a.fired[2]).toBeGreaterThan(0);
  });
});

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
});
