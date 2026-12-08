// Build offsets on real logs where ATK buffs move the ratio from hit to hit (Ardelia's weapon in 4e36 and c3c7): split
// from tests/logcasts-offsets.test.ts (round 65, the suites' time: that file ran 44 s in premerge, over the 40 s limit).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import type { Build } from "@efsim/engine";
import { readLogFixture } from "@efsim/cli";

const data = loadGameData();

describe("build offsets: one factor on all of an operator's hits (a build input the export doesn't give)", () => {
  it("isn't one factor where ATK buffs move the ratio from hit to hit: Ardelia's weapon in 4e36 (level 1, no node) and c3c7 (level 60, no node), set in the fixtures", async () => {
    const { engineHits, logBuffReplay } = await import("../packages/logs/src/logcheck.ts");
    const A = "chr_0025_ardelia";
    // Without a build: the fixture itself (round 65: its plain replay is the memo's; a copy is replayed again).
    const exact = (file: string, build?: (b: Build) => Build) => {
      const fx = readLogFixture(new URL(file, import.meta.url).pathname);
      const asAssumed = build ? { ...fx, team: fx.team.map((b) => (b.operator === A ? build(b) : b)) } : fx;
      const byHit = engineHits(data, asAssumed, logBuffReplay(data, asAssumed));
      const hits = fx.hits.filter((h) => h.operator === A && h.crit === false);
      return hits.filter((h) => byHit.get(h)?.readings.some((r) => Math.abs(r.predicted - h.value) <= 1)).length / hits.length;
    };
    const assumed = ({ attributeNodes: _n, ...b }: Build) => ({ ...b, weapon: { ...(b.weapon as NonNullable<Build["weapon"]>), level: 90 } });
    // c3c7: none of her hits fits the assumed build (weapon 90, every node); 87% fit as set.
    expect(exact("../fixtures/pending/zmdlogs-c3c735dbb022.json", assumed)).toBe(0);
    expect(exact("../fixtures/pending/zmdlogs-c3c735dbb022.json")).toBeGreaterThan(0.85);
    // 4e36: none against 38% (the rest under Alesh's weapon ATK layers, which the replay has otherwise than the log).
    expect(exact("../fixtures/pending/zmdlogs-4e3651100056.json", assumed)).toBe(0);
    expect(exact("../fixtures/pending/zmdlogs-4e3651100056.json")).toBeGreaterThan(0.35);
  });
});
