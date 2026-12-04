// The placement's twin rules (round 35, the round-37-several-targets report point 1): whether a logged hit is the
// running cast's last landing again on another target (a twin: PlacedHit.sameAs) rather than its next slot or a new
// cast's. Each rule is a named list of conditions (TWIN_RULES, one exported rule each), so logcasts.ts placeWith asks
// twinRule for its decision and `zmdlogs casts --choices` prints, for a hit no rule took, each rule within reach of it
// and the conditions that failed (twinMiss, PlacedHit.twinMiss). Moved from placeWith's local consts (used, byValue,
// killTwin, byTime, batch, later, usedNext, finalAgain, delayedAgain) and logcasts.ts's value helpers; a new twin rule
// goes here, a rule and its conditions in one hunk (`split:<name>`).
//
// This module reads logcasts.ts's worldMs and constants (a cycle the loader takes: only function bodies read them,
// never a top-level statement here).

import { FPS, type KitHit } from "@efsim/engine";
import type { LogHit } from "./zmdlogs.ts";
import { CAST_SLACK_MS, ON_TIME_MS, worldMs, type LoggedCast, type PlacedHit, type PlacedTwin, type Slot, type TimeStop } from "./logcasts.ts";

/** The running cast of a key as the twin rules read it (placeWith's `current` entry). */
export interface TwinCast {
  readonly cast: LoggedCast;
  /** Its last logged landing of the key. */
  readonly last: LogHit;
  /** That landing's slot. */
  readonly index: number;
  readonly slots: readonly Slot[] | null;
  /** Its landings of the key all known in number (exactSlots). */
  readonly exact: boolean;
  readonly scales: ReadonlyMap<KitHit, number>;
  readonly ranges: ReadonlyMap<KitHit, readonly number[]>;
}

/** A hit's place in its batch (placeWith's twinInBatch: targets.ts batchTargets over the key's alike hits at its ms). */
export interface BatchPlace {
  readonly twin: boolean;
  readonly targets: number;
  readonly size: number;
  readonly by: string;
}

/** What the twin rules read of a logged hit `h` and its key's running cast `cur` (placeWith's locals). */
export interface TwinContext {
  readonly h: LogHit;
  readonly cur: TwinCast;
  /** The fight is read per target (targets.ts readsTargets). */
  readonly several: boolean;
  /** The operator's crit factor (1 + crit damage). */
  readonly critFactor: number;
  readonly stops: readonly TimeStop[];
  /** This pass's placed hits so far. */
  readonly placed: ReadonlyMap<LogHit, PlacedHit>;
  /** A cast of the operator's placed since the running cast started (placeWith's `since` over the opened casts). */
  readonly newerCast: () => boolean;
  /** The log's cast events of the running cast's skill (placeWith's eventsOf; ms). */
  readonly castEvents: () => readonly number[];
  /**
   * The hit's place in its batch (twinInBatch). It records the batch's targets on the running cast when first asked,
   * so the batch rule asks it only once every condition before it holds (as placeWith did), memoized by the caller.
   */
  readonly inBatch: () => BatchPlace;
}

/** The rules that already held, by id, for a later rule's "not that rule" condition. */
export type Held = Readonly<Partial<Record<TwinRuleId, boolean>>>;

/**
 * One condition of a twin rule: its words (`zmdlogs casts --choices` prints the failed ones) and its test. `reach`: a
 * condition on the hit's time against the running cast's last landing, or on what the rule is about (the cast used up
 * or not, two kills), so a rule is within reach of a hit, and a miss names it, only where its reach conditions hold
 * (every hit within a second of its key's last would otherwise list the used-up rules). `last`: asked only once every
 * condition before it holds (the batch rule's batch, which records on the running cast).
 */
export interface TwinCondition {
  readonly name: string;
  readonly reach?: true;
  readonly last?: true;
  readonly test: (x: TwinContext, held: Held) => boolean;
}

export type TwinRuleId = "used" | "sameValue" | "valuePerTarget" | "killTwin" | "byTime" | "batch" | "later" | "killLater" | "usedNext" | "finalAgain" | "delayedAgain";

/** A twin rule: its id (placeWith's former local), whether it applies only in a fight read per target, its conditions. */
export interface TwinRule {
  readonly id: TwinRuleId;
  readonly several: boolean;
  readonly conditions: readonly TwinCondition[];
}

