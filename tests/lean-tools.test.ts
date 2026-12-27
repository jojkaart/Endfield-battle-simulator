// The lean core's own tools (node scripts/lean.ts): what they work out before they run anything long.
// scans: none
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, mainCheckoutOf } from "@efsim/data";
import type { Build } from "@efsim/engine";
import * as lean from "@efsim/lean";
import { USUAL_PLAYER, builtCore } from "@efsim/lean";
import { dropOldest } from "../packages/lean/src/build.ts";
import { brokenAt, failedTests, heldBy, runsOf } from "../scripts/lean-break.ts";
import { playBoth, strike } from "../scripts/lean-kits.ts";
import { kindOf, knownDifference } from "../scripts/lean-made-up.ts";
import { keyOf, playRandom, playSeeds, randomTeams } from "../scripts/lean-random.ts";
import { sameFights, type Player } from "../scripts/lean-same.ts";
import { speedAgainst } from "../scripts/lean-speed.ts";
import { readFight, type Fight } from "../scripts/lean-fights.ts";
import { grid } from "./helpers/lean-rules.ts";
import { testTimeout } from "./helpers/timeout.ts";

builtCore("checked");
builtCore();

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
    // One that somebody used just now stays, however many there are.
    writeFileSync(join(dir, "new"), "");
    dropOldest(dir, 0);
    expect(readdirSync(dir).sort()).toEqual(["new", "target"]);
  });
});

describe("a command that may take minutes", () => {
  it("ends with its done line, after an error too", () => {
    const lastLine = (...args: string[]) => spawnSync(process.execPath, ["scripts/lean.ts", ...args], { cwd: REPO_ROOT, encoding: "utf8" }).stdout.trim().split("\n").at(-1);
    expect(lastLine("random", "--made-up", "--lists", "1")).toBe("EFSIM-DONE lean-random pass");
    expect(lastLine("match", "--player", "nobody")).toBe("EFSIM-DONE lean-match fail");
  }, testTimeout(30_000));

  it("is refused where it would compare nothing", () => {
    const run = (...args: string[]) => spawnSync(process.execPath, ["scripts/lean.ts", ...args], { cwd: REPO_ROOT, encoding: "utf8" });
    for (const [option, count] of [["seeds", "0"], ["seeds", "many"], ["lists", "2.5"], ["seed", "3,"], ["pairs", "0"]] as const) {
      const { status, stderr } = run("match", `--${option}`, count);
      expect([status, stderr]).toEqual([1, expect.stringContaining("a whole number from 1 on")]);
    }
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
    expect(failedTests({ testResults })).toEqual(["lean-rules.test.ts: a stop holds", "lean-border.test.ts didn't load: Cannot find it"]);
  });

  it("tells a rule's test from a comparison, whose hold hangs on what the example teams do", () => {
    const example = "lean-comparison.test.ts: the lean core against the engine plays examples/ink-melt";
    const inPart = "lean-contribution.test.ts: on a real team comes to its damage";
    const branch = "lean-tries.test.ts: a branch of examples/si-mimino-rossi-akekuri is the same alone as beside others";
    expect(heldBy([example, inPart, branch])).toBe("a comparison only");
    expect(heldBy([example, "lean-contribution.test.ts: the Stagger counts for whoever filled the bar"])).toBe("a rule's test");
    expect(heldBy([])).toBe("nothing");
    expect(heldBy(["Rust's compiler: error[E0425]: cannot find value `x`"])).toBe("no test: it didn't run to its end");
    expect(heldBy(["lean-rules.test.ts didn't load: it stops"])).toBe("no test: it didn't run to its end");
    expect(heldBy(["lean-rules.test.ts didn't load: it stops", example])).toBe("a comparison only");
    expect(heldBy(["lean-random-lists.test.ts: kits made at random do in 400 fights (hits) what they do in the engine"])).toBe("a comparison only");
  });

  it("runs the slow suite's files by its own config, which are none of npm test's", () => {
    const [rules, slow] = ["tests/lean-rules.test.ts", "tests/slow/lean-random-lists.test.ts"];
    expect(runsOf([slow, rules])).toEqual([{ config: "vitest.config.ts", files: [rules] }, { config: "vitest.logs.config.ts", files: [slow] }]);
    expect(runsOf([slow])).toEqual([{ config: "vitest.logs.config.ts", files: [slow] }]);
  });
});

