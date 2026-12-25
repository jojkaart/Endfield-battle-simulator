// A stage's rules on the enemy's statuses (engine EnemyStatusRules), which the stage's enemy carries from its birth
// (EnemyTable bornBuffs), read from the game's own BuffData (fetched since 2026-12-01, round 30: packages/data
// tables.json's buff_tower_* glob): the enemy's born buff (it saves the fight's first Arts element and changes the
// enemy's attributes) and the team's buff of the same id without `_enemy`, whose ability events 212 and 213 (an Arts
// Infliction or Vulnerable stack consumed or absorbed: no other file listens to them) say what each consumed stack
// gives. Its numbers come from the DungeonTable paramList of the stages listing the enemy (the text's placeholders:
// {atb1:0} is paramList key atb1), which must agree with the buff's own blackboard; the feature text the stage shows
// stays as a cross-check (tests/stage-rules.test.ts). Before the buffs were fetched (the stages round, 2026-12-01)
// the rule was read from that text alone: the data confirms its shape and values and corrects its SP to natural SP.

import { readFileSync } from "node:fs";
import { Attr, ELEMENTS, FPS, Slot, type AttrType, type ArtsElement, type EnemyBreakPhase, type EnemyEnrage, type EnemyRevival, type EnemyStatusRules, type Element, type RevivalLevelAnswer, type StageStagger, type SkillType, type SpKind, type StageTeamBuff } from "@efsim/engine/core";
import { DataError } from "./errors.ts";
import { DECORATE_BITS } from "./skillCompile.ts";
import { isNodeType, nodeType } from "./nodeType.ts";
import { arr, at, get, num, obj, str } from "./fields.ts";
import { parseJsonExact } from "./json.ts";
import { levelScriptSignals } from "./levelScript.ts";
import { listedFile, listedFiles, readTable, type SourceName } from "./sources.ts";
import { records } from "./tables/common.ts";
import type { EnemyAlias } from "./tables/enemies.ts";

/** A born buff whose rule the engine models: the feature text it stands for, and which stage param is which rule's SP. */
export interface StageStatusBuff {
  /** The lines of the stages' feature text the rule is (placeholders as the table writes them): a cross-check. */
  readonly text: readonly string[];
  /** The paramList key of each conversion's SP (the text's placeholders). */
  readonly keys: readonly [inflictionConsumed: string, vulnerableConsumed: string];
}

export const STAGE_STATUS_BUFFS: Readonly<Record<string, StageStatusBuff>> = {
  // Tower 24, the Siege File stages (indie_battletower024, _s, _ex: Bonekrusher Siegeknuckles).
  buff_tower_023_no_guard_on_consume_inflict_enemy: {
    text: [
      "For every 1 stack of Arts Infliction consumed or absorbed, apply 1 stack of Vulnerability and recover {atb1:0} SP.",
      "For every 1 stack of Vulnerability consumed or absorbed, apply 1 stack of Arts Infliction (of the element first applied in this battle) and recover {atb2:0} SP.",
    ],
    keys: ["atb1", "atb2"],
  },
};

/** The tags the team buff's consumption checks name (CheckBuffIdInContextAdvanced; the kits' notes name the same). */
const INFLICTION_TAG = -193971080; // Arts Infliction (OBJ Velocitous, Last Rite's talent 1)
const VULNERABLE_TAG = 1075718177; // buff_physical_no_guard
/** The ability events the team buff listens to: an Arts Infliction or Vulnerable stack consumed, or absorbed. */
const CONSUME_EVENTS = [212, 213];
/** SpellInfliction / CheckSpellInflictionType inflictionType → the engine's element. */
const INFLICTION_ELEMENTS: Readonly<Record<number, ArtsElement>> = { 0: "fire", 1: "pulse", 2: "cryst", 3: "natural" };

/** What an enemy's stage born buff gives it: its status rules. */
export interface StageBornBuffEffects {
  readonly statusRules: EnemyStatusRules;
}

type Obj = Record<string, unknown>;
const typeOf = (o: Obj): string => nodeType(o["$type"]);

function readBuff(source: SourceName, id: string): Obj | undefined {
  const file = listedFile("BuffData", id);
  if (!file) return undefined;
  return obj(parseJsonExact(readFileSync(file, "utf8")), { source, path: `BuffData/${id}` });
}

/** Every object under `node` whose $type names `type` (depth first, in order). */
function findAll(node: unknown, type: string, out: Obj[] = []): Obj[] {
  if (Array.isArray(node)) for (const x of node) findAll(x, type, out);
  else if (typeof node === "object" && node !== null) {
    const o = node as Obj;
    if (typeOf(o) === type && o["isEnable"] !== false) out.push(o);
    for (const x of Object.values(o)) findAll(x, type, out);
  }
  return out;
}

const keyOf = (v: unknown): string | null => {
  const o = v as { useBlackboardKey?: unknown; blackboardKey?: unknown } | undefined;
  return o?.useBlackboardKey === true && typeof o.blackboardKey === "string" ? o.blackboardKey : null;
};
const literalOf = (v: unknown): number | null => {
  const o = v as { useBlackboardKey?: unknown; value?: unknown } | undefined;
  return o?.useBlackboardKey === false && typeof o.value === "number" ? o.value : null;
};
const blackboard = (b: Obj): Map<string, number> =>
  new Map((Array.isArray(b["blackboard"]) ? (b["blackboard"] as Obj[]) : []).filter((x) => typeof x["valueDouble"] === "number").map((x) => [String(x["key"]), x["valueDouble"] as number]));

/** The born buff (on the enemy): the blackboard key it saves the fight's first infliction under. */
function readBornBuff(source: SourceName, id: string, b: Obj): { firstKey: string } {
  const where = `BuffData/${id}`;
  const fail = (why: string): never => {
    throw new DataError(source, where, why);
  };
  const events = get(b, "abilityEventAction", { source, path: where }, arr) as Obj[];
  const saves = events.flatMap((e) => findAll(e, "CheckSpellInflictionType"));
  if (saves.length !== 1) fail(`expected one CheckSpellInflictionType (the first element saved), found ${saves.length}`);
  const save = saves[0] as Obj;
  // mask 15: any of the four Arts elements; the CompareFloat on `start` before it keeps only the first.
  if (save["mask"] !== 15) fail(`the first element's mask is ${String(save["mask"])}, not 15 (every Arts element)`);
  if (findAll(events, "CompareFloat").length !== 1 || findAll(events, "ModifyDynamicBlackboard").length !== 1) fail("expected one CompareFloat and one ModifyDynamicBlackboard around the save (only the first infliction)");
  const firstKey = str(save["savedKey"], { source, path: `${where}.savedKey` });
  return { firstKey };
}

/**
 * The team buff's conversions: per tag consumed, what each stack gives (from both events, which must agree), with the
 * SP's blackboard key and kind (ObtainCostAction atbGainMethod: 1 returned, else natural, as spKindsOf reads skills).
 */
function readTeamBuff(source: SourceName, id: string, b: Obj, born: string, firstKey: string) {
  const where = `BuffData/${id}`;
  const fail = (why: string): never => {
    throw new DataError(source, where, why);
  };
  const out = new Map<number, { what: string; spKey: string; spKind: SpKind }>();
  const events = get(b, "abilityEventAction", { source, path: where }, arr) as Obj[];
  for (const [i, e] of events.entries()) {
    const ev = e["abilityEvent"];
    if (typeof ev !== "number" || !CONSUME_EVENTS.includes(ev)) fail(`abilityEventAction[${i}]: event ${String(ev)}, not a consumption (${CONSUME_EVENTS.join(", ")})`);
    const tags = findAll(e, "CheckBuffIdInContextAdvanced").flatMap((c) => (((c["query"] as Obj | undefined)?.["tags"] ?? []) as Obj[]).map((t) => t["tagId"]));
    if (tags.length !== 1) fail(`abilityEventAction[${i}]: ${tags.length} tags checked, expected one`);
    const tag = tags[0] as number;
    const layers = findAll(e, "CheckConsumeBuffLayer");
    if (layers.length !== 1) fail(`abilityEventAction[${i}]: expected one CheckConsumeBuffLayer`);
    const stack = str((layers[0] as Obj)["storeKey"], { source, path: `${where}.abilityEventAction[${i}].storeKey` });
    const costs = findAll(e, "ObtainCostAction").filter((c) => c["costType"] === 1);
    if (costs.length !== 1) fail(`abilityEventAction[${i}]: expected one SP grant`);
    const cost = costs[0] as Obj;
    if (keyOf(cost["coefficient"]) !== stack) fail(`abilityEventAction[${i}]: the SP isn't per consumed stack`);
    const spKey = keyOf(cost["costValue"]);
    if (spKey === null) fail(`abilityEventAction[${i}]: the SP isn't a blackboard value`);
    const spKind: SpKind = cost["atbGainMethod"] === 1 ? "returned" : "natural";
    let what: string;
    if (tag === INFLICTION_TAG) {
      // Each consumed infliction stack: CreateBuffAction buff_physical_no_guard × the stacks (one Vulnerable stack each).
      const creates = findAll(e, "CreateBuffAction");
      const ids = creates.flatMap((c) => ((c["buffs"] ?? []) as Obj[]).map((x) => x["buffId"]));
      if (creates.length !== 1 || ids.join() !== "buff_physical_no_guard" || keyOf((creates[0] as Obj)["count"]) !== stack) fail(`abilityEventAction[${i}]: an infliction consumed should create buff_physical_no_guard once per stack`);
      what = "vulnerable";
    } else if (tag === VULNERABLE_TAG) {
      // Each consumed Vulnerable stack: the born buff's saved element (GetTargetBuffBBAction), one SpellInfliction of it
      // per stack (a SwitchAction on the stacks per element, option n doing n inflictions).
      const reads = findAll(e, "GetTargetBuffBBAction");
      if (reads.length !== 1 || (reads[0] as Obj)["buffId"] !== born || (reads[0] as Obj)["blackboardKey"] !== firstKey) fail(`abilityEventAction[${i}]: the element isn't the one ${born} saves`);
      const elements = new Set<ArtsElement>();
      for (const sw of findAll(e, "SwitchAction")) {
        if (keyOf(sw["choice"]) !== stack) fail(`abilityEventAction[${i}]: a SwitchAction not on the consumed stacks`);
        for (const o of (sw["options"] ?? []) as Obj[]) {
          const n = literalOf(o["value"]);
          const acts = (((o["actionData"] as Obj | undefined)?.["actionData"] ?? []) as Obj[]).filter((a) => a["isEnable"] !== false);
          const types = new Set(acts.map((a) => (typeOf(a) === "SpellInfliction" ? a["inflictionType"] : "other")));
          const element = INFLICTION_ELEMENTS[[...types][0] as number];
          if (n === null || acts.length !== n || types.size !== 1 || element === undefined) fail(`abilityEventAction[${i}]: option ${String(n)} isn't n inflictions of one element`);
          elements.add(element as ArtsElement);
        }
      }
      if (elements.size !== 4) fail(`abilityEventAction[${i}]: inflictions of ${[...elements].join(", ")}, not every Arts element`);
      what = "infliction";
    } else return fail(`abilityEventAction[${i}]: tag ${tag}, neither Arts Infliction's nor Vulnerable's`);
    const seen = out.get(tag);
    if (seen && (seen.what !== what || seen.spKey !== spKey || seen.spKind !== spKind)) fail(`events ${CONSUME_EVENTS.join(" and ")} differ for tag ${tag}`);
    out.set(tag, { what, spKey: spKey as string, spKind });
  }
  const infl = out.get(INFLICTION_TAG);
  const vuln = out.get(VULNERABLE_TAG);
  if (!infl || !vuln) return fail("expected both an infliction and a Vulnerable conversion");
  if (infl.spKind !== vuln.spKind) fail("the two conversions' SP of different kinds");
  return { infliction: infl, vulnerable: vuln, defaults: blackboard(b) };
}

