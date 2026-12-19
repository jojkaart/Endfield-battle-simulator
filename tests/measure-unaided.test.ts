// Two sides' unaided runs compared by fight and operator (round 70, the round-69-census report point 1 and the
// round-69-team-chains report point 1): packages/logs unaidedab.ts unaidedAb and its lines, and measure's
// --split --unaided pieces (scripts/measure.ts unaidedMovedKeys, unaidedSplitLines). Pure: fake runs, no replay.
import { describe, expect, it } from "vitest";
import { unaidedAb, unaidedComboCount, unaidedComparisonLines, type UnaidedCompared } from "../packages/logs/src/unaidedab.ts";
import type { UnaidedPress } from "../packages/logs/src/unaided.ts";
import { unaidedMeasureLines, unaidedMovedKeys, unaidedSplitLines } from "../scripts/measure.ts";

/** A fight's run: per operator simulated and logged damage (the totals their sums), and optionally presses. */
function run(ops: Record<string, [number, number]>, o: { several?: boolean; presses?: UnaidedPress[] } = {}): UnaidedCompared {
  const sim = Object.fromEntries(Object.entries(ops).map(([k, [s]]) => [k, s]));
  const log = Object.fromEntries(Object.entries(ops).map(([k, [, l]]) => [k, l]));
  const sum = (x: Record<string, number>) => Object.values(x).reduce((a, b) => a + b, 0);
  return { several: o.several ?? false, team: Object.keys(ops), simulated: { total: sum(sim), perOperator: sim, perKind: {} }, logged: { total: sum(log), perOperator: log, perKind: {} }, ...(o.presses ? { presses: o.presses } : {}) };
}
const press = (kind: UnaidedPress["kind"], start: number | null, own: number, gate?: UnaidedPress["gate"]): UnaidedPress => ({ operator: "a", skillId: "s", kind, logged: 0, start, own, ...(gate ? { gate } : {}) });

describe("unaidedAb on measure's kept runs", () => {
  const before = new Map([
    ["pending/zmdlogs-aaaa1.json", run({ x: [50, 100], y: [100, 100] })],
    ["pending/zmdlogs-bbbb1.json", run({ x: [80, 100] })],
    ["pending/zmdlogs-cccc1.json", run({ y: [100, 100] }, { several: true })],
  ]);
  const after = new Map([
    ["pending/zmdlogs-aaaa1.json", run({ x: [90, 100], y: [100, 100] })],
    ["pending/zmdlogs-bbbb1.json", run({ x: [80, 100] })],
    ["pending/zmdlogs-cccc1.json", run({ y: [10, 100] }, { several: true })],
    ["pending/zmdlogs-dddd1.json", run({ x: [10, 100] })],
  ]);

  // Round 71 (the backlog-after-round-70 point 3): unaidedab.ts unaidedAb on measure's kept runs by
  // file (round 71: measure's compareUnaided inlined), the record `zmdlogs unaided --against…` reads too.
  it("pairs the one-target fights both sides have, the moved ones largest first, and every operator", () => {
    const c = unaidedAb("", before, after);
    const both = c.fights.filter((f) => !f.several && f.before !== null && f.after !== null);
    expect(both.map((f) => f.log)).toEqual(["pending/zmdlogs-aaaa1.json", "pending/zmdlogs-bbbb1.json"]);
    expect(c.mean.before).toBeCloseTo((-25 - 20) / 2);
    expect(c.mean.after).toBeCloseTo((-5 - 20) / 2);
    expect(both.filter((f) => f.before !== f.after).map((m) => [m.log, Math.round(m.before as number), Math.round(m.after as number)])).toEqual([["pending/zmdlogs-aaaa1.json", -25, -5]]);
    expect(c.operators.map((o) => [o.operator, o.before?.fights, Math.round(o.before?.mean ?? NaN), Math.round(o.after?.mean ?? NaN)])).toEqual([["x", 2, -35, -15], ["y", 1, 0, 0]]);
    // The fight on one side only is in neither mean.
    expect(c.fights.find((f) => f.log === "pending/zmdlogs-dddd1.json")?.before).toBeNull();
    // No presses on either side: no combo counts.
    expect(c.combos).toBeUndefined();
  });

  it("says the moved fights and the operators past a point in lines", () => {
    const lines = unaidedComparisonLines(unaidedAb("", before, after), { beforeLabel: "base", afterLabel: "the code", id: (k) => k.slice(16, 20), name: (op) => op.toUpperCase() });
    expect(lines).toEqual([
      "  the code against base, the 2 fights against one target both have: mean −22.5% → −12.5%, mean |·| 22.5% → 12.5%",
      "    1 fight(s) moved: aaaa −25.0% → −5.0%",
      "    operators whose mean moved more than 1 point(s): X −35.0% → −15.0% (2 fight(s), mean |·| 35.0% → 15.0%)",
    ]);
    const same = unaidedComparisonLines(unaidedAb("", before, before), { beforeLabel: "a", afterLabel: "b" });
    expect(same.slice(1)).toEqual(["    no fight's total moved"]);
    // More moved fights than listed: the rest a count.
    const many = new Map([...Array(10).keys()].map((i) => [`f${i}.json`, run({ x: [i, 100] })]));
    const more = new Map([...Array(10).keys()].map((i) => [`f${i}.json`, run({ x: [i + 50, 100] })]));
    expect(unaidedComparisonLines(unaidedAb("", many, more), { beforeLabel: "a", afterLabel: "b", listed: 3 })[1]).toMatch(/^ {4}10 fight\(s\) moved: f\d −\d+\.0% → −\d+\.0%, f\d [^,]+, f\d [^,]+, and 7 more$/);
  });

  it("counts the combos a gate held or dropped, where both sides carry presses", () => {
    expect(unaidedComboCount([press("combo", 10, 5, "window"), press("combo", null, 0, "queue"), press("combo", 10, 0), press("ultimate", null, 0, "energy")])).toEqual({ held: 1, dropped: 1 });
    const b = new Map([["a.json", run({ x: [1, 1] }, { presses: [press("combo", null, 0, "window")] })]]);
    const a = new Map([["a.json", run({ x: [1, 1] }, { presses: [press("combo", 3, 3, "window")] })]]);
    const c = unaidedAb("", b, a);
    expect(c.combos).toEqual({ before: { held: 0, dropped: 1 }, after: { held: 1, dropped: 0 } });
    expect(unaidedComparisonLines(c, { beforeLabel: "a", afterLabel: "b" }).at(-1)).toBe("    combos a gate held or dropped: held 0 → 1, dropped 1 → 0");
  });
});

