// The scheduled list (TimelineState.scheduled): one pass each to shift a clock, end a cast and jump on a cast's
// timeline, for every kind of item alike (docs/design/timeline.md "Order within a frame").

import type { Clock, Scheduled, TimelineContext, TimelineScenario, TimelineState } from "./state.ts";

/**
 * The order of what's due at one frame (docs/design/timeline.md "Order within a frame"): each step runs once everything before
 * it at that frame (and everything at earlier frames) has, and what it does may add to any step still to come. The
 * enemy's status ticks and buffs' ends and periodic ticks come from their own state (status.ts, buffs); the rest is
 * scheduled (Scheduled, by its kind; a delayed action marked afterHits is the step after hits).
 *
 *  0. stop         casts' slow-downs that come later than their start: they hold what is due after this frame
 *  1. burst        Arts Bursts landing (BattleConstants.burstDelayFrames after their infliction)
 *  2. statusTick   ticks of a status already on the enemy (Combustion, Corrosion…)
 *  3. buffExpiry   buffs running out (all that end at the frame at once)
 *  4. action       delayed trigger actions (KitTrigger.delay)
 *  5. energy       team energy a cast gives later (KitSkill.teamEnergy)
 *  6. enemyAction  the enemy's actions (attacks, charges)
 *  7. buffTick     buffs' periodic ticks
 *  8. hit          hits landing
 *  9. afterHits    delayed trigger actions after their frame's hits (KitTrigger.afterHits)
 * 10. jump         jumps and ends on casts' timelines, a dive's next part: what's at the jump's own skill frame happens first
 * 11. auto         teammates' own basic attacks (teammates.ts): once the frame's own casts' effects are in
 * 12. cooldownEnd  a combo's cooldown over (TimelineState.comboCooling): its event reads the frame's own hits (round 99)
 *
 * Within a step at one frame: a replay's pinned landings by their logged ms, then at one ms by the log's Stagger bars
 * (loggedOrder); then, where a replay names an order at that frame (TimelineScenario.orderAt: a probe's, never a
 * simulation's), the operators it lists first; hits of an operator with a hit there that consumes an infliction
 * before other operators' (consumerOperators); hits (and teammates' attacks) by their operator's ID (an arbitrary order
 * the game's isn't known to follow: the logs' batches follow neither it nor the team's order nor the casts'; it keeps a
 * hit's order apart from the team's order), then everything in the order it was scheduled (`dueBefore`).
 *
 * A trigger without a delay is no scheduled item: it acts inside the step of the event that fired it (a hit's trigger
 * after that hit, before the frame's later hits, a same-skill KitHit at the frame listed after it included);
 * `afterHits` with `delay: 0` runs its actions in step 9, after them (round 34: Typhoeus's 5th-arrow hit-stop).
 */
export const IN_FRAME = ["stop", "burst", "statusTick", "buffExpiry", "action", "energy", "enemyAction", "buffTick", "hit", "afterHits", "jump", "auto", "cooldownEnd"] as const;
export type Step = (typeof IN_FRAME)[number];
export const IN_FRAME_RANK = Object.fromEntries(IN_FRAME.map((s, i) => [s, i])) as Readonly<Record<Step, number>>;

/** A scheduled item's step in a frame (IN_FRAME). */
export function stepOf(x: Scheduled): Step {
  return x.kind === "action" ? (x.afterHits ? "afterHits" : "action") : x.kind;
}

/**
 * An order a replay names per frame (TimelineScenario.orderAt): frame → the operators whose items of a step at that
 * frame go first, in that order, before the operator ID decides (round 35, the backlog-after-round-34 point 2: a
 * probe flipped a batch by rewriting the fixture's logged ms, which an unpinned landing hasn't).
 */
export type OrderAt = NonNullable<TimelineScenario["orderAt"]>;

/** Whose a scheduled item is, for OrderAt: a hit's, an energy grant's, a jump's or an attack's operator, an action's owner, a burst's inflicter. */
function itemOperator(x: Scheduled): string | undefined {
  return x.kind === "action" ? x.owner : x.kind === "burst" ? x.event.operator : x.kind === "enemyAction" ? undefined : x.operator;
}