/**
 * What a stage loader read (`rules`, by enemy id), and per entry it read alone (an enemy id; a stage team buff's id)
 * what it didn't, with why (`notRead`): a shape it doesn't know leaves that entry out and the build goes on (round 36
 * of the friction rounds, the round-38-stages report point 3: loadOpeningShields's first throw on the story slug's
 * shield stopped loadGameData for every command and test). `gamedata enemy` and `gamedata stages --census` print
 * them (stageRulesNotRead).
 */
export interface StageLoad<T> {
  readonly rules: Record<string, T>;
  readonly notRead: Record<string, string>;
}

/**
 * Each entry read alone into one `rules`: a DataError while reading an entry takes back what it wrote and goes to
 * `notRead` under its id (the error's path and why); any other error is a bug and throws.
 */
export function readEach<A, T>(entries: Iterable<readonly [string, A]>, read: (id: string, a: A, rules: Record<string, T>) => void): StageLoad<T> {
  const rules: Record<string, T> = {};
  const notRead: Record<string, string> = {};
  for (const [id, a] of entries) {
    // The entry writes its own keys over the rules so far (it reads them too: a stage team buff's "two for one
    // enemy"), kept only once it read.
    const own = Object.create(rules) as Record<string, T>;
    try {
      read(id, a, own);
    } catch (e) {
      if (!(e instanceof DataError)) throw e;
      notRead[id] = `${e.path}: ${e.message.slice(`${e.source}: ${e.path}: `.length)}`;
      continue;
    }
    Object.assign(rules, own);
  }
  return { rules, notRead };
}

/** The aliases as readEach's entries, by enemy id. */
const byEnemy = (aliases: Readonly<Record<string, EnemyAlias>>) => Object.values(aliases).map((a) => [a.id, a] as const);

/** One entry a stage loader didn't read (stageRulesNotRead): the loader, the entry's id, the enemies it is for, why. */
export interface StageNotRead {
  readonly loader: string;
  readonly id: string;
  readonly enemies: readonly string[];
  readonly why: string;
}

/**
 * Every entry the stage loaders didn't read (StageLoad.notRead), each with the enemies it is for (an enemy's own
 * loaders: that id; a stage's own buff: the enemies its stages list): loadStageBornBuffs, loadBreakPhases,
 * loadStageTeamBuffs, loadStageStagger and loadOpeningShields, run again (loadGameData keeps only their rules).
 */
export function stageRulesNotRead(source: SourceName, aliases: Readonly<Record<string, EnemyAlias>>): StageNotRead[] {
  const stages = stageParams(source);
  const own = (id: string) => [id];
  const teamEnemies = (id: string) => [...new Set(stages.filter((s) => s.id.startsWith((STAGE_TEAM_BUFFS[id] ?? STAGE_STAGGER_BUFFS[id])?.stages ?? "\u0000")).flatMap((s) => s.enemies))];
  const loads: [string, StageLoad<unknown>, (id: string) => string[]][] = [
    ["loadStageBornBuffs", loadStageBornBuffs(source, aliases), own],
    ["loadBreakPhases", loadBreakPhases(source, aliases), own],
    ["loadBornStaggerScales", loadBornStaggerScales(source, aliases), own],
    ["loadStageTeamBuffs", loadStageTeamBuffs(source, aliases), teamEnemies],
    ["loadStageStagger", loadStageStagger(source, aliases), teamEnemies],
    ["loadOpeningShields", loadOpeningShields(source, aliases), own],
    ["loadEnrageShields", loadEnrageShields(source, aliases), own],
    ["loadRevivals", loadRevivals(source, aliases), own],
    ["loadWeaknessPoise", loadWeaknessPoise(source, aliases), own],
  ];
  return loads.flatMap(([loader, load, enemies]) => Object.entries(load.notRead).map(([id, why]) => ({ loader, id, enemies: enemies(id), why })));
}

/**
 * What every enemy id born with a buff of STAGE_STATUS_BUFFS gets from it (its status rules, from the born buff and
 * the team buff of the same id without `_enemy`), with the SP from the stages listing that
 * id (DungeonTable enemyIds): they must agree on the buff's keys (each a number) and match the team buff's own
 * blackboard value, and at least one must list it. An enemy whose born buff has no BuffData at this version gets none;
 * one whose buffs don't read so, its why (StageLoad.notRead).
 */
export function loadStageBornBuffs(source: SourceName, aliases: Readonly<Record<string, EnemyAlias>>): StageLoad<StageBornBuffEffects> {
  const stages = stageParams(source);
  return readEach<EnemyAlias, StageBornBuffEffects>(byEnemy(aliases), (_, alias, out) => {
    const buffs = alias.bornBuffs.filter((b) => b in STAGE_STATUS_BUFFS);
    if (buffs.length === 0) return;
    if (buffs.length > 1) throw new DataError(source, `EnemyTable.${alias.id}.bornBuffs`, `two stage status rules (${buffs.join(", ")}): which comes first?`);
    const bornId = buffs[0] as string;
    const spec = STAGE_STATUS_BUFFS[bornId] as StageStatusBuff;
    const bornBuff = readBuff(source, bornId);
    if (!bornBuff) return;
    const teamId = bornId.replace(/_enemy$/, "");
    const teamBuff = readBuff(source, teamId);
    if (!teamBuff) throw new DataError(source, `BuffData/${bornId}`, `no team buff ${teamId} beside it`);
    const born = readBornBuff(source, bornId, bornBuff);
    const team = readTeamBuff(source, teamId, teamBuff, bornId, born.firstKey);
    const own = stages.filter((s) => s.enemies.includes(alias.id));
    if (own.length === 0) throw new DataError(source, `EnemyTable.${alias.id}`, `born with ${bornId}, but no stage lists it: no numbers for its rule`);
    const sp = (rule: "inflictionConsumed" | "vulnerableConsumed", spKey: string): number => {
      const key = spec.keys[rule === "inflictionConsumed" ? 0 : 1];
      const values = [...new Set(own.map((s) => s.params.get(key)))];
      if (values.length !== 1 || values[0] === undefined) throw new DataError(source, `DungeonTable.${own.map((s) => s.id).join(",")}`, `${bornId}'s ${key}: ${values.join(" / ")} across the stages listing ${alias.id}`);
      const own0 = team.defaults.get(spKey);
      if (own0 !== values[0]) throw new DataError(source, `BuffData/${teamId}`, `its ${spKey} ${String(own0)} isn't the stages' ${key} ${values[0]}: which one counts?`);
      return values[0];
    };
    out[alias.id] = {
      statusRules: {
        inflictionConsumed: { vulnerable: 1, sp: sp("inflictionConsumed", team.infliction.spKey) },
        vulnerableConsumed: { infliction: 1, sp: sp("vulnerableConsumed", team.vulnerable.spKey) },
        spKind: team.infliction.spKind,
      },
    };
  });
}

/**
 * abilityEvent 21: the holder's Stagger break (round 32: buff_common_armor_elite ends itself on it, Tower 22's
 * buff_tower_022_extra_poise_on_skill_dmg_hit hides an Inklion's passive on it and shows it again on 22,
 * buff_common_lower_superarmor_when_interrupted listens to both, and Hard 11's boss leaves its ×0.1 phase on it, which
 * every Hard 11 log shows at its first Stagger bar at 0: c6d8 75.59 s, c627 59.23 s, 8bca 69.84 s). 22: its recovery.
 */
const STAGGER_BREAK_EVENT = 21;

/** The damage-taken attributes (DamageTakenScalar per element: attributes.ts). */
const DAMAGE_TAKEN: Readonly<Record<number, Element>> = {
  [Attr.PhysicalDamageTakenScalar]: "physical",
  [Attr.FireDamageTakenScalar]: "fire",
  [Attr.PulseDamageTakenScalar]: "pulse",
  [Attr.CrystDamageTakenScalar]: "cryst",
  [Attr.NaturalDamageTakenScalar]: "natural",
  [Attr.EtherDamageTakenScalar]: "ether",
};

/** What an enemy's born buff does at its Stagger break: the phases it ends there. */
export interface StageBreakPhases {
  readonly phases: readonly EnemyBreakPhase[];
}

/** A buff's attribute modifiers (literal values only; `where` names it in an error). */
function attributeModifiersOf(source: SourceName, id: string, b: Obj): { attr: number; slot: number; value: number }[] {
  const where = `BuffData/${id}`;
  const mods = ((b["attributeModifier"] as Obj | undefined)?.["attributeModifiers"] ?? []) as Obj[];
  return mods.map((m, i) => {
    const mc = { source, path: `${where}.attributeModifier.attributeModifiers[${i}]` };
    if (get(m, "modifyAttributeType", mc, num) !== 0) throw new DataError(source, mc.path, "only an attribute as written is read");
    const value = literalOf(m["param"]);
    if (value === null) throw new DataError(source, mc.path, "a blackboard value");
    // Float32 in the file (0.10000000149011612): to six places, as the stages' params.
    return { attr: get(m, "attributeType", mc, num), slot: get(m, "formulaItem", mc, num), value: Math.round(value * 1e6) / 1e6 };
  });
}

