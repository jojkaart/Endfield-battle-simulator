// The scheduled list (engine timeline/schedule.ts): the order of what's due at one frame (IN_FRAME, dueBefore), and
// the one pass each that shifts a clock, ends a cast and jumps on a cast's timeline for every kind of item.
import { describe, expect, it } from "vitest";
import { simulate } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { readScenario } from "../packages/cli/src/simulate.ts";
import { cancelCast, consumerOperators, dueBefore, IN_FRAME, jumpCast, shiftClock, skippedBy, stepOf, onOperator } from "../packages/engine/src/timeline/schedule.ts";
import type { BattleEvent } from "@efsim/engine";
import type { Scheduled } from "../packages/engine/src/timeline/state.ts";

const A = "op_a";
const B = "op_b";
const cast = (operator: string, index: number) => ({ operator, index });
const hit = (frame: number, operator: string, extra: Partial<Extract<Scheduled, { kind: "hit" }>> = {}): Scheduled => ({ kind: "hit", frame, clock: { operator }, operator, skillId: "s", hitId: "h", sp: 0, ...extra });
const event: BattleEvent = { type: "fightStart", frame: 0, operator: A };
const action = (frame: number, extra: Partial<Extract<Scheduled, { kind: "action" }>> = {}): Scheduled => ({ kind: "action", frame, clock: { operator: A }, owner: A, trigger: "t", event, origin: null, ...extra });
const energy = (frame: number, extra: Partial<Extract<Scheduled, { kind: "energy" }>> = {}): Scheduled => ({ kind: "energy", frame, clock: { operator: A }, cast: cast(A, 0), operator: B, amount: 1, ...extra });
const jump = (frame: number, index = 0): Scheduled => ({ kind: "jump", frame, clock: { operator: A }, cast: cast(A, index), operator: A, from: 10, to: 20 });
const burst = (frame: number): Scheduled => ({ kind: "burst", frame, clock: "enemy", event: { kind: "burst", operator: A, element: "fire" }, fromKind: "battle" });
const enemyAction = (frame: number): Scheduled => ({ kind: "enemyAction", frame, clock: "enemy", act: "attack", target: "controlled", element: "physical" });

/** The order a list's items run in (as advance picks them: the first by dueBefore, ties to the earlier in the list). */
function runOrder(list: readonly Scheduled[], orderAt?: Parameters<typeof dueBefore>[2], consumers?: Parameters<typeof dueBefore>[3]): Scheduled[] {
  const left = [...list];
  const out: Scheduled[] = [];
  while (left.length) {
    let i = 0;
    left.forEach((x, j) => {
      if (dueBefore(x, left[i] as Scheduled, orderAt, consumers)) i = j;
    });
    out.push(...left.splice(i, 1));
  }
  return out;
}

