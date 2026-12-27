// `efsim gamedata tree / who` (packages/cli/src/gamedata.ts): the compact tree of a raw data file and the reverse
// index of who names a buff.
import { describe, expect, it } from "vitest";
import { atJsonPath, buffCreators, curveView, dataTree, eventHandlers, findActions, formatFound, formatHandlers, formatTargetedDilations, gamedataTree, noneFound, parseJsonPath, renderTree, shortType, targetedDilations, whoMentions } from "../packages/cli/src/gamedata.ts";
import { formatTagQuery, queriesNear, queriesOfTag } from "../packages/cli/src/gametags.ts";
import { deadKitBuffs } from "../packages/cli/src/commands/kit-census.ts";
import { actionsOfType, buffActions, dilationCurve, loadEnemyAliases, loadGameData, type EnemyAlias } from "@efsim/data";
import type { GameData } from "@efsim/engine";
import { enemyModifierLines, enemyView, fillParams, stageBuffCandidates, stagesView } from "../packages/cli/src/enemyview.ts";
import { textView } from "../packages/cli/src/textview.ts";
import gamedataCommand from "../packages/cli/src/commands/gamedata.ts";

// Round 19 (the slug report point 1, the Camille report point 5): an enemy's tables and its stage's text; an id with no
// file of its own (an ability entity) answered by the actions that name it.
describe("gamedata enemy and an ability entity's tree", () => {
  const data = loadGameData();
  it("prints Hard 33's stage text (several slugs: 'They are legion') and the log's total in Max HPs", () => {
    const v = enemyView(data, "6339");
    expect(v).toMatch(/^eny_0129_slwood_hdg033 \(Woodcraft Slug\), the enemy of 6339 at level 90$/m);
    expect(v).toMatch(/EnemyTable: template eny_0129_slwood/);
    expect(v).toMatch(/the log's total: \d+ = 9\.600 × Max HP/);
    expect(v).toMatch(/indie_hard033_s "Critters That Dig: Agony" \(level 90/);
    expect(v).toMatch(/description: .*They are legion/);
    expect(v).toMatch(/features: .*Mist/);
    expect(v).toMatch(/with "slwood" in their name: BuffData\/buff_common_mini_poise_break_slwood/);
    // Round 25 (the stage-SP report point 2): the fight's stage first, marked, and where the fixture says it.
    expect(v).toMatch(/the fight's is indie_hard033_s \(the fixture's stage field, from the log\)/);
    expect(v).toMatch(/^ {4}THE FIGHT'S STAGE indie_hard033_s /m);
  });

  // Round 28 (the stages report point 2): a stage's paramList filled into its text, the keys the project reads marked.
  it("fills a stage's params into its feature text and marks the keys read (c703's Tower 24)", () => {
    expect(fillParams("SP Regen Rate: {atb:0%}", new Map([["atb", -0.3]]))).toBe("SP Regen Rate: −30% [atb -0.3]");
    expect(fillParams("recover {atb1:0} SP, {other:0}", new Map([["atb1", 10]]))).toBe("recover 10 [atb1 10] SP, {other:0}");
    const v = enemyView(data, "c703");
    expect(v).toMatch(/recover 10 \[atb1 10\] SP/);
    expect(v).toMatch(/params: atb1 10 \(read: status rules of buff_tower_023_no_guard_on_consume_inflict_enemy, stageRules\.ts\)/);
  });

  // Round 29 (the round-30 stages report point 2; backlog after round 28 point 5): a stage's candidate buffs by their
  // blackboard keys, and every stage with a paramList key.
  it("ranks a stage's candidate buffs by their keys: those whose every key is the stage's first", () => {
    const bb = new Map([
      ["buff_tower_025_combo_cd_down_on_combo", [{ key: "cd", dynamic: false }, { key: "max_stack", dynamic: false }, { key: "dmg", dynamic: false }, { key: "atb", dynamic: false }]],
      ["buff_tower_021_atb_gain_up", [{ key: "atb", dynamic: true }]],
      ["buff_tower_eny_get_atb_and_art_intensity_mark", [{ key: "atb", dynamic: false }, { key: "art_intensity", dynamic: false }]],
      ["buff_chr_0004_pelica_talent_1", [{ key: "atb", dynamic: false }]],
    ]);
    expect(stageBuffCandidates(["atb"], bb).map((c) => [c.buff, c.within])).toEqual([["buff_tower_021_atb_gain_up", true], ["buff_tower_025_combo_cd_down_on_combo", false], ["buff_tower_eny_get_atb_and_art_intensity_mark", false]]);
    expect(stageBuffCandidates(["dmg", "cd", "max_stack", "atb"], bb)[0]?.buff).toBe("buff_tower_025_combo_cd_down_on_combo");
    expect(enemyView(data, "802e")).toMatch(/candidate stage buffs by their keys \(an inference[^\n]*\): buff_tower_021_atb_gain_up \[atb\*\], /);
  });

  it("lists every stage with a paramList key, its feature lines filled (gamedata stages --params)", () => {
    const v = stagesView("atb");
    expect(v).toMatch(/^indie_battletower021_ex "[^"]+": atb -0\.3\n {4}- SP Regen Rate: −30% \[atb -0\.3\]\.$/m);
    expect(v).toMatch(/^indie_battletower025_ex "[^"]+": dmg 0\.5, cd 0\.04, max_stack 40, atb 10$/m);
    expect(v).not.toMatch(/atb_max/);
  });

  // Round 135: Hard 11's boss takes a fifth of the Stagger outside its phase, and the view had said nothing of it.
  it("follows the buffs an enemy has from birth, and says of each modifier which loader reads it, or that none does", () => {
    const aliases = loadEnemyAliases("rmxlinux");
    const of = (id: string) => enemyModifierLines(aliases[id] as EnemyAlias, data.enemies[id]).join("\n");
    const calm = "buff_eny_0090_wgabyss_State_Normal_hdg010 (by buff_eny_0090_wgabyss_State_Normal): PoiseDamageTakenScalar 0.2 in formulaItem 4";
    const hard11 = enemyView(data, "c6d8");
    expect(hard11).toContain("buff_eny_0091_wgshoal_hdg010 (born): PoiseRecTimeScalar 0.8 in formulaItem 1: read (loadBornStaggerScales)");
    expect(hard11).toContain(`${calm}: read (loadBreakPhases, outside its phase)`);
    expect(hard11).not.toMatch(/: NOT READ$/m);
    // The story's variant has the same passive skill and no phase that any loader reads.
    expect(of("eny_0090_wgabyss")).toContain(`${calm}: NOT READ`);
    // A value its creator may set, and factors on the damage; a number shield only where one is read.
    expect(of("eny_0120_klbear_cc")).toMatch(/buff_eny_0120_klbear_angry_fx \(by [^)]*\): ATK 0\.1 \[ratio_atk, its default\] in formulaItem 1: NOT READ/);
    expect(of("eny_0120_klbear_cc")).toContain("buff_eny_0120_klbear_skill06 (by buff_eny_0120_klbear_born_cc): damage taken -0.9 [ratio_damagetaken, its default] in ProdCalcZone, on a condition: NOT READ");
    expect(of("eny_0127_bigents")).toMatch(/buff_common_eny_numshield \(by [^)]*\): damage taken -9999 in ProdCalcZone: read \(the number shield above\)/);
    expect(of("eny_0128_babyents")).toMatch(/buff_common_eny_numshield \(by [^)]*\): damage taken -9999 in ProdCalcZone: NOT READ/);
    // What isn't fetched is said, never taken for nothing.
    expect(of("eny_0120_klbear_tower015")).toContain("not known, not fetched: buff_eny_klcommon_mech");
    expect(of("eny_0075_lbroshan_tower024")).toContain("what a passive one gives (SkillData eny_0075_lbroshan_*)");
  });

  it("marks the stages that only list the enemy's template, at other levels, as not the fight's", () => {
    const v = enemyView(loadGameData(), "0eef");
    expect(v).toMatch(/the fight's is indie_hard021_s \(the one stage listing the enemy id at its level: the fixture doesn't say\)/);
    expect(v).toMatch(/dung01_takestwo006 "[^"]+" \(level 50; doesn't list eny_0102_hstiger2_hdg021 at 90: not this fight's/);
  });

  it("answers an ability entity's id with its spawn actions and the skill each runs", () => {
    const v = gamedataTree("abilityentity_chr_0033_camille_normal_skill");
    expect(v).toMatch(/no BuffData or SkillData file of that name \(an ability entity/);
    expect(v).toMatch(/SkillData\/chr_0033_camille_normal_skill_projhit {2}SpawnAbilityEntity {2}\[frame 0\] {2}.*abilityEntitySkillId chr_0033_camille_normal_skill_abilityrange_first/);
    expect(v).toMatch(/its skill chr_0033_camille_normal_skill_abilityrange_first: a file of its own/);
    expect(gamedataTree("no_such_id_anywhere")).toMatch(/no fetched file names it either/);
  });
});

