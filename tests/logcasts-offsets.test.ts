// Build offsets on real logs: one factor on all of an operator's hits, a build input the export doesn't give (split from
// tests/logcasts-landings.test.ts, round 52, the round-49-held-back report point 4: that file ran 185 s; these two
// tests are about 40 s of it). Round 65: its Ardelia test is tests/logcasts-offsets-ardelia.test.ts (this file ran 44 s).

import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import type { Build } from "@efsim/engine";
import { readLogFixture } from "@efsim/cli";

const data = loadGameData();

describe("build offsets: one factor on all of an operator's hits (a build input the export doesn't give)", () => {
  it("names the weapon level or attribute nodes that give it (d774's Liino: weapon 80; 458b's Si: 2 nodes)", async () => {
    const { buildOffsets, engineHits, logBuffReplay } = await import("../packages/logs/src/logcheck.ts");
    // Without a build: the fixture itself (round 65, the suites' time: its plain replay is the memo's, shared with the
    // worker's other files; a copy is replayed again).
    const offsetOf = (file: string, operator: string, build?: (b: Build) => Build) => {
      const fx = readLogFixture(new URL(file, import.meta.url).pathname);
      const asAssumed = build ? { ...fx, team: fx.team.map((b) => (b.operator === operator ? build(b) : b)) } : fx;
      const replay = logBuffReplay(data, asAssumed);
      return buildOffsets(data, asAssumed, engineHits(data, asAssumed, replay)).find((o) => o.operator === operator);
    };
    // The fixtures as imported (weapon 90, every node): the offset and its explanation.
    const liino = offsetOf("../fixtures/pending/zmdlogs-d774d0ce7bd3.json", "chr_0035_liino", (b) => ({ ...b, weapon: { ...(b.weapon as NonNullable<Build["weapon"]>), level: 90 } }));
    expect(liino?.ratio).toBeCloseTo(0.937, 3);
    expect(liino?.explained).toContain("the weapon at level 80");
    const si = offsetOf("../fixtures/pending/zmdlogs-458b03609665.json", "chr_0036_jsspsi", ({ attributeNodes: _n, ...b }) => b);
    expect(si?.explained).toContain("2 attribute node(s)");
    // As corrected: none.
    expect(offsetOf("../fixtures/pending/zmdlogs-458b03609665.json", "chr_0036_jsspsi")).toBeUndefined();
  });
});