/** A cast whose landings of the key are all known (exactSlots) and all logged already: another is a new cast, however soon. */
export function usedUp(cur: Pick<TwinCast, "exact" | "slots" | "index">): boolean {
  return cur.exact && cur.slots !== null && cur.index + 1 >= cur.slots.length;
}

/** How much later than the current slot's frame the running cast's next slot is due (ms; 0 without either). */
export function timeDue(cur: Pick<TwinCast, "slots" | "index">): number {
  const here = cur.slots?.[cur.index];
  const next = cur.slots?.[cur.index + 1];
  return here && next ? msOf(next.frame - here.frame) : 0;
}

const msOf = (frames: number) => (frames * 1000) / FPS;

// The conditions several rules share.
const atItsMs: TwinCondition = { name: "at its last landing's ms", reach: true, test: ({ h, cur }) => h.t === cur.last.t };
const used: TwinCondition = { name: "the cast used up (exactSlots, all logged)", reach: true, test: ({ cur }) => usedUp(cur) };
const notUsed: TwinCondition = { name: "the cast not used up", reach: true, test: ({ cur }) => !usedUp(cur) };
const notNextCast: TwinCondition = { name: "its value not a next cast's first's (nextByValue)", test: ({ cur, h }) => !nextByValue(cur, h) };
const alike: TwinCondition = { name: "alike in value (alikeValue)", test: ({ h, cur, critFactor }) => alikeValue(h, cur.last, critFactor) };
const notByValue: TwinCondition = { name: "not a value twin (sameValue, valuePerTarget)", test: (_x, held) => !held.sameValue && !held.valuePerTarget };
const withinFlush: TwinCondition = { name: "after its last landing within a flush (TWIN_LATER_MS)", reach: true, test: ({ h, cur }) => h.t > cur.last.t && h.t - cur.last.t <= TWIN_LATER_MS };
const withinSlack: TwinCondition = { name: "after its last landing within CAST_SLACK_MS of world time", reach: true, test: ({ h, cur, stops }) => h.t > cur.last.t && worldMs(cur.last.t, h.t, stops) <= CAST_SLACK_MS };
const noNewerCast: TwinCondition = { name: "no newer cast of its operator's", test: ({ newerCast }) => !newerCast() };
const slotHits = (cur: TwinCast) => cur.slots?.[cur.index]?.hits ?? [];

/** The value of a kill before its cap (LogHit.uncapped above the value), else null. */
const uncappedOf = (x: LogHit) => (x.uncapped !== undefined && x.uncapped !== null && x.uncapped > x.value ? x.uncapped : null);

/** Each slot's count of the cast's placed landings, by key and slot (the delayed rule). */
function perSlot(placed: ReadonlyMap<LogHit, PlacedHit>, c: LoggedCast): Map<string, number> {
  const n = new Map<string, number>();
  for (const [x, p] of placed) if (p.cast === c) n.set(`${x.event}|${p.index}`, (n.get(`${x.event}|${p.index}`) ?? 0) + 1);
  return n;
}

/**
 * `used`: the cast's landings of its key all logged (usedUp), another at its last one's ms is that landing on a
 * second enemy (9c6e97486a9d: two targets, two hits per Typhoeus shot, were two shots each, which ended her hovers
 * early). Not one whose value, both of known crit, is a next cast's first landing's and not the same landing's
 * (nextByValue): 9a8097fcf351 34.94 s, Si's 25.00 s combo's final, 349,888, and her 32.51 s combo's first slash,
 * 28,396; taken for the final on a second enemy, the slash's cast lost it.
 */
export const usedRule: TwinRule = { id: "used", several: false, conditions: [used, atItsMs, notNextCast] };

/**
 * `sameValue`: one at its last one's ms whose value is that landing's and not the next slot's (sameByValue: 9c6e's
 * Liino combo at 47.72 s, hit 1 on both enemies, 6368 and 6035, took the second for hit 2 and her 48.49 s hit 2 for a
 * new combo's hit 1; 40d9a3c1da37's Si combo slashes, which the log batches at one ms, are alike in value, undecided).
 */
