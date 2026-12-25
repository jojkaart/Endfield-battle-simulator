// Builds the engine's GameData from the primary source (rmxlinux), with
// English names. Building takes ~10 s, so the result is cached in the process
// and on disk (cache.ts).

import { readFileSync } from "node:fs";
import type {
  AttrModifier,
  Effect,
  Element,
  EnemyData,
  GameData,
  GearData,
  GearSetData,
  OperatorData,
  SkillData,
  SkillType,
  WeaponData,
} from "@efsim/engine/core";
import { ELEMENTS } from "@efsim/engine/core";
import { loadCachedGameData } from "./cache.ts";
import { DataError } from "./errors.ts";
import { at, get, obj, type Ctx } from "./fields.ts";
import { loadKits, loadOperatorKitFile, type KitData } from "./kits.ts";
import { Names } from "./names.ts";
import { diveOf, isSkillFileListed, passiveBuffModifiers, reachedSp, readSkillFile } from "./skillData.ts";
import { burstDelays, castHelpers, perfectDodgeData, staggerDamageTaken, statusStagger, switchedSkills } from "./buffData.ts";
import { PRIMARY, readTable, sourceCommit, SOURCES } from "./sources.ts";
import { activeVersion, defaultVersionForbidden, gameVersion, inVersion, newestVersion, versionCache, versionOf, type VersionedFixture } from "./versions.ts";
import { loadAttributeDefaults, loadAttributeLimits } from "./tables/attributeMeta.ts";
import { loadBattleConst } from "./tables/battleConst.ts";
import type { RawAttrModifier } from "./tables/common.ts";
import { loadEnemies, loadEnemyAliases, loadStageEnemies, loadStageEnergy, loadStageSp } from "./tables/enemies.ts";
import { loadGear, loadGearSets } from "./tables/equip.ts";
import { loadGrowth } from "./tables/growth.ts";
import { loadOperators } from "./tables/operators.ts";
import { loadEffects, loadPotentials, type RawEffect } from "./tables/potentials.ts";
import { loadSkills } from "./tables/skills.ts";
import { loadWeaponCurves, loadWeapons } from "./tables/weapons.ts";
import { loadUseItems } from "./tables/useItems.ts";
import { loadFoods } from "./foods.ts";
import { CONTROL_IMMUNE_ENEMIES, LOGGED_RESISTANCES, NUMBER_SHIELD_ENEMIES } from "./enemyFacts.ts";
import { loadEnemyAttacks } from "./enemyAttacks.ts";
import { loadBornStaggerScales, loadBreakPhases, loadEnrageShields, loadNumberShieldSp, loadOpeningShields, loadRevivals, loadStageBornBuffs, loadStageStagger, loadStageTeamBuffs, loadWeaknessPoise } from "./stageRules.ts";

// CharGrowthTable skillGroupType → the build's skill level that applies.
const SKILL_GROUP_TYPES: Record<number, SkillType> = { 0: "basic", 1: "battle", 2: "ultimate", 3: "combo" };

const modifier = (m: RawAttrModifier): AttrModifier => ({ attr: m.attr, slot: m.slot, target: m.target, value: m.value });

const passiveCache = versionCache<string, ReturnType<typeof passiveBuffModifiers>>();
/** An attached skill's permanent buff stats (passiveBuffModifiers), once per skill and game version. */
const passiveOf = (skillId: string) => {
  let m = passiveCache.get().get(skillId);
  if (!m) passiveCache.get().set(skillId, (m = passiveBuffModifiers(skillId)));
  return m;
};

const toEffect = (e: RawEffect): Effect => {
  if (e.kind === "attr") return { ...e, kind: "attr", modifier: modifier(e.modifier) };
  if (e.kind === "skill" && passiveOf(e.skillId).length) return { ...e, buffModifiers: passiveOf(e.skillId) };
  return e;
};

/** Reads `table[id].field` as a text reference and resolves it. */
function nameLookup(names: Names, table: string, field: string): (id: string) => string {
  const ctx: Ctx = { source: PRIMARY, path: table };
  const raw = obj(readTable(PRIMARY, table), ctx);
  return (id) => {
    const c = at(ctx, id);
    return names.resolve(get(obj(raw[id], c), field, c, (v) => v), at(c, field));
  };
}

