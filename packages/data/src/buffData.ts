// Reads rmxlinux's Json/BuffData files: a buff's attribute modifiers, which
// say what the buff changes (e.g. attribute 17 = basic attack DMG for
// Forgeborn Scathe's buff), how it stacks, and which hits its damage
// modifiers are limited to. Only rmxlinux has these files.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { arr, at, get, int, num, obj, str, type Ctx } from "./fields.ts";
import { DataError } from "./errors.ts";
import { parseJsonExact } from "./json.ts";
import type { Element, PerfectDodge } from "@efsim/engine/core";
import { globToRegExp, isSkillFileListed as ALLOWED_SKILL_FILE, slowdownOf } from "./skillData.ts";
import { DATA_FILES, sourceDir } from "./sources.ts";
import { versionCache } from "./versions.ts";

export interface RawBuffFile {
  readonly id: string;
  readonly attributeModifiers: readonly { attr: number; slot: number; target: number; key: string | null; literal: number }[];
  readonly stacking: {
    /**
     * stackingSettings.stackingType. 1: only the strongest instance counts
     * ("effects of the same name don't stack"). A priority key alone doesn't
     * mean that: `buff_common_affixes_vulnerable_crystal` (type 0, priority
     * `rate`) from two sources adds up in btl_upload_b7b3762d5da8.
     */
    readonly type: number;
    /** A literal maximum stack count, or null when none or set from a blackboard key. */
    readonly maxStacks: number | null;
    /** The blackboard key the applying skill sets the maximum with (useMaxStackCntKey), e.g. `max_stack`. */
    readonly maxStacksKey: string | null;
    /** stackingSettings.stackingKey: buffs of different files with one key are one buff for stacking (Liino's two stances: `liino_atk_up`). */
    readonly key: string | null;
    /** stackingSettings.priorityKey when usePriorityKey is set: instances compete by this value (the strongest acts), or null. */
    readonly priorityKey: string | null;
    /** stackingSettings.negatePriority: the lowest priority value wins. */
    readonly negatePriority: boolean;
    /** The literal maxStackCnt as written (0: no limit), whatever useMaxStackCntKey says. */
    readonly maxStackCnt: number;
  };
  /**
   * The decorate-mask condition every damage modifier of the buff shares
   * (CheckDamageDecorateMask: checkType, mask), or null when there is none
   * or they differ.
   */
  readonly damageMask: { readonly checkType: number; readonly mask: number } | null;
  /**
   * The elements the buff's damage modifiers can reach (damageModifierElements), or null when one of them reaches
   * every element (no element condition, or one this reader doesn't know), or the buff has none.
   */
  readonly damageElements: readonly Element[] | null;
  /** The buff's own tags (applyTags tagId): what tag checks on it see (e.g. −1757502026, a shield). */
  readonly applyTags: readonly number[];
  /** The buff's own blackboard (key → valueDouble): what its keys read when the creating action doesn't assign them. */
  readonly blackboard: Readonly<Record<string, number>>;
  /**
   * The skill the owner's basic-attack input maps to while the buff is
   * enabled (a ComboCacheAction of cmdType 0 in its buffEvent 5), or null
   * (Yvonne's talent-1 Final Strike: attack5).
   */
  readonly basicAttack: string | null;
  /**
   * The common affix buffs its enabled VulnerableAction and EnhancedAction create
   * (`buff_common_affixes_{vulnerable,enhance}_<element>`, by the action's subType: AFFIX_ELEMENTS): the buffs a battle
   * log lists its Susceptibility and Amp under (ZMDLogs names the affix, not the buff that created it:
   * buff_chr_0032_lizhiyan_talent1_vulnerable's Nature and Cryo Susceptibility are logged as
   * buff_common_affixes_vulnerable_natural / _crystal).
   */
  readonly affixes: readonly string[];
}

/**
 * The element of a VulnerableAction's or EnhancedAction's subType, as the affix buff it creates names it. From the
 * actions whose child buff names it (Li Zhiyan 3 natural, 5 crystal; Zhuang Fangyi 6 pulse; Si's soul_max 0 all) and
 * the skill descriptions of the rest (Estella's combo 2 Physical; Gilberta's, Tangtang's, Liino's 1 Arts; Camille's
 * 4 Heat; Avywenna's 6 Electric); each is checked against the affix buff's own attribute where it has one.
 */
const AFFIX_ELEMENTS: Readonly<Record<number, string>> = { 0: "all", 1: "spell", 2: "physical", 3: "natural", 4: "fire", 5: "crystal", 6: "pulse" };

/**
 * A damage type's element by its number (CheckDamageType's damageType, CheckDamageTypeMask's bit 1 << n), as
 * skillCompile.ts DAMAGE_ELEMENT reads a DamageAction's: 0 physical, 2 Heat, 3 Electric, 4 Cryo, 6 Nature. The
 * other bits (1, 5, 7) name no element the logs or the kits have.
 */
const DAMAGE_TYPE_ELEMENT: Readonly<Record<number, Element>> = { 0: "physical", 2: "fire", 3: "pulse", 4: "cryst", 6: "natural" };
const ELEMENT_ORDER: readonly Element[] = ["physical", "fire", "pulse", "cryst", "natural", "ether"];

