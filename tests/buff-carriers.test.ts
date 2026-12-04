// Which target carries an enemy-side kit buff (round 36 of the friction rounds, the round-38-several-targets report
// point 3): targets.ts enemyBuffCarriers, the targets each instance's applying landing reached, and `zmdlogs targets
// <fixture> --carriers` (targetsview.ts carrierLines).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import type { LandedHit, TimelineState } from "@efsim/engine";
import { carrierLines, enemyBuffCarriers, fixtureData, logBuffReplay, readDevFixture } from "@efsim/logs";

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
