// An enemy's attacks (engine EnemyData.attacks; round 82, the owner 2026-12-21: "add enemy attacks so those combos
// light"): its attack skills read from its SkillData (each hit's frame from the skill's start, the wind-up a player
// sees, and its element) and its rhythm measured on the logs (ATTACK_RHYTHMS). The AI that picks a skill and when is
// not in the data (EnemyTable: AI none); docs/design/timeline.md "The enemy's attacks" has the evidence.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Element, EnemyAttackSkill, EnemyAttacks } from "@efsim/engine/core";
import { nodeType } from "./nodeType.ts";
import { parseJsonExact } from "./json.ts";
import { sourceDir } from "./sources.ts";
import type { EnemyAlias } from "./tables/enemies.ts";

type Obj = Record<string, unknown>;

/** A DamageAction's damageType → element (buffData.ts DAMAGE_TYPE_ELEMENT's; 1, a few of Rhodagn's, read as physical). */
const DAMAGE_TYPE_ELEMENT: Readonly<Record<number, Element>> = { 0: "physical", 1: "physical", 2: "fire", 3: "pulse", 4: "cryst", 6: "natural" };

/**
 * The rhythm of an enemy's attacks, by display template, from the development logs (scripts/probes/enemy/attack-evidence.ts;
 * docs/design/timeline.md "The enemy's attacks"). The logs record no enemy action: what they show is what the attacks set
 * off (Ember's listed ferric_atk run starts: she took damage; Ember's and Purrchena's combos: the controlled operator
 * attacked; Snowshine's bashes and Purrchena's blocks: a teammate attacked in her shield; Fluorite's listed Unpredictable;
 * a charge: Catcher's combo, an interrupted weakness), a lower bound on how often it attacks. `gapSeconds` (from a
 * skill's last hit to the next skill's start) is set per enemy so the schedule's attack moments (hits 1 s apart or more)
 * come as often as the logs' evidence moments, 6.4 a minute pooled over 04d4, 7e19, 99fb and 2fd9 (74 in 694 s; 04d4
 * alone 6.8; tests/enemy-attacks.test.ts checks Rhodagn's and the Centurion's on 32 seeds): the schedule is about as
 * dense as what the logs show, which is a lower bound (a dodged attack sets off nothing they list).
 */
export interface AttackRhythm {
  readonly firstSeconds: number;
  readonly gapSeconds: number;
  readonly gapCv: number;
  readonly chargeFirstSeconds: number;
  readonly chargeGapSeconds: number;
  readonly chargeGapCv: number;
  readonly target: "team" | "controlled";
  readonly evidence: string;
}

/**
 * Every enemy without a measured rhythm of its own: the pooled evidence (04d4, 7e19, 99fb, 2fd9), the gap Rhodagn's
 * (an enemy's own skills set how many moments a gap gives).
 */
export const DEFAULT_ATTACK_RHYTHM: AttackRhythm = {
  firstSeconds: 2,
  gapSeconds: 8.5,
  gapCv: 0.5,
  chargeFirstSeconds: 6,
  chargeGapSeconds: 75,
  chargeGapCv: 0.35,
  target: "team",
  evidence:
    "pooled: attack moments (evidence 1 s apart) one per 8.8 s in 04d4 (528 s, 59 gaps, sd 9.5 s), 7.9 s in 7e19, 6.0 s in 99fb, 16.7 s in 2fd9; the first at 4.8–10.3 s; teammates attacked too (04d4's 20 Purrchena blocks and 14 Snowshine bashes with Ember controlled throughout, abfd's Fluorite); charges: Catcher's combos in 04d4 74.5 s apart (sd 27 s), the first at 6.2 s",
};

/** Measured per enemy (display template). Rhodagn's: 7e19 (Ember) and its interrupted weaknesses over 11 fights. */
export const ATTACK_RHYTHMS: Readonly<Record<string, AttackRhythm>> = {
  eny_0051_rodin: {
    ...DEFAULT_ATTACK_RHYTHM,
    gapSeconds: 8.5,
    evidence:
      "Rhodagn: 7e19 (36 s) Ember took damage at 4.79 and 24.85 s, her combos at 8.08 and 28.60 s, her guard at 6.32 and 25.81 s (6.6 evidence moments a minute); over its 11 development fights 4 interrupted charges in 505 s of the 7 fights of 36 s or more (one per 126 s, a lower bound; round 124: the guards, 10 beside a Knock Down's 10, had been read as two more); abfd's Fluorite (not controlled) hit by Heat at 79.13 s; too few for a rhythm of its own: the pooled rate (6.4 moments a minute; 04d4, the longest, 6.8), 6.8 at gap 8.5 s with its skills",
  },
  eny_0125_fdcentur: {
    ...DEFAULT_ATTACK_RHYTHM,
    gapSeconds: 6.5,
    evidence: "04d4 (528 s, Ember controlled throughout): 60 evidence moments, 6.8 a minute, the pooled rhythm's main source; gap 6.5 s with its one-hit skills",
  },
};