/**
 * The elements a buff's damage modifiers reach (RawBuffFile.damageElements): per damageModifier, its condition's
 * enabled CheckDamageTypeMask (damageTypeMask bits) and CheckDamageType (damageType) intersected; the union over the
 * modifiers. A modifier is left out where a CompareFloat in its condition fails on a key of the buff's own blackboard
 * that the file names nowhere else (no action of the buff sets it; no other file of the data names it either, which
 * tests/buffdata-elements.test.ts checks): Hard 27's stage Electrification
 * (buff_common_pulse_pulse_conduct_triggered_do) reaches mask 92 (the Arts elements), and physical (mask 129) only
 * where `if_contain_physicdamage` = 1, which stays its blackboard's 0. Null when a reachable modifier has no element
 * condition or one with a bit this reader doesn't know, or when none is reachable.
 */
function damageModifierElements(j: Record<string, unknown>, text: string): Element[] | null {
  const modifiers = Array.isArray(j["damageModifier"]) ? (j["damageModifier"] as unknown[]) : [];
  const blackboard = new Map<string, number>();
  for (const b of Array.isArray(j["blackboard"]) ? (j["blackboard"] as Record<string, unknown>[]) : []) {
    if (typeof b["key"] === "string" && typeof b["valueDouble"] === "number") blackboard.set(b["key"], b["valueDouble"]);
  }
  const named = (key: string) => text.split(`"${key}"`).length - 1;
  const literal = (v: unknown): number | null => {
    const o = (v ?? {}) as Record<string, unknown>;
    return o["useBlackboardKey"] === true ? null : typeof o["value"] === "number" ? o["value"] : null;
  };
  const cmp = (x: number, y: number, code: number): boolean | null => (code === 0 ? x < y : code === 1 ? x <= y : code === 2 ? x > y : code === 3 ? x >= y : code === 4 ? x === y : null);
  const union = new Set<Element>();
  let reachable = 0;
  for (const dm of modifiers) {
    const cond = ((dm ?? {}) as Record<string, unknown>)["condition"] as Record<string, unknown> | undefined;
    const actions = (Array.isArray(cond?.["actionData"]) ? (cond["actionData"] as Record<string, unknown>[]) : []).filter((a) => a["isEnable"] === true);
    // A comparison on a key nothing sets, which its blackboard's value fails: the modifier never acts.
    const comparisons = actions.filter((a) => String(a["$type"]).includes("Core.CompareFloat+"));
    const neverActs = comparisons.some((a) => {
      const va = (a["valueA"] ?? {}) as Record<string, unknown>;
      const key = va["useBlackboardKey"] === true && typeof va["blackboardKey"] === "string" ? va["blackboardKey"] : null;
      const y = literal(a["valueB"]);
      if (key === null || y === null || !blackboard.has(key)) return false;
      const uses = comparisons.filter((c) => ((c["valueA"] ?? {}) as Record<string, unknown>)["blackboardKey"] === key).length;
      if (named(key) !== 1 + uses) return false;
      const v = cmp(blackboard.get(key) as number, y, Number(a["compare"] ?? 0));
      return v !== null && (a["invertCondition"] === true ? v : !v);
    });
    if (neverActs) continue;
    reachable++;
    let elements: Set<Element> | null = null;
    for (const a of actions) {
      if (a["invertCondition"] === true) continue;
      const t = String(a["$type"]);
      let these: Element[] | "unknown" | null = null;
      if (t.includes("Conditions.CheckDamageTypeMask+")) {
        const mask = Number(a["damageTypeMask"]);
        const bits = [...Array(31).keys()].filter((b) => (mask & (1 << b)) !== 0);
        these = bits.every((b) => DAMAGE_TYPE_ELEMENT[b] !== undefined) ? bits.map((b) => DAMAGE_TYPE_ELEMENT[b] as Element) : "unknown";
      } else if (t.includes("Conditions.CheckDamageType+")) {
        const e = DAMAGE_TYPE_ELEMENT[Number(a["damageType"])];
        these = e ? [e] : "unknown";
      }
      if (these === "unknown") return null;
      if (these) elements = new Set(elements ? these.filter((e) => (elements as Set<Element>).has(e)) : these);
    }
    if (!elements) return null;
    for (const e of elements) union.add(e);
  }
  return reachable === 0 ? null : ELEMENT_ORDER.filter((e) => union.has(e));
}

const ALLOWED = DATA_FILES.json.BuffData.map(globToRegExp);

export function isBuffFileListed(buffId: string): boolean {
  return ALLOWED.some((re) => re.test(buffId));
}

/** Where a BuffData file is. */
export function buffFilePath(buffId: string): string {
  return join(sourceDir("rmxlinux"), "Json", "BuffData", `${buffId}.json`);
}

/** One action found in a game JSON tree (actionsOfType): its JSON path (as `gamedata who` prints paths) and the action. */
export interface FoundAction {
  readonly path: string;
  readonly action: Record<string, unknown>;
}