/** Ten seconds of one operator nobody gives orders. */
function shortFight(): Fight {
  const { data, scenario } = readFight();
  const [build] = scenario.team as readonly [Build];
  return { data, scenario: { ...scenario, team: [build], controlled: build.operator, durationFrames: 300 }, list: { opener: [], rules: [] } };
}

describe("a grid of made-up fights", () => {
  it("plays every choice of its numbers and names the first that fails", () => {
    const seen: string[] = [];
    const parts = () =>
      grid({ from: [1, 2], stop: [3, 4] }, ({ from, stop }) => {
        seen.push(`${from} ${stop}`);
        if (from === 2 && stop === 4) throw new Error("they part");
      });
    expect(parts).toThrow('in the cell {"from":2,"stop":4}: they part');
    expect(seen).toEqual(["1 3", "1 4", "2 3", "2 4"]);
  });
});

describe("same --against", () => {
  /** What it says of a version against this one. */
  const against = (version: Player) => {
    const said: string[] = [];
    const isSame = sameFights(shortFight(), [version, lean], { seeds: 0, lists: 2, player: USUAL_PLAYER }, (line) => said.push(line));
    return { isSame, said: said.join("\n") };
  };

  it("is so for a version that plays the same, whatever else it tells", () => {
    class Telling extends lean.LeanCore {
      override playOne(...args: Parameters<lean.LeanCore["playOne"]>) {
        const report = super.playOne(...args);
        return { ...report, run: { ...report.run, more: 1 } as unknown as lean.Run };
      }
    }
    const { isSame, said } = against({ ...lean, LeanCore: Telling });
    expect(isSame, said).toBe(true);
    expect(said).toMatch(/other builds: \d\d+ the same, 0 different;.*\nrandom lists: 2 the same.*\nmade-up kits: 8 the same.*\nnot compared: more \(there alone\) in \d\d+\nthey had: /);
  }, testTimeout(30_000));

  /** This version, but for what it tells of a fight's end. */
  const ending = (change: (state: { readonly schedule: { readonly entries: readonly object[] }; readonly statuses: object }) => object): Player => ({
    ...lean,
    LeanCore: class extends lean.LeanCore {
      override playOne(...args: Parameters<lean.LeanCore["playOne"]>) {
        const report = super.playOne(...args);
        return { ...report, endState: change(report.endState as Parameters<typeof change>[0]) };
      }
    },
  });

  // Round 138: three fields only a watched fight uses made every fight another.
  it("is so for one whose state lacks a field, wherever it is, and names the field", () => {
    const { isSame, said } = against(ending(({ statuses, ...state }) => ({ ...state, statuses: { ...statuses, only: { there: 1 } } })));
    expect(isSame, said).toBe(true);
    expect(said).toMatch(/\nnot compared: statuses at the end\.only \(there alone\) in \d\d+\n/);
  }, testTimeout(30_000));

  // Round 142: a status's crit, null in nearly every event, made every fight another.
  it("is so for one whose events lack a field, and says how often there is something in it", () => {
    const telling = (crit: (nth: number) => boolean | null, damage = 0): Player => ({
      ...lean,
      LeanCore: class extends lean.LeanCore {
        override playOne(...args: Parameters<lean.LeanCore["playOne"]>) {
          const { statistics, ...report } = super.playOne(...args);
          const { landings, ...record } = statistics.record as lean.FightRecord;
          const events = landings.map((landing, i) => ({ ...landing, burstCrit: crit(i), damage: landing.damage + damage }));
          return { ...report, statistics: { ...statistics, record: { ...record, landings: events } as unknown as lean.FightRecord } };
        }
      },
    });
    const empty = against(telling(() => null));
    expect(empty.isSame, empty.said).toBe(true);
    expect(empty.said).toMatch(/\nnot compared: landings\[\]\.burstCrit \(there alone\) in \d\d+, always empty\n/);
    let fights = 0;
    const once = against(telling((nth) => (nth === 0 && fights++ === 0 ? true : null)));
    expect(once.isSame, once.said).toBe(true);
    expect(once.said).toMatch(/landings\[\]\.burstCrit \(there alone\) in \d\d+, not empty in 1\n/);
    expect(against(telling(() => null, 1)).said).toContain("made-up kits: 0 the same, 8 different (landings in 8)");
  }, testTimeout(60_000));

  it("isn't where a field is called something else, or another differs beside a new one", () => {
    const renamed = against(ending(({ schedule: { entries, ...schedule }, ...state }) => ({ ...state, schedule: { ...schedule, due: entries } })));
    expect(renamed.said).toContain("made-up kits: 0 the same, 8 different (schedule at the end in 8)");
    const both = against(ending(({ statuses, ...state }) => ({ ...state, statuses: { ...statuses, only: 1, vulnerable: { stacks: 1, ends: 9999 } } })));
    expect(both.said).toContain("made-up kits: 0 the same, 8 different (statuses at the end in 8)");
    expect([renamed.isSame, both.isSame]).toEqual([false, false]);
  }, testTimeout(30_000));

  it("isn't for one that doesn't tell the landings, or calls them something else", () => {
    class Renaming extends lean.LeanCore {
      override playOne(...args: Parameters<lean.LeanCore["playOne"]>) {
        const { statistics, ...report } = super.playOne(...args);
        const { landings, ...record } = statistics.record as lean.FightRecord;
        return { ...report, statistics: { ...statistics, record: { ...record, landed: landings } as unknown as lean.FightRecord } };
      }
    }
    const { isSame, said } = against({ ...lean, LeanCore: Renaming });
    expect(isSame).toBe(false);
    expect(said).toMatch(/made-up kits: 0 the same, 8 different \(landings in 8\)/);
  }, testTimeout(30_000));

  // Round 139: a rule that lengthens timers in 66 of 240 of these fights read as "the same".
  it("isn't for one whose timers end otherwise, though no landing hangs on them", () => {
    class Longer extends lean.LeanCore {
      override playOne(...args: Parameters<lean.LeanCore["playOne"]>) {
        const report = super.playOne(...args);
        const endState = report.endState as { readonly statuses: object };
        return { ...report, endState: { ...endState, statuses: { ...endState.statuses, vulnerable: { stacks: 1, ends: 9999 } } } };
      }
    }
    const { isSame, said } = against({ ...lean, LeanCore: Longer });
    expect(isSame).toBe(false);
    expect(said).toContain("made-up kits: 0 the same, 8 different (statuses at the end in 8)");
  }, testTimeout(30_000));

  it("isn't where both refuse every fight", () => {
    const refusing = { ...lean, compileFight: () => { throw new lean.Unsupported([{ feature: "anything", where: "here" }]); } };
    const said: string[] = [];
    expect(sameFights(shortFight(), [refusing, { ...refusing }], { seeds: 1, lists: 1, player: null }, (line) => said.push(line))).toBe(false);
    expect(said).toContain("nothing was compared");
  }, testTimeout(30_000));

  it("names the fights that differ and in what", () => {
    const { isSame, said } = against({ ...lean, compileRules: (names, list) => lean.compileRules(names, list, null) });
    expect(isSame).toBe(false);
    expect(said).toMatch(/random list \d DIFFERS in .*presses/);
    expect(said).toMatch(/random lists: 0 the same, 2 different \(.*presses in 2/);
  }, testTimeout(30_000));
});

describe("speed --against", () => {
  it("has a line for each way to play and side, a ratio with its interval against each side before", () => {
    const said: string[] = [];
    const sides = ["one", "two", "this tree"].map((name) => ({ name, lean }));
    speedAgainst(shortFight(), sides, USUAL_PLAYER, 3, (line) => said.push(line));
    expect(said.filter((line) => /ms.* this tree$/.test(line))).toHaveLength(3);
    expect(said.filter((line) => /^ +×[\d.]+ \([\d.]+ to [\d.]+\)( undecided)? against (one|two)$/.test(line))).toHaveLength(9);
    expect(said.find((line) => line.startsWith("a rule run"))).toContain("median of 3 times 8");
  }, testTimeout(30_000));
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
    expect(playRandom(make, [3], (line) => said.push(line)), said.join("\n")).toBe(true);
    expect(said.at(-1)).toMatch(/^they had: attacks [1-9]\d*, battle skills \d+, combos \d+, ultimates \d+, control taken back 0, presses with a jump \d+, with a channel \d+, with a stop \d+, Staggers \d+, burst damage \d+/);
  }, testTimeout(60_000));
});

