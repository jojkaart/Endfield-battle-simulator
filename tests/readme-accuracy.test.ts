// README.md's accuracy tables (scripts/readme-accuracy.ts): what the snapshots and docs/accuracy-causes.json give, no
// explanation without what backs it, and the hold-outs in neither.
// scans: README.md
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROOT, type Entry, type Snapshots } from "../scripts/accuracy.ts";
import { lean, operatorRows, operatorTable, readmeTables, stageTable, withTable, wordsToReadAgain, type Causes, type Stage } from "../scripts/readme-accuracy.ts";

const causes = JSON.parse(readFileSync(join(ROOT, "docs/accuracy-causes.json"), "utf8")) as Causes;

describe("README.md's accuracy tables", () => {
  it("are what the snapshots and the explanations give (after a change to either: npm run accuracy)", async () => {
    const readme = readFileSync(join(ROOT, "README.md"), "utf8");
    const { operators, stages } = await readmeTables();
    expect(withTable(withTable(readme, "operators", operators), "stages", stages)).toBe(readme);
  });

  it("link what backs each explanation but the ones that explain nothing", () => {
    const bare = [...Object.entries(causes.operators), ...Object.entries(causes.stages)].filter(([, cause]) => !cause.link && !cause.why.startsWith("Noise; nothing known."));
    expect(bare).toEqual([]);
  });

  it("count an operator's development fights, both Endministrators as one, and no hold-out", () => {
    const fight = (operators: Record<string, number>): Entry => ({ totals: Object.fromEntries(Object.entries(operators).map(([id, error]) => [`operator ${id}`, error])) });
    const snapshots: Snapshots = {
      verified: { "zmdlogs-aaaa.json": fight({ he: 2, si: -1 }) },
      pending: { "pending/zmdlogs-bbbb.json": fight({ she: 4 }), "pending/zmdlogs-cccc.json": fight({ si: 90 }) },
      split: { development: new Set(["zmdlogs-bbbb"]), holdout: new Set(["zmdlogs-cccc"]) },
    };
    expect(operatorRows(snapshots, new Map([["he", "Endministrator"], ["she", "Endministrator"], ["si", "Si"]]))).toEqual([
      { name: "Endministrator", errors: [2, 4] },
      { name: "Si", errors: [-1] },
    ]);
  });

  it("put the largest average error first and mark a row of few fights", () => {
    const table = operatorTable([{ name: "A", errors: [1, -1, 1, -1, 1] }, { name: "B", errors: [9] }], ["D", "C"], { operators: { A: { why: "Because.", link: "x.md", at: 1 } }, stages: {} });
    expect(table.split("\n").slice(2)).toEqual(["| B | 1 (few) | 9.0% | 9.0% |  | not looked at yet |", "| A | 5 | 1.0% | 1.0% |  | Because. ([more](x.md)) |", "", "In no log yet, so never checked: C, D."]);
  });

  it("call a mean a lean from five fights on, two thirds of them on its side and a point off", () => {
    expect(lean({ name: "A", errors: [3, 3, 3, 3, -1] })).toBe("2.2% too high");
    expect(lean({ name: "A", errors: [-3, -3, -3, -3] })).toBe("");
    expect(lean({ name: "A", errors: [30, -1, -1, 1, 1] })).toBe("");
    expect(lean({ name: "A", errors: [-0.9, -0.9, -0.9, -0.9, -0.9] })).toBe("");
  });

  it("give a stage its own row by its fights or its error, under its kind's", () => {
    const stage = (id: string, errors: number[], plays = true): Stage => ({ id, name: id, kind: "Towers", errors, plays });
    const lines = stageTable([stage("one", [1]), stage("far", [4], false), stage("often", [1, 1, 1, 1, 1])], { operators: {}, stages: {} }).split("\n").slice(2);
    expect(lines.map((line) => line.split(" | ")[0])).toEqual(["| **Towers**, all 3", "| far", "| often"]);
    expect(lines[0]).toContain("| 2 of 3 |");
  });

  it("name an explanation once its error has moved by half and by more than a point", () => {
    const at = (error: number, now: number) => wordsToReadAgain([{ name: "A", errors: [now, -now] }], { A: { why: "", at: error } });
    expect(at(8, 13)).toEqual(["A: written at 8.0%, now 13.0%"]);
    expect(at(8, 11)).toEqual([]);
    expect(at(1, 1.9)).toEqual([]);
    expect(at(4, 1.5)).toHaveLength(1);
  });
});