/**
 * Every enemy id born with a buff that ends a damage phase at its Stagger break (round 32, Hard 11: born buff
 * buff_eny_0091_wgshoal_hdg010's abilityEvent 21 finishes buff_eny_0090_wgabyss_State_Cold_hdg010, whose
 * DamageTakenScalar attributes are ×0.1 for physical, Heat, Electric, Cryo and Nature: formulaItem 8, Multiply; its
 * PoiseDamageTakenScalar +0.5). A
 * finished buff without a DamageTakenScalar isn't a phase; a phase's other attributes, or a damage taken outside
 * formulaItem 8, are refused (not read). The phase's start is the boss's skill (SkillData eny_0090_wgabyss_*, not
 * fetched).
 */
export function loadBreakPhases(source: SourceName, aliases: Readonly<Record<string, EnemyAlias>>): StageLoad<StageBreakPhases> {
  return readEach<EnemyAlias, StageBreakPhases>(byEnemy(aliases), (_, alias, out) => {
    for (const bornId of alias.bornBuffs) {
      if (bornId in STAGE_STATUS_BUFFS) continue;
      const born = readBuff(source, bornId);
      if (!born) continue;
      const where = `BuffData/${bornId}`;
      const events = (Array.isArray(born["abilityEventAction"]) ? born["abilityEventAction"] : []) as Obj[];
      const finished = events.filter((e) => e["abilityEvent"] === STAGGER_BREAK_EVENT).flatMap((e) => findAll(e, "FinishBuffAdvanced").flatMap((f) => (((f["buffSettings"] as Obj | undefined)?.["buffIdList"] ?? []) as unknown[]).map(String)));
      const phases: EnemyBreakPhase[] = [];
      for (const id of finished) {
        const b = readBuff(source, id);
        if (!b) throw new DataError(source, where, `ends ${id} at its Stagger break, which has no BuffData`);
        const mods = attributeModifiersOf(source, id, b);
        if (!mods.some((m) => m.attr in DAMAGE_TAKEN)) continue;
        const damageTaken = Object.fromEntries(ELEMENTS.map((e) => [e, 1])) as Record<Element, number>;
        let poiseDamageTaken = 1;
        for (const m of mods) {
          const element = DAMAGE_TAKEN[m.attr];
          if (element !== undefined && m.slot === Slot.Multiply) damageTaken[element] *= m.value;
          else if (m.attr === Attr.PoiseDamageTakenScalar && m.slot === 1) poiseDamageTaken *= 1 + m.value;
          else throw new DataError(source, `BuffData/${id}`, `a break phase's attribute ${m.attr} in formulaItem ${m.slot}: not read`);
        }
        phases.push({ buff: id, damageTaken, poiseDamageTaken, calmPoiseTaken: 1 });
      }
      if (phases.length === 0) continue;
      const calm = calmPoiseTaken(source, where, events);
      for (let i = 0; i < phases.length; i++) phases[i] = { ...(phases[i] as EnemyBreakPhase), calmPoiseTaken: calm };
      if (out[alias.id]) throw new DataError(source, `EnemyTable.${alias.id}.bornBuffs`, "two born buffs with break phases: which comes first?");
      out[alias.id] = { phases };
    }
  });
}

/** The enemy attributes its Stagger is made of: the bar, what it takes of Stagger, how long it lies. */
const STAGGER_ATTRS: readonly AttrType[] = [Attr.MaxPoise, Attr.PoiseDamageTakenScalar, Attr.PoiseRecTime, Attr.PoiseRecTimeScalar];

/**
 * The factors an enemy's born buffs put on its Stagger attributes (attributeType → × (1 + value), formulaItem 1; another
 * formulaItem, or a blackboard value, on one of them is refused; the other attributes, a boss's ATK, no reader takes).
 * All three in the kept versions are PoiseRecTimeScalar, how long its Stagger lasts: Tower 24's +1
 * (buff_tower_023_no_guard_on_consume_inflict_enemy, 6 s → 12 s), Hard 11's +0.8 (buff_eny_0091_wgshoal_hdg010, 10 s →
 * 18 s) and, since round 124, Tower 19's +1 (buff_eny_0127_bigents_showhp_tower019, 8 s → 16 s: 489c's bar lies at 0
 * from 54.41 to 74.18 s, 9847's from 57.64 to 83.17 s with 5 s of stops in the first half alone).
 */
export function loadBornStaggerScales(source: SourceName, aliases: Readonly<Record<string, EnemyAlias>>): StageLoad<Readonly<Record<number, number>>> {
  return readEach<EnemyAlias, Readonly<Record<number, number>>>(byEnemy(aliases), (_, alias, out) => {
    const scales: Record<number, number> = {};
    for (const bornId of alias.bornBuffs) {
      const mods = ((readBuff(source, bornId)?.["attributeModifier"] as Obj | undefined)?.["attributeModifiers"] ?? []) as Obj[];
      for (const m of mods.filter((x) => STAGGER_ATTRS.includes(Number(x["attributeType"]) as AttrType))) {
        const [attr, value] = [Number(m["attributeType"]), literalOf(m["param"])];
        if (m["formulaItem"] !== 1 || m["modifyAttributeType"] !== 0 || value === null) throw new DataError(source, `BuffData/${bornId}`, `attribute ${attr} in formulaItem ${String(m["formulaItem"])}: only formulaItem 1 on the attribute as written, a number, is read`);
        // Float32 in the file (0.800000011920929): to six places, as the stages' params.
        scales[attr] = (scales[attr] ?? 1) * (1 + Math.round(value * 1e6) / 1e6);
      }
    }
    if (Object.keys(scales).length) out[alias.id] = scales;
  });
}

/** abilityEvent 22: the holder's Stagger recovery (STAGGER_BREAK_EVENT's pair). */
const STAGGER_RECOVERY_EVENT = 22;

/**
 * A break-phase boss's Stagger-taken factor outside its phase (EnemyBreakPhase.calmPoiseTaken; round 74): the state its
 * born buff creates at its Stagger recovery (Hard 11: buff_eny_0090_wgabyss_State_Normal, which its passive skill also
 * gives from the fight's start and the phase's buff finishes) and that state's child buffs (asChildBuff, created on its
 * start: State_Normal_hdg010, PoiseDamageTakenScalar formulaItem 4, param 0.2, a factor as written: the logs' Stagger
 * before the phase reads ×0.2, Perlica's combo 2 for 10, Zhuang Fangyi's attack5 3.6 for 18). 1 where none; a
 * PoiseDamageTakenScalar in another formulaItem is refused (not read).
 */
function calmPoiseTaken(source: SourceName, where: string, events: readonly Obj[]): number {
  const created = (node: unknown, child: boolean): string[] =>
    findAll(node, "CreateBuffAction").filter((c) => !child || c["asChildBuff"] === true).flatMap((c) => ((c["buffs"] ?? []) as Obj[]).map((b) => String(b["buffId"])));
  let factor = 1;
  for (const id of events.filter((e) => e["abilityEvent"] === STAGGER_RECOVERY_EVENT).flatMap((e) => created(e, false))) {
    const state = readBuff(source, id);
    if (!state) throw new DataError(source, where, `creates ${id} at its Stagger recovery, which has no BuffData`);
    const children = created(eventsOf(state, "buffEventAction", "buffEvent", 0), true);
    for (const cid of [id, ...children]) {
      const b = cid === id ? state : readBuff(source, cid);
      if (!b) throw new DataError(source, `BuffData/${id}`, `creates ${cid} on its start, which has no BuffData`);
      for (const m of attributeModifiersOf(source, cid, b)) {
        if (m.attr !== Attr.PoiseDamageTakenScalar) continue;
        if (m.slot !== 4) throw new DataError(source, `BuffData/${cid}`, `Stagger taken in formulaItem ${m.slot}: only formulaItem 4 (× its value) is read`);
        factor *= m.value;
      }
    }
  }
  return factor;
}

const rounded = (value: number) => Math.round(value * 1e6) / 1e6;

const blackboardOf = (file: Obj): ReadonlyMap<string, unknown> => new Map(((file["blackboard"] ?? []) as Obj[]).map((b) => [String(b["key"]), b["valueDouble"]]));

/** The Stagger of each DamageAction in `node`, 0 left out: written there, or its file's blackboard's. */
function staggerDealt(node: unknown, board: ReadonlyMap<string, unknown>, source: SourceName, where: string): number[] {
  return findAll(node, "DamageAction").flatMap((d) => (d["damageUnits"] ?? []) as Obj[]).flatMap((unit) => {
    const stagger = (unit["poiseCalculation"] as Obj | null | undefined)?.["value"] as Obj | undefined;
    if (!stagger) return [];
    const key = String(stagger["blackboardKey"]);
    const value = stagger["useBlackboardKey"] === true ? board.get(key) : stagger["value"];
    if (typeof value !== "number") throw new DataError(source, where, `its Stagger reads ${key}, which the blackboard lacks`);
    return value === 0 ? [] : [rounded(value)];
  });
}

/**
 * The Stagger an enemy's interrupted weaknesses deal (engine EnemyData.weaknessPoise; rounds 74 and 124): over the
 * SkillData of its display template (`<template>_*`: which of them a variant casts is its AI's, not fetched), what each
 * enabled SetWeaknessAction's trigger deals, in one of two ways:
 *  - a buff whose DamageAction reads its blackboard's `poise_value` (buff_common_interrupted and its likes): the value
 *    the skill assigns, direct (useDirectValue: the Rodin's 20) or the skill's blackboard key it names (Hard 11's
 *    poise_damage 100: its numericValue 120 is a fallback the logs refuse, four drops of 150 = 100 × the phase's 1.5 a
 *    fight), and the buff's own where nothing is assigned (buff_eny_0125_fdcentur_interrupt's 20);
 *  - a DamageAction of the trigger's own (the angry klbear's 30, on nine logged bars; its skill05_angry_02 also has 40
 *    and 80, which no logged bar has shown).
 * Each value once, ascending; none: no entry. A key the skill's blackboard lacks is refused.
 */