describe("the data-file tree", () => {
  const file = {
    id: "buff_x",
    lifeType: 0,
    duration: { useBlackboardKey: true, blackboardKey: "duration", value: 3 },
    iconConfig: { _spritePath: "icon" },
    buffEventAction: [
      {
        buffEvent: 0,
        actions: [{ actionData: [
          { $type: "Beyond.Gameplay.Core.CreateBuffAction+Data, Gameplay.Beyond", buffs: [{ buffId: "buff_y" }], count: { useBlackboardKey: false, blackboardKey: {}, value: 1 } },
          { $type: "Beyond.Gameplay.Core.PlaySoundAction+Data, Gameplay.Beyond", sound: "x" },
          { $type: "Beyond.Gameplay.Core.CompareFloat+Data, Gameplay.Beyond", compare: 3, lhs: 1, isEnable: false },
        ] }],
      },
    ],
  };

  it("names types and enums, reads value fields, marks disabled actions, leaves out presentation and defaults", () => {
    expect(shortType("Beyond.Gameplay.Core.SpeedupAction+Data, Gameplay.Beyond")).toBe("SpeedupAction");
    const text = renderTree(dataTree(file, "buff_x"));
    expect(text).toContain("duration: key duration (default 3)");
    expect(text).toContain("lifeType 0 (timed)");
    expect(text).toContain("buffEvent 0 (on start)");
    expect(text).toContain("CreateBuffAction  count: 1");
    expect(text).toContain("buffId buff_y");
    // A disabled action is said to be one (it does nothing in the game), not left out as a default.
    expect(text).toContain("CompareFloat  DISABLED (isEnable false), compare 3 (>=), lhs 1");
    expect(text).not.toMatch(/PlaySound|iconConfig/);
  });

  it("says a branch holds nothing but presentation instead of dropping it (round 10)", () => {
    const branch = { $type: "Beyond.Gameplay.Core.IfElseAction+Data, Gameplay.Beyond", succeedActions: { actionData: [{ $type: "Beyond.Gameplay.Core.EffectAction+Data, Gameplay.Beyond", x: 1 }, { $type: "Beyond.Gameplay.Core.EffectAction+Data, Gameplay.Beyond", x: 2 }] }, failActions: { actionData: [] } };
    const text = renderTree(dataTree(branch, "[0]"));
    expect(text).toContain("succeedActions › actionData › (presentation only, left out: EffectAction ×2)");
    expect(text).not.toContain("failActions");
  });

  it("prints the subtree at a JSON path as `who` gives it, and names a step that isn't there", () => {
    expect(parseJsonPath(".buffEventAction[0].actions")).toEqual(["buffEventAction", 0, "actions"]);
    expect(() => parseJsonPath("buffEventAction")).toThrow(/not a JSON path/);
    expect(atJsonPath(file, ".buffEventAction[0].buffEvent")).toBe(0);
    expect(() => atJsonPath(file, ".buffEventAction[3]")).toThrow(/nothing at \[3\] after "\.buffEventAction"/);
    expect(gamedataTree("chr_0030_zhuangfy_normal_skill_ult", { path: ".actionGroupData.timelineActions[14]._sequenceActionData.actionData[1]" })).toMatch(/^chr_0030_zhuangfy_normal_skill_ult \(SkillData\) \.actionGroupData\.timelineActions\[14\]\._sequenceActionData\.actionData\[1\] {2}IfElseAction/);
  });

  it("keeps only matching lines and their ancestors with --grep", () => {
    const text = renderTree(dataTree(file, "buff_x"), { grep: /buff_y/ });
    expect(text.split("\n").at(-1)).toContain("buffId buff_y");
    expect(text).not.toContain("CompareFloat");
  });
});

