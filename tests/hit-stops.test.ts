// An operator's own hit-stops (round 91): every HitStopAction on the attacker in a skill's timeline, compiled into a
// timeDilation trigger on its cast (kits.ts hitStopTriggers), holds the operator's running action and what that cast still
// has to do (clock.ts dilateClocks). The lengths are the data's times the share each named curve holds in the logs
// (skillData.ts HIT_STOP_SHARES; scripts/probes/hitstop/held-share.ts).
import { describe, expect, it } from "vitest";
import { apply, advance, castHitStops, createContext, earliestStart, init, landedHits, startsBy, type RotationAction, type TimelineScenario, type TimelineState } from "@efsim/engine";
import { attackerHitStop, loadGameData } from "@efsim/data";
import { loggedFrames } from "@efsim/logs";

const data = loadGameData();
const D = "chr_0018_dapan";
const T = "chr_0027_tangtang";
const LIFENG = "chr_0015_lifeng";
const build = (operator: string) => ({ operator, level: 90, promotion: 4, potential: 0, skillLevels: { basic: 12, battle: 12, combo: 12, ultimate: 12 }, weapon: { id: "wpn_claym_0014", level: 90, skillLevels: [9, 9, 9] }, gear: [] });
const scenario = (operator: string, extra: Partial<TimelineScenario> = {}): TimelineScenario => ({
  team: [build(operator)], target: { enemy: "eny_0051_rodin", level: 90 }, durationFrames: 30 * 60, rotation: [], options: { crit: "expected", teammateAttacks: false }, startEnergy: { [operator]: "full" }, ...extra,
});
const op = (operator: string, skill: string): RotationAction => ({ operator, skill: `${operator}_${skill}` });
const triggers = (operator: string) => data.kits.operators[operator]?.triggers ?? [];
/** A cast's landings, frames from its start. */
const landings = (s: TimelineState, a: RotationAction) => {
  const at = s.casts.findLast((c) => c.skill === a.skill)?.frame ?? NaN;
  return landedHits(s).filter((h) => h.skillId === a.skill && h.frame >= at).map((h) => h.frame - at);
};

describe("a HitStopAction's hold on its attacker (attackerHitStop)", () => {
  const stop = (o: Record<string, unknown>) => attackerHitStop({ affectType: 0, ...o })?.held ?? null;

  it("holds its length times its named curve's share, or what its own keys hold", () => {
    expect(stop({ duration: 0.15, curveKey: "char_normal_attack" })).toBe(5); // 4.5
    expect(stop({ duration: 0.2, curveKey: "char_hard_stop" })).toBe(5); // 5.1
    expect(stop({ duration: 0.1, curveKey: "common" })).toBe(3); // 2.85
    const flat = (v: number) => ({ keys: [{ m_Time: 0, m_Value: v, m_InTangent: 0, m_OutTangent: 0 }, { m_Time: 1, m_Value: v, m_InTangent: 0, m_OutTangent: 0 }] });
    expect(stop({ duration: 0.4, useDirectCurve: true, directCurve: flat(0.25) })).toBe(9);
  });

  it("is none for a stop of the target alone (affectType 1, a projectile's) or without a length", () => {
    expect(attackerHitStop({ affectType: 1, duration: 0.2, curveKey: "common" })).toBeNull();
    expect(stop({ duration: 0, curveKey: "common" })).toBeNull();
    expect(stop({ affectType: 2, duration: 0.2, curveKey: "common" })).toBe(6);
  });
});

describe("the compiled hit-stops (castHitStops)", () => {
  it("a basic attack's hold the controlled operator (CheckMainCharacterCondition); a battle skill's hold a teammate too", () => {
    expect(castHitStops(triggers(D), `${D}_attack3`)).toEqual([{ at: 10, held: 3, when: { controlled: true } }, { at: 23, held: 4, when: { controlled: true } }]);
    expect(castHitStops(triggers(D), `${D}_normal_skill`)).toEqual([{ at: 8, held: 3 }, { at: 43, held: 8 }]);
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
    // Attack 3's hits at 10 and 23, attack 4 from 25: 3 frames after the first hit, 4 more after the second.
    const next = op(D, "attack4");
    expect(earliestStart(ctx, st, next)).toEqual({ frame: at + 32 });
    expect([startsBy(ctx, st, next, at + 31), startsBy(ctx, st, next, at + 32)]).toEqual([false, true]);
    expect(landings(apply(ctx, st, next), op(D, "attack3"))).toEqual([10, 26]);
  });

  it("none while the enemy is away: the attack hits nothing", () => {
    const { ctx, st } = play(scenario(D, { enemyAway: [{ from: 0, to: 600 }] }), chain);
    expect(earliestStart(ctx, st, op(D, "attack4"))).toEqual({ frame: st.frame + 25 });
  });

  it("what is out already runs on: Tangtang's spouts, launched at frame 11, tick on time through her stops at 27 to 36", () => {
    const { ctx, st } = play(scenario(T), [op(T, "normal_skill")]);
    expect(castHitStops(triggers(T), `${T}_normal_skill`).map((s) => s.at)).toEqual([27, 29, 32, 34, 36]);
    const spout = data.kits.operators[T]?.skills.find((s) => s.skillId === `${T}_normal_skill`)?.hits.find((h) => h.id === "spout1");
    const landed = landedHits(advance(ctx, st, st.frame + 150)).filter((h) => h.hitId === "spout1").map((h) => h.frame - st.frame);
    expect(landed.length).toBeGreaterThan(5);
    expect(landed.every((f) => spout?.frames?.includes(f))).toBe(true);
  });
});
