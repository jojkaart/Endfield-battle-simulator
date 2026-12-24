// The lean core's own tools (node scripts/lean.ts): what they work out before they run anything long.
// scans: none
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, mainCheckoutOf } from "@efsim/data";
import { builtCore } from "@efsim/lean";
import { dropOldest } from "../packages/lean/src/build.ts";
import { brokenAt, failedTests, heldBy } from "../scripts/lean-break.ts";
import { playRandom, randomTeams } from "../scripts/lean-random.ts";
import { readFight } from "../scripts/lean.ts";
import { testTimeout } from "./helpers/timeout.ts";

builtCore("checked");

describe("the built core", () => {
  it("is kept in the main checkout, for all its worktrees and copies", () => {
    expect(builtCore("checked").startsWith(join(mainCheckoutOf() ?? REPO_ROOT, "node_modules/"))).toBe(true);
  });

  it("goes with the oldest when there are too many, and cargo's folder stays", () => {
    const dir = mkdtempSync(join(tmpdir(), "lean-kept-"));
    mkdirSync(join(dir, "target"));
    for (const [name, at] of [["a", 3], ["b", 1], ["c", 2]] as const) {
      writeFileSync(join(dir, name), "");
      utimesSync(join(dir, name), at, at);
    }
    dropOldest(dir, 2);
    expect(readdirSync(dir).sort()).toEqual(["a", "c", "target"]);
  });
});

describe("a command that may take minutes", () => {
  it("ends with its done line, after an error too", () => {
    const lastLine = (...args: string[]) => spawnSync(process.execPath, ["scripts/lean.ts", ...args], { cwd: REPO_ROOT, encoding: "utf8" }).stdout.trim().split("\n").at(-1);
    expect(lastLine("random", "--made-up", "--lists", "1")).toBe("EFSIM-DONE lean-random pass");
    expect(lastLine("match", "--player", "nobody")).toBe("EFSIM-DONE lean-match fail");
  }, testTimeout(30_000));
});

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

  it("tells a rule's test from a comparison, whose hold hangs on what the example teams do", () => {
    const example = "lean-comparison.test.ts: the lean core against the engine plays examples/ink-melt";
    const inPart = "lean-contribution.test.ts: on a real team comes to its damage";
    expect(heldBy([example, inPart])).toBe("a comparison only");
    expect(heldBy([example, "lean-contribution.test.ts: the Stagger counts for whoever filled the bar"])).toBe("a rule's test");
    expect(heldBy([])).toBe("nothing");
    expect(heldBy(["Rust's compiler: error[E0425]: cannot find value `x`"])).toBe("no test: it didn't run to its end");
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