export const sameValueRule: TwinRule = { id: "sameValue", several: false, conditions: [atItsMs, { name: "the slot's value again, not the next slot's (sameByValue)", test: ({ cur, h }) => sameByValue(cur, h) }] };

/**
 * `valuePerTarget`: in a fight read per target, a slot's multipliers over event counts (nominalScales' ranges: Si's
 * combo final) tell a twin from the next slot too: the next slot's differ (nextDiffers) and the hit is alike in value.
 */
export const valuePerTargetRule: TwinRule = { id: "valuePerTarget", several: true, conditions: [atItsMs, { name: "the next slot's multiplier differs (nextDiffers)", test: ({ cur }) => nextDiffers(cur) }, alike] };

/**
 * `killTwin`: two kills of one key within a flush (TWIN_LATER_MS), of one value before the caps (at one known crit, or
 * the crit the operator's crit factor above the other): a target dies once, so they are two targets, and one value is
 * one landing's (63398339803e 11.31 s: Si's combo final, 121,248 on two slugs, capped at 117,149 and 98,788, the first
 * had taken a slash's slot; 9c6e97486a9d 95.58 / 95.60 s: Typhoeus's burst, 89,124 and its crit 133,686 on two
 * Wanderers, the second a landing of its own the replay didn't land). split:kill-twins
 */
export const killTwinRule: TwinRule = {
  id: "killTwin",
  several: true,
  conditions: [
    notByValue,
    { name: "at or after its last landing within a flush (TWIN_LATER_MS)", reach: true, test: ({ h, cur }) => h.t >= cur.last.t && h.t - cur.last.t <= TWIN_LATER_MS },
    { name: "both kills (uncapped above the value)", reach: true, test: ({ h, cur }) => uncappedOf(h) !== null && uncappedOf(cur.last) !== null },
    { name: "both crits known", test: ({ h, cur }) => h.crit !== null && cur.last.crit !== null },
    {
      name: "one value before the caps (at one crit, or the other by the crit factor)",
      test: ({ h, cur, critFactor }) => {
        const [ku, kl] = [uncappedOf(h), uncappedOf(cur.last)];
        if (ku === null || kl === null) return false;
        return h.crit === cur.last.crit ? Math.abs(ku - kl) <= Math.max(1, 0.002 * Math.max(ku, kl)) : Math.abs(Math.log((h.crit ? ku / kl : kl / ku) / critFactor)) <= Math.log(1.02);
      },
    },
  ],
};

/**
 * `byTime`: where the next slot is due later than the slot's landing by more than ON_TIME_MS (the log flushes its hits
 * about every 100 ms and at a stop's end: castassembly.ts batchOrder) and no stop, the operator's own included, holds
 * the world in the ON_TIME_MS before the ms (a stop ending there could have batched both landings at it): at the last
 * landing's ms it is that landing on another target, alike in value (f57452bc1f02 16.98 s: Mi Fu's Trail and Mangle on
 * two slugs, its flurries at frames 3 and 10 alike in value, 5181 twice at 16.98 s and twice at 17.27 s; the batch rule
 * read the first two as one slug's two flurries, the 17.27 s pair as the mangle and its twin, and the 17.75 s mangles
 * opened a second cast: 50 SP spent twice). Of any value where the next slot is the same kit hit again (a series: a
 * field's ticks), whose value can't tell the next slot from a twin, so the time alone does, and two targets' states may
 * differ by more than SAME_VALUE_TOLERANCE (9c6e97486a9d 54.63 / 54.95 s: Typhoeus's Barrage Array's first two ticks
 * on two Wanderers, 554 and 785, read as four slots: the array's 18 ticks ran out two early and its last two opened a
 * combo 9.9 s before its cooldown, whose Sign conversion gave an arrow the game hadn't). split:series-twins
 */
export const byTimeRule: TwinRule = {
  id: "byTime",
  several: true,
  conditions: [
    notUsed,
    notByValue,
    atItsMs,
    { name: "the next slot due later than ON_TIME_MS", test: ({ cur }) => timeDue(cur) > ON_TIME_MS },
    { name: "no stop in the ON_TIME_MS before", test: ({ h, stops }) => ON_TIME_MS - worldMs(h.t - ON_TIME_MS, h.t, stops) < 1 },
    {
      name: "alike in value, or the next slot the same kit hit (a series)",
      test: ({ h, cur, critFactor }) => {
        const here = cur.slots?.[cur.index];
        const next = cur.slots?.[cur.index + 1];
        return alikeValue(h, cur.last, critFactor) || (here !== undefined && next !== undefined && next.hits.every((k) => here.hits.includes(k)));
      },
    },
  ],
};