describe("measure --unaided's comparisons", () => {
  const base = new Map([["pending/zmdlogs-aaaa1.json", run({ x: [50, 100] })], ["pending/zmdlogs-bbbb1.json", run({ x: [80, 100] })]]);
  const code = new Map([["pending/zmdlogs-aaaa1.json", run({ x: [60, 100] })], ["pending/zmdlogs-bbbb1.json", run({ x: [80, 100] })]]);

  it("compares each side with its `against` side, operators by name", () => {
    const lines = unaidedMeasureLines([{ label: "the plain tree", runs: code, against: "base b" }, { label: "base b", runs: base }, { label: "variant 1 (x=y)", runs: base, against: "the plain tree" }], new Map([["x", "Ex"]]));
    expect(lines.filter((l) => / against (base|the plain)/.test(l))).toEqual([
      "  the plain tree against base b, the 2 fights against one target both have: mean −35.0% → −30.0%, mean |·| 35.0% → 30.0%",
      "  variant 1 (x=y) against the plain tree, the 2 fights against one target both have: mean −30.0% → −35.0%, mean |·| 30.0% → 35.0%",
    ]);
    expect(lines.some((l) => l.includes("Ex −35.0% → −30.0%"))).toBe(true);
  });

  it("names the fights a change moved, and each split part against the side before it", () => {
    expect(unaidedMovedKeys(base, code)).toEqual(["pending/zmdlogs-aaaa1.json"]);
    const lines = unaidedSplitLines([{ label: "abc a commit", from: base, to: code }, { label: "def another", from: code, to: code }], 1);
    expect(lines[0]).toMatch(/^Unaided simulation per part \(each part run on the 1 development fight\(s\)/);
    expect(lines[1]).toBe("  part 1 (abc a commit) against the side before it, the 2 fights against one target both have: mean −35.0% → −30.0%, mean |·| 35.0% → 30.0%");
    expect(lines[2]).toBe("    1 fight(s) moved: aaaa −50.0% → −40.0%");
    expect(lines).toContain("    no fight's total moved");
  });
});