describe("random fights", () => {
  const { by, ...played } = playBoth({ a: { skills: { strike } } }, [[10, "a.strike"]]);
  const play = (differing: Readonly<Record<number, string>>) => (seed: number) => ({ ...played, ...by, problems: seed in differing ? [differing[seed] as string] : [] });
  const seeds = [1, 2, 3, 4, 5, 6, 7];

  it("go on after one that differs: the first three are shown, the others told", () => {
    const [said, shown]: [string[], number[]] = [[], []];
    const fights = { play: play({ 1: "landing 3: x", 2: "landing 4: x", 5: "stacks: 1", 6: "sp: 2" }), show: (seed: number) => shown.push(seed) };
    expect(playSeeds(seeds, fights, (line) => said.push(line))).toBe(false);
    expect(shown).toEqual([1, 2, 5]);
    expect(said).toContain(`seed 6 DIFFERS, key ${keyOf(["sp: 2"])}: sp: 2`);
    expect(said).toContain("7 fights, seeds 1 to 7: 3 equal, 0 refused, 4 different (again: --seed 1,2,5,6)");
  });

  it("are told with the known difference they come of in place of being shown, and are no less a failure", () => {
    const [said, shown]: [string[], number[]] = [[], []];
    const fights = { play: play({ 1: "landing 3: x", 2: "sp: 2" }), show: (seed: number) => shown.push(seed), known: (seed: number) => (seed === 1 ? "why" : undefined) };
    expect(playSeeds(seeds, fights, (line) => said.push(line))).toBe(false);
    expect(shown).toEqual([2]);
    expect(said[0]).toBe(`seed 1 DIFFERS, key ${keyOf(["landing 3: x"])}, but not without what a known difference needs: why`);
  });

  it("of made-up kits have the difference without which both engines play alike, two where it takes two", () => {
    const causes = ([seed, about]: readonly [number, "applying" | "hits"]) => knownDifference(seed, about)?.split("; ").length;
    expect(([[1523, "applying"], [109, "applying"], [1929, "hits"]] as const).map(causes)).toEqual([1, 2, undefined]);
  });

  it("may differ where and as that is meant, and must", () => {
    const fights = { play: play({ 2: "landing 4: x" }), show: () => undefined };
    const said: string[] = [];
    const as = keyOf(["landing 4: x"]);
    expect(playSeeds(seeds, { ...fights, meant: { 2: ["why", as] } }, (line) => said.push(line))).toBe(true);
    expect(said[0]).toBe("seed 2 differs as meant: why");
    expect(playSeeds(seeds, { ...fights, meant: { 2: ["why", as], 3: ["gone", as] } }, (line) => said.push(line))).toBe(false);
    expect(said.at(-1)).toBe("equal though meant to differ, a list to shorten: 3");
    expect(playSeeds([2], { ...fights, meant: { 2: ["why", "another"] } }, (line) => said.push(line))).toBe(false);
    expect(said).toContain(`seed 2 DIFFERS, key ${as}, and not as meant (why, another)`);
  });

  it("prove nothing where every one is refused", () => {
    expect(playSeeds(seeds, { play: () => undefined, show: () => undefined }, () => undefined)).toBe(false);
  });

  it("are made smaller by what they differ in first, whatever its numbers", () => {
    expect(["landing 3: {}", "at frame 90, buffs: a", "by its rules, press 4: x", "3 landings in the engine, 4 in the core"].map(kindOf)).toEqual(["landing", "at frame, buffs", "by its rules, press", " landings in the engine, in the core"]);
  });
});
