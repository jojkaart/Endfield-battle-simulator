// EnemyAttributeTemplateTable: enemy stats by level, level-independent
// attributes (stagger HP, finisher multiplier, …) and resistances.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DataError } from "../errors.ts";
import { arr, at, get, int, num, obj, str, type Ctx } from "../fields.ts";
import { parseJsonExact } from "../json.ts";
import { readTable, sourceDir, type SourceName } from "../sources.ts";
import type { StageEnergy, StageSp } from "@efsim/engine/core";
import { records } from "./common.ts";

export interface RawEnemy {
  readonly id: string;
  readonly levels: readonly Record<number, number>[];
  readonly staticAttrs: Record<number, number>;
  readonly resistance: { physical: number; fire: number; pulse: number; cryst: number; natural: number; ether: number };
  /** SP the team gets for a finisher on it (breakingAttackedAtbObtain). */
  readonly finisherSp: number;
  /** Stagger nodes: fractions of its stagger HP that trigger a small stagger (poiseKnotPctList). */
  readonly staggerNodes: readonly number[];
  /** Super armor (initialSuperArmor), and while Staggered (zeroPoiseSuperArmor): CheckSuperArmor reads it. */
  readonly superArmor: { readonly initial: number; readonly staggered: number };
}

function attrs(raw: unknown, ctx: Ctx): Record<number, number> {
  const out: Record<number, number> = {};
  get(obj(raw, ctx), "attrs", ctx, arr).forEach((a, i) => {
    const c = at(at(ctx, "attrs"), i);
    const o = obj(a, c);
    const type = get(o, "attrType", c, int);
    if (type in out) throw new DataError(ctx.source, c.path, `duplicate attrType ${type}`);
    out[type] = get(o, "attrValue", c, num);
  });
  return out;
}

/**
 * Resistance is in the table three ways: the `<element>Resistance` fields,
 * attributes 94–99 (the same points, ether included) and attributes 80–85
 * (DmgResistScalar, 1 − points / 100). The points are read from the
 * attributes; the fields must agree, and so must the scalars, except where
 * a log shows the points are what counts (RESIST_SCALAR_STALE).
 */
const RESIST = [
  ["physical", 94, 80],
  ["natural", 95, 81],
  ["cryst", 96, 82],
  ["pulse", 97, 83],
  ["fire", 98, 84],
  ["ether", 99, 85],
] as const;

/**
 * Templates whose scalars (80–85) are 1 while their points say otherwise. eny_0125_fdcentur: 20 points, scalar 1.0;
 * c3c735dbb022's hits on it match at × 0.8 (Si's 55 plain matches), so the points count.
 */
const RESIST_SCALAR_STALE: ReadonlySet<string> = new Set(["eny_0125_fdcentur"]);

function resistance(id: string, r: Record<string, unknown>, statics: Record<number, number>, source: SourceName, c: Ctx): RawEnemy["resistance"] {
  const out = {} as Record<(typeof RESIST)[number][0], number>;
  for (const [element, pointsAttr, scalarAttr] of RESIST) {
    const points = statics[pointsAttr];
    if (points === undefined) throw new DataError(source, c.path, `no resistance attribute ${pointsAttr} (${element})`);
    if (element !== "ether") {
      const field = get(r, `${element}Resistance`, c, num);
      if (field !== points) throw new DataError(source, c.path, `${element}Resistance ${field} but attribute ${pointsAttr} ${points}`);
    }
    const scalar = statics[scalarAttr];
    if (scalar !== undefined && Math.abs(scalar - (1 - points / 100)) > 1e-9 && !(RESIST_SCALAR_STALE.has(id) && scalar === 1)) {
      throw new DataError(source, c.path, `${element}: attribute ${scalarAttr} ${scalar} isn't 1 − ${points} / 100 (attribute ${pointsAttr}): which one counts?`);
    }
    out[element] = points;
  }
  return out;
}