function build(): GameData {
  const names = new Names();
  const effects = loadEffects(PRIMARY);
  const effectsOf = (id: string, ctx: string): Effect[] => {
    const list = effects[id];
    if (!list) throw new DataError(PRIMARY, ctx, `unknown effect ${id}`);
    return list.map(toEffect);
  };

  const operatorName = nameLookup(names, "CharacterTable", "name");
  const growth = loadGrowth(PRIMARY);
  const potentials = loadPotentials(PRIMARY);
  const elementOf = (charType: string, id: string): Element => {
    const e = charType.toLowerCase();
    if (!(ELEMENTS as readonly string[]).includes(e)) throw new DataError(PRIMARY, `CharacterTable.${id}.charTypeId`, `unknown element ${charType}`);
    return e as Element;
  };
  // The Endministrator: a virtual character holds the talents of the two playable IDs (GlobalConst), and isn't playable itself.
  const globals = obj(readTable(PRIMARY, "GlobalConst"), { source: PRIMARY, path: "GlobalConst" });
  const virtualId = typeof globals["endminVirtualCharId"] === "string" ? globals["endminVirtualCharId"] : null;
  const playsVirtual = new Set([globals["maleCharID"], globals["femaleCharID"]].filter((x): x is string => typeof x === "string"));
  const operators: Record<string, OperatorData> = {};
  // Helper skills (CastSkill targets no skill group lists) and the listed skill each takes its group and values from.
  const helpers = new Map<string, string>();
  const withHelpers = <T extends string>(groups: Record<string, T>): Record<string, T> => {
    const out = { ...groups };
    for (const [id, owner] of castHelpers(groups)) {
      helpers.set(id, owner);
      const group = groups[owner];
      if (group !== undefined) out[id] = group;
    }
    return out;
  };
  // Dive starts (no SkillPatchTable row) and the landing whose level count each takes, with blank values: its file's apply at every level.
  const diveStarts = new Map<string, string>();
  for (const op of Object.values(loadOperators(PRIMARY))) {
    if (op.charId === virtualId) continue;
    const g = growth[op.charId];
    // Their own talent nodes point at stale, empty effects; the virtual character's carry the values.
    const talentGrowth = virtualId && playsVirtual.has(op.charId) ? (growth[virtualId] ?? g) : g;
    if (!g) throw new DataError(PRIMARY, `CharGrowthTable.${op.charId}`, "operator has no growth entry");
    const listed = Object.fromEntries(
      Object.entries(g.skillGroups).map(([skillId, type]) => {
        const group = SKILL_GROUP_TYPES[type];
        if (!group) throw new DataError(PRIMARY, `CharGrowthTable.${op.charId}.skillGroupMap`, `unknown skillGroupType ${type}`);
        return [skillId, group];
      }),
    );
    // A dive's start joins its landing's group (skillData.diveOf).
    const dive = diveOf(Object.keys(listed));
    const diveStart = dive?.start !== undefined ? { [dive.start]: listed[dive.end] as SkillType } : {};
    if (dive?.start !== undefined) diveStarts.set(dive.start, dive.end);
    operators[op.charId] = {
      id: op.charId,
      name: operatorName(op.charId),
      rarity: op.rarity,
      element: elementOf(op.element, op.charId),
      profession: op.profession,
      weaponType: op.weaponType,
      mainAttr: op.mainAttrType,
      subAttr: op.subAttrType,
      levelRows: op.levelRows.map((r) => ({ breakStage: r.breakStage, level: r.attrs[0] ?? Number.NaN, attrs: r.attrs })),
      skillGroups: withHelpers({
        // Skills a ChangeSkillAction puts in a skill slot belong to that slot's group (CharGrowthTable misses some, e.g. Si's Final Stroke).
        ...Object.fromEntries(switchedSkills(op.charId)),
        ...listed,
        ...diveStart,
      }),
      ...(dive ? { dive } : {}),
      attributeNodes: g.attributeNodes.map((n) => ({ ...n, modifiers: n.modifiers.map(modifier) })),
      talentNodes: (talentGrowth ?? g).talentNodes.map((n) => ({
        nodeId: n.nodeId,
        index: n.index,
        level: n.level,
        effects: effectsOf(n.effectId, `CharGrowthTable.${op.charId}.${n.nodeId}`),
      })),
      potentials: (potentials[op.charId] ?? []).map((id) => effectsOf(id, `CharacterPotentialTable.${op.charId}`)),
    };
  }

  const skills: Record<string, SkillData> = {};
  const switchCasts = new Map<string, readonly string[]>();
  const patched = loadSkills(PRIMARY);
  // A helper without its own SkillPatchTable row takes its owner's level values (its file's blackboard gives the defaults).
  const rows = [
    ...Object.values(patched),
    ...[...helpers].filter(([id]) => patched[id] === undefined).flatMap(([id, owner]) => (patched[owner] ? [{ ...patched[owner], skillId: id }] : [])),
    // A dive's start: its landing's levels with no values, so its file's blackboard gives them at every level.
    ...[...diveStarts].filter(([id]) => patched[id] === undefined).flatMap(([id, end]) => (patched[end] ? [{ skillId: id, levels: patched[end].levels.map((l) => ({ ...l, coolDown: 0, costType: 0, costValue: 0, blackboard: {} })) }] : [])),
  ];
  for (const s of rows) {
    const file = isSkillFileListed(s.skillId) ? readSkillFile(s.skillId) : null;
    // SP the files it reaches grant (entities, helper casts, created buffs) under keys its own file doesn't.
    const sp = file ? reachedSp(s.skillId, file, (id) => helpers.has(id)) : null;
    skills[s.skillId] = {
      id: s.skillId,
      levels: s.levels.map((l) => ({
        level: l.level,
        blackboard: l.blackboard,
        coolDown: l.coolDown,
        costType: l.costType,
        costValue: l.costValue,
      })),
      fileLoaded: file !== null,
      timing: file?.timing ?? null,
      defaults: file?.defaults ?? {},
      statModifiers: file?.statModifiers ?? [],
      spKinds: sp?.spKinds ?? {},
      spSources: sp?.spSources ?? {},
    };
    if (file?.switchCasts.length) switchCasts.set(s.skillId, file.switchCasts);
  }
  // A window listing a skill whose cast casts another instead (switchToBuffConfig) opens for that one too: Camille's combo and
  // ultimate windows list the battle-skill button normal_skill_2, which casts Hunter Pursuit (combo_skill_2) in her ultimate's state.
  for (const s of Object.values(skills)) {
    if (!s.timing || !s.timing.windows.some((w) => w.skills.some((id) => switchCasts.has(id)))) continue;
    const windows = s.timing.windows.map((w) => {
      const extra = w.skills.flatMap((id) => switchCasts.get(id) ?? []).filter((id) => !w.skills.includes(id));
      return extra.length ? { ...w, skills: [...w.skills, ...new Set(extra)] } : w;
    });
    skills[s.id] = { ...s, timing: { ...s.timing, windows } };
  }

  const itemName = nameLookup(names, "ItemTable", "name");
  const curves = loadWeaponCurves(PRIMARY);
  const weapons: Record<string, WeaponData> = {};
  for (const w of Object.values(loadWeapons(PRIMARY))) {
    const curve = curves[w.levelTemplateId];
    if (!curve) throw new DataError(PRIMARY, `WeaponBasicTable.${w.id}`, `unknown level curve ${w.levelTemplateId}`);
    weapons[w.id] = {
      id: w.id,
      name: itemName(w.id),
      rarity: w.rarity,
      weaponType: w.weaponType,
      maxLevel: w.maxLevel,
      baseAtk: curve,
      skills: w.skills,
    };
  }

  const gear: Record<string, GearData> = {};
  for (const g of Object.values(loadGear(PRIMARY))) gear[g.id] = { ...g, name: itemName(g.id) };

  const suitName = (() => {
    const ctx: Ctx = { source: PRIMARY, path: "EquipSuitTable" };
    const raw = obj(readTable(PRIMARY, "EquipSuitTable"), ctx);
    return (id: string) => {
      const c = at(ctx, id);
      const list = get(obj(raw[id], c), "list", c, (v) => v as unknown[]);
      const first = obj(list[0], at(at(c, "list"), 0));
      return names.resolve(first["suitName"], at(at(at(c, "list"), 0), "suitName"));
    };
  })();
  const gearSets: Record<string, GearSetData> = {};
  for (const s of Object.values(loadGearSets(PRIMARY))) gearSets[s.id] = { ...s, name: suitName(s.id) };

  const enemyDisplay = obj(readTable(PRIMARY, "EnemyTemplateDisplayInfoTable"), { source: PRIMARY, path: "EnemyTemplateDisplayInfoTable" });
  const enemies: Record<string, EnemyData> = {};
  const enemyAliases = loadEnemyAliases(PRIMARY);
  for (const e of Object.values(loadEnemies(PRIMARY))) {
    // A variant with an attribute template of its own (eny_0082_hsbear_race007) shows its EnemyTable templateId's
    // display entry: its name and rank (the enemyRank predicate) are the base enemy's.
    const displayTemplate = enemyAliases[e.id]?.displayTemplate;
    const display = enemyDisplay[e.id] ?? (displayTemplate === undefined ? undefined : enemyDisplay[displayTemplate]);
    const name =
      display === undefined
        ? e.id
        : names.resolve(obj(display, { source: PRIMARY, path: `EnemyTemplateDisplayInfoTable.${e.id}` })["name"], {
            source: PRIMARY,
            path: `EnemyTemplateDisplayInfoTable.${e.id}.name`,
          });
    // Rank: the display table's displayType (the enemyRank predicate; 555me DisplayEnemyTypeTable: 0 Common, 1 Elite, 2 Boss, 3 Advanced, 4 Alpha).
    const displayType = display === undefined ? undefined : obj(display, { source: PRIMARY, path: `EnemyTemplateDisplayInfoTable.${e.id}` })["displayType"];
    if (displayType !== undefined && !Number.isInteger(displayType)) throw new DataError(PRIMARY, `EnemyTemplateDisplayInfoTable.${e.id}.displayType`, "not a whole number");
    enemies[e.id] = {
      id: e.id, name, levels: e.levels, staticAttrs: e.staticAttrs, resistance: e.resistance, finisherSp: e.finisherSp, staggerNodes: e.staggerNodes, superArmor: e.superArmor,
      ...(displayType !== undefined ? { rank: displayType as number } : {}),
      ...(e.id in CONTROL_IMMUNE_ENEMIES ? { controlImmune: true } : {}),
    };
  }
  for (const id of Object.keys(CONTROL_IMMUNE_ENEMIES)) if (!enemies[id]) throw new DataError(PRIMARY, `enemyFacts.ts CONTROL_IMMUNE_ENEMIES.${id}`, "no such enemy template");

  // Stage variants (EnemyTable: `eny_0120_klbear_tower015` → template `eny_0120_klbear`), with their stat modifiers.
  for (const alias of Object.values(enemyAliases)) {
    const template = enemies[alias.template];
    if (enemies[alias.id] || !template) continue;
    const apply = (attrs: Readonly<Record<number, number>>) => {
      const out = { ...attrs };
      for (const m of alias.modifiers) if (m.attr in out) out[m.attr] = m.kind === 0 ? (out[m.attr] as number) + m.value : (out[m.attr] as number) * (m.kind === 1 ? 1 + m.value : m.value);
      return out;
    };
    enemies[alias.id] = { ...template, id: alias.id, levels: template.levels.map(apply), staticAttrs: apply(template.staticAttrs) };
  }
  // A stage's status rules the enemy is born with (stageRules.ts: Tower 24's conversions, from its born buff's and the
  // team buff's BuffData), its SP from its stages' params.
  const attributeDefaults = loadAttributeDefaults(PRIMARY);
  const scaled = (id: string, attrs: Readonly<Record<number, number>>, scales: Readonly<Record<number, number>>) => {
    const staticAttrs = { ...attrs };
    for (const [attr, scale] of Object.entries(scales)) {
      const base = staticAttrs[Number(attr)] ?? attributeDefaults[Number(attr)];
      if (base === undefined) throw new DataError(PRIMARY, `EnemyTable.${id}`, `its born buff scales attribute ${attr}, which it lacks and has no default`);
      staticAttrs[Number(attr)] = base * scale;
    }
    return staticAttrs;
  };
  // The stage loaders' rules only: an entry of a shape they don't know is left out, the build goes on (StageLoad.notRead;
  // stageRules.ts stageRulesNotRead runs them again for `gamedata enemy` and `gamedata stages --census`).
  for (const [id, { statusRules }] of Object.entries(loadStageBornBuffs(PRIMARY, enemyAliases).rules)) {
    const e = enemies[id];
    if (!e) throw new DataError(PRIMARY, `EnemyTable.${id}`, "born with a stage status rule, but no attributes");
    enemies[id] = { ...e, statusRules };
  }
  // What an enemy's born buffs do to its Stagger attributes (stageRules.ts: Tower 19's, Tower 24's and Hard 11's Stagger
  // lasts longer), on the attribute's default where the enemy has none.
  for (const [id, scales] of Object.entries(loadBornStaggerScales(PRIMARY, enemyAliases).rules)) {
    const e = enemies[id];
    if (e) enemies[id] = { ...e, staticAttrs: scaled(id, e.staticAttrs, scales) };
  }
  // The phases a born buff ends at the enemy's Stagger break (stageRules.ts: Hard 11's ×0.1 State_Cold_hdg010).
  for (const [id, { phases }] of Object.entries(loadBreakPhases(PRIMARY, enemyAliases).rules)) {
    const e = enemies[id];
    if (!e) throw new DataError(PRIMARY, `EnemyTable.${id}`, "born with a break phase, but no attributes");
    enemies[id] = { ...e, breakPhases: phases };
  }
  // The Stagger its interrupted weaknesses deal (stageRules.ts loadWeaknessPoise: Hard 11's boss 100, the Rodin's 20).
  for (const [id, weaknessPoise] of Object.entries(loadWeaknessPoise(PRIMARY, enemyAliases).rules)) {
    const e = enemies[id];
    if (e) enemies[id] = { ...e, weaknessPoise };
  }
  // A stage's buff on the team (stageRules.ts STAGE_TEAM_BUFFS: Tower 25's combo DMG, SP and cooldown layers), on the
  // enemy only its stages list, its numbers their params.
  for (const [id, teamBuff] of Object.entries(loadStageTeamBuffs(PRIMARY, enemyAliases).rules)) {
    const e = enemies[id];
    if (!e) throw new DataError(PRIMARY, `EnemyTable.${id}`, "listed by a stage with a team buff, but no attributes");
    enemies[id] = { ...e, teamBuff };
  }
  // A stage's Stagger on its enemy and how long that lies then (stageRules.ts STAGE_STAGGER_BUFFS: Tower 22's).
  for (const [id, { stageStagger, scales }] of Object.entries(loadStageStagger(PRIMARY, enemyAliases).rules)) {
    const e = enemies[id];
    if (!e) throw new DataError(PRIMARY, `EnemyTable.${id}`, "listed by a stage with a Stagger buff, but no attributes");
    enemies[id] = { ...e, stageStagger, staticAttrs: scaled(id, e.staticAttrs, scales) };
  }
  // A number shield's team SP at its count's 0 (stageRules.ts loadNumberShieldSp) on the enemies whose shield takes
  // whole hits (enemyFacts.ts NUMBER_SHIELD_ENEMIES: Hard 33's slugs).
  const shieldSp = loadNumberShieldSp(PRIMARY);
  if (shieldSp) {
    for (const id of Object.keys(NUMBER_SHIELD_ENEMIES)) {
      const e = enemies[id];
      if (!e) throw new DataError(PRIMARY, `enemyFacts.ts NUMBER_SHIELD_ENEMIES.${id}`, "no such enemy");
      enemies[id] = { ...e, numberShield: shieldSp };
    }
    // A number shield an enemy is born with (stageRules.ts loadOpeningShields: Gloomwald's Rage's openings), with that SP.
    for (const [id, rules] of Object.entries(loadOpeningShields(PRIMARY, enemyAliases).rules)) {
      const e = enemies[id];
      if (!e) throw new DataError(PRIMARY, `EnemyTable.${id}`, "born with a number shield, but no attributes");
      enemies[id] = { ...e, openingShield: { ...rules, ...shieldSp } };
    }
  }
  // A boss skill trading its calm shield for an enraged one (stageRules.ts loadEnrageShields: Hard 18's Skydrummer).
  for (const [id, enrage] of Object.entries(loadEnrageShields(PRIMARY, enemyAliases).rules)) {
    const e = enemies[id];
    if (!e) throw new DataError(PRIMARY, `EnemyTable.${id}`, "an enrage skill, but no attributes");
    enemies[id] = { ...e, enrage };
  }
  // A boss's life's end the level answers with full ultimate bars (stageRules.ts loadRevivals: the Si boss's bossturn).
  for (const [id, revival] of Object.entries(loadRevivals(PRIMARY, enemyAliases).rules)) {
    const e = enemies[id];
    if (!e) throw new DataError(PRIMARY, `EnemyTable.${id}`, "a revival, but no attributes");
    enemies[id] = { ...e, revival };
  }
  // How it attacks (enemyAttacks.ts: its attack skills from its SkillData, its rhythm from the logs; round 82).
  for (const [id, attacks] of Object.entries(loadEnemyAttacks(enemyAliases))) {
    const e = enemies[id];
    if (e) enemies[id] = { ...e, attacks };
  }
  // Resistances the logs show where the tables give others (enemyFacts.ts LOGGED_RESISTANCES).
  for (const [id, fact] of Object.entries(LOGGED_RESISTANCES)) {
    const e = enemies[id];
    if (!e) throw new DataError(PRIMARY, `enemyFacts.ts LOGGED_RESISTANCES.${id}`, "no such enemy");
    enemies[id] = { ...e, resistance: { ...e.resistance, ...fact.resistance } };
  }

  const { foods, notFoods } = loadFoods(loadUseItems(PRIMARY), itemName);

  const c = loadBattleConst(PRIMARY);
  const version = activeVersion();
  const kits = loadKits({ skills, operators, weapons, gearSets }, undefined, version !== newestVersion());
  return {
    provenance: { sources: SOURCES.map((name) => ({ name, commit: sourceCommit(name) })), gameVersion: version },
    constants: {
      atkRateOfMain: c.atkRateOfMain,
      atkRateOfSub: c.atkRateOfSub,
      efficiencyOfDEF: c.efficiencyOfDEF,
      maxUltimateSp: c.maxUltimateSp,
      ...((p) => (p ? { perfectDodge: p } : {}))(perfectDodgeData()),
      burstDelayFrames: burstDelays(),
      staggerDamageTaken: staggerDamageTaken(),
      statusStagger: statusStagger(),
    },
    attributeDefaults,
    attributeLimits: loadAttributeLimits(PRIMARY),
    operators,
    skills,
    weapons,
    gear,
    gearSets,
    enemies,
    stages: loadStageEnemies(PRIMARY),
    stageSp: loadStageSp(PRIMARY),
    stageEnergy: loadStageEnergy(PRIMARY),
    foods,
    notFoods,
    kits,
  };
}

