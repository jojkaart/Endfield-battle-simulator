// A stage's rules on the enemy's statuses (engine EnemyStatusRules), which the stage's enemy carries from its birth
// (EnemyTable bornBuffs). The born buff has no BuffData in either source (checked 2026-12-01: Tower 24's
// buff_tower_023_no_guard_on_consume_inflict_enemy, named only in EnemyTable), so its rule is read from the stage's
// feature text, written here once per buff, and its numbers from the DungeonTable paramList of the stages listing the
// enemy (the text's placeholders: {atb1:0} is paramList key atb1); tests/stage-rules.test.ts checks each text.

import type { EnemyStatusRules } from "@efsim/engine/core";
import { DataError } from "./errors.ts";
import { arr, at, get, num, obj, str } from "./fields.ts";
import { readTable, type SourceName } from "./sources.ts";
import { records } from "./tables/common.ts";
import type { EnemyAlias } from "./tables/enemies.ts";

/** A born buff whose rule the engine models: the feature text it stands for, and the rule from its stages' params. */
export interface StageStatusBuff {
  /** The lines of the stages' feature text the rule is (placeholders as the table writes them). */
  readonly text: readonly string[];
  /** The paramList keys the text names. */
  readonly keys: readonly string[];
  readonly rules: (params: Readonly<Record<string, number>>) => EnemyStatusRules;
}

export const STAGE_STATUS_BUFFS: Readonly<Record<string, StageStatusBuff>> = {
  // Tower 24, the Siege File stages (indie_battletower024, _s, _ex: Bonekrusher Siegeknuckles).
  buff_tower_023_no_guard_on_consume_inflict_enemy: {
    text: [
      "For every 1 stack of Arts Infliction consumed or absorbed, apply 1 stack of Vulnerability and recover {atb1:0} SP.",
      "For every 1 stack of Vulnerability consumed or absorbed, apply 1 stack of Arts Infliction (of the element first applied in this battle) and recover {atb2:0} SP.",
    ],
    keys: ["atb1", "atb2"],
    rules: (p) => ({ inflictionConsumed: { vulnerable: 1, sp: p["atb1"] as number }, vulnerableConsumed: { infliction: 1, sp: p["atb2"] as number } }),
  },
};

/**
 * The status rules of every enemy id born with a buff of STAGE_STATUS_BUFFS, from the stages listing that id
 * (DungeonTable enemyIds): they must agree on the buff's keys (each a number), and at least one must list it.
 */
export function loadEnemyStatusRules(source: SourceName, aliases: Readonly<Record<string, EnemyAlias>>): Record<string, EnemyStatusRules> {
  const stages: { id: string; enemies: string[]; params: Map<string, number> }[] = [];
  for (const [id, r, c] of records(readTable(source, "DungeonTable"), { source, path: "DungeonTable" })) {
    const enemies = get(r, "enemyIds", c, arr).map((e, i) => str(e, at(at(c, "enemyIds"), i)));
    const raw = r["paramList"];
    const params = new Map<string, number>();
    if (Array.isArray(raw)) {
      raw.forEach((p, i) => {
        const pc = at(at(c, "paramList"), i);
        const o = obj(p, pc);
        // Float32 in the table (0.30000001192092896): to six places.
        params.set(get(o, "key", pc, str), Math.round(get(o, "value", pc, num) * 1e6) / 1e6);
      });
    }
    stages.push({ id, enemies, params });
  }
  const out: Record<string, EnemyStatusRules> = {};
  for (const alias of Object.values(aliases)) {
    const buffs = alias.bornBuffs.filter((b) => b in STAGE_STATUS_BUFFS);
    if (buffs.length === 0) continue;
    if (buffs.length > 1) throw new DataError(source, `EnemyTable.${alias.id}.bornBuffs`, `two stage status rules (${buffs.join(", ")}): which comes first?`);
    const buff = STAGE_STATUS_BUFFS[buffs[0] as string] as StageStatusBuff;
    const own = stages.filter((s) => s.enemies.includes(alias.id));
    if (own.length === 0) throw new DataError(source, `EnemyTable.${alias.id}`, `born with ${buffs[0]}, but no stage lists it: no numbers for its rule`);
    const params: Record<string, number> = {};
    for (const key of buff.keys) {
      const values = [...new Set(own.map((s) => s.params.get(key)))];
      if (values.length !== 1 || values[0] === undefined) throw new DataError(source, `DungeonTable.${own.map((s) => s.id).join(",")}`, `${buffs[0]}'s ${key}: ${values.join(" / ")} across the stages listing ${alias.id}`);
      params[key] = values[0];
    }
    out[alias.id] = buff.rules(params);
  }
  return out;
}