/**
 * Which operators' hits go first among a frame's hits (consumerOperators): `consumer` (round 39), an operator with a hit
 * there that consumes an infliction; `forced`, one with a hit that forces a reaction (KitHit.applies forcedReaction);
 * `forced-consumer` and `consumer-forced`, both in two tiers, the first named first. Round 41 measured the others as
 * variants: each worse on the development logs, none better on the hold-outs
 * (docs/tried/2026-12-04-first-in-frame-forced.diff, 2026-12-04-first-in-frame-consumer-forced.diff).
 */
export const FIRST_IN_FRAME: "consumer" | "forced" | "forced-consumer" | "consumer-forced" = "consumer";

/** What a hit does that FIRST_IN_FRAME reads: consumes an infliction (bit 1), forces a reaction (bit 2). */
type HitOrderKind = number;
const CONSUMES = 1;
const FORCES = 2;

/** Per kit, what a hit (`operator|skillId|hitId`) does that the order reads (HitOrderKind). */
const consumingHits = new WeakMap<TimelineContext["kits"], Map<string, HitOrderKind>>();
/** The same per scheduled item (an item is never changed in place: a change is a new item). */
const consumingItems = new WeakMap<Scheduled, HitOrderKind>();

/** A hit's tier under FIRST_IN_FRAME (lower first), or undefined: none (after every tiered operator, by ID). */
function tierOf(kind: HitOrderKind): number | undefined {
  const [c, f] = [(kind & CONSUMES) !== 0, (kind & FORCES) !== 0];
  switch (FIRST_IN_FRAME) {
    case "consumer":
      return c ? 0 : undefined;
    case "forced":
      return f ? 0 : undefined;
    case "forced-consumer":
      return f ? 0 : c ? 1 : undefined;
    case "consumer-forced":
      return c ? 0 : f ? 1 : undefined;
  }
}

/** What dueBefore reads of consumerOperators: per frame, the operators that go first and their tier (a Map, or a lazy reader of one). */
export interface ConsumerOperators {
  get(frame: number): ReadonlyMap<string, number> | undefined;
}

/**
 * The operators that have a hit due at a frame up to `frame` which consumes an infliction (KitHit.applies
 * consumeInfliction), per frame: dueBefore runs their hits there before other operators' (round 39, fc63 84.13 s:
 * Typhoeus's Power Shot consumed the touch's Nature before Arcane's ultimate array at one logged ms, whose infliction of
 * the enemy's element then found none; the ID order put the array first, a Nature burst at 88.53 s the log doesn't
 * have. Round 35's flips: 00ae and af7b, Typhoeus's consumption before Arcane's Nature both times). By operator, not by
 * hit, so an operator's own hits keep their order and the order stays one order (a hit-level rule beside the ID moved
 * 4bfc's Zhuang Fangyi's combo before her own ultimate's final through a third operator's hit).
 */
export function consumerOperators(ctx: Pick<TimelineContext, "kits">, scheduled: readonly Scheduled[], frame: number): ReadonlyMap<number, ReadonlyMap<string, number>> {
  let known = consumingHits.get(ctx.kits);
  if (!known) consumingHits.set(ctx.kits, (known = new Map()));
  const out = new Map<number, Map<string, number>>();
  for (const x of scheduled) {
    if (x.kind !== "hit" || x.frame > frame) continue;
    let kind = consumingItems.get(x);
    if (kind === undefined) {
      const key = `${x.operator}|${x.skillId}|${x.hitId}`;
      kind = known.get(key);
      if (kind === undefined) {
        const hit = ctx.kits.get(x.operator)?.skills.find((k) => k.skillId === x.skillId)?.hits.find((h) => h.id === x.hitId);
        const applies = hit?.applies ?? [];
        kind = (applies.some((p) => p.kind === "consumeInfliction") ? CONSUMES : 0) | (applies.some((p) => p.kind === "forcedReaction") ? FORCES : 0);
        known.set(key, kind);
      }
      consumingItems.set(x, kind);
    }
    const tier = tierOf(kind);
    if (tier === undefined) continue;
    const ops = out.get(x.frame) ?? new Map<string, number>();
    ops.set(x.operator, Math.min(tier, ops.get(x.operator) ?? Infinity));
    out.set(x.frame, ops);
  }
  return out;
}

