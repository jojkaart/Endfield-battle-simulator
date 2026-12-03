// Round 25: `zmdlogs landings` (packages/logs landingoffsets.ts: the replay's landings against their logged hits by
// kind and per firing), `zmdlogs counterfactuals` (buildoffsets.ts counterfactualTally) and the subcommand modules'
// option merge (packages/cli/src/commands/zmdlogs/subcommand.ts).
import { describe, expect, it } from "vitest";
import { counterfactualTally, landingFiringLines, landingOffsetLines, landingRows, type HitRecord } from "@efsim/logs";
import { sharedOptions, subcommand } from "../packages/cli/src/commands/zmdlogs/subcommand.ts";

const data = { operators: { op_a: { name: "A" } } } as never;

/** A record with a landing (the fields the views read). */
function record(t: number, frame: number, more: { ref?: string; fired?: { trigger: string; frame: number; event: string }; cast?: number; hitId?: string } = {}): HitRecord {
  return {
    fixture: "f.json", t, operator: "op_a", event: "x", kind: "skill", value: 100, predicted: 100, logReading: 100,
    landing: { frame, operator: "op_a", skillId: "s", hitId: more.hitId ?? "h", ...(more.ref !== undefined ? { ref: more.ref } : {}), ...(more.fired ? { fired: more.fired } : {}), ...(more.cast !== undefined ? { cast: more.cast } : {}) },
  } as unknown as HitRecord;
}

describe("the landings view", () => {
  const fired = (frame: number) => ({ trigger: "laser", frame, event: "hit op_a ult" });
  // 1000 ms is frame 30: landings at 31, 32 and 30; one pinned at 60 (2000 ms); two logged hits share 3000 ms.
  const rows = landingRows("f", [record(1000, 31, { fired: fired(18) }), record(1100, 35, { fired: fired(18) }), record(2000, 60, { ref: "3" }), record(3000, 90, { cast: 0 }), record(3000, 91, { cast: 0 })]);

  it("tells pinned, trigger and cast landings apart, and counts a ms's batch", () => {
    expect(rows.map((r) => [r.kind, r.batch])).toEqual([["trigger", 1], ["trigger", 1], ["pinned", 1], ["cast", 2], ["cast", 2]]);
  });

  it("prints each group's offsets, pinned ones left out unless asked", () => {
    const text = landingOffsetLines(data, rows, { min: 1 }).join("\n");
    expect(text).toContain("1 pinned at their logged hit left out");
    expect(text).toContain("A trigger s/h [laser]: 2, 0% at the logged frame");
    expect(text).toMatch(/all {4}\+1:1 \+2:1/);
    expect(text).toMatch(/A cast s\/h: 2, 50% at the logged frame\n {2}all {4}±0:1 \+1:1\n {2}alone {2}– \(0\)/);
    expect(landingOffsetLines(data, rows, { min: 1, kinds: ["pinned"] }).join("\n")).toContain("A pinned s/h: 1, 100% at the logged frame");
  });

  it("lists a trigger's firings from the firing's frame, with the pinned members of its series", () => {
    const series = landingRows("f", [record(1000, 31, { fired: fired(18) }), record(1100, 35, { fired: fired(18) }), record(700, 22, { ref: "1" })]);
    const text = landingFiringLines(data, series, /laser/).join("\n");
    expect(text).toContain("f laser 18 (A): replay 13 17 | logged 12.0 15.0 | p 4 (3.0) | hit op_a ult");
    expect(landingFiringLines(data, series, /nothing/)[0]).toMatch(/No landing of a trigger/);
  });
});

describe("the counterfactual tally", () => {
  it("counts per counterfactual the off hits it puts on their logged value, in a window", () => {
    const hit = (t: number, value: number, cf: { what: string; kind: string; reading: number }[]) => ({ t, operator: "op_a", kind: "skill", value, predicted: 100, logReading: null, counterfactuals: cf }) as unknown as HitRecord;
    const records = [hit(1000, 110, [{ what: "a:b", kind: "engine", reading: 110 }]), hit(2000, 110, [{ what: "a:b", kind: "engine", reading: 110.2 }, { what: "c:d", kind: "values", reading: 90 }]), hit(3000, 100, []), hit(9000, 110, [{ what: "a:b", kind: "engine", reading: 110 }])];
    const t = counterfactualTally(records, { from: 0, to: 5000 });
    expect([t.total, t.off]).toEqual([3, 2]);
    expect(t.counts).toEqual([{ what: "engine: a:b", hits: 2, operators: ["op_a"] }]);
  });
});

describe("zmdlogs subcommand modules' options", () => {
  const sub = (name: string, options: Record<string, { type: "string" | "boolean" }>) => subcommand({ name, replaying: false, usage: "", options, run: () => "" });

  it("checks a subcommand's options against the shared ones: the same declaration allowed, another refused", () => {
    expect(sharedOptions({ from: { type: "string" } }, [sub("a", { from: { type: "string" }, firings: { type: "string" } })])).toEqual({ from: { type: "string" } });
    expect(() => sharedOptions({ from: { type: "string" } }, [sub("a", { from: { type: "boolean" } })])).toThrow(/zmdlogs a: option --from is declared unlike zmdlogs's shared one/);
    // Round 35 (the backlog-after-round-34 point 1): two views' options of one name may differ, each parsed with its own.
    expect(sharedOptions({}, [sub("a", { x: { type: "string" } }), sub("b", { x: { type: "boolean" } })])).toEqual({});
  });
});