/**
 * The enabled actions whose `$type` contains `type` in a BuffData or SkillData file's JSON (round 33, the
 * round-34-hitstop report point 3: kits.ts dilationOf, perfectDodgeData and a scratch scan each walked a buff for its
 * TimeDilationActions). `subtrees` "skip-disabled" (default): a disabled node and everything under it left out, as
 * the game runs them; "all": every node walked, only the action's own isEnable read.
 */
export function actionsOfType(json: unknown, type: string, opts: { readonly subtrees?: "skip-disabled" | "all" } = {}): FoundAction[] {
  const out: FoundAction[] = [];
  const all = opts.subtrees === "all";
  const walk = (node: unknown, path: string): void => {
    if (Array.isArray(node)) return node.forEach((x, i) => walk(x, `${path}[${i}]`));
    if (typeof node !== "object" || node === null) return;
    const o = node as Record<string, unknown>;
    if (!all && o["isEnable"] === false) return;
    if (typeof o["$type"] === "string" && o["$type"].includes(type) && o["isEnable"] !== false) out.push({ path, action: o });
    for (const [k, v] of Object.entries(o)) walk(v, `${path}.${k}`);
  };
  walk(json, "");
  return out;
}

/** The enabled actions of a type in a BuffData file (actionsOfType), with the file's JSON; null when it isn't fetched. */
export function buffActions(buffId: string, type: string, opts: { readonly subtrees?: "skip-disabled" | "all" } = {}): { readonly json: Record<string, unknown>; readonly actions: FoundAction[] } | null {
  const file = buffFilePath(buffId);
  if (!existsSync(file)) return null;
  const json = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
  return { json, actions: actionsOfType(json, type, opts) };
}

/** Reads a buff file, or returns null when the game has none for this ID. */
export function readBuffFile(buffId: string): RawBuffFile | null {
  if (!isBuffFileListed(buffId)) {
    throw new Error(`buff file ${buffId} isn't covered by packages/data/tables.json json.BuffData; add a pattern so it gets fetched`);
  }
  const file = join(sourceDir("rmxlinux"), "Json", "BuffData", `${buffId}.json`);
  if (!existsSync(file)) return null;
  const ctx: Ctx = { source: "rmxlinux", path: `BuffData/${buffId}` };
  const text = readFileSync(file, "utf8");
  const j = obj(parseJsonExact(text), ctx);
  const ac = at(ctx, "attributeModifier");
  const mods = get(obj(j["attributeModifier"], ac), "attributeModifiers", ac, arr);
  const sc = at(ctx, "stackingSettings");
  const stackingRaw = obj(j["stackingSettings"], sc);
  const literalMax = get(stackingRaw, "maxStackCnt", sc, int);
  const masks = (Array.isArray(j["damageModifier"]) ? (j["damageModifier"] as unknown[]) : []).map((dm, i) => {
    const dc = at(at(ctx, "damageModifier"), i);
    const cond = obj(dm, dc)["condition"];
    const actions = cond && typeof cond === "object" && Array.isArray((cond as Record<string, unknown>)["actionData"]) ? ((cond as Record<string, unknown>)["actionData"] as unknown[]) : [];
    const found = actions
      .map((a) => a as Record<string, unknown>)
      .filter((a) => typeof a["$type"] === "string" && (a["$type"] as string).includes("CheckDamageDecorateMask") && a["isEnable"] === true)
      .map((a) => `${get(a, "checkType", dc, int)}:${get(a, "mask", dc, int)}`);
    return found.length === 1 ? (found[0] as string) : found.length === 0 ? "" : "many";
  });
  // buffEvent 5 runs while the buff is enabled: an input mapping there holds as long as it does.
  const mapped = new Set<string>();
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (typeof node !== "object" || node === null) return;
    const o = node as Record<string, unknown>;
    if (typeof o["$type"] === "string" && o["$type"].includes("ComboCacheAction") && o["isEnable"] !== false) {
      for (const m of (o["mappingDataList"] ?? []) as Record<string, unknown>[]) if ((m["cmdType"] ?? 0) === 0 && typeof m["skillId"] === "string") mapped.add(m["skillId"]);
    }
    for (const v of Object.values(o)) walk(v);
  };
  for (const e of (Array.isArray(j["buffEventAction"]) ? j["buffEventAction"] : []) as Record<string, unknown>[]) if (e["buffEvent"] === 5) walk(e["actions"]);
  // Affix buffs its Susceptibility and Amp actions create (RawBuffFile.affixes).
  const affixes = new Set<string>();
  const affixWalk = (node: unknown): void => {
    if (Array.isArray(node)) return node.forEach(affixWalk);
    if (typeof node !== "object" || node === null) return;
    const o = node as Record<string, unknown>;
    const t = typeof o["$type"] === "string" ? o["$type"] : "";
    const kind = t.includes("Core.VulnerableAction+") ? "vulnerable" : t.includes("Core.EnhancedAction+") ? "enhance" : null;
    if (kind && o["isEnable"] === true) {
      const element = AFFIX_ELEMENTS[get(o, "subType", ctx, int)];
      if (element === undefined) throw new DataError("rmxlinux", `BuffData/${buffId}`, `a ${kind} action of unknown subType ${String(o["subType"])}`);
      affixes.add(`buff_common_affixes_${kind}_${element}`);
    }
    for (const v of Object.values(o)) affixWalk(v);
  };
  affixWalk(j);
  if (mapped.size > 1) throw new DataError("rmxlinux", `BuffData/${buffId}`, `maps the basic-attack input to several skills (${[...mapped].join(", ")})`);
  const shared = masks.length > 0 && masks.every((m) => m === masks[0]) && masks[0] !== "" && masks[0] !== "many" ? (masks[0] as string).split(":").map(Number) : null;
  return {
    id: buffId,
    stacking: {
      type: get(stackingRaw, "stackingType", sc, int),
      maxStacks: stackingRaw["useMaxStackCntKey"] === true || literalMax <= 0 ? null : literalMax,
      maxStacksKey: stackingRaw["useMaxStackCntKey"] === true && typeof stackingRaw["maxStackCntKey"] === "string" ? (stackingRaw["maxStackCntKey"] as string) : null,
      key: typeof stackingRaw["stackingKey"] === "string" && stackingRaw["stackingKey"] !== "" ? (stackingRaw["stackingKey"] as string) : null,
      priorityKey: stackingRaw["usePriorityKey"] === true && typeof stackingRaw["priorityKey"] === "string" && stackingRaw["priorityKey"] !== "" ? (stackingRaw["priorityKey"] as string) : null,
      negatePriority: stackingRaw["negatePriority"] === true,
      maxStackCnt: literalMax,
    },
    damageMask: shared ? { checkType: shared[0] as number, mask: shared[1] as number } : null,
    damageElements: damageModifierElements(j, text),
    applyTags: (Array.isArray(j["applyTags"]) ? (j["applyTags"] as unknown[]) : []).map((t, i) => get(obj(t, at(at(ctx, "applyTags"), i)), "tagId", at(at(ctx, "applyTags"), i), int)),
    blackboard: Object.fromEntries(
      (Array.isArray(j["blackboard"]) ? (j["blackboard"] as unknown[]) : []).flatMap((b, i) => {
        const bc = at(at(ctx, "blackboard"), i);
        const o = obj(b, bc);
        return typeof o["valueDouble"] === "number" ? [[get(o, "key", bc, str), o["valueDouble"]] as const] : [];
      }),
    ),
    basicAttack: [...mapped][0] ?? null,
    affixes: [...affixes].sort(),
    attributeModifiers: mods.map((m, i) => {
      const mc = at(at(ac, "attributeModifiers"), i);
      const mo = obj(m, mc);
      const pc = at(mc, "param");
      const param = obj(mo["param"], pc);
      return {
        attr: get(mo, "attributeType", mc, int),
        slot: get(mo, "formulaItem", mc, int),
        target: get(mo, "modifyAttributeType", mc, int),
        key: param["useBlackboardKey"] === true ? get(param, "blackboardKey", pc, str) : null,
        literal: get(param, "value", pc, num),
      };
    }),
  };
}