/**
 * `batch`: in a fight read per target, where value can't tell a twin from the next slot (its multiplier alike: Si's
 * combo slashes), the batch's targets do (twinInBatch: 7b54 15.60 s, 2 slashes × 4 slugs took eight of the ten slash
 * slots, the final's slot two slugs' slashes, and a second combo was opened for the rest).
 */
export const batchRule: TwinRule = {
  id: "batch",
  several: true,
  conditions: [
    notUsed,
    notByValue,
    { name: "not a time twin (byTime)", test: (_x, held) => !held.byTime },
    atItsMs,
    { name: "the next slot's multiplier not known to differ (nextDiffers)", test: ({ cur }) => !nextDiffers(cur) },
    { name: "a twin's place in its batch (twinInBatch)", last: true, test: ({ inBatch }) => inBatch().twin },
  ],
};

/**
 * `later`: a used-up combo's landing a flush after its last is its last landing on another target (7b54 16.48 s: the
 * final on a third slug, 125 ms after two slugs' finals, opened a combo the log has no event for). Combos only: the log
 * has an event for each, and a basic attack's, a battle skill's or a trigger's next landing a flush later is a new
 * cast's (9c6e: Typhoeus's shots and arrows, Ardelia's attack 3, Liino's ultimate beats, taken for twins: with the
 * batch rule on landing-long batches, plain 314 → 312, mismatch 33 → 44).
 */
export const laterRule: TwinRule = {
  id: "later",
  several: true,
  conditions: [
    used,
    { name: "a combo", test: ({ cur }) => cur.cast.kind === "combo" },
    withinFlush,
    notNextCast,
    alike,
    { name: "no cast event of its skill between", test: ({ h, cur, castEvents }) => !castEvents().some((t) => t > cur.last.t && t <= h.t) },
  ],
};

/**
 * `killLater`: a used-up cast's landing a flush after its last, that last landing a kill, and its value nearer that
 * landing's than a next cast's first landing's (by the slots' multipliers: nearerLast): the landing reached a second
 * target, logged after the kill on the first (f57452bc1f02 31.64 / 31.75 s: Mi Fu's attack 3 Final hit killing a
 * Staggered slug, 8,326 uncapped, then 6,405 on the stage's next slug, unstaggered, ×1/1.30; the ×0.34 first hit of a
 * new attack 3 would read 3,156: taken for one, the cast opened its later hits replay-only). The `later` rule's
 * combos-only guard is about a basic attack's next cast a flush later (9c6e); a kill ends the first target, so the
 * flush is the log's, not a new cast's. split:kill-later
 */
export const killLaterRule: TwinRule = {
  id: "killLater",
  several: true,
  conditions: [
    used,
    { name: "its last landing a kill (uncapped above the value)", reach: true, test: ({ cur }) => uncappedOf(cur.last) !== null },
    withinFlush,
    notNextCast,
    { name: "its value nearer its last landing's than a next cast's first's (nearerLast)", test: ({ cur, h }) => nearerLast(cur, h) },
  ],
};

/**
 * `usedNext`: a used-up cast's landing one ms after its last is at its ms in such a fight: the log splits a batch
 * across two ms (9c6e97486a9d 31.088 / 31.089 s: Typhoeus's burst on both Wanderers, the second a landing the replay
 * didn't land). split:kill-twins
 */
export const usedNextRule: TwinRule = { id: "usedNext", several: true, conditions: [used, { name: "one ms after its last landing", reach: true, test: ({ h, cur }) => h.t === cur.last.t + 1 }, notNextCast] };

/**
 * `finalAgain`: a used-up basic cast's Final Strike landing again, alike in value, before any other cast of its
 * operator: a Final Strike ends its chain, so a second one needs the chain's earlier steps first; it is the same strike
 * reaching a second target, a projectile's later (e2dbb1c97dd6 11.86 / 12.25 s: Typhoeus's Power Shot on both Heavy
 * Rams, its bursts on both at 12.56 s; aff7aade2f4a 23.13 / 23.19 s, the second killing its target, one burst; each
 * opened a second floating_attack5, whose burst landed replay-only). split:final-twins
 */
