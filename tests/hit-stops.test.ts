// An operator's own hit-stops (round 91): every HitStopAction on the attacker in a skill's timeline, compiled into a
// timeDilation trigger on its cast (kits.ts hitStopTriggers), holds the operator's running action and what that cast still
// has to do (clock.ts dilateClocks). A named curve's scale is the logs' (skillData.ts MEASURED_HIT_STOPS;
// scripts/probes/hitstop/held-share.ts).
import { describe, expect, it } from "vitest";
import { apply, advance, castHitStops, createContext, earliestStart, heldFrames, init, landedHits, startsBy, type RotationAction, type TimelineScenario, type TimelineState } from "@efsim/engine";
import { attackerHitStop, loadGameData } from "@efsim/data";
import { dilateClocks } from "../packages/engine/src/timeline/clock.ts";
import { loggedFrames } from "@efsim/logs";

const data = loadGameData();
const D = "chr_0018_dapan";
const T = "chr_0027_tangtang";
const LIFENG = "chr_0015_lifeng";
const LAEVATAIN = "chr_0016_laevat";
const LASTRITE = "chr_0026_lastrite";
const build = (operator: string) => ({ operator, level: 90, promotion: 4, potential: 0, skillLevels: { basic: 12, battle: 12, combo: 12, ultimate: 12 }, weapon: { id: "wpn_claym_0014", level: 90, skillLevels: [9, 9, 9] }, gear: [] });
const scenario = (operator: string, extra: Partial<TimelineScenario> = {}): TimelineScenario => ({
  team: [build(operator)], target: { enemy: "eny_0051_rodin", level: 90 }, durationFrames: 30 * 60, rotation: [], options: { crit: "expected", teammateAttacks: false }, startEnergy: { [operator]: "full" }, ...extra,
});
const op = (operator: string, skill: string): RotationAction => ({ operator, skill: `${operator}_${skill}` });
const triggers = (operator: string) => data.kits.operators[operator]?.triggers ?? [];
const stops = (operator: string, skill: string) => castHitStops(triggers(operator), `${operator}_${skill}`).map(({ scales, ...s }) => ({ ...s, held: heldFrames(scales) }));
/** A cast's landings, frames from its start. */
const landings = (s: TimelineState, a: RotationAction) => {
  const at = s.casts.findLast((c) => c.skill === a.skill)?.frame ?? NaN;
  return landedHits(s).filter((h) => h.skillId === a.skill && h.frame >= at).map((h) => h.frame - at);
};

describe("a HitStopAction's hold on its attacker (attackerHitStop)", () => {
  const stop = (o: Record<string, unknown>) => heldFrames(attackerHitStop({ affectType: 0, ...o })?.scales ?? []);

  it("holds its length times its named curve's share, or what its own keys hold", () => {
    expect(stop({ duration: 0.15, curveKey: "char_normal_attack" })).toBe(5); // 4.5
    expect(stop({ duration: 0.2, curveKey: "char_hard_stop" })).toBe(5); // 4.8
    expect(stop({ duration: 0.1, curveKey: "common" })).toBe(3); // 2.85
    const flat = (v: number) => ({ keys: [{ m_Time: 0, m_Value: v, m_InTangent: 0, m_OutTangent: 0 }, { m_Time: 1, m_Value: v, m_InTangent: 0, m_OutTangent: 0 }] });
    expect(stop({ duration: 0.4, useDirectCurve: true, directCurve: flat(0.25) })).toBe(9);
  });

  it("is none for a stop of the target alone (affectType 1, a projectile's) or without a length", () => {
    expect(attackerHitStop({ affectType: 1, duration: 0.2, curveKey: "common" })).toBeNull();
    expect(attackerHitStop({ affectType: 0, duration: 0, curveKey: "common" })).toBeNull();
    expect(stop({ affectType: 2, duration: 0.2, curveKey: "common" })).toBe(6);
  });

  it("refuses a named curve neither measured nor listed as assumed", () => {
    expect(() => stop({ duration: 0.2, curveKey: "char_new_curve" })).toThrow(/char_new_curve is in neither/);
  });
});