export function normalizeEnemies(raw: unknown, source: SourceName): Record<string, RawEnemy> {
  const out: Record<string, RawEnemy> = {};
  for (const [id, r, c] of records(raw, { source, path: "EnemyAttributeTemplateTable" })) {
    const levels = get(r, "levelDependentAttributes", c, arr).map((l, i) => attrs(l, at(at(c, "levelDependentAttributes"), i)));
    levels.forEach((l, i) => {
      if (l[0] !== i + 1) throw new DataError(source, c.path, `level row ${i} is level ${l[0]}`);
    });
    const staticAttrs = attrs(r["levelIndependentAttributes"], at(c, "levelIndependentAttributes"));
    out[id] = {
      id,
      levels,
      staticAttrs,
      resistance: resistance(id, r, staticAttrs, source, c),
      finisherSp: get(r, "breakingAttackedAtbObtain", c, num),
      superArmor: { initial: get(r, "initialSuperArmor", c, num), staggered: get(r, "zeroPoiseSuperArmor", c, num) },
      staggerNodes: get(r, "poiseKnotPctList", c, arr).map((x, i) => {
        if (typeof x !== "number") throw new DataError(source, `${c.path}.poiseKnotPctList[${i}]`, "not a number");
        return x;
      }),
    };
  }
  return out;
}

export function loadEnemies(source: SourceName): Record<string, RawEnemy> {
  return normalizeEnemies(readTable(source, "EnemyAttributeTemplateTable"), source);
}

/** An EnemyTable entry: an enemy ID and the attribute template it uses, with that entry's stat modifiers. */
export interface EnemyAlias {
  readonly id: string;
  readonly template: string;
  /**
   * The entry's `templateId`: the enemy it is a variant of, whose EnemyTemplateDisplayInfoTable entry (name, rank) it
   * shows when it has none of its own (`eny_0082_hsbear_race007`: its own attribute template, the Skydrummer's display).
   */
  readonly displayTemplate: string;
  /**
   * attrModifiers on every level's attribute: modifierType 0 adds `value`, 1 multiplies by 1 + `value` (ATK −0.3,
   * HP +0.5), 4 multiplies by `value` (a reading: only HP and stagger HP use it, e.g. stagger HP × 0.0 on enemies that
   * can't be staggered).
   */
  readonly modifiers: readonly { readonly attr: number; readonly value: number; readonly kind: 0 | 1 | 4 }[];
  /** The buffs it is born with (bornBuffs): a stage's own rules (Tower 24's buff_tower_023_…; packages/data stageRules.ts). */
  readonly bornBuffs: readonly string[];
}

/** EnemyTable: enemy IDs (stage variants like `eny_0120_klbear_tower015`) → their attribute templates. */
export function loadEnemyAliases(source: SourceName): Record<string, EnemyAlias> {
  const out: Record<string, EnemyAlias> = {};
  for (const [id, r, c] of records(readTable(source, "EnemyTable"), { source, path: "EnemyTable" })) {
    const modifiers = get(r, "attrModifiers", c, arr).map((m, i) => {
      const mc = at(at(c, "attrModifiers"), i);
      const o = obj(m, mc);
      const kind = get(o, "modifierType", mc, int);
      if (kind !== 0 && kind !== 1 && kind !== 4) throw new DataError(source, mc.path, `unknown modifierType ${kind}`);
      if (get(o, "modifyAttributeType", mc, int) !== 0) throw new DataError(source, mc.path, "modifyAttributeType isn't 0");
      return { attr: get(o, "attrType", mc, int), value: get(o, "attrValue", mc, num), kind: kind as 0 | 1 | 4 };
    });
    const born = r["bornBuffs"];
    const bornBuffs = Array.isArray(born) ? born.map((b, i) => str(b, at(at(c, "bornBuffs"), i))) : [];
    out[id] = { id, template: get(r, "attrTemplateId", c, str), displayTemplate: get(r, "templateId", c, str), modifiers, bornBuffs };
  }
  return out;
}

