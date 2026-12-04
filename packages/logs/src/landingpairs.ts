// The replay's kit landings paired with the logged hits they stand for (round 21, the tail-cut report point 1: the
// pairing lived inside buffreplay.ts replayKitBuffs as closures over its locals, so tailCuts' `needed` check wrote a
// looser copy, replayrun.ts loggedShown). One function of a run's landings: buffreplay.ts reads it for
// BuffReplay.landing, a counterfactual replay (`zmdlogs decisions --why-kept`) for what a cut tail's replay loses.
// The status landings' pairing stays in buffreplay.ts (statuspairs.ts): it needs the check's value fits.
//
// Moved from buffreplay.ts (a move: the same rule, the same constants).

import { allActions, kitHitEntries, type KitHit, type LandedHit, type OperatorKit } from "@efsim/engine";
import { batchedFrame, frameOf, type ReplayedCast } from "./castassembly.ts";
import { isRecordedBurst } from "./recordedburst.ts";
import type { LogFixture } from "./zmdlogs.ts";

/** How far (frames) a landing a trigger made may be from a logged hit it is taken for (its trigger's own timing drifts from the log's). */
export const LANDING_NEAR_FRAMES = 16;
/** The same for a recorded burst (Si's Artful Intent: one per record, at most one in 20 s), whose record's end can be the replay's own. */
export const RECORDED_NEAR_FRAMES = 60;

/** Whether two conditions are each other's complement: X and {not: X}, or a stack's `atLeast a` and `below a`. */
function complementary(a: unknown, b: unknown): boolean {
  const j = (x: unknown) => JSON.stringify(x);
  const not = (x: unknown) => (typeof x === "object" && x !== null && "not" in x ? (x as { not: unknown }).not : undefined);
  if (a === undefined || b === undefined) return false;
  if (j(not(a)) === j(b) || j(not(b)) === j(a)) return true;
  const range = (x: unknown) => (typeof x === "object" && x !== null && "stack" in x ? (x as { stack: unknown; atLeast?: unknown; below?: unknown }) : null);
  const [x, y] = [range(a), range(b)];
  if (!x || !y || x.stack !== y.stack || Object.keys(x).length !== 2 || Object.keys(y).length !== 2) return false;
  return (x.atLeast !== undefined && x.atLeast === y.below) || (y.atLeast !== undefined && y.atLeast === x.below);
}

/**
 * A trigger's hits whose actions are alternatives (two `hits` actions of one trigger under complementary conditions:
 * Si's Artful Intent burst through the Inksoul or as the mark, Typhoeus's arrow rain's sub1 / sub2, Last Rite's
 * phantom controlled or not), each with the events of both: one landing, by one path or the other, so a logged hit of
 * one path takes the replay's landing of the other (c779 60.37 s: the log's burst through an Inksoul the replay
 * hadn't, which landed the mark's; the damage is the record's either way).
 */
export function alternativeEvents(kit: OperatorKit): ReadonlyMap<KitHit, readonly string[]> {
  const out = new Map<KitHit, readonly string[]>();
  for (const t of kit.triggers) {
    const actions = allActions(t.do).filter((a): a is Extract<typeof a, { kind: "hits" }> => a.kind === "hits");
    for (const a of actions)
      for (const b of actions) {
        if (a === b || !complementary((a as { if?: unknown }).if, (b as { if?: unknown }).if)) continue;
        const events = [...new Set([...a.hits, ...b.hits].flatMap((h) => h.events))];
        for (const h of a.hits) out.set(h, [...new Set([...(out.get(h) ?? h.events), ...events])]);
      }
  }
  return out;
}

