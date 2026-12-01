// BattleConst: global combat constants (atkRateOfMain, efficiencyOfDEF, …).

import { get, num, obj, type Ctx } from "../fields.ts";
import { readTable, type SourceName } from "../sources.ts";

export const BATTLE_CONST_KEYS = [
  "atkRateOfMain",
  "atkRateOfSub",
  "charResistanceMaxValue",
  "commonResistanceMaxValue",
  "efficiencyOfAGI",
  "efficiencyOfDEF",
  "efficiencyOfSTR",
  "efficiencyOfWISD",
  "enemyOHKCoefficient",
  "healerEfficiencyOfWILL",
  "maxUltimateSp",
  "poiseBreakDamageLevelModifier",
  "recoverEfficiencyOfWILL",
] as const;

/**
 * Keys a game version may lack, read when present: charDmgResistMinValue (0.1) is in 1.6.4's table and gone from
 * 1.7's (both sources, 2026-11-27); nothing reads it.
 */
export const OPTIONAL_BATTLE_CONST_KEYS = ["charDmgResistMinValue"] as const;

export type BattleConst = Record<(typeof BATTLE_CONST_KEYS)[number], number> &
  Partial<Record<(typeof OPTIONAL_BATTLE_CONST_KEYS)[number], number>>;

export function normalizeBattleConst(raw: unknown, source: SourceName): BattleConst {
  const ctx: Ctx = { source, path: "BattleConst" };
  const record = obj(raw, ctx);
  const known: readonly string[] = [...BATTLE_CONST_KEYS, ...OPTIONAL_BATTLE_CONST_KEYS];
  const extra = Object.keys(record).filter((k) => !known.includes(k));
  if (extra.length) throw new Error(`${source}: BattleConst has unknown keys ${extra.join(", ")}`);
  const present = [...BATTLE_CONST_KEYS, ...OPTIONAL_BATTLE_CONST_KEYS.filter((k) => k in record)];
  return Object.fromEntries(present.map((k) => [k, get(record, k, ctx, num)])) as BattleConst;
}

export function loadBattleConst(source: SourceName): BattleConst {
  return normalizeBattleConst(readTable(source, "BattleConst"), source);
}
