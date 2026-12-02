// `zmdlogs groups --runs` (round 27, the Typhoeus ranking report point 1: packages/logs/src/runsview.ts) and the
// records views' --kind check (point 3), on synthetic hit records.
import { describe, expect, it } from "vitest";
import { filterRecords, hitRuns, runClasses, runsView, type HitRecord } from "@efsim/logs";

const rec = (fixture: string, t: number, cls: HitRecord["class"], value: number, predicted: number | null, extra: Partial<HitRecord> = {}): HitRecord =>
  ({ fixture, t, operator: "chr_a", event: "chr_a_attack1", kind: "skill", value, crit: false, verdict: cls === "mismatch" ? "mismatch" : "match", class: cls, predicted, error: null, listed: [], ...extra }) as HitRecord;

describe("groups --runs (runsview.ts)", () => {
  const records = [
    rec("f1", 1000, "fallback", 1100, 1000),
    rec("f1", 2500, "mismatch", 1300, 1000, { differences: [{ what: "chr_b:buff", kind: "log" } as never] }),
    rec("f1", 9000, "assumed", 1010, 1000),
    rec("f1", 9500, "plain", 1000, 1000),
    rec("f2", 500, "unquantified", 2000, null, { verdictReading: 1000 }),
    rec("f2", 600, "fallback", 1000, 1000, { operator: "chr_b" }),
  ];

  it("cuts one log's hits into runs by the 2 s gap, the largest |error| first, plain and other operators left out", () => {
    const runs = hitRuns(records, "chr_a");
    expect(runs.map((r) => [r.fixture, r.from, r.to, r.hits.length, Math.round(r.error)])).toEqual([
      ["f2", 500, 500, 1, 1000],
      ["f1", 1000, 2500, 2, 400],
      ["f1", 9000, 9000, 1, 10],
    ]);
    expect(runs[1]?.classes).toEqual({ fallback: 1, mismatch: 1 });
    expect(runs[1]?.ratio).toBeCloseTo(1.2, 6);
    expect(runs[1]?.differences).toEqual([["chr_b:buff (log only)", 1]]);
    expect(hitRuns(records, "chr_a", ["mismatch"]).map((r) => r.hits.length)).toEqual([1]);
  });

  it("prints the shares and refuses an unknown class", () => {
    const text = runsView(hitRuns(records, "chr_a"), "chr_a", { name: "Alpha", allHits: 5 });
    expect(text).toMatch(/^Alpha: 4 hits of mismatch, fallback, assumed, unquantified \(of 5\) in 3 runs/);
    expect(text).toMatch(/f2 +0\.50–0\.50 +1 {2}unquantified 1 +2\.000 +1000 +70\.9%/);
    expect(() => runClasses("mismatch,bogus")).toThrow(/--classes bogus: a verdict class is one of/);
    expect(runClasses("plain,mismatch")).toEqual(["plain", "mismatch"]);
  });

  // Round 31 (the round-32-kay report point 1): a killing blow is logged at the HP left; its uncapped value is compared.
  it("ranks a capped killing blow by its uncapped value and marks it", () => {
    const kill = rec("f3", 100, "unquantified", 80_554, 317_702, { graded: { logged: 341_781, predicted: 317_702, error: 0.0758 } });
    const [run] = hitRuns([kill], "chr_a");
    expect(Math.round(run?.error ?? 0)).toBe(341_781 - 317_702);
    expect(run?.ratio).toBeCloseTo(341_781 / 317_702, 6);
    expect(run?.capped).toEqual([{ logged: 80_554, uncapped: 341_781 }]);
    expect(runsView([run as never], "chr_a")).toContain("kill, capped: logged 80554, uncapped 341781");
  });
});

describe("a records view's --kind (round 27, the Typhoeus ranking report point 3)", () => {
  it("is a hit kind, another word refused rather than filtering to nothing", () => {
    expect(filterRecords([rec("f", 0, "plain", 1, 1)], { kind: "skill" }).length).toBe(1);
    expect(() => filterRecords([], { kind: "MISSED" })).toThrow(/--kind MISSED: a hit's kind is one of skill, burst/);
  });
});
