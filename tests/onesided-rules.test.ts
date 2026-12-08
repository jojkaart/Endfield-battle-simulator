// The placement and landing rules the one-sided kinds led to, on 3aa6, c779 and 4e36 (Zhuang Fangyi's Sunderblade
// variants in turn, Si's Artful Intent burst as one landing), and the away stretch's leaving edge (3aa6): split from
// tests/onesided.test.ts (round 65, the suites' time: that file ran 37 s in premerge, 50–69 s alone; the halves read no
// fixture in common).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { engineHits, engineReport, logBuffReplay, placeHits, type LogFixture, type LogHit } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();
const fixture = devFixture;
const totalsOf = (fx: LogFixture) => {
  const replay = logBuffReplay(data, fx);
  return { replay, totals: engineReport(data, fx, replay, engineHits(data, fx, replay)).totals };
};

describe("the rules the kinds led to", () => {
  it("a variant's landings take the slots in turn: Zhuang Fangyi's 8-Sunderblade cast in 3aa6 lands its final on the logged final (87.52 s), not a strike", () => {
    const fx = fixture("3aa6ab93bad4");
    const replay = logBuffReplay(data, fx).replay;
    const final = fx.hits.find((h) => h.event === "buff_chr_0030_zhuangfy_sword_triggerd" && h.t > 87500 && h.t < 87600) as LogHit;
    const l = replay.landing(final);
    expect("unknown" in l ? l.unknown : l.hitId).toBe("final_8");
    expect(placeHits(data, fx).hits.get(final)?.at?.size).toBeGreaterThan(0);
  });

  it("a trigger's alternative paths are one landing: Si's Artful Intent burst logged through the Inksoul takes the replay's mark burst (c779 60.37 s), and a recorded burst looks further (4e36: the log's 0.9 s after the replay's)", () => {
    for (const [id, t] of [["c7790d76a4f0", 60366], ["4e3651100056", 36813]] as const) {
      const fx = fixture(id);
      const replay = logBuffReplay(data, fx).replay;
      const burst = fx.hits.find((h) => h.operator === "chr_0036_jsspsi" && h.t === t) as LogHit;
      const l = replay.landing(burst);
      expect("unknown" in l ? l.unknown : l.hitId).toMatch(/^burst_/);
    }
  });
});

describe("the away stretch's leaving edge (enginecheck.ts LEAVING_EDGE_MS, round 53)", () => {
  it("leaves out a landing no logged hit stands for a frame before the stretch's last logged hit: 3aa6 45.53 s, Zhuang Fangyi's ninth strike before the Si boss's life-ending hits at 45.568 s", () => {
    const { totals } = totalsOf(fixture("3aa6ab93bad4"));
    expect(totals.oneSided.some((x) => x.key === "chr_0030_zhuangfy_normal_skill_ult strike_9" && Math.abs(x.t - 45533) < 50)).toBe(false);
    expect(totals.away.leftOut).toBeGreaterThan(0);
  });
});
