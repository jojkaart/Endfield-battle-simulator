// zmdlogs away (packages/logs/src/awayview.ts; round 17, the away-statuses report point 1): per away stretch, the hold
// placement's clocks listed on both sides of it, the hold placed inside it, each operator's basic step across it and
// a verdict, on the logs that decided engine assumption pause-holds.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { awayEventsView, awayStretches, awayView, devFixtures, stretchedCasts, stretchedCastsView } from "@efsim/logs";

const data = loadGameData();

describe("zmdlogs away", () => {
  it("reads 4d60's 27.38–37.00 s stretch as a pause: every clock across it asks most of its length, 8.4 s held there, Arcane's string goes on", () => {
    const [d] = devFixtures({ ids: ["4d60"] });
    const [first, second] = awayStretches(data, (d as { fx: Parameters<typeof awayStretches>[1] }).fx);
    expect([first?.from, first?.to]).toEqual([27376, 36998]);
    expect(first?.verdict).toBe("pause");
    expect(first?.clocks.length).toBeGreaterThanOrEqual(5);
    expect(first?.held).toBeGreaterThan(8000);
    expect(first?.basics.find((b) => b.operator === "chr_0032_lizhiyan")).toMatchObject({ before: { event: "chr_0032_lizhiyan_attack2" }, after: { event: "chr_0032_lizhiyan_attack3" } });
    expect(second?.verdict).toBe("pause");
  });

  it("reads a Si phase as no clock and nothing held, and counts the verdicts", () => {
    const text = awayView(data, devFixtures({ ids: ["d774"] }));
    expect(text).toMatch(/^d774 eny_0134_jsspsi away 30\.63–54\.59 \(23\.96 s\): no clock; held inside it 0\.00 s$/m);
    // The second stretch (124.50–137.78 s) has Liino's Medicant layers on Perlica spanning it since round 61 (the
    // replay's layers from the listing, kit assumption liino-soundwave-reach), asking nothing: a phase either way.
    expect(text.split("\n").at(-1)).toBe("2 away stretch(es) in 1 log(s): 1 runs on, 1 no clock");
  });

  // Round 48 (the round-47-stage-resources report point 1): the cast events the log records inside a stretch (4a64's
  // Si presses inside the boss's cutscene, the first +0.45 s and +4.18 s from its start).
  it("lists the cast events inside each stretch with their offsets (--events)", () => {
    const text = awayEventsView(data, devFixtures({ ids: ["4a64"] }));
    expect(text).toMatch(/^4a64 29\.15–51\.31 \(22\.16 s\): last hit before Rossi ultimate_skill at 29\.15; first after Arcane attack1 at 51\.31; 2 cast event\(s\) inside:$/m);
    expect(text).toMatch(/^ {2}33\.33 \(\+4\.18, −17\.98\) Si normal_skill$/m);
  });
});

// Round 28 (the hover report point 2): a pause shorter than an away stretch, from the casts stretched over it.
describe("zmdlogs away --casts", () => {
  it("finds 2ca3's Kay ultimate stretched by 3.64 s over 3.96 s without a hit (the fixture's pause)", () => {
    const [d] = devFixtures({ ids: ["2ca3"] });
    if (!d) throw new Error("2ca3 is a development log");
    const kay = stretchedCasts(data, d.fx).filter((r) => !r.basic);
    expect(kay.map((r) => [r.skillId.replace(/^chr_\d+_[a-z]+_/, ""), r.from, r.to, r.extra.toFixed(2), r.longestGap.toFixed(2)])).toEqual([["ultimate_skill", 18943, 23406, "3.64", "3.96"]]);
    expect(stretchedCastsView(data, [d])).toContain("(the fixture's pauses: 19.00 s for 3.64 s)");
    expect(kay[0]?.restartAt).toBeUndefined();
  });

  // Round 29 (the own-buff holds report point 4): 8056's stretched basic pairs at 62–68 s each fit a new cast.
  it("names a basic pair whose second landing fits a new cast of the same skill", () => {
    const [d] = devFixtures({ ids: ["8056"] });
    if (!d) throw new Error("8056 is a development log");
    const basics = stretchedCasts(data, d.fx).filter((r) => r.basic && r.longestGap >= 2);
    expect(basics.map((r) => [r.from, r.restartAt])).toEqual([[62550, 66590], [63957, 68170]].map(([a, b]) => [expect.closeTo(a as number, -2), expect.closeTo(b as number, -2)]));
    expect(stretchedCastsView(data, [d])).toContain("; or a new cast from 66.59 (the second landing fits its frames)");
  });
});