const SKILL_ROOT = /^(.*)_skill(\d+)$/;

function readSkill(dir: string, id: string): Obj | undefined {
  const file = join(dir, `${id}.json`);
  if (!existsSync(file)) return undefined;
  return parseJsonExact(readFileSync(file, "utf8")) as Obj;
}

/** A skill's enabled DamageActions as hits: each at its timeline action's start frame, one per damage unit's element. */
export function skillHits(skill: Obj): { frame: number; element: Element }[] {
  const out: { frame: number; element: Element }[] = [];
  const walk = (node: unknown, frame: number): void => {
    if (Array.isArray(node)) {
      for (const n of node) walk(n, frame);
      return;
    }
    if (!node || typeof node !== "object") return;
    const o = node as Obj;
    if (nodeType(o["$type"]) === "DamageAction" && o["isEnable"] !== false) {
      const units = Array.isArray(o["damageUnits"]) ? (o["damageUnits"] as Obj[]) : [];
      const element = DAMAGE_TYPE_ELEMENT[Number(units[0]?.["damageType"] ?? 0)] ?? "physical";
      out.push({ frame, element });
    }
    for (const v of Object.values(o)) walk(v, frame);
  };
  const group = skill["actionGroupData"] as Obj | undefined;
  for (const a of ((group?.["timelineActions"] ?? []) as Obj[])) walk(a["_sequenceActionData"], typeof a["_startFrame"] === "number" ? a["_startFrame"] : 0);
  // One hit per frame (several damage units or actions at one frame are one attack).
  const byFrame = new Map<number, Element>();
  for (const h of out.sort((a, b) => a.frame - b.frame)) if (!byFrame.has(h.frame)) byFrame.set(h.frame, h.element);
  return [...byFrame].map(([frame, element]) => ({ frame, element }));
}

/**
 * An enemy's attack skills (EnemyAttackSkill), over the SkillData of its display template: each `<template>_skill<n>`
 * with a hit, else its first variant (`_skill<n>_<k>`) with one (Rhodagn's skill07 → skill07_1). Its variants, `_plus`
 * and `_dungeon` files are its AI's choices (not fetched) and left out. None: no such file fetched.
 */
export function attackSkillsOf(template: string, dir = join(sourceDir("rmxlinux"), "Json", "SkillData")): EnemyAttackSkill[] {
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.startsWith(`${template}_skill`) && f.endsWith(".json")).map((f) => f.slice(0, -".json".length)) : [];
  const roots = files.filter((id) => SKILL_ROOT.exec(id)?.[1] === template).sort();
  const out: EnemyAttackSkill[] = [];
  for (const root of roots) {
    const own = readSkill(dir, root);
    let hits = own ? skillHits(own) : [];
    let skill = root;
    if (!hits.length) {
      const variants = files.filter((f) => new RegExp(`^${root}_\\d+$`).test(f)).sort((a, b) => Number(a.slice(root.length + 1)) - Number(b.slice(root.length + 1)));
      for (const v of variants) {
        const vs = readSkill(dir, v);
        const vh = vs ? skillHits(vs) : [];
        if (vh.length) {
          hits = vh;
          skill = v;
          break;
        }
      }
    }
    if (hits.length) out.push({ skill, hits });
  }
  return out;
}

/** Every enemy's attacks (EnemyData.attacks): its skills from the data, its rhythm from ATTACK_RHYTHMS or the default. */
export function loadEnemyAttacks(aliases: Readonly<Record<string, EnemyAlias>>): Record<string, EnemyAttacks> {
  const byTemplate = new Map<string, EnemyAttackSkill[]>();
  const out: Record<string, EnemyAttacks> = {};
  for (const alias of Object.values(aliases)) {
    const t = alias.displayTemplate;
    let skills = byTemplate.get(t);
    if (!skills) byTemplate.set(t, (skills = attackSkillsOf(t)));
    out[alias.id] = { skills, ...(ATTACK_RHYTHMS[t] ?? DEFAULT_ATTACK_RHYTHM) };
  }
  return out;
}
