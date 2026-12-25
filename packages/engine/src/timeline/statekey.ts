// The search's state key rules (planning/search.ts stateKeyer, stateKey): for every field of TimelineState and of the
// records nested in it (each kind of Scheduled item, ActiveBuff), whether two states that differ in it may be merged.
// They sit beside the records (timeline/state.ts, buffs.ts), not in the planner, so a field added to TimelineState,
// a Pending* record or ActiveBuff gets its rule in the timeline's own tree (round 56, the round-55-laevatain report
// point 2: PendingHit.whiffFrom failed the typecheck in the planner's SCHEDULED_KEY, another agent's file).
// KeyRules makes a missing rule a type error; tests/state-key.test.ts names the TimelineState field without one.

import type { ActiveBuff } from "../buffs.ts";
import { EngineError } from "../errors.ts";
import type { BattleEvent } from "../events.ts";
import type { CastRef, ChainStep, Scheduled, TimelineState } from "./state.ts";

/**
 * How a field takes part in the key that says when two states are equivalent
 * for the rest of the fight (stateKey): `true`, all of it; a function, the
 * part of it that counts (given the state's KeyEnv); a string, the reason it
 * doesn't count at all. Every field of TimelineState (and of the records
 * nested in it that the key used to sample) must be classified, so a new
 * field doesn't compile until someone decides whether the search may merge
 * states that differ in it.
 */
// A function gets the value only when it is there (project skips absent fields).
type KeyRule<T> = true | string | ((v: Exclude<T, undefined>, env: KeyEnv) => unknown);
type KeyRules<T> = { readonly [K in keyof T]-?: KeyRule<T[K]> };

/**
 * What the key reads besides a field itself. Dead deadlines: everything that
 * happens after a state happens at its frame or later (advance only moves
 * forward, an action starts no sooner than the state's frame, a slow-down's
 * shift moves only what's after its start), so a deadline the engine reads
 * only as "is it later than the frame now" is the same as none once it's at
 * or before the state's frame (`frame`), whatever its value. Cast indices:
 * the engine reads them only to tell casts apart, look a cast up and number
 * the next one (`casts.length`), so they're keyed from the end (`rel`), and
 * casts nothing refers to any more (`live`) drop out.
 */
interface KeyEnv {
  readonly frame: number;
  readonly rel: (index: number) => number;
  /** Cast indices the state still refers to (scheduled items, actions, buffs, each operator's last cast). */
  readonly live: ReadonlySet<number>;
  readonly scenario: ScenarioKeyFacts;
  /** The family key (stateKeyer `loose`, prune): who's controlled, now and at each pending hit's cast, and the buffs' order left out. */
  readonly loose?: boolean;
  /** The dominance key (stateKeyer `amounts`, dominance): SP, returned SP and ultimate energy left out (compared as amounts). */
  readonly amounts?: boolean;
}

/** A combo window's record fields: for the views, never read by the fight (by: the opening trigger, event: the battle event behind it). */
export const WINDOW_RECORD_FIELDS = ["by", "event"] as const;

/**
 * A combo window's entry without its record fields (WINDOW_RECORD_FIELDS): the part STATE_KEY's comboWindow rule keys,
 * and the part a test compares (tests/helpers/state.ts windowOf; round 62, the round-60-records-paperwork report
 * point 2: an exact `toEqual` on a window broke when `event` was added, found only by smoke).
 */
export function windowKeyPart<W extends TimelineState["comboWindow"][string]>(w: W): Omit<W, (typeof WINDOW_RECORD_FIELDS)[number]> {
  const { by: _by, event: _event, ...x } = w;
  return x;
}

/** What the key needs of the scenario (stateKeyer: once per search). */
export interface ScenarioKeyFacts {
  /** Combo window keys a follow-up combo reads even after the window ended (castSkill reads a follow-up's window count unchecked). */
  readonly endedWindowsRead: ReadonlySet<string>;
  /** Per trigger (`owner:triggerId`): whether how often it fired is read (KitTrigger.maxCount). */
  readonly counted: ReadonlyMap<string, boolean>;
  /** The enemy's full stagger HP: a stagger that ended refilled the bar (dealPoise). */
  readonly maxPoise: number;
  /** Engine assumption sp-regen `ticks`: the frames between SP ticks (TimelineState.spTick), whose phase a past spPausedUntil sets. */
  readonly spTick?: number;
}

