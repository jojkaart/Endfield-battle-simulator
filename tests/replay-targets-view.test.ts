// `zmdlogs replay --targets` (round 27, the shielded-slugs report point 1: packages/logs/src/views.ts targetPassLines):
// a pass's landing-target entries that no landing of it took, by the timeline's own rule (a ref, else the operator and
// one of the kit hit's events within a frame). Synthetic replays; tests/several-targets.test.ts has the fights.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import type { LandedHit } from "@efsim/engine";
import { SHIELDED_TARGET, targetPassLines, targetWord, unmatchedTargetEntries } from "@efsim/logs";

const data = loadGameData();
const landing = (operator: string, frame: number, event: string, ref?: string) => ({ operator, frame, ...(ref !== undefined ? { ref } : {}), inputs: { kind: "hit", hit: { events: [event] } } }) as unknown as LandedHit;

describe("replay --targets", () => {
  const entries = [
    { operator: "chr_a", event: "e1", frame: 100, targets: [2] },
    { operator: "chr_a", event: "e2", frame: 200, targets: [SHIELDED_TARGET] },
    { operator: "chr_b", event: "e3", frame: 300, ref: "r3", targets: [1] },
  ];
  const pass = { hits: [landing("chr_a", 101, "e1"), landing("chr_b", 900, "other", "r3")], targets: { landings: entries, kills: new Map(), assignment: {} as never } };

  it("finds the entries no landing took (frame ±1 by operator and event, or by ref)", () => {
    expect(unmatchedTargetEntries(pass).map((e) => e.event)).toEqual(["e2"]);
    expect(unmatchedTargetEntries({ hits: [], targets: undefined } as never)).toEqual([]);
    expect([targetWord(3), targetWord(SHIELDED_TARGET)]).toEqual(["T3", "shielded"]);
  });

  it("says the passes, their shielded entries and each vanished landing", () => {
    const text = targetPassLines(data, [{ hits: [], targets: undefined } as never, pass]).join("\n");
    expect(text).toMatch(/^TARGETS: 2 replay pass\(es\)/);
    expect(text).toContain("pass 1: no landing targets");
    expect(text).toContain("pass 2: 3 landing target entries (1 on the shielded target); 1 no landing took:");
    expect(text).toMatch(/6\.67 +chr_a e2 → shielded: its landing vanished/);
    expect(targetPassLines(data, [])[0]).toMatch(/one replay, no landing targets/);
  });
});
