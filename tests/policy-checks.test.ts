// The checks on a rules run (engine policydiag.ts checkRuleRun; docs/design/rules.md "Checks on a run"): what a player
// of each example list would do. Split from tests/policy-stepping.test.ts in round 59 (the Kay team made it 41 s).
// The example teams are rules.ts exampleTeams (round 71): a new examples/ team is checked by being there.
// The checks play the lists' own 300 s fight (round 72), which pins docs/open-problems.md:
// known model error "The Estella example list fails the example checks at 300 s".
// scans: examples/
import { existsSync, readdirSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { checkProblems, checkRuleRun, EXAMPLE_CHECK_RUNS, exampleChecks, guardEdits, onlyModifiersRead, PLAYER_PROFILES, playRules, resolveRuleList, rulesScenario, spentByPress, ultimateBuffs, type PlayerProfile } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { builtCore, RuleFight } from "@efsim/lean";
import { exampleTeams, readRuleList } from "../packages/cli/src/rules.ts";
import { testTimeout } from "./helpers/timeout.ts";

builtCore();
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
  // The variants' lists (round 103), by the core's check, each for the players it is for; a list that passes again says so here.
  it("a variant's list passes them too, but for the known ones", () => {
    const dir = join(ROOT, "examples/variants");
    const failing = readdirSync(dir).filter((file) => file.endsWith(".rules.json")).flatMap((file) => {
      const [, team, kind] = /^(.*?)(-casual|-precise)?\.rules\.json$/.exec(file) as unknown as [string, string, string | undefined];
      const scenarios = existsSync(join(dir, `${team}.scenario.json`)) ? dir : join(ROOT, "examples");
      const fights = ["", "-zero"].map((start) => new RuleFight(data, rulesScenario(data, readScenario(join(scenarios, `${team}${start}.scenario.json`)))));
      const list = resolveRuleList(data, fights[0]?.names.operators as string[], readRuleList(join(dir, file)));
      return [null, ...(kind === "-precise" ? [] : [PLAYER_PROFILES.casual as PlayerProfile])].flatMap((player) =>
        EXAMPLE_CHECK_RUNS.some(({ start, seed }) => {
          const fight = fights[start] as RuleFight;
          return fight.cutsOwnUltimate(fight.play(fight.list(list, player), seed)).length > 0;
        }) ? [`${file} (${player ? "casual" : "tight"})`] : [],
      );
    });
    // docs/roadmap.md "The Typhoeus teams": Arcane's battle skill and combo cut her own ultimate's Amp.
    expect(failing).toEqual(["typhoeus-arcane-int.rules.json (tight)"]);
  }, testTimeout(60_000));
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
    const { sc, list: l } = example("si-mimino-rossi-akekuri");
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
  it("a buff only damage modifiers read is a cut only where a later hit would have read it: Rossi's ult_crit_damage", () => {
    // Round 72 (the round-71-rossi-combo-ultimate report point 3): round 71 left her ult_crit_damage out of
    // ultimateBuffs by its flags (endsWithCast, onlyKinds ultimate); checkRuleRun now judges it by effect. Her stabs and
    // slashes land by frame 131, her combo starts from 155: a combo then cuts the buff, and no hit after it reads it.
    const rossi = data.kits.operators.chr_0028_wulfa;
    expect(ultimateBuffs(rossi, "chr_0028_wulfa_ultimate_skill").has("ult_crit_damage")).toBe(true);
    expect(onlyModifiersRead(rossi, "ult_crit_damage")).toBe(true);
    // Liino's Cosmovoice is read by conditions and her skills too: judged by its end alone, as before.
    expect(onlyModifiersRead(data.kits.operators.chr_0035_liino, "cosmovoice_amp")).toBe(false);
    // Her combo inside the buff's time in a run: the next test.
  });
  // Round 84 (the round-80-slot-swap report point 3): without the press, a later press that needed it (the combo its hit
  // lit, her combo's second stage) can't be replayed. That had counted as a hit that reads the buff: 11 of 32 runs of
  // the team's list on the owner's gear "cut" ult_crit_damage after the ultimate's last hit. The list as it was then.
  it("a press the run can't make without the judged one is no hit that would have read the buff: Rossi's ult_crit_damage on the owner's gear", () => {
    const sc = readScenario(join(ROOT, "examples/variants/si-mimino-rossi-endmin-owner-gear.scenario.json"));
    const press = (cast: "ultimate" | "combo", ...ops: string[]) => ops.map((operator) => ({ when: cast === "combo" ? { combo: operator } : { ultimate: operator }, do: { operator, cast } }));
    const l = resolveRuleList(data, sc.team.map((b) => b.operator), {
      opener: [{ operator: "Endministrator", cast: "ultimate" }, { operator: "Si", cast: "battle" }],
      rules: [
        ...press("ultimate", "Si", "Rossi", "Endministrator", "Mimino"),
        ...press("combo", "Mimino", "Rossi", "Si", "Endministrator"),
        { when: { sp: { atLeast: 100 } }, do: { operator: "Mimino", cast: "battle", shows: "Battle skill MOVE 1: \"Zone Marking\"" } },
        { when: { not: { buff: { operator: "Si", buff: "artful_intent" } } }, do: { operator: "Si", cast: "battle" } },
        { when: { sp: { atLeast: 100 } }, do: { operator: "Rossi", cast: "battle" } },
      ],
    });
    const rossi = data.kits.operators.chr_0028_wulfa;
    let shaped = 0;
    for (let seed = 1001; seed <= 1048 && shaped < 2; seed++) {
      const f = rulesScenario(data, sc, 150);
      const fight = { ...f, options: { ...f.options, seed } };
      const r = playRules(data, fight, l, { seed });
      const frames = (kind: string) => r.rotation.filter((a) => a.operator === "chr_0028_wulfa" && rossi?.skills.find((s) => s.skillId === a.skill)?.kind === kind).map((a) => a.at as number);
      // Her combo and its second stage inside the buff's own time after her ultimate: the shape of the false cuts.
      if (!frames("ultimate").some((u) => frames("combo").filter((c) => c > u && c < u + 222).length >= 2)) continue;
      shaped++;
      expect(checkRuleRun(data, fight, r).cutsOwnUltimate).toEqual([]);
    }
    expect(shaped).toBe(2);
  });
  it("a buff the pressed skill spends by design isn't cut by it; Liino's End Stance spends nothing", () => {
    const spent = Object.entries(data.kits.operators).flatMap(([op, kit]) =>
      (kit?.skills ?? []).filter((u) => u.kind === "ultimate").flatMap((u) => [...ultimateBuffs(kit, u.skillId)].flatMap((b) => (kit?.skills ?? []).filter((s) => (s.kind === "battle" || s.kind === "combo") && spentByPress(kit, s.skillId, b)).map((s) => `${data.operators[op]?.name}: ${s.skillId.replace(`${op}_`, "")} ${b}`))));
    // A new kit's line here is read against its game text: is the press the buff's use, or a cut?
    expect([...new Set(spent)].sort()).toEqual([
      "Avywenna: normal_skill thunderlance_ex",
      "Camille: combo_skill_2 hunter_state",
      "Da Pan: combo_skill prep_ingredients",
      "Mi Fu: normalskill_2 trail_ready",
      "Zhuang Fangyi: normal_skill_ult ult_free",
    ]);
  });
});