export function loadWeaknessPoise(source: SourceName, aliases: Readonly<Record<string, EnemyAlias>>): StageLoad<readonly number[]> {
  const byTemplate = new Map<string, number[]>();
  const valuesOf = (template: string): number[] => {
    const kept = byTemplate.get(template);
    if (kept) return kept;
    const values = new Set<number>();
    for (const skillId of listedFiles("SkillData", `${template}_`)) {
      const skill = readSkill(source, skillId);
      if (!skill) continue;
      const board = blackboardOf(skill);
      for (const w of findAll(skill, "SetWeaknessAction")) {
        for (const c of findAll(w["triggerActions"], "CreateBuffAction")) {
          for (const made of (c["buffs"] ?? []) as Obj[]) {
            const id = String(made["buffId"]);
            const item = ((made["assignItems"] ?? []) as Obj[]).find((i) => i["targetKey"] === "poise_value");
            if (!item) {
              const buff = readBuff(source, id);
              if (buff) for (const v of staggerDealt(buff, blackboardOf(buff), source, `BuffData/${id}`)) values.add(v);
              continue;
            }
            const value = item["useDirectValue"] === true ? item["numericValue"] : board.get(String(item["inputValueKey"]));
            if (typeof value !== "number") throw new DataError(source, `SkillData/${skillId}: ${id}'s poise_value`, `reads ${String(item["inputValueKey"])}, which the skill's blackboard lacks`);
            values.add(rounded(value));
          }
        }
        for (const v of staggerDealt(w["triggerActions"], board, source, `SkillData/${skillId}`)) values.add(v);
      }
    }
    const out = [...values].sort((a, b) => a - b);
    byTemplate.set(template, out);
    return out;
  };
  return readEach<EnemyAlias, readonly number[]>(byEnemy(aliases), (_, alias, out) => {
    const values = valuesOf(alias.displayTemplate);
    if (values.length) out[alias.id] = values;
  });
}

/**
 * A stage's buff on the team (engine StageTeamBuff) the engine models, by its BuffData id: the stages it stands for
 * (DungeonTable ids starting with `stages`) and the lines of their feature text it is (placeholders as the table writes
 * them: a cross-check, tests/stage-team-buffs.test.ts). No table links a stage to it: the link is the stage's number in
 * the buff's id, the stage's paramList keys being the buff's (and its child's) blackboard keys, and the text
 * (`efsim gamedata enemy` lists such candidates by their keys).
 */
export interface StageTeamBuffSpec {
  readonly stages: string;
  readonly text: readonly string[];
}

export const STAGE_TEAM_BUFFS: Readonly<Record<string, StageTeamBuffSpec>> = {
  // Tower 25, the Pierced File stages (indie_battletower025, _s, _ex: Bonekrusher Ballista, eny_0048_hvybow_tower025;
  // round 36). Its blackboard's own numbers (dmg 1, cd 0.06, max_stack 30) aren't the stages' (0.5, 0.04, 40): the six
  // development logs' combo hits fit +0.5 (scripts/probes/stages/tower25-combo.ts), so the stage's params count.
  buff_tower_025_combo_cd_down_on_combo: {
    stages: "indie_battletower025",
    text: [
      "Combo Skill DMG Dealt +{dmg:0%}.",
      "When casting a combo skill, the entire team gains Combo Skill Cooldown Reduction +{cd:0%} (max stacks of this effect: {max_stack:0}) and recovers {atb:0} SP.",
    ],
  },
};

/**
 * A stage's buff on its enemy that deals it Stagger of its own (engine StageStagger), by its BuffData id: as
 * STAGE_TEAM_BUFFS, no table links it to its stages.
 */
export const STAGE_STAGGER_BUFFS: Readonly<Record<string, StageTeamBuffSpec>> = {
  // Tower 22, the Codex File stages (indie_battletower022, _s, _ex: Maned Measure, eny_0133_inklion_tower022; round
  // 128). Its attribute 31 +1.5 (how long the enemy lies Staggered) no line of the text says, and the logs show: 9 s
  // × 2.5 = 22.5, with the 2 s every Stagger lasts longer (assumption stagger-linger) 24.5, against 25.4 and 26.9 s of
  // world time in 2523 and 24.8 in 9238.
  buff_tower_022_extra_poise_on_skill_dmg_hit: {
    stages: "indie_battletower022",
    text: ["For every instance of Skill DMG taken by Maned Measure, it suffers {poise:0} additional Stagger. Effect only triggers once every {cd}s."],
  },
};

/** CheckSkillType's skillTypeList numbers (the kits' notes: [0] basic attack, [2] battle skill, [6] combo, [7] ultimate). */
const CHECK_SKILL_TYPES: Readonly<Record<number, SkillType>> = { 0: "basic", 2: "battle", 6: "combo", 7: "ultimate" };

/** What a stage's Stagger buff gives its enemy: the Stagger, and the factors on its Stagger attributes (as loadBornStaggerScales'). */
export interface StageStaggerEffects {
  readonly stageStagger: StageStagger;
  readonly scales: Readonly<Record<number, number>>;
}

/**
 * Every enemy id the stages of a STAGE_STAGGER_BUFFS entry list (and no other stage does) with its buff's Stagger
 * (round 128, Tower 22): abilityEvent 12 (it takes damage) with CheckDamageDecorateMask (any of its bits), a timed marker of
 * its own as the cooldown (a key), and one DamageAction with a Stagger of a key, on the holder. The keys' numbers are the
 * stages' params, which must agree. Its Stagger attributes as loadBornStaggerScales reads a born buff's. The rest isn't
 * the simulation's: the orbs it hides and shows (abilityEvents 21 and 22, buff_eny_0133_inklion_skill_passive_show, not
 * fetched) and its damage modifier of side 0, the enemy's own damage.
 */
export function loadStageStagger(source: SourceName, aliases: Readonly<Record<string, EnemyAlias>>): StageLoad<StageStaggerEffects> {
  const stages = stageParams(source);
  return readEach<StageTeamBuffSpec, StageStaggerEffects>(Object.entries(STAGE_STAGGER_BUFFS), (id, spec, out) => {
    const b = readBuff(source, id);
    if (!b) return;
    const fail = (why: string, at = `BuffData/${id}`): never => {
      throw new DataError(source, at, why);
    };
    const own = stages.filter((s) => s.id.startsWith(spec.stages));
    const param = (key: string | null, what: string): number => {
      const values = [...new Set(own.map((s) => s.params.get(key ?? "")))];
      if (values.length !== 1 || values[0] === undefined) return fail(`${what}'s key ${String(key)}: ${values.join(" / ")} across ${own.map((s) => s.id).join(", ")}`, `DungeonTable.${spec.stages}*`);
      return values[0];
    };
    const listeners = ((Array.isArray(b["abilityEventAction"]) ? b["abilityEventAction"] : []) as Obj[]).filter((e) => e["abilityEvent"] === DAMAGE_TAKEN_EVENT);
    const acts = listeners.flatMap((e) => ((e["actions"] ?? []) as Obj[]).flatMap((a) => (a["actionData"] ?? []) as Obj[])).filter((a) => a["isEnable"] !== false);
    const kinds = acts.map(typeOf);
    const expected = ["CheckDamageDecorateMask", "CheckTimedMarkerCondition", "CreateTimedMarker", "DamageAction"];
    if (kinds.join() !== expected.join()) fail(`its damage listener is ${kinds.join(", ")}: ${expected.join(", ")} is read`);
    const [mask, , marker, damage] = acts as [Obj, Obj, Obj, Obj];
    const bits = Number(mask["mask"]);
    const skillTypes = (["battle", "combo", "ultimate", "basic"] as const).filter((t) => (bits & DECORATE_BITS[t]) !== 0);
    if (mask["checkType"] !== 1 || bits !== skillTypes.reduce((s, t) => s + DECORATE_BITS[t], 0)) fail(`decorate mask ${bits}, checkType ${String(mask["checkType"])}: any of the skill types' bits is read`);
    const units = (Array.isArray(damage["damageUnits"]) ? damage["damageUnits"] : []) as Obj[];
    if (units.length !== 1) fail(`its DamageAction has ${units.length} units, one is read`);
    const poise = param(keyOf(((units[0] as Obj)["poiseCalculation"] as Obj | undefined)?.["value"]), "the Stagger");
    const cooldownFrames = Math.ceil(param(keyOf(marker["duration"]), "the cooldown") * FPS - 1e-6);
    const scales = Object.fromEntries(attributeModifiersOf(source, id, b).map((m) => {
      if (!STAGGER_ATTRS.includes(m.attr as AttrType) || m.slot !== 1) fail(`attribute ${m.attr} in formulaItem ${m.slot}: only formulaItem 1 on a Stagger attribute is read`);
      return [m.attr, 1 + m.value];
    }));
    for (const e of new Set(own.flatMap((s) => s.enemies))) {
      if (stages.some((s) => !s.id.startsWith(spec.stages) && s.enemies.includes(e)) || !(e in aliases)) continue;
      if (out[e]) fail(`${e}: two stage Stagger buffs`);
      out[e] = { stageStagger: { buff: id, skillTypes, poise, cooldownFrames }, scales };
    }
  });
}

/** Every stage's paramList (DungeonTable), with the enemy ids it lists: Float32 values (0.30000001192092896) to six places. */
function stageParams(source: SourceName): { id: string; enemies: string[]; params: Map<string, number> }[] {
  const stages: { id: string; enemies: string[]; params: Map<string, number> }[] = [];
  for (const [id, r, c] of records(readTable(source, "DungeonTable"), { source, path: "DungeonTable" })) {
    const enemies = get(r, "enemyIds", c, arr).map((e, i) => str(e, at(at(c, "enemyIds"), i)));
    const raw = r["paramList"];
    const params = new Map<string, number>();
    if (Array.isArray(raw)) {
      raw.forEach((p, i) => {
        const pc = at(at(c, "paramList"), i);
        const o = obj(p, pc);
        params.set(get(o, "key", pc, str), Math.round(get(o, "value", pc, num) * 1e6) / 1e6);
      });
    }
    stages.push({ id, enemies, params });
  }
  return stages;
}

/**
 * Every enemy id the stages of a STAGE_TEAM_BUFFS entry list (and no other stage does) with what the buff gives the
 * team (round 36, Tower 25), read from the buff's BuffData and its child's, the numbers the stages' params (which must
 * agree across them): a DamageScaleProcessor in NormalCalcZone (the additive DMG-bonus zone) on a decorate mask
 * (CheckDamageDecorateMask checkType 2: 128 basic, 256 battle, 512 ultimate, 8192 combo) adding a key; abilityEvent 30 (a
 * skill cast by the holder) with CheckSkillType of one type: a CreateBuffAction of its child on the team
 * (CharacterTeamFinder, targetSource 3), whose one attribute modifier (formulaItem 8, a key) is per layer (stackingType 2,
 * its maximum a key, no duration: each layer for the rest of the fight), and an ObtainCostAction of SP (a key ×
 * 1; atbGainMethod 1 returned, else natural). Anything else in the buff is refused (not read). A buff with no BuffData at
 * this version gives none.
 */
