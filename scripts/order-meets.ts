// The frames of a replay where an order rule inside a frame can act (round 42, the round-41-several-targets report
// point 5: each FIRST_IN_FRAME variant replayed every log, and the flip probe and the variants held the lock for over
// an hour, where an order rule moves only the logs with such a frame). The candidate test of
// scripts/probes/order/flip-batches.ts without the flip: a frame where exactly two operators act on the enemy's arts
// state (a landing whose kit hit applies something, KitHit.applies; for an operator without one there, its landings
// where the replay's status record names it at the frame), unless their pinned landings sit at different logged ms
// (the log orders them) or both have a landing the Stagger bars order (logs batchOrder). Most logs have one (16 of a
// sample of 20 development logs at 3abe499), so the narrower count is the one an order rule of KitHit.applies' kinds
// reads: `tiered`, those frames where a landing consumes an infliction or forces a reaction (schedule.ts
// FIRST_IN_FRAME's tiers; 10 of the 20 logs). measure-worker.ts counts both per log into the plain run's decision details, `ORDER:meets` and `ORDER:tiered`, so `measure --variant …
// --only-decided ORDER:tiered` measures a FIRST_IN_FRAME variant on those logs only (a log whose answer predates the
// counts is measured).
//
// Usage: a module (measure-worker.ts, tests/measure-parts.test.ts); no entry point.

/** A replay landing as orderMeets reads it (LandedHit's fields). */
export interface MeetLanding {
  readonly frame: number;
  readonly operator: string;
  readonly skillId: string;
  readonly hitId: string;
  /** The logged hit it is pinned to (an index of the fixture's hits), absent: unpinned. */
  readonly ref?: number | string;
}

/** What FIRST_IN_FRAME's tiers read of a landing's applications (schedule.ts consumerOperators): a consumption, a forced reaction. */
const TIERED = /^(consumeInfliction|forcedReaction)\b/;

/**
 * How many frames of a replay two operators' acting landings meet at with no log or bars order between them (`meets`),
 * and of those, how many have a landing that consumes an infliction or forces a reaction (`tiered`). `applies`: a
 * landing's kit applications (empty: none); `recorded`: whether the replay's status record names the operator at the
 * frame; `loggedMs`: a pinned landing's logged ms; `barOrdered`: whether the bars order its logged hit.
 */
export function orderMeets(hits: readonly MeetLanding[], o: { readonly applies: (h: MeetLanding) => readonly string[]; readonly recorded: (frame: number, operator: string) => boolean; readonly loggedMs: (ref: number) => number | undefined; readonly barOrdered: (ref: number) => boolean }): { readonly meets: number; readonly tiered: number } {
  const byFrame = new Map<number, MeetLanding[]>();
  for (const h of hits) if (!h.skillId.startsWith("reaction:")) byFrame.set(h.frame, [...(byFrame.get(h.frame) ?? []), h]);
  let n = 0;
  let tiered = 0;
  for (const [frame, hs] of byFrame) {
    const withKit = new Set(hs.filter((h) => o.applies(h).length > 0).map((h) => h.operator));
    const acting = hs.filter((h) => o.applies(h).length > 0 || (!withKit.has(h.operator) && o.recorded(frame, h.operator)));
    const ops = [...new Set(acting.map((h) => h.operator))];
    if (ops.length !== 2) continue;
    const pinned = (op: string) => acting.filter((h) => h.operator === op && h.ref !== undefined).map((h) => Number(h.ref));
    const [pa, pb] = [pinned(ops[0] as string), pinned(ops[1] as string)];
    if (pa.length && pb.length && new Set([...pa, ...pb].map((r) => o.loggedMs(r))).size !== 1) continue;
    if (pa.some(o.barOrdered) && pb.some(o.barOrdered)) continue;
    n++;
    if (hs.some((h) => o.applies(h).some((a) => TIERED.test(a)))) tiered++;
  }
  return { meets: n, tiered };
}

/**
 * Every hit object in a kit with its applications, by `skill|hit` and by `hit` alone (a trigger's hits): the probe's
 * appliesOf, for orderMeets' `applies`.
 */
export function kitApplies(kit: unknown): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const walk = (x: unknown, skill: string | undefined): void => {
    if (Array.isArray(x)) return x.forEach((y) => walk(y, skill));
    if (!x || typeof x !== "object") return;
    const obj = x as Record<string, unknown>;
    const s = typeof obj.skillId === "string" ? obj.skillId : typeof obj.skill === "string" ? obj.skill : skill;
    if (typeof obj.id === "string" && Array.isArray(obj.applies)) {
      const a = (obj.applies as { kind: string; element?: string; status?: string }[]).map((p) => `${p.kind}${p.element ? ` ${p.element}` : ""}${p.status ? ` ${p.status}` : ""}`);
      if (s) out.set(`${s}|${obj.id}`, a);
      if (!out.has(obj.id)) out.set(obj.id, a);
    }
    for (const v of Object.values(obj)) walk(v, s);
  };
  walk(kit, undefined);
  return out;
}