/** Rounded to 0.1: SP and energy reached by different paths differ in floating-point noise (a search policy: states this close are one). */
const round = (x: number) => Math.round(x * 10) / 10;

/** A record's entries that hold (absent: none). */
const entries = <V>(r: Readonly<Record<string, V>>, keep: (v: V, k: string) => boolean): Record<string, V> => Object.fromEntries(Object.entries(r).filter(([k, v]) => keep(v, k)));

/** A deadline read only as "later than now" (see KeyEnv): absent once past. */
const deadline = (f: number, env: KeyEnv) => (f > env.frame ? f : undefined);

/** A cast reference, from the end of the cast list. */
const castRef = (c: CastRef, env: KeyEnv) => ({ operator: c.operator, index: env.rel(c.index) });

/** A scheduled item's header (ScheduledHeader): when it's due, on which clock, what it belongs to. */
const HEADER_KEY = {
  kind: "the key groups the items by kind (scheduledKey)",
  frame: true,
  clock: "follows from the operator, the cast or the kind (the enemy's for bursts and enemy actions)",
  cast: castRef, detached: true, launchAt: true, pinned: true, loggedMs: true, loggedOrder: true,
  worldFromLaunch: "follows from the hit (KitHit.world with KitHit.launch), which skillId and hitId name",
} as const;

/** An event with a cast index in it (hit, status and cast events), from the end of the cast list. */
const eventKey = (e: BattleEvent, env: KeyEnv) => ("cast" in e && e.cast !== undefined ? { ...e, cast: env.rel(e.cast) } : e);

/** A cast's alternatives (castSkill: `<cast index>:<branch>:<n>`; a trigger's start with its owner instead). */
const branchKey = (b: string, env: KeyEnv) => b.replace(/^(\d+):/, (_, i: string) => `${env.rel(Number(i))}:`);

/** Each kind of scheduled item: everything about it decides what it does when it's due, but a replayed landing's reference. */
const SCHEDULED_KEY: { readonly [K in Scheduled["kind"]]: KeyRules<Extract<Scheduled, { kind: K }>> } = {
  hit: {
    ...HEADER_KEY, operator: true, skillId: true, hitId: true, sp: true, spKind: true, spSource: true, usesUp: true, eventCount: true, eventSource: true,
    controlledAtCast: (c, env) => (env.loose ? undefined : c), trigger: true, branch: branchKey, fixed: true, snapshot: true, firstTickOf: true, ref: "a replayed landing's reference, which no search sets",
    fired: "a replayed fight's record of the firing behind it, which no search sets",
    deferred: true, damageFrame: "a replayed landing's damage frame, which no search sets", landedOf: true,
    whiffFrom: "a replayed cast's whiff (ReplayCastOptions.whiffFrom), which no search sets",
  },
  action: { ...HEADER_KEY, owner: true, trigger: true, event: eventKey, origin: true, awaited: true, afterHits: true },
  energy: { ...HEADER_KEY, operator: true, amount: true, if: true },
  jump: { ...HEADER_KEY, operator: true, from: true, to: true, end: true, then: true, landing: true },
  stop: { ...HEADER_KEY, operator: true, skill: true, slowdown: true },
  burst: { ...HEADER_KEY, event: true, fromKind: true, fromCast: (i, env) => env.rel(i), target: "a replayed fight's target (TimelineScenario.landingTargets), which no search sets" },
  enemyAction: { ...HEADER_KEY, act: true, target: true, element: true, poise: true, typical: true },
  auto: { ...HEADER_KEY, operator: true, step: true },
};
const SCHEDULED_KINDS = Object.keys(SCHEDULED_KEY) as Scheduled["kind"][];

/**
 * The scheduled list as each kind's items, in order: the order within a kind is what advance's ties go by (the first
 * scheduled), how kinds interleave isn't (each kind has its own place in a frame: docs/design/timeline.md "Order within a frame").
 */
function scheduledKey(list: readonly Scheduled[], env: KeyEnv): Record<string, unknown> {
  return Object.fromEntries(SCHEDULED_KINDS.map((k) => [k, list.filter((x) => x.kind === k).map((x) => project(x, SCHEDULED_KEY[k] as KeyRules<typeof x>, env))]));
}