export const finalAgainRule: TwinRule = {
  id: "finalAgain",
  several: true,
  conditions: [
    used,
    { name: "a basic cast", test: ({ cur }) => cur.cast.kind === "basic" },
    withinSlack,
    { name: "its slot a Final Strike of the key", test: ({ h, cur }) => slotHits(cur).some((x) => x.finalStrike && x.events.includes(h.event)) },
    noNewerCast,
    alike,
  ],
};

/**
 * `delayedAgain`: a used-up cast's delayed landing (a timer its hit starts on each target it reaches: KitHit.enemyDelay,
 * the Power Shot's Nature burst) logged again before any other cast of its operator, while an earlier landing of the
 * cast was logged on more targets than this slot so far: each target runs its own timer, so the landing comes once per
 * target, not always at one ms, each at its own target's value (e2dbb1c97dd6 32.60 / 32.73 s: the 32.33 s Power Shot
 * on both Heavy Rams, its burst killing one at 33,381 of 110,432 uncapped and 167,325 on the other 0.13 s later, a
 * landing the replay didn't land, 10.1% of the fight). split:delayed-twins
 */
export const delayedAgainRule: TwinRule = {
  id: "delayedAgain",
  several: true,
  conditions: [
    used,
    withinSlack,
    { name: "its slot a delayed hit of the key (enemyDelay)", test: ({ h, cur }) => slotHits(cur).some((x) => x.enemyDelay !== undefined && x.events.includes(h.event)) },
    noNewerCast,
    {
      name: "fewer landings of its slot than another slot's",
      test: ({ h, cur, placed }) => {
        const n = perSlot(placed, cur.cast);
        return (n.get(`${h.event}|${cur.index}`) ?? 0) < Math.max(0, ...n.values());
      },
    },
  ],
};

/** The twin rules in placeWith's order of evaluation (a later rule's "not a value twin" reads the ones before it). */
export const TWIN_RULES: readonly TwinRule[] = [usedRule, sameValueRule, valuePerTargetRule, killTwinRule, byTimeRule, batchRule, laterRule, killLaterRule, usedNextRule, finalAgainRule, delayedAgainRule];

/** Whether a rule holds for a hit (its conditions in order, each asked only while the ones before hold). */
export function twinHolds(rule: TwinRule, x: TwinContext, held: Held = {}): boolean {
  return (!rule.several || x.several) && rule.conditions.every((c) => c.test(x, held));
}

/**
 * The twin decision for a logged hit against its key's running cast: the record of the rule that took it (PlacedTwin),
 * or null. Every rule is asked, in TWIN_RULES' order (the batch rule's batch records on the running cast whenever its
 * other conditions hold, as placeWith's eager consts did), and `held` says which held.
 */
export function twinRule(x: TwinContext): { readonly twin: PlacedTwin | null; readonly held: Held } {
  const held: Partial<Record<TwinRuleId, boolean>> = {};
  for (const r of TWIN_RULES) held[r.id] = twinHolds(r, x, held);
  const byValue = held.sameValue === true || held.valuePerTarget === true;
  const taken = held.used || byValue || held.usedNext || held.killTwin || held.byTime || held.batch || held.later || held.killLater || held.finalAgain || held.delayedAgain;
  if (!taken) return { twin: null, held };
  const b = held.batch ? x.inBatch() : null;
  const twin: PlacedTwin = (byValue || held.killTwin) && !held.usedNext ? { rule: "value" } : held.byTime ? { rule: "time", due: timeDue(x.cur) } : b ? { rule: "batch", targets: b.targets, batch: b.size, by: b.by } : held.later || held.killLater || held.finalAgain || held.delayedAgain ? { rule: "later" } : { rule: "used" };
  return { twin, held };
}

/**
 * A logged hit no twin rule took, against its key's running cast's last landing (`last`, ms): each rule within reach of
 * it (its reach conditions hold; in a fight not read per target, only the rules that apply there) and the conditions
 * that failed, by name ("not asked": a `last` condition after a failed one). `zmdlogs casts --choices` prints it.
 */
