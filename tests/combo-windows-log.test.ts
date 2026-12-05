// Combo windows against the logs (round 47, open-problems "Time gates" items 5 and 6): the openers a logged press
// needs, where the replay's window was shut at it.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { logBuffReplay, readLogFixture } from "@efsim/logs";

const ROOT = join(import.meta.dirname, "..");
const data = loadGameData();
const at = (id: string) => readLogFixture(join(ROOT, `fixtures/pending/zmdlogs-${id}.json`));
const frameOf = (s: number) => Math.round(s * 30);

// Ardelia's combo_window is judged after the triggers on the Final Strike (`delay` 0, `afterHits`, its condition on
// the action): 79cc's Arcane Final Strike at 5.19 s carries Laevatain's talent's absorb of the Heat Infliction, and
// Ardelia's combo follows (logged press 6.13 s); judged at the hit, the Heat Infliction still kept it shut.
describe("Ardelia: the window after what her Final Strike's triggers did", () => {
  const A = "chr_0025_ardelia";
  it("79cc: open from the 5.19 s Final Strike until her cast (placed 5.80 s)", () => {
    const { replay } = logBuffReplay(data, at("79cc42ff7a18"));
    const w = replay.stateAt(frameOf(5.6))?.comboWindow[A];
    expect(w).toBeDefined();
    expect(Math.abs((w?.from ?? 0) - frameOf(5.19))).toBeLessThanOrEqual(2);
  });
});
