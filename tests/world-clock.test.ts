// A replay's clock as time stops (round 22, the barrage-array report point 1): replayclock.ts turns the timeline's
// applied slow-downs and the hidden holds into the log tools' TimeStops (an operator's own left in on request, a hold
// added to any stop), holds.ts tickChains is the one chain rule, and `zmdlogs worldtime --series` reads both: fc63's
// Barrage Array across Typhoeus's own ultimate fits its period only with her stop out.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { devFixtures, heldWorldMs, holdsMs, logBuffReplay, placeHits, replayClockStops, seriesClockView, tickChains, worldClockLines, worldFramesBetween, type BuffReplay, type LogFixture } from "@efsim/logs";

const data = loadGameData();
const stops: BuffReplay["appliedStops"] = [
  { start: 30, scales: new Array<number>(30).fill(0), operator: "chr_a", ultimate: true },
  { start: 90, scales: new Array<number>(15).fill(0.1), operator: null, ultimate: false },
];

describe("replayclock.ts", () => {
  it("turns applied slow-downs into TimeStops, an operator's own left in on request", () => {
    const all = replayClockStops({ appliedStops: stops });
    expect(all.map((s) => [s.start, s.operator, s.kind])).toEqual([[30, "chr_a", "ultimate"], [90, "", null]]);
    expect(replayClockStops({ appliedStops: stops }, { without: "chr_a" }).map((s) => s.start)).toEqual([90]);
  });

  it("adds a hidden hold to a stop running then (holdWorld shifts every world clock)", () => {
    const holds = [{ frame: 40, frames: 3 }, { frame: 200, frames: 6 }];
    expect(holdsMs(holds, 0, 4000)).toBe(100);
    const all = replayClockStops({ appliedStops: stops });
    // 0–4 s: 1 s at scale 0, 0.5 s at 0.1 (0.45 s held), and the 3-frame hold inside the first stop counted in full.
    expect(heldWorldMs(0, 4000, all)).toBeCloseTo(4000 - 1000 - 450, 6);
    expect(heldWorldMs(0, 4000, all, holds)).toBeCloseTo(4000 - 1000 - 450 - 100, 6);
  });

  // Round 58 (the round-57-combo-windows report point 2): the world frames between two replay frames, from every
  // slow-down the run applied, overlapping ones at the lowest scale, an operator's own left out on request.
  it("worldFramesBetween: the world frames between two replay frames, overlaps at the lowest scale", () => {
    const applied: BuffReplay["appliedStops"] = [...stops, { start: 95, scales: new Array<number>(10).fill(0.5), operator: "chr_b", ultimate: false }];
    expect(worldFramesBetween({ appliedStops: applied }, 0, 30)).toBe(30);
    expect(worldFramesBetween({ appliedStops: applied }, 25, 65)).toBe(5 + 5);
    // 90–95 at 0.1, 95–105 at 0.1 under the 0.5 one, then 105–110 free.
    expect(worldFramesBetween({ appliedStops: applied }, 90, 110)).toBeCloseTo(15 * 0.1 + 5, 9);
    expect(worldFramesBetween({ appliedStops: applied }, 25, 65, { without: "chr_a" })).toBe(40);
    expect(worldFramesBetween({ appliedStops: applied }, 50, 50)).toBe(0);
  });
});

describe("holds.ts tickChains", () => {
  const hit = (t: number, event = "buff_common_burning_status") => ({ t, event, operator: "chr_a" }) as LogFixture["hits"][number];
  it("chains ticks a period apart, splits past the gap, and takes another series at a given period", () => {
    const fx = { hits: [hit(1000), hit(2000), hit(3010), hit(6000), hit(7000), hit(500, "x_tick"), hit(750, "x_tick")] };
    const [burn] = tickChains(fx);
    expect(burn?.chains).toEqual([[1000, 2000, 3010], [6000, 7000]]);
    expect(tickChains(fx, { gap: 2500 })[0]?.chains).toEqual([[1000, 2000, 3010, 6000, 7000]]);
    expect(tickChains(fx, { split: (a, b) => a < 2500 && b > 2500 })[0]?.chains).toEqual([[1000, 2000], [3010], [6000, 7000]]);
    expect(tickChains(fx, { periods: { x_tick: 250 } }).map((x) => [x.event, x.chains])).toEqual([["x_tick", [[500, 750]]]]);
  });
});

describe("zmdlogs worldtime with the replay's clock (fc63)", () => {
  const [d] = devFixtures({ ids: ["fc63"] });
  const fx = (d as NonNullable<typeof d>).fx;
  const placement = placeHits(data, fx);
  const { replay } = logBuffReplay(data, fx, placement);
  const typhoeus = "chr_0034_typhoea";

  it("--series: the array across her own ultimate fits its period with her stop out, not with it left in", () => {
    const text = seriesClockView(data, fx, replay, { event: /typhoea_combo_persistent/, gap: 3000 });
    const row = text.split("\n").find((l) => /^ +87\.\d\d–94\.\d\d +13 ticks/.test(l));
    expect(row).toBeDefined();
    const [w, own, held] = (/world ([\d.]+) \| ([\d.]+) \| ([\d.]+)/.exec(row as string) as RegExpExecArray).slice(1).map(Number) as [number, number, number];
    expect(own - w).toBeGreaterThan(1.5);
    // Round 38: under `window-reaction` press (the default) 0.52 s more hidden holds are placed (Lizhiyan's Corrosion
    // ramp 80.40–95.14 s, 6 replay steps against the log's 7, drops this series as a bound: the 84.13 s same-ms
    // order), held 4.19 → 4.26 s.
    expect(Math.abs(held - 4)).toBeLessThan(0.3);
    expect(() => seriesClockView(data, fx, replay, { event: /no_such_event/ })).toThrow(/no a tick series of holds\.ts HOLD_SERIES/);
  });

  it("--holds --without: a row per stop source, her own stop left in gives the log's span", () => {
    const lines = worldClockLines(data, 87900, 94300, [], replay, { without: typhoeus, holds: true });
    expect(lines[0]).toMatch(/every stop out \| Typhoeus's own left in \| every stop and the hidden holds out/);
    const applied = (lines[2] as string).split(": ")[1]?.split(" | ").map(Number) as number[];
    expect(applied[1]).toBeCloseTo(6.4, 1);
    expect((applied[0] as number) < (applied[1] as number) && (applied[2] as number) <= (applied[0] as number)).toBe(true);
  });

  // Round 58: worldFramesBetween agrees with the log tools' world time over the same span (her ultimate's stop inside),
  // where a sum over the fight's last state's slow-downs (a working list that dropped the ended ones) counts more.
  it("worldFramesBetween across her ultimate: the applied stops' world time, not the last state's list", () => {
    const [a, b] = [Math.round(87.9 * 30), Math.round(94.3 * 30)];
    const world = worldFramesBetween(replay, a, b);
    expect(world).toBeLessThan(b - a - 30);
    expect(world).toBeCloseTo((heldWorldMs((a * 1000) / 30, (b * 1000) / 30, replayClockStops(replay)) * 30) / 1000, 0);
    const last = replay.stateAt(Math.max(...replay.made.map((m) => m.frame)) + 300)?.slowdowns ?? [];
    let naive = 0;
    for (let g = a; g < b; g++) naive += Math.min(1, ...last.filter((x) => x.start <= g && g < x.start + x.scales.length).map((x) => x.scales[g - x.start] as number));
    expect(naive).toBeGreaterThan(world);
  });
});
