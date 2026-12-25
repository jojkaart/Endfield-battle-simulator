// Liino's kit (chr_0035_liino): what the data says her stances leave behind, on the example scenario's builds
// (examples/liino-laevatain.scenario.json).
import { describe, expect, it } from "vitest";
import { advance, apply, applyNow, createContext, init, type LandedHit, type RotationAction, type TimelineScenario, type TimelineState, landedHits } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { readScenario } from "@efsim/cli";

const data = loadGameData();
const LI = "chr_0035_liino";
const LA = "chr_0016_laevat";
const example = readScenario(new URL("../examples/liino-laevatain.scenario.json", import.meta.url).pathname);
const scenario: TimelineScenario = { ...example, controlled: LA, options: { ...example.options, teammateAttacks: false } };
/** `at` in seconds. */
const act = (op: string, skill: string, at: number): RotationAction => ({ operator: op, skill: `${op}_${skill}`, at: Math.round(at * 30) });
const run = (rotation: readonly RotationAction[], until: number): TimelineState => {
  const ctx = createContext(data, scenario);
  let s = init(ctx);
  for (const a of rotation) s = apply(ctx, s, a);
  return advance(ctx, s, Math.max(s.frame, until));
};
const from = (h: LandedHit | undefined, text: string) => (h?.modifiers ?? []).filter((m) => m.source.includes(text));

describe("Liino: Vocalist Stance's team ATK ends with the stance", () => {
  const STANCE = "Vocalist Stance (battle skill): team ATK";
  const attacks = (s: TimelineState) => landedHits(s).filter((h) => h.operator === LA && h.skillId === `${LA}_attack1`);

  it("at End Stance, with no linger (normalskill_buff_atkup's on-finish buff_chr_0035_liino_atkup_finishtime is disabled)", () => {
    // Battle skill at 0, Laevatain's attack 1 at 2 s, End Stance at 4 s, her attack 1 at 6 s (each lands a few frames later).
    const s = run([act(LI, "normal_skill", 0), act(LA, "attack1", 2), act(LI, "normal_skill_end", 4), act(LA, "attack1", 6)], 8 * 30);
    expect(attacks(s).map((h) => [Math.round(h.frame / 30), from(h, STANCE).length, from(h, "after it ends").length])).toEqual([[2, 1, 0], [6, 0, 0]]);
  });
});

describe("Liino: Cosmovoice starts at her ultimate's frame 77", () => {
  const amp = (s: TimelineState) => s.buffs.find((b) => b.owner === LI && b.id === "cosmovoice_amp");

  it("on its own: at frame 77, the end of its time stop (buff_chr_0035_liino_ultskill_music_tag)", () => {
    expect(amp(run([act(LI, "ultimate_skill", 0)], 100))?.appliedAt).toBe(77);
  });

  it("with another ultimate's time stop starting inside hers and running on past it: still at 77 (dbaee23b801d: Xaihi's ultimate at 7606 ms, Cosmovoice at 8258 ms)", () => {
    // Laevatain's ultimate 1.5 s into Liino's: her stop holds Liino only from Liino's own stop's end, after what's due then.
    const s = run([act(LI, "ultimate_skill", 0), act(LA, "ultimate_skill", 1.5)], 200);
    expect(s.casts.filter((c) => c.skill === `${LA}_ultimate_skill`)).toHaveLength(1);
    expect(amp(s)?.appliedAt).toBe(77);
  });
});

describe("Liino: Vocalist Stance's volley is a 10 s timer, not a reaction's (in-game test 26)", () => {
  // buff spelllnfliction_extraattack: triggerInterval atk_trigger (10 s), first tick at once (frame 45); its tick's
  // reaction check (CheckBuffIdInContext spelllnfliction_hit) has isEnable false. No teammate attacks: no reaction.
  it("fires at the battle skill's frame 45 and every 10 s after, with no reaction in the fight, and lands a measured flight later", () => {
    const s = run([act(LI, "normal_skill", 0)], 34 * 30);
    expect(s.reactions).toHaveLength(0);
    const volleys = landedHits(s).filter((h) => h.operator === LI && h.hitId === "volley");
    const firsts = volleys.filter((h, i) => i % 6 === 0).map((h) => h.frame);
    expect(volleys).toHaveLength(24);
    expect(firsts).toEqual([45 + 41, 345 + 41, 645 + 41, 945 + 41]);
  });

  /** Pressed after a battle skill at 0 whatever the press would wait for (a combo's window, energy): the volley's landings. */
  const pressed = (skill: string, frame: number) => {
    const ctx = createContext(data, scenario);
    let s = init(ctx);
    for (const [at, id] of [[0, "normal_skill"], [frame, skill]] as const) s = applyNow(ctx, advance(ctx, s, at), { operator: LI, skill: `${LI}_${id}`, at });
    s = advance(ctx, s, 600);
    return { casts: s.casts, volleys: landedHits(s).filter((h) => h.operator === LI && h.hitId === "volley").map((h) => h.frame) };
  };

  // Known model error 7 until round 129: what ends the launchers (normalskill_music_animation_hitl / hitr) drops a
  // volley still to launch, 28 frames after its tick, never one in the air.
  it.each([
    ["her combo", "combo_skill"],
    ["End Stance", "normal_skill_end"],
    ["her ultimate", "ultimate_skill"],
  ])("%s 27 frames after a tick drops the volley, 28 after it leaves it in the air", (_, skill) => {
    const second = (after: number) => pressed(skill, 345 + after).volleys.length - 6;
    expect([second(27), second(28)]).toEqual([0, 6]);
  });

  it("a tick inside her combo throws its volley after the stance resumes at the combo's frame 67 (bdf2 10.87 s, 4bfc 38.90 and 124.97 s, a7a7 20.87 s, 9847 99.03 s)", () => {
    const { casts, volleys } = pressed("combo_skill", 300);
    // The combo at 300 is still running at the tick, and her stance goes on before the volley leaves.
    expect(casts.some((c) => c.skill === `${LI}_normal_skill_combo` && c.frame < (volleys[6] ?? 0) - 13)).toBe(true);
    expect(volleys).toHaveLength(12);
  });
});

