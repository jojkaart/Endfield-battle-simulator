// Who acts in the lean core, when, and what a cast's path is, one made-up kit each as in tests/lean-rules.test.ts.
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import type { Element, KitTrigger, SkillType } from "@efsim/engine";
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

  it("acts for everyone healed, by who heals whom with which kind of skill", () => {
    const heals = (target: "self" | "controlled" | "team"): KitTrigger => when("heals", onCast("battle"), { kind: "heal", target });
    /** How often a trigger of b's acts when b heals. */
    const times = (target: "self" | "controlled" | "team", on: KitTrigger["on"], more: Partial<KitTrigger> = {}) =>
      framesOf(play({ a: { skills: { none } }, b: { skills: { none }, triggers: [heals(target), hits("more", on, { skill: "b.none", ...more })] } }, [[0, "b.none"]]).landed, "more").length;
    expect((["self", "controlled", "team"] as const).map((target) => times(target, { event: "heal" }))).toEqual([1, 1, 2]);
    expect((["self", "controlled", "team"] as const).map((target) => times(target, { event: "heal", toOthers: true }))).toEqual([0, 1, 1]);
    expect((["self", "controlled", "team"] as const).map((target) => times(target, { event: "heal", toOwner: true }))).toEqual([1, 0, 1]);
    expect([times("team", { event: "heal" }, { cooldown: 1 }), times("team", { event: "heal" }, { cooldown: 1, cooldownPer: "eventSubject" })]).toEqual([1, 2]);
  });

  it("can heal who set it off", () => {
    const back = when("back", onBattleHit, { kind: "heal", target: "eventOperator", healKind: "battle" }, { by: "anyone" });
    const kits = { a: { skills: { strike } }, b: { skills: { strike, none }, triggers: [back, hits("more", { event: "heal", kinds: ["battle"], toOwner: true }, { skill: "b.none" })] } };
    expect(framesOf(play(kits, [[0, "a.strike"], [20, "b.strike"]]).landed, "more")).toEqual([25]);
  });

  it("hears a heal by the kind of the skill that heals", () => {
    const kinds = ["basic", "battle", "combo", "ultimate"] as const;
    const heard = (healed: SkillType, asked: SkillType) => {
      const heals: Act = { kind: healed, hits: [{ heals: "self" }] };
      const triggers = [hits("more", { event: "heal", kinds: [asked] }, { by: "anyone" })];
      return framesOf(play({ a: { skills: { none }, triggers }, b: { skills: { heals } } }, [[0, "b.heals"]]).landed, "more").length > 0;
    };
    expect(kinds.map((healed) => kinds.filter((asked) => heard(healed, asked)))).toEqual(kinds.map((kind) => [kind]));
  });

  it("acts on a hit that heals, after what else the hit sets off", () => {
    const heals: Act = { kind: "battle", hits: [{ heals: "self" }] };
    const triggers = [hits("healed", { event: "heal", toOwner: true }), hits("hit", onBattleHit)];
    const { landed } = play({ a: { skills: { heals, none }, triggers }, b: {} }, [[0, "a.heals"]]);
    expect(landed.map(([, what]) => what)).toEqual(["a.heals 1", "a.none hit", "a.none healed"]);
  });

  it("can ask for a buff on whoever sets it off", () => {
    const always = { ...raises("always", 0.5, { gameBuff: "blessing", duration: 100 }) };
    const frames = (condition: NonNullable<KitTrigger["if"]>) => {
      const triggers = [when("start", { event: "fightStart" }, gives("always")), hits("more", onBattleHit, { by: "anyone", if: { eventOperator: condition } })];
      return framesOf(play({ a: { skills: { strike, none }, buffs: [always], triggers }, b: { skills: { strike } } }, [[0, "a.strike"], [20, "b.strike"]]).landed, "more");
    };
    expect([frames({ operatorBuff: "blessing" }), frames({ not: { operatorBuff: "blessing" } })]).toEqual([[5], [25]]);
    expect([frames({ operatorModifier: { zone: "damageBonus" } }), frames({ operatorModifier: { zone: "amp" } })]).toEqual([[5], []]);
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

describe("what a trigger does to its own operator's skills", () => {
  /** Hits at 5 and 25, and what a trigger does on its first. */
  const long: Act = { kind: "battle", hits: [{}, { at: 25 }], timing: { durationFrames: 60 } };
  const onFirst = (action: KitTrigger["do"][number], more: Partial<KitTrigger> = {}) => when("does", { event: "hit", kinds: ["battle"], skills: ["a.long"] }, action, { maxCount: 1, ...more });
  const landsOf = (kit: Kit, presses: readonly (readonly [number, string])[] = [[0, "a.long"]]) => play({ a: { ...kit, skills: { long, ...kit.skills } } }, presses).landed.map(([frame, what]) => [frame, what] as const);

  it("casts one that follows by itself: it replaces the running one, whose buffs end, and costs nothing", () => {
    const next: Act = { kind: "battle", sp: 100, energy: 50, cooldown: 10, followUpOnly: true, hits: [{}] };
    const kit: Kit = { skills: { long, next, none }, triggers: [onFirst({ kind: "cast", skill: "a.next" }), hits("told", { event: "cast", kinds: ["battle"], followUp: true })] };
    const { landed, state } = play({ a: kit }, [[0, "a.long"]]);
    expect(landed.map(([frame, what]) => [frame, what])).toEqual([[5, "a.long 1"], [5, "a.none told"], [10, "a.next 1"]]);
    expect(state).toEqual(play({ a: { ...kit, skills: { long, next: { ...next, sp: 0, energy: 0, cooldown: 0 }, none } } }, [[0, "a.long"]]).state);
  });

  it("goes on at a later frame from any frame of a part of it", () => {
    const jump = { kind: "jump", skill: "a.long", from: 5, until: 10, to: 20 } as const;
    expect(landsOf({ triggers: [onFirst(jump)] })).toEqual([[5, "a.long 1"], [10, "a.long 2"]]);
    expect(landsOf({ triggers: [onFirst({ ...jump, from: 6 })] })).toEqual([[5, "a.long 1"], [25, "a.long 2"]]);
    expect(landsOf({ triggers: [onFirst(jump, { delay: 5 })] })).toEqual([[5, "a.long 1"], [25, "a.long 2"]]);
    expect(landsOf({ triggers: [onFirst({ ...jump, to: 5, until: 6 })] })).toEqual([[5, "a.long 1"], [25, "a.long 2"]]);
  });

  it("ends it, and takes back hits of another trigger still to come", () => {
    expect(landsOf({ triggers: [onFirst({ kind: "endAction" })] })).toEqual([[5, "a.long 1"]]);
    const volley = when("volley", onCast("battle"), { kind: "hits", hits: [hitOf("volley", { frames: [3, 9], count: 2, damageType: "none" })] }, { skill: "a.none" });
    expect(landsOf({ skills: { none }, triggers: [volley, onFirst({ kind: "cancelHits", trigger: "volley" })] })).toEqual([[3, "a.none volley"], [5, "a.long 1"], [25, "a.long 2"]]);
  });

  it("does one of several things, each as often as its weight says", () => {
    const option = (name: string, weight: number) => ({ weight, do: [{ kind: "hits", hits: [hitOf(name, { frames: [0], damageType: "none" })] }] }) as const;
    const choose = when("choose", onBattleHit, { kind: "choose", options: [option("never", 0), option("often", 3), option("seldom", 1)] }, { skill: "a.none" });
    const presses = Array.from({ length: 40 }, (_, i) => [i * 10, "a.strike"] as const);
    const { landed } = play({ a: { skills: { none, strike }, triggers: [choose] } }, presses);
    const [never, often, seldom] = ["never", "often", "seldom"].map((name) => framesOf(landed, name).length) as [number, number, number];
    expect([never, often + seldom]).toEqual([0, 40]);
    expect(often).toBeGreaterThan(seldom);
    expect(seldom).toBeGreaterThan(0);
  });
});

describe("whom the player controls", () => {
  const takes: Act = { kind: "ultimate", energy: 0, hits: [], takesControl: true, timing: { durationFrames: 10, exclusiveFrames: 10 } };
  const attack = { kind: "basic", timing: { inputMap: ["none"] } } as const;
  /** The frames a trigger of a's acts on, whose every strike and b's come before and after b takes control. */
  const acts = (trigger: KitTrigger, more: Partial<Kit> = {}) => {
    const presses = [[0, "a.strike"], [30, "b.strike"], [60, "b.takes"], [90, "a.strike"], [120, "b.strike"]] as const;
    return framesOf(play({ a: { skills: { strike, none }, triggers: [trigger], ...more }, b: { skills: { strike, takes } } }, presses).landed, trigger.id);
  };

  it("is whose ultimate takes control, from then on: the one before attacks by themselves again after a while, and they no more", () => {
    const skills = { attack, takes };
    const { landed } = play({ a: { skills }, b: { skills } }, [[250, "b.takes"], [400, "b.takes"]], { durationFrames: 600 });
    const [ofA, ofB] = ["a.attack 1", "b.attack 1"].map((hit) => landed.filter(([, what]) => what === hit).map(([frame]) => frame)) as [number[], number[]];
    expect(ofA.length).toBeGreaterThan(1);
    expect(ofA[0]).toBeGreaterThan(260);
    expect(ofB[0]).toBeLessThan(250);
    expect(ofB.at(-1)).toBeLessThan(260);
  });

  it("is asked by conditions, triggers and heals as they come, and by a Final Strike's Stagger", () => {
    expect(acts(hits("more", onBattleHit, { if: { controlled: true } }))).toEqual([5]);
    expect(acts(hits("more", onBattleHit, { by: "controlled" }))).toEqual([5, 125]);
    const heals = when("heals", onCast("battle"), { kind: "heal", target: "controlled" });
    expect(acts(hits("more", { event: "heal", toOwner: true }), { triggers: [heals, hits("more", { event: "heal", toOwner: true })] })).toEqual([0]);
    const staggers = { ...strike, hits: [{ poise: 10, poiseControlledOnly: true }] };
    const bar = (presses: readonly (readonly [number, string])[]) => play({ a: { skills: { staggers } }, b: { skills: { takes } } }, presses).state.stagger;
    expect(bar([[0, "a.staggers"], [30, "b.takes"], [60, "a.staggers"]])).toEqual(bar([[0, "a.staggers"], [30, "b.takes"]]));
  });
});

describe("the enemy", () => {
  /** The frames of its first five minutes on which a's trigger on them acts. */
  const heard = (on: KitTrigger["on"], presses: readonly (readonly [number, string])[] = [], skills: Kit["skills"] = {}, enemy = "eny_0051_rodin") => {
    const enemyActions = [{ kind: "attack", typical: true }, { kind: "charge", typical: true }] as const;
    const byAll = on.event === "enemyCharge" ? "anyone" : "self";
    const target = { enemy, level: 90 };
    return framesOf(play({ a: { skills: { none, ...skills }, triggers: [hits("more", on, { by: byAll })] } }, presses, { target, enemyActions, durationFrames: 9000 }).landed, "more");
  };

  it.each([["eny_0051_rodin", "fire"], ["eny_0082_hsbear", "natural"], ["eny_0090_wgabyss", "cryst"]] as const)("attacks everyone with the elements its skills have, one skill after the other: %s", (enemy, element) => {
    const of = (elements?: readonly Element[]) => heard({ event: "attacked", ...(elements && { elements }) }, [], {}, enemy);
    const [all, arts, physical] = [of(), of([element]), of(["physical"])];
    expect(arts.length).toBeGreaterThan(0);
    expect([...arts, ...physical].sort((a, b) => a - b)).toEqual(all);
  });

  it("charges now and then", () => {
    expect(heard({ event: "enemyCharge" }).length).toBeGreaterThan(0);
  });

  it("comes later by what stops the world, and by its own freeze", () => {
    const [first = 0, second = 0] = heard({ event: "attacked" });
    const freezes: Act = { kind: "battle", hits: [{ at: 0, applies: [{ kind: "control", status: "stare", seconds: 1, freezes: true }] }] };
    expect(heard({ event: "attacked" }, [[first - 10, "a.burst"]], { burst: standsStill(20) }).slice(0, 2)).toEqual([first + 20, second + 20]);
    expect(heard({ event: "attacked" }, [[first - 10, "a.freezes"]], { freezes }).slice(0, 2)).toEqual([first + 30, second + 30]);
  });
});
