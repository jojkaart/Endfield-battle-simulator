// Who acts in the lean core, when, and what a cast's path is, one made-up kit each as in tests/lean-rules.test.ts.
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import type { KitTrigger } from "@efsim/engine";
import { builtCore } from "@efsim/lean";
import { gives, hitOf, onCast, play, raises, strike, when, type Act, type Kit, type Landed } from "./helpers/lean-rules.ts";

builtCore();

const none: Act = { kind: "battle", hits: [] };
const standsStill = (frames: number): Act => ({ kind: "ultimate", hits: [], timing: { slowdowns: [{ from: 0, scales: new Array<number>(frames).fill(0) }] } });
const onBattleHit: KitTrigger["on"] = { event: "hit", kinds: ["battle"] };
/** A trigger with a hit of its own on the frame it acts. */
const hits = (id: string, on: KitTrigger["on"], more: Partial<KitTrigger> = {}): KitTrigger =>
  when(id, on, { kind: "hits", hits: [hitOf(id, { frames: [0], damageType: "none" })] }, { skill: "a.none", ...more });
const framesOf = (landed: readonly Landed[], hit: string) => landed.filter(([, what]) => what.endsWith(` ${hit}`)).map(([frame]) => frame);

describe("a trigger", () => {
  /** The frames it acts on when these skills are pressed. */
  const acts = (trigger: KitTrigger, presses: readonly (readonly [number, string])[], skills: Kit["skills"] = {}) =>
    framesOf(play({ a: { skills: { strike, none, ...skills }, triggers: [trigger] }, b: { skills: { strike, burst: standsStill(20) } } }, presses).landed, trigger.id);

  it("acts again on the frame its cooldown is over, and not before", () => {
    const strikes = [0, 29, 30, 60].map((frame) => [frame, "a.strike"] as const);
    expect(acts(hits("more", onCast("battle"), { cooldown: 1 }), strikes)).toEqual([0, 30, 60]);
  });

  it("waits longer by the stops of the world only where its cooldown is on that clock, the one it starts in included", () => {
    const cooldown = (cooldownClock?: "world") => hits("more", onCast("battle"), { cooldown: 1, ...(cooldownClock ? { cooldownClock } : {}) });
    const burst = standsStill(20);
    const before = [[0, "a.strike"], [10, "a.burst"], [30, "a.strike"], [50, "a.strike"]] as const;
    const inside = [[0, "a.burst"], [10, "a.none"], [40, "a.none"], [50, "a.none"]] as const;
    expect([acts(cooldown(), before, { burst }), acts(cooldown("world"), before, { burst })]).toEqual([[0, 30], [0, 50]]);
    expect([acts(cooldown(), inside, { burst }), acts(cooldown("world"), inside, { burst })]).toEqual([[10, 40], [10, 50]]);
  });

  it("has a cooldown for each operator who sets it off, where the kit says so", () => {
    const strikes = [[0, "a.strike"], [10, "b.strike"], [20, "a.strike"]] as const;
    const byAnyone = { by: "anyone", cooldown: 1 } as const;
    expect(acts(hits("more", onBattleHit, byAnyone), strikes)).toEqual([5]);
    expect(acts(hits("more", onBattleHit, { ...byAnyone, cooldownPer: "eventSubject" }), strikes)).toEqual([5, 15]);
  });

  it("acts once a cast or once a fight, where the kit says so", () => {
    const twice: Act = { kind: "battle", hits: [{ at: 5 }, { at: 8 }] };
    const at = (more: Partial<KitTrigger>) => acts(hits("more", onBattleHit, more), [[0, "a.twice"], [31, "a.twice"]], { twice });
    expect([at({}), at({ maxPerCast: 1 }), at({ maxCount: 1 })]).toEqual([[5, 8, 36, 39], [5, 36], [5]]);
  });

  it("is on cooldown when a trigger before it on the same event has set it off already", () => {
    const first = when("first", onBattleHit, { kind: "hits", now: true, hits: [hitOf("inner", { frames: [0], damageType: "combo" })] }, { skill: "a.none" });
    const second = hits("second", { event: "hit", kinds: ["battle", "combo"] }, { cooldown: 0.1 });
    const { landed } = play({ a: { skills: { strike, none }, triggers: [first, second] } }, [[0, "a.strike"]]);
    expect(landed.map(([, what]) => what)).toEqual(["a.strike 1", "a.none inner", "a.none second"]);
  });

  it("draws its chance only where it could act, and starts no cooldown when it doesn't", () => {
    const strikes = [0, 10, 20, 30, 40, 50, 60, 70].map((frame) => [frame, "a.strike"] as const);
    // With the fight's seed the second draw misses, and the fifth.
    expect(acts(hits("more", onCast("battle"), { chance: 0.5 }), strikes)).toEqual([0, 20, 30, 50, 60, 70]);
    expect(acts(hits("more", onCast("battle"), { chance: 0.5, cooldown: 1 }), strikes)).toEqual([0, 40, 70]);
  });

  it("acts at the fight's start, before anything lands", () => {
    const { duration: _none, ...always } = raises("always", 0.5, { target: "team" });
    const kits = { a: { skills: { strike } }, b: { buffs: [always], triggers: [when("start", { event: "fightStart" }, gives("always"))] } };
    expect(play(kits, [[0, "a.strike"]]).landed).toEqual([[5, "a.strike 1", 1.5]]);
  });

  it("acts on what the controlled operator does, where the kit says so", () => {
    const strikes = [[0, "a.strike"], [20, "b.strike"]] as const;
    expect(acts(hits("more", onBattleHit, { by: "controlled" }), strikes)).toEqual([5]);
  });

  it("acts some frames after a hit on its own operator's clock", () => {
    const later = hits("more", onBattleHit, { delay: 10 });
    expect(acts(later, [[0, "a.strike"], [8, "a.burst"]], { burst: standsStill(20) })).toEqual([15]);
    expect(acts(later, [[0, "a.strike"], [8, "b.burst"]])).toEqual([35]);
  });

  it("acts before the hits of its frame, or after them where the kit says so", () => {
    const twice: Act = { kind: "battle", hits: [{ at: 5 }, { at: 5 }] };
    const damages = (on: KitTrigger["on"], more: Partial<KitTrigger>) =>
      play({ a: { skills: { twice }, buffs: [raises("late", 0.5)], triggers: [when("late", on, gives("late"), more)] } }, [[0, "a.twice"]]).landed.map(([, , damage]) => damage);
    expect([damages(onCast("battle"), { delay: 5 }), damages(onCast("battle"), { delay: 5, afterHits: true })]).toEqual([[1.5, 1.5], [1, 1]]);
    expect([damages(onBattleHit, {}), damages(onBattleHit, { afterHits: true })]).toEqual([[1, 1.5], [1, 1]]);
  });
});