/** A timed buff: everything about it decides what it does (its layers, ticks, records, recipients, the cast it belongs to). */
const BUFF_KEY: KeyRules<ActiveBuff> = {
  id: true, stackGroup: true, owner: true, target: true, appliedAt: true, expiresAt: true, modifiers: true, attrs: true, categories: true, recipients: true,
  excluded: true, maxLayers: true, maxInstances: true, priority: true, consumedBy: true, cast: (i, env) => env.rel(i),
  // Read only while `frame < until` (buffs.ts buffModifiers) or to cut it shorter (casting.ts): over, it's as if it had none.
  whileCasting: (w, env) => (w.until > env.frame ? w : undefined),
  blocksEnergy: true, runsThroughFreeze: true, pinned: true, every: true, nextTick: true, noTickAtEnd: true, endsWithCast: (i, env) => env.rel(i), skipped: true, gameBuff: true, sharedTimer: true, link: true,
  basicAttack: true, records: true, snapshot: true,
  createdBy: "a record of the skill and press that made it, for analyses; nothing in the fight reads it",
};

/** A chain step's window, read only while the attack input's frame is within it (timing.ts actionGate, chainAfter; search nextBasics). */
const stepLive = (c: ChainStep, env: KeyEnv) => c.until >= env.frame;

/**
 * Per kit trigger: when it can fire again, read only as "later than the event" (actions.ts runTriggers); how often it
 * has, read only against its maxCount; per cast (`…@<cast>`), how often for that cast, read only for events of that
 * cast. Entries left with nothing that's read drop out; one of a trigger the key doesn't know is kept whole.
 */
function triggerStateKey(ts: TimelineState["triggerState"], env: KeyEnv): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(ts)) {
    const perCast = /^(.*)@(\d+)$/.exec(key);
    if (perCast) {
      const cast = Number(perCast[2]);
      if (env.live.has(cast)) out[`${perCast[1]}@${env.rel(cast)}`] = v.count;
      continue;
    }
    // `owner:trigger`, or `owner:trigger:subject` (KitTrigger.cooldownPer eventSubject).
    const [owner, trigger] = key.split(":");
    const counted = env.scenario.counted.get(`${owner}:${trigger}`);
    if (counted === undefined) {
      out[key] = v;
      continue;
    }
    const kept = { readyAt: deadline(v.readyAt, env), count: counted ? v.count : undefined };
    if (kept.readyAt !== undefined || kept.count !== undefined) out[key] = kept;
  }
  return out;
}

