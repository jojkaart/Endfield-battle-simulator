// The log replay's ultimate energy (round 44, the round-43-resources report point 1): TimelineState.energyBlocked (a
// grant a block dropped, counted by source as energyGained), `zmdlogs replay --energy`'s lines (packages/logs
// energyview.ts): each grant with its source and the bar after, each blocked grant and its block, each spend.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { energyChanges, energySourceWords, logBuffReplay, readLogFixture, replayView } from "@efsim/logs";

const ROOT = join(import.meta.dirname, "..");
const data = loadGameData();

describe("energyChanges and energySourceWords", () => {
  it("are an energy statistic's change per operator and source, and its source's words", () => {
    expect(energyChanges({ a: { sp: 5 } }, { a: { sp: 12, hits: 7.5 }, b: { "kit:t": 3 } })).toEqual([
      { operator: "a", source: "hits", energy: 7.5 },
      { operator: "a", source: "sp", energy: 7 },
      { operator: "b", source: "kit:t", energy: 3 },
    ]);
    expect(energySourceWords("sp")).toBe("the team's natural SP spent");
    expect(energySourceWords("hits")).toBe("its own hits");
    expect(energySourceWords("kit:chr_0026_lastrite_cluster")).toBe("kit:cluster");
  });
});

describe("zmdlogs replay --energy (00ae's Arcane: her array blocks her hits' energy)", () => {
  const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-00ae0a364ad4.json"));
  it("counts the blocked grant in energyBlocked and prints each grant, block and spend", () => {
    const { replay } = logBuffReplay(data, fx);
    const arcane = Object.keys(replay.stateAt(0)?.energy ?? {}).find((op) => data.operators[op]?.name === "Arcane") as string;
    const last = replay.stateAt(Math.max(...replay.hits.map((h) => h.frame)));
    // A grant while gloompurger_array is up gives nothing and is counted where it would have gone.
    expect(last?.energyBlocked[arcane]?.["hits"]).toBeGreaterThan(10);
    const text = replayView(data, fx, { from: 40000, to: 70000, energy: true, operators: [arcane] });
    expect(text).toMatch(/ENERGY \+16\.9 Arcane from its own hits: its bar 85\.0\/85 \(16\.9 lost to a full bar\)/);
    expect(text).toMatch(/ENERGY −85\.0 Arcane ultimate_skill: its bar 0\.0\/85 after/);
    expect(text).toMatch(/ENERGY blocked \+16\.9 Arcane from its own hits: not given, its buff gloompurger_array blocks energy/);
    expect(text).toMatch(/ENERGY −85\.0 Arcane: a kit action emptied its bar/);
    // A spend's rounding remainder is no kit action of its own.
    expect(text).not.toMatch(/ENERGY −0\.0/);
  });
});