export interface TwinMiss {
  readonly last: number;
  readonly rules: readonly { readonly rule: TwinRuleId; readonly failed: readonly string[] }[];
}

/** The miss record of a hit twinRule left (`held` its answer), or null where no rule is within reach. */
export function twinMiss(x: TwinContext, held: Held): TwinMiss | null {
  const rules: { rule: TwinRuleId; failed: string[] }[] = [];
  for (const r of TWIN_RULES) {
    if ((r.several && !x.several) || !r.conditions.filter((c) => c.reach).every((c) => c.test(x, held))) continue;
    const failed: string[] = [];
    for (const c of r.conditions) {
      if (c.reach) continue;
      if (c.last && failed.length) failed.push(`${c.name}: not asked`);
      else if (!c.test(x, held)) failed.push(c.name);
    }
    rules.push({ rule: r.id, failed });
  }
  return rules.length ? { last: x.cur.last.t, rules } : null;
}

/**
 * Whether a landing logged at its cast's last landing's ms is that landing on a second enemy by its value (placeWith):
 * within SAME_VALUE_TOLERANCE of the last one's, and not within it of what the next slot's multiplier would make it
 * (nominalScale); crits and hits of unknown crit aside, and where a slot's multiplier is unknown, undecided (false).
 */
export function sameByValue(cur: { readonly last: LogHit; readonly index: number; readonly slots: readonly Slot[] | null; readonly scales: ReadonlyMap<KitHit, number> }, h: LogHit): boolean {
  const here = cur.slots?.[cur.index];
  const next = cur.slots?.[cur.index + 1];
  if (h.t !== cur.last.t || h.crit !== false || cur.last.crit !== false || !here || !next) return false;
  const a = here.hits.map((k) => cur.scales.get(k));
  const b = next.hits.map((k) => cur.scales.get(k));
  if ([...a, ...b].some((m) => m === undefined)) return false;
  const r = Math.log((h.uncapped ?? h.value) / (cur.last.uncapped ?? cur.last.value));
  const tolerance = Math.log(SAME_VALUE_TOLERANCE);
  if (!Number.isFinite(r) || Math.abs(r) > tolerance) return false;
  return !(b as number[]).some((y) => (a as number[]).some((x) => Math.abs(r - Math.log(y / x)) <= tolerance));
}

/**
 * A landing `h` at a used-up cast's last landing's ms whose value is a next cast's first landing's, not that landing's
 * again: both non-crits, the key's slot 0 and the last landing's slot differing in multiplier by more than
 * SAME_VALUE_TOLERANCE, and the two values in that ratio (within it), not alike (9a8097fcf351 34.94 s: Si's final and
 * her next combo's first slash, ×12 apart as their multipliers). Two enemies' values of one landing differ by their
 * debuffs, not by the slots' multipliers: 9c6e97486a9d's two targets, read by value alone (2026-11-27), lost 36 plain.
 */
export function nextByValue(cur: { readonly last: LogHit; readonly index: number; readonly slots: readonly Slot[] | null; readonly scales: ReadonlyMap<KitHit, number>; readonly ranges: ReadonlyMap<KitHit, readonly number[]> }, h: LogHit): boolean {
  const here = cur.slots?.[cur.index];
  const head = cur.slots?.[0];
  if (h.crit !== false || cur.last.crit !== false || !here || !head || cur.index === 0) return false;
  // Each hit's multipliers: its one nominal scale, else those of its value expression over event counts (nominalScales).
  const of = (k: KitHit) => {
    const one = cur.scales.get(k);
    return one !== undefined ? [one] : cur.ranges.get(k);
  };
  const a = here.hits.map(of);
  const b = head.hits.map(of);
  if ([...a, ...b].some((m) => m === undefined)) return false;
  const r = Math.log((h.uncapped ?? h.value) / (cur.last.uncapped ?? cur.last.value));
  const tolerance = Math.log(SAME_VALUE_TOLERANCE);
  if (!Number.isFinite(r) || Math.abs(r) <= tolerance) return false;
  const [xs, ys] = [(a as (readonly number[])[]).flat(), (b as (readonly number[])[]).flat()];
  return ys.some((y) => xs.some((x) => Math.abs(Math.log(y / x)) > tolerance && Math.abs(r - Math.log(y / x)) <= tolerance));
}

