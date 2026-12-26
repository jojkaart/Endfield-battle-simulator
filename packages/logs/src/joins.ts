// The placement's join rules (round 42, the round-41-tangtang report point 2): whether a logged landing is its key's
// running cast's next landing (PlacedHit.joined) rather than a new cast's first. Each rule is a named list of
// conditions (JOIN_RULES, one exported rule each, the first that holds taking the landing), as the twin rules are
// (twins.ts TWIN_RULES): logcasts.ts placeWith's stage 3 asks joinRule for its decision, a landing that opened a cast
// records the channel rule's failed conditions (NotJoined.failed, every run) and, in a placement asked to explain
// (`zmdlogs casts --choices`), each other rule within its reach and the conditions that failed (NotJoined.rules).
// Moved from placeWith's one `if` (sameUltimate, cooling, ownUncuttable, seriesRest, the channel's window) and the
// ternary that worked its PlacedJoin `by` out again; a new join rule is an entry here, its conditions and its place
// in the order in one hunk (`split:<name>`), its negation of the rules before it the order itself.
//
// This module reads logcasts.ts's constants (a cycle the loader takes: only function bodies read them, never a
// top-level statement here).

import type { LogHit } from "./zmdlogs.ts";
import { CAST_SLACK_MS, type LoggedCast, type PlacedJoin, type Slot } from "./logcasts.ts";

/** The running cast of a key as the join rules read it (placeWith's `current` entry). */
export interface JoinCast {
  readonly cast: LoggedCast;
  /** Its landing's slot so far. */
  readonly index: number;
  readonly slots: readonly Slot[] | null;
  /** Its landings' span (ms from its first landing's slot to its last slot's). */
  readonly span: number;
  /** The skill's whole action from its first landing (ms). */
  readonly longest: number;
}

/**
 * What the join rules read of a logged landing `h` and its key's running cast `cur` (placeWith's locals, computed there
 * with their cases; the gate `cur` placed and not used up is placeWith's). The facts several rules or records share
 * are values; a rule's own, functions asked only when its conditions before them hold.
 */
export interface JoinContext {
  readonly h: LogHit;
  readonly cur: JoinCast;
  /** World ms from the cast's first landing, every stop held but its operator's own (placeWith's `elapsed`). */
  readonly elapsed: number;
  /** A newer cast of the operator's started, the landing neither at its next slot's frame nor on its way (or the key rekeyed). */
  readonly superseded: boolean;
  /** Kept on the cast against that newer one by its value (keptByValue). */
  readonly valueKept: boolean;
  /** A logged press of a skill of its kind since its first landing, its next slot a variant's. */
  readonly pressed: boolean;
  /** Past its channel's end (placeWith's pastChannel). */
  readonly pastChannel: boolean;
  /** Slots to come within the skill's whole action (placeWith's toCome; an entity's on its own clock). */
  readonly toCome: boolean;
  /** A world-clock channel's slots to come within its action on that clock (placeWith's worldToCome). */
  readonly worldToCome: boolean;
  /** A detached series' next slot within its gap from the last landing (placeWith's paced). */
  readonly paced: boolean;
  /** World ms from the cast's start to the landing, the other operators' stops held (the ultimate's action). */
  readonly fromStart: () => number;
  /** The combo's cooldown (comboCooldownMs: the data's at the build's level, the panel's combo scalar). */
  readonly comboCooldown: () => number;
  /** A logged combo press of the operator's after the cast's last landing, up to this one. */
  readonly comboPressedSince: () => boolean;
  /** A battle skill's uncuttable frames as ms (SkillTiming.exclusiveFrames), undefined for another kind or without them. */
  readonly uncuttable: number | undefined;
  /** World ms into the cast's action at the landing, every stop held, from its start less its first slot's frame. */
  readonly intoAction: () => number;
  /** Why it is no detached series' remainder (the check it failed, in words), or null: it is one (placeWith's remainder). */
  readonly remainder: () => string | null;
  /** The superseded condition's failed words (which newer cast, and why it wasn't kept). */
  readonly supersededWords: () => string;
  /** The channel's window condition's failed words (elapsed against span, to come, paced, with the numbers). */
  readonly windowWords: () => string;
}

/**
 * One condition of a join rule: its name and test, and the words of its failure where they carry the numbers (`failed`;
 * else its name). `reach`: on what the rule is about (the running cast's kind, a series), so a miss names a rule only
 * where its reach conditions hold (every landing that opened a cast would otherwise list the ultimate's rule).
 */
export interface JoinCondition {
  readonly name: string;
  readonly reach?: true;
  readonly test: (x: JoinContext) => boolean;
  readonly failed?: (x: JoinContext) => string;
}

export type JoinRuleId = "same ultimate" | "cooldown" | "cooling" | "own uncuttable" | "channel" | "remainder";

