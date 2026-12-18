// Two unaided simulations of the same fights paired (round 70, the round-69-team-chains report point 1): packages/logs
// unaidedab.ts unaidedAb / unaidedAbLines, which `zmdlogs unaided <fixture…> --against <id>=<r> | --against-patch <diff>
// | --against-edits <file> | --against-set <file>:<CONST>=<v>` prints, and scripts/unaided-at.ts, which runs the code
// variant's side in a copy of the working tree.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { unaidedAb, unaidedAbLines, type UnaidedPress, type UnaidedRun } from "@efsim/logs";
import { parseArgs } from "../scripts/unaided-at.ts";

const data = loadGameData();

const press = (o: Partial<UnaidedPress>): UnaidedPress => ({ operator: "a", skillId: "s", kind: "basic", logged: 30, start: 30, own: 0, ...o });
const run = (log: string, simulated: Record<string, number>, logged: Record<string, number>, presses: UnaidedPress[] = [], several = false): UnaidedRun => {
  const total = (x: Record<string, number>) => Object.values(x).reduce((a, b) => a + b, 0);
  return { log, team: Object.keys(logged), several, durationFrames: 300, presses, notPressed: {}, teammates: {}, simulated: { total: total(simulated), perOperator: simulated, perKind: {} }, logged: { total: total(logged), perOperator: logged, perKind: {} } };
};

describe("unaidedAb", () => {
  const before = [
    run("f1", { a: 80, b: 100 }, { a: 100, b: 100 }, [press({ logged: 30, start: 60, own: 30, gate: "window" }), press({ logged: 90, start: 90 }), press({ operator: "b", logged: 120, start: 150 })]),
    run("f2", { a: 50 }, { a: 100 }),
    run("f3", { a: 10 }, { a: 100 }, [], true),
  ];
  const after = [
    run("f1", { a: 100, b: 100 }, { a: 100, b: 100 }, [press({ logged: 30, start: 30 }), press({ logged: 90, start: 90 }), press({ operator: "b", logged: 120, start: 140 })]),
    run("f2", { a: 50 }, { a: 100 }),
    run("f3", { a: 90 }, { a: 100 }, [], true),
  ];
  const ab = unaidedAb("x=y", before, after);

  it("pairs the fights: per fight before → after, the means over the fights against one target only", () => {
    const r = (x: number | null) => (x === null ? null : Math.round(x * 1e6) / 1e6);
    expect(ab.fights.map((f) => [f.log, r(f.before), r(f.after)])).toEqual([["f1", -10, 0], ["f2", -50, -50], ["f3", -90, -10]]);
    expect([r(ab.mean.before), r(ab.mean.after)]).toEqual([-30, -25]);
    expect([r(ab.meanAbs.before), r(ab.meanAbs.after)]).toEqual([30, 25]);
  });

  it("gives each operator's stats on each side, the largest change of mean first", () => {
    expect(ab.operators[0]?.operator).toBe("a");
    expect(ab.operators[0]?.before).toEqual({ fights: 2, mean: -35, median: -50, meanAbs: 35 });
    expect(ab.operators[0]?.after).toEqual({ fights: 2, mean: -25, median: -50, meanAbs: 25 });
  });

  it("classes the moved presses: a gate or hold that changed is its fate, a start alone that moved is `start`", () => {
    expect(ab.presses.map((p) => [p.log, p.operator, p.logged, p.change])).toEqual([["f1", "a", 30, "fate"], ["f1", "b", 120, "start"]]);
    expect(ab.gates.before.window.held).toBe(1);
    expect(ab.gates.after.window.held).toBe(0);
  });

  it("prints the pair: the means, the moved fights, the operators, the gates and the presses", () => {
    const lines = unaidedAbLines(data, ab, { presses: true });
    expect(lines[0]).toBe("Against x=y: 2 fights against one target, the fight's total simulated ÷ logged − 1, mean −30.0% → −25.0% (+5.0), mean |·| 30.0% → 25.0%");
    expect(lines).toContain("  f1       −10.0% →    +0.0% (+10.0)");
    expect(lines.some((l) => l.startsWith("Left out of the means: f3 (several targets)"))).toBe(true);
    expect(lines).toContain("Presses whose gate, own hold or drop moved: 1; whose start alone moved (a press before them): 1");
    expect(lines).toContain("  f1 a s at 1.00 s: 2.00 s held 1.00 s by window → 1.00 s");
  });
});

describe("scripts/unaided-at.ts", () => {
  it("parses the variant's options before `--` and refuses a run without a variant or args", () => {
    expect(parseArgs(["--patch", "a.diff", "--edits", "e.txt", "--set", "x.ts:A=1", "--keep", "--", "40d9", "--assume", "q=r"])).toEqual({ patches: ["a.diff"], edits: ["e.txt"], sets: ["x.ts:A=1"], keep: true, rest: ["40d9", "--assume", "q=r"] });
    expect(() => parseArgs(["--", "40d9"])).toThrow(/needs --patch, --edits or --set/);
    expect(() => parseArgs(["--patch", "a.diff"])).toThrow(/after `--`/);
    expect(() => parseArgs(["--patch", "a.diff", "--"])).toThrow(/no zmdlogs unaided args/);
    expect(() => parseArgs(["--bogus", "--", "x"])).toThrow(/unknown option/);
  });
});
