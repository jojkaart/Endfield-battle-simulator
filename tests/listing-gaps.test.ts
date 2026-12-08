// Round 32 (the round-33-arcane report points 1–3, the round-33-typhoeus report point 2): views that tell the export's
// listing from the game's state. A buff's ENDS DIFFER line read by damage (kitlanes.ts), where a log's listing thins
// out (listinggaps.ts), and a cast's landings against the operator's previous cast (gapsview.ts).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { withCurveReading } from "@efsim/engine";
import { breakHitLines, breakHits, castGaps, composeCheck, damageSidesRecord, devFixtures, errorShape, fixtureData, kitLanesView, listingGapLines, listingGaps, loggedBreakMs, spanDamage, spanDamageWords, type DamageSidesRecord, type HitRecord, type LogHit } from "@efsim/logs";

const data = loadGameData();
const INT_ARTS = "chr_0032_lizhiyan:wpn_funnel_0016.int_arts";

describe("a lane's disputed span by damage (kitlanes.ts)", () => {
  it("counts the sides and words them by the span's kind", () => {
    const hit = (t: number) => ({ t }) as LogHit;
    const d = spanDamage([hit(1), hit(2), hit(3)], (h) => (h.t === 2 ? null : { hit: h, on: h.t === 1, withIt: 10, without: 8 }));
    expect(d).toEqual({ on: 1, off: 1, lastOn: 1, firstOff: 3 });
    expect(spanDamageWords({ on: 5, off: 0, lastOn: 9, firstOff: null }, "past")).toMatch(/5 on, 0 off: on in the game, the export stopped listing it/);
    expect(spanDamageWords({ on: 0, off: 2, lastOn: null, firstOff: 4 }, "past")).toMatch(/off in the game: the replay keeps it too long/);
    expect(spanDamageWords({ on: 0, off: 0, lastOn: null, firstOff: null }, "early")).toMatch(/no hit of the holder decides it/);
  });

  // d7fb lists Solemn Phalanx's INT Arts buff to 36.63 s; the replay keeps it to 62.23 s, and the damage has it on.
  it("reads d7fb's Solemn Phalanx INT buff as on past the log's listing (kit-lanes)", () => {
    const text = kitLanesView(data, devFixtures({ ids: ["d7fb"] }), [INT_ARTS]);
    expect(text).toMatch(/^chr_0032_lizhiyan:wpn_funnel_0016\.int_arts at Arcane: 1 fight\(s\); 1 paired, 0 log only, 0 replay only; 1 pair\(s\) whose ends differ, by damage over their spans 1 on, 0 off/m);
    expect(text).toMatch(/ENDS DIFFER: the replay keeps it [\d.]+ s past the log's next hit without it; damage over that span: [1-9]\d* on, 0 off: on in the game/);
    // Round 66 (the backlog-after-round-64 point 2): from measure's kept damage sides (through JSON, as the worker's
    // answer), the same lines and no replay.
    const d = devFixtures({ ids: ["d7fb"] })[0] as ReturnType<typeof devFixtures>[number];
    const record = JSON.parse(JSON.stringify(damageSidesRecord(withCurveReading(fixtureData(data, d.fx), {}), d.fx, composeCheck(data, d.fx).replay))) as DamageSidesRecord;
    let replayed = 0;
    expect(kitLanesView(data, [d], [INT_ARTS], { verbose: true, kept: () => record, progress: () => replayed++ })).toBe(kitLanesView(data, [d], [INT_ARTS], { verbose: true }));
    expect(replayed).toBe(0);
  });
});

describe("where a listing thins out (listinggaps.ts)", () => {
  const rec = (t: number, value: number, predicted: number, cf: number, what = "a:x"): Pick<HitRecord, "t" | "operator" | "value" | "predicted" | "differences" | "counterfactuals"> => ({
    t,
    operator: "a",
    value,
    predicted,
    differences: [{ what, kind: "engine", engine: [], log: [] }],
    counterfactuals: [{ what, kind: "engine", reading: cf }],
  });

  it("reads an engine-only kit buff on where only the primary fits, off where only its removal does", () => {
    const gaps = listingGaps([rec(1000, 120, 120, 100), rec(2000, 100, 120, 100), rec(3000, 110, 120, 100), rec(4000, 100, 100, 100)]);
    expect(gaps.map((g) => g.side)).toEqual(["on", "off", "undecided", "undecided"]);
    // Stagger and Link differences are no kit buffs; --what narrows.
    expect(listingGaps([rec(1000, 120, 120, 100, "Stagger")])).toEqual([]);
    expect(listingGaps([rec(1000, 120, 120, 100, "a:x"), rec(1000, 120, 120, 100, "b:y")], /^b:/).map((g) => g.what)).toEqual(["b:y"]);
  });

  it("names the stretches where on outnumbers off", () => {
    const gaps = listingGaps([rec(1000, 100, 100, 90), rec(25_000, 100, 100, 90), rec(31_000, 100, 100, 90), rec(45_000, 90, 100, 90)]);
    const [head, top] = listingGapLines("x", gaps, { stretches: true });
    expect(head).toBe("x: 4 engine-only kit buff(s) at hits: by damage 3 on (listing gaps), 1 off (the replay's), 0 undecided; on outnumbers off in 0–10 s, 20–40 s (the export's listing thins there)");
    expect(top).toBe("  most often on by damage: a:x 3 on, 1 off");
  });
});

describe("a cast's landings against the previous cast (gapsview.ts)", () => {
  // Round 33: Typhoeus's 5th shot's burst is constant from the 4th shot (1.47–1.63 s), not from its own arrow.
  it("lays fc63's 5th-shot bursts at ~1.5 s from the previous shot", () => {
    const [fc63] = devFixtures({ ids: ["fc63"] });
    const rows = castGaps(data, fc63 as NonNullable<typeof fc63>, "chr_0034_typhoea").filter((r) => /^floating_attack5 buff_common_natural/.test(r.key));
    expect(rows.length).toBeGreaterThan(0);
    const prev = rows.map((r) => r.fromPrevious as number).sort((a, b) => a - b);
    expect(prev[Math.floor(prev.length / 2)]).toBeGreaterThan(1400);
    expect(prev[Math.floor(prev.length / 2)]).toBeLessThan(1700);
  });
});

// Round 32 (the round-33-stages report point 2): the hits at a break's ms, as scripts/probes/stages/break-ms-hits.ts read them.
describe("the hits at a Stagger break (breakhits.ts, hits --at-breaks)", () => {
  const hit = (t: number, bar?: number) => ({ t, operator: "a", event: "e", value: t, ...(bar !== undefined ? { poise: { dealt: 1, bar } } : {}) }) as unknown as LogHit;
  it("finds a break where a bar of 0 follows one above 0, and the records at its ms and after", () => {
    const fx = { hits: [hit(100, 20), hit(200, 0), hit(250), hit(300, 0), hit(900, 5), hit(1000, 0)] };
    expect(loggedBreakMs(fx)).toEqual([200, 1000]);
    const rec = (t: number, error: number) => ({ fixture: "f", t, operator: "a", event: "e", value: t, class: "plain", error }) as unknown as HitRecord;
    const rows = breakHits(fx, [rec(200, -0.2308), rec(250, 0), rec(1000, 0.3)], 100).map((b) => ({ ...b, short: "f" }));
    expect(rows.map((r) => [r.at, r.after, r.bar])).toEqual([[200, 0, true], [200, 50, false], [1000, 0, true]]);
    expect(breakHitLines(rows, 100, []).slice(-2)).toEqual([
      "at the break's ms: 2 hit(s) in 1 log(s); by class plain 2; by error shape ×1/1.3 1, ×1.3 1; by listed bar bar 2",
      "within 100 ms after it: 1 hit(s) in 1 log(s); by class plain 1; by error shape fits 1; by listed bar no bar 1",
    ]);
    expect([errorShape(null), errorShape(0.001), errorShape(0.05)]).toEqual(["-", "fits", "other"]);
  });
});