describe("the game's files", () => {
  it("finds who creates Si's Haste (the two ink buffs) and prints its tree", () => {
    const ms = whoMentions("buff_chr_0036_jsspsi_talent1_speedup");
    expect(new Set(ms.map((m) => m.file))).toEqual(new Set(["buff_chr_0036_jsspsi_xianjing_inkboom", "buff_chr_0036_jsspsi_xianjing_linkline"]));
    expect(ms.every((m) => m.action === "CreateBuffAction")).toBe(true);
    expect(gamedataTree("buff_chr_0036_jsspsi_talent1_speedup")).toContain("SpeedupAction");
  });

  // Round 60 (the round-59-combo-windows report point 6): a numeric id, a tag, names its appliers and its checkers.
  it("finds a tag's appliers and checkers by its number", () => {
    const ms = whoMentions("-438154626");
    expect(ms.find((m) => m.file === "buff_chr_0035_liino_normalskill_music_tag")?.path).toBe(".applyTags[0].tagId");
    expect(ms.find((m) => m.file === "buff_chr_0035_liino_chrdung_combo_teammate")?.action).toBe("CheckBuffStackNumAdvanced");
    expect(whoMentions("438154626")).toEqual([]);
  });

  it("says behind which checks a place is: those before it in its sequence, and an IfElse's by the branch", () => {
    const placesIn = (id: string, file: string) => whoMentions(id).filter((m) => m.file === file);
    // The game's own: Typhoeus's fifth attack in the air forbids a combo only while she is controlled.
    expect(placesIn("-496376350", "chr_0034_typhoea_floating_attack5")).toMatchObject([{ behind: ["CheckMainCharacterCondition"], context: "frame 0", until: 20, to: "holder", off: false }]);
    const sword = placesIn("buff_chr_0030_zhuangfy_normal_skill_trigger_sword", "chr_0030_zhuangfy_normal_skill");
    expect(sword.map((m) => [m.action, m.behind.length])).toEqual([["CheckBuffStackNumAdvanced", 0], ["FinishBuffAdvanced", 1], ["CreateBuffAction", 1]]);
  });
});