/** Each game version's GameData, once per process. */
// eslint-disable-next-line no-restricted-syntax -- keyed by the version itself
const loaded = new Map<string, GameData>();
/** The --kit variants made (withKitFiles), by version and files. */
// eslint-disable-next-line no-restricted-syntax -- keyed by version and files
const variants = new Map<string, GameData>();
/**
 * The GameData objects this module made (a version's, or one with --kit files) and their kit files: fixtureData moves
 * only these to another version. A GameData derived by hand (a test's kit variant) isn't here.
 */
const made = new WeakMap<GameData, readonly string[]>();

/**
 * A kept game version's GameData (docs/design/data.md#game-versions; default: the newest, which simulations read),
 * once per process; from the on-disk cache when its inputs haven't changed (cache.ts). While forbidDefaultVersion is
 * on, leaving out the version throws.
 */
export function loadGameData(version?: string): GameData {
  if (version === undefined && defaultVersionForbidden()) throw new Error("loadGameData() without a version while forbidDefaultVersion is on: a replay path that doesn't take its fixture's version (fixtureData)");
  const id = gameVersion(version ?? newestVersion()).id;
  let data = loaded.get(id);
  if (!data) {
    data = inVersion(id, () => loadCachedGameData(build));
    loaded.set(id, data);
    made.set(data, []);
  }
  return data;
}