describe("the frames a dilation has taken when a frame of the clock is reached (heldFrames)", () => {
  it("all of a full stop from the first, a slowing curve's share up to there, never more than its whole", () => {
    expect([1, 2, 9].map((own) => heldFrames([0, 0, 0], own))).toEqual([3, 3, 3]);
    // Half speed: 1 of its own frames takes 2, so 1 is lost by then, 2 by the second.
    expect([1, 2, 3, Infinity].map((own) => heldFrames([0.5, 0.5, 0.5, 0.5], own))).toEqual([1, 2, 2, 2]);
  });
});

describe("the compiled hit-stops (castHitStops)", () => {
  it("a basic attack's hold the controlled operator (CheckMainCharacterCondition); a battle skill's hold a teammate too", () => {
    expect(stops(D, "attack3")).toEqual([{ at: 10, held: 3, when: { controlled: true } }, { at: 23, held: 5, when: { controlled: true } }]);
    expect(stops(D, "normal_skill")).toEqual([{ at: 8, held: 2 }, { at: 43, held: 7 }]);
  });

  it("the log check's frame of each landing waits the stops before it, but not what was launched before them", () => {
    const hits = (operator: string, skill: string) => data.kits.operators[operator]?.skills.find((s) => s.skillId === `${operator}_${skill}`)?.hits ?? [];
    expect(hits(LIFENG, "normal_skill").map(loggedFrames)).toEqual([[7, 23], [60]]); // 7, 20 and 54, behind 3 + 3
    expect(hits(T, "normal_skill").filter((h) => h.launch !== undefined).every((h) => h.ownHeld === undefined)).toBe(true);
  });
});

