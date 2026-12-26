// `efsim kit <operator>` (packages/cli/src/commands/kit.ts): the compiled kit with each skill's timing and hits' frames.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { landingFrames } from "@efsim/logs";
import { hitTriggerLines, kitView, swapLines } from "../packages/cli/src/commands/kit.ts";
import { assumptionsList } from "../packages/cli/src/commands/assumptions.ts";
import { heldFrames } from "../packages/cli/src/gamedata.ts";

const data = loadGameData();

describe("efsim kit", () => {
  it("prints an operator's skills by name with their timing and each hit's landing frames", () => {
    const text = kitView(data, "Si", /attack5$/);
    const kit = data.kits.operators["chr_0036_jsspsi"];
    const hit = kit?.skills.find((s) => s.skillId === "chr_0036_jsspsi_attack5")?.hits[0];
    expect(hit).toBeDefined();
    expect(text).toContain("chr_0036_jsspsi_attack5 (basic)");
    expect(text).toMatch(/duration \d+ frames \(\d+\.\d\d s\), uncuttable to frame \d+/);
    expect(text).toContain(`frames ${(landingFrames(hit as NonNullable<typeof hit>) ?? []).join(",")}`);
    expect(text).not.toMatch(/^Buffs:/m);
    expect(kitView(data, "chr_0036_jsspsi")).toMatch(/^Buffs:\n {2}\S+ "/m);
    expect(() => kitView(data, "nobody-at-all")).toThrow(/no operator is called or has an id with "nobody-at-all"/);
  });

  // Round 26 (the Kay combo-paths report point 2): each hit's SP, and where the skill's own goes by default.
  it("prints each hit's SP, and a skill's default SP on its first hit", () => {
    expect(kitView(data, "Kay", /combo_skill$/)).toMatch(/projhit_2 .*; sp "atb" \(before its damage\)/);
    const kit = data.kits.operators["chr_0036_jsspsi"];
    const none = kit?.skills.find((s) => s.hits.length && !s.hits.some((h) => h.sp !== undefined));
    expect(none).toBeDefined();
    expect(kitView(data, "Si", new RegExp(`${none?.skillId}$`))).toContain(`SP: no hit names it, so the engine gives the skill's own (its atb, if any) to its first hit, ${none?.hits[0]?.id}`);
  });
});

describe("efsim kit: paths and triggers' actions (round 10)", () => {
  it("prints a skill's ends and the triggers' jumps on it (Snowshine's battle skill: the counter's jump, the end at 106)", () => {
    const text = kitView(data, "Snowshine");
    expect(text).toMatch(/chr_0014_aurora_normal_skill \(battle\)[^\n]*\n(?: {6}[^\n]*\n)*? {6}paths: ends at frame 106;[^\n]*trigger counter \(on \{"event":"attacked"\}\) jumps it from frame 0 until 51 to 107/);
    expect(text).toMatch(/^ {2}counter: on \{"event":"attacked"\}; by self\n {6}jump chr_0014_aurora_normal_skill: from frame 0 until 51 to 107$/m);
  });

  // The data sets Wulfgard's flag on frame 0, before his own Heat; Rossi's is set on 35 (round 134).
  it("says when a kit jump's condition is judged", () => {
    expect(kitView(data, "Wulfgard", /_normal_skill$/)).toMatch(/kit: jump at frame 31 if \{[^\n;]*\}, judged at the cast's start;/);
    expect(kitView(data, "Rossi", /_normal_skill$/)).toMatch(/kit: jump at frame 37 [^\n;]*, judged at the cast's start and again 35 frames after it \(trigger follow_attack_check\)/);
  });

  it("prints a trigger's hits as a skill's, with their conditions (Si's Artful Intent bursts)", () => {
    const text = kitView(data, "Si");
    expect(text).toMatch(/^ {6}hits if \{"buffActive":"inksoul"\}:\n {8}burst_inksoul "[^"]+"; frames \d+; battle cryst; keys /m);
    expect(text).toMatch(/^ {6}endBuff: buff inksoul$/m);
  });

  it("prints a choice's options with their weights and actions (Purrchena's giftbox)", () => {
    expect(kitView(data, "Purrchena")).toMatch(/^ +choose one:\n +option 1, weight [^\n]+:\n +\S/m);
  });
});

describe("efsim kit: skill groups and applications", () => {
  it("marks an enhanced basic attack by its skill group and lists each hit's applications", () => {
    const text = kitView(data, "Laevatain", /ult_attack[13]$/);
    expect(text).toContain("chr_0016_laevat_ult_attack1 (basic; skill group ultimate: an enhanced basic attack)");
    expect(text).toMatch(/applies infliction fire/);
  });

  // Round 70 (the round-69-fire-chains report point 3): the data's own timer of a swapped-in skill, beside its gate.
  it("prints the data's swap that puts a skill in its slot: its owner, timer and the buff whose end finishes it", () => {
    const text = kitView(data, "Laevatain", /normal_skill_during_ult$/);
    expect(text).toMatch(/ {6}available if \{"buffActive":"twilight"\}\n {6}swapped in by buff buff_chr_0016_laevat_ring_start_asset \(buffEvent 5\): battle slot, back to normal_skill; duration 15 s, lifeTimeType 2; ends with buff buff_chr_0016_laevat_ring_start_asset/);
    const zhuang = kitView(data, "Zhuang Fangyi", /combo_skill_ult$/);
    expect(zhuang).toMatch(/swapped in by buff buff_chr_0030_zhuangfy_ult_base \(buffEvent 5\): combo slot; duration 10 s, lifeTimeType 2; .*takes the replaced skill's cooldown progress/);
    expect(swapLines([{ folder: "SkillData", file: "x_skill", at: "frame 3", slot: undefined, target: "t", reverts: null, duration: "key d (default 6)", lifeTimeType: null, inheritsCooldown: false, disabled: true }], "t")).toEqual(["      swapped in by skill x_skill (frame 3): slot ? slot; duration key d (default 6) (disabled in the data)"]);
  });
});

describe("efsim kit: what the compiler made of each time dilation", () => {
  it("shows Arcane's combo reset, its priority, and the layer-1 dilation it drops", () => {
    const text = kitView(data, "Arcane", /_combo_skill$/);
    expect(text).toMatch(/time dilations: .*frame 9 dilation layer 0 \(RESETto1\) priority -?\d+: reset/);
    expect(text).toMatch(/layer 1 \(own curve\) priority -?\d+: dropped: layer 1/);
  });

  it("gives the world frames each slow-down holds, and a skill's several together at the lowest scale", () => {
    // Rossi's combo_3: 12 and 19 frames from frame 0 hold 11.9 and 12.5 (the combo curve ramps), not 7 apart.
    const text = kitView(data, "Rossi", /_combo_3_skill$/);
    expect(text).toMatch(/slow-downs from frame 0 \(12 frames, lowest 0\.01, holds 11\.9\), 0 \(19 frames, lowest 0\.01, holds 12\.5\), 212 \(19 frames, lowest 0\.01, holds 12\.5\) \(together 26\.0 frames held at the lowest scale\)/);
    expect(heldFrames([{ from: 0, scales: [0, 0, 0.5] }, { from: 1, scales: [0.5, 0, 1] }])).toEqual({ each: [2.5, 1.5], together: 3 });
  });
});

describe("efsim assumptions", () => {
  it("lists every open assumption with its readings and default, filtered by a regex", () => {
    const all = assumptionsList(data);
    expect(all).toMatch(/^\d+ open assumption\(s\)/);
    expect(all).toMatch(/^control-immunity {2}\(the engine \(assumptions\.ts\); waits on \d+\)$/m);
    expect(all).toMatch(/^hidden-holds {2}\(the log replay \(engine replay-assumptions\.ts\); waits on \d+\)$/m);
    // The evidence from docs/design/assumptions.md, indented under its reading (round 19).
    expect(assumptionsList(data, /^break-hold$/)).toMatch(/^ {2}\* 14f: .*\n {6}the Stagger Node's own dilation/m);
    expect(all).toMatch(/^ {2}\* \S+: /m);
    const one = assumptionsList(data, /^buff-in-stop$/);
    expect(one).toMatch(/^1 open assumption/);
  });

  it("marks a simulation-only reading under --readers (round 56)", () => {
    expect(assumptionsList(data, /^combo-queue$/, [])).toMatch(/^ {2}simulation only: the log check never reads it/m);
    expect(assumptionsList(data, /^combo-queue$/)).not.toMatch(/simulation only/);
    expect(assumptionsList(data, /^buff-in-stop$/, [])).not.toMatch(/simulation only/);
  });
});

describe("efsim kit: a cooldown's clock and its mechanism (cooldown-clock report point 3)", () => {
  it("prints an equipment kit by id, each cooldown with the game's mechanism the compiler found (KitTrigger.cooldownFrom)", () => {
    const sword = kitView(data, "suit_phy01");
    expect(sword).toMatch(/^suit_phy01: the compiled equipment kit/);
    expect(sword).toMatch(/cooldown "duration" on the world's clock \(held by stops and holds\): a CD timer \(AddGlobalCDTimer\) in passive_equipsuit_physuit_01, length key duration/);
    expect(data.kits.equipment["suit_phy01"]?.triggers[0]?.cooldownFrom).toEqual([{ kind: "globalCd", source: "passive_equipsuit_physuit_01", length: "duration" }]);
    // A timed marker runs on raw time, and a cooldown the data doesn't show says so.
    const xaihi = kitView(data, "Xaihi");
    expect(xaihi).toMatch(/cooldown 0\.3 on raw time: a timed marker \(CreateTimedMarker\) in chr_0011_seraph_normal_skill, length 0\.3 s/);
    expect(xaihi).toMatch(/cooldown 0\.3 on raw time: none in the data /);
  });
});

describe("efsim kit: costs (round 24)", () => {
  it("prints a skill's cooldown and cost at level 12, the levels that differ, and the kit triggers that change its cooldown", () => {
    // The combo-windows report point 2: 3f78's Arcane combo 0.83 s early took a scratch script over levels[].coolDown.
    const text = kitView(data, "Arcane", /combo_skill$/);
    expect(text).toMatch(/^ {6}costs at level 12: cooldown 18 s, no cost; other levels: 1–8 cooldown 20 s, no cost; 9–11 cooldown 19 s, no cost/m);
    expect(text).toMatch(/^ {6}cooldown changed by: p5_cooldown \(self: fraction [^)]*\); Si's ultimate_effects \(\{"slot":0\}/m);
    expect(kitView(data, "Arcane", /combo_skill$/, true)).toMatch(/per level: 1 cooldown 20 s, no cost; 2 cooldown 20 s/);
    // Basic attacks (no cooldown, no cost) have no costs line.
    expect(kitView(data, "Si", /attack5$/)).not.toMatch(/costs at level/);
  });
});

describe("efsim kit: energy (round 44)", () => {
  // The round-43-resources report point 2: Arcane's bar took the kit JSON and a grep for blocksEnergy.
  it("prints a skill's energy grants, its team energy and block, the triggers on it, and the buffs that block energy", () => {
    expect(kitView(data, "Arcane", /combo_skill$/)).toMatch(/^ {6}energy: its hits touch usp \(10 at level 12\) \(source `hits`/m);
    expect(kitView(data, "Arcane", /combo_skill$/)).toMatch(/touch .*; energy "usp"/);
    expect(kitView(data, "Arcane", /normal_skill$/)).toMatch(/^ {6}energy: its SP cost's natural part ×0\.065 to each teammate/m);
    expect(kitView(data, "Arcane", /ultimate_skill$/)).toMatch(/energy: blocks its operator's gain for [\d.]+ s after the cast \(energyBlockSeconds\); trigger cluster_strike \+0\.5 × the bar, not scaled by Ultimate Gain Efficiency, given through a block/);
    expect(kitView(data, "Arcane")).toMatch(/^ {2}gloompurge_arcana .*, blocks its owner's energy gain while active \(blocksEnergy\)$/m);
    // A basic attack gives no energy of its own.
    expect(kitView(data, "Si", /attack5$/)).not.toMatch(/ {6}energy:/);
  });

  // Round 50, the round-49-combo-gates report point 2: an end on Typhoeus's combo hits fired on the Barrage Array's ticks.
  it("says a `hit` trigger on a skill fires on its entity's ticks (the skill's hit line, and a trigger naming it)", () => {
    expect(kitView(data, "Typhoeus", /_combo_skill$/)).toMatch(/^ {6}area "Barrage Array tick \(×18\)".*on the world's clock \(an entity's ticks: a `hit` trigger on its skill fires on each\)/m);
    const kit = data.kits.operators["chr_0034_typhoea"];
    if (!kit) throw new Error("no Typhoeus kit");
    const lines = hitTriggerLines({ id: "t", on: { event: "hit", skills: ["chr_0034_typhoea_combo_skill"] }, do: [] } as unknown as Parameters<typeof hitTriggerLines>[0], kit);
    expect(lines).toEqual([expect.stringMatching(/fires on every hit of chr_0034_typhoea_combo_skill, its entity's ticks too: first_arrow, arrow ×6, area ×18 \(an entity's ticks, on the world's clock\)/)]);
    expect(hitTriggerLines({ id: "t", on: { event: "cast", skills: ["chr_0034_typhoea_combo_skill"] }, do: [] } as unknown as Parameters<typeof hitTriggerLines>[0], kit)).toEqual([]);
  });
});