/** The game version a GameData is of (its provenance's), or null for one built by hand without one (a test's). */
export function versionOfData(data: Pick<GameData, "provenance">): string | null {
  return data.provenance?.gameVersion ?? null;
}

/** Runs `f` with the data package's file readers on a GameData's game version (the newest for one without). */
export function inDataVersion<T>(data: Pick<GameData, "provenance">, f: () => T): T {
  return inVersion(versionOfData(data) ?? newestVersion(), f);
}

/**
 * The GameData with operator kits replaced from kit files (efsim --kit <file>: a what-if variant of a kit without
 * editing packages/data/kits). Each file is a kit as in kits/operators/ (any file name), loaded and checked exactly as
 * the loader does, against the data's game version; its variants come with it.
 */
export function withKitFiles(data: GameData, files: readonly string[]): GameData {
  if (!files.length) return data;
  const operators = { ...data.kits.operators };
  inDataVersion(data, () => {
    for (const file of files) {
      const raw = JSON.parse(readFileSync(file, "utf8")) as { operator?: unknown };
      if (typeof raw.operator !== "string") throw new Error(`${file}: not an operator kit (no "operator")`);
      if (!data.kits.operators[raw.operator]) throw new Error(`${file}: ${raw.operator} has no kit to replace`);
      for (const kit of loadOperatorKitFile(data as unknown as KitData, `${raw.operator}.json`, raw)) operators[kit.operator] = kit;
    }
  });
  const out: GameData = { ...data, kits: { ...data.kits, operators } };
  const base = made.get(data);
  if (base !== undefined) made.set(out, [...base, ...files]);
  return out;
}