describe("gamedata who <query>", () => {
  const view = formatTagQuery("DisableNormalSkill", (id) => ({ chr_0022_bounda: "Bounda", chr_0034_typhoea: "Typhoeus" })[id]);
  /** An operator's lines. */
  const of = (name: string) => (view.split(/^(?=\S)/m).find((part) => part.startsWith(name)) ?? "").split("\n").slice(1);

  it("names a skill's frames and whom it gives the tag, and a buff with what creates it", () => {
    expect(of("Typhoeus").find((line) => line.includes("floating_attack4"))).toBe("  SkillData/chr_0034_typhoea_floating_attack4  AddTagAction  [frame 45 to 57] to its holder");
    const [buff, creator] = of("Bounda");
    expect(buff).toMatch(/^ {2}BuffData\/buff_chr_0022_bounda_normal_skill_onlymark {2}as long as it is on$/);
    expect(creator).toMatch(/^ {4}SkillData\/chr_0022_bounda_normal_skill {2}CreateBuffAction {2}\[frame 10\] to its source/);
  });

  it("counts a buff's creators where they are many, and leaves out who only asks for the tag", () => {
    expect(view).toMatch(/power_attack_disable_cast_skill.*\n {4}37 places create it/);
    expect(view).not.toMatch(/mimino_normal_skill_projectile/);
    expect(view).toMatch(/^named otherwise .*CheckTagMatch/m);
  });

  it("is found from a tag, and from a part of its name", () => {
    expect(queriesOfTag("-496376350")).toEqual(["in the game's queries DisableCastComboSkill (efsim gamedata who <query>: what gives a tag of it)"]);
    expect(queriesOfTag("buff_x")).toEqual([]);
    expect(queriesNear("NormalSkill").join()).toContain("DisableNormalSkill");
  });
});

