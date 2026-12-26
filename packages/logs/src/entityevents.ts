// A cast event the log records for an ability entity, not a press (round 27, Purrchena's second events). The game's
// SpawnAbilityEntity with inheritSourceSkillCastId (Purrchena's combo_skill_gene → giftbox, her Prezzies → the black
// hole) gives the entity's skill its source skill's cast: the log then records the entity's start as a second cast event
// of the source skill, at the ms of the entity's first landing, when that comes 3 s or more after the press (every
// Purrchena log: combos' first giftbox landings at +3.23 to +9.30 s have one, at +1.76 to +2.40 s none; the Prezzies'
// first black hole at +3.01 to +3.72 s has one, at +0.43 to +2.88 s none; her Ambassador's projectile hit, which is no
// entity's, never: 04d4 290.33 s, +4.37 s), as the log groups a cast's later landings under a new event (an ultimate's
// repeated events). Read by the cast assembly (castassembly.ts withLoggedCasts: not made), the replay view's event fates
// (loggedCastFates `entity`) and the chance outcomes' presses (choices.ts); the placement's stops from unplaced events
// (logcasts.ts unplacedCastStops) already leave out an event within its skill's duration.

import { allActions, computeStats, effectiveKit, FPS, type GameData } from "@efsim/engine";
import type { LogCast, LogFixture } from "./zmdlogs.ts";
import { cooldownMs } from "./logcasts.ts";
import { fixtureData } from "./fixturedata.ts";

/** How near its entity's first landing a cast event is logged (entityEvent): within a frame (at the same ms in every case). */
const ENTITY_EVENT_MS = 1000 / FPS;

/**
 * Whether a logged cast event of skill S is an ability entity's start (above), not a press: a detached kit trigger of
 * S (KitTrigger.skill S, with a `launch`: the entity's or its projectile's landings) has a hit keyed as an event the
 * operator has a logged hit of at the event's ms (within a frame), that key's first landing since the operator's
 * previous event of S, which came within S's cooldown. 99fb3c35fda2 40.09 s: Purrchena's combo event at her giftbox's first
 * Handicraft hit, 3.84 s after her 36.25 s press (cooldown 22–24 s); 46.54 s her ultimate's at the Prezzies' first black
 * hole, 3.01 s after 43.53 s; 04d401ad257e 51.47 s, 3.72 s after 47.75 s; multi-target 146d5ae8c480 82.91 s and 132.07
 * s the same. A tick of a kit buff logged as its skill's event (KitBuff.ticksLoggedAs: Arcane's Doubles Susceptibility)
 * is no detached trigger's landing: not one.
 */
export function entityEvent(data: GameData, fx: Pick<LogFixture, "casts" | "hits" | "team" | "provenance">, lc: LogCast): boolean {
  data = fixtureData(data, fx);
  return entityEventKind(data, fx, lc) !== null;
}

/**
 * Which kind of no-press event entityEvent found (the batch-6-mimino report point 4: `zmdlogs casts --fates` and the
 * replay's EVENT lines tell them apart): `{ kind: "swap", trigger }`, a slot swapped back at a cast trigger's frame
 * (KitTrigger.loggedCastEvent, the trigger's id), or `{ kind: "entity" }`, an ability entity's start; null for neither.
 */
export function entityEventKind(data: GameData, fx: Pick<LogFixture, "casts" | "hits" | "team" | "provenance">, lc: LogCast): { readonly kind: "swap"; readonly trigger: string } | { readonly kind: "entity" } | null {
  data = fixtureData(data, fx);
  const build = fx.team.find((b) => b.operator === lc.operator);
  const kit = build ? effectiveKit(data, build) : undefined;
  if (!build || !kit) return null;
  // A slot swapped back at a cast trigger's frame (KitTrigger.loggedCastEvent; batch 6, Mimino's Defender set off by her
  // combo: 2523, 4aa7 and 9238's `normal_skill` events at the ms of the combo's projhit01, 12 of 13 combos): the event at
  // a logged landing of the trigger's skill's hit at the trigger's delay is no press.
  for (const t of kit.triggers) {
    if (t.loggedCastEvent !== lc.skill || t.on.event !== "cast") continue;
    const on = t.on.skills ?? [];
    const keys = new Set(kit.skills.filter((s) => on.includes(s.skillId)).flatMap((s) => s.hits.filter((h) => h.frames?.includes(t.delay ?? 0)).flatMap((h) => h.events)));
    if (fx.hits.some((h) => h.operator === lc.operator && keys.has(h.event) && Math.abs(h.t - lc.t) <= ENTITY_EVENT_MS)) return { kind: "swap", trigger: t.id };
  }
  const events = new Set(
    kit.triggers
      .filter((t) => t.skill === lc.skill && t.launch !== undefined)
      .flatMap((t) => allActions(t.do).flatMap((a) => (a.kind === "hits" ? a.hits.flatMap((h) => h.events) : []))),
  );
  if (events.size === 0) return null;
  const prev = (fx.casts ?? []).filter((c) => c.operator === lc.operator && c.skill === lc.skill && c.t < lc.t).at(-1);
  if (!prev || lc.t - prev.t >= cooldownMs(data, build, computeStats(data, build), lc.skill)) return null;
  // Each key's first landing since that event: the entity's (the black hole's at 46.54 s), not the Ambassador's
  // projectile hit at 46.19 s, which logs no event.
  const first = new Map<string, number>();
  for (const h of fx.hits) if (h.operator === lc.operator && events.has(h.event) && h.t > prev.t && h.t < (first.get(h.event) ?? Infinity)) first.set(h.event, h.t);
  return [...first.values()].some((t) => Math.abs(t - lc.t) <= ENTITY_EVENT_MS) ? { kind: "entity" } : null;
}
