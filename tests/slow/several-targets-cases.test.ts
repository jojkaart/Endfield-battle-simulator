// The single cases of tests/several-targets.test.ts that replay 9c6e (the slowest development log; 23–50 s each
// alone): moved here in round 56 (the round-54-tools report point 2: the file took 112 s alone and timed out under
// load). `npm run test:logs` runs them.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { engineHits, gapsWithTargetsLeft, killGaps, logBuffReplay } from "@efsim/logs";
import { devFixture } from "../helpers/fixtures.ts";

const data = loadGameData();
const fixture = devFixture;

describe("several targets in the slug logs", () => {
  it("keeps 6339's kill gaps with slugs left (fromStart), and 9c6e's only by its assignment's spans", () => {
    const fx = fixture("6339");
    expect(fx.severalTargets).toMatchObject({ atOnce: 8, fromStart: true });
    // Kills at 10.35, 11.31 (two), 20.37, 24.02, 29.38 s and so on: every gap before the eighth kill has slugs left.
    expect(gapsWithTargetsLeft(fx, killGaps(fx)).map((g) => g.from)).toEqual(killGaps(fx).map((g) => g.from));
    const two = fixture("9c6e");
    expect(gapsWithTargetsLeft(two, killGaps(two))).toEqual([]);
    // Round 39: with the second replay's assignment, each gap a target spans (hit before its kill and at or after its
    // end, no kill inside): 63.34–67.64 s, the Wanderer hit from 58.90 s to its kill at 79.85 s; not 12.76–27.32 s.
    const assignment = logBuffReplay(data, two).replay.targets?.assignment;
    expect(assignment).toBeDefined();
    const kept = gapsWithTargetsLeft(two, killGaps(two), assignment).map((g) => g.from);
    expect(kept).toContain(63337);
    expect(kept).not.toContain(12758);
  });

  // 9c6e: two Wanderers, Typhoeus's shots and bursts logged twice at one ms; per target a landing stands for each
  // fitting twin, so less of the fight is log-only ("a landing a teammate's hit's"), and the shares still add up.
  it("counts 9c6e's landings once per target whose hit fits them", async () => {
    const { engineReport } = await import("../../packages/logs/src/logcheck.ts");
    const { totalsShares } = await import("../../packages/logs/src/enginecheck.ts");
    const fx = fixture("9c6e");
    const shares = (assume: Readonly<Record<string, string>>) => {
      const replay = logBuffReplay(data, fx, { assume });
      return totalsShares(fx.hits, engineReport(data, fx, replay, engineHits(data, fx, replay)).totals);
    };
    const [per, once] = [shares({}), shares({ "several-targets": "targets-once" })];
    expect(per.logOnly).toBeGreaterThan(once.logOnly + 0.02);
    expect(per.matched + per.replayOnly + per.logOnly).toBeCloseTo(per.error, 6);
  });

  // 9c6e 79.85 s: Typhoeus's burst on both Wanderers, 412,733 uncapped, capped at 143,320 and 33,858: neither value fits
  // its target's state (the uncapped one is ×1.05 the reading), but one value before two caps is one landing's, so both
  // count, each at its capped value.
  it("counts both of 9c6e's 79.85 s killing twins, whatever their fit", async () => {
    const { engineReport } = await import("../../packages/logs/src/logcheck.ts");
    const fx = fixture("9c6e");
    const replay = logBuffReplay(data, fx);
    const parts = engineReport(data, fx, replay, engineHits(data, fx, replay)).totals.parts;
    const twins = fx.hits.filter((h) => h.t === 79852 && h.event === "buff_common_natural_natural_triggered_typhoea");
    expect(twins.map((h) => h.value).sort((a, b) => a - b)).toEqual([33858, 143320]);
    for (const h of twins) expect(parts.filter((p) => p.logged === h).map((p) => p.damage)).toEqual([h.value]);
  });
});
