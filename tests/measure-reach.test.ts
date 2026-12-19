// scripts/measure.ts variantReach and variantNeedsPlain (round 70, the round-68-measure-lock report point 4): which logs
// a --variant is measured on, decided by a call on fake plain-run records rather than by running a measure.
import { describe, expect, it } from "vitest";
import { variantNeedsPlain, variantReach, type ReachRun, type ReachVariant } from "../scripts/measure.ts";

const order = ["pending/zmdlogs-aaaa.json", "pending/zmdlogs-bbbb.json", "holdout/zmdlogs-cccc.json", "zmdlogs-dddd.json"];
const isHoldout = (k: string) => k.startsWith("holdout/");
const team = (op: string) => JSON.stringify({ team: [{ operator: op }] });
const texts: Record<string, string> = { "pending/zmdlogs-aaaa.json": team("chr_0016_laevat"), "pending/zmdlogs-bbbb.json": team("chr_0003_endminf"), "zmdlogs-dddd.json": team("chr_0003_endminf") };
const kitPatch = "--- a/packages/data/kits/operators/chr_0016_laevat.json\n+++ b/packages/data/kits/operators/chr_0016_laevat.json\n@@ -1 +1 @@\n-x\n+y\n";
const codePatch = "--- a/packages/engine/src/x.ts\n+++ b/packages/engine/src/x.ts\n@@ -1 +1 @@\n-x\n+y\n";

/** A run with the plain tree beside the variants under no readings; `read` records which fixture texts were asked. */
function run(o: Partial<ReachRun> = {}, read: string[] = []): ReachRun {
  return {
    order, assume: {}, plain: true, plainFrom: false, onlyDecided: [], kitWhich: null, variantsNamed: true, isHoldout,
    fixtureText: (k) => {
      if (isHoldout(k)) throw new Error("a hold-out's fixture read for a reach");
      read.push(k);
      return texts[k] ?? "";
    },
    patchText: (f) => (f === "kit.diff" ? kitPatch : codePatch),
    ...o,
  };
}
const variant = (o: Partial<ReachVariant> = {}): ReachVariant => ({ text: "x", readings: {}, sets: [], ...o });

describe("variantReach", () => {
  it("measures a kit-only patch on its teams' logs and every hold-out, the rest the plain tree's", () => {
    const read: string[] = [];
    const v = variant({ patch: "kit.diff" });
    expect(variantNeedsPlain(v, run())).toBe(true);
    const r = variantReach(v, run({}, read), {});
    expect(r.which).toEqual(["pending/zmdlogs-aaaa.json", "holdout/zmdlogs-cccc.json"]);
    expect(r.takesPlain).toBe(true);
    expect(r.lines[0]).toContain("only the kits chr_0016_laevat: measured on the 1 development log(s) whose team has one and on every hold-out (1, counted only), the other 2 the plain tree's");
    // A hold-out's text is never read for a reach (fixtureText throws on one).
    expect(read).not.toContain("holdout/zmdlogs-cccc.json");
    // Not beside the plain tree, under other readings or from --plain-from: every log.
    for (const r2 of [run({ plain: false }), run({ plainFrom: true })]) expect(variantReach(v, r2, undefined).which).toEqual(order);
    expect(variantReach(variant({ patch: "kit.diff", readings: { a: "b" } }), run(), {}).which).toEqual(order);
  });

  it("measures a code patch on every log, with no plain run needed", () => {
    const v = variant({ patch: "code.diff" });
    expect(variantNeedsPlain(v, run())).toBe(false);
    expect(variantReach(v, run(), undefined)).toEqual({ which: order, takesPlain: false, lines: [] });
  });

  it("measures a reading on the logs whose plain run read it or has no record", () => {
    const v = variant({ readings: { "combo-queue": "free" } });
    expect(variantNeedsPlain(v, run())).toBe(true);
    const read = new Map([["pending/zmdlogs-aaaa.json", ["combo-queue"]], ["pending/zmdlogs-bbbb.json", []], ["zmdlogs-dddd.json", ["other"]]]);
    const r = variantReach(v, run(), { read });
    expect(r.which).toEqual(["pending/zmdlogs-aaaa.json", "holdout/zmdlogs-cccc.json"]);
    expect(r.takesPlain).toBe(true);
    expect(r.lines).toEqual(["its readings (combo-queue) are read by the plain run of 1 of 4 log(s): measured on those and the 1 without a record of what they read (1 of them hold-outs, counted only), the other 2 the plain tree's (a reading never read runs the very same replay and check)"]);
    // A reading the run's --assume already has is no change; no record at all: every log.
    expect(variantNeedsPlain(v, run({ assume: { "combo-queue": "free" } }))).toBe(false);
    expect(variantReach(v, run(), { read: new Map() })).toEqual({ which: order, takesPlain: false, lines: [] });
  });

  it("restricts to --only-decided's logs, measuring one whose plain answer predates ORDER's count", () => {
    const v = variant({ sets: ["x.ts:A=1"] });
    const r0 = run({ onlyDecided: ["TAILKEPT:rounds"] });
    expect(variantNeedsPlain(v, r0)).toBe(true);
    const details = new Map([["pending/zmdlogs-aaaa.json", { "TAILKEPT:rounds": 1 }], ["pending/zmdlogs-bbbb.json", {}], ["holdout/zmdlogs-cccc.json", {}], ["zmdlogs-dddd.json", {}]]);
    expect(variantReach(v, r0, { details }).which).toEqual(["pending/zmdlogs-aaaa.json"]);
    const extras = new Map<string, readonly string[] | null>([["pending/zmdlogs-aaaa.json", ["orderMeets"]], ["pending/zmdlogs-bbbb.json", null], ["holdout/zmdlogs-cccc.json", ["orderMeets"]], ["zmdlogs-dddd.json", ["orderMeets"]]]);
    const r = variantReach(v, run({ onlyDecided: ["ORDER:meets"] }), { details, decisions: new Map(), extras });
    expect(r.which).toEqual(["pending/zmdlogs-bbbb.json"]);
    expect(r.lines[0]).toMatch(/^--only-decided ORDER:meets: measured on the 1 of 4 log\(s\) whose plain run has such a decision line \(the 1 without a record/);
  });

  it("measures --logs-moved-by's development logs and every hold-out", () => {
    const v = variant({ patch: "code.diff" });
    const r = variantReach(v, run({ movedLogs: "zmdlogs-dddd.json" }), {});
    expect(r.which).toEqual(["holdout/zmdlogs-cccc.json", "zmdlogs-dddd.json"]);
    expect(r.lines).toEqual(["--logs-moved-by: measured on the 1 development log(s) whose view output the patch moved and on every hold-out (1, counted only), the other 2 the plain tree's"]);
  });

  it("takes a kit-only --base run's reached logs when no --variant is named", () => {
    const r = variantReach(variant({ text: "" }), run({ kitWhich: ["zmdlogs-dddd.json"], variantsNamed: false }), undefined);
    expect(r).toEqual({ which: ["zmdlogs-dddd.json"], takesPlain: false, lines: [] });
  });

  it("names no hold-out in its lines", () => {
    const all = [variantReach(variant({ patch: "kit.diff" }), run(), {}), variantReach(variant({ patch: "code.diff" }), run({ movedLogs: "zmdlogs-dddd.json" }), {})].flatMap((r) => r.lines);
    for (const l of all) expect(l).not.toContain("cccc");
  });
});
