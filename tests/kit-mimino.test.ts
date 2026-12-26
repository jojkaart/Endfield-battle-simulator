// Mimino's kit (chr_0039_mimino, game 1.7's 2026-12-16 update, kept version 1.7.2) and her signature weapon Star of
// Tomorrow (wpn_pistol_0013): the mechanics the gap report (docs/kit-batches/batch-6/chr_0039_mimino.md) says must
// fire, on examples/mimino-chen.scenario.json. The Portable Defender (MOVE 1) swaps her battle skill to MOVE 2 and
// lets her combo open; her combo sets it off (the Armed DEF-Zone), MOVE 2 detonates it (the Temp DEF-Zone).
import { describe, expect, it } from "vitest";
import { type LandedHit, type RotationAction, type TimelineScenario, type TimelineState, landedHits } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { readScenario } from "@efsim/cli";
import { playRotation } from "./helpers/rotation.ts";

const data = loadGameData();
const M = "chr_0039_mimino";
const P = M + "_";
const C = "chr_0005_chen";
const example = readScenario(new URL("../examples/mimino-chen.scenario.json", import.meta.url).pathname);
const run = (sc: TimelineScenario, rotation: readonly RotationAction[] = sc.rotation): TimelineState => playRotation(data, sc, rotation, sc.durationFrames, { teammates: "off" });
const mine = (st: TimelineState, skill: string) => landedHits(st).filter((h) => h.operator === M && h.skillId === P + skill);
const assume = (r: Readonly<Record<string, string>>): TimelineScenario => ({ ...example, options: { ...example.options, assume: { ...example.options.assume, ...r } } });
const ampOf = (h: LandedHit) => Number(h.zones.amp.toFixed(6));

/** The example with her ultimate pressed 10 frames after her combo, over the end of its barrage: untimed, she lets the last shot out first. */
const PRESSED = 10;
const comboStart = run(example).casts.find((c) => c.operator === M && c.skill === P + "combo_skill")?.frame ?? 0;
const cutShort = { ...example, rotation: example.rotation.map((a) => (a.skill === P + "ultimate_skill" ? { ...a, at: comboStart + PRESSED } : a)) };

describe("Mimino's kit", () => {
  const st = run(example);
  const early = run(cutShort);

  it("the combo lands its 22-projectile barrage at 0.1 and the Defender shot (the display's 2.2 + 1.0), the ultimate 36 at 0.3 after its charge", () => {
    expect(mine(st, "combo_skill").map((h) => h.hitId).sort()).toEqual([...Array<string>(21).fill("projhit"), "projhit01", "projhit02"].sort());
    expect(mine(st, "ultimate_skill").filter((h) => h.hitId === P + "ult1_projhit")).toHaveLength(36);
  });

  it("the combo sets the Defender off: the explosion (battle-skill damage, the battle skill's atk_scale2 × 1.25 at P5) 37 frames after the press, her own ultimate's stop holding the bomb (docs/design/timeline.md)", () => {
    const boom = mine(early, "normal_skill").filter((h) => h.hitId === "explosion");
    expect(boom).toHaveLength(1);
    // Her ultimate comes while the bomb is out: its 60 frames of stop hold her own entity.
    expect(early.casts.find((c) => c.operator === M && c.skill === P + "ultimate_skill")?.frame).toBe(comboStart + PRESSED);
    expect(boom[0]?.frame).toBe(comboStart + 37 + 60);
  });

  it("her ultimate loses the shots of the combo's barrage not thrown yet", () => {
    const shots = (s: typeof st) => mine(s, "combo_skill").length;
    expect(shots(early)).toBeGreaterThan(0);
    expect(shots(early)).toBeLessThan(shots(st));
    expect(mine(early, "combo_skill").map((h) => h.hitId)).not.toContain("projhit02");
  });

  it("MOVE 2 only while a Defender sticks: the second MOVE 1 and MOVE 2 detonate it, MOVE 1 deals nothing", () => {
    expect(mine(st, "normal_skill").filter((h) => h.hitId !== "explosion")).toHaveLength(0);
    expect(mine(st, "normal_skillcombo")).toHaveLength(1);
    // MOVE 2 right after MOVE 1, before its Defender sticks (frame 30), is refused.
    const early = example.rotation.slice(0, 11).concat([{ operator: M, skill: P + "normal_skillcombo" }]);
    expect(() => run(example, early)).toThrow(/normal_skillcombo/);
  });

  it("the DEF-Zones' Physical Amp: Armed 0.10 for 10 s after the explosion, Temp 0.07 after MOVE 2; none under mimino-zone-reach none", () => {
    const boom = mine(st, "normal_skill").find((h) => h.hitId === "explosion");
    // Her ultimate's hits come inside the Armed DEF-Zone's 10 s (only her own hits: the teammate model is off).
    const inArmed = landedHits(st).filter((h) => h.operator === M && boom && h.frame > boom.frame && h.frame < boom.frame + 300);
    expect(inArmed.length).toBeGreaterThan(0);
    expect(new Set(inArmed.map(ampOf))).toEqual(new Set([1.1]));
    // MOVE 2 inside the Armed DEF-Zone's 10 s: the Armed one (priority 1) keeps acting; after it, the Temp one's 0.07.
    expect(mine(st, "normal_skillcombo").map(ampOf)).toEqual([1.1]);
    const late = example.rotation.map((a) => (a.skill === P + "normal_skill" && a !== example.rotation[0] ? { ...a, at: 16 * 30 } : a.skill === P + "normal_skillcombo" ? { ...a, at: Math.round(17.2 * 30) } : a));
    const st2 = run(example, late);
    const move2 = mine(st2, "normal_skillcombo")[0];
    expect(move2 && ampOf(move2)).toBe(1.07);

    const none = run(assume({ "mimino-zone-reach": "none" }));
    expect(new Set(landedHits(none).map(ampOf))).toEqual(new Set([1]));
  });

  it("the ultimate's Physical Susceptibility: 0.11 at P5 plus her Will × 0.0002 (at most 0.12), before its own hit", () => {
    const hit = mine(st, "ultimate_skill").find((h) => h.hitId === "hit");
    const s = Number(((hit?.zones.susceptibility ?? 1) - 1).toFixed(6));
    expect(s).toBeGreaterThan(0.11);
    expect(s).toBeLessThanOrEqual(0.23);
  });

  it("Star of Tomorrow: her Vulnerable stacks give the team Physical DMG +dmg_up (one layer at a time)", () => {
    const boom = mine(early, "normal_skill").find((h) => h.hitId === "explosion");
    const withIt = landedHits(early).filter((h) => h.operator === M && h.modifiers.some((m) => m.source.includes("Star of Tomorrow")));
    // From her first Vulnerable on (abilityEvent 206 runs before the output of the hit that gives it): the ultimate's
    // Lift, which comes before the explosion her own stop holds.
    const lift = mine(early, "ultimate_skill").find((h) => h.hitId === "hit");
    expect(lift && boom && lift.frame < boom.frame).toBe(true);
    expect(withIt[0]?.frame).toBe(lift?.frame);
    // Chen's hits before any Vulnerable of Mimino's don't have it.
    expect(landedHits(early).filter((h) => h.operator === C && lift && h.frame < lift.frame).some((h) => h.modifiers.some((m) => m.source.includes("Star of Tomorrow")))).toBe(false);
  });
});
