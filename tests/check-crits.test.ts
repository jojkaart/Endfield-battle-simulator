// The crit readings' words. Engine assumption check-crits' two cases on d572 (a whole replay each, about 45 s alone)
// are tests/slow/check-crits-cases.test.ts since round 57 (the suites' time).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { critReading, devFixtures, loggedCritWords, type logBuffReplay } from "@efsim/logs";

const data = loadGameData();

// Round 30 (the round-31 Tangtang report point 2): in 94e2, without crit flags, a LAND line's value read ×1.5 below its
// logged one; the line names the crit reading the value is.
describe("a LAND line's other crit reading (views.ts critReading)", () => {
  const f94 = (devFixtures({ ids: ["94e2"] })[0] as { fx: Parameters<typeof logBuffReplay>[1] }).fx;
  const of = critReading(data, f94);
  it("names the crit reading of a logged value ×1.50 the replay's non-crit landing", () => {
    expect(of({ operator: "chr_0026_lastrite", damage: 100104, loggedCrit: null }, { t: 33910, value: 150157 })).toMatch(/the logged value is its crit reading \(×1\.50 the replay's, the operator's crit damage ×1\.50\)/);
    expect(of({ operator: "chr_0026_lastrite", damage: 150157, loggedCrit: true }, { t: 33910, value: 100104 })).toMatch(/its non-crit reading/);
  });
  // Round 31 (round 30's own report point 2): LandedHit.loggedCrit's null isn't the log's "no".
  it("names loggedCrit's three values, null as the replay's own crit", () => {
    expect([true, false].map((loggedCrit) => loggedCritWords({ loggedCrit }))).toEqual(["yes", "no"]);
    expect(loggedCritWords({ loggedCrit: null, crit: true })).toBe("unknown (the replay's: crit)");
    expect(loggedCritWords({ loggedCrit: null })).toBe("unknown (the replay's: no crit)");
    expect(loggedCritWords({})).toBe("");
    expect(of({ operator: "chr_0026_lastrite", damage: 150157, loggedCrit: null, crit: true }, { t: 33910, value: 100104 })).toMatch(/its non-crit reading/);
  });
  it("says nothing where the value is the landing's own", () => {
    expect(of({ operator: "chr_0026_lastrite", damage: 100104, loggedCrit: null }, { t: 33910, value: 100500 })).toBe("");
  });
});