/** Every TimelineState field's rule (KeyRule); a field added to timeline/state.ts TimelineState goes here too (tests/state-key.test.ts). */
const STATE_KEY: KeyRules<TimelineState> = {
  frame: true,
  rng: true,
  sp: (v, env) => (env.amounts ? undefined : round(v)),
  spReturned: (v, env) => (env.amounts ? undefined : round(v)),
  energy: (e, env) => (env.amounts ? undefined : Object.fromEntries(Object.entries(e).map(([k, v]) => [k, round(v)]))),
  // Read as "> frame" (resources.ts gainEnergy) and set anew (casting.ts).
  energyBlockedUntil: (e, env) => entries(e, (f) => f > env.frame),
  energyOverflow: "a statistic (energy lost to a full bar): nothing in the fight reads it",
  energyGained: "a statistic (energy gained by source, for the log's energy view): nothing in the fight reads it",
  energyBlocked: "a statistic (energy a blocked gain would have given, for the log replay's views): nothing in the fight reads it",
  energySpent: "a statistic (energy taken from the bar): nothing in the fight reads it",
  spOverflow: "a statistic (SP granted past the cap): nothing in the fight reads it",
  spGained: "a statistic (SP granted by operator and source, for the log replay's views): nothing in the fight reads it",
  spSets: "a statistic (the team's SP set by a level's script, for the log replay's views): nothing in the fight reads it",
  readySets: "a statistic (what set each ready frame, for the log replay's views): nothing in the fight reads it",
  rolls: "a statistic (a replayed fight's chance draws, for the log replay's views; absent in a simulation): nothing in the fight reads it",
  // Read through windowOpen (`until < frame`: closed) or with `until >= frame`, but a follow-up combo's count (endedWindowsRead).
  // Its `by` (the opening trigger's id) and `event` (the battle event behind it, WindowOpener) are records for the
  // views: nothing in the fight reads them.
  comboWindow: (w, env) => Object.fromEntries(Object.entries(entries(w, (x, k) => x.until >= env.frame || env.scenario.endedWindowsRead.has(k))).map(([k, x]) => [k, windowKeyPart(x)])),
  // Read by any later `element: "window"` application, however long ago it was set.
  comboTrigger: true,
  windowEvents: "a statistic (a replayed fight's combo window events, for the log replay's views, or a simulation's under TimelineScenario.recordWindows: the unaided run's --windows; absent in any other simulation): nothing in the fight reads it",
  triggerRefusals: "a statistic (a probe's watched triggers' refusals, for the log replay's views; absent in a simulation): nothing in the fight reads it",
  triggerFirings: "a statistic (a probe's watched triggers' firings, for the log replay's views; absent in a simulation): nothing in the fight reads it",
  // Read as max(frame, it) (resources.ts spAt, spReachedAt; timing.ts) and raised with max (casting.ts); under sp-regen
  // `ticks` a past one is the ticks' phase, which the next tick's frame shows.
  spPausedUntil: (f, env) => (f > env.frame ? f : env.scenario.spTick ? (env.frame - f) % env.scenario.spTick : undefined),
  // Read only as max(frame, it) (timing.ts showOver, wake.ts).
  showUntil: deadline,
  spTick: "the same in every state of a search (the scenario's sp-regen reading)",
  spStage: "the same in every state of a search (the scenario's stageSp)",
  // Read by every later Vulnerable consumption against an enemy with a stage's status rules (timeline/stagerules.ts).
  stageElement: true,
  // Read as "frame < it" by the next Skill DMG (timeline/stagerules.ts withStageStagger).
  stageStaggerReadyAt: deadline,
  controlled: (c, env) => (env.loose ? undefined : c),
  acting: (a, env) => Object.fromEntries(Object.entries(a).map(([op, x]) => [op, x.cast !== undefined ? { ...x, cast: env.rel(x.cast) } : x])),
  chainNext: (c, env) => {
    const out: Record<string, unknown> = {};
    for (const [op, x] of Object.entries(c)) {
      const { alternatives, ...main } = x;
      const alts = (alternatives ?? []).filter((y) => stepLive(y, env));
      // The step that was next is kept by a skill that doesn't interrupt the chain only while it's live (chainAfter): a dead one isn't promoted.
      if (stepLive(main, env) || alts.length) out[op] = { main: stepLive(main, env) ? main : null, alts };
    }
    return out;
  },
  // Read as `> frame` or max(frame, ⌈it⌉) (timing.ts startFrom, drivers.ts startsNow; resources.ts, actions.ts skip ended ones).
  readyAt: (r, env) => entries(r, (f) => Math.ceil(f) > env.frame),
  // A cooldown over with its event still to come (a reset at the state's own frame) isn't one over and done with.
  comboCooling: (c) => (Object.keys(c).length ? c : undefined),
  scheduled: scheduledKey,
  // Read only as `> frame` (casting.ts Link use, actions.ts link gain).
  link: (l, env) => l.filter((f) => f > env.frame),
  // Read as max(event frame, it) (actions.ts freeze).
  enemyFrozenUntil: deadline,
  enemyFrozenBy: (e, env) => entries(e, (f) => f > env.frame),
  // Staggered while `until > frame`; once it's over the bar counts as full (dealPoise); finisherUsed is read only while Staggered.
  stagger: (s, env) => (s.until !== null && s.until > env.frame ? s : { poise: s.until !== null ? env.scenario.maxPoise : s.poise }),
  // Read by every later damage against an enemy with an enrage (stagerules.ts enrageModifiers): its casts and breaks so far.
  enrage: true,
  // Read by every later damage against an enemy in a break phase (stagerules.ts breakPhaseModifiers): its starts and ends.
  breakPhase: true,
  // Read only from their start to their end (clock.ts slowDown, which drops the ended ones).
  slowdowns: (d, env) => d.filter((x) => x.start + x.scales.length > env.frame).map((x) => ({ ...x, casts: env.rel(x.casts) })),
  // Read only before their frame (clock.ts slowDown, which drops the past ones).
  resets: (r, env) => r.filter((x) => x.frame > env.frame),
  // Who applied the infliction's stacks (Infliction.by) is a record nothing in the fight reads.
  enemy: (e) => (e.infliction?.by ? { ...e, infliction: { element: e.infliction.element, stacks: e.infliction.stacks, expiresAt: e.infliction.expiresAt } } : e),
  targets: "a replayed fight's other targets (TimelineScenario.landingTargets), which no search has",
  // In order (the engine reads the first of several matches in places); a family (loose) doesn't care which came first.
  buffs: (b, env) => {
    const out = b.map((x) => project(x, BUFF_KEY, env));
    return env.loose ? out.map(canonical).sort() : out;
  },
  triggerState: triggerStateKey,
  stacks: true,
  // What the engine reads back of the cast list: each operator's last cast (an action without one falls back to it) and
  // the Link stacks a cast used (castLink, read by its hits and events); the next cast's index follows from the former.
  casts: (casts, env) => {
    const last: Record<string, [number, string]> = {};
    casts.forEach((c, i) => (last[c.operator] = [env.rel(i), c.skill]));
    return { last, link: casts.flatMap((c, i) => (c.link !== undefined && env.live.has(i) ? [[env.rel(i), c.link]] : [])) };
  },
  hits: "what has landed is the score (committedDamage), not what comes next; recording buffs keep their own totals (ActiveBuff.records)",
  reactions: "the record of what the enemy's arts state did; nothing reads it back",

};

