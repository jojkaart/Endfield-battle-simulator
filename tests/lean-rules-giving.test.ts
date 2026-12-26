// The lean core's rules of what a kit remembers and gives (as tests/lean-rules.test.ts): when a buff counts, whom it is for,
// what a kit counts, and what raises more than damage.
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import type { KitBuff, KitBuffModifier, KitTrigger, StackDef, StackGain } from "@efsim/engine";
import { builtCore } from "@efsim/lean";
import { IDS, gives, hitOf, inflict, onCast, play, press, raises, strike, when, type Act, type EndState, type Kit, type Landed } from "./helpers/lean-rules.ts";

builtCore("checked");

describe("a kit's stack", () => {
  const stack = (id: string, max: number, initial = 0): StackDef => ({ id, label: id, max, initial });
  const gains = (...of: StackGain[]) => ({ kind: "gain", gains: of }) as const;
  /** A battle skill of two hits whose multiplier is 1 and what is counted of `n` as each lands. */
  const counted: Act = { kind: "battle", hits: [{ scaleValue: { sum: [1, { stackCount: "n" }] } }, { at: 9, scaleValue: { sum: [1, { stackCount: "n" }] } }] };
  const damage = ({ landed }: { readonly landed: readonly Landed[] }) => landed.map(([, , x]) => x);

  it("starts full or empty, and is counted between none and its limit", () => {
    const kit = (amount: number) => ({ skills: { strike: { kind: "battle" as const, hits: [] } }, stacks: [stack("n", 3, 2)], triggers: [when("n", onCast("battle"), gains({ stack: "n", amount }))] });
    const counts = (amount: number, casts: number) => play({ a: kit(amount) }, Array.from({ length: casts }, (_, i) => [40 * i, "a.strike"] as const)).state.stacks.counts;
    expect([counts(1, 0), counts(1, 1), counts(1, 3), counts(-1, 1), counts(-1, 3)]).toEqual([[2], [3], [3], [1], [0]]);
  });

  it("is gained by a hit after what it applied, and read by the hits after that", () => {
    const [, second] = counted.hits ?? [];
    const chills: Act = { ...counted, hits: [{ applies: [inflict("cryst")], gains: [{ stack: "n", amount: 1, if: { enemyInfliction: "cryst" } }] }, { ...second }] };
    expect(damage(play({ a: { skills: { strike: chills }, stacks: [stack("n", 3)] } }, [[0, "a.strike"]]))).toEqual([1, 2]);
  });

  it("counts for the very hit that uses it up", () => {
    const bash: Act = { kind: "battle", hits: [{ scaleValue: { sum: [1, { stackCount: "n" }] }, gains: [{ stack: "n", amount: -3 }] }] };
    expect(damage(play({ a: { skills: { bash }, stacks: [stack("n", 3, 2)] } }, [[0, "a.bash"], [30, "a.bash"]]))).toEqual([3, 1]);
  });

  it("holds a trigger back until there is enough of it", () => {
    const enough = when("up", onCast("battle"), gives("up"), { if: { stack: "n", atLeast: 2 } });
    const triggers = [when("n", onCast("combo"), gains({ stack: "n", amount: 1 })), enough];
    const { landed } = play({ a: { skills: { strike, call: { kind: "combo", hits: [] } }, stacks: [stack("n", 3)], buffs: [raises("up", 0.5)], triggers } }, [[0, "a.call"], [10, "a.strike"], [40, "a.call"], [50, "a.strike"]]);
    expect(landed.map(([, , damage]) => damage)).toEqual([1, 1.5]);
  });

  it("sets something off when it changes and is so many, not when it is full already", () => {
    const more = { kind: "hits", hits: [hitOf("more", { frames: [0] })] } as const;
    const triggers = [when("n", onCast("battle"), gains({ stack: "n", amount: 1 })), when("more", { event: "stackAtLeast", stack: "n", atLeast: 2 }, more, { skill: "a.none" })];
    const { landed } = play({ a: { skills: { strike, none: { kind: "battle", hits: [] } }, stacks: [stack("n", 3)], triggers } }, [0, 40, 80, 120].map((frame) => [frame, "a.strike"] as const));
    expect(landed.filter(([, what]) => what === "a.none more").map(([frame]) => frame)).toEqual([40, 80]);
  });

  it("has come with the hit's early SP before its damage, else after the landing", () => {
    const battle = (spBeforeDamage: boolean): Act => ({ kind: "battle", hits: [{ sp: 5, gains: [{ stack: "n", amount: 1 }], ...(spBeforeDamage ? { spBeforeDamage } : {}) }] });
    const kit = (early: boolean) => ({ skills: { strike: battle(early) }, stacks: [stack("n", 3)], buffs: [raises("up", 0.5)], triggers: [when("up", { event: "stackAtLeast", stack: "n", atLeast: 1 }, gives("up"))] });
    expect([true, false].map((early) => damage(play({ a: kit(early) }, [[0, "a.strike"], [30, "a.strike"]])))).toEqual([[1.5, 1.5], [1, 1.5]]);
  });

  it("decides as the cast starts which of its hits happen, and is used up once for all of them", () => {
    const arrows = { stack: "n", atLeast: 1, consume: 1 };
    const shot: Act = { kind: "battle", hits: [{ requires: arrows }, { at: 9, requires: arrows }, { at: 12, scaleValue: 0.5, requires: { stack: "n", below: 1 } }] };
    const { landed, state } = play({ a: { skills: { shot }, stacks: [stack("n", 3, 1)], triggers: [when("n", onCast("battle"), gains({ stack: "n", amount: 1 }), { if: { stack: "n", atLeast: 1 } })] } }, [[0, "a.shot"], [40, "a.shot"]]);
    expect(landed).toEqual([[5, "a.shot 1", 1], [9, "a.shot 2", 1], [52, "a.shot 3", 0.5]]);
    expect(state.stacks.counts).toEqual([0]);
  });

  it("can be used up by a hit as it lands, whatever has been gained since the cast", () => {
    const flames: Act = { kind: "battle", hits: [{ gains: [{ stack: "n", amount: 1 }] }, { at: 9, requires: { stack: "n", atLeast: 2, consume: true, consumeAt: "hit" } }] };
    expect(play({ a: { skills: { flames }, stacks: [stack("n", 3, 2)] } }, [[0, "a.flames"]]).state.stacks.counts).toEqual([0]);
    expect(play({ a: { skills: { flames }, stacks: [stack("n", 3, 1)] } }, [[0, "a.flames"]]).state.stacks.counts).toEqual([2]);
  });

  it("is each operator's own", () => {
    const kit = (amount: number) => ({ skills: { strike: counted }, stacks: [stack("n", 9)], triggers: [when("n", onCast("battle"), gains({ stack: "n", amount }))] });
    expect(damage(play({ a: kit(1), b: kit(3) }, [[0, "a.strike"], [20, "b.strike"]]))).toEqual([2, 2, 4, 4]);
  });
});

