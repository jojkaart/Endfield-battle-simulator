// WeaponBasicTable and WeaponUpgradeTemplateTable (base ATK by level).

import { DataError } from "../errors.ts";
import { arr, at, get, int, obj, str } from "../fields.ts";
import { readTable, type SourceName } from "../sources.ts";
import { records } from "./common.ts";

export interface RawWeapon {
  readonly id: string;
  readonly rarity: number;
  readonly weaponType: number;
  readonly maxLevel: number;
  readonly levelTemplateId: string;
  readonly skills: readonly string[];
}

export function normalizeWeapons(raw: unknown, source: SourceName): Record<string, RawWeapon> {
  const out: Record<string, RawWeapon> = {};
  for (const [id, r, c] of records(raw, { source, path: "WeaponBasicTable" })) {
    if (get(r, "weaponId", c, str) !== id) throw new DataError(source, c.path, "weaponId doesn't match its key");
    out[id] = {
      id,
      rarity: get(r, "rarity", c, int),
      weaponType: get(r, "weaponType", c, int),
      maxLevel: get(r, "maxLv", c, int),
      levelTemplateId: get(r, "levelTemplateId", c, str),
      skills: get(r, "weaponSkillList", c, arr).map((s, i) => str(s, at(at(c, "weaponSkillList"), i))),
    };
  }
  return out;
}

/** Template → base ATK by level (index 0 = level 1). */
export function normalizeWeaponCurves(raw: unknown, source: SourceName): Record<string, number[]> {
  const out: Record<string, number[]> = {};
  for (const [id, r, c] of records(raw, { source, path: "WeaponUpgradeTemplateTable" })) {
    const rows = get(r, "list", c, arr);
    out[id] = rows.map((row, i) => {
      const rc = at(at(c, "list"), i);
      const o = obj(row, rc);
      if (get(o, "weaponLv", rc, int) !== i + 1) throw new DataError(source, rc.path, "levels out of order");
      return get(o, "baseAtk", rc, int);
    });
  }
  return out;
}

export function loadWeapons(source: SourceName): Record<string, RawWeapon> {
  return normalizeWeapons(readTable(source, "WeaponBasicTable"), source);
}

export function loadWeaponCurves(source: SourceName): Record<string, number[]> {
  return normalizeWeaponCurves(readTable(source, "WeaponUpgradeTemplateTable"), source);
}

/** One breakthrough stage of a weapon (WeaponBreakThroughTemplateTable): the level it opens at, and each skill's level bounds there. */
export interface WeaponBreakStage {
  /** breakthroughShowLv: 0 before any breakthrough. */
  readonly stage: number;
  /** breakthroughLv: the level the stage is reached at (1 for stage 0). */
  readonly level: number;
  /** skillLevelBounds, in the weapon's weaponSkillList order: [lower, upper] each. */
  readonly skills: readonly (readonly [number, number])[];
}

/** WeaponBreakThroughTemplateTable: template id → its stages in order. */
export function normalizeWeaponBreakthroughs(raw: unknown, source: SourceName): Record<string, WeaponBreakStage[]> {
  const out: Record<string, WeaponBreakStage[]> = {};
  for (const [id, r, c] of records(raw, { source, path: "WeaponBreakThroughTemplateTable" })) {
    out[id] = get(r, "list", c, arr).map((row, i) => {
      const rc = at(at(c, "list"), i);
      const o = obj(row, rc);
      const skills = get(o, "skillLevelBounds", rc, arr).map((b, j) => {
        const bc = at(at(rc, "skillLevelBounds"), j);
        const bo = obj(b, bc);
        return [get(bo, "lowerBound", bc, int), get(bo, "upperBound", bc, int)] as const;
      });
      return { stage: get(o, "breakthroughShowLv", rc, int), level: get(o, "breakthroughLv", rc, int), skills };
    });
  }
  return out;
}

/** What a weapon's skill levels allow of its level (weaponLevelBounds). */
export interface WeaponLevelBounds {
  readonly template: string;
  /** The breakthrough stages whose bounds every given skill level is within. */
  readonly stages: readonly number[];
  /** The levels those stages allow (a stage s: its own level to the next stage's, the last to the weapon's maxLv), in order. */
  readonly levels: readonly number[];
}

/**
 * The levels a weapon can have with these skill levels (round 34, the round-36-refresh report point 4: fit-build named
 * levels 73 and 77 for two Kay fits that the breakthrough bounds rule out): its WeaponBasicTable
 * breakthroughTemplateId's stages whose skillLevelBounds hold every given level (weaponSkillList order; a skill not
 * given is unbounded), each allowing its own breakthroughLv up to the next stage's (a weapon at 20 may not have broken
 * through yet), the last up to maxLv. Undefined for a weapon or template the tables don't have.
 */
export function weaponLevelBounds(source: SourceName, weaponId: string, skillLevels: readonly number[]): WeaponLevelBounds | undefined {
  const row = (readTable(source, "WeaponBasicTable") as Record<string, Record<string, unknown> | undefined>)[weaponId];
  const template = row?.["breakthroughTemplateId"];
  const maxLevel = row?.["maxLv"];
  if (typeof template !== "string" || typeof maxLevel !== "number") return undefined;
  const stages = normalizeWeaponBreakthroughs(readTable(source, "WeaponBreakThroughTemplateTable"), source)[template];
  if (!stages) return undefined;
  const ok = stages.filter((s) => skillLevels.every((l, i) => {
    const b = s.skills[i];
    return b === undefined || (l >= b[0] && l <= b[1]);
  }));
  const levels = new Set<number>();
  for (const s of ok) {
    const next = stages[stages.indexOf(s) + 1];
    for (let l = s.level; l <= (next ? next.level : maxLevel); l++) levels.add(l);
  }
  return { template, stages: ok.map((s) => s.stage), levels: [...levels].sort((a, b) => a - b) };
}
