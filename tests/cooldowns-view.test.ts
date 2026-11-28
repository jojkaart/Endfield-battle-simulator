// Round 25 (the cooldowns report point 1): `zmdlogs cooldowns` (packages/logs/src/cooldownsview.ts), every pair of
// an operator's consecutive casts of one skill with its slack, the baseline a cooldown lead needs.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { cooldownPairs, cooldownsView, readLogFixture } from "@efsim/logs";
import { ROOT } from "./logverdicts.ts";

describe("zmdlogs cooldowns", () => {
  // 3f78 19.30 s is a live lead (docs/open-problems.md "Casts made before their cooldown", as tests/combo-windows.test.ts
  // pins it): a fix there updates this test.
  it("lists 3f78's Arcane combo pair made 0.83 s before its cooldown, with the cooldown it set and its context", () => {
    const data = loadGameData();
    const pairs = cooldownPairs(data, "3f78", readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-3f78ceb15bc3.json")), { kinds: ["combo"] });
    const early = pairs.find((p) => p.operator === "chr_0032_lizhiyan" && p.slack < 0);
    expect(early && { first: early.first, second: early.second, set: early.set, slack: early.slack, inside: early.inside }).toEqual({ first: 64, second: 579, set: 540, slack: -25, inside: true });
    const v = cooldownsView(data, pairs, { within: 0 });
    expect(v).toMatch(/^ {2}3f78 Arcane combo_skill: 2\.13 → 19\.30, gap 17\.17, set 18\.00, moved \+0\.00, slack -0\.83 \[inside\]/m);
    expect(v).toMatch(/^ {2}below to 0 s: 1; 1 inside$/m);
    expect(v.split("\n").filter((l) => /^ {2}3f78 /.test(l))).toHaveLength(1);
  });
});
