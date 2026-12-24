// The lean core against the engine where nobody wrote the fight: its player on random rule lists (scripts/lean-random.ts),
// and the fights of made-up kits: what their hits and triggers do to the enemy, who acts when, and whom the player
// controls (scripts/lean-made-up.ts).
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import { builtCore } from "@efsim/lean";
import { playMadeUp } from "../../scripts/lean-made-up.ts";
import { randomLists } from "../../scripts/lean-random.ts";
import { readFight } from "../../scripts/lean.ts";

const LISTS = 60;

builtCore("checked");
const make = randomLists(readFight());

describe("a rule list made at random", () => {
  it.each(Array.from({ length: LISTS }, (_, i) => i + 1))("%i is played as the engine plays it", (seed) => {
    const { list, fight } = make(seed);
    expect(fight.compare(seed).problems, JSON.stringify(list)).toEqual([]);
  });
});

describe("kits made at random", () => {
  it.each([
    { about: "hits", fights: 400 },
    { about: "applying", fights: 300 },
    { about: "paths", fights: 300 },
    { about: "control", fights: 300 },
  ] as const)("do in $fights fights ($about) what they do in the engine, but where they are meant to differ", ({ about, fights }) => {
    const lines: string[] = [];
    const seeds = Array.from({ length: fights }, (_, i) => i + 1);
    expect(playMadeUp(seeds, about, (line) => lines.push(line)), lines.join("\n")).toBe(true);
  });
});