describe("ultimate energy", () => {
  const energyOf = ({ state }: { readonly state: EndState }) => state.energy[0];
  const burst: Act = { kind: "ultimate", hits: [], energy: 300 };
  /** On a battle skill, which costs no SP here. */
  const onBattle = (action: KitTrigger["do"][number], more: Partial<KitTrigger> = {}) => when("energy", onCast("battle"), action, more);
  const played = (kit: Kit, casts: readonly (readonly [number, string])[], startEnergy: number | "full" = 0) => energyOf(play({ a: { ...kit, skills: { strike: { kind: "battle", hits: [] }, burst, ...kit.skills } } }, casts, { startEnergy: { [IDS.a]: startEnergy } }));

  it("comes from a kit as an amount or a share of the bar", () => {
    expect([{ value: 10 }, { value: 0.5, percentOfMax: true }].map((x) => played({ triggers: [onBattle({ kind: "energy", ...x })] }, [[0, "a.strike"]]))).toEqual([10, 150]);
  });

  it("goes when a kit clears it", () => {
    expect(played({ triggers: [onBattle({ kind: "clearEnergy" })] }, [[0, "a.strike"]], "full")).toBe(0);
  });

  it("isn't gained while a buff of the operator's blocks it, but for what a kit gives all the same", () => {
    const block: KitBuff = { id: "block", label: "block", target: "self", duration: 1, blocksEnergy: true, modifiers: [] };
    const gain = (ignoreBlock: boolean) => onBattle({ kind: "energy", value: 10, ignoreEfficiency: true, ...(ignoreBlock ? { ignoreBlock } : {}) });
    const kit = (ignoreBlock: boolean): Kit => ({ buffs: [block], triggers: [when("block", onCast("ultimate"), gives("block")), gain(ignoreBlock)] });
    const casts = [[0, "a.burst"], [29, "a.strike"], [30, "a.strike"]] as const;
    expect([played(kit(false), casts, "full"), played(kit(true), casts, "full")]).toEqual([10, 20]);
  });

  it("isn't gained for the seconds an ultimate itself blocks it, longer by the stops of the world", () => {
    const stop = { timing: { slowdowns: [{ from: 0, scales: new Array<number>(10).fill(0) }] } };
    const blocking: Act = { ...burst, ...stop, energyBlockSeconds: 1 };
    const kit: Kit = { skills: { burst: blocking }, triggers: [onBattle({ kind: "energy", value: 10, ignoreEfficiency: true })] };
    expect(played(kit, [[0, "a.burst"], [39, "a.strike"], [40, "a.strike"]], "full")).toBe(10);
  });

  it("comes for a battle skill's SP in the shares the kit gives, each at its frame while the cast runs", () => {
    const parts: Act = { kind: "battle", hits: [], sp: 100, teamEnergy: [{ frame: 5, ratio: 0.25 }, { frame: 20, ratio: 0.75 }] };
    const after = (frame: number) => energyOf(play({ a: { skills: { strike: parts, burst } } }, [[0, "a.strike"]], { durationFrames: frame })) as number;
    expect([after(4), after(19) / after(20)]).toEqual([0, 0.25]);
  });
});