describe("the order within a frame", () => {
  it("runs the steps of a frame in the table's order, whatever order they were scheduled in", () => {
    const items = [jump(5), action(5, { afterHits: true }), hit(5, A), enemyAction(5), energy(5), action(5), burst(5)];
    const steps = runOrder(items).map(stepOf);
    expect(steps).toEqual(IN_FRAME.filter((s) => steps.includes(s)));
    expect(steps).toEqual(["burst", "action", "energy", "enemyAction", "hit", "afterHits", "jump"]);
  });

  it("runs an earlier frame first, whatever its step", () => {
    expect(runOrder([burst(6), jump(5)]).map((x) => x.frame)).toEqual([5, 6]);
  });

  it("orders hits at one frame by operator ID, the rest of one step by when they were scheduled", () => {
    const [b1, a1, a2] = [hit(5, B, { hitId: "b1" }), hit(5, A, { hitId: "a1" }), hit(5, A, { hitId: "a2" })];
    expect(runOrder([b1, a1, a2] as Scheduled[])).toEqual([a1, a2, b1]);
    const [x, y] = [action(5, { trigger: "x" }), action(5, { trigger: "y" })];
    expect(runOrder([y, x] as Scheduled[])).toEqual([y, x]);
  });

  // Round 35 (the backlog-after-round-34 point 2): a probe's order at a frame (TimelineScenario.orderAt).
  it("puts a frame's listed operators first where a replay names an order there, after the logged ms and bars", () => {
    const [b1, a1] = [hit(5, B, { hitId: "b1" }), hit(5, A, { hitId: "a1" })];
    expect(runOrder([a1, b1], { 5: [B, A] })).toEqual([b1, a1]);
    // Another frame's order, or none: the operator ID.
    expect(runOrder([b1, a1], { 6: [B, A] })).toEqual([a1, b1]);
    // An unlisted operator after the listed ones; actions and bursts by their owner and inflicter.
    const c1 = hit(5, "op_c", { hitId: "c1" });
    expect(runOrder([a1, b1, c1], { 5: ["op_c"] })).toEqual([c1, a1, b1]);
    const [xa, xb] = [action(5, { owner: A, trigger: "x" }), action(5, { owner: B, trigger: "y" })];
    expect(runOrder([xa, xb], { 5: [B] })).toEqual([xb, xa]);
    // The logged ms and the bars still come first: an order at the frame doesn't undo the log's.
    const [pa, pb] = [hit(5, A, { pinned: true, loggedMs: 160 }), hit(5, B, { pinned: true, loggedMs: 170 })];
    expect(runOrder([pb, pa], { 5: [B, A] })).toEqual([pa, pb]);
    const [qa, qb] = [hit(5, A, { pinned: true, loggedMs: 160, loggedOrder: 0 }), hit(5, B, { pinned: true, loggedMs: 160, loggedOrder: 1 })];
    expect(runOrder([qb, qa], { 5: [B, A] })).toEqual([qa, qb]);
  });

  // Round 39 (fc63 84.13 s): an operator consuming an infliction at a frame goes before the others there.
  it("runs the hits of an operator that consumes an infliction at the frame before other operators', its own in order", () => {
    const kits = new Map([[B, { skills: [{ skillId: "s", hits: [{ id: "shot" }, { id: "burst", applies: [{ kind: "consumeInfliction", elements: ["natural"], stacks: 1 }] }] }] }]]) as unknown as Parameters<typeof consumerOperators>[0]["kits"];
    const [a1, b1, b2, c1] = [hit(5, A, { hitId: "array" }), hit(5, B, { hitId: "shot" }), hit(5, B, { hitId: "burst" }), hit(5, "op_c", { hitId: "c1" })];
    const consumers = consumerOperators({ kits }, [a1, b1, b2, c1], 5);
    expect([...(consumers.get(5)?.keys() ?? [])]).toEqual([B]);
    // B's shot (no consumption of its own) keeps its place before B's burst; A and op_c by ID after B.
    expect(runOrder([c1, a1, b1, b2], undefined, consumers)).toEqual([b1, b2, a1, c1]);
    // Another frame: the operator ID.
    expect(runOrder([b1, a1], undefined, consumerOperators({ kits }, [hit(6, B, { hitId: "burst" })], 6))).toEqual([a1, b1]);
    // A probe's order still comes first.
    expect(runOrder([b1, a1], { 5: [A] }, consumers)).toEqual([a1, b1]);
  });
});