const childAffixIndexes = versionCache<"index", Map<string, Set<string>>>();

/**
 * The common affix buffs a battle log lists a buff under when it is the child buff a Susceptibility or Amp action
 * creates in its place (VulnerableAction / EnhancedAction with asChildBuff and a childBuffId), by the creating action's
 * subType (AFFIX_ELEMENTS). The child's own file has no such action, so RawBuffFile.affixes can't say it: Ardelia's
 * buff_chr_0025_ardelia_normal_skill_vulnerable makes buff_chr_0025_ardelia_affixes_vulnerable_spell_child (subType 1)
 * and _physic_child (subType 2), and ZMDLogs lists them as buff_common_affixes_vulnerable_spell (one entry per Arts
 * element) and _physical (fixtures/pending/zmdlogs-4e3651100056.json 15251 ms: 0.28 each, the engine's own value; the
 * same in zmdlogs-c3c735dbb022.json 18219 ms at 0.24). Every listed BuffData file is scanned once, on first use.
 */
export function affixesAsChild(buffId: string): string[] {
  let childAffixIndex = childAffixIndexes.get().get("index");
  if (!childAffixIndex) {
    const index = new Map<string, Set<string>>();
    const dir = join(sourceDir("rmxlinux"), "Json", "BuffData");
    const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json") && isBuffFileListed(f.slice(0, -5))) : [];
    for (const f of files) {
      const text = readFileSync(join(dir, f), "utf8");
      if (!/"asChildBuff":\s*true/.test(text) || !(text.includes("Core.VulnerableAction+") || text.includes("Core.EnhancedAction+"))) continue;
      const ctx: Ctx = { source: "rmxlinux", path: `BuffData/${f.slice(0, -5)}` };
      const walk = (node: unknown): void => {
        if (Array.isArray(node)) return node.forEach(walk);
        if (typeof node !== "object" || node === null) return;
        const o = node as Record<string, unknown>;
        const t = typeof o["$type"] === "string" ? o["$type"] : "";
        const kind = t.includes("Core.VulnerableAction+") ? "vulnerable" : t.includes("Core.EnhancedAction+") ? "enhance" : null;
        const child = o["childBuffId"] as Record<string, unknown> | undefined;
        if (kind && o["isEnable"] === true && o["asChildBuff"] === true && child && child["useBlackboardKey"] !== true && typeof child["value"] === "string" && child["value"] !== "") {
          const element = AFFIX_ELEMENTS[get(o, "subType", ctx, int)];
          if (element === undefined) throw new DataError("rmxlinux", ctx.path, `a ${kind} action of unknown subType ${String(o["subType"])}`);
          const affix = `buff_common_affixes_${kind}_${element}`;
          // The common affix's own default child is the affix itself.
          if (child["value"] !== affix) index.set(child["value"], new Set([...(index.get(child["value"]) ?? []), affix]));
        }
        for (const v of Object.values(o)) walk(v);
      };
      walk(parseJsonExact(text));
    }
    childAffixIndexes.get().set("index", (childAffixIndex = index));
  }
  return [...(childAffixIndex.get(buffId) ?? [])].sort();
}