describe("a buff a cast keeps", () => {
  it("raises, where its kit says so, all its operator does until the cast is over", () => {
    const buffs = [raises("next", 0.5, { consumedBy: ["battle"], consumedScope: "whileCasting" })];
    const drops = [31, 60].map((delay) => when(`drops-${delay}`, onCast("combo"), { kind: "hits", hits: [hitOf(String(delay), { frames: [0] })] }, { skill: "a.call", delay, launch: 1 }));
    const triggers = [when("next", onCast("combo"), gives("next")), ...drops];
    const skills = { call: { kind: "combo", hits: [], timing: { durationFrames: 20 } }, strike } as const;
    const { landed } = play({ a: { skills, buffs, triggers }, b: { skills: { strike } } }, [[0, "a.call"], [21, "a.strike"], [22, "b.strike"]]);
    expect(landed.map(([frame, , damage]) => [frame, damage])).toEqual([[26, 1.5], [27, 1], [31, 1.5], [60, 1]]);
  });
});

describe("a modifier under a condition", () => {
  const raisesIf = (id: string, condition: KitBuffModifier["if"], more: object = {}) => raises(id, 0, { duration: 9, modifiers: [{ zone: "damageBonus", value: 0.5, ...(condition ? { if: condition } : {}) }], ...more });
  const buffed = (condition: KitBuffModifier["if"], strikes: Act = strike) => ({ skills: { strike: strikes }, buffs: [raisesIf("maybe", condition)], triggers: [when("maybe", onCast("battle"), gives("maybe"))] });

  it("counts while it holds at the landing, with what the hit itself applied", () => {
    const chills: Act = { kind: "battle", hits: [{ applies: [inflict("cryst")] }, { at: 9 }] };
    const { landed } = play({ a: buffed({ enemyInfliction: "cryst" }, chills) }, [[10, "a.strike"]]);
    expect(landed).toEqual([[15, "a.strike 1", 1.5], [19, "a.strike 2", 1.5]]);
    expect(play({ a: buffed({ enemyInfliction: "fire" }, chills) }, [[10, "a.strike"]]).landed).toEqual([[15, "a.strike 1", 1], [19, "a.strike 2", 1]]);
  });

  it("knows a Staggered enemy, but the blow that breaks the bar is before it", () => {
    const { landed } = play({ a: buffed({ enemyStaggered: true }, { kind: "battle", hits: [{ poise: 1e6 }] }) }, [[10, "a.strike"], [80, "a.strike"]]);
    expect(landed.map(([frame, , damage]) => [frame, damage])).toEqual([[15, 1], [85, 1.95]]);
  });

  it("knows whether a debuff of a kind is on the enemy, whoever gave it", () => {
    const weakens = (element: "physical" | "fire") => ({ skills: { strike }, buffs: [raises("weak", 0, { target: "enemy", modifiers: [{ zone: "susceptibility", value: 0.2, elements: [element] }] })], triggers: [when("weak", onCast("battle"), gives("weak"))] });
    const a = buffed({ enemyModifier: { zone: "susceptibility", element: "physical" } });
    const damage = (element: "physical" | "fire") => play({ a, b: weakens(element) }, [[10, "a.strike"], [40, "b.strike"], [70, "a.strike"]]).landed.map(([, , x]) => x);
    expect([damage("physical"), damage("fire")]).toEqual([[1, 1.2, 1.8], [1, 1, 1]]);
  });

  it("knows whether another buff is on", () => {
    const kit = buffed({ buffActive: "key" });
    const call: Act = { kind: "combo", hits: [] };
    const { landed } = play({ a: { ...kit, skills: { strike, call }, buffs: [...kit.buffs, raises("key", 0, { duration: 1 })], triggers: [...kit.triggers, when("key", onCast("combo"), gives("key"))] } }, [[0, "a.strike"], [20, "a.call"], [30, "a.strike"], [60, "a.strike"]]);
    expect(landed.map(([, , damage]) => damage)).toEqual([1, 1.5, 1]);
  });

  it("reads the panel of whoever hits, not of whoever gave the buff", () => {
    const buffs = [raisesIf("controlled", { controlled: true }, { target: "team" })];
    const { landed } = play({ a: { skills: { strike }, buffs, triggers: [when("controlled", onCast("battle"), gives("controlled"))] }, b: { skills: { strike } } }, [[10, "a.strike"], [20, "b.strike"]]);
    expect(landed).toEqual([[15, "a.strike 1", 1.5], [25, "b.strike 1", 1]]);
  });
});