/**
 * Each logged hit's kit landing in a run (keyed by the hit's index in fx.hits): its pinned landing (LandedHit.ref);
 * else, for landings a trigger made (not pinned), the nearest of its operator's with its event within LANDING_NEAR_FRAMES
 * (a recorded burst: RECORDED_NEAR_FRAMES), the logged hits in time order, each landing once. A trigger's hit takes
 * its alternatives' events too (alternativeEvents). A logged hit's frame is its batch's (castassembly.ts batchedFrame)
 * where its cast batched it. Status landings aren't paired here (buffreplay.ts, statuspairs.ts). `twins`: the logged
 * hits the placement put on another hit's landing on another target (PlacedHit.sameAs), which take none of their own
 * (BuffReplay.landing gives them their twin's): 63398339803e 11.31 s, Si's final on a second slug took the unlogged
 * slash of slot 9 nearby, and was read and counted as a slash.
 */
export function pairKitLandings(hits: readonly LandedHit[], fx: Pick<LogFixture, "hits">, kits: readonly OperatorKit[], casts: readonly ReplayedCast[], twins: ReadonlySet<number> = new Set()): Map<number, LandedHit> {
  const landed = new Map<number, LandedHit>();
  // A ref is a logged hit's index, or another landing's own (`listed:<n>`: a cast made from a hit's listed buff).
  for (const h of hits) if (h.ref !== undefined && /^\d+$/.test(h.ref)) landed.set(Number(h.ref), h);
  const eventsOf = new Map(kits.flatMap((k) => {
    const alternatives = alternativeEvents(k);
    return kitHitEntries(k).map((e): [string, readonly string[]] => [`${k.operator}|${e.skillId}|${e.hit.id}`, alternatives.get(e.hit) ?? e.hit.events]);
  }));
  // A recorded burst (Si's Artful Intent) is one landing per record, whatever its path: the replay's record may end
  // later or sooner than the game's (4e36: the log's burst 0.9 s after the replay's), so it looks further.
  const recorded = new Set<string>(kits.flatMap((k) => kitHitEntries(k).filter((e) => isRecordedBurst(e.hit)).map((e) => `${k.operator}|${e.skillId}|${e.hit.id}`)));
  const free = hits.filter((h) => h.ref === undefined && (h.facts || recorded.has(`${h.operator}|${h.skillId}|${h.hitId}`)));
  const taken = new Set<LandedHit>();
  // One assignment per operator and logged event, the most pairs and then the closest, in order (round 37: the
  // nearest landing in the logged hits' time order took a series' next landing when the game's ran a few frames
  // later than the replay's, and left its last logged hit with none: 00ae 47.07 s and c77c 33.17 s, Arcane's INT
  // lasers 0.07–0.25 s behind the replay's, four lasers and the final each one-sided; within one window an
  // order-kept assignment pairs as many as any).
  const groups = new Map<string, { i: number; f: number }[]>();
  for (const [i, h] of fx.hits.entries()) {
    if (landed.has(i) || twins.has(i)) continue;
    const g = `${h.operator}|${h.event}`;
    groups.set(g, [...(groups.get(g) ?? []), { i, f: batchedFrame(casts, h) ?? frameOf(h.t) }]);
  }
  const keyOf = (x: LandedHit) => `${x.operator}|${x.skillId}|${x.hitId}`;
  const firstFrame = (g: readonly { f: number }[]) => Math.min(...g.map((x) => x.f));
  for (const [g, logged] of [...groups].sort((a, b) => firstFrame(a[1]) - firstFrame(b[1]))) {
    const [operator, event] = [g.slice(0, g.indexOf("|")), g.slice(g.indexOf("|") + 1)];
    const cands = free.filter((x) => !taken.has(x) && x.operator === operator && eventsOf.get(keyOf(x))?.includes(event)).sort((a, b) => a.frame - b.frame);
    if (!cands.length) continue;
    const L = [...logged].sort((a, b) => a.f - b.f || a.i - b.i);
    const near = cands.map((x) => (recorded.has(keyOf(x)) ? RECORDED_NEAR_FRAMES : LANDING_NEAR_FRAMES));
    for (const [a, b] of orderedPairs(L.map((x) => x.f), cands.map((x) => x.frame), near)) {
      const [l, x] = [L[a], cands[b]];
      if (!l || !x) continue;
      taken.add(x);
      landed.set(l.i, x);
    }
  }
  return landed;
}