export function loadStageTeamBuffs(source: SourceName, aliases: Readonly<Record<string, EnemyAlias>>): StageLoad<StageTeamBuff> {
  const stages = stageParams(source);
  return readEach<StageTeamBuffSpec, StageTeamBuff>(Object.entries(STAGE_TEAM_BUFFS), (id, spec, out) => {
    const b = readBuff(source, id);
    if (!b) return;
    const where = `BuffData/${id}`;
    const fail = (why: string, at = where): never => {
      throw new DataError(source, at, why);
    };
    const own = stages.filter((s) => s.id.startsWith(spec.stages));
    if (own.length === 0) fail(`no stage ${spec.stages}*: no numbers for it`);
    const param = (key: string | null, what: string): number => {
      if (key === null) return fail(`${what} isn't a blackboard key`);
      const values = [...new Set(own.map((s) => s.params.get(key)))];
      if (values.length !== 1 || values[0] === undefined) return fail(`${what}'s key ${key}: ${values.join(" / ")} across ${own.map((s) => s.id).join(", ")}`, `DungeonTable.${own.map((s) => s.id).join(",")}`);
      return values[0];
    };
    // The DMG bonus.
    let damage: StageTeamBuff["damage"];
    const dms = (Array.isArray(b["damageModifier"]) ? b["damageModifier"] : []) as Obj[];
    if (dms.length > 1) fail(`${dms.length} damage modifiers, one is read`);
    if (dms.length === 1) {
      const dm = dms[0] as Obj;
      const masks = findAll(dm["condition"], "CheckDamageDecorateMask");
      const procs = ((dm["damageProcessors"] ?? []) as Obj[]).filter((p) => p["isEnable"] !== false);
      const mask = masks[0];
      const proc = procs[0];
      if (masks.length !== 1 || !mask || mask["checkType"] !== 2 || procs.length !== 1 || !proc || !isNodeType(proc, "DamageScaleProcessor") || proc["zoneName"] !== "NormalCalcZone" || proc["side"] !== 0) fail("its damage modifier isn't one DamageScaleProcessor (NormalCalcZone, side 0) on one decorate mask (checkType 2)");
      const skillType = (Object.entries(DECORATE_BITS) as [string, number][]).find(([k, bit]) => k !== "finalStrike" && bit === (mask as Obj)["mask"])?.[0] as SkillType | undefined;
      if (skillType === undefined) fail(`decorate mask ${String((mask as Obj)["mask"])}: not one skill type's bit`);
      damage = { skillType: skillType as SkillType, value: param(keyOf((proc as Obj)["addition"]), "the DMG bonus") };
    }
    // The cast listener.
    let onCast: StageTeamBuff["onCast"];
    const events = (Array.isArray(b["abilityEventAction"]) ? b["abilityEventAction"] : []) as Obj[];
    if (events.length > 1 || events.some((e) => e["abilityEvent"] !== 30)) fail(`ability events ${events.map((e) => String(e["abilityEvent"])).join(", ")}: one cast listener (30) is read`);
    if (events.length === 1) {
      const e = events[0] as Obj;
      const checks = findAll(e, "CheckSkillType");
      const types = checks.flatMap((c) => (Array.isArray(c["skillTypeList"]) ? c["skillTypeList"] : []) as unknown[]);
      const skillType = types.length === 1 ? CHECK_SKILL_TYPES[types[0] as number] : undefined;
      if (checks.length !== 1 || skillType === undefined) fail(`the cast listener's CheckSkillType ${JSON.stringify(types)}: one known skill type is read`);
      const known = new Set(["CheckSkillType", "CreateBuffAction", "ObtainCostAction"]);
      const acts = (((e["actions"] ?? []) as Obj[]).flatMap((a) => ((a["actionData"] ?? []) as Obj[]))).filter((a) => a["isEnable"] !== false);
      const other = acts.filter((a) => !known.has(typeOf(a)));
      if (other.length) fail(`the cast listener's ${other.map(typeOf).join(", ")}: not read`);
      const costs = acts.filter((a) => typeOf(a) === "ObtainCostAction");
      const cost = costs[0];
      if (costs.length !== 1 || !cost || cost["costType"] !== 1 || literalOf(cost["coefficient"]) !== 1) fail("the cast listener's SP isn't one ObtainCostAction of SP × 1");
      const sp = param(keyOf((cost as Obj)["costValue"]), "the SP");
      const spKind: SpKind = (cost as Obj)["atbGainMethod"] === 1 ? "returned" : "natural";
      const creates = acts.filter((a) => typeOf(a) === "CreateBuffAction");
      if (creates.length > 1) fail(`${creates.length} CreateBuffActions, one is read`);
      let layer: NonNullable<StageTeamBuff["onCast"]>["layer"];
      if (creates.length === 1) {
        const c = creates[0] as Obj;
        const ts = (c["targetSettings"] ?? {}) as Obj;
        const finder = String((((ts["selectorData"] ?? {}) as Obj)["finderData"] as Obj | null)?.["$type"] ?? "");
        if (ts["targetSource"] !== 3 || !finder.includes("CharacterTeamFinder")) fail("the cast listener's buff isn't on the team (targetSource 3, CharacterTeamFinder)");
        const made = (c["buffs"] ?? []) as Obj[];
        if (made.length !== 1) fail(`the cast listener creates ${made.length} buffs, one is read`);
        const child = String((made[0] as Obj)["buffId"]);
        const assigned = new Map(((((made[0] as Obj)["assignItems"] ?? []) as Obj[]).filter((x) => x["useDirectValue"] !== true)).map((x) => [String(x["targetKey"]), String(x["inputValueKey"])]));
        const cb = readBuff(source, child);
        if (!cb) return fail(`its child ${child} has no BuffData`);
        const cw = `BuffData/${child}`;
        const mods = ((cb["attributeModifier"] as Obj | undefined)?.["attributeModifiers"] ?? []) as Obj[];
        const m = mods[0];
        if (mods.length !== 1 || !m || m["formulaItem"] !== 8 || m["modifyAttributeType"] !== 0) fail("its one attribute modifier isn't formulaItem 8 on the attribute as written", cw);
        const st = (cb["stackingSettings"] ?? {}) as Obj;
        if (st["stackingType"] !== 2 || st["useMaxStackCntKey"] !== true || typeof st["maxStackCntKey"] !== "string") fail("not layered (stackingType 2) with its maximum a key", cw);
        if ("duration" in Object.fromEntries(blackboard(cb))) fail("a duration: each layer's own timer isn't read", cw);
        const childKey = (k: string | null, what: string) => (k === null ? fail(`${what} isn't a blackboard key`, cw) : param(assigned.get(k) ?? fail(`${what}'s key ${k} isn't assigned by ${id}`), what));
        layer = { buff: child, attr: Number((m as Obj)["attributeType"]), value: childKey(keyOf((m as Obj)["param"]), "the layer's value"), maxLayers: childKey(st["maxStackCntKey"] as string, "the layers' maximum") };
      }
      onCast = { skillType: skillType as SkillType, sp, spKind, ...(layer ? { layer } : {}) };
    }
    const buff: StageTeamBuff = { buff: id, ...(damage ? { damage } : {}), ...(onCast ? { onCast } : {}) };
    const enemies = new Set(own.flatMap((s) => s.enemies));
    for (const e of enemies) {
      // An enemy another stage lists too isn't the stage's alone (its template's other stages: eny_0048_hvybow).
      if (stages.some((s) => !s.id.startsWith(spec.stages) && s.enemies.includes(e))) continue;
      if (!(e in aliases)) continue;
      if (out[e]) fail(`${e}: two stage team buffs`);
      out[e] = buff;
    }
  });
}

/** The buff an enemy's number shield count reaching 0 creates (Hard 33's slugs, enemyFacts.ts NUMBER_SHIELD_ENEMIES). */
const NUMBER_SHIELD_ZERO = "buff_common_enemy_numshield_zero";

/**
 * The team SP a number shield's count reaching 0 gives (round 32: buff_common_enemy_numshield_zero, timeline frame 3,
 * one enabled ObtainCostAction of SP, a literal 20, on the team, targetSource 5; atbGainMethod 1 returned, else
 * natural, as readTeamBuff reads Tower 24's), or undefined where this version has no such file. Its `_first` variant
 * (no ObtainCostAction) is the story slug's (buff_eny_0129_slwood_numshield_first, eny_0129_slwood_first), not Hard
 * 33's: there the stage's own unshielding creates neither (loadNumberShieldRules, round 33).
 */
export function loadNumberShieldSp(source: SourceName): { readonly zeroSp: number; readonly spKind: SpKind } | undefined {
  const b = readBuff(source, NUMBER_SHIELD_ZERO);
  if (!b) return undefined;
  const where = `BuffData/${NUMBER_SHIELD_ZERO}`;
  const grants = findAll(b, "ObtainCostAction").filter((c) => c["costType"] === 1);
  if (grants.length !== 1) throw new DataError(source, where, `expected one SP grant, found ${grants.length}`);
  const g = grants[0] as Obj;
  const sp = literalOf(g["costValue"]);
  if (sp === null || literalOf(g["coefficient"]) !== 1) throw new DataError(source, where, "the SP isn't a literal value × 1");
  if ((g["target"] as Obj | undefined)?.["targetSource"] !== 5) throw new DataError(source, where, "the SP's target isn't the team (targetSource 5)");
  return { zeroSp: sp as number, spKind: g["atbGainMethod"] === 1 ? "returned" : "natural" };
}

/** A number-shielded enemy's own shield buffs (loadNumberShieldRules), by its stage variant's id. */
export interface NumberShieldBuffs {
  /** The buff the stage gives each enemy, which creates `shield` with its count (`assignBlackboard`). */
  readonly holder: string;
  /** The count itself: each qualifying hit takes 1, at 0 it creates NUMBER_SHIELD_ZERO. */
  readonly shield: string;
  /** The buff whose arrival sets the count back (the burrow's signal). */
  readonly restore: string;
  /** The buff of the one enemy the stage unshields for good, which passes it on at that enemy's death. */
  readonly stageUnshield: string;
}