describe("how a kit gives a buff", () => {
  type GivesBuff = Extract<KitTrigger["do"][number], { kind: "buff" }>;
  const idle: Act = { kind: "battle", hits: [] };
  const each = (id: string, more: Partial<KitBuff> = {}) => raises(id, 0.1, { duration: 9, maxStacks: 9, ...more });
  const gift = (more: Partial<GivesBuff>, on: "battle" | "combo" | "ultimate" = "battle") => when(`up-${on}`, onCast(on), { ...gives("up"), ...more });
  const damage = (kit: Kit, casts: readonly (readonly [number, string])[]) => play({ a: { ...kit, skills: { strike, idle, call: { kind: "combo", hits: [] }, burst: { kind: "ultimate", hits: [] }, ...kit.skills } } }, casts).landed.map(([, , x]) => x);

  it("worth the same in every layer given at once, whatever it reads of itself", () => {
    const value = { sum: [0.1, { product: [0.1, { buffLayers: "up" }] }] };
    const buff = raises("up", 0, { duration: 9, maxStacks: 9, modifiers: [{ zone: "damageBonus", value }] });
    expect(damage({ buffs: [buff], triggers: [gift({ layers: 2 })] }, [[0, "a.strike"], [40, "a.strike"]])).toEqual([1.2, 1.8]);
  });

  it("in as many layers as a value says, each read with those before it", () => {
    const layers = { max: [1, { min: [3, { sum: [5, { product: [-1, { buffLayers: "up" }] }] }] }] };
    expect(damage({ buffs: [each("up")], triggers: [gift({ layers })] }, [[0, "a.strike"], [40, "a.strike"], [80, "a.strike"]])).toEqual([1.3, 1.5, 1.6]);
    const less = [gift({ layers: 3 }), gift({ layers: { sum: [-1, { buffLayers: "up" }] } }, "combo")];
    expect(damage({ buffs: [each("up")], triggers: less }, [[0, "a.call"], [10, "a.idle"], [40, "a.call"], [80, "a.strike"]])).toEqual([1.8]);
  });

  it("with a hit in one layer, before its damage or after it", () => {
    const kit = (beforeDamage: boolean) => ({ skills: { twice: { kind: "battle" as const, hits: [{ buffs: [{ buff: "up", beforeDamage }] }, { at: 9 }] } }, buffs: [each("up")] });
    expect([damage(kit(true), [[0, "a.twice"]]), damage(kit(false), [[0, "a.twice"]])]).toEqual([[1.1, 1.1], [1, 1.1]]);
  });

  it("for a time of its own, whatever the buff's is", () => {
    const kit = { buffs: [each("up", { maxStacks: 1 })], triggers: [gift({ duration: 1 }), gift({}, "combo")] };
    expect(damage(kit, [[0, "a.idle"], [24, "a.strike"], [60, "a.call"], [90, "a.strike"], [130, "a.strike"]])).toEqual([1.1, 1.1, 1.1]);
    expect(damage({ ...kit, triggers: [gift({ duration: 0.8 })] }, [[0, "a.strike"], [30, "a.call"]])).toEqual([1.1]);
    expect(damage({ ...kit, triggers: [gift({ duration: 1 }, "combo")] }, [[0, "a.call"], [24, "a.strike"], [60, "a.strike"]])).toEqual([1.1, 1]);
  });

  it("until a frame of its owner's skill, or until that is cut short", () => {
    const three: Act = { kind: "battle", hits: [{ at: 5 }, { at: 11 }, { at: 12 }], timing: { exclusiveFrames: 7 } };
    const kit = { skills: { three }, buffs: [each("up")], triggers: [gift({ untilFrame: 12 })] };
    expect(damage(kit, [[0, "a.three"]])).toEqual([1.1, 1.1, 1]);
    expect(damage({ ...kit, skills: { three, call: { kind: "combo" } } }, [[0, "a.three"], [6, "a.call"]])).toEqual([1.1, 1]);
  });

  it("to the operator an event is about alone, in layers of their own", () => {
    const heals: Act = { kind: "battle", hits: [{ heals: "team" }] };
    const cheers = when("cheer", { event: "heal" }, { ...gives("up"), to: "eventSubject" });
    const own = when("own", onCast("battle"), { ...gives("up"), to: "eventSubject" }, { by: "anyone" });
    const [a, b] = [(trigger: KitTrigger) => ({ skills: { heals, strike }, buffs: [each("up", { target: "team", duration: 2 })], triggers: [trigger] }), { skills: { strike } }];
    expect(play({ a: a(own), b }, [[0, "a.strike"], [10, "b.strike"], [40, "b.strike"], [80, "b.strike"]]).landed.map(([, , x]) => x)).toEqual([1.1, 1.1, 1.2, 1.2]);
    expect(play({ a: a(cheers), b }, [[0, "a.heals"], [10, "b.strike"], [40, "a.strike"]]).landed.map(([, , x]) => x)).toEqual([1, 1.1, 1.1]);
  });

  it("and takes some of its layers, the oldest first, or lets those that end too soon last", () => {
    const kit = (action: KitTrigger["do"][number]) => ({ buffs: [each("up", { duration: 2 })], triggers: [gift({}), when("changes", onCast("combo"), action)] });
    const casts = [[0, "a.idle"], [30, "a.idle"], [55, "a.call"], [70, "a.strike"]] as const;
    expect(damage(kit({ kind: "endBuff", buff: "up", layers: 1 }), casts)).toEqual([1.2]);
    const later = [...casts.slice(0, 3), [80, "a.burst"], [81, "a.shot"]] as const;
    const shot: Act = { kind: "basic", hits: [{ damageType: "battle" }, { damageType: "battle", at: 9 }] };
    expect(damage({ ...kit({ kind: "extendBuff", buff: "up", seconds: 1, atLeast: true }), skills: { shot } }, later)).toEqual([1.1, 1]);
  });
});