describe("one pass per change for every kind of item", () => {
  it("shifts what's on a clock after the start, with its launch, but not a pinned item", () => {
    const list = [hit(10, A, { detached: true, launchAt: 8 }), hit(10, A, { pinned: true }), hit(10, B), action(3), burst(10)];
    const out = shiftClock(list, (c) => onOperator(c, A), 5, 4);
    expect(out.map((x) => x.frame)).toEqual([14, 10, 10, 3, 10]);
    expect(out[0]?.launchAt).toBe(12);
    expect(shiftClock(list, (c) => c === "enemy", 5, 4).map((x) => x.frame)).toEqual([10, 10, 10, 3, 14]);
  });

  it("ends a cast: drops what it still had to do, keeps what's on its way and its launched detached items", () => {
    const own = { cast: cast(A, 0) };
    const list = [
      hit(12, A, own), // dropped
      hit(12, A, { ...own, detached: true }), // on its way from the start
      hit(12, A, { ...own, detached: true, launchAt: 9 }), // launched by frame 10
      hit(12, A, { ...own, detached: true, launchAt: 11 }), // not launched yet: dropped
      action(12, own), // dropped
      energy(12), // the same cast's: dropped
      energy(12, { detached: true }), // kept
      jump(10), // a jump of the cast goes even at the end's own frame
      hit(12, A, { cast: cast(A, 1) }), // another cast's
    ];
    const kept = cancelCast(list, A, 0, 10);
    expect(list.map((x) => kept.includes(x))).toEqual([false, true, true, false, false, false, true, false, true]);
  });

  it("jumps on a cast: drops what's bound to it in the skipped frames, pulls the rest in, leaves pinned and other casts' items", () => {
    const own = { cast: cast(A, 0) };
    const list = [
      hit(12, A, own), // skipped
      hit(30, A, own), // after: 10 sooner
      hit(12, A, { ...own, pinned: true }), // pinned: stays
      hit(40, A, { ...own, detached: true, launchAt: 15 }), // its launch is skipped: dropped
      hit(40, A, { ...own, detached: true, launchAt: 25 }), // launch after: both sooner
      hit(40, A, { ...own, detached: true }), // on its way from the start
      action(30, own),
      hit(30, B, { cast: cast(B, 0) }),
    ];
    const out = jumpCast(list, A, 0, 10, 10);
    expect(out.map((x) => [x.frame, x.launchAt])).toEqual([[20, undefined], [12, undefined], [30, 15], [40, undefined], [20, undefined], [30, undefined]]);
  });

  // Round 55 (the round-53-laevatain report point 3): what a jump skips as one predicate, jumpCast's and replayCast's
  // check of a jump inside a part an earlier kept jump skips. The replay's JUMPDROP still judges a logged landing by
  // its own frame: skippedBy there is docs/tried/2026-12-06-launched-landing-no-jumpdrop.diff (held back, hold-outs
  // worse).
  it("skippedBy is jumpCast's rule (a launched hit by its launch, a detached item never, a cast-bound hit by its frame)", () => {
    const own = { cast: cast(A, 0) };
    const jump = { at: 30, length: 50 };
    // Cast-bound: inside (30, 80); at the jump's own frame it comes first (a jump comes after everything else in its frame).
    expect([29, 30, 31, 79, 80].map((f) => skippedBy(jump, hit(f, A, own)))).toEqual([false, false, true, true, false]);
    // Launched before the jump (the Magma Fragment's ticks, at 4), landing inside: never skipped; launched inside: skipped.
    expect(skippedBy(jump, hit(40, A, { ...own, detached: true, launchAt: 4 }))).toBe(false);
    expect(skippedBy(jump, hit(90, A, { ...own, detached: true, launchAt: 40 }))).toBe(true);
    // Detached from the start: never.
    expect(skippedBy(jump, hit(40, A, { ...own, detached: true }))).toBe(false);
    // jumpCast drops exactly what skippedBy says.
    const list = [hit(31, A, own), hit(40, A, { ...own, detached: true, launchAt: 4 }), hit(90, A, { ...own, detached: true, launchAt: 40 }), hit(40, A, { ...own, detached: true }), hit(100, A, own)];
    const kept = jumpCast(list, A, 0, jump.at, jump.length);
    expect(kept.length).toBe(list.filter((x) => !skippedBy(jump, x)).length);
    expect(kept.map((x) => x.frame)).toEqual([40, 40, 50]);
  });
});

describe("a cast's hits at one frame", () => {
  const data = loadGameData();
  it("land in kit order, whatever another cast's jumps did (akekuri-laevatain: Laevatain's battle skill at frame 797)", () => {
    // Before 2026-10-25 a jump on any cast rebuilt the hit list with every detached hit not launched yet at its end,
    // so Laevatain's Combustion `dot` (launched at frame 4) landed after `empowered_extra` at the same frame.
    const r = simulate(data, readScenario(new URL("../examples/akekuri-laevatain.scenario.json", import.meta.url).pathname));
    expect(r.hits.filter((h) => h.frame === 797 && h.skillId === "chr_0016_laevat_normal_skill").map((h) => h.hitId)).toEqual(["dot", "empowered_extra"]);
  });
});
