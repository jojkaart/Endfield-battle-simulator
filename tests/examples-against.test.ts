// `efsim examples --against <enemy>` (packages/cli/src/commands/examples.ts; round 34, the round-36-stage report point
// 3): every example retargeted at one enemy, whether it plays and its casts per skill type.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import type { GameData } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { enemyNamed, examplesAgainstLines, playAgainst, type ExampleAgainst } from "../packages/cli/src/commands/examples.ts";

const casts = (basic: number, battle: number, combo: number, ultimate: number) => ({ basic, battle, combo, ultimate });

describe("examples --against", () => {
  it("sorts the ones that play by the counted type, those that don't last with why", () => {
    const rows: ExampleAgainst[] = [
      { file: "a.scenario.json", total: 1000, casts: casts(9, 1, 1, 1) },
      { file: "b.scenario.json", total: null, casts: casts(0, 0, 0, 0), error: "frame 3: a finisher" },
      { file: "c.scenario.json", total: 2000, casts: casts(1, 1, 4, 1) },
    ];
    const lines = examplesAgainstLines(rows, "eny_x", "combo");
    expect(lines[0]).toBe("3 example(s) against eny_x (each scenario's target enemy replaced, its level kept): 2 play, 1 don't; sorted by combo casts");
    expect(lines.slice(2).map((l) => l.trim().split(/\s+/)[0])).toEqual(["c.scenario.json", "a.scenario.json", "b.scenario.json"]);
    expect(lines[4]).toContain("doesn't play: frame 3: a finisher");
  });

  it("names an enemy by a word of its id or name, and refuses an ambiguous one", () => {
    const data = { enemies: { eny_0001_a_tower: { id: "eny_0001_a_tower", name: "Tower A" }, eny_0002_b_tower: { id: "eny_0002_b_tower", name: "Tower B" } } } as unknown as GameData;
    expect(enemyNamed(data, "0001")).toBe("eny_0001_a_tower");
    expect(enemyNamed(data, "Tower B")).toBe("eny_0002_b_tower");
    expect(() => enemyNamed(data, "tower")).toThrow(/names 2 enemies/);
  });

  it("plays a real example against another enemy and counts its casts by kind", () => {
    const data = loadGameData();
    const file = join(import.meta.dirname, "..", "examples", "si-laevatain-liino-gilberta.scenario.json");
    const r = playAgainst(data, "x", readScenario(file), enemyNamed(data, "tower025"));
    expect(r.total).not.toBeNull();
    expect(r.casts.combo).toBeGreaterThan(0);
  });
});
