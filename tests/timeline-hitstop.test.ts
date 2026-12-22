// A hit-stop (TriggerAction timeDilation, timeline/clock.ts dilateClocks): a TimeDilationAction on the hitter's own
// time and its target's holds both clocks by the frames it takes. Shown on Laevatain's attack 1 with a hand-made
// hit-stop of 10 frames at ×0.2 (8 held), and on Typhoeus's kit (her 5th arrow's, from its BuffData: round 34).
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { advance, apply, createContext, init, replayCast, activeAt, FPS, type Build, type GameData, type KitHit, type KitTrigger, type OperatorKit, type RotationAction, type TimelineState, landedHits } from "@efsim/engine";
import { loadGameData, withKitFiles } from "@efsim/data";
import { withoutHitStops } from "./helpers/rotation.ts";

// Without the compiled hit-stops: the hand-made one alone.
const data = withoutHitStops(loadGameData());
const build = JSON.parse(readFileSync(new URL("../examples/laevatain-forgeborn.json", import.meta.url), "utf8")) as Build;
const op = build.operator;
const kit = data.kits.operators[op] as OperatorKit;
const L = "chr_0016_laevat_";
const target = { enemy: "eny_0051_rodin", level: 90 };

/** A hit-stop of 10 frames at ×0.2 (8 held) on attack 1's hits, on her clock and/or her target's. */
const hitStop = (holds: { operator: boolean; target: boolean }): KitTrigger => ({
  id: "test_hitstop", on: { event: "hit", skills: [`${L}attack1`], reaction: false }, by: "self",
  do: [{ kind: "timeDilation", buff: "buff_test_hitstop", on: "self", scales: Array.from({ length: 10 }, () => 0.2), ...holds }],
} as KitTrigger);

/** Laevatain's data with attack 1's hits changed and a hit-stop trigger added. */
function variant(change: Partial<KitHit>, triggers: KitTrigger[]): GameData {
  const skills = kit.skills.map((s) => (s.skillId === `${L}attack1` ? { ...s, hits: s.hits.map((h) => ({ ...h, ...change })) } : s));
  return { ...data, kits: { ...data.kits, operators: { ...data.kits.operators, [op]: { ...kit, skills, triggers: [...kit.triggers, ...triggers] } } } };
}
const ctxOf = (g: GameData) => createContext(g, { team: [build], target, durationFrames: 30 * 20, rotation: [], options: { crit: "never" }, startEnergy: { [op]: "full" } });
const landing = (st: TimelineState) => landedHits(st).filter((h) => h.skillId === `${L}attack1`).map((h) => h.frame);

describe("a hit-stop holds its hitter's clock and its target's (TriggerAction timeDilation)", () => {
  const plain = variant({ applies: [{ kind: "infliction", element: "fire" }] }, []);
  const both = variant({ applies: [{ kind: "infliction", element: "fire" }] }, [hitStop({ operator: true, target: true })]);
  const self = variant({ applies: [{ kind: "infliction", element: "fire" }] }, [hitStop({ operator: true, target: false })]);
  const first = (g: GameData, until = 60) => {
    const ctx = ctxOf(g);
    return { ctx, st: advance(ctx, apply(ctx, init(ctx), { operator: op, skill: `${L}attack1` }), until) };
  };
  const at = (landing(first(plain).st)[0] as number);

  it("its owner's next press waits the held frames (attack 2 in attack 1's window from its frame 10: 18)", () => {
    const next = (g: GameData) => {
      // Just after the landing (frame 6), before the cast's end: the press is placed from the state then.
      const { ctx, st } = first(g, at + 1);
      const r = apply(ctx, st, { operator: op, skill: `${L}attack2` } as RotationAction);
      return r.casts.find((c) => c.skill === `${L}attack2`)?.frame as number;
    };
    expect(next(plain)).toBe(10);
    expect(next(both) - next(plain)).toBe(8);
    expect(next(self) - next(plain)).toBe(8);
  });

  it("the target's clock: the infliction it applied runs 8 frames longer, only where the target is held", () => {
    const expiry = (g: GameData) => first(g).st.enemy.infliction?.expiresAt as number;
    expect(at).toBeLessThan(60);
    expect(expiry(both) - expiry(plain)).toBe(8);
    expect(expiry(self)).toBe(expiry(plain));
  });

  it("a delayed hit's damage on the enemy's clock is held with it", () => {
    const delayedPlain = variant({ applies: [{ kind: "infliction", element: "fire" }], enemyDelay: 10 }, []);
    const delayedBoth = variant({ applies: [{ kind: "infliction", element: "fire" }], enemyDelay: 10 }, [hitStop({ operator: false, target: true })]);
    const dmg = (g: GameData) => landing(first(g).st)[0] as number;
    expect(dmg(delayedPlain)).toBe(at + 10);
    // The trigger fires on the hit event, which a delayed hit sends with its damage: no hit-stop at its landing.
    expect(dmg(delayedBoth)).toBe(at + 10);
  });
});

