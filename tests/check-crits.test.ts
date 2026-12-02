// Engine assumption check-crits (2026-11-26, low plain low mismatch round): where the log leaves a hit's crit out, the
// check's primary reading takes the crit the replay read from the log (replaycrits.ts; BuffReplay.critSource), and
// the other crit reading is the assumption. d572's Rossi ultimate stab at 59.10 s (14,670, crit not logged; a Seething
// Blood extra at its ms shows the crit) is plain under `replay`, an assumed `crit` under `none`.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { checkLog, critReading, devFixtures, engineHits, logBuffReplay, loggedCritWords } from "@efsim/logs";

const data = loadGameData();
const ROSSI = "chr_0028_wulfa";
const fx = (devFixtures({ ids: ["d572"] })[0] as { fx: Parameters<typeof logBuffReplay>[1] }).fx;

const verdictAt = (assume: Record<string, string>) => {
  const replay = logBuffReplay(data, fx, undefined, { assume });
  const verdicts = checkLog(data, fx, { replay, engineHits: engineHits(data, fx, replay) });
  const v = verdicts.find((x) => x.hit.operator === ROSSI && x.hit.t === 59104 && x.hit.event === `${ROSSI}_ultimate_skill` && x.hit.value === 14670);
  return { v, source: v ? replay.replay.critSource(v.hit) : undefined };
};

describe("check-crits", () => {
  it("reads the replay's crit as plain under `replay`", () => {
    const { v, source } = verdictAt({});
    expect(source).toBe("shown");
    expect(v?.kind === "match" ? v.class : v?.kind).toBe("plain");
  });
  it("assumes the crit under `none`", () => {
    const { v } = verdictAt({ "check-crits": "none" });
    expect(v?.kind === "match" ? [v.class, v.assumptions.map((a) => a.kind)] : v?.kind).toEqual(["assumed", ["crit"]]);
  });
});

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