export const NUMBER_SHIELD_BUFFS: Readonly<Record<string, NumberShieldBuffs>> = {
  // Hard 33 (indie_hard033_s): the slug's own files (fetched 2026-12-02, Json/BuffData/buff_eny_0129_slwood_*).
  eny_0129_slwood_hdg033: {
    holder: "buff_eny_0129_slwood_showhp_hdg033",
    shield: "buff_eny_0129_slwood_numshield_hdg033",
    restore: "buff_eny_0129_slwood_signal_hdg033",
    stageUnshield: "buff_eny_0129_slwood_noshield_hdg033",
  },
};

/** What a number shield's own buffs say (loadNumberShieldRules). */
export interface NumberShieldRules {
  /** The count each enemy starts with (the holder's assignBlackboard of shield_num). */
  readonly stacks: number;
  /** The count the restore signal sets (a burrow: "restore all its shield stacks"). */
  readonly restoredTo: number;
  /** The is-hit paths that take 1 from the count, each creating NUMBER_SHIELD_ZERO at 0 (the team SP). */
  readonly hitPaths: number;
}

/**
 * A number shield's rules from its own buffs (round 33, Hard 33: in-game test 119 decided by the data). Each enemy's
 * holder creates the count at `stacks`; the count's is-hit paths (abilityEvent 101: every hit of the controlled
 * operator, a teammate's skill hit once per cast by its cast id, Typhoeus's floating hits, an attacker's tag) each take
 * 1 and at 0 create buff_common_enemy_numshield_zero (20 team SP, which ends the −9999 buff); the restore signal sets
 * the count back to `restoredTo` and the −9999 buff again, so one enemy's shield can give the SP more than once. The
 * stage's own unshielding (`stageUnshield`'s abilityEvent 1, at the death of the enemy holding it: another's count
 * finished, the buff passed on) finishes the count's buff and creates no numshield_zero, nor does the count's buff on
 * its finish: no SP. A path that takes more than 1, a decrement without the zero buff, or a stage unshielding with it
 * is refused (the replay's SP, packages/logs targets.ts shieldBreaks, reads these rules).
 */
export function loadNumberShieldRules(source: SourceName, buffs: NumberShieldBuffs): NumberShieldRules {
  const read = (id: string): Obj => {
    const b = readBuff(source, id);
    if (!b) throw new DataError(source, `BuffData/${id}`, "a number shield's buff with no BuffData file");
    return b;
  };
  const creates = (node: unknown, id: string): Obj[] => findAll(node, "CreateBuffAction").filter((c) => ((c["buffs"] ?? []) as Obj[]).some((x) => x["buffId"] === id));
  const holder = read(buffs.holder);
  const shield = read(buffs.shield);
  const unshield = read(buffs.stageUnshield);
  const fail = (id: string, why: string): never => {
    throw new DataError(source, `BuffData/${id}`, why);
  };
  // The holder's creation of the count, with the count it assigns.
  const made = creates(holder["buffEventAction"], buffs.shield).flatMap((c) => ((c["buffs"] ?? []) as Obj[]).filter((x) => x["buffId"] === buffs.shield));
  const assigned = made.flatMap((x) => ((x["assignItems"] ?? []) as Obj[]).filter((a) => a["targetKey"] === "shield_num" && a["useDirectValue"] === true).map((a) => a["numericValue"]));
  if (assigned.length !== 1 || typeof assigned[0] !== "number") fail(buffs.holder, `expected one creation of ${buffs.shield} assigning shield_num, found ${assigned.length}`);
  const events = (Array.isArray(shield["abilityEventAction"]) ? shield["abilityEventAction"] : []) as Obj[];
  // The restore: abilityEvent 9 (a buff added) checking the signal's id, setting shield_num to a literal.
  const restores = events.filter((e) => e["abilityEvent"] === 9 && findAll(e, "CheckBuffIdInContext").some((c) => ((c["buffIdList"] ?? []) as Obj[]).some((x) => x["buffId"] === buffs.restore)));
  const sets = restores.flatMap((e) => findAll(e, "ModifyDynamicBlackboard")).filter((m) => m["key"] === "shield_num" && m["operation"] === 0);
  const restoredTo = sets.length === 1 ? literalOf(sets[0]?.["value"]) : null;
  if (restoredTo === null) fail(buffs.shield, `expected one literal shield_num set on ${buffs.restore}'s arrival, found ${sets.length}`);
  // The is-hit paths: each decrement is −1 and goes with the zero buff.
  let hitPaths = 0;
  for (const e of events.filter((x) => x["abilityEvent"] === 101)) {
    for (const [i, path] of (((e["actions"] ?? []) as Obj[]).entries())) {
      const calcs = findAll(path, "SimpleCalcBBAction").filter((c) => c["key"] === "shield_num");
      if (calcs.length === 0) continue;
      if (calcs.length !== 1 || calcs[0]?.["operation"] !== 1 || literalOf(calcs[0]?.["value2"]) !== -1) fail(buffs.shield, `is-hit path ${i}: not one shield_num − 1`);
      if (creates(path, NUMBER_SHIELD_ZERO).length !== 1) fail(buffs.shield, `is-hit path ${i}: a decrement without ${NUMBER_SHIELD_ZERO}`);
      hitPaths++;
    }
  }
  if (hitPaths === 0) fail(buffs.shield, "no is-hit path takes from shield_num");
  // The stage's unshielding finishes the count's buff and makes no zero buff, nor does the count's buff on finishing.
  const passed = findAll(unshield["abilityEventAction"], "FinishBuffAdvanced").some((f) => (((f["buffSettings"] as Obj | undefined)?.["buffIdList"] ?? []) as unknown[]).includes(buffs.shield));
  if (!passed) fail(buffs.stageUnshield, `doesn't finish ${buffs.shield}`);
  if (creates(unshield, NUMBER_SHIELD_ZERO).length > 0) fail(buffs.stageUnshield, `creates ${NUMBER_SHIELD_ZERO}: the stage's unshielding would give SP`);
  const onFinish = ((Array.isArray(shield["buffEventAction"]) ? shield["buffEventAction"] : []) as Obj[]).filter((x) => x["buffEvent"] === 2);
  if (creates(onFinish, NUMBER_SHIELD_ZERO).length > 0) fail(buffs.shield, `creates ${NUMBER_SHIELD_ZERO} on finishing: the stage's unshielding would give SP`);
  return { stacks: assigned[0] as number, restoredTo: restoredTo as number, hitPaths };
}


/** The −9999 product-zone buff a number shield keeps on its holder while its count lasts (EnemyData.numberShield). */
const COMMON_NUMBER_SHIELD = "buff_common_eny_numshield";
/** The decorate bits of a battle, combo or ultimate hit (8960: a cast's hit, counted once per cast id). */
const CAST_DECORATE = DECORATE_BITS.battle | DECORATE_BITS.combo | DECORATE_BITS.ultimate;

/** What an enemy's opening number shield is (engine EnemyData.openingShield) besides its zero buff's SP. */
export interface OpeningShieldRules {
  /** The count's BuffData id (the born buff creates it). */
  readonly buff: string;
  /** Its stacks at the start: the born buff's assignBlackboard of shield_num, else the count's own shield_num. */
  readonly stacks: number;
}

/**
 * The number shields enemies are born with (round 38, the bigents' openings): an EnemyTable born buff that creates,
 * when it starts, a count buff which creates buff_common_eny_numshield (the −9999 product zone: every hit deals 0) as
 * its child and takes 1 from shield_num on its is-hit paths (abilityEvent 101), each creating
 * buff_common_enemy_numshield_zero at 0 (its team SP, loadNumberShieldSp). Gloomwald's Rage: buff_eny_0127_bigents_showhp
 * creates buff_eny_0127_bigents_numshield at its own 5 stacks, _showhp_tower019 at 3 (Tower 19's `shieldstack 3`),
 * _showhp_hdg032 creates _numshield_hdg032 at 4. Two paths are read and no other is accepted: a battle, combo or
 * ultimate hit (CheckDamageDecorateMask 8960) once per cast id (CheckHasDamageSkillCastId, SaveDamageSkillCastId), and
 * a Final Strike (mask 2097152) of the controlled operator (CheckMainCharacterCondition). By enemy id; `notRead`: a
 * born count with other paths (the story slug's eny_0129_slwood: every hit of the controlled operator, Typhoeus's
 * floating hits; Hard 33's slugs are enemyFacts.ts NUMBER_SHIELD_ENEMIES), with why, as a shape it refuses
 * (StageLoad).
 */
export function loadOpeningShields(source: SourceName, aliases: Readonly<Record<string, EnemyAlias>>): StageLoad<OpeningShieldRules> {
  const notRead: Record<string, string> = {};
  const creations = (node: unknown): Obj[] => findAll(node, "CreateBuffAction").flatMap((c) => (c["buffs"] ?? []) as Obj[]);
  const read = readEach<EnemyAlias, OpeningShieldRules>(byEnemy(aliases), (_, alias, out) => {
    for (const bornId of alias.bornBuffs) {
      const born = readBuff(source, bornId);
      if (!born) continue;
      const onStart = ((Array.isArray(born["buffEventAction"]) ? born["buffEventAction"] : []) as Obj[]).filter((x) => x["buffEvent"] === 0);
      for (const made of creations(onStart)) {
        const id = String(made["buffId"]);
        const shield = readBuff(source, id);
        if (!shield) continue;
        const shieldStart = ((Array.isArray(shield["buffEventAction"]) ? shield["buffEventAction"] : []) as Obj[]).filter((x) => x["buffEvent"] === 0);
        if (!creations(shieldStart).some((x) => x["buffId"] === COMMON_NUMBER_SHIELD)) continue;
        const where = `BuffData/${id}`;
        const fail = (why: string): never => {
          throw new DataError(source, where, why);
        };
        if (out[alias.id]) throw new DataError(source, `EnemyTable.${alias.id}.bornBuffs`, "two opening number shields");
        const assigned = ((made["assignItems"] ?? []) as Obj[]).filter((a) => a["targetKey"] === "shield_num" && a["useDirectValue"] === true).map((a) => a["numericValue"]);
        const own = blackboard(shield).get("shield_num");
        const stacks = assigned.length ? assigned[0] : own;
        if (assigned.length > 1 || typeof stacks !== "number" || stacks < 1) fail(`its stacks: ${assigned.length} assignment(s) by ${bornId}, its own shield_num ${String(own)}`);
        let castPaths = 0;
        let finalStrikePaths = 0;
        const other: string[] = [];
        const events = ((Array.isArray(shield["abilityEventAction"]) ? shield["abilityEventAction"] : []) as Obj[]).filter((x) => x["abilityEvent"] === 101);
        for (const e of events) {
          for (const [i, path] of ((e["actions"] ?? []) as Obj[]).entries()) {
            const calcs = findAll(path, "SimpleCalcBBAction").filter((c) => c["key"] === "shield_num");
            if (calcs.length === 0) continue;
            if (calcs.length !== 1 || calcs[0]?.["operation"] !== 1 || literalOf(calcs[0]?.["value2"]) !== -1) fail(`is-hit path ${i}: not one shield_num − 1`);
            if (!creations(path).some((x) => x["buffId"] === NUMBER_SHIELD_ZERO)) fail(`is-hit path ${i}: a decrement without ${NUMBER_SHIELD_ZERO}`);
            const masks = findAll(path, "CheckDamageDecorateMask").map((m) => m["mask"]);
            const once = findAll(path, "CheckHasDamageSkillCastId").length === 1 && findAll(path, "SaveDamageSkillCastId").length === 1;
            const controlled = findAll(path, "CheckMainCharacterCondition").length === 1;
            if (masks.length === 1 && masks[0] === CAST_DECORATE && once && !controlled) castPaths++;
            else if (masks.length === 1 && masks[0] === DECORATE_BITS.finalStrike && controlled && !once) finalStrikePaths++;
            else other.push(`is-hit path ${i} (masks ${masks.join(", ") || "none"})`);
          }
        }
        if (other.length || castPaths !== 1 || finalStrikePaths !== 1) {
          notRead[alias.id] = `${id}: ${castPaths} cast path(s), ${finalStrikePaths} Final Strike path(s)${other.length ? `, others: ${other.join("; ")}` : ""}`;
          continue;
        }
        out[alias.id] = { buff: id, stacks: stacks as number };
      }
    }
  });
  return { rules: read.rules, notRead: { ...notRead, ...read.notRead } };
}

