// Which target carries an enemy-side kit buff (round 36 of the friction rounds, the round-38-several-targets report
// point 3): targets.ts enemyBuffCarriers, the targets each instance's applying landing reached, and `zmdlogs targets
// <fixture> --carriers` (targetsview.ts carrierLines).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import type { LandedHit, TimelineState } from "@efsim/engine";
import { carrierLines, enemyBuffCarriers, fixtureData, logBuffReplay, onRecordCarriers, readDevFixture, SHIELDED_TARGET } from "@efsim/logs";

const landing = (operator: string, frame: number, target?: number, others: number[] = [], ref?: string) =>
  ({ operator, frame, ...(target !== undefined ? { target, otherTargets: others.map((t) => ({ target: t })) } : {}), ...(ref !== undefined ? { ref } : {}) }) as unknown as LandedHit;
const buff = (owner: string, id: string, appliedAt: number, expiresAt: number, target = "enemy") => ({ owner, id, appliedAt, expiresAt, target });

describe("an enemy-side kit buff's carriers", () => {
  it("reads each instance once, its latest expiry, and the targets of its owner's landing at its application", () => {
    const hits = [landing("chr_a", 10, 2, [3], "7"), landing("chr_b", 10, 4), landing("chr_b", 40, 5)];
    const states = new Map<number, unknown[]>([
      [11, [buff("chr_a", "mark", 10, 100), buff("chr_a", "own", 10, 50, "self")]],
      [40, [buff("chr_a", "mark", 10, 70), buff("chr_c", "aura", 40, Infinity)]],
    ]);
    const replay = {
      hits,
      stateAt: (f: number) => ({ buffs: states.get(f) ?? [] }) as unknown as TimelineState,
      targets: { landings: [{ operator: "chr_a", event: "x", frame: 10, ref: "7", targets: [1, 2] }] },
    };
    expect(enemyBuffCarriers(replay)).toEqual([
      { buff: "chr_a:mark", appliedAt: 10, expiresAt: 70, landing: { operator: "chr_a", frame: 10, ref: "7" }, targets: [2, 3], logged: [1, 2] },
      // No landing of its owner at its frame: another's (a trigger on a teammate's hit), named as such by the view.
      { buff: "chr_c:aura", appliedAt: 40, expiresAt: Infinity, landing: { operator: "chr_b", frame: 40 }, targets: [5], logged: [] },
    ]);
  });

  it("6339: Si's Artful Intent from her 4.53 s landing sits on its target past the 10.35 s kill", () => {
    const fx = readDevFixture("6339");
    const data = fixtureData(loadGameData(), fx);
    const { replay } = logBuffReplay(data, fx);
    const carriers = enemyBuffCarriers(replay);
    const artful = carriers.find((c) => c.buff === "chr_0036_jsspsi:artful_intent");
    expect(artful).toMatchObject({ appliedAt: 136, landing: { operator: "chr_0036_jsspsi", frame: 136 } });
    expect(artful?.targets.length).toBeGreaterThan(0);
    expect(artful?.logged).toEqual(artful?.targets.slice(0, artful.logged.length));
    expect(artful && artful.expiresAt > 311).toBe(true);
    expect(carrierLines(data, fx.id, carriers)[1]).toMatch(/^ {2}4\.53 +jsspsi:artful_intent {2}until \d+\.\d\d {2}by Si's landing at 4\.53 {2}replay T\d/);
  });
});
// Round 39: a recorded burst's record holds what its carrier took (Si's Artful Intent: xianjing_inkhurteffect's
// abilityEvent 12 on its own target), and at every carrier's death the mark moves to one living enemy
// (xianjing_linkline: soul_target1, maxNum 1): targets.ts onRecordCarriers.
describe("a record's carriers", () => {
  const at = (frame: number, target: number, others: number[] = []) => landing("chr_a", frame, target, others);
  it("keeps the carriers' landings, then moves to the first living target hit after their death", () => {
    const run = [at(1, 0), at(2, 4), at(3, 0, [4]), at(5, 0), at(6, SHIELDED_TARGET), at(7, 2), at(8, 1, [2]), at(9, 2), at(10, 3)];
    // Target 0 dies at frame 5 (its killing landing there counts), target 2 at 9.
    const kept = onRecordCarriers(run, [0], [{ frame: 5, target: 0 }, { frame: 9, target: 2 }]);
    expect(kept.map((l) => l.frame)).toEqual([1, 3, 5, 7, 8, 9, 10]);
  });
  it("holds nothing but a shielded carrier's landings, which never dies", () => {
    const run = [at(1, SHIELDED_TARGET), at(2, 4), at(3, 5)];
    expect(onRecordCarriers(run, [SHIELDED_TARGET], [{ frame: 2, target: 4 }]).map((l) => l.frame)).toEqual([1]);
  });
  it("keeps the whole run without carriers", () => {
    expect(onRecordCarriers([at(1, 0), at(2, 1)], [], []).length).toBe(2);
  });
});