/**
 * Whether a landing's value is nearer its cast's last landing's (uncapped) than what a next cast's first landing would
 * make it (the last's value × slot 0's multiplier over the last slot's, nominalScale or its ranges): both non-crits,
 * every multiplier known, the slots' multipliers differing (else the value can't tell them apart: false).
 */
export function nearerLast(cur: { readonly last: LogHit; readonly index: number; readonly slots: readonly Slot[] | null; readonly scales: ReadonlyMap<KitHit, number>; readonly ranges: ReadonlyMap<KitHit, readonly number[]> }, h: LogHit): boolean {
  const here = cur.slots?.[cur.index];
  const head = cur.slots?.[0];
  if (h.crit !== false || cur.last.crit !== false || !here || !head || cur.index === 0) return false;
  const of = (k: KitHit) => {
    const one = cur.scales.get(k);
    return one !== undefined ? [one] : cur.ranges.get(k);
  };
  const a = here.hits.map(of);
  const b = head.hits.map(of);
  if ([...a, ...b].some((m) => m === undefined)) return false;
  const [xs, ys] = [(a as (readonly number[])[]).flat(), (b as (readonly number[])[]).flat()];
  const r = Math.log((h.uncapped ?? h.value) / (cur.last.uncapped ?? cur.last.value));
  if (!Number.isFinite(r)) return false;
  const toNext = Math.min(...ys.flatMap((y) => xs.map((x) => Math.abs(r - Math.log(y / x)))));
  const apart = Math.min(...ys.flatMap((y) => xs.map((x) => Math.abs(Math.log(y / x)))));
  return apart > Math.log(SAME_VALUE_TOLERANCE) && Math.abs(r) < toNext;
}

/** How close (×, either way) a second enemy's landing's value is to the first's (sameByValue): the enemies' own debuffs differ a little (9c6e ×0.95). */
const SAME_VALUE_TOLERANCE = 1.25;

/** How long after a used-up cast's last landing its landing on another target may be logged (placeWith's `later`: one log flush, about 100 ms; 7b54 16.48 s, 125 ms). */
export const TWIN_LATER_MS = 150;

/**
 * Whether the cast's next slot's multipliers (its nominal scale, else those of its value expression over event counts,
 * as nextByValue reads them) are all known and none within SAME_VALUE_TOLERANCE of the current slot's: a hit's value
 * then tells a twin from the next slot, and placeWith's batch rule doesn't apply.
 */
export function nextDiffers(cur: { readonly index: number; readonly slots: readonly Slot[] | null; readonly scales: ReadonlyMap<KitHit, number>; readonly ranges: ReadonlyMap<KitHit, readonly number[]> }): boolean {
  const here = cur.slots?.[cur.index];
  const next = cur.slots?.[cur.index + 1];
  if (!here || !next) return false;
  const of = (k: KitHit) => {
    const one = cur.scales.get(k);
    return one !== undefined ? [one] : cur.ranges.get(k);
  };
  const a = here.hits.map(of);
  const b = next.hits.map(of);
  if ([...a, ...b].some((m) => m === undefined)) return false;
  const tolerance = Math.log(SAME_VALUE_TOLERANCE);
  const [xs, ys] = [(a as (readonly number[])[]).flat(), (b as (readonly number[])[]).flat()];
  return !ys.some((y) => xs.some((x) => Math.abs(Math.log(y / x)) <= tolerance));
}

/** A logged hit's value with its crit taken out: one reading, or two for a hit of unknown crit (a crit's and a non-crit's). */
export function critFree(h: LogHit, critFactor: number): number[] {
  const v = h.uncapped ?? h.value;
  return h.crit === true ? [v / critFactor] : h.crit === false ? [v] : [v, v / critFactor];
}

/** Whether two logged hits' values are within SAME_VALUE_TOLERANCE of each other with their crits taken out (a hit of unknown crit either way). */
export function alikeValue(a: LogHit, b: LogHit, critFactor: number): boolean {
  const tolerance = Math.log(SAME_VALUE_TOLERANCE);
  return critFree(a, critFactor).some((x) => critFree(b, critFactor).some((y) => x > 0 && y > 0 && Math.abs(Math.log(x / y)) <= tolerance));
}