/** An Arts Reaction's buff tag (the reaction statuses' parent tag) and a Physical Status's (buff_equipsuit_physuit_01 reads it so). */
const ARTS_REACTION_TAG = 1474064594;
const PHYSICAL_STATUS_TAG = -6380412;
/** abilityEvent 205: a buff added to the holder (the enraged shield's listener). */
const BUFF_ADDED_EVENT = 205;

function readSkill(source: SourceName, id: string): Obj | undefined {
  const file = listedFile("SkillData", id);
  if (!file) return undefined;
  return obj(parseJsonExact(readFileSync(file, "utf8")), { source, path: `SkillData/${id}` });
}

/** A skill's timeline actions: start and end frames (a missing one is 0) and the action itself. */
function timelineOf(skill: Obj): { start: number; end: number; node: Obj }[] {
  const group = skill["actionGroupData"] as Obj | undefined;
  return ((group?.["timelineActions"] ?? []) as Obj[]).map((a) => ({ start: typeof a["_startFrame"] === "number" ? a["_startFrame"] : 0, end: typeof a["_endFrame"] === "number" ? a["_endFrame"] : 0, node: a }));
}

const buffIdsOf = (f: Obj): string[] => (((f["buffSettings"] as Obj | undefined)?.["buffIdList"] ?? []) as unknown[]).map(String);
const eventsOf = (b: Obj, key: "buffEventAction" | "abilityEventAction", field: "buffEvent" | "abilityEvent", n: number): Obj[] =>
  ((Array.isArray(b[key]) ? b[key] : []) as Obj[]).filter((x) => x[field] === n);

/** A buff's damage taken per element from its DamageTakenScalar attributes (formulaItem 8, Multiply), or null without any. */
function damageTakenOf(source: SourceName, id: string, b: Obj): Record<Element, number> | null {
  const raw = ((b["attributeModifier"] as Obj | undefined)?.["attributeModifiers"] ?? []) as Obj[];
  // Only a buff with a damage taken is read (a count's own attributes, a blackboard ATK, aren't this reader's).
  if (!raw.some((m) => typeof m["attributeType"] === "number" && m["attributeType"] in DAMAGE_TAKEN)) return null;
  const mods = attributeModifiersOf(source, id, b).filter((m) => m.attr in DAMAGE_TAKEN);
  if (mods.length === 0) return null;
  const out = Object.fromEntries(ELEMENTS.map((e) => [e, 1])) as Record<Element, number>;
  for (const m of mods) {
    if (m.slot !== Slot.Multiply) throw new DataError(source, `BuffData/${id}`, `a damage taken in formulaItem ${m.slot}: only 8 (Multiply) is read`);
    out[DAMAGE_TAKEN[m.attr] as Element] *= m.value;
  }
  return out;
}

/**
 * A boss skill that trades its calm shield for an enraged one (engine EnemyData.enrage; round 39, Hard 18's
 * Skydrummer: SkillData eny_0082_hsbear_skill06_hdg018, fetched in b5f93e4). Among an enemy variant's own skills
 * (`<template>_*_<variant>`), one whose timeline finishes a buff with DamageTakenScalar attributes (the calm shield:
 * buff_eny_0082_hsbear_hdg018_shield, ×0.5, which no fetched file creates: the stage's level) and at the same frame
 * creates a buff whose start creates such a buff as its child (buff_eny_0082_hsbear_skill06_hdg018 and its ×0.2
 * _shield) with `counts` layers of a count: counts = the Vortices it absorbed (CheckEntityNum, frame 68) + a literal (5)
 * + the phase buff's stacks (SaveBuffStackNumAdvanced). The child's abilityEvent 205 (a buff added: an Arts
 * Reaction's or a Physical Status's tag) finishes a layer of the count, whose last layer's finish ends the holder; the
 * holder ends at the Stagger break too (abilityEvent 21), and its finish restarts the skill's cooldown and adds a
 * phase stack. The skill's own buff over its frames (buff_eny_0082_hsbear_skill06: DamageScaleProcessor in the product
 * zone, ratio_damagetaken the skill's −0.9) is the absorb window, through its end frame (autoFinishByAction: 8915's
 * ×0.05 hit at 39.720 s needs frame 73 inside). Any other shape of such a skill is refused (StageLoad.notRead).
 */
export function loadEnrageShields(source: SourceName, aliases: Readonly<Record<string, EnemyAlias>>): StageLoad<EnemyEnrage> {
  return readEach<EnemyAlias, EnemyEnrage>(byEnemy(aliases), (_, alias, out) => {
    const base = `${alias.displayTemplate}_`;
    if (!alias.id.startsWith(base)) return;
    const suffix = `_${alias.id.slice(base.length)}`;
    for (const skillId of listedFiles("SkillData", base)) {
      if (!skillId.endsWith(suffix)) continue;
      const skill = readSkill(source, skillId);
      if (!skill) continue;
      const acts = timelineOf(skill);
      // The calm shield it finishes, and at that frame the enraged holder it creates.
      let found: { calm: string; calmTaken: Record<Element, number>; frame: number; holder: string } | undefined;
      for (const a of acts) {
        for (const f of findAll(a.node, "FinishBuffAdvanced")) {
          for (const calm of buffIdsOf(f)) {
            const cb = readBuff(source, calm);
            const calmTaken = cb ? damageTakenOf(source, calm, cb) : null;
            if (!calmTaken) continue;
            for (const c of acts.filter((x) => x.start === a.start).flatMap((x) => findAll(x.node, "CreateBuffAction"))) {
              for (const made of (c["buffs"] ?? []) as Obj[]) {
                const holder = String(made["buffId"]);
                const hb = readBuff(source, holder);
                if (!hb) continue;
                const children = findAll(eventsOf(hb, "buffEventAction", "buffEvent", 0), "CreateBuffAction").filter((x) => x["asChildBuff"] === true).flatMap((x) => (x["buffs"] ?? []) as Obj[]);
                if (children.some((x) => { const id = String(x["buffId"]); const b = readBuff(source, id); return b !== undefined && damageTakenOf(source, id, b) !== null; })) found = { calm, calmTaken, frame: a.start, holder };
              }
            }
          }
        }
      }
      if (!found) continue;
      const where = `SkillData/${skillId}`;
      const fail = (path: string, why: string): never => {
        throw new DataError(source, path, why);
      };
      if (out[alias.id]) fail(where, `${alias.id}: two enrage skills`);
      const holderPath = `BuffData/${found.holder}`;
      const holder = readBuff(source, found.holder) as Obj;
      const onStart = eventsOf(holder, "buffEventAction", "buffEvent", 0);
      // Its child shield (the one with a damage taken) and its count (created `counts` times).
      const childCreates = findAll(onStart, "CreateBuffAction").filter((x) => x["asChildBuff"] === true);
      const shieldIds = childCreates.flatMap((x) => (x["buffs"] ?? []) as Obj[]).map((x) => String(x["buffId"])).filter((id) => { const b = readBuff(source, id); return b !== undefined && damageTakenOf(source, id, b) !== null; });
      if (shieldIds.length !== 1) fail(holderPath, `expected one child shield, found ${shieldIds.length}`);
      const shield = shieldIds[0] as string;
      const shieldBuff = readBuff(source, shield) as Obj;
      const counted = childCreates.filter((x) => keyOf(x["count"]) === "counts").flatMap((x) => (x["buffs"] ?? []) as Obj[]).map((x) => String(x["buffId"]));
      if (counted.length === 0) fail(holderPath, "no count created `counts` times");
      // counts += a literal and += the phase buff's saved stacks.
      const calcs = findAll(onStart, "SimpleCalcBBAction").filter((x) => x["key"] === "counts" && x["operation"] === 1);
      const literals = calcs.map((x) => literalOf(x["value2"])).filter((v): v is number => v !== null);
      const phaseKeys = calcs.map((x) => keyOf(x["value2"])).filter((k): k is string => k !== null);
      const saves = findAll(onStart, "SaveBuffStackNumAdvanced").filter((x) => phaseKeys.includes(String(x["key"])));
      if (literals.length !== 1 || phaseKeys.length !== 1 || saves.length !== 1) fail(holderPath, `counts: expected one literal and one saved phase added, found ${literals.length} and ${saves.length}`);
      const phaseBuff = buffIdsOf(saves[0] as Obj)[0];
      if (phaseBuff === undefined) fail(holderPath, "the saved phase names no buff");
      // The child shield's listener: a buff added with the counted tags finishes one layer of the count.
      const listeners = eventsOf(shieldBuff, "abilityEventAction", "abilityEvent", BUFF_ADDED_EVENT);
      const tags = listeners.flatMap((e) => findAll(e, "CheckBuffIdInContextAdvanced")).flatMap((c) => (((c["query"] as Obj | undefined)?.["tags"] ?? []) as Obj[]).map((t) => Number(t["tagId"])));
      const takes = listeners.flatMap((e) => findAll(e, "FinishBuffAdvanced")).filter((f) => buffIdsOf(f).some((id) => counted.includes(id)));
      if (takes.length !== 1 || literalOf((takes[0] as Obj)["finishLayerCnt"]) !== 1 || (takes[0] as Obj)["finishAll"] === true) fail(`BuffData/${shield}`, "abilityEvent 205: expected one finish of one layer of the count");
      if (tags.length !== 2 || !tags.includes(ARTS_REACTION_TAG) || !tags.includes(PHYSICAL_STATUS_TAG)) fail(`BuffData/${shield}`, `abilityEvent 205 checks tags ${tags.join(", ")}: only an Arts Reaction's and a Physical Status's are read`);
      // The count's last layer ends the holder; so does the Stagger break.
      const endsHolder = counted.some((id) => { const b = readBuff(source, id); return b !== undefined && findAll(eventsOf(b, "buffEventAction", "buffEvent", 2), "FinishBuffAdvanced").some((f) => buffIdsOf(f).includes(found.holder)); });
      if (!endsHolder) fail(holderPath, "no count's finish ends it");
      const endsAtBreak = findAll(eventsOf(holder, "abilityEventAction", "abilityEvent", STAGGER_BREAK_EVENT), "FinishBuffAdvanced").some((f) => buffIdsOf(f).includes(found.holder));
      // Its finish restarts the skill's cooldown.
      const onFinish = eventsOf(holder, "buffEventAction", "buffEvent", 2);
      if (!findAll(onFinish, "SetSkillCdAtOnce").some((x) => x["skillId"] === skillId)) fail(holderPath, `its finish doesn't restart ${skillId}'s cooldown`);
      const cooldown = (skill["castData"] as Obj | undefined)?.["cooldownTime"];
      if (typeof cooldown !== "number") fail(where, "no castData.cooldownTime");
      // The absorb window: the skill's own buff with ratio_damagetaken in the product zone.
      const bb = blackboard(skill);
      const absorbs = acts.flatMap((a) =>
        findAll(a.node, "CreateBuffAction").flatMap((c) =>
          ((c["buffs"] ?? []) as Obj[]).filter((x) => ((x["assignItems"] ?? []) as Obj[]).some((i) => i["targetKey"] === "ratio_damagetaken")).map((x) => ({ a, id: String(x["buffId"]), auto: c["autoFinishByAction"] === true })),
        ),
      );
      if (absorbs.length !== 1) fail(where, `expected one buff assigned ratio_damagetaken, found ${absorbs.length}`);
      const absorb = absorbs[0] as (typeof absorbs)[number];
      const ab = readBuff(source, absorb.id);
      const scales = ab ? findAll(ab["damageModifier"], "DamageScaleProcessor").filter((p) => p["zoneName"] === "ProdCalcZone" && keyOf(p["addition"]) === "ratio_damagetaken") : [];
      const ratio = bb.get("ratio_damagetaken");
      if (scales.length !== 1 || ratio === undefined || !absorb.auto) fail(`BuffData/${absorb.id}`, "expected one product-zone scale by ratio_damagetaken, the skill's own, finished with its action");
      if (absorb.a.end + 1 > found.frame) fail(where, "the absorb window runs past the shields' switch");
      out[alias.id] = {
        skill: skillId,
        calm: { buff: found.calm, damageTaken: found.calmTaken },
        absorb: { buff: absorb.id, from: absorb.a.start, to: absorb.a.end + 1, factor: Math.round((1 + (ratio as number)) * 1e6) / 1e6 },
        switchFrame: found.frame,
        enraged: { buff: found.holder, shield, damageTaken: damageTakenOf(source, shield, shieldBuff) as Record<Element, number>, baseLayers: literals[0] as number, phaseBuff: phaseBuff as string, countedTags: [ARTS_REACTION_TAG, PHYSICAL_STATUS_TAG], endsAtBreak },
        cooldownFrames: Math.round((cooldown as number) * FPS),
      };
    }
  });
}

