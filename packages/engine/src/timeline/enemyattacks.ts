// The enemy's typical attacks in a simulation (round 82, the owner 2026-12-21: "add enemy attacks so those combos
// light"; docs/design/timeline.md "The enemy's attacks"). An EnemyActionSpec `typical` (planning/policy.ts rulesFight
// adds one of each kind) is drawn here from the enemy's EnemyData.attacks: its attack skills (the data: each hit's
// frame from the skill's start and its element) cast one after another, each skill picked uniformly, its start a
// lognormal gap after the previous skill's last hit; its charges on a rhythm of their own. The draws depend on the
// scenario's seed alone (never the battle's random streams), so every rules list played on one seed meets the same
// attacks (common random numbers: a paired comparison's attacks are common to both lists).
//
// The schedule is fed one action at a time (advance.ts enemyAct schedules the next when one acts, `seq`), so the rule
// driver's scheduled list holds one attack and one charge, not a fight's hundred.

import type { Element } from "../attributes.ts";
import type { EnemyAttacks, EnemyData } from "../model.ts";
import { FPS } from "../units.ts";
import { engineReading } from "../assumptions.ts";
import type { PendingEnemyAction, TimelineContext } from "./state.ts";

/** An enemy without an attack skill in the data: one hit this many frames into its skill (the median lead of Rhodagn's). */
export const FALLBACK_LEAD_FRAMES = 75;

/** One typical action, on the enemy's clock as if nothing held it (stops shift what's still to come: schedule.ts). */
export interface TypicalAction {
  readonly frame: number;
  readonly act: "attack" | "charge";
  readonly element: Element;
  /** An attack: frames from its skill's start (its wind-up, which a player sees: the rules' `attack` cue). */
  readonly lead: number;
  /**
   * An attack: where a player who knows the enemy's rhythm expects it, less its frame (the rules' `rhythm` cue): once
   * its skill has started, its own frame (the skill's timeline is fixed data); before, the previous skill's last hit
   * plus the mean gap plus its lead (the gap's draw isn't known).
   */
  readonly expectedOffset: number;
}

/** A uniform value in [0, 1) from integer parts (a 32-bit mix, as policy.ts keyedUniform). */
export function keyedUnit(...parts: readonly number[]): number {
  let h = 0x2545f491;
  for (const p of parts) {
    h = Math.imul(h ^ (p >>> 0), 0x9e3779b1) >>> 0;
    h ^= h >>> 15;
    h = Math.imul(h, 0x85ebca77) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae3d) >>> 0;
    h ^= h >>> 16;
  }
  return (h >>> 0) / 4294967296;
}

/** A lognormal draw of mean `mean` and coefficient of variation `cv` from two uniforms (Box–Muller). */
export function lognormalDraw(mean: number, cv: number, u1: number, u2: number): number {
  if (!(cv > 0)) return mean;
  const s2 = Math.log(1 + cv * cv);
  const z = Math.sqrt(-2 * Math.log(Math.max(1e-12, u1))) * Math.cos(2 * Math.PI * u2);
  return Math.exp(Math.log(mean) - s2 / 2 + Math.sqrt(s2) * z);
}

const SALT_ATTACK = 0x61747461;
const SALT_CHARGE = 0x63686172;

/** The typical attacks over a fight of `frames` frames, for `seed` (TypicalAction; frame order). */
export function typicalAttacks(attacks: EnemyAttacks, seed: number, frames: number): TypicalAction[] {
  const skills = attacks.skills.length ? attacks.skills : [{ skill: "fallback", hits: [{ frame: FALLBACK_LEAD_FRAMES, element: "physical" as Element }] }];
  const out: TypicalAction[] = [];
  const gapMean = attacks.gapSeconds * FPS;
  let k = 0;
  const u = () => keyedUnit(seed, SALT_ATTACK, k++);
  let start = Math.round(lognormalDraw(attacks.firstSeconds * FPS, 0.5, u(), u()));
  let expectedStart = attacks.firstSeconds * FPS;
  while (start <= frames) {
    const skill = skills[Math.min(skills.length - 1, Math.floor(u() * skills.length))] as (typeof skills)[number];
    for (const h of skill.hits) {
      const frame = start + h.frame;
      if (frame > frames) break;
      out.push({ frame, act: "attack", element: h.element, lead: h.frame, expectedOffset: Math.round(expectedStart - start) });
    }
    const last = start + (skill.hits.at(-1)?.frame ?? 0);
    expectedStart = last + gapMean;
    start = last + Math.max(1, Math.round(lognormalDraw(gapMean, attacks.gapCv, u(), u())));
  }
  return out;
}