/**
 * The effect buffs a BuffData or SkillData file attaches to a skill cast
 * (CreateBuffAttachingSkill: the buff lives with the cast, ending with it):
 * those with an attribute modifier, or a damage modifier that doesn't check
 * the damage's cast ID (CheckSkillCastId), so it acts on whatever its holder
 * deals meanwhile. Files tables.json doesn't cover, or that don't exist,
 * have none.
 */
export function skillAttachedEffects(dir: "BuffData" | "SkillData", id: string): string[] {
  const listed = dir === "BuffData" ? isBuffFileListed(id) : ALLOWED_SKILL_FILE(id);
  const file = join(sourceDir("rmxlinux"), "Json", dir, `${id}.json`);
  if (!listed || !existsSync(file)) return [];
  const text = readFileSync(file, "utf8");
  if (!text.includes("CreateBuffAttachingSkill")) return [];
  const created = new Set<string>();
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (typeof node !== "object" || node === null) return;
    const o = node as Record<string, unknown>;
    if (typeof o["$type"] === "string" && o["$type"].includes("CreateBuffAttachingSkill") && o["isEnable"] !== false) {
      for (const b of Array.isArray(o["buffs"]) ? (o["buffs"] as Record<string, unknown>[]) : []) if (typeof b["buffId"] === "string") created.add(b["buffId"]);
    }
    for (const v of Object.values(o)) walk(v);
  };
  walk(JSON.parse(text));
  return [...created].filter((b) => {
    if (!isBuffFileListed(b)) return false;
    const path = join(sourceDir("rmxlinux"), "Json", "BuffData", `${b}.json`);
    if (!existsSync(path)) return false;
    const raw = readFileSync(path, "utf8");
    const j = JSON.parse(raw) as { attributeModifier?: { attributeModifiers?: unknown[] }; damageModifier?: unknown[] };
    const dms = Array.isArray(j.damageModifier) ? j.damageModifier : [];
    return (j.attributeModifier?.attributeModifiers?.length ?? 0) > 0 || dms.some((d) => !JSON.stringify(d).includes("CheckSkillCastId"));
  });
}

const SKILL_SLOTS = ["battle", "combo", "ultimate"] as const;

/**
 * Skills an operator's own buff and skill files switch a skill slot to
 * (ChangeSkillAction `targetSkillId`, `skillSlot` 0 battle, 1 combo, 2
 * ultimate): Si's Final Stroke, which CharGrowthTable puts in no skill
 * group. Only files tables.json covers are read.
 */
export function switchedSkills(charId: string): Map<string, (typeof SKILL_SLOTS)[number]> {
  const out = new Map<string, (typeof SKILL_SLOTS)[number]>();
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (typeof node !== "object" || node === null) return;
    const o = node as Record<string, unknown>;
    if (typeof o["$type"] === "string" && o["$type"].includes("ChangeSkillAction") && typeof o["targetSkillId"] === "string") {
      const slot = SKILL_SLOTS[Number(o["skillSlot"])];
      if (slot) out.set(o["targetSkillId"], slot);
    }
    for (const v of Object.values(o)) walk(v);
  };
  for (const f of skillChangeFiles(charId)) walk(JSON.parse(f.text));
  return out;
}

/** An operator's own BuffData and SkillData files tables.json covers that hold a ChangeSkillAction: folder, id, text. */
function skillChangeFiles(charId: string): { readonly folder: "BuffData" | "SkillData"; readonly id: string; readonly text: string }[] {
  const out: { folder: "BuffData" | "SkillData"; id: string; text: string }[] = [];
  for (const [dir, prefix, listed] of [["BuffData", `buff_${charId}`, isBuffFileListed], ["SkillData", charId, (id: string) => ALLOWED_SKILL_FILE(id)]] as const) {
    const path = join(sourceDir("rmxlinux"), "Json", dir);
    if (!existsSync(path)) continue;
    for (const f of readdirSync(path)) {
      const id = f.replace(/\.json$/, "");
      if (!f.endsWith(".json") || !id.startsWith(prefix) || !listed(id)) continue;
      const text = readFileSync(join(path, f), "utf8");
      if (text.includes("ChangeSkillAction")) out.push({ folder: dir, id, text });
    }
  }
  return out;
}