/** abilityEvent 12: the holder takes damage (the Si boss's phase listeners). */
const DAMAGE_TAKEN_EVENT = 12;
/** CheckHp's compare: 1 is ≤. */
const HP_AT_MOST = 1;

/**
 * A boss's life's end the level answers (engine EnemyData.revival; round 45, the Si boss: SkillData
 * eny_0134_jsspsi_passive_phase_ctrl, fetched in 7d8aeff). Among an enemy's own skills (`<template>_*`), a passive
 * whose damage-taken listener (abilityEvent 12) checks its HP at most 1 (CheckHp compare 1, not a ratio: the skill's
 * buff buff_eny_0134_jsspsi_undead keeps it alive there) and sends the level a signal (SendBattleSignalToLevel
 * `bossturn`; the boss's buff_eny_0134_jsspsi_bossturn heals it to full and ends the undead buff). What the level does
 * with the signal is in its LevelScriptData (dung02_bdg007, levelScript.ts: a cutscene, the boss's second-phase buff,
 * then ResetComboSkill and the team's SP set to its initial value; no energy action), read into EnemyRevival.level
 * (revivalLevelAnswer, round 47; engine resources.ts levelRevivalAnswer); the logs show the team's ultimate bars full
 * again (engine resources.ts reviveTeam). A signal at an HP ratio (Rhodagn's PlayBgm at 10%) isn't a life's end. Two
 * such skills, or a listener sending two signals, are refused (StageLoad.notRead).
 */
export function loadRevivals(source: SourceName, aliases: Readonly<Record<string, EnemyAlias>>): StageLoad<EnemyRevival> {
  const found = new Map<string, { skill: string; signal: string }[]>();
  const of = (template: string): { skill: string; signal: string }[] => {
    const seen = found.get(template);
    if (seen) return seen;
    const out: { skill: string; signal: string }[] = [];
    for (const skillId of listedFiles("SkillData", `${template}_`)) {
      const text = readFileSync(listedFile("SkillData", skillId) as string, "utf8");
      if (!text.includes("SendBattleSignalToLevel") || !text.includes("CheckHp")) continue;
      const skill = readSkill(source, skillId);
      const passive = ((skill?.["actionGroupData"] as Obj | undefined)?.["passiveEventActions"] ?? []) as Obj[];
      for (const e of passive.filter((x) => x["abilityEvent"] === DAMAGE_TAKEN_EVENT)) {
        const atFloor = findAll(e, "CheckHp").some((c) => c["isEnable"] !== false && c["compare"] === HP_AT_MOST && c["isRatio"] !== true && literalOf(c["value"]) === 1);
        if (!atFloor) continue;
        const signals = findAll(e, "SendBattleSignalToLevel").filter((s) => s["isEnable"] !== false).map((s) => literalString(s["signalId"]));
        if (signals.length !== 1 || signals[0] === null) throw new DataError(source, `SkillData/${skillId}`, `abilityEvent 12 at HP ≤ 1 sends ${signals.length} signal(s): one is read`);
        out.push({ skill: skillId, signal: signals[0] as string });
      }
    }
    found.set(template, out);
    return out;
  };
  const scenes = stageScenes(source);
  return readEach<EnemyAlias, EnemyRevival>(byEnemy(aliases), (_, alias, rules) => {
    const own = of(alias.displayTemplate);
    if (own.length === 0) return;
    if (own.length > 1) throw new DataError(source, `SkillData/${own.map((x) => x.skill).join(",")}`, `${alias.id}: ${own.length} life's-end signals, one is read`);
    const found = own[0] as { skill: string; signal: string };
    const level = revivalLevelAnswer(source, alias.id, found.signal, scenes);
    rules[alias.id] = level ? { ...found, level } : found;
  });
}

/** Every stage's level scene (DungeonTable sceneId) with the enemy ids it lists. */
function stageScenes(source: SourceName): { id: string; scene: string; enemies: string[] }[] {
  const out: { id: string; scene: string; enemies: string[] }[] = [];
  for (const [id, r, c] of records(readTable(source, "DungeonTable"), { source, path: "DungeonTable" })) {
    const scene = r["sceneId"];
    if (typeof scene !== "string" || !scene) continue;
    out.push({ id, scene, enemies: get(r, "enemyIds", c, arr).map((e, i) => str(e, at(at(c, "enemyIds"), i))) });
  }
  return out;
}

/**
 * What the level scripts of the stages listing an enemy do to the team on its life's-end signal (round 47: the Si
 * boss's three stages share dung02_bdg007, whose cutscene exit runs ResetComboSkill and SetAtbValue
 * `_setToInitValue`): read by levelScript.ts levelScriptSignals; the stages' answers must agree. None where no stage's
 * script handles the signal or tables.json lists no glob for any of the scenes (nothing read: the logs' refill alone);
 * a listed scene not fetched is a DataError (a checkout without a listed file, `node scripts/fetch-data.ts`).
 */
function revivalLevelAnswer(source: SourceName, enemy: string, signal: string, scenes: readonly { id: string; scene: string; enemies: string[] }[]): RevivalLevelAnswer | undefined {
  const answers = new Map<string, RevivalLevelAnswer>();
  for (const s of scenes.filter((x) => x.enemies.includes(enemy))) {
    const r = levelScriptSignals(s.scene, signal, source);
    if (r.kind === "not fetched") throw new DataError(source, `LevelScriptData/${s.scene}`, `${enemy}'s stage ${s.id}: its level script is listed in tables.json but not fetched (node scripts/fetch-data.ts)`);
    if (r.kind !== "read") continue;
    for (const h of r.handlers) {
      if (!h.team.comboReset && h.team.sp === undefined) continue;
      const a: RevivalLevelAnswer = { comboReset: h.team.comboReset, ...(h.team.sp !== undefined ? { sp: h.team.sp } : {}) };
      answers.set(JSON.stringify(a), a);
    }
  }
  if (answers.size > 1) throw new DataError(source, `LevelScriptData`, `${enemy}'s stages answer \`${signal}\` differently: ${[...answers.keys()].join(" / ")}`);
  return [...answers.values()][0];
}

/** A text field written as a plain string or as `{ value }` (SendBattleSignalToLevel's signalId), or null. */
function literalString(v: unknown): string | null {
  if (typeof v === "string") return v;
  if (typeof v === "object" && v !== null && typeof (v as Obj)["value"] === "string") return (v as Obj)["value"] as string;
  return null;
}