/**
 * The --kit files of a GameData this module made (a version's: none; withKitFiles': its files), or undefined for one
 * derived by hand (a test's kit variant, a combo-curve reading's copy): @efsim/logs fixtureData moves only the former
 * to another game version.
 */
export function kitFilesOf(data: GameData): readonly string[] | undefined {
  return made.get(data);
}

/**
 * A copy of a GameData this module made, taken as made with the same --kit files (kitFilesOf): for a test that hands
 * a replay a poisoned copy of the loaded data (tests/fixture-data.test.ts; the loaded data is frozen there).
 */
export function adoptAsLoaded(copy: GameData, like: GameData): GameData {
  const files = made.get(like);
  if (files === undefined) throw new Error("adoptAsLoaded: `like` isn't a GameData the loader made");
  made.set(copy, files);
  return copy;
}

/** A version's GameData with the same --kit files as one this module made (kitFilesOf). */
export function versionWithKits(version: string, files: readonly string[]): GameData {
  const base = loadGameData(version);
  if (!files.length) return base;
  const key = `${version}\0${files.join("\0")}`;
  let d = variants.get(key);
  if (!d) variants.set(key, (d = withKitFiles(base, files)));
  return d;
}

/** The game data of a fixture's version (loadGameData(versionOf(fx))): to derive a test's variant from. */
export function gameDataFor(fx: VersionedFixture): GameData {
  return loadGameData(versionOf(fx));
}

/** A fresh build of a version (default the newest), bypassing both caches (the cache's own test compares the two). */
export function buildGameData(version: string = newestVersion()): GameData {
  return inVersion(version, () => build());
}