/**
 * DungeonTable: the stages whose paramList sets the team's SP for the whole fight (engine StageSp). Only the keys whose
 * feature text says that: `atb_max` ("After the battle begins, operators' starting SP and Max SP are increased to
 * {atb_max:0}": start and max) and `get_atb_reduce` ("All SP recovery and regeneration {get_atb_reduce:0%}": both
 * scales 1 + it), the tower's Glaiver File stages (indie_battletower016*; tests/stage-sp.test.ts checks the text). Not
 * read, as no fight-long setting: `atb_recovery_enhance` (indie_battletower008: "Defeating the Tunneling Nidwyrm
 * grants SP Regen Rate +30%", from a kill), `sp_val` and `get_atb` (SP at a kill or a consumption, after a kill); stages
 * whose SP text has no parameter (indie_hard032: Max SP 400, none regenerated while the boss is shielded; the
 * takestwo stages' "SP Recovery is faster") aren't read either: docs/open-problems.md "Team SP".
 */
/** The paramList keys loadStageSp reads (`gamedata enemy` marks them). */
export const STAGE_SP_KEYS = ["atb_max", "get_atb_reduce"] as const;

export function loadStageSp(source: SourceName): Record<string, StageSp> {
  const out: Record<string, StageSp> = {};
  for (const [id, r, c] of records(readTable(source, "DungeonTable"), { source, path: "DungeonTable" })) {
    const raw = r["paramList"];
    if (!Array.isArray(raw)) continue;
    const params = new Map(raw.map((p, i) => {
      const pc = at(at(c, "paramList"), i);
      const o = obj(p, pc);
      // Float32 in the table (0.30000001192092896): to six places.
      return [get(o, "key", pc, str), Math.round(get(o, "value", pc, num) * 1e6) / 1e6] as const;
    }));
    const max = params.get("atb_max");
    const reduce = params.get("get_atb_reduce");
    const filtered = stageGainModifier(source, id, params);
    if (max === undefined && reduce === undefined && filtered === undefined) continue;
    out[id] = {
      ...(max !== undefined ? { start: max, max } : {}),
      ...(reduce !== undefined ? { regenScale: 1 + reduce, gainScale: 1 + reduce } : {}),
      ...(filtered !== undefined ? { filteredGain: filtered } : {}),
    };
  }
  return out;
}

/**
 * A tower stage's SP gain modifier (round 30, 2026-12-01): the BuffData `buff_tower_<nnn>_*` of the stage's number
 * (indie_battletower<nnn>*) with an atbGainModifier whose param is a key of the stage's paramList: grants of its
 * allowedGainMethods (0 natural, 1 returned) and allowedSourceTypes × 1 + the param (formulaItem 0, added to the rate).
 * Tower 21's Dominance File ("SP Regen Rate: {atb:0%}", atb −0.3): buff_tower_021_atb_gain_up, natural SP from skills
 * (source type 3) × 0.7; regeneration and basic attacks' SP unscaled (a −30% regeneration measured worse:
 * docs/tried/2026-12-01-tower21-sp-regen.diff). The only atbGainModifier in the data.
 */