/** One ChangeSkillAction of an operator's data (skillChanges): what it swaps in, for how long, and what holds it. */
export interface SkillChange {
  /** The file it sits in: a buff (BuffData) or a skill (SkillData). */
  readonly folder: "BuffData" | "SkillData";
  readonly file: string;
  /** Where in the file: `buffEvent 5` (a buff's while-enabled actions: the swap lasts while the buff does), `buffEvent 2`, `frame 21`, or none. */
  readonly at: string | null;
  readonly slot: (typeof SKILL_SLOTS)[number] | undefined;
  readonly target: string;
  /** The skill it turns back to (revertedSkillId, where the data names one). */
  readonly reverts: string | null;
  /** Its own timer: `duration` (seconds; a blackboard key's default where it reads one) and `lifeTimeType` as the data gives them. */
  readonly duration: number | string | null;
  readonly lifeTimeType: number | null;
  /** inheritOriginSkillCdProgress: the swapped-in skill takes the replaced one's cooldown progress. */
  readonly inheritsCooldown: boolean;
  /** Off in the game: its own isEnable false, or a disabled action above it. */
  readonly disabled: boolean;
}

/**
 * Every ChangeSkillAction of an operator's own buff and skill files (round 70, the round-69-fire-chains report point 3:
 * Laevatain's empowered battle skill had its own 15 s timer, lifeTimeType 2, in ring_start_asset's while-enabled
 * actions, which took several `gamedata tree` reads to find): `efsim kit` prints it beside the swapped-in skill's
 * `available`, so a kit gate that differs from the data's timer shows.
 */
export function skillChanges(charId: string): SkillChange[] {
  const out: SkillChange[] = [];
  const value = (v: unknown): number | string | null => {
    if (typeof v === "number") return v;
    if (typeof v !== "object" || v === null) return null;
    const o = v as Record<string, unknown>;
    return o["useBlackboardKey"] === true && typeof o["blackboardKey"] === "string" ? `key ${o["blackboardKey"]} (default ${String(o["value"])})` : typeof o["value"] === "number" ? o["value"] : null;
  };
  for (const f of skillChangeFiles(charId)) {
    const walk = (node: unknown, at: string | null, off: boolean): void => {
      if (Array.isArray(node)) return node.forEach((x) => walk(x, at, off));
      if (typeof node !== "object" || node === null) return;
      const o = node as Record<string, unknown>;
      const here = typeof o["buffEvent"] === "number" ? `buffEvent ${o["buffEvent"]}` : typeof o["_startFrame"] === "number" ? `frame ${o["_startFrame"]}` : at;
      const disabled = off || (typeof o["$type"] === "string" && o["isEnable"] === false);
      if (typeof o["$type"] === "string" && o["$type"].includes("ChangeSkillAction") && typeof o["targetSkillId"] === "string") {
        out.push({
          folder: f.folder,
          file: f.id,
          at: here,
          slot: SKILL_SLOTS[Number(o["skillSlot"])],
          target: o["targetSkillId"],
          reverts: typeof o["revertedSkillId"] === "string" && o["specificRevertedSkillId"] !== false ? o["revertedSkillId"] : null,
          duration: value(o["duration"]),
          lifeTimeType: typeof o["lifeTimeType"] === "number" ? o["lifeTimeType"] : null,
          inheritsCooldown: o["inheritOriginSkillCdProgress"] === true,
          disabled,
        });
      }
      for (const v of Object.values(o)) walk(v, here, disabled);
    };
    walk(JSON.parse(f.text), null, false);
  }
  return out;
}

/**
 * Helper skills an operator's skills reach through CastSkill (and those
 * reach in turn) that no skill group lists: Purrchena's shield loop and
 * blocks; also through the operator's own BuffData its skills name (a
 * CreateBuff, a switch config) and those buffs name in turn: Zhuang
 * Fangyi's ultimate_skill_end, cast when her Empyrean state ends. Each
 * maps to its owner, the listed skill whose ID is the longest prefix of the
 * helper's (else the skill that casts it, or that created the buff that
 * does): the helper is in the owner's group and takes its level values.
 * Only listed SkillData and BuffData files are read, and only helpers with
 * a file are returned.
 */
