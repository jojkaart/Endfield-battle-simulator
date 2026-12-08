// The log check's kit-buff replay (tests/buffreplay.test.ts), where the listing and the replay part: kit buffs the
// replay can't judge, Liino's beats, Rossi's crits the log leaves out, a buff listed past the replay's expiry, and
// instance buffs read as clocks. Split from tests/buffreplay-fixtures.test.ts in round 56 (the round-54-tools report
// point 2: that file took 158 s alone). Round 65 (the suites' time, 42 s in premerge): Liino's beats (a7a7) and Rossi's
// crits (489c) are tests/buffreplay-listing-crits.test.ts.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { checkLog, logBuffReplay, loggedLaneEnds, readLogFixture } from "@efsim/cli";
import { placeHits } from "../packages/logs/src/logcasts.ts";

const data = loadGameData();

describe("kit buffs the replay can't judge, where the log records none of their operator's buffs", () => {
  it("are the engine's: 1d91 never lists Liino's buffs, so her lance's ATK layers (on her heals' targets) stay in; 1cd1 lists them", () => {
    const key = "chr_0035_liino:wpn_lance_0014.atk";
    const unjudged = (f: string) => logBuffReplay(data, readLogFixture(new URL(`../fixtures/pending/zmdlogs-${f}.json`, import.meta.url).pathname)).replay.unjudgedKitBuffs.has(key);
    expect(unjudged("1d9198480e75")).toBe(false);
    expect(unjudged("1cd1657bc305")).toBe(true);
  });

  it("include a buff only a chance path's hit applies: ad7f, Alesh's P3 ATK after a Rare Fin the replay rolled; Arcane's hits under it match", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-ad7f5ee2c91c.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx);
    expect(r.replay.unjudgedKitBuffs.get("chr_0024_deepfin:p3_atk")).toMatch(/rare_fin: a chance/);
    const arcane = checkLog(data, fx, { replay: r }).filter((v) => v.hit.operator === "chr_0032_lizhiyan" && v.hit.t >= 14798 && v.hit.t <= 22984);
    expect(arcane.length).toBeGreaterThanOrEqual(30);
    expect(arcane.every((v) => v.kind === "match")).toBe(true);
  });
});

describe("b6aa15281db4: a buff the log lists past the replay's expiry (engine assumption hidden-holds)", () => {
  const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-b6aa15281db4.json", import.meta.url).pathname);
  const placement = placeHits(data, fx);
  const end = (reading: string) => logBuffReplay(data, fx, placement, { assume: { "hidden-holds": reading } }).replay.kitWindows("chr_0011_seraph:cryo_fragility", "chr_0036_jsspsi").find((w) => Math.abs(w.start - 28200) < 100)?.end;

  it("runs on to its last listed hit (43.78 s), not past the first hit without it (43.88 s), held by the stops between (log)", () => {
    // The run from 28.21 s: listed to 43.78 s on four operators' hits, the next hit without it at 43.88 s; the replay's own
    // expiry 39.67 s (39.77 s before Arcane's combo at 37.27 s held the world only to its reset, 9 frames: engine
    // assumption combo-reset). Kept a step at a time, Last Rite's ultimate stop at 40.9 s doesn't hold it past the log's end.
    const log = end("log") as number;
    expect(log).toBeGreaterThan(43780);
    expect(log).toBeLessThan(43880);
    expect(Math.abs((end("none") as number) - 39667)).toBeLessThan(40);
  });

  it("places the fight's hidden holds outside the Stagger, and keeps the log's end on top of them (placed)", () => {
    const r = logBuffReplay(data, fx, placement, { assume: { "hidden-holds": "placed" } }).replay;
    const h = r.hiddenHolds;
    expect(h?.total).toBeGreaterThan(500);
    expect(h?.holds.filter((x) => r.staggerSpans.some((s) => x.frame >= s.start && x.frame < s.end))).toEqual([]);
    // Held to the stops past its expiry in world time (holds.ts bounds), the placed holds don't carry it past the log's end.
    const placed = end("placed") as number;
    expect(placed).toBeGreaterThan(43780);
    expect(placed).toBeLessThan(43880);
    // The holds alone hold it past the replay's own expiry.
    expect(end("holds") as number).toBeGreaterThan(40000);
  });
});

describe("4360447193ac: Gilberta's Vulnerable stacks past 20 s on a tower boss (2026-11-23)", () => {
  const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-4360447193ac.json", import.meta.url).pathname);

  it("takes runs listed side by side as two instances, not a refresh (loggedLaneEnds)", () => {
    const runs = loggedLaneEnds(fx).runs.get("buff_wpn_funnel_0008_magic_damage_taken_up|chr_0004_pelica") ?? [];
    // Perlica's Arts DMG Taken from 92.24 s is listed beside the one from 104.92 s until 108.27 s.
    expect(runs.find((r) => r.since === 92241)?.refreshed).toBe(false);
  });

  it("reads her 116.0 s ultimate's Susceptibility as listed (0.39, 3 stacks): the hold Perlica's run places keeps the stacks", () => {
    // Perlica's run from 92.24 s, 0.74 s late, places a hold that keeps the 90.87 s stacks to the 113.40 s Lift.
    // Avywenna's ultimate at 117.98 s under it was a mismatch at 0.33.
    const v = checkLog(data, fx).find((x) => x.hit.t === 117977 && x.hit.event === "chr_0012_avywen_ultimate_skill");
    expect(v?.kind === "match" ? v.class : v?.kind).toBe("plain");
  });
});

describe("5082ceaffad1: an instance buff's run with no reapplication inside it is a clock, however late (2026-11-23)", () => {
  const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-5082ceaffad1.json", import.meta.url).pathname);

  it("holds Xaihi's weapon team ATK from 27.37 s (her last instance) to Arcane's 50.51 s hits, as the log lists it", () => {
    // Listed on Arcane and Yvonne to 51.1 s, 1.67 s of world time past the replay's expiry (49.43 s): over
    // INSTANCE_LATE_MS, but nothing reapplies it inside the run, so no refresh in place explains it (buffreplay.ts
    // runBounds). Arcane's laser and attack 2 there were ×1.18.
    const v = checkLog(data, fx).filter((x) => x.hit.t === 50506 && x.hit.operator === "chr_0032_lizhiyan");
    expect(v.length).toBe(2);
    expect(v.map((x) => (x.kind === "match" ? x.class : x.kind))).toEqual(["plain", "plain"]);
  });
});