/** A join rule: its id (PlacedJoin.rule), the PlacedJoin `by` it records, its conditions. */
export interface JoinRule {
  readonly id: JoinRuleId;
  readonly by: (x: JoinContext) => PlacedJoin["by"];
  readonly conditions: readonly JoinCondition[];
}

/** A join's window as PlacedJoin `by` records it: within its landings' span, else slots to come, else its pace. */
const windowBy = (x: JoinContext): PlacedJoin["by"] => (x.elapsed <= x.cur.span + CAST_SLACK_MS ? "span" : x.toCome ? "to come" : "paced");

// The conditions several rules share.
const toCome: JoinCondition = { name: "slots to come within the skill's action (toCome)", test: (x) => x.toCome };
const notPressed: JoinCondition = { name: "no press of a skill of its kind since its first landing (pressed)", test: (x) => !x.pressed, failed: () => "pressed: a logged press of a skill of its kind since its first landing (its next slot a variant's)" };
const aCombo: JoinCondition = { name: "the running cast a combo", reach: true, test: (x) => x.cur.cast.kind === "combo" };
const comboCooling: readonly JoinCondition[] = [
  aCombo,
  toCome,
  notPressed,
  { name: "within its combo's cooldown from its start (comboCooldownMs)", test: (x) => x.h.t - x.cur.cast.start < x.comboCooldown() },
  { name: "no combo press of its operator's since its last landing", test: (x) => !x.comboPressedSince() },
];

/**
 * An ultimate isn't cast again within its own action: a landing of its key within the skill's duration is the same
 * cast's while it has landings to come, whatever the operator did since (5082ceaffad1: Ardelia's sheep, which fly at
 * random, so off their slots' frames, made three casts from 41880 to 45866 ms, around her combo's bomb;
 * af7b7f865906: five sheep, four casts, around her attack 3 at 59.7 s). split:same-ultimate
 */
export const sameUltimateRule: JoinRule = {
  id: "same ultimate",
  by: () => "same ultimate",
  conditions: [
    { name: "the running cast an ultimate", reach: true, test: (x) => x.cur.cast.kind === "ultimate" },
    { name: "slots to come (or none known)", test: (x) => x.cur.slots === null || x.cur.index + 1 < x.cur.slots.length },
    { name: "within the ultimate's action from its start (its longest + CAST_SLACK_MS)", test: (x) => x.fromStart() <= x.cur.longest + CAST_SLACK_MS },
  ],
};

/**
 * A combo isn't pressed again within its cooldown (comboCooldownMs: the data's at the build's level and the panel's
 * combo scalar, no kit trigger's cut counted): a landing of its key while the operator's last cast of it has landings
 * of the key to come is that cast's, whatever was placed since, unless the log has a combo press of the operator's
 * after that cast's last landing (4bfc6f3e84b8 44.55 s: Arclight's combo hits 2 and 3, logged 0.32 s apart, opened a
 * second combo 0.33 s after the first, its cooldown 2.57 s, once an attack 1 placed inside the combo's uncuttable
 * frames from a hit batched beside them had superseded it; d4fb 145.02 s: Lifeng's hit_2 the same after an attack 2).
 * Not past its last slot: a series that goes on there may be the next cast's (docs/tried/2026-11-28-cooling-series.diff:
 * 9a80's Si combo slashes 7.5 s after the one before, her cooldown cut by her own Proxy's Patronage, which the
 * placement doesn't run, joined that combo). `cooldown`: where the channel's join would not have kept it (a newer cast
 * superseded it, or its channel ended) and no value kept it; `cooling`: the rest (recorded by its window). split:cooldown-join
 */
export const cooldownRule: JoinRule = {
  id: "cooldown",
  by: () => "cooldown",
  conditions: [
    ...comboCooling,
    { name: "superseded or past its channel's end", test: (x) => x.superseded || x.pastChannel },
    { name: "not kept by its value (keptByValue)", test: (x) => !x.valueKept },
  ],
};

/**
 * The cooling join where the cooldown rule's record doesn't apply and the channel's join failed: a combo past its channel's
 * end kept by its value (its PlacedJoin `by` its window; the rules before it take every other cooling combo).
 * split:cooldown-join
 */
export const coolingRule: JoinRule = { id: "cooling", by: windowBy, conditions: comboCooling };

/**
 * A battle skill isn't pressed again inside its own uncuttable frames (SkillTiming.exclusiveFrames: its next press's
 * window opens after them): a landing of its key that would start a new cast there, while the running cast has
 * landings of the key to come and no logged press of a skill of its kind came since, is the running cast's, past its
 * channel's slack too (c28e9ea4f0fe 20.84 s: Tangtang's 5th shot, frame 36 of her 18.82 s battle skill, 0.84 s of
 * world time after its first behind Arcane's combo stop, opened a second battle skill at frame 34 of the first: 100 SP
 * the team hadn't, four TOPUPs at 22.8-37.1 s, a replay-only Waterspout tail). split:own-uncuttable
 */