function stageGainModifier(source: SourceName, stage: string, params: ReadonlyMap<string, number>): StageSp["filteredGain"] {
  const n = /^indie_battletower(\d{3})/.exec(stage)?.[1];
  if (n === undefined) return undefined;
  const dir = join(sourceDir("rmxlinux"), "Json", "BuffData");
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.startsWith(`buff_tower_${n}_`) && f.endsWith(".json")) : [];
  let found: StageSp["filteredGain"];
  for (const f of files) {
    const c = { source, path: `BuffData/${f}` };
    const b = obj(parseJsonExact(readFileSync(join(dir, f), "utf8")), c);
    const mods = Array.isArray(b["atbGainModifier"]) ? (b["atbGainModifier"] as Record<string, unknown>[]) : [];
    for (const m of mods) {
      const p = m["param"] as { useBlackboardKey?: unknown; blackboardKey?: unknown } | undefined;
      const key = p?.useBlackboardKey === true && typeof p.blackboardKey === "string" ? p.blackboardKey : undefined;
      const value = key === undefined ? undefined : params.get(key);
      if (value === undefined) continue;
      if (m["formulaItem"] !== 0 || m["filterByGainMethod"] !== true || m["filterBySourceType"] !== true) throw new DataError(source, c.path, "an atbGainModifier other than formulaItem 0 filtered by gain method and source type");
      if (found) throw new DataError(source, c.path, `a second SP gain modifier for ${stage}`);
      const kinds = get(m, "allowedGainMethods", c, arr).map((x) => {
        const method = int(x, c);
        if (method !== 0 && method !== 1) throw new DataError(source, c.path, `gain method ${method}`);
        return method === 1 ? "returned" : "natural";
      });
      found = {
        kinds,
        sourceTypes: get(m, "allowedSourceTypes", c, arr).map((x) => int(x, c)),
        scale: 1 + value,
      };
    }
  }
  return found;
}

/** DungeonTable's dungeonCategory of the boss-rush stages ("Crisis …" and "Fragment …" Protocol Spaces). */
export const BOSS_RUSH_CATEGORY = "dungeon_bossrush";

/**
 * The stages whose feature text alone gives the team a full ultimate bar at the start (no param says so): Tower 19's
 * Construct File ("Operators enter battle with max Ultimate Energy"; tests/stage-energy.test.ts checks the text).
 */
export const FULL_ENERGY_TEXT_STAGES = ["indie_battletower019"] as const;

/**
 * DungeonTable: the stages whose team starts with a full ultimate bar (engine StageEnergy, round 45): every boss-rush
 * stage (dungeonCategory BOSS_RUSH_CATEGORY), which no table field marks: the logs (98 of the 103 first ultimates of
 * the development boss-rush fights came before the gain since the start paid them, 16 at under 5% of the cost; the
 * other tower and Hard stages' presses fit a start at 0: engine model.ts StageEnergy), and FULL_ENERGY_TEXT_STAGES by
 * their text.
 */
export function loadStageEnergy(source: SourceName): Record<string, StageEnergy> {
  const out: Record<string, StageEnergy> = {};
  for (const [id, r, c] of records(readTable(source, "DungeonTable"), { source, path: "DungeonTable" })) {
    const category = r["dungeonCategory"] === undefined ? undefined : get(r, "dungeonCategory", c, str);
    if (category === BOSS_RUSH_CATEGORY) out[id] = { start: "full", why: `a boss-rush stage (dungeonCategory ${BOSS_RUSH_CATEGORY}): the logs` };
    else if (FULL_ENERGY_TEXT_STAGES.some((p) => id.startsWith(p))) out[id] = { start: "full", why: "its feature text: \"Operators enter battle with max Ultimate Energy\"" };
  }
  return out;
}

/** DungeonTable: each stage's enemies and their levels (stages whose two lists differ in length are left out). */
export function loadStageEnemies(source: SourceName): Record<string, readonly { readonly id: string; readonly level: number }[]> {
  const out: Record<string, { id: string; level: number }[]> = {};
  for (const [id, r, c] of records(readTable(source, "DungeonTable"), { source, path: "DungeonTable" })) {
    const ids = get(r, "enemyIds", c, arr);
    const levels = get(r, "enemyLevels", c, arr);
    // A few stages list a different number of levels (dung01_takestwo003_hard): they don't say which enemy has which.
    if (ids.length !== levels.length) continue;
    out[id] = ids.map((e, i) => ({ id: str(e, at(at(c, "enemyIds"), i)), level: int(levels[i], at(at(c, "enemyLevels"), i)) }));
  }
  return out;
}
