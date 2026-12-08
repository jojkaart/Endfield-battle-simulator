// Kay (game 1.7; packages/data/kits/operators/chr_0040_sweetpie.json): her Picnic Snacks and talent 2's Picnic Waffle
// give SP when picked up (in-game test 114, the owner, 2026-12-01), under kit assumption kay-pickups: `none` (the
// default: a pickup is rare and costs basic attacks, the owner 2026-12-01) or `all` (the upper bound: eaten as they
// land, free). 543f's replay has one ultimate (three snacks) and one Stagger Node waffle.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { advance, apply, createContext, init, landingPathJumps, pathElapsed, replayCast, skillPaths, landedHits } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { logBuffReplay, readLogFixture } from "@efsim/logs";

const ROOT = join(import.meta.dirname, "..");
const data = loadGameData();
const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-543f9273c31e.json"));

/** The pickups' SP grants by source at the replay's end, and who obtained them (the controlled operator who touched). */
function pickupSp(assume: Readonly<Record<string, string>>): { readonly sp: Record<string, number>; readonly by: string[] } {
  const { replay } = logBuffReplay(data, fx, { assume });
  const end = replay.stateAt(Math.max(...replay.hits.map((h) => h.frame)));
  const sp: Record<string, number> = {};
  const by = new Set<string>();
  for (const [op, sources] of Object.entries(end?.spGained ?? {}))
    for (const [k, v] of Object.entries(sources)) {
      if (!/^kit:(snacks|waffle_)/.test(k)) continue;
      sp[k] = (sp[k] ?? 0) + v;
      by.add(op);
    }
  return { sp, by: [...by] };
}

describe("Kay's pickups (kay-pickups)", () => {
  it("defaults to none (the owner, 2026-12-01: rarely picked up at once), all the upper bound", () => {
    const a = (data.kits.operators["chr_0040_sweetpie"]?.assumptions ?? []).find((x) => x.id === "kay-pickups");
    expect(a?.default).toBe("none");
    expect(Object.keys(a?.readings ?? {}).sort()).toEqual(["all", "none"]);
  });

  it("all: the ultimate's three snacks and a waffle at a Stagger Node give SP, obtained by the controlled operator; none: no pickup SP", () => {
    const all = pickupSp({ "kay-pickups": "all" });
    expect(all.sp).toEqual({ "kit:snacks": 30, "kit:waffle_node": 10 });
    // Not Kay's own obtain (the snack's ObtainCostAction is on the toucher): her Sweet Deal's OnObtainAtb doesn't fire.
    expect(all.by).not.toContain("chr_0040_sweetpie");
    expect(pickupSp({}).sp).toEqual({});
  });
});