describe("Typhoeus's 5th arrow's hit-stop from its BuffData (round 34)", () => {
  const T = "chr_0034_typhoea";
  const tk = data.kits.operators[T] as OperatorKit;

  it("the loader reads buff_chr_0034_typhoea_normal_skill_hitstop: 10 frames at ×0.135 easing to 1, 8 held, on her and her target", () => {
    const t = tk.triggers.find((x) => x.id === "fifth_arrow_hitstop") as KitTrigger;
    const a = t.do[0] as Extract<KitTrigger["do"][number], { kind: "timeDilation" }>;
    expect(a.scales).toHaveLength(10);
    expect(a.scales[0]).toBeCloseTo(0.135, 3);
    expect(Math.round(a.scales.reduce((x, s) => x + 1 - s, 0))).toBe(8);
    expect([a.operator, a.target]).toEqual([true, true]);
    // The burst's damage (its 10 frames on the enemy) comes 8 later in the log: the placement's frame for it.
    const burst = tk.skills.find((s) => s.skillId === `${T}_floating_attack5`)?.hits.find((h) => h.id === "burst");
    expect([burst?.enemyDelay, burst?.enemyHeld]).toEqual([10, 8]);
  });

  it("controlled, her hover ends 23 frames after the 5th shot and its burst lands 18 after; off-field 15 and no burst", () => {
    const typhoeus = JSON.parse(readFileSync(new URL("../examples/typhoeus-p5.json", import.meta.url), "utf8")) as Build;
    const hovering = (st: TimelineState) => st.buffs.some((b) => b.id === "hovering" && b.owner === T && activeAt(b, st.frame));
    const shots = (controlled: boolean) => {
      const ctx = createContext(data, { team: [typhoeus], target, durationFrames: 30 * FPS, rotation: [], options: { crit: "never" }, controlled: T });
      let st = replayCast(ctx, init(ctx), T, `${T}_normal_skill_floating_start`, 0);
      // Her held-attack pace: shots 1–4 at 40, 59, 78, 97 (each inside the last one's window), the 5th 30 after the 4th.
      const at = [40, 59, 78, 97];
      at.forEach((f, i) => {
        st = replayCast(ctx, advance(ctx, st, f), T, `${T}_floating_attack${i + 1}`, f);
      });
      const fifth = 127;
      st = replayCast(ctx, advance(ctx, st, fifth), T, `${T}_floating_attack5`, fifth);
      // Off-field from the cast on (a replayed basic attack makes its operator the controlled one): its arrow lands then.
      if (!controlled) st = { ...st, controlled: "nobody" };
      return { ctx, st, fifth };
    };
    const on = shots(true);
    expect(hovering(advance(on.ctx, on.st, on.fifth + 22))).toBe(true);
    expect(hovering(advance(on.ctx, on.st, on.fifth + 24))).toBe(false);
    const burst = landedHits(advance(on.ctx, on.st, on.fifth + 40)).find((h) => h.skillId === `${T}_floating_attack5` && h.frame > on.fifth);
    expect(burst?.frame).toBe(on.fifth + 18);
    const off = shots(false);
    expect(hovering(advance(off.ctx, off.st, off.fifth + 14))).toBe(true);
    expect(hovering(advance(off.ctx, off.st, off.fifth + 16))).toBe(false);
  });
});

describe("a timeDilation action naming a skill's own SkillData dilation (kits.ts skillDilationOf; round 52, the round-51-holds report point 2)", () => {
  const A = "chr_0012_avywen";
  /** Avywenna's kit with one trigger on her ultimate's hits doing `action`: the loaded action, or the loader's refusal. */
  const load = (action: Record<string, unknown>): Extract<KitTrigger["do"][number], { kind: "timeDilation" }> => {
    const dir = mkdtempSync(join(tmpdir(), "skill-dilation-"));
    try {
      const kit = JSON.parse(readFileSync(new URL(`../packages/data/kits/operators/${A}.json`, import.meta.url), "utf8")) as { triggers: unknown[] };
      kit.triggers.push({ id: "test_skill_hitstop", on: { event: "hit", skills: [`${A}_ultimate_skill`], reaction: false }, by: "self", do: [{ kind: "timeDilation", ...action }] });
      writeFileSync(join(dir, `${A}.json`), JSON.stringify(kit));
      const t = withKitFiles(data, [join(dir, `${A}.json`)]).kits.operators[A]?.triggers.find((x) => x.id === "test_skill_hitstop");
      return t?.do[0] as Extract<KitTrigger["do"][number], { kind: "timeDilation" }>;
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };

  it("reads a known curve and its targets (the combo's lance reach: 6 frames, 4.5 held, on her)", () => {
    const a = load({ skill: `${A}_combo_skill_lance_back_reach`, frame: 0 });
    expect(a.scales).toHaveLength(6);
    expect(a.scales.reduce((x, s) => x + 1 - s, 0)).toBeCloseTo(4.5, 0);
    expect([a.operator, a.target]).toEqual([true, false]);
  });

  it("takes an unknown named curve only with the kit's own scale (the EX lance recall's interrupt_weakness: 12 frames on her and her target)", () => {
    expect(() => load({ skill: `${A}_ultimate_skill_lance_back`, frame: 0 })).toThrow(/no known curve \(the named curve interrupt_weakness\): give `scale` \(its time scale over its 12 frames\)/);
    const a = load({ skill: `${A}_ultimate_skill_lance_back`, frame: 0, scale: 0.25 });
    expect(a.scales).toEqual(Array.from({ length: 12 }, () => 0.25));
    expect([a.operator, a.target]).toEqual([true, true]);
    expect(() => load({ skill: `${A}_combo_skill_lance_back_reach`, frame: 0, scale: 0.25 })).toThrow(/has a known curve .*drop `scale`/);
    expect(() => load({ skill: `${A}_ultimate_skill_lance_back`, frame: 5, scale: 0.25 })).toThrow(/no targeted TimeDilationAction at frame 5 \(its frames: 0\)/);
  });
});
