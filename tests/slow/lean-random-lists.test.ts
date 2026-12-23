// The lean core against the engine where nobody wrote the fight: its player on random rule lists (scripts/lean-random.ts),
// and what hits of made-up kits do to the enemy (scripts/lean-made-up.ts).
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import { builtCore } from "@efsim/lean";
import { playMadeUp } from "../../scripts/lean-made-up.ts";
import { randomLists } from "../../scripts/lean-random.ts";
import { readFight } from "../../scripts/lean.ts";

const LISTS = 60;
const MADE_UP = 400;

builtCore();
const make = randomLists(readFight());

describe("a rule list made at random", () => {
  it.each(Array.from({ length: LISTS }, (_, i) => i + 1))("%i is played as the engine plays it", (seed) => {
    const { list, fight } = make(seed);
    expect(fight.compare(seed).problems, JSON.stringify(list)).toEqual([]);
  });
});

describe("kits made at random", () => {
  it("do to the enemy what they do in the engine", () => {
    const lines: string[] = [];
    playMadeUp(1, MADE_UP, "hits", (line) => lines.push(line));
    expect(lines).toEqual([`fights of made-up kits: ${MADE_UP} equal, 0 different, 0 refused, seeds 1 to ${MADE_UP}`]);
  });
});
