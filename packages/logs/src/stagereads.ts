// Which of a stage's paramList keys a reader models (round 34, the round-36-refresh report point 1: six of fifteen new
// logs were on Tower 25, whose feature text "Combo Skill DMG Dealt +50%" no reader took, and nothing said so until a
// ×1.500 mismatch 40 minutes into the first checks). A stage's effects enter through separate readers, each named here
// by what it compiled into the data for the fight's enemy and stage:
//   - the stage team buff (packages/data stageRules.ts STAGE_TEAM_BUFFS → EnemyData.teamBuff): the keys whose values
//     are its numbers (DMG bonus, SP per cast, the layer's value and maximum);
//   - the stage's own Stagger (STAGE_STAGGER_BUFFS → EnemyData.stageStagger): the Stagger and its cooldown;
//   - the stage's status rules (STAGE_STATUS_BUFFS → EnemyData.statusRules): the born buff's keys;
//   - the stage's team SP (enemies.ts loadStageSp → GameData.stageSp: atb_max, get_atb_reduce) and its SP gain
//     modifier (stageGainModifier → StageSp.filteredGain: the key whose 1 + value is the scale);
//   - the opening number shield (stageRules.ts loadOpeningShields → EnemyData.openingShield): a key naming a shield
//     whose value is its stacks;
//   - the enemy's own attributes: a resistance key whose value one of its resistances already has (the stage variant's
//     attribute template).
// Every other key is NOT READ: a stage round first (`efsim gamedata enemy <fixture>`), before any hit is read. A key a
// reader takes by its value is matched to six places (the table's Float32 as loaded). Nothing here moves a verdict.

import { inDataVersion, readTableCached } from "@efsim/data";
import { FPS, type EnemyData, type GameData } from "@efsim/engine";

/** One paramList key of a stage, with the reader that models it (null: none). */
export interface StageParamRead {
  readonly key: string;
  readonly value: number;
  readonly reader: string | null;
}

type Json = Record<string, unknown>;
const isObj = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

/** A DungeonTable row's paramList as key → value (Float32 in the table: to six places). */
export function stageParamList(row: unknown): Map<string, number> {
  const out = new Map<string, number>();
  const raw = isObj(row) ? row["paramList"] : undefined;
  if (!Array.isArray(raw)) return out;
  for (const p of raw) if (isObj(p) && typeof p["key"] === "string" && typeof p["value"] === "number") out.set(p["key"], Math.round(p["value"] * 1e6) / 1e6);
  return out;
}

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

/**
 * Each paramList key of `stage` (DungeonTable of `data`'s own game version: inDataVersion, the newest for a GameData
 * built by hand) with the reader that models it for a fight against `enemy` there, or null (no stage row: no keys).
 * The readers are read from what they compiled into `data`. Round 50 (the round-49-categories report point 1): the
 * newest table beside 1.6's data called Tower 19's shieldstack unread (1.7's 3 against 1.6's compiled 5 stacks; 1.6's
 * own table says 5).
 */
export function stageParamReads(data: GameData, stage: string, enemy: string): StageParamRead[] {
  const dungeons = inDataVersion(data, () => readTableCached("rmxlinux", "DungeonTable")) as Json;
  const params = stageParamList(dungeons[stage]);
  const e: EnemyData | undefined = data.enemies[enemy];
  const sp = data.stageSp?.[stage];
  const readers = new Map<string, string>();
  const byValue = (value: number, reader: string) => {
    for (const [k, v] of params) if (!readers.has(k) && near(v, value)) readers.set(k, reader);
  };
  if (sp?.start !== undefined && params.has("atb_max")) readers.set("atb_max", "stage SP (enemies.ts loadStageSp)");
  if (sp?.regenScale !== undefined && params.has("get_atb_reduce")) readers.set("get_atb_reduce", "stage SP (enemies.ts loadStageSp)");
  if (sp?.filteredGain) byValue(sp.filteredGain.scale - 1, "stage SP gain modifier (enemies.ts stageGainModifier)");
  const t = e?.teamBuff;
  if (t) {
    const reader = `stage team buff ${t.buff} (stageRules.ts loadStageTeamBuffs)`;
    for (const v of [t.damage?.value, t.onCast?.sp, t.onCast?.layer?.value, t.onCast?.layer?.maxLayers]) if (v !== undefined) byValue(v, reader);
  }
  const g = e?.stageStagger;
  if (g) {
    const reader = `stage Stagger buff ${g.buff} (stageRules.ts loadStageStagger)`;
    byValue(g.poise, reader);
    for (const [k, v] of params) if (!readers.has(k) && Math.ceil(v * FPS - 1e-6) === g.cooldownFrames) readers.set(k, reader);
  }
  // A resistance key the enemy's own attributes already have (Tower 7's resist_enhance 50 is the stage variant's
  // attribute template, eny_0082_hsbear_race007: every element but ether at 50).
  if (e) for (const [k, v] of params) if (!readers.has(k) && /resist/.test(k) && Object.values(e.resistance).some((x) => near(x, v))) readers.set(k, "the enemy's own attributes (its stage variant's resistances)");
  const r = e?.statusRules;
  if (r) {
    const reader = "stage status rules (stageRules.ts loadStageBornBuffs)";
    for (const v of [r.inflictionConsumed?.sp, r.vulnerableConsumed?.sp]) if (v !== undefined) byValue(v, reader);
  }
  // The opening number shield's stacks (round 38: Tower 19's shieldstack 3 is buff_eny_0127_bigents_showhp_tower019's
  // assignment of shield_num), by a key naming a shield.
  const s = e?.openingShield;
  if (s) for (const [k, v] of params) if (!readers.has(k) && /shield/.test(k) && near(v, s.stacks)) readers.set(k, `opening number shield ${s.buff} (stageRules.ts loadOpeningShields)`);
  return [...params].map(([key, value]) => ({ key, value, reader: readers.get(key) ?? null }));
}

/** The keys no reader takes, as one phrase ("" where every key is read or the stage has none). */
export function unreadStageParams(reads: readonly StageParamRead[]): string {
  const unread = reads.filter((r) => r.reader === null);
  return unread.map((r) => `${r.key} ${r.value}`).join(", ");
}