/** The parts of a record its rules say count (KeyRules), by field name. */
function project<T extends object>(v: T, rules: KeyRules<T>, env: KeyEnv): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(rules) as (keyof T & string)[]) {
    const rule = rules[k] as KeyRule<T[keyof T]>;
    if (typeof rule === "string" || v[k] === undefined) continue;
    out[k] = rule === true ? v[k] : rule(v[k] as Exclude<T[keyof T], undefined>, env);
  }
  return out;
}

/**
 * A value as text that two values share exactly when they're equal as data: object keys sorted (the order a path
 * built a record in doesn't matter), non-finite numbers kept (JSON would make Infinity null), absent fields absent.
 */
function canonical(v: unknown): string {
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : `"${String(v)}"`;
  if (v === undefined) return "null";
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  if (Object.getPrototypeOf(v) !== Object.prototype) throw new EngineError(`stateKey: a state holds a ${Object.prototype.toString.call(v)}, which isn't plain data`);
  const o = v as Record<string, unknown>;
  return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`).join(",")}}`;
}

/** The cast indices a state still refers to: what's scheduled, the operators' actions, buffs, each operator's last cast. */
function liveCasts(s: TimelineState): Set<number> {
  const live = new Set<number>();
  for (const x of s.scheduled) {
    if (x.cast) live.add(x.cast.index);
    if (x.kind === "burst" && x.fromCast !== undefined) live.add(x.fromCast);
    if (x.kind === "action" && "cast" in x.event && x.event.cast !== undefined) live.add(x.event.cast);
    if (x.kind === "hit" && x.branch) {
      const m = /^(\d+):/.exec(x.branch);
      if (m) live.add(Number(m[1]));
    }
  }
  for (const a of Object.values(s.acting)) if (a.cast !== undefined) live.add(a.cast);
  for (const b of s.buffs) {
    if (b.cast !== undefined) live.add(b.cast);
    if (b.endsWithCast !== undefined) live.add(b.endsWithCast);
  }
  const last = new Map<string, number>();
  s.casts.forEach((c, i) => last.set(c.operator, i));
  for (const i of last.values()) live.add(i);
  return live;
}

/**
 * A state's key text (planning/search.ts stateKeyer, given its scenario's facts once): the parts of `s` its rules say
 * count (STATE_KEY), as text two states share exactly when they're equivalent for the rest of the fight. `loose`: the
 * family key (prune); `amounts`: the dominance key (SP, returned SP and energy left out).
 */
export function stateKeyText(s: TimelineState, scenario: ScenarioKeyFacts, loose: boolean, amounts: boolean): string {
  const n = s.casts.length;
  return canonical(project(s, STATE_KEY, { frame: s.frame, rel: (i) => n - i, live: liveCasts(s), scenario, loose, amounts }));
}