describe("a Link a kit gives", () => {
  const call: Act = { kind: "combo", hits: [] };
  const links = (more: { readonly count?: number; readonly seconds?: number }) => when("link", onCast("combo"), { kind: "link", ...more });

  it("is the team's, lasts as long as the kit says, and goes to a battle skill", () => {
    const kits = (more: Parameters<typeof links>[0]) => ({ a: { skills: { call, strike }, triggers: [links(more)] }, b: { skills: { strike } } });
    const second = (more: Parameters<typeof links>[0]) => play(kits(more), [[0, "a.call"], [40, "b.strike"], [70, "a.strike"]]).landed.map(([, , x]) => x);
    expect(second({ count: 2, seconds: 2 })).toEqual([1.45, 1]);
    expect(second({ seconds: 1 })).toEqual([1, 1]);
    expect(play(kits({}), [[0, "a.call"], [440, "b.strike"]]).landed.map(([, , x]) => x)).toEqual([1.3]);
  });

  it("is heard by everyone as one they gained, and from whom", () => {
    const up = (fromSelf: boolean) => when("up", { event: "linkGained", ...(fromSelf ? { fromSelf } : {}) }, gives("up"));
    const damage = (fromSelf: boolean) => play({ a: { skills: { call }, triggers: [links({})] }, b: { skills: { jab: { kind: "combo" } }, buffs: [raises("up", 0.5)], triggers: [up(fromSelf)] } }, [[0, "a.call"], [5, "b.jab"]]).landed.map(([, , x]) => x);
    expect([false, true].map(damage)).toEqual([[1.5], [1]]);
  });

  it("sets off all the triggers on it of one who gained it before those of the next", () => {
    const heard = (id: string, does: KitTrigger["do"][number]) => when(id, { event: "linkGained" }, does, { by: "anyone" });
    const kit = { skills: { call, jab: { kind: "basic" } }, buffs: [raises("up", 0.5, { maxStacks: 9 })], triggers: [links({}), heard("ends", { kind: "endBuff", buff: "up" }), heard("gives", gives("up"))] } as const;
    // The next one's first trigger ends what the second of the one before gave.
    expect(play({ a: kit, b: {} }, [[0, "a.call"], [5, "a.jab"]]).landed.map(([, , x]) => x)).toEqual([1.5]);
  });
});

describe("what a buff had left as it ended", () => {
  /** "up" stands still while "pause" is on: it is given 2 s as that comes, and loses what was left of them as that ends. */
  const pauses = (more: Partial<Kit>, long: Act) => {
    const end = { product: [-1, { eventRemaining: true }] } as const;
    const buffs = [raises("up", 0.5, { duration: 3 }), raises("pause", 0, { duration: 2, endsWithCast: true, modifiers: [] })];
    const pause = when("pause", onCast("battle"), gives("pause"), { do: [gives("pause"), { kind: "extendBuff", buff: "up", seconds: 2 }] });
    const over = when("over", { event: "buffEnded", buff: "pause" }, { kind: "extendBuff", buff: "up", seconds: end });
    const each: Act = { kind: "basic", hits: [{ count: 70, frames: Array.from({ length: 70 }, (_, i) => i + 1) }], timing: { durationFrames: 80 } };
    return { skills: { call: { kind: "combo", hits: [] }, long, each } as const, buffs, triggers: [when("up", onCast("combo"), gives("up")), pause, over, ...(more.triggers ?? [])] };
  };
  /** The frame "up" ends on. */
  const ends = (kit: Kit, cut: number) => 1 + Math.max(...play({ a: kit }, [[0, "a.call"], [30, "a.long"], [cut, "a.each"]]).landed.filter(([, , x]) => x === 1.5).map(([frame]) => frame));

  it("is counted by the buff's own time: more where a jump or another skill ended it, less where a hit-stop kept it", () => {
    const long: Act = { kind: "battle", hits: [], timing: { durationFrames: 60, exclusiveFrames: 10 } };
    const jumps: Act = { ...long, timing: { ...long.timing, jumps: [{ at: 20, to: 40, conditional: false }] } };
    const stop = when("stop", onCast("battle"), { kind: "timeDilation", skill: "a.long", frame: 5, scales: new Array<number>(8).fill(0), operator: true, target: false }, { delay: 5 });
    expect([ends(pauses({}, long), 50), ends(pauses({}, long), 90)]).toEqual([110, 150]);
    expect([ends(pauses({}, jumps), 90), ends(pauses({ triggers: [stop] }, long), 98)]).toEqual([130, 158]);
  });

  it("is what it was then, whatever the skill that ended it slows", () => {
    const long: Act = { kind: "battle", hits: [], timing: { durationFrames: 60, exclusiveFrames: 10 } };
    const slow: Act = { kind: "ultimate", hits: [], timing: { durationFrames: 10, slowdowns: [{ from: 0, scales: new Array<number>(12).fill(0) }] } };
    const { skills, ...kit } = pauses({}, long);
    // 90 frames of its own, 60 more, 40 of them not needed after 20, and 12 of the stop.
    const landed = play({ a: { ...kit, skills: { ...skills, slow } } }, [[0, "a.call"], [30, "a.long"], [50, "a.slow"], [90, "a.each"]]).landed;
    expect(Math.max(...landed.filter(([, , x]) => x === 1.5).map(([frame]) => frame))).toBe(121);
  });
});

