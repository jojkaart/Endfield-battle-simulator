// The lean core's own tools (node scripts/lean.ts): what they work out before they run anything long.
// scans: none
import { describe, expect, it } from "vitest";
import { builtCore } from "@efsim/lean";
import { brokenAt, failedTests } from "../scripts/lean-break.ts";
import { playRandom, randomTeams } from "../scripts/lean-random.ts";
import { rowsOf, setLines } from "../scripts/lean-sizes.ts";
import { readFight } from "../scripts/lean.ts";
import { testTimeout } from "./helpers/timeout.ts";

builtCore();

describe("break", () => {
  const text = "let a = 1;\nlet b = 1;\nstop(b);\n";

  it("takes a line by its number, or a text that is there once", () => {
    expect(brokenAt(text, "2", "let b = 2;")).toEqual({ text: "let a = 1;\nlet b = 2;\nstop(b);\n", line: 2, was: "let b = 1;" });
    expect(brokenAt(text, "stop(b)", "")).toEqual({ text: "let a = 1;\nlet b = 1;\n;\n", line: 3, was: "stop(b)" });
  });

  it("refuses a text that is there twice, and a line that isn't there", () => {
    expect(() => brokenAt(text, "= 1;", "")).toThrow("2 times");
    expect(() => brokenAt(text, "9", "")).toThrow("not there");
  });

  it("names each failed test with its file, and a file that didn't load", () => {
    const testResults = [
      { name: "/x/tests/lean-rules.test.ts", message: "", assertionResults: [{ status: "passed", fullName: "a" }, { status: "failed", fullName: "a stop holds" }] },
      { name: "/x/tests/lean-border.test.ts", message: "Cannot find it\n  at", assertionResults: [] },
    ];
    expect(failedTests({ testResults })).toEqual(["lean-rules.test.ts: a stop holds", "lean-border.test.ts: Cannot find it"]);
  });
});

describe("census --sets", () => {
  const map = "**Set A, one.** Here.\n\n| feature (kits) | how |\n|---|---|\n| `hit.if` 2, `stop` 1 | so |\n| `gone` 1 | so |\n\nFirst: X.\n| `not a set's` 1 | so |\n**Set B, two.**\n| `buff` 1, food | so |\n";

  it("reads the map's rows by set, and says what it has wrong and which sets a kit waits for", () => {
    const all = new Map([["Plays", new Set<string>()], ["X", new Set(["hit.if"])], ["Y", new Set(["hit.if", "buff"])], ["Z", new Set(["stop", "new"])], ["W", new Set(["hit.if"])]]);
    expect(setLines(all, rowsOf(map))).toEqual([
      "A  hit.if 3 (the map: 2), stop 1: X, Y, Z, W",
      "A  gone 0 (the map: 1): no kit lacks it",
      "B  buff 1: Y",
      "IN NO ROW  new: Z",
      "2 play with A: X, W",
      "1 play with ? and A: Z",
      "1 play with A and B: Y",
    ]);
  });
});

describe("random --teams", () => {
  it("makes the same team and list of a seed, with the named kits in it, and plays it on both", () => {
    const fight = readFight();
    const make = randomTeams(fight, ["Rossi", "Long Heritage"]);
    const [one, again] = [make(3), make(3)];
    expect([one.scenario, one.list]).toEqual([again.scenario, again.list]);
    const names = one.scenario.team.flatMap(({ operator, weapon }) => [fight.data.operators[operator]?.name, fight.data.weapons[weapon?.id ?? ""]?.name]);
    expect(names).toEqual(expect.arrayContaining(["Rossi", "Long Heritage"]));
    const said: string[] = [];
    expect(playRandom(make, 3, 1, (line) => said.push(line)), said.join("\n")).toBe(true);
  }, testTimeout(60_000));
});