/**
 * A recorded burst (Si's Artful Intent, KitBuff.records) logged again at its ms with its value, in a fight read per
 * target: the same landing on a second target, which takes the paired one's (in `landed`, by the logged hits' indices).
 * The record is one number (xianjing_inkhurteffect's SaveDamageContext adds to its creator's EntityBB_ink_damage
 * whichever target is hit), and the burst deals it to every target it reaches: 63398339803e 19.91 s, the Inksoul's
 * burst on two slugs, 60,940 each (the only recorded burst logged twice at one ms in the development logs, of 98).
 * Returns the hits it gave a landing.
 */
export function recordedTwins(landed: Map<number, LandedHit>, fx: Pick<LogFixture, "hits">, kits: readonly OperatorKit[]): number[] {
  const recorded = new Set(kits.flatMap((k) => kitHitEntries(k).filter((e) => isRecordedBurst(e.hit)).flatMap((e) => (alternativeEvents(k).get(e.hit) ?? e.hit.events).map((ev) => `${k.operator}|${ev}`))));
  const out: number[] = [];
  for (const [i, h] of fx.hits.entries()) {
    if (landed.has(i) || !recorded.has(`${h.operator}|${h.event}`)) continue;
    const j = fx.hits.findIndex((o, k) => k !== i && landed.has(k) && o.t === h.t && o.operator === h.operator && o.event === h.event && o.value === h.value);
    if (j < 0) continue;
    landed.set(i, landed.get(j) as LandedHit);
    out.push(i);
  }
  return out;
}

/**
 * An order-kept assignment of sorted logged frames `a` to sorted landing frames `b` (landing j within `near[j]` frames
 * of its logged hit): the most pairs, then the least total distance; returns [index in a, index in b] pairs. Within one
 * window a crossing pair uncrosses into two pairs as near (|a1 − b2| and |a2 − b1| stay within it), so keeping the
 * order loses no pair.
 */
export function orderedPairs(a: readonly number[], b: readonly number[], near: readonly number[]): [number, number][] {
  const n = a.length;
  const m = b.length;
  const w = m + 1;
  // Over a[i..] and b[j..] (cell i * w + j): the most pairs, and their least total distance.
  const pairs = new Float64Array((n + 1) * w);
  const cost = new Float64Array((n + 1) * w);
  const at = (arr: Float64Array, i: number, j: number) => arr[i * w + j] as number;
  const dist = (i: number, j: number) => Math.abs((a[i] as number) - (b[j] as number));
  const fits = (i: number, j: number) => dist(i, j) <= (near[j] as number);
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) {
      let p = at(pairs, i + 1, j);
      let c = at(cost, i + 1, j);
      const [sp, sc] = [at(pairs, i, j + 1), at(cost, i, j + 1)];
      if (sp > p || (sp === p && sc < c)) [p, c] = [sp, sc];
      if (fits(i, j)) {
        const [mp, mc] = [at(pairs, i + 1, j + 1) + 1, at(cost, i + 1, j + 1) + dist(i, j)];
        if (mp > p || (mp === p && mc < c)) [p, c] = [mp, mc];
      }
      pairs[i * w + j] = p;
      cost[i * w + j] = c;
    }
  const out: [number, number][] = [];
  for (let i = 0, j = 0; i < n && j < m; ) {
    if (fits(i, j) && at(pairs, i, j) === at(pairs, i + 1, j + 1) + 1 && at(cost, i, j) === at(cost, i + 1, j + 1) + dist(i, j)) {
      out.push([i, j]);
      i++;
      j++;
    } else if (at(pairs, i, j) === at(pairs, i + 1, j) && at(cost, i, j) === at(cost, i + 1, j)) i++;
    else j++;
  }
  return out;
}