describe("a buff that ticks", () => {
  const idle: Act = { kind: "battle", hits: [] };
  const tick = when("tick", { event: "buffTick", buff: "beat" }, { kind: "hits", hits: [hitOf("tick", { frames: [0] })] }, { skill: "a.idle" });
  const frames = (more: Partial<KitBuff>) => play({ a: { skills: { idle }, buffs: [raises("beat", 0, { every: 1, ...more })], triggers: [when("beat", onCast("battle"), gives("beat")), tick] } }, [[10, "a.idle"]]).landed.map(([frame]) => frame);

  it("does so first when its time has gone by, unless its kit has it tick at once", () => {
    expect(frames({})).toEqual([40, 70]);
    expect(frames({ tickOnApply: true })).toEqual([10, 40, 70]);
  });

  it("and not on the frame it ends where the kit says so", () => {
    expect(frames({ noTickAtEnd: true })).toEqual([40]);
  });
});

describe("a buff's value", () => {
  it("reads one that nothing gives as not on", () => {
    const counted: Act = { kind: "battle", hits: [{ scaleValue: { sum: [1, { buffLayers: "never" }] } }] };
    expect(play({ a: { skills: { counted }, buffs: [raises("never", 0.5)] } }, [[0, "a.counted"]]).landed).toEqual([[5, "a.counted 1", 1]]);
  });

  const idle: Act = { kind: "battle", hits: [] };

  it("can be asked how many layers of a buff are on", () => {
    const counted: Act = { kind: "battle", hits: [{ scaleValue: { sum: [1, { buffLayers: "up" }] } }] };
    const kit = { skills: { counted, call: { kind: "combo", hits: [] } }, buffs: [raises("up", 0, { maxStacks: 3 })], triggers: [when("up", onCast("combo"), { ...gives("up"), layers: 2 })] } as const;
    expect(play({ a: kit }, [[0, "a.call"], [10, "a.counted"], [70, "a.counted"]]).landed.map(([, , x]) => x)).toEqual([3, 1]);
  });

  const damage = (value: KitBuffModifier["value"], more: Partial<KitBuff> = {}) => {
    const buffs = [raises("up", 0, { duration: 9, modifiers: [{ zone: "damageBonus", value }], ...more })];
    const weakens: Act = { kind: "combo", hits: [{ applies: [{ kind: "vulnerable", stacks: 2 }, inflict("cryst")], scaleValue: 0 }] };
    const a = { skills: { strike, idle, weakens }, buffs, triggers: [when("up", onCast("battle"), gives("up"))] };
    return play({ a }, [[0, "a.strike"], [30, "a.weakens"], [60, "a.strike"]]).landed.map(([, , x]) => x).filter((x) => x > 0);
  };

  it("is another one while a condition holds as it is given", () => {
    expect(damage({ if: { enemyInfliction: "cryst" }, then: 0.5, else: 0.2 })).toEqual([1.2, 1.5]);
    expect(damage({ product: [2, { if: { enemyInfliction: "cryst" }, then: 0.1 }] })).toEqual([1, 1.2]);
  });

  it("counts the enemy's Vulnerable stacks", () => {
    expect(damage({ product: [0.1, { enemyVulnerableStacks: true }] })).toEqual([1, 1.2]);
  });

  it("is what a group's buffs are ranked by, where the kit says so: a weaker one waits", () => {
    const value = { product: [0.1, { stackCount: "n" }] };
    const [strong, weak] = ["strong", "weak"].map((id): KitBuff => raises(id, 0, { duration: id === "strong" ? 2 : 9, maxStacks: 1, modifiers: [{ zone: "damageBonus", value }], stackGroup: "ranked", priority: { from: "kit", value } }));
    const less = { kind: "gain", gains: [{ stack: "n", amount: -2 }] } as const;
    const triggers = [when("strong", onCast("battle"), gives("strong")), when("less", onCast("battle"), less), when("weak", onCast("combo"), gives("weak"))];
    const a: Kit = { skills: { idle, strike: { kind: "combo", hits: [{ damageType: "battle" }] } }, stacks: [{ id: "n", label: "n", max: 5, initial: 5 }], buffs: [strong, weak] as KitBuff[], triggers };
    expect(play({ a }, [[0, "a.idle"], [30, "a.strike"], [70, "a.strike"]]).landed.map(([, , x]) => x)).toEqual([1.5, 1.3]);
  });
});

