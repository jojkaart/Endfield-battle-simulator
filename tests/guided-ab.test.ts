// The guided-search A/B probe's pure parts (scripts/probes/planning/guided-ab.ts; round 84, the round-81-c-search-speed
// report points 1 and 2): the weakened lists beside it read and resolve for their example teams, a kept known edit is
// told from another, and the last lines sum CPU and runs over the searches both sides made.
// scans: scripts/probes/planning/weak/
// scans: examples/
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { readRules, readScenario } from "@efsim/cli";
import { ruleListText } from "../packages/cli/src/rules.ts";
import { totalLines, WEAK_DIR, weakLine, weakLists } from "../scripts/probes/planning/guided-ab.ts";

const EXAMPLES = new URL("../examples/", import.meta.url).pathname;

describe("guided-ab's weakened lists", () => {
  it("each names an example team, and its file is that team's list with a rule changed", () => {
    const data = loadGameData();
    const weak = weakLists();
    expect(readdirSync(WEAK_DIR).filter((f) => f.endsWith(".rules.json")).sort()).toEqual(weak.map((w) => `${w.team}.rules.json`).sort());
    for (const w of weak) {
      expect(existsSync(join(EXAMPLES, `${w.team}-zero.scenario.json`)), w.team).toBe(true);
      const { team } = readScenario(join(EXAMPLES, `${w.team}.scenario.json`));
      const list = readRules(join(WEAK_DIR, `${w.team}.rules.json`), data, team);
      expect(JSON.stringify(list.rules), w.team).not.toBe(JSON.stringify(readRules(join(EXAMPLES, `${w.team}.rules.json`), data, team).rules));
      expect(ruleListText(data, list), w.team).not.toContain(w.restores);
    }
  });

  it("says per side whether the known edit was kept, and sums the searches every side made", () => {
    const w = { team: "t", weakened: "Rossi's combo rule removed", restores: '{"operator": "Rossi", "cast": "combo"}' };
    expect(weakLine(w, [{ label: "side A", text: '"do": {"operator": "Rossi", "cast": "combo"}}', kept: ["A random edit"] }, { label: "side B", text: "", kept: ["swap rules 1 and 2"] }, { label: "base:A", text: "", kept: [] }])).toBe(
      '  weak list (Rossi\'s combo rule removed; the known edit brings {"operator": "Rossi", "cast": "combo"}): side A kept it; side B DIDN\'T keep it (it kept another); base:A DIDN\'T keep it (it kept nothing)',
    );
    const cost = (runs: number, cpu: number) => ({ runs, cpu, kept: [] });
    expect(totalLines([{ label: "base:A", cost: { a: cost(100, 20), b: cost(50, 20), gone: cost(9, 9) } }, { label: "side A", cost: { a: cost(80, 15), b: cost(40, 15) } }])).toEqual([
      "Total over 2 searches a side:",
      "  base:A: CPU 40.0 s, 150 runs",
      "  side A: CPU 30.0 s (×0.75), 120 runs (×0.80)",
    ]);
    expect(totalLines([])).toEqual([]);
  });
});