describe("Liino: whom her soundwaves heal (kit assumption liino-soundwave-reach; her weapon's Medicant layers)", () => {
  // Round 61 (scripts/probes/liino/soundwave-reach.ts): each Vocalist tick reached the controlled operator at 0.73 of
  // the ticks and each other teammate at 0.39 in the logs; the kit until then healed every teammate at every tick.
  // Typhoeus controlled, Arcane and Perlica beside her: one battle skill, its stance's ticks every 3 s for 60 s.
  const team = readScenario(new URL("../examples/typhoeus-arcane-liino-perlica.scenario.json", import.meta.url).pathname);
  const [TY, AR, PE] = ["chr_0034_typhoea", "chr_0032_lizhiyan", "chr_0004_pelica"];
  /** Each teammate's Medicant applications (frames) over the stance, under a reading and a seed. */
  const layers = (reading: string, seed: number) => {
    const sc: TimelineScenario = { ...team, controlled: TY, options: { ...team.options, teammateAttacks: false, seed, assume: { ...team.options.assume, "liino-soundwave-reach": reading } } };
    const ctx = createContext(data, sc);
    let s = apply(ctx, init(ctx), act(LI, "normal_skill", 0));
    const seen = new Map<string, Set<number>>([TY, AR, PE].map((o) => [o, new Set<number>()]));
    for (let f = 30; f <= 60 * 30; f += 30) {
      s = advance(ctx, s, f);
      for (const b of s.buffs) if (b.owner === LI && b.id === "wpn_lance_0014.atk") seen.get(b.recipients?.[0] ?? "")?.add(b.appliedAt);
    }
    return seen;
  };

  it("team: every tick gives every teammate a layer", () => {
    const seen = layers("team", 1);
    const ticks = (seen.get(TY) as Set<number>).size;
    expect(ticks).toBeGreaterThanOrEqual(19);
    expect([AR, PE].map((o) => seen.get(o)?.size)).toEqual([ticks, ticks]);
  });

  it("logged: the controlled operator at about 0.73 of the ticks, the others together at about 0.39", () => {
    const all = layers("team", 1).get(TY)?.size as number;
    let [ty, ar] = [0, 0];
    for (let seed = 1; seed <= 100; seed++) {
      const seen = layers("logged", seed);
      const [t, a, p] = [TY, AR, PE].map((o) => seen.get(o) as Set<number>);
      // One roll a tick: the others are reached together, and only when the controlled operator is.
      expect([...(a as Set<number>)]).toEqual([...(p as Set<number>)]);
      expect([...(a as Set<number>)].every((f) => t?.has(f))).toBe(true);
      ty += t?.size ?? 0;
      ar += a?.size ?? 0;
    }
    expect(ty / (100 * all)).toBeCloseTo(0.73, 1);
    expect(ar / (100 * all)).toBeCloseTo(0.39, 1);
  });
});

describe("Liino: Cosmovoice's beats are its song's ticks (buff ultskill_music_damage)", () => {
  // Ticks every ultmusic_trigger (1.5 s) from frame 77, first at once; ten (the logs': 4bfc6f3e84b8, 4d60e7fe92c2,
  // 984748cfa662), none at Cosmovoice's end (527); the finale at the ultimate's frame 508.
  // The first beat is the ultimate's own (trigger ult_song at frame 77, first_beat), the rest the song buff's ticks.
  const of = (s: TimelineState, ...hitIds: string[]) => landedHits(s).filter((h) => h.operator === LI && hitIds.includes(h.hitId)).map((h) => h.frame);

  it("ten beats 45 frames apart from frame 77, then the finale at 508", () => {
    const s = run([act(LI, "ultimate_skill", 0)], 20 * 30);
    expect(of(s, "first_beat")).toEqual([77]);
    expect(of(s, "first_beat", "beats")).toEqual([77, 122, 167, 212, 257, 302, 347, 392, 437, 482]);
    expect(of(s, "finale")).toEqual([508]);
  });

  it("End Stance ends them: no beat after it, no finale", () => {
    const s = run([act(LI, "ultimate_skill", 0), act(LI, "normal_skill_end", 8)], 20 * 30);
    expect(of(s, "first_beat", "beats")).toEqual([77, 122, 167, 212]);
    expect(of(s, "finale")).toEqual([]);
  });
});