export function castHelpers(groups: Readonly<Record<string, string>>): Map<string, string> {
  const out = new Map<string, string>();
  const known = new Set(Object.keys(groups));
  const seenBuffs = new Set<string>();
  // Each file to read, with the skill it counts as (for a buff: the skill that named it).
  const queue: { id: string; buff: boolean; via: string }[] = [...known].map((id) => ({ id, buff: false, via: id }));
  const skills = join(sourceDir("rmxlinux"), "Json", "SkillData");
  const buffs = join(sourceDir("rmxlinux"), "Json", "BuffData");
  const fileOf = (id: string) => (ALLOWED_SKILL_FILE(id) && existsSync(join(skills, `${id}.json`)) ? join(skills, `${id}.json`) : null);
  const buffFileOf = (id: string) => (isBuffFileListed(id) && existsSync(join(buffs, `${id}.json`)) ? join(buffs, `${id}.json`) : null);
  const charOf = (id: string) => /^(chr_\d+_[a-z]+)_/.exec(id)?.[1];
  while (queue.length > 0) {
    const { id, buff, via } = queue.shift() as { id: string; buff: boolean; via: string };
    const file = buff ? buffFileOf(id) : fileOf(id);
    if (!file) continue;
    const text = readFileSync(file, "utf8");
    // The operator's own buffs it names (CreateBuff, switchToBuffConfig, …): followed for their CastSkill.
    const char = charOf(buff ? id.replace(/^buff_/, "") : id);
    const ownBuff = char ? new RegExp(`^buff_${char}_`) : null;
    if (!text.includes("CastSkill+Data") && !(ownBuff && text.includes(`buff_${char}_`))) continue;
    const walk = (node: unknown): void => {
      if (Array.isArray(node)) return node.forEach(walk);
      if (typeof node === "string") {
        if (ownBuff?.test(node) && node !== id && !seenBuffs.has(node) && buffFileOf(node)) {
          seenBuffs.add(node);
          queue.push({ id: node, buff: true, via: buff ? via : id });
        }
        return;
      }
      if (typeof node !== "object" || node === null) return;
      const o = node as Record<string, unknown>;
      if (typeof o["$type"] === "string" && o["$type"].includes("CastSkill+Data") && o["isEnable"] !== false) {
        const target = (o["skillId"] as { value?: unknown } | undefined)?.value;
        if (typeof target === "string" && !known.has(target) && fileOf(target)) {
          known.add(target);
          queue.push({ id: target, buff: false, via: target });
          const caster = buff ? via : id;
          const prefix = Object.keys(groups).filter((g) => target.startsWith(`${g}_`)).sort((a, b) => b.length - a.length)[0];
          out.set(target, prefix ?? out.get(caster) ?? caster);
        }
      }
      for (const v of Object.values(o)) walk(v);
    };
    walk(JSON.parse(text));
  }
  return out;
}

/**
 * When an Arts Burst deals its damage: its buff
 * (buff_common_<e>_<e>_triggered) does it in its first tick, after one
 * triggerInterval when waitFirstTriggerInterval is set (frames per element;
 * the elements whose file isn't fetched are left out).
 */
export function burstDelays(): Partial<Record<"fire" | "pulse" | "cryst" | "natural", number>> {
  const out: Partial<Record<"fire" | "pulse" | "cryst" | "natural", number>> = {};
  for (const e of ["fire", "pulse", "cryst", "natural"] as const) {
    const file = join(sourceDir("rmxlinux"), "Json", "BuffData", `buff_common_${e}_${e}_triggered.json`);
    if (!existsSync(file)) continue;
    const b = JSON.parse(readFileSync(file, "utf8")) as { triggerInterval?: { value?: number }; waitFirstTriggerInterval?: boolean };
    out[e] = b.waitFirstTriggerInterval ? Math.round((b.triggerInterval?.value ?? 0) * 30) : 0;
  }
  return out;
}

/**
 * What a Staggered enemy takes (BuffData buff_common_poise_break_damage_taken_scale, on the enemy while Staggered):
 * its one damage processor, a DamageScaleProcessor on the defender's side (side 1) in ProdCalcZone, adds its
 * blackboard's dmg_up (0.3): the multiplicative zone × (1 + 0.3). Talos Wiki, 666bj and GameKee agree on ×1.3, and so
 * do the logs (ZMDLogs lists it as prod_vuln_taken 0.3 on hits while Staggered). Any other shape is an error.
 */
export function staggerDamageTaken(): number {
  const id = "buff_common_poise_break_damage_taken_scale";
  const file = join(sourceDir("rmxlinux"), "Json", "BuffData", `${id}.json`);
  if (!existsSync(file)) throw new DataError("rmxlinux", `BuffData/${id}`, "not fetched (the Stagger multiplier comes from it)");
  const ctx: Ctx = { source: "rmxlinux", path: `BuffData/${id}` };
  const j = obj(parseJsonExact(readFileSync(file, "utf8")), ctx);
  const mods = get(j, "damageModifier", ctx, arr);
  const procs = mods.flatMap((m, i) => get(obj(m, at(at(ctx, "damageModifier"), i)), "damageProcessors", at(at(ctx, "damageModifier"), i), arr));
  const p = procs.length === 1 ? obj(procs[0], at(ctx, "damageProcessors")) : null;
  if (!p || !String(p["$type"]).includes("DamageScaleProcessor") || p["side"] !== 1 || p["zoneName"] !== "ProdCalcZone") {
    throw new DataError("rmxlinux", `BuffData/${id}`, "expected one DamageScaleProcessor on the defender's side in ProdCalcZone");
  }
  const add = obj(p["addition"], at(ctx, "addition"));
  const key = add["useBlackboardKey"] ? str(add["blackboardKey"], at(ctx, "addition.blackboardKey")) : null;
  const value = key === null ? num(add["value"], at(ctx, "addition.value")) : (get(j, "blackboard", ctx, arr) as Record<string, unknown>[]).find((b) => b["key"] === key)?.["valueDouble"];
  if (typeof value !== "number" || !(value > 0)) throw new DataError("rmxlinux", `BuffData/${id}`, `no positive value for ${key ?? "addition"}`);
  return value;
}

