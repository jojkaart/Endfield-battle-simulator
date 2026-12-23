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

builtCore();
const make = randomLists(readFight());

describe("a rule list made at random", () => {
  it.each(Array.from({ length: LISTS }, (_, i) => i + 1))("%i is played as the engine plays it", (seed) => {
    const { list, fight } = make(seed);
    expect(fight.compare(seed).problems, JSON.stringify(list)).toEqual([]);
  });
});

describe("kits made at random", () => {
  /** The fights that differ, by what of "Meant differences" (docs/design/lean-core.md) does it. */
  it.each([
    { about: "hits", fights: 400, different: [] },
    // "What a buff is worth" is read as it is given, after what the triggers before it on the same event did.
    { about: "applying", fights: 300, different: [72, 195] },
    // "When a teammate is free whose skill jumps on its first frame and is stopped by a trigger on the same one".
    { about: "paths", fights: 300, different: [81] },
    { about: "control", fights: 300, different: [] },
  ] as const)("do in $fights fights ($about) what they do in the engine", ({ about, fights, different }) => {
    const lines: string[] = [];
    playMadeUp(1, fights, about, (line) => lines.push(line));
    expect(lines.flatMap((line) => /^seed (\d+) DIFFERS/.exec(line)?.slice(1).map(Number) ?? [])).toEqual(different);
    expect(lines.at(-1)).toContain(`seeds 1 to ${fights}`);
  });
});