describe("a hit-stop holds its operator (clock.ts dilateClocks)", () => {
  const chain = [op(D, "attack1"), op(D, "attack2"), op(D, "attack3")];
  const play = (sc: TimelineScenario, rotation: readonly RotationAction[]) => {
    const ctx = createContext(data, sc);
    return { ctx, st: rotation.reduce((s, a) => apply(ctx, s, a), init(ctx)) };
  };

  it("the cast's later hits and the next attack come that much later, judged from the cast already", () => {
    const { ctx, st } = play(scenario(D), chain);
    const at = st.frame;
    // Attack 3's hits at 10 and 23, attack 4 from 25: 3 frames after the first hit, 5 more after the second.
    const next = op(D, "attack4");
    expect(earliestStart(ctx, st, next)).toEqual({ frame: at + 33 });
    expect([startsBy(ctx, st, next, at + 32), startsBy(ctx, st, next, at + 33)]).toEqual([false, true]);
    expect(landings(apply(ctx, st, next), op(D, "attack3"))).toEqual([10, 26]);
  });

  it("a hit just after a slowing stop's start waits what it has held by then: Last Rite's third attack, the stop at 26 and the hit at 27 (the logs: 3.9 to 5.8 frames)", () => {
    const { ctx, st } = play(scenario(LASTRITE), [op(LASTRITE, "attack1"), op(LASTRITE, "attack2"), op(LASTRITE, "attack3")]);
    expect(stops(LASTRITE, "attack3").map((s) => [s.at, s.held])).toEqual([[9, 2], [26, 10]]);
    // 9, then 27 behind 2 (the first stop) and 4 of the second's 10.
    expect(landings(advance(ctx, st, st.frame + 60), op(LASTRITE, "attack3"))).toEqual([9, 33]);
  });

  it("the operator casts neither a battle skill nor an attack before its end: Laevatain's fifth attack, stopped at 26 for 6", () => {
    const { ctx, st } = play(scenario(LAEVATAIN), [1, 2, 3, 4, 5].map((n) => op(LAEVATAIN, `attack${n}`)));
    const battle = op(LAEVATAIN, "normal_skill");
    const from = (f: number) => {
      const r = earliestStart(ctx, advance(ctx, st, st.frame + f), battle);
      return "frame" in r ? r.frame - st.frame : r.error;
    };
    // The hit at 26 pays for it (SP): so does a press waiting for that.
    expect([24, 26, 29, 32, 33].map(from)).toEqual([32, 32, 32, 32, 33]);
    expect([startsBy(ctx, advance(ctx, st, st.frame + 27), battle, st.frame + 31), startsBy(ctx, advance(ctx, st, st.frame + 27), battle, st.frame + 32)]).toEqual([false, true]);
  });

  it("a shorter stop inside a longer one doesn't let the operator act before the longer one's end", () => {
    const { ctx, st } = play(scenario(LAEVATAIN), [1, 2, 3, 4, 5].map((n) => op(LAEVATAIN, `attack${n}`)));
    const inside = advance(ctx, st, st.frame + 28);
    const end = inside.acting[LAEVATAIN]?.stoppedUntil as number;
    expect(end).toBe(st.frame + 32);
    const until = (scales: readonly number[]) => dilateClocks(ctx, inside, LAEVATAIN, inside.frame, { scales, operator: true, target: false }).acting[LAEVATAIN]?.stoppedUntil;
    expect(until([0, 0])).toBe(end + 2); // what is left of the longer one comes after the 2 frames that stood still
    expect(until([0, 0, 0, 0, 0, 0, 0, 0, 0, 0])).toBe(end + 10);
    expect(until([0.9, 0.9, 0.9, 0.9, 0.9, 0.9])).toBe(inside.frame + 6);
  });

  it("a buff that ends with the cast ends that much later, so Twilight waits for her whole empowered battle skill", () => {
    const plain = play(scenario(LAEVATAIN), [op(LAEVATAIN, "ultimate_skill")]);
    const { ctx } = plain;
    const battle = op(LAEVATAIN, "normal_skill_during_ult");
    const ready = earliestStart(ctx, plain.st, battle);
    const before = advance(ctx, plain.st, "frame" in ready ? ready.frame : NaN);
    const charged = { ...before, stacks: { ...before.stacks, [LAEVATAIN]: { ...before.stacks[LAEVATAIN], melting_flame: 4 } } };
    const end = (s: TimelineState) => s.buffs.find((b) => b.id === "twilight")?.expiresAt ?? NaN;
    const cast = apply(ctx, charged, battle);
    const next = earliestStart(ctx, cast, op(LAEVATAIN, "ult_attack1"));
    const at = "frame" in next ? next.frame : NaN;
    // 64 frames by its jumps, its three stops' 4 + 6 + 20 on top: Twilight's end moves as far as the attack comes.
    expect(at - cast.frame).toBe(94);
    expect(end(advance(ctx, cast, at)) - end(charged)).toBe(94);
    expect(advance(ctx, cast, at - 1).buffs.some((b) => b.id === "pause_ult")).toBe(true);
    // Left to run out, the pause lasts its 115 skill frames on the held clock.
    const over = advance(ctx, cast, cast.frame + 160);
    expect(over.buffs.some((b) => b.id === "pause_ult")).toBe(false);
  });

  it("none while the enemy is away: the attack hits nothing", () => {
    const { ctx, st } = play(scenario(D, { enemyAway: [{ from: 0, to: 600 }] }), chain);
    expect(earliestStart(ctx, st, op(D, "attack4"))).toEqual({ frame: st.frame + 25 });
  });

  it("what is out already runs on: Tangtang's spouts, launched at frame 11, tick on time through her stops at 27 to 36", () => {
    const { ctx, st } = play(scenario(T), [op(T, "normal_skill")]);
    expect(stops(T, "normal_skill").map((s) => s.at)).toEqual([27, 29, 32, 34, 36]);
    const spout = data.kits.operators[T]?.skills.find((s) => s.skillId === `${T}_normal_skill`)?.hits.find((h) => h.id === "spout1");
    const landed = landedHits(advance(ctx, st, st.frame + 150)).filter((h) => h.hitId === "spout1").map((h) => h.frame - st.frame);
    expect(landed.length).toBeGreaterThan(5);
    expect(landed.every((f) => spout?.frames?.includes(f))).toBe(true);
  });
});