/**
 * Whether a scheduled item runs before another (both due): the earlier frame, else the earlier step (IN_FRAME), else
 * pinned landings by their logged ms and Stagger bars, else by `orderAt` at the frame (its operators first, in its
 * order), else for two hits the one whose operator consumes an infliction there (`consumers`: consumerOperators),
 * else the lower operator ID; else neither does, and the one scheduled first (earlier in the list) runs first.
 */
export function dueBefore(a: Scheduled, b: Scheduled, orderAt?: OrderAt, consumers?: ConsumerOperators): boolean {
  if (a.frame !== b.frame) return a.frame < b.frame;
  const ra = IN_FRAME_RANK[stepOf(a)];
  const rb = IN_FRAME_RANK[stepOf(b)];
  if (ra !== rb) return ra < rb;
  // Pinned landings in the log's order (9a8097fcf351: Rossi's perfect hit at 32489 ms consumes the infliction before
  // Gilberta's ultimate at 32511 ms, both in frame 975).
  if (a.loggedMs !== undefined && b.loggedMs !== undefined && a.loggedMs !== b.loggedMs) return a.loggedMs < b.loggedMs;
  // At one logged ms (a batch of hits up to ~100 ms apart), in the order the log's Stagger bars give (c4f307cd039a at
  // 7049 ms: Estella's combo shatters the Solidification before Chen Qianyu's combo, his ID lower).
  if (a.loggedOrder !== undefined && b.loggedOrder !== undefined && a.loggedOrder !== b.loggedOrder) return a.loggedOrder < b.loggedOrder;
  // A probe's order at the frame (TimelineScenario.orderAt): the operators it lists first, in its order.
  const first = orderAt?.[a.frame];
  if (first) {
    const rank = (x: Scheduled) => {
      const i = first.indexOf(itemOperator(x) ?? "");
      return i < 0 ? first.length : i;
    };
    const [ia, ib] = [rank(a), rank(b)];
    if (ia !== ib) return ia < ib;
  }
  // Hits of an operator consuming an infliction at the frame before other operators' (consumerOperators).
  const there = a.kind === "hit" && b.kind === "hit" && a.operator !== b.operator ? consumers?.get(a.frame) : undefined;
  if (there && a.kind === "hit" && b.kind === "hit") {
    const [ca, cb] = [there.get(a.operator) ?? Infinity, there.get(b.operator) ?? Infinity];
    if (ca !== cb) return ca < cb;
  }
  // Hits, and teammates' attacks, by their operator's ID (not the team's order).
  return ((a.kind === "hit" && b.kind === "hit") || (a.kind === "auto" && b.kind === "auto")) && a.operator < b.operator;
}

/** A scheduled list's items of one kind, in order. */
export function ofKind<K extends Scheduled["kind"]>(list: readonly Scheduled[], kind: K): Extract<Scheduled, { kind: K }>[] {
  return list.filter((x): x is Extract<Scheduled, { kind: K }> => x.kind === kind);
}

/** Items added at the end of the list (after everything scheduled before them). */
export function schedule(st: TimelineState, items: readonly Scheduled[]): TimelineState {
  return items.length ? { ...st, scheduled: [...st.scheduled, ...items] } : st;
}

/** An item without it. */
export function unschedule(st: TimelineState, item: Scheduled): TimelineState {
  return { ...st, scheduled: st.scheduled.filter((x) => x !== item) };
}

/** Whether an item belongs to an operator's cast (by its index in the cast list). */
export function ofCast(x: Scheduled, operator: string, index: number | undefined): boolean {
  return x.cast !== undefined && x.cast.operator === operator && x.cast.index === index;
}

/** Whether an item runs on an operator's clock. */
export function onOperator(clock: Clock, operator: string): clock is Exclude<Clock, string> {
  return typeof clock === "object" && clock.operator === operator;
}

/**
 * The frame that decides what happens to an item of a cast when the cast is cut short or jumps: its launch, when it
 * has one (it's the cast's own until then), else its own frame; null when it's detached from the start (it goes on
 * whatever the cast does).
 */
export function castBound(x: Scheduled): number | null {
  return x.launchAt ?? (x.detached ? null : x.frame);
}

