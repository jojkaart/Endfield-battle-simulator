// The single cases of tests/replay-only.test.ts that replay a whole slow log (9c6e: two replays, about 50 s alone):
// moved here in round 56 (the round-54-tools report point 2: the file timed out at 60 s under load). `npm run
// test:logs` runs them.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { engineHits, engineReport, logBuffReplay } from "@efsim/logs";
import { killGaps } from "../../packages/logs/src/enginecheck.ts";
import { devFixture } from "../helpers/fixtures.ts";

const data = loadGameData();
const fixture = devFixture;
const frameOf = (ms: number) => Math.round((ms * 30) / 1000);

describe("a logged kill's gap (kill-gaps `absent`)", () => {
  const fx = fixture("9c6e");
  const T = "chr_0034_typhoea";

  // 63.34 s: Typhoeus's shot capped at 8,037 of 17,127 (a target killed); nothing is logged until 67.64 s. Round 39: a
  // target was left (the assignment's spans cover the gap, gapsWithTargetsLeft; her weapon lists four burst layers from
  // 64.71 to 67.53 s), so the gap is kept and her spent hover's shots land in it, each at its first (replayrun.ts
  // unloggedAfter, spent `landed`: 9c6e 73.95 s reads four layers, the 77.70 s combo eight Signs); the totals leave them
  // out. Before, they missed and hit nothing (round 38: under `there` with the tail kept only her burst came back).
  // Round 55 (landing.ts gainsOnOthers: a shot's Sign from its other target): her 4th shot (64.87 s) is a power shot
  // with its burst, no longer a plain shot, so the gap holds four bursts, as the weapon's four listed layers.
  it("lands Typhoeus's hover inside it, a target left, and the totals count none of it", () => {
    const inGap = (hits: readonly { operator: string; hitId: string; frame: number }[]) => hits.filter((h) => h.operator === T && h.frame >= frameOf(63337 + 150) && h.frame <= frameOf(67635 - 150)).map((h) => h.hitId);
    const r = logBuffReplay(data, fx);
    expect(inGap(r.replay.hits).filter((h) => h === "power_shot")).toHaveLength(4);
    expect(inGap(r.replay.hits).filter((h) => h === "burst")).toHaveLength(4);
    expect(inGap(engineReport(data, fx, r, engineHits(data, fx, r)).totals.parts.filter((p) => p.logged === undefined))).toEqual([]);
    // Round 18 (the replay-only report point 4): the totals' one-sided landings inside a kill gap carry the `kill` flag
    // (9c6e 31.37 s, in the 31.09–31.40 s gap).
    const there = logBuffReplay(data, fx, { assume: { "kill-gaps": "there", "unlogged-tails": "kept" } });
    expect(inGap(there.replay.hits)).toContain("power_shot");
    const totals = engineReport(data, fx, there, engineHits(data, fx, there)).totals;
    expect(inGap(totals.parts.filter((p) => p.logged === undefined))).toEqual([]);
    const oneSided = totals.oneSided;
    const flagged = oneSided.filter((o) => o.flags.includes("kill"));
    expect(flagged.some((o) => o.side === "replay" && o.operator === T && o.t > 31089 && o.t < 31400)).toBe(true);
    expect(flagged.every((o) => killGaps(fx).some((g) => o.t > g.from && o.t < g.to))).toBe(true);
  });
});