describe("Kay's combo paths by distance (G3, kay-combo-path)", () => {
  // The combo's timelineActions 4: under 4 m a jump 0 → 414, 4–6 m 0 → 185, past 6 m none; each path's hit
  // (combo_skill_projhit at 16, projhit_2 at 209, projhit_3 at 436) is that path's own, its launch (the delay buff's
  // frame) before its path's end, so a cast lands one. The simulation's path is the reading; the replay's the landing's.
  const KAY = "chr_0040_sweetpie";
  const COMBO = `${KAY}_combo_skill`;
  const full = readScenario(join(ROOT, "examples/typhoeus-arcane-liino-kay.scenario.json"));
  const kay = full.team.find((b) => b.operator === KAY);
  const scenario = (assume: Readonly<Record<string, string>>) => ({ ...full, team: kay ? [kay] : [], controlled: KAY, rotation: [], options: { crit: "never" as const, assume } });
  const landed = (assume: Readonly<Record<string, string>>, landings?: { hitId: string; nth: number; frame: number }[]) => {
    const ctx = createContext(data, scenario(assume));
    const st = advance(ctx, replayCast(ctx, init(ctx), KAY, COMBO, 30, landings ? { landings } : {}), 30 + 600);
    return { hits: landedHits(st).filter((h) => h.skillId === COMBO).map((h) => `${h.hitId}@${h.frame - 30}`), weapons: st.stacks[KAY]?.["weapons"] };
  };
  // The combo's SP (atb, natural, Sweet Deal's ATK layer on her natural skill SP) on every path: the engine's default
  // gives a skill's atb to its first hit only, which the jumped paths drop.
  const spAndLayers = (assume: Readonly<Record<string, string>>) => {
    const ctx = createContext(data, scenario(assume));
    const s0 = init(ctx);
    const st = advance(ctx, replayCast(ctx, s0, KAY, COMBO, 30), 30 + 120);
    const layers = st.buffs.filter((b) => b.owner === KAY && b.id === "wpn_lance_0017.atk").length;
    return { sp: Math.round((st.spGained?.[KAY] ? Object.values(st.spGained[KAY]).reduce((a, b) => a + b, 0) : 0) * 10) / 10, layers: layers > 0 };
  };

  it("the far path the default (30 of 45 logged landings); mid and near take their jump and land only their hit", () => {
    const a = (data.kits.operators[KAY]?.assumptions ?? []).find((x) => x.id === "kay-combo-path");
    expect(a?.default).toBe("far");
    expect(landed({})).toEqual({ hits: ["projhit@16"], weapons: 2 });
    expect(landed({ "kay-combo-path": "mid" })).toEqual({ hits: ["projhit_2@24"], weapons: 2 });
    expect(landed({ "kay-combo-path": "near" })).toEqual({ hits: ["projhit_3@22"], weapons: 2 });
  });

  it("every path's hit gives the combo's SP and Sweet Deal's ATK layer", () => {
    const far = spAndLayers({});
    expect(far.sp).toBeGreaterThan(0);
    expect(far.layers).toBe(true);
    expect(spAndLayers({ "kay-combo-path": "mid" })).toEqual(far);
    expect(spAndLayers({ "kay-combo-path": "near" })).toEqual(far);
  });

  it("a replayed cast takes the path its landing's key is on, whatever the reading", () => {
    // af7ca2c6337c 16.19 s: combo_skill_projhit_2, before this one of the kit's hits: the replay never threw that weapon.
    expect(landed({}, [{ hitId: "projhit_2", nth: 0, frame: 30 + 25 }])).toEqual({ hits: ["projhit_2@25"], weapons: 2 });
    expect(landed({ "kay-combo-path": "mid" }, [{ hitId: "projhit", nth: 0, frame: 30 + 17 }])).toEqual({ hits: ["projhit@17"], weapons: 2 });
    const skill = data.kits.operators[KAY]?.skills.find((s) => s.skillId === COMBO);
    const timing = data.skills[COMBO]?.timing;
    if (!skill || !timing) throw new Error("no combo");
    expect(landingPathJumps(timing, skill, [{ hitId: "projhit_3", nth: 0 }])).toEqual([
      { at: 0, to: 185, taken: false },
      { at: 0, to: 414, taken: true },
    ]);
    expect(landingPathJumps(timing, skill, [{ hitId: "projhit", nth: 0 }]).every((j) => !j.taken)).toBe(true);
  });

  it("the placement reads a jumped path's landing frame from the press (pathElapsed)", () => {
    const timing = data.skills[COMBO]?.timing;
    if (!timing) throw new Error("no combo");
    expect(pathElapsed(timing, 16)).toEqual({ elapsed: 16, jump: null });
    expect(pathElapsed(timing, 209)).toEqual({ elapsed: 24, jump: { at: 0, to: 185, conditional: true } });
    expect(pathElapsed(timing, 436)).toEqual({ elapsed: 22, jump: { at: 0, to: 414, conditional: true } });
    // Past the far path's 184 → 504: its tail, 184 + 6 frames after the press.
    expect(pathElapsed(timing, 510)).toEqual({ elapsed: 190, jump: null });
    // skillPaths (round 34, the round-36-error-kinds report point 3): each path and a frame's place on it.
    const paths = skillPaths(timing);
    expect(paths.map((p) => p.jump?.to ?? null)).toEqual([null, 185, 414]);
    expect(paths.map((p) => p.frameOn(209))).toEqual([null, 24, null]);
  });
});

describe("Kay's battle skill salvages only the weapons thrown", () => {
  // The salvages' condition (weapons below 3) is judged when each delayed salvage runs (frames 3, 9, 15), not at the
  // cast: judged at the cast, a cast with one weapon in hand salvaged three naives and so the forced Combustion
  // (2026-12-01, a rule list pressing it at one weapon left gained 3.6% that way). Held back until her combo's jumped
  // paths were in the kit (af7ca2c6337c's 16.19 s combo on the 4–6 m path threw the weapon its 21.2 s salvages take).
  const KAY = "chr_0040_sweetpie";
  const full = readScenario(join(ROOT, "examples/typhoeus-arcane-liino-kay.scenario.json"));
  const kay = full.team.find((b) => b.operator === KAY);
  const naivesAfter = (weapons: number): { naives: number; weapons: number } => {
    const sc = { ...full, team: kay ? [kay] : [], controlled: KAY, startStacks: { [KAY]: { weapons } }, rotation: [], options: { crit: "never" as const } };
    const ctx = createContext(data, sc);
    const st = advance(ctx, apply(ctx, init(ctx), { operator: KAY, skill: `${KAY}_normal_skill` }), 40);
    return { naives: st.stacks[KAY]?.["naives"] ?? -1, weapons: st.stacks[KAY]?.["weapons"] ?? -1 };
  };

  it("three thrown: three; two thrown: two; none thrown: none", () => {
    expect(naivesAfter(0)).toEqual({ naives: 3, weapons: 3 });
    expect(naivesAfter(1)).toEqual({ naives: 2, weapons: 3 });
    expect(naivesAfter(3)).toEqual({ naives: 0, weapons: 3 });
  });
});
