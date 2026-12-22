// Two things due on one frame, where the later step still needs what the earlier one touched (schedule.ts IN_FRAME;
// round 89): a jump on the frame a Stagger break's hold starts, and a Combustion's last tick on an Arts Burst's frame.
import { describe, expect, it } from "vitest";
import { advance, apply, createContext, init, type Build, landedHits, type TimelineScenario, type TimelineState } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { readScenario } from "@efsim/cli";

const data = loadGameData();
const A = "chr_0025_ardelia";
const example = readScenario(new URL("../examples/ardelia-corrosion.scenario.json", import.meta.url).pathname);
const scenario: TimelineScenario = {
  ...example,
  team: example.team.map((m): Build => ({ ...m, potential: 0 })),
  rotation: [],
  startEnergy: { [A]: "full" },
  durationFrames: 30 * 30,
  options: { ...example.options, crit: "never" },
};

describe("a jump on the frame a hold starts skips its whole part (casting.ts takeJump)", () => {
  /** Her ultimate cast at 0 (its sheep at 81, 90 … 171, the jump 171 → 201 after them), the bar set just before `breakAt`. */
  const play = (breakAt: number | null): TimelineState => {
    const ctx = createContext(data, scenario);
    let st = apply(ctx, init(ctx), { operator: A, skill: `${A}_ultimate_skill` });
    if (breakAt !== null) {
      st = advance(ctx, st, breakAt - 1);
      st = { ...st, stagger: { ...st.stagger, poise: 0.01 } };
    }
    return advance(ctx, st, scenario.durationFrames);
  };
  const sheep = (st: TimelineState) => landedHits(st).filter((h) => h.skillId === `${A}_ultimate_skill`).map((h) => h.frame);

  it("Ardelia's sheep at 171 breaking the bar leaves none of 180, 189 and 198 to land after the hold", () => {
    const plain = sheep(play(null));
    expect(plain.at(-1)).toBe(171);
    const broken = play(171);
    expect(broken.stagger.until).not.toBeNull();
    expect(sheep(broken)).toEqual(plain);
  });
});

describe("a Combustion's last tick lands on an Arts Burst's frame (status.ts withDueTicks)", () => {
  /** A level 1 Combustion of 60 frames on the enemy, and a Heat burst landing at `burst`; the frames its ticks land. */
  const ticks = (burst: number | null): number[] => {
    const ctx = createContext(data, { ...scenario, startEnergy: {} });
    const st = init(ctx);
    const lit: TimelineState = {
      ...st,
      enemy: { ...st.enemy, statuses: [{ status: "combustion", level: 1, appliedAt: 0, expiresAt: 60, operator: A, artsIntensity: 0, nextTickAt: 30 }] },
      scheduled: burst === null ? st.scheduled : [...st.scheduled, { kind: "burst", frame: burst, clock: { operator: A }, event: { kind: "burst", operator: A, element: "fire" }, fromKind: "none" }],
    };
    const out = advance(ctx, lit, 120);
    if (burst !== null) expect(landedHits(out).some((h) => h.skillId === "reaction:burst" && h.frame === burst)).toBe(true);
    expect(out.enemy.statuses.filter((x) => x.expiresAt > 60)).toEqual([]);
    return landedHits(out).filter((h) => h.skillId === "reaction:combustionTick").map((h) => h.frame);
  };

  it("with a burst a frame before, on and after its end", () => {
    for (const burst of [null, 59, 60, 61]) expect([burst, ticks(burst)]).toEqual([burst, [30, 60]]);
  });
});