/**
 * The items on a clock after `start` happen `n` frames later, a launch to come with them (a slow-down or freeze of
 * that clock: clock.ts); pinned ones stay. `by`: how much later what comes so many frames after `start` happens (a
 * hit-stop's curve: clock.ts dilateClocks), `n` whatever it is by default.
 */
export function shiftClock(list: readonly Scheduled[], on: (c: Clock, x: Scheduled) => boolean, start: number, n: number, by: (after: number) => number = () => n): readonly Scheduled[] {
  if (n === 0) return list;
  // Sooner (n < 0: a reset, clock.ts resetSlowdowns) but not to `start` or before.
  const later = (f: number) => (n > 0 ? f + by(f - start) : Math.max(start + 1, f + n));
  let changed = false;
  const out = list.map((x) => {
    // On the world's clock from its launch (ScheduledHeader.worldFromLaunch): a shift from then on is the world's.
    const clock: Clock = x.worldFromLaunch && x.launchAt !== undefined && start >= x.launchAt ? "world" : x.clock;
    if (x.pinned || x.frame <= start || !on(clock, x)) return x;
    changed = true;
    return { ...x, frame: later(x.frame), ...(x.launchAt !== undefined && x.launchAt > start ? { launchAt: later(x.launchAt) } : {}) };
  });
  return changed ? out : list;
}

/**
 * An operator's cast ends at `frame` (casting.ts endCurrentSkill): what it still had to do after the frame goes
 * (castBound past it); a jump on its timeline goes even at the frame (it would come after everything else there), but a
 * replay's tail cut (replayCast `endsAt`, the one pinned end) comes all the same: what the cast has thrown can still be
 * on its way then, held by the ultimate that ended the cast (round 128).
 */
export function cancelCast(list: readonly Scheduled[], operator: string, index: number, frame: number, kept: (x: Scheduled) => boolean = () => false): readonly Scheduled[] {
  return list.filter((x) => kept(x) || !ofCast(x, operator, index) || (x.kind === "jump" ? x.end === true && x.pinned === true : !(x.frame > frame && (castBound(x) ?? -Infinity) > frame)));
}

/**
 * A jump at `at` skips `length` frames of an operator's cast's timeline (casting.ts takeJump): what's bound to
 * the cast in the skipped frames (castBound) doesn't happen, what's after comes that much sooner (its launch with
 * it); pinned items and what's detached stay. `held`: a hold that started on the jump's own frame has moved everything
 * after it that many frames later already, so the skipped part ends that much later (round 89: Ardelia's sheep at 171
 * breaking the Stagger bar on her ultimate's 171 → 201 jump, 13 landings of 11).
 */
export function jumpCast(list: readonly Scheduled[], operator: string, index: number, at: number, length: number, held = 0): readonly Scheduled[] {
  return list.flatMap((x) => {
    if (x.pinned || !ofCast(x, operator, index)) return [x];
    if (skippedBy({ at, length: length + held }, x)) return [];
    const bound = castBound(x);
    if (bound === null || bound <= at) return [x];
    return [{ ...x, frame: x.frame - length, ...(x.launchAt !== undefined ? { launchAt: x.launchAt - length } : {}) }];
  });
}

/**
 * Whether a jump at `at` that skips `length` frames of its cast's timeline skips an item of that cast: one bound to the
 * cast (castBound: a launched item by its launch, a detached one never) inside the skipped frames, after the jump's own
 * frame (a jump comes after everything else in its frame). The one rule for what a jump skips (round 55, the
 * round-53-laevatain report point 3): jumpCast drops what it says, and the log check's replayCast judges a jump by the
 * logged landings it says (JUMPDROP) and a later jump by an earlier kept one. Until round 55 replayCast judged a landing
 * by its own frame: a Magma Fragment tick, spawned at frame 4 of Laevatain's battle skill and landing past frame 30,
 * dropped her 30 → 80 jump (1a77's 60.46 s cast took the plain path with 4 Melting Flame, none used up).
 */
export function skippedBy(jump: { readonly at: number; readonly length: number }, x: Scheduled): boolean {
  const bound = castBound(x);
  return bound !== null && bound > jump.at && bound < jump.at + jump.length;
}