/** The typical charges over a fight (TypicalAction; frame order). */
export function typicalCharges(attacks: EnemyAttacks, seed: number, frames: number): TypicalAction[] {
  const out: TypicalAction[] = [];
  let k = 0;
  const u = () => keyedUnit(seed, SALT_CHARGE, k++);
  let t = Math.round(lognormalDraw(attacks.chargeFirstSeconds * FPS, attacks.chargeGapCv, u(), u()));
  while (t <= frames) {
    out.push({ frame: t, act: "charge", element: "physical", lead: 0, expectedOffset: 0 });
    t += Math.max(1, Math.round(lognormalDraw(attacks.chargeGapSeconds * FPS, attacks.chargeGapCv, u(), u())));
  }
  return out;
}

/** Per context: its typical actions by kind (built once; the scenario's seed and length and the enemy decide them). */
const typicalCache = new WeakMap<TimelineContext, Readonly<Record<"attack" | "charge", readonly TypicalAction[]>>>();

/** The scenario's typical actions by kind (an EnemyActionSpec `typical` of that kind; none: an empty list). */
export function typicalActionsOf(ctx: TimelineContext): Readonly<Record<"attack" | "charge", readonly TypicalAction[]>> {
  let kept = typicalCache.get(ctx);
  if (kept) return kept;
  // Engine assumption enemy-attacks, read only where the scenario asks for them (never in the log check): `none` leaves
  // them out.
  const asked = (ctx.scenario.enemyActions ?? []).filter((s) => s.typical);
  const specs = asked.length && engineReading(ctx.scenario, "enemy-attacks") === "none" ? [] : asked;
  const attacks = enemyAttacksOf(ctx.enemy);
  const seed = ctx.scenario.options.seed ?? 1;
  const frames = ctx.scenario.durationFrames;
  kept = {
    attack: specs.some((s) => s.kind === "attack") ? typicalAttacks(attacks, seed, frames) : [],
    charge: specs.some((s) => s.kind === "charge") ? typicalCharges(attacks, seed, frames) : [],
  };
  typicalCache.set(ctx, kept);
  return kept;
}

/** The enemy's attacks (EnemyData.attacks), or a default where the data has none (an enemy built by a test). */
export function enemyAttacksOf(enemy: EnemyData): EnemyAttacks {
  return (
    enemy.attacks ?? {
      skills: [],
      firstSeconds: 2,
      gapSeconds: 8.5,
      gapCv: 0.5,
      chargeFirstSeconds: 6,
      chargeGapSeconds: 75,
      chargeGapCv: 0.35,
      target: "team",
      evidence: "no EnemyData.attacks: packages/data enemyAttacks.ts DEFAULT_ATTACK_RHYTHM's numbers",
    }
  );
}

/** The scheduled item of a typical action (`seq`: its index in its kind's list, for the next: nextTypical). */
export function typicalItem(ctx: TimelineContext, a: TypicalAction, seq: number, frame = a.frame): PendingEnemyAction {
  const target = a.act === "attack" ? (enemyAttacksOf(ctx.enemy).target === "team" ? "team" : "controlled") : "controlled";
  return { kind: "enemyAction", frame, clock: "enemy", act: a.act, target, element: a.element, typical: { seq, lead: a.lead, expectedOffset: a.expectedOffset } };
}

/** The first typical action of each kind the scenario asks for (drivers.ts init). */
export function firstTypicalItems(ctx: TimelineContext): PendingEnemyAction[] {
  const t = typicalActionsOf(ctx);
  return (["attack", "charge"] as const).flatMap((k) => (t[k].length ? [typicalItem(ctx, t[k][0] as TypicalAction, 0)] : []));
}

/**
 * The typical action after `a` (advance.ts enemyAct, as `a` acts), at its frame on the enemy's clock: `a`'s own frame
 * (which the team's stops may have moved) plus the schedule's frames between them. None after the last.
 */
export function nextTypical(ctx: TimelineContext, a: PendingEnemyAction): PendingEnemyAction | null {
  if (!a.typical || (a.act !== "attack" && a.act !== "charge")) return null;
  const list = typicalActionsOf(ctx)[a.act];
  const cur = list[a.typical.seq];
  const next = list[a.typical.seq + 1];
  if (!cur || !next) return null;
  return typicalItem(ctx, next, a.typical.seq + 1, a.frame + (next.frame - cur.frame));
}