/**
 * The Stagger a Lift and a Knock Down deal of their own (BuffData buff_physical_airborne, buff_physical_knockdown): the
 * Stagger unit (damageAttributeType 1) beside the damage unit of the one DamageAction the buff runs as it starts, whose
 * value is its blackboard's `poise` (10). A ReadSkillSettingData before it stores the setting 击飞失衡 / 倒地失衡 into
 * that key, raised by the applier's Arts Intensity; the settings' table isn't in the sources, the logs give the raise
 * (reactions.ts artsIntensityStagger). Crush and Breach have no such unit: one that gains it is an error here.
 */
export function statusStagger(): Readonly<Record<"lift" | "knockdown", number>> {
  const unitsOf = (id: string) => {
    const read = buffActions(id, "Core.DamageAction+");
    if (!read) throw new DataError("rmxlinux", `BuffData/${id}`, "not fetched (what the status does to the Stagger bar comes from it)");
    const units = read.actions.flatMap(({ action }) => ((action["damageUnits"] ?? []) as Record<string, unknown>[]).filter((unit) => unit["damageAttributeType"] === 1));
    return { json: read.json, units };
  };
  for (const id of ["buff_physical_do_crushed", "buff_physical_do_fracture"]) {
    if (unitsOf(id).units.length > 0) throw new DataError("rmxlinux", `BuffData/${id}`, "a Stagger unit, which the engine doesn't deal for this status");
  }
  const poiseOf = (id: string) => {
    const { json, units } = unitsOf(id);
    const value = (units[0]?.["poiseCalculation"] as { readonly value?: { readonly useBlackboardKey?: boolean; readonly blackboardKey?: string } } | undefined)?.value;
    if (units.length !== 1 || value?.useBlackboardKey !== true) throw new DataError("rmxlinux", `BuffData/${id}`, "expected one Stagger unit that reads a blackboard key");
    const poise = ((json["blackboard"] ?? []) as { readonly key?: unknown; readonly valueDouble?: unknown }[]).find(({ key }) => key === value.blackboardKey)?.valueDouble;
    if (typeof poise !== "number" || !(poise > 0)) throw new DataError("rmxlinux", `BuffData/${id}`, `no positive value for ${value.blackboardKey ?? "its Stagger"}`);
    return poise;
  };
  return { lift: poiseOf("buff_physical_airborne"), knockdown: poiseOf("buff_physical_knockdown") };
}

/** Frames the perfect-dodge skill holds the dodger (common_character_perfect_dodge: durationFrame 15, exclusiveFrame 15; its SkillData isn't fetched). */
const PERFECT_DODGE_SKILL_FRAMES = 15;

/**
 * A perfect dodge, from the game's own buffs: the dash (buff_common_dash)
 * makes the dodger immune for its duration, and an enemy hit landing on it
 * then (buff_common_dash_behit_listener, abilityEvent 101) is perfectly
 * dodged: SP (`atb`), a global slow-down the dodger is exempt from
 * (TimeDilationAction layer 0, cooldowns untouched), and the dodger's own
 * freeze (layer 1). Null when the files aren't fetched.
 */
export function perfectDodgeData(): PerfectDodge | null {
  const read = (id: string) => {
    const file = join(sourceDir("rmxlinux"), "Json", "BuffData", `${id}.json`);
    return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>) : null;
  };
  const dash = read("buff_common_dash");
  const listener = read("buff_common_dash_behit_listener");
  if (!dash || !listener) return null;
  const seconds = (v: unknown) => Number((v as { value?: unknown } | undefined)?.value ?? 0);
  const sp = ((listener["blackboard"] ?? []) as { key?: unknown; valueDouble?: unknown }[]).find((b) => b.key === "atb")?.valueDouble;
  // The melee listener (the first: abilityEvent 101); the projectile one (161) differs only in its slow-downs' lengths.
  const melee = ((listener["abilityEventAction"] ?? []) as Record<string, unknown>[])[0];
  const dilations = actionsOfType(melee, "TimeDilationAction", { subtrees: "all" }).map((f) => f.action);
  const layer = (n: number) => {
    const o = dilations.find((d) => d["layer"] === n);
    return o ? (slowdownOf(o, Infinity) ?? []) : [];
  };
  if (typeof sp !== "number") throw new Error("buff_common_dash_behit_listener: no atb in its blackboard");
  return {
    windowFrames: Math.round(seconds(dash["duration"]) * 30),
    sp,
    slowdown: layer(0),
    dodgerSlowdown: layer(1),
    busyFrames: PERFECT_DODGE_SKILL_FRAMES,
  };
}