describe("finding actions by type", () => {
  it("lists every action of a type with its fields and context, or counts a field's values", () => {
    const found = findActions({ type: "Speedup", file: "jsspsi" });
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((x) => x.file.includes("jsspsi") && x.path.length > 0)).toBe(true);
    expect(formatFound(found)).toMatch(/^\d+ action\(s\) in \d+ file\(s\):\n {2}BuffData\/buff_chr_0036_jsspsi/);
    expect(formatFound(found, { count: "isEnable" })).toMatch(/by isEnable:/);
    expect(gamedataTree("buff_chr_0032_lizhiyan_combo_skill_seal")).toContain("abilityEvent 8 (owner defeated?)");
    // A buff's stacking type with the engine's reading of it (round 16, docs/game-data-format.md "stackingType readings").
    expect(gamedataTree("buff_chr_0032_lizhiyan_combo_skill_seal")).toMatch(/stackingType 0 \(instances add up/);
  });

  // Round 140 (the round-137-failed-dodge report point 1): each of these had read as "the data has none".
  it("says what is near where it finds none, takes a file as it prints it, and shows a field asked for whatever it holds", () => {
    expect(noneFound({ type: "SuperArmor" })).toMatch(/^0 actions of the type SuperArmor .*types whose name has it: .*SetSuperArmorAction \(\d+\)/);
    expect(noneFound({ type: "NoSuchThing" })).toMatch(/no type's name has it either$/);
    expect(noneFound({ type: "SetSuperArmor", file: "^no_such_file$", enabled: false })).toMatch(/^0 actions of the type SetSuperArmor with --file \^no_such_file\$; without it [1-9]\d* action\(s\) in \d+ file\(s\)$/);
    const at = { type: "SetSuperArmor", file: "chr_0016_laevat_normal_skill$" };
    expect(findActions(at).length).toBeGreaterThan(0);
    const said = (fields: string[]) => formatFound(findActions({ ...at, fields }), { fields });
    expect(formatFound(findActions(at))).toContain("superArmorValue: 30");
    expect(said(["targetSettings"])).toMatch(/targetSettings \{"advancedDirection":/);
    expect(said(["noSuchField"])).toContain("noSuchField (absent)");
    expect(formatFound(findActions({ ...at, fields: ["priorityLevel"] }), { count: "priorityLevel" })).toMatch(/\d {2}priorityLevel 0$/);
  });

  // Round 21 (the target-statuses report point 3): an action under a disabled IfElseAction is switched off too.
  it("says an action a disabled parent switches off is off, and --enabled leaves it out", () => {
    const all = findActions({ type: "CreateBuff", file: "lizhiyan_combo_skill_spell_vulnerable" });
    const off = all.filter((x) => x.disabledBy === "IfElseAction");
    expect(off.length).toBeGreaterThan(0);
    expect(formatFound(off)).toMatch(/DISABLED \(by a disabled IfElseAction above it\)/);
    expect(findActions({ type: "CreateBuff", file: "lizhiyan_combo_skill_spell_vulnerable", enabled: true }).some((x) => off.some((y) => y.path === x.path))).toBe(false);
  });
});

describe("gamedata handlers (round 21, the target-statuses report point 3)", () => {
  it("lists every handler of a target's death (abilityEvent 1), Laevatain's passive_enemy live, Arcane's all disabled", () => {
    const hs = eventHandlers("abilityEvent", 1);
    const laev = hs.find((h) => h.file === "buff_chr_0016_laevat_passive_enemy");
    expect(laev?.enabled.get("CreateBuffAction")).toBeGreaterThan(0);
    const arcane = hs.find((h) => h.file === "buff_chr_0032_lizhiyan_combo_skill_spell_vulnerable");
    expect(arcane?.enabled.size).toBe(0);
    expect(formatHandlers("abilityEvent", 1, hs)).toMatch(/buff_chr_0032_lizhiyan_combo_skill_spell_vulnerable {2}ALL DISABLED; switched off: /);
  });
});

describe("kit buffs the data only creates in disabled actions (kit-census; round 17, the Zhuang Fangyi and Liino report point 4)", () => {
  const creators = buffCreators();

  it("finds Liino's linger: its only CreateBuffAction is isEnable false", () => {
    expect(creators.get("buff_chr_0035_liino_atkup_finishtime")).toEqual({ enabled: 0, disabled: ["BuffData/buff_chr_0035_liino_normalskill_buff_atkup"] });
    expect(creators.get("buff_chr_0035_liino_atkup")?.enabled).toBeGreaterThan(0);
    const kit = { kits: { operators: { chr_x: { buffs: [{ id: "linger", gameBuff: "buff_chr_0035_liino_atkup_finishtime" }, { id: "stance", gameBuff: "buff_chr_0035_liino_atkup" }] } }, equipment: {} } } as unknown as GameData;
    expect(deadKitBuffs(kit, creators).map((d) => d.buff)).toEqual(["linger"]);
  });

  it("no kit has one now", () => {
    expect(deadKitBuffs(loadGameData(), creators)).toEqual([]);
  });
});

describe("gamedata curve (round 23, the placement-cases report point 5)", () => {
  it("evaluates an entity's own slow-down: the Decisive Assault's 0.4 s curve and when its frame 25 comes", () => {
    const text = curveView("chr_0029_pograni_ultimate_skill_abilityentity_finish4", { frames: [25] });
    expect(text).toMatch(/layer 1, at the timeline's frame 0: its own curve \(3 keys, Hermite\), 12 frames \(0\.40 s\); mean scale 0\.\d{4}/);
    expect(text).toMatch(/the owner's frame 25 comes at real frame 3\d\.\d\d \(\+\d\.\d\d frames\)/);
    expect(curveView("chr_0029_pograni_ultimate_skill_abilityentity_finish4", { path: ".nothing" })).toMatch(/no TimeDilationAction at \.nothing \(they are at /);
  });

  // Round 33 (the round-35-freezes report point 1): a named curve the compiler doesn't know, from its inline keys.
  it("reads an unknown named curve from the inline keys beside it, marked so; the compiler still doesn't", () => {
    const text = curveView("buff_physical_do_crushed");
    expect(text).toContain("the inline keys of the named curve interrupt_weakness");
    expect(text).not.toContain("unknown curve");
    const crushed = (buffActions("buff_physical_do_crushed", "TimeDilationAction")?.actions ?? [])[0]?.action ?? {};
    expect(dilationCurve(crushed)).toBeNull();
    expect(dilationCurve(crushed, Infinity, { inlineKeys: true })?.frames).toBe(3);
  });
});

describe("gamedata dilations --targeted (round 33, the round-35-freezes report point 1)", () => {
  it("lists every enabled targeted dilation with its layer, frames held and targets", () => {
    const rows = targetedDilations({ file: /^buff_(physical_do_crushed|chr_0034_typhoea_normal_skill_hitstop)$/ });
    expect(rows.filter((r) => r.file === "buff_physical_do_crushed").map((r) => [r.layer, r.frames, r.targets])).toHaveLength(5);
    const hitstop = rows.find((r) => r.file === "buff_chr_0034_typhoea_normal_skill_hitstop");
    expect(hitstop?.targets).toEqual([1, 0]);
    expect(hitstop?.held).toBeGreaterThan(7);
    expect(formatTargetedDilations(rows).split("\n")[0]).toMatch(/^6 enabled targeted TimeDilationAction\(s\): 1 layer 0 \(BuffData\), 5 layer 1 \(BuffData\)/);
  });

  it("actionsOfType skips a disabled subtree unless asked to walk all", () => {
    const json = { a: { $type: "X.TimeDilationAction", isEnable: true }, b: { isEnable: false, c: { $type: "TimeDilationAction" } } };
    expect(actionsOfType(json, "TimeDilationAction").map((f) => f.path)).toEqual([".a"]);
    expect(actionsOfType(json, "TimeDilationAction", { subtrees: "all" }).map((f) => f.path)).toEqual([".a", ".b.c"]);
  });
});

// Round 26 (the game-1.7 report point 4): an operator's texts, resolved from I18nTextTable_EN.
describe("gamedata text", () => {
  it("prints the rows keyed by or naming an operator, each text in English", () => {
    const data = loadGameData();
    const text = textView(data, "Kay");
    expect(text.split("\n")[0]).toMatch(/^chr_0040_sweetpie: /);
    expect(text).toMatch(/skillGroupMap\.chr_0040_sweetpie_ComboSkill\.desc: COMBO TRIGGER: /);
    expect(text).toContain('"Really Kwik Smash"');
    expect(textView(data, "no_such_id_at_all")).toContain("(no row with a text names it)");
  });
});

// Round 31 (the round-32-control-end report point 3): a kept version's file, and two versions' trees compared.
describe("gamedata tree --version / --against", () => {
  const run = (values: Record<string, unknown>, args: string[]) => String(gamedataCommand.run({ values: { frame: [], ...values }, args, data: () => loadGameData(), usage: "" } as never));
  it("names 1.7's countAsControlled in place of 1.6's control-immune tag check on Tangtang's stare", () => {
    const diff = run({ against: "1.6" }, ["tree", "buff_chr_0027_tangtang_ultskill_debuff"]);
    expect(diff).toMatch(/^buff_chr_0027_tangtang_ultskill_debuff: game 1\.6 against 1\.7/);
    expect(diff).toMatch(/^\+ .*TimeDilationAction .*countAsControlled true/m);
    expect(diff).toMatch(/^- .*tagId 188749032/m);
    expect(run({ version: "1.6" }, ["tree", "buff_chr_0027_tangtang_ultskill_debuff"])).toMatch(/^game 1\.6:\n/);
    expect(() => run({ version: "0.9" }, ["tree", "x"])).toThrow(/no kept game version 0\.9/);
  });
});
