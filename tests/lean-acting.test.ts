// Who acts in the lean core, when, and what a cast's path is, one made-up kit each as in tests/lean-rules.test.ts.
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import type { Element, KitTrigger, SkillType } from "@efsim/engine";
import { builtCore } from "@efsim/lean";
import { gives, grid, hitOf, onCast, play, press, raises, strike, when, type Act, type Kit, type Landed } from "./helpers/lean-rules.ts";

builtCore("checked");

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

  it("ends it", () => {
    expect(landsOf({ triggers: [onFirst({ kind: "endAction" })] })).toEqual([[5, "a.long 1"]]);
  });

  // Known model error 7 until round 129 (Liino's volley and her combo): what ends the launcher takes back a volley not
  // thrown yet, never one in the air.
  it("keeps a volley in the air when its launcher ends, and drops one not thrown yet", () => {
    const launching: NonNullable<Kit["buffs"]>[number] = { id: "launching", label: "launching", target: "self", modifiers: [] };
    const begins = when("begins", onCast("battle"), { kind: "buff", buff: "launching" });
    const volley = (delay: number) => when("volley", onCast("battle"), { kind: "hits", if: { buffActive: "launching" }, hits: [hitOf("volley", { frames: [3, 9], count: 2, damageType: "none" })] }, { skill: "a.none", delay });
    const shot = (delay: number) => landsOf({ skills: { none }, buffs: [launching], triggers: [begins, volley(delay), onFirst({ kind: "endBuff", buff: "launching" })] }).filter(([, what]) => what === "a.none volley").map(([frame]) => frame);
    // The hit on frame 5 ends the launcher: thrown at 4 both land, at 6 neither.
    expect([shot(4), shot(6)]).toEqual([[7, 13], []]);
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

  it("does none of several things that all weigh nothing", () => {
    const more = { kind: "hits", hits: [hitOf("more", { frames: [0] })] } as const;
    const choose = when("choose", onCast("battle"), { kind: "choose", options: [{ weight: 0, do: [more] }] }, { skill: "a.none" });
    expect(play({ a: { skills: { none, strike }, triggers: [choose] } }, [[0, "a.strike"]]).landed).toEqual([[5, "a.strike 1", 1]]);
  });
});

