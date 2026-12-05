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

// The engine assumption combo-window-cooldown (in-game test 60, decided by the logs in round 47): a trigger during the
// combo's cooldown opens the window (`trigger`: from it; `ready`: from the cooldown's end; `shut`: not at all). 3f78's
// Arcane presses at 19.17 s, the frame of a Nature application her cooldown (ready at 19.30 s) kept shut under `shut`.
describe("a combo trigger during the cooldown (combo-window-cooldown)", () => {
  const AR = "chr_0032_lizhiyan";
  const windowAt = (assume: Record<string, string>, s: number) => logBuffReplay(data, at("3f78ceb15bc3"), { assume }).replay.stateAt(frameOf(s))?.comboWindow[AR];
  it("3f78: open at the 19.17 s press under `trigger`, shut under `shut`", () => {
    const kept = windowAt({}, 19.25);
    expect(kept).toBeDefined();
    expect(Math.abs((kept?.from ?? 0) - frameOf(19.17))).toBeLessThanOrEqual(2);
    const shut = windowAt({ "combo-window-cooldown": "shut" }, 19.25);
    expect(shut === undefined || shut.until < frameOf(19.25)).toBe(true);
  });
});

// The engine assumption combo-window-press (round 49): whether a press uses its window up (`used`) or the window runs
// on to its end for another press once the cooldown ends (`kept`, its count used). 6271 is a Tower 25 fight, Kay's
// cooldown cut to about 3 s: her 72.57 s press comes inside the window from 67.60 s her 69.50 s press ran in.
describe("a press in a window it already ran in (combo-window-press)", () => {
  const KAY = "chr_0040_sweetpie";
  const windowAt = (assume: Record<string, string>, s: number) => logBuffReplay(data, at("62715798beb4"), { assume }).replay.stateAt(frameOf(s))?.comboWindow[KAY];
  it("6271: open before the 72.57 s press under `kept` (the default since round 49), its count used (1)", () => {
    // Under `used` shut there (measured in round 49; one replay of this fight is about 30 s, so not replayed here).
    const kept = windowAt({}, 72.4);
    expect(kept).toMatchObject({ pressed: true, count: 1 });
    expect(kept?.until).toBeGreaterThanOrEqual(frameOf(72.4));
  });
});