export const ownUncuttableRule: JoinRule = {
  id: "own uncuttable",
  by: windowBy,
  conditions: [
    { name: "the running cast a battle skill with uncuttable frames", reach: true, test: (x) => x.uncuttable !== undefined },
    toCome,
    notPressed,
    { name: "inside its uncuttable frames (world ms into its action, every stop held)", test: (x) => x.intoAction() < (x.uncuttable as number) },
  ],
};

/**
 * The same cast while within its landings' span, or while it has landings to come within the skill's whole action (a
 * landing after a wait: Rossi's Lift 2.2 s after her charge, where the logged span is 0.6 s), or a detached series' next
 * at its pace; not once a newer cast superseded it (unless its value keeps it), a press of its kind came, or past its
 * channel's end (placeWith's facts, their cases there). Its failed conditions are a cast's NotJoined.failed. split:channel-end
 */
export const channelRule: JoinRule = {
  id: "channel",
  by: windowBy,
  conditions: [
    { name: "not superseded by a newer cast, or kept by its value", test: (x) => !x.superseded || x.valueKept, failed: (x) => x.supersededWords() },
    notPressed,
    { name: "not past its channel's end (pastChannel)", test: (x) => !x.pastChannel, failed: () => "past its channel's end (pastChannel)" },
    { name: "within its landings' span, or to come, or paced", test: (x) => x.elapsed <= x.cur.span + CAST_SLACK_MS || x.toCome || x.worldToCome || x.paced, failed: (x) => x.windowWords() },
  ],
};

/**
 * A detached series' remainder: a landing of its key that would open a new cast the log shows nothing else of (no
 * landing of the new cast's own hits of its other keys, those on its operator's timeline: Tangtang's battle-skill
 * shots), while the running cast has at least as many detached slots to come as the log has landings of the key within
 * the new cast's span of them, is the series' next. The world held the series longer than the stops the placement has
 * there (the log's silences, every operator quiet): 62715798beb4 69.16 s, the twelfth Riot Bringer spout 1.24 s after
 * the eleventh (no logged hit 68.03–69.16 s), made a battle skill at 68.40 s whose shots the log hasn't, which took her
 * Whirlpool, so her 72.13 s battle skill made two Waterspouts where the log has three; cb929151487d's 112.28 s battle
 * skill's last 14 spouts, logged at 122.49–124.78 s across Si's, Last Rite's and her own ultimates (no logged hit
 * 116.63–122.49 s), made one at 121.72 s with five shots the log hasn't. Last: only where no other rule joins it.
 * split:series-remainder
 */
export const remainderRule: JoinRule = {
  id: "remainder",
  by: () => "remainder",
  conditions: [
    { name: "its slots to come all detached (a series)", reach: true, test: (x) => !!x.cur.slots && x.cur.index + 1 < x.cur.slots.length && x.cur.slots.slice(x.cur.index + 1).every((s) => s.hits.every((k) => k.launch !== undefined)) },
    notPressed,
    { name: "the series' remainder (remainder)", test: (x) => x.remainder() === null, failed: (x) => `not its remainder: ${x.remainder()}` },
  ],
};

/** The join rules in order: the first whose conditions all hold takes the landing. */
export const JOIN_RULES: readonly JoinRule[] = [sameUltimateRule, channelRule, cooldownRule, coolingRule, ownUncuttableRule, remainderRule];

/** Whether a rule holds for a landing (its conditions in order, each asked only while the ones before hold). */
export function joinHolds(rule: JoinRule, x: JoinContext): boolean {
  return rule.conditions.every((c) => c.test(x));
}

/** The join rule that takes a landing (the first in JOIN_RULES' order that holds) and the `by` it records, or null. */
export function joinRule(x: JoinContext): { readonly rule: JoinRuleId; readonly by: PlacedJoin["by"] } | null {
  const r = JOIN_RULES.find((rule) => joinHolds(rule, x));
  return r ? { rule: r.id, by: r.by(x) } : null;
}

/** A rule's failed conditions for a landing, in words, every condition asked. */
export function joinFailed(rule: JoinRule, x: JoinContext): string[] {
  return rule.conditions.filter((c) => !c.test(x)).map((c) => c.failed?.(x) ?? c.name);
}

/**
 * A landing no join rule took: each rule but the channel's (NotJoined.failed has its) within its reach (its reach
 * conditions hold) and its failed conditions, in words.
 */
export function joinMiss(x: JoinContext): { readonly rule: JoinRuleId; readonly failed: readonly string[] }[] {
  return JOIN_RULES.filter((r) => r !== channelRule && r.conditions.filter((c) => c.reach).every((c) => c.test(x))).map((r) => ({ rule: r.id, failed: joinFailed(r, x) }));
}