describe("a skill's way into another", () => {
  const on = (buff: string) => ({ buffActive: buff });
  const givesOn = (kind: "battle" | "ultimate", buff: string) => when(`${kind}.${buff}`, onCast(kind), gives(buff));
  /** What a presses, one step after the other. */
  const steps = (kit: Kit, casts: readonly ("basic" | "battle" | "combo" | "ultimate")[]) => press({ a: kit }, casts.map((cast) => ["a", cast] as const)).slice(0, casts.length).map((x) => x.replace("a.", ""));

  it("opens at the first of its marks that no jump skipped", () => {
    const long = (more: Act["timing"]): Act => ({ kind: "combo", hits: [], timing: { durationFrames: 100, exclusiveFrames: 80, interruptibleFrom: [20, 50], ...more } });
    const next: Act = { kind: "battle" };
    expect(steps({ skills: { long: long({}), next } }, ["combo", "battle"])).toEqual(["0 long", "20 next"]);
    // Frame 50 comes on frame 40, and with it skipped, 80 on 50.
    const skips = (to: number) => steps({ skills: { long: long({ jumps: [{ at: 15, to, conditional: false }] }), next } }, ["combo", "battle"]);
    expect([skips(25), skips(55)]).toEqual([["0 long", "40 next"], ["0 long", "40 next"]]);
  });

  // The Stagger on frame 4 stops everybody for 14 frames, and on the same frame the skill jumps to its frame 15.
  const breaks: Act = { ...strike, hits: [{ at: 4, poise: 100_000 }] };
  const jumps = (kind: Act["kind"], from: number): Act => ({ kind, hits: [], timing: { inputMap: ["a.next"], durationFrames: 60, exclusiveFrames: 50, jumps: [{ at: 4, to: 15, conditional: false }], windows: [{ from, to: 30, skills: ["a.next"] }] } });

  it("isn't open yet while a stop holds the skill, though the skill has jumped past it on the stop's first frame", () => {
    const next: Act = { kind: "basic", hits: [], chainStep: true };
    expect(press({ a: { skills: { one: jumps("basic", 4), next } }, b: { skills: { breaks } } }, [["b", "battle"], ["a", "basic"], ["a", "basic"]]).slice(0, 3)).toEqual(["0 b.breaks", "0 a.one", "18 a.next"]);
  });

  it("opens where the jump lands if the jump skips its first frame, whether a stop holds the skill or not", () => {
    const next: Act = { kind: "battle", hits: [] };
    const third = (from: number, first: Act) => press({ a: { skills: { one: jumps("combo", from), next } }, b: { skills: { first } } }, [["b", "battle"], ["a", "combo"], ["a", "battle"]], {}, "frames")[2];
    expect([4, 10, 15, 17].map((from) => third(from, breaks))).toEqual(["18 a.next", "18 a.next", "18 a.next", "20 a.next"]);
    expect([4, 10, 15, 17].map((from) => third(from, none))).toEqual(["4 a.next", "4 a.next", "4 a.next", "6 a.next"]);
  });

  it("opens the same whether the stop begins before the jump, on it or after it", () => {
    grid({ from: [4, 5, 10, 14, 15, 16, 17], stop: [2, 3, 4, 5, 6] }, ({ from, stop }) => {
      const first = { ...breaks, hits: [{ at: stop, poise: 100_000 }] };
      press({ a: { skills: { one: jumps("combo", from), next: strike } }, b: { skills: { first } } }, [["b", "battle"], ["a", "combo"], ["a", "battle"]], {}, "frames");
    });
  });

  /** A chain of two, whose first goes over into the second only under a condition, and into it from frame 25 on anyway. */
  const windows = (conditional: boolean) => [{ from: 3, to: 10, skills: ["a.two"], ...(conditional ? { conditional: true as const } : {}) }, { from: 25, to: 40, skills: ["a.two"] }];
  const chain = (window: Partial<Act>): Record<string, Act> => ({
    one: { kind: "basic", hits: [], timing: { inputMap: ["a.two"], windows: windows(true), exclusiveFrames: 28, durationFrames: 60 }, ...window },
    two: { kind: "basic", hits: [], chainStep: true },
    none,
  });

  it("is open on some frames only where the kit says so, and only when that held as the skill started", () => {
    const kit = (window: Partial<Act>, by: "battle" | "ultimate" = "battle"): Kit => ({ skills: chain(window), buffs: [raises("quick", 0.5)], triggers: [givesOn(by, "quick")] });
    const quick = { windows: [{ from: 3, if: on("quick") }] };
    expect(steps(kit(quick), ["battle", "basic", "basic"])).toEqual(["0 none", "20 one", "23 two"]);
    expect(steps(kit(quick, "ultimate"), ["battle", "basic", "basic"])).toEqual(["0 none", "20 one", "45 two"]);
    expect(steps(kit({}), ["battle", "basic", "basic"])).toEqual(["0 none", "20 one", "45 two"]);
    expect(steps(kit({ windows: [{ from: 3 }] }, "ultimate"), ["battle", "basic", "basic"])).toEqual(["0 none", "20 one", "23 two"]);
  });

  it("leads to another step of the chain once the first one's window is over", () => {
    const step: Act = { kind: "basic", hits: [], chainStep: true };
    const one: Act = { kind: "basic", hits: [], timing: { inputMap: ["a.early", "a.late"], windows: [{ from: 10, to: 15, skills: ["a.early"] }, { from: 16, to: 40, skills: ["a.late"] }], exclusiveFrames: 45, durationFrames: 60 } };
    const skills = { one, early: step, late: step };
    expect(steps({ skills }, ["basic", "basic"])).toEqual(["0 one", "10 early"]);
    const { early: _early, ...rest } = skills;
    expect(steps({ skills: { ...rest, early: { ...step, available: on("quick") } }, buffs: [raises("quick", 1)], triggers: [givesOn("battle", "quick")] }, ["basic", "basic"])).toEqual(["0 one", "16 late"]);
  });

  it("is what a buff makes the attack button, wherever the chain is, a teammate's own attacks included", () => {
    const special: Act = { kind: "basic", hits: [{}], available: on("brings") };
    const kit = (operator: string): Kit => ({
      skills: { one: { kind: "basic", hits: [{}], timing: { inputMap: ["none"] } }, special, strike },
      buffs: [raises("brings", 0.5, { duration: 8, basicAttack: `${operator}.special` })],
      triggers: [when("brings", onCast("battle"), gives("brings"))],
    });
    expect(steps(kit("a"), ["battle", "basic", "basic"]).map((x) => x.replace(/^\d+ /, ""))).toEqual(["strike", "special", "special"]);
    expect(steps(kit("a"), ["basic"])).toEqual(["0 one"]);
    const { landed } = play({ b: kit("b") }, [[0, "b.strike"]], { durationFrames: 600 });
    expect([0, 1, -1].map((place) => landed.at(place)?.[1])).toEqual(["b.strike 1", "b.special 1", "b.one 1"]);
  });

  it("is what the first given of several such buffs makes it, whichever the kit names first", () => {
    const button: Act = { kind: "basic", hits: [] };
    const buffs = ["one", "two"].map((name) => raises(`is ${name}`, 0.5, { basicAttack: `a.${name}` }));
    const triggers = [when("one", onCast("battle"), gives("is one")), when("two", onCast("ultimate"), gives("is two"))];
    const kit: Kit = { skills: { strike, big: { ...none, kind: "ultimate" }, one: button, two: button }, buffs, triggers };
    expect(steps(kit, ["battle", "ultimate", "basic"]).at(-1)).toBe("25 one");
    expect(steps(kit, ["ultimate", "battle", "basic"]).at(-1)).toBe("40 two");
  });

  it("puts all that share its cooldown on theirs, unless it takes theirs alone", () => {
    const shares = (cooldown: number, more: Partial<Act> = {}): Act => ({ kind: "battle", hits: [], cooldown, cooldownGroup: "both", ...more });
    const skills = (more: Partial<Act> = {}): Record<string, Act> => ({ one: shares(4, more), two: shares(6, { kind: "ultimate", energy: 0 }) });
    expect(steps({ skills: skills() }, ["battle", "ultimate"])).toEqual(["0 one", "180 two"]);
    expect(steps({ skills: skills({ cooldownGroupSets: false }) }, ["battle", "ultimate"])).toEqual(["0 one", "0 two"]);
    expect(steps({ skills: skills({ cooldownGroupSets: false }) }, ["ultimate", "battle"])).toEqual(["0 two", "120 one"]);
  });

  it("can run beside it, by what is on as it starts: the running one goes on", () => {
    const running: Act = { kind: "basic", hits: [{ at: 25 }], timing: { durationFrames: 60, exclusiveFrames: 40 } };
    const beside: Act = { kind: "battle", sp: 100, hits: [], beside: { currentAction: { kinds: ["basic"], beforeExclusive: true } }, teamEnergy: [{ frame: 10, ratio: 1 }] };
    const triggers = [true, false].map((beside) => hits(`beside ${beside}`, { event: "cast", kinds: ["battle"], beside }));
    const lands = (at: number) => play({ a: { skills: { running, beside, none }, triggers } }, [[0, "a.running"], [at, "a.beside"]]).landed.map(([frame, what]) => [frame, what]);
    expect(lands(10)).toEqual([[10, "a.none beside true"], [25, "a.running 1"]]);
    expect(lands(39)).toEqual([[25, "a.running 1"], [39, "a.none beside true"]]);
    expect(lands(40)).toEqual([[25, "a.running 1"], [40, "a.none beside false"]]);
    expect(steps({ skills: { running, beside } }, ["basic", "battle"])).toEqual(["0 running", "0 beside"]);
    const whileOn: Act = { ...beside, beside: on("quick") };
    const kit: Kit = { skills: { running, whileOn, big: { ...none, kind: "ultimate" } }, buffs: [raises("quick", 1)], triggers: [givesOn("ultimate", "quick")] };
    expect(steps(kit, ["basic", "battle"])).toEqual(["0 running", "25 whileOn"]);
    expect(steps(kit, ["ultimate", "basic", "battle"])).toEqual(["0 big", "20 running", "20 whileOn"]);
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

  it("lets go of the one before, who attacks later when it was the fight's first frame, or once their own skill is over", () => {
    const first = (presses: readonly (readonly [number, string])[]) => framesOf(play({ a: { skills: { attack, none: { ...none, timing: { durationFrames: 40, exclusiveFrames: 30 } } } }, b: { skills: { takes } } }, presses, { durationFrames: 400 }).landed, "1")[0];
    expect(first([[0, "b.takes"]])).toBe(230);
    expect(first([[1, "b.takes"]])).toBe(111);
    expect(first([[0, "a.none"], [1, "b.takes"]])).toBe(140);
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

  it("counts for a cast's hits as it began, whoever is controlled when they land", () => {
    const ofWhom = { if: { controlled: true }, then: 2, else: 1 } as const;
    const slow: Act = { kind: "battle", hits: [{ at: 40, detached: true, poise: 10, poiseControlledOnly: true, sp: ofWhom, extraScale: [{ if: { controlled: true }, value: 3 }] }] };
    const mine = raises("mine", 1, { modifiers: [{ zone: "damageBonus", value: 1, if: { controlled: true } }] });
    const { landed } = play({ a: { skills: { slow }, buffs: [mine], triggers: [when("mine", onCast("battle"), gives("mine"))] }, b: { skills: { slow, takes } } }, [[0, "a.slow"], [1, "b.slow"], [20, "b.takes"]]);
    // Three times a hit that is twice as strong; its SP and Stagger, which only a.slow gives, are the engine's.
    expect(landed).toEqual([[40, "a.slow 1", 6], [41, "b.slow 1", 1]]);
  });

  it("is asked by a trigger on a Final Strike as that lands", () => {
    const strikes: Act = { kind: "basic", hits: [{ at: 40, detached: true, finalStrike: true }], timing: { inputMap: ["none"] } };
    const heard = hits("more", { event: "hit", finalStrike: true }, { by: "controlled" });
    const more = (presses: readonly (readonly [number, string])[]) => framesOf(play({ a: { skills: { strikes, none }, triggers: [heard] }, b: { skills: { strikes, takes } } }, presses, { durationFrames: 90 }).landed, "more").length;
    expect(more([[0, "a.strikes"]])).toBe(1);
    expect(more([[0, "a.strikes"], [20, "b.takes"]])).toBe(0);
  });

  it("isn't asked by a trigger on a cast where one can take control: the engine asks before it did, the core would after", () => {
    const hears = when("more", onCast("ultimate"), gives("mine"), { by: "controlled" });
    expect(() => play({ a: { skills: { strike }, buffs: [raises("mine", 1)], triggers: [hears] }, b: { skills: { takes } } }, [])).toThrow("the controlled operator's cast where one takes control");
  });

  it("decides how much of a projectile that nobody aims reaches the enemy", () => {
    const follows: Act = { kind: "battle", hits: [{ followsControlled: { melee: 0.5, ranged: 0.5, far: 0.5, close: 0.9 } }] };
    const damages = (presses: readonly (readonly [number, string])[]) => play({ b: { skills: { follows, takes } } }, presses).landed.map(([, , damage]) => damage);
    expect(damages([[0, "b.follows"], [30, "b.takes"], [60, "b.follows"]])).toEqual([0.5, 1]);
    expect(play({ b: { skills: { follows } } }, [[0, "b.follows"]]).landed).toEqual([[5, "b.follows 1", 0.5]]);
    // As it lands, not as it was cast.
    expect(play({ a: { skills: { follows } }, b: { skills: { takes } } }, [[0, "a.follows"], [3, "b.takes"]]).landed).toEqual([[5, "a.follows 1", 0.5]]);
    // The scenario's own share, in place of the kit's.
    expect(play({ b: { skills: { follows } } }, [[0, "b.follows"]], { options: { reachShare: 0.2 } }).landed).toEqual([[5, "b.follows 1", 0.2]]);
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

describe("a slow-down", () => {
  /** What the game's data gives the combos' slow-downs, and the reset of them. */
  const priority = -593023102;
  const slows = (kind: "combo" | "ultimate", frames: number, more: Act["timing"] = {}): Act => {
    const slowdown = { from: 0, scales: new Array<number>(frames).fill(0), ...(kind === "combo" ? { priority } : {}) };
    return { kind, hits: [], timing: { slowdowns: [slowdown], ...more } };
  };
  const resets = slows("combo", 40, { resets: [{ at: 9, priority }] });
  /** Over before that. */
  const brief = slows("combo", 6);
  /** On its way from frame 1 on. */
  const shot: Act = { kind: "battle", hits: [{ at: 30, launch: 1 }] };
  const lands = (presses: readonly (readonly [number, string])[]) => {
    const always = raises("short", 0.5, { target: "team", duration: 29 / 30 });
    const a: Kit = { skills: { shot, resets, brief }, buffs: [always], triggers: [when("short", onCast("battle"), gives("short"))] };
    const { landed } = play({ a, b: { skills: { shot, combo: slows("combo", 40), stop: slows("ultimate", 40) } } }, presses);
    return Object.fromEntries(landed.filter(([frame]) => frame < 100).map(([frame, what]) => [what.replace(/ 1$/, ""), frame]));
  };

  it("ends where a skill resets the combos', its own as another's", () => {
    // Alone it holds b for the 9 frames up to its reset.
    expect(lands([[0, "b.shot"], [10, "a.resets"]])).toEqual({ "b.shot": 39 });
    // Of the 40 frames from 5 on, 14 are over by its frame 9.
    expect(lands([[0, "a.shot"], [5, "b.combo"], [10, "a.resets"]])).toEqual({ "a.shot": 44 });
    // An ultimate's stop goes on.
    expect(lands([[0, "a.shot"], [5, "b.stop"], [10, "a.resets"]])).toEqual({ "a.shot": 70 });
  });

  it("ends there too where it begins before the reset comes", () => {
    // A buff of 29 frames from frame 0 on is over at 38: the 9 of the slow-down that resets, and none of the 40 from 15 on.
    const a: Kit = { skills: { strike, resets }, buffs: [raises("short", 0.5, { target: "team", duration: 29 / 30 })], triggers: [when("short", onCast("battle"), gives("short"), { maxCount: 1 })] };
    const { landed } = play({ a, b: { skills: { strike, combo: slows("combo", 40) } } }, [[0, "a.strike"], [10, "a.resets"], [15, "b.combo"], [35, "b.strike"]]);
    expect(landed.map(([frame, what, damage]) => [frame, what, damage]).filter(([, what]) => what === "b.strike 1")).toEqual([[40, "b.strike 1", 1]]);
  });

  it("gives its time back only to what it held: not to a skill pressed inside it, nor to who had their own combo running", () => {
    expect(lands([[0, "b.combo"], [2, "a.shot"], [10, "a.resets"]])).toEqual({ "a.shot": 32 });
    // a's own combo spared them b's.
    expect(lands([[0, "a.shot"], [2, "a.brief"], [5, "b.combo"], [10, "a.resets"]])).toEqual({ "a.shot": 30 });
  });

  it("gives a teammate's next attack no time back when it began to wait inside it", () => {
    const next = (resets: Act) => {
      const b: Kit = { skills: { strike, one: { kind: "basic", hits: [{}], timing: { inputMap: ["none"] } } } };
      const { landed } = play({ a: { skills: { combo: slows("combo", 40), resets } }, b }, [[0, "a.combo"], [5, "b.strike"], [10, "a.resets"]], { durationFrames: 600 });
      return landed.find(([, what]) => what === "b.one 1")?.[0];
    };
    expect(next(resets)).toBe(next(slows("combo", 9)));
  });
});

describe("the end of a combo's cooldown", () => {
  const combo: Act = { kind: "combo", hits: [], cooldown: 1 };
  const lights = when("lights", { event: "comboCooldownEnded" }, { kind: "openCombo" });
  const ended = hits("ended", { event: "comboCooldownEnded" });
  /** The frames a trigger of a's on it acts on; a's battle skill changes the cooldown so. */
  const ends = (presses: readonly (readonly [number, string])[], change: object = { seconds: 0 }, more: Partial<Kit> = {}) => {
    const changes = when("changes", onCast("battle"), { kind: "cooldown", who: "self", skills: "combo", ...change } as KitTrigger["do"][number]);
    const kit: Kit = { skills: { none, combo, ...more.skills }, stacks: more.stacks ?? [], triggers: [lights, changes, ...(more.triggers ?? [ended])] };
    return framesOf(play({ a: kit, b: { skills: { combo, burst: standsStill(20) }, triggers: [when("lit", onCast("battle"), { kind: "openCombo" })] } }, presses).landed, "ended");
  };

  it("sets off its operator's trigger once for each cooldown, and for none that never began", () => {
    expect(ends([])).toEqual([]);
    expect(ends([[0, "a.combo"]])).toEqual([30]);
    expect(ends([[0, "a.combo"], [50, "a.combo"]])).toEqual([30, 80]);
    expect(ends([[0, "b.combo"]])).toEqual([]);
  });

  it("comes with the cooldown, however that is moved, and no stop holds it", () => {
    expect(ends([[0, "a.combo"], [10, "a.none"]], { seconds: -0.5 })).toEqual([15]);
    expect(ends([[0, "a.combo"], [10, "a.none"]], { seconds: 0.5 })).toEqual([45]);
    expect(ends([[0, "a.combo"], [10, "a.combo"]])).toEqual([40]);
    expect(ends([[0, "a.combo"], [10, "b.burst"]])).toEqual([30]);
  });

  it("comes with it when a teammate cuts the cooldown or takes it away", () => {
    const byTeammate = (change: object) => {
      const cuts = when("cuts", onCast("battle"), { kind: "cooldown", who: { slot: 0 }, skills: "combo", ...change } as KitTrigger["do"][number]);
      const { landed } = play({ a: { skills: { none, combo }, triggers: [lights, ended] }, b: { skills: { none }, triggers: [cuts] } }, [[0, "a.combo"], [10, "b.none"]]);
      return framesOf(landed, "ended");
    };
    expect([byTeammate({ seconds: -0.5 }), byTeammate({ set: 0 })]).toEqual([[15], [10]]);
  });

  it("comes at once where the cooldown is taken away, and not again where there is none", () => {
    expect(ends([[0, "a.combo"], [10, "a.none"], [20, "a.none"], [40, "a.none"]], { set: 0 })).toEqual([10]);
    expect(ends([[0, "a.none"], [10, "a.combo"], [15, "a.none"]], { set: 1 })).toEqual([45]);
  });

  it("is one for combos that share it, when the first of them is ready", () => {
    const shared: Act = { ...combo, cooldownGroup: "both" };
    expect(ends([[0, "a.combo"], [40, "a.other"]], { seconds: 0 }, { skills: { combo: shared, other: { ...shared, cooldown: 2 } } })).toEqual([30, 70]);
  });

  it("comes after the frame's own hits, and does nothing more once its condition fails there", () => {
    const signs: Partial<Kit> = {
      skills: { strike },
      stacks: [{ id: "n", label: "n", max: 3 }],
      triggers: [when("sign", onBattleHit, { kind: "gain", gains: [{ stack: "n", amount: 1 }] }), { ...ended, if: { stack: "n", atLeast: 1 } }],
    };
    expect(ends([[0, "a.combo"], [25, "a.strike"]], { seconds: 0 }, signs)).toEqual([30]);
    expect(ends([[0, "a.combo"], [26, "a.strike"]], { seconds: 0 }, signs)).toEqual([]);
  });

  it("can light the icon, which is up from then on", () => {
    const steps = [["a", "battle"], ["a", "combo"], ["a", "combo"]] as const;
    const first = when("first", onCast("battle"), { kind: "openCombo" });
    expect(press({ a: { skills: { strike, combo }, triggers: [first, lights] } }, steps)).toEqual(["0 a.strike", "5 a.combo", "35 a.combo"]);
  });
});

describe("a hit", () => {
  const lands = (kit: Kit, presses: readonly (readonly [number, string])[]) => play({ a: kit }, presses).landed.filter(([frame]) => frame < 100).map(([frame, what]) => [what.replace(/^a\.\w+ /, ""), frame]);

  it("of a field runs on the world's clock from its launch: its caster's own stop holds it then", () => {
    const field: Act = { kind: "battle", hits: [{ at: 40, launch: 10, world: true }, { at: 41, launch: 10 }] };
    const ofField = { kind: "hits", world: true, hits: [hitOf("trigger's", { frames: [42] })] } as const;
    const own = hits("own", onCast("battle"));
    const kit: Kit = { skills: { field, none, burst: { ...standsStill(30), beside: true } }, triggers: [when("field", onCast("battle"), ofField, { skill: "a.none" }), { ...own, delay: 43, detached: true }] };
    expect(lands(kit, [[0, "a.field"], [20, "a.burst"]])).toEqual([["2", 41], ["own", 43], ["1", 70], ["trigger's", 72]]);
    expect(lands(kit, [[0, "a.field"], [5, "a.burst"]])).toEqual([["1", 40], ["2", 41], ["own", 43], ["trigger's", 72]]);
  });

  it("lands as often as the fight says when its cast starts, or its trigger acts", () => {
    const lance: Partial<Kit> = { buffs: [raises("lance", 0, { duration: 1, maxStacks: 9, modifiers: [] })] };
    const adds: Act = { kind: "ultimate", hits: [] };
    const back: Act = { kind: "battle", hits: [{ at: 7, count: { buffLayers: "lance" } }, { frames: [8, 9], count: { if: { buffActive: "lance" }, then: 2, else: 0 } }] };
    const ofTrigger = { kind: "hits", hits: [hitOf("more", { frames: [10, 11], count: { if: { buffActive: "lance" }, then: 2, else: 0 } })] } as const;
    const kit: Kit = { skills: { back, adds, none }, ...lance, triggers: [when("lance", onCast("ultimate"), gives("lance")), when("more", onCast("battle"), ofTrigger, { skill: "a.none" })] };
    expect(lands(kit, [[0, "a.back"], [2, "a.adds"]])).toEqual([]);
    // The lances are over 30 frames after they came, which the landings don't ask any more.
    const after = [["1", 36], ["1", 36], ["2", 37], ["2", 38], ["more", 39], ["more", 40]];
    expect(lands(kit, [[0, "a.adds"], [1, "a.adds"], [29, "a.back"]])).toEqual(after);
  });

  it("that lands by chance deals the mean of what so many landings do, of those a jump leaves", () => {
    // 1 or 2 of 4 land; the jump leaves out the third, not the one on its own frame.
    const flock = (jumps: Partial<Act>): Act => ({ kind: "battle", hits: [{ frames: [10, 20, 30, 50], poise: 8, landedCount: { counts: [1, 2] } }], ...jumps });
    const full = play({ a: { skills: { none } } }, []).state.stagger.bar;
    const plays = (act: Act) => {
      const { landed, state } = play({ a: { skills: { flock: act } } }, [[0, "a.flock"]]);
      return { frames: landed.map(([frame]) => frame), shares: landed.map(([, , share]) => share), stagger: full - state.stagger.bar };
    };
    expect(plays(flock({}))).toEqual({ frames: [10, 20, 30, 50], shares: [0.375, 0.375, 0.375, 0.375], stagger: 12 });
    const jump = { at: 20, to: 45 };
    const skips = flock({ timing: { jumps: [{ ...jump, conditional: true }] }, jumps: [{ ...jump, if: { not: { potentialAtLeast: 3 } } }] });
    expect(plays(skips)).toEqual({ frames: [10, 20, 25], shares: [0.5, 0.5, 0.5], stagger: 12 });
  });
});