it("of several of a buff that are one the weakest goes at their limit, and nothing hears of one weaker than those on", () => {
  const value = { product: [0.1, { stackCount: "worth" }] };
  const up = raises("up", 0, { duration: 9, instances: 2, modifiers: [{ zone: "damageBonus", value }], stackGroup: "ranked", priority: { from: "kit", value } });
  const gains = (stack: string, amount: number) => ({ kind: "gain", gains: [{ stack, amount }] }) as const;
  const triggers = [when("up", onCast("battle"), gives("up")), when("less", onCast("battle"), gains("worth", -2)), when("told", { event: "buffApplied", buff: "up" }, gains("told", 1))];
  const stacks = [{ id: "worth", label: "worth", max: 5, initial: 5 }, { id: "told", label: "told", max: 5 }];
  const { landed, state } = play({ a: { skills: { strike }, stacks, buffs: [up], triggers } }, [[0, "a.strike"], [30, "a.strike"], [60, "a.strike"]]);
  expect(landed.map(([, , damage]) => damage)).toEqual([1.5, 1.5, 1.5]);
  expect(state.stacks.counts).toEqual([0, 2]);
});

it("each layer of a buff that runs out is told of, and of several that are one the last alone", () => {
  const told = (of: Partial<KitBuff>) => {
    const triggers = [when("up", onCast("battle"), gives("up")), when("told", { event: "buffEnded", buff: "up" }, { kind: "gain", gains: [{ stack: "told", amount: 1 }] })];
    return play({ a: { skills: { strike }, stacks: [{ id: "told", label: "told", max: 5 }], buffs: [raises("up", 0.1, { duration: 2, ...of })], triggers } }, [[0, "a.strike"], [30, "a.strike"]], { durationFrames: 120 }).state.stacks.counts;
  };
  expect([told({ maxStacks: 2 }), told({ instances: 2, stackGroup: "one", priority: { from: "kit", value: 0.1 } })]).toEqual([[2], [1]]);
});

it("a kit asks for fewer layers of a buff than so many", () => {
  const kit = { skills: { strike }, buffs: [raises("up", 0.1, { duration: 9, maxStacks: 9 })], triggers: [when("up", onCast("battle"), gives("up"), { if: { buffLayers: "up", below: 2 } })] };
  expect(play({ a: kit }, [[0, "a.strike"], [30, "a.strike"], [60, "a.strike"]]).landed.map(([, , x]) => x)).toEqual([1.1, 1.2, 1.2]);
});

