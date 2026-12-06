// What one replay records for the views (packages/logs/src/replayrecord.ts), its 4d60 cases: the holds placed without
// a cast event's stop, and a kit trigger's trace. Split from tests/replayrecord.test.ts in round 56 (the round-54-tools
// report point 2: the file took 147 s alone; its two longest cases are tests/slow/replayrecord-cases.test.ts).
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { holdsView, logBuffReplay, readLogFixture, replayView } from "@efsim/logs";
import { ROOT } from "./logverdicts.ts";

const data = loadGameData();

describe("the replay's record", () => {

  it("places the holds without the stop of a cast event read as a buff's tick (4d60: the Empyrean's end at 106.47 s)", () => {
    // Zhuang Fangyi's ultimate_skill event 30–35 s after her ultimate is her Empyrean's end (ticksLoggedAs), no cast:
    // with its 78 frames in the stop list, Arcane's Solemn Phalanx run 38.27 → 130.49 s allowed 2.6 s less hold.
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-4d60e7fe92c2.json"));
    const text = holdsView(data, fx, { verbose: true });
    const bound = /bound: run buff_wpn_funnel_0016_will_dmg\|chr_0032_lizhiyan on enemy 38267→\S+ ms over \d+: P\(130\.49\) − P\(38\.27\) in \[−∞, ([\d.]+)\] s/.exec(text);
    expect(Number(bound?.[1])).toBeGreaterThan(53);
    // A unit free over more than 3 s is flagged WIDE, counted on the second line (round 17, the away-statuses report point 3).
    const wide = text.split("\n").filter((l) => /^ {2}unit .*WIDE: the clocks don't pin it/.test(l));
    expect(text.split("\n")[1]).toBe(`  ${wide.length} unit(s) WIDE: free over more than 3.00 s, placed at their window's midpoint, not where a clock puts them`);
    for (const l of wide) {
      const m = /earliest ([\d.]+), latest ([\d.]+)/.exec(l);
      expect(Number(m?.[2]) - Number(m?.[1])).toBeGreaterThan(3);
    }
  });

  it("traces a kit trigger's firings and its ready frame's shifts, without changing the replay (--trace-trigger)", () => {
    // de6a: Chen Qianyu's Swordmancer (a CD timer, on the world's clock) fires at 8.30 s, ready 15 s later, then held
    // by the casts' stops and the placed hidden holds (backlog after round 11 point 11).
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-de6a94e9cf6b.json"));
    const plain = logBuffReplay(data, fx).replay;
    const traced = logBuffReplay(data, fx, undefined, { trace: ["trigger:chr_0005_chen:suit_phy01.proc"] }).replay;
    expect(traced.hits.map((h) => h.damage)).toEqual(plain.hits.map((h) => h.damage));
    const mine = traced.triggerTraces.filter((x) => x.key === "chr_0005_chen:suit_phy01.proc");
    const first = mine[0];
    expect(first?.from).toBeNull();
    expect(first && first.to.readyAt - first.frame).toBe(15 * 30);
    expect(mine.some((x) => x.from !== null && x.from.count === x.to.count && x.to.readyAt > x.from.readyAt && x.step.startsWith("cast "))).toBe(true);
    const text = replayView(data, fx, { trace: ["trigger:suit_phy01.proc"], from: 8000, to: 23000 });
    expect(text).toMatch(/TRACE {2}trigger Chen Qianyu:suit_phy01\.proc: fired \(firing 1\), ready again at 23\.30 s \(on the world's clock\)/);
    expect(text).toMatch(/TRACE {2}trigger Chen Qianyu:suit_phy01\.proc: ready \S+ s → \S+ s \(\+\d+ frames: held on the world's clock\) at a placed hidden hold of 1 frame\(s\) \(\d+ steps, to /);
  });
});
