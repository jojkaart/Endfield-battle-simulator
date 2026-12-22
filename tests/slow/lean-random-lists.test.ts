// The lean core's player against the engine's on rule lists nobody wrote (scripts/lean-random.ts).
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import { builtCore } from "@efsim/lean";
import { randomLists } from "../../scripts/lean-random.ts";
import { readFight } from "../../scripts/lean.ts";

const LISTS = 60;

builtCore();
const make = randomLists(readFight());

describe("a rule list made at random", () => {
  it.each(Array.from({ length: LISTS }, (_, i) => i + 1))("%i is played as the engine plays it", (seed) => {
    const { list, fight } = make(seed);
    expect(fight.compare(seed).problems, JSON.stringify(list)).toEqual([]);
  });
});