describe("a buff on an attribute", () => {
  const agility = 40;
  const attribute = (id: string, attr: number, value: number, more: Partial<KitBuffModifier> = {}, of: Partial<KitBuff> = {}) => raises(id, 0, { modifiers: [{ attr, value, ...more }], ...of });
  const idle: Act = { kind: "battle", hits: [] };

  it("of those behind ATK counts by whole points, with the other's beside it", () => {
    const buffs = [attribute("some", agility, 1.4), attribute("more", agility, 1.4), attribute("share", agility, 0.1, { percent: true })];
    const damage = (...given: string[]) => {
      const triggers = given.map((id) => when(id, onCast("battle"), gives(id)));
      return play({ a: { skills: { strike }, buffs: buffs.filter(({ id }) => given.includes(id)), triggers } }, [[0, "a.strike"]]).landed.map(([, , x]) => x)[0] as number;
    };
    expect([damage("some"), damage("more"), damage("some", "more"), damage("share")]).toEqual([1.0052, 1.0052, 1.0078, 1.0392]);
  });

  it("is in the ATK a Combustion's tick takes from the tick before", () => {
    const burns: Act = { kind: "battle", hits: [{ applies: [inflict("cryst")] }, { at: 9, applies: [inflict("fire")] }] };
    const ticks = (duration: number) => {
      const a: Kit = { skills: { burns }, buffs: [attribute("up", agility, 1, { percent: true }, { duration })], triggers: [when("up", onCast("battle"), gives("up"))] };
      return play({ a }, [[0, "a.burns"]], { durationFrames: 120 }).landed.filter(([, what]) => what.includes("combustionTick")).map(([, , x]) => x);
    };
    const [less, more] = [0.3405, 0.466];
    expect([ticks(0.1), ticks(1), ticks(9)]).toEqual([[less, less, less], [more, less, less], [more, more, more]]);
  });

  it("raises the Stagger of the hits it is for, as long as it is on", () => {
    const kit = (more: Partial<KitBuffModifier>) => ({ skills: { idle, strike: { kind: "battle" as const, hits: [{ poise: 10, finalStrike: true }] } }, buffs: [attribute("up", 26, 0.5, more)], triggers: [when("up", { event: "fightStart" }, gives("up"))] });
    const bar = (more: Partial<KitBuffModifier>, frame: number) => play({ a: kit(more) }, [[frame, "a.strike"]], { durationFrames: frame + 10 }).state.stagger.bar;
    const whole = play({ a: {} }, []).state.stagger.bar;
    const taken = [bar({}, 0), bar({ decorations: ["finalStrike"], if: { controlled: true } }, 0), bar({ decorations: ["dive"] }, 0), bar({}, 60)].map((left) => whole - left);
    expect(taken).toEqual([15, 15, 10, 10]);
  });

  it("raises the ultimate energy from SP and from a kit, by its layers", () => {
    const parts: Act = { kind: "battle", hits: [{ energy: 10 }], sp: 100 };
    const burst: Act = { kind: "ultimate", hits: [], energy: 300 };
    const energy = (layers: number) => {
      const up = attribute("up", 44, 0.5, {}, { target: "team", maxStacks: 3 });
      const triggers = [when("up", { event: "fightStart" }, { ...gives("up"), layers })];
      return play({ a: { skills: { burst }, buffs: [up], triggers }, b: { skills: { strike: parts, burst } } }, [[9, "b.strike"]]).state.energy;
    };
    // 6.5 for the SP, and for the one who hits 10 more.
    expect([energy(1), energy(2)]).toEqual([[1.5 * 6.5, 1.5 * 16.5], [2 * 6.5, 2 * 16.5]]);
  });

  it("changes what a skill costs, at the least to nothing, and with it what a press waits for", () => {
    const dear: Act = { kind: "battle", hits: [], sp: 150 };
    const kit = (more: number) => ({ skills: { dear, call: { kind: "combo", hits: [] } } as const, buffs: [attribute("cheap", 45, more)], triggers: [when("cheap", onCast("combo"), gives("cheap"))] });
    const left = (more: number) => play({ a: kit(more) }, [[0, "a.call"], [30, "a.dear"]], { durationFrames: 31 }).state.sp.amount;
    // What costs nothing leaves the regeneration going, one frame of it here.
    expect(left(-60) - left(0)).toBeCloseTo(60);
    expect(left(-400) - left(0)).toBeCloseTo(150 + 8 / 30);
    const second = (more: number) => press({ a: kit(more) }, [["a", "battle"], ["a", "combo"], ["a", "battle"]])[2];
    expect([second(-400), second(-90)]).toEqual(["20 a.dear", "53 a.dear"]);
  });

  it("counts for the press that ends it with the skill before", () => {
    const [idles, dear]: Act[] = [{ kind: "battle", hits: [] }, { kind: "battle", hits: [], sp: 100 }];
    const kit = (more: object) => ({ skills: { idles, dear }, buffs: [attribute("cheap", 45, -60, {}, more)], triggers: [when("cheap", onCast("battle"), gives("cheap"), { cooldown: 5 })] }) as Kit;
    const left = (more: object) => play({ a: kit(more) }, [[0, "a.idles"], [10, "a.dear"]], { durationFrames: 11 }).state.sp.amount;
    expect(left({ endsWithCast: true })).toBe(left({}));
  });

  it("makes combos ready sooner for as long as it is on, whenever their cooldown began", () => {
    const fast = attribute("fast", 93, 3);
    const kit = (cooldown: number, duration: number) => ({ skills: { idle, call: { kind: "combo", hits: [], cooldown } } as const, buffs: [{ ...fast, duration }], triggers: [when("fast", onCast("battle"), gives("fast"))] });
    const second = (cooldown: number, duration: number) => press({ a: kit(cooldown, duration) }, [["a", "combo"], ["a", "battle"], ["a", "combo"]])[2];
    expect([second(4, 9), second(4.1, 9), second(4, 0.5)]).toEqual(["45 a.call", "46 a.call", "75 a.call"]);
    const during = press({ a: kit(4, 1.5) }, [["a", "battle"], ["a", "combo"], ["a", "combo"]]);
    expect(during).toEqual(["0 a.idle", "0 a.call", "30 a.call"]);
  });

  it("that nothing reads changes nothing", () => {
    expect(play({ a: { skills: { strike }, buffs: [attribute("defence", 3, 100)], triggers: [when("defence", onCast("battle"), gives("defence"))] } }, [[0, "a.strike"]]).landed).toEqual([[5, "a.strike 1", 1]]);
  });
});
