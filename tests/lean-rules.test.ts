// The lean core's rules, one made-up kit each (tests/helpers/lean-rules.ts): the title is the rule, and the engine plays
// every fight beside it and must agree. A press on frame 10 whose hit is at 5 lands on frame 15.
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import { Attr, type KitApplication, type KitBuff, type KitTrigger, type StageSp } from "@efsim/engine";
import { SHIELD_BROKEN, builtCore, type Seen } from "@efsim/lean";
import { IDS, gives, grid, hitOf, inflict, onCast, play, press, raises, strike, watch, when, type Act, type EndState, type Kit, type Landed } from "./helpers/lean-rules.ts";

builtCore("checked");

describe("damage", () => {
  it("adds up what one zone gets and multiplies the zones", () => {
    const buffs = [raises("more", 0.2), raises("more-again", 0.3), raises("amp", 0.1, { modifiers: [{ zone: "amp", value: 0.1 }] })];
    const triggers = buffs.map((buff) => when(buff.id, onCast("battle"), gives(buff.id)));
    expect(play({ a: { skills: { strike }, buffs, triggers } }, [[10, "a.strike"]]).landed).toEqual([[15, "a.strike 1", 1.65]]);
  });

  it("rolls no crit in a fight of the mean, so a trigger on crits never acts", () => {
    const buffs = [raises("sure", 1, { modifiers: [{ zone: "critRate", value: 1 }] })];
    const triggers = [when("sure", onCast("battle"), gives("sure")), when("crit", { event: "hit", crit: true }, { kind: "hits", hits: [hitOf("more")] }, { skill: "a.none" })];
    const landed = (crit: "distribution" | "expected") => play({ a: { skills: { strike, none: { kind: "battle", hits: [] } }, buffs, triggers } }, [[0, "a.strike"]], { durationFrames: 12, options: { crit } }).landed;
    expect([landed("distribution").length, landed("expected").length]).toEqual([2, 1]);
    const lift: Act = { kind: "battle", hits: [{ applies: [{ kind: "physicalStatus", status: "lift", forced: true }] }] };
    const lifted = (crit: "distribution" | "expected") => play({ a: { skills: { lift, none: { kind: "battle", hits: [] } }, buffs, triggers } }, [[0, "a.lift"]], { durationFrames: 12, options: { crit } }).landed;
    expect([lifted("distribution").length, lifted("expected").length]).toEqual([4, 2]);
  });

  it("multiplies a hit by one more number while its condition holds, judged before the hit does anything", () => {
    const cracks: Act = { kind: "battle", hits: [{ applies: [{ kind: "vulnerable" }], extraScale: [{ value: 1.5, if: { enemyVulnerable: 1 } }] }] };
    expect(play({ a: { skills: { cracks } } }, [[10, "a.cracks"], [40, "a.cracks"]]).landed).toEqual([[15, "a.cracks 1", 1], [45, "a.cracks 1", 1.5]]);
  });

  it("raises a hit by the buff it gives, and by a trigger's on the hit only the next one", () => {
    const skills = { strike: { kind: "battle", hits: [{ buffs: [{ buff: "own", beforeDamage: true }] }, { at: 9 }] } } as const;
    const buffs = [raises("own", 0.5), raises("after", 0.5)];
    const triggers = [when("after", { event: "hit" }, gives("after"))];
    expect(play({ a: { skills, buffs, triggers } }, [[10, "a.strike"]]).landed).toEqual([[15, "a.strike 1", 1.5], [19, "a.strike 2", 2]]);
  });

  it("counts of a group of buffs the one of the highest priority, of equals the last given", () => {
    const ranked = (id: string, value: number, priority: number) => raises(id, value, { stackGroup: "one", priority: { from: "kit", value: priority } });
    const buffs = [ranked("high", 0.1, 2), ranked("low", 0.9, 1), ranked("last", 0.4, 2)];
    const triggers = buffs.map((buff) => when(buff.id, onCast("battle"), gives(buff.id)));
    expect(play({ a: { skills: { strike }, buffs, triggers } }, [[10, "a.strike"]]).landed).toEqual([[15, "a.strike 1", 1.4]]);
  });

  it("raises the enemy's debuffs for the whole team, and an operator's own buff for them alone", () => {
    const buffs = [raises("own", 0.5), raises("debuff", 0.2, { target: "enemy", modifiers: [{ zone: "damageTaken", value: 0.2 }] })];
    const triggers = buffs.map((buff) => when(buff.id, onCast("battle"), gives(buff.id)));
    const { landed } = play({ a: { skills: { strike }, buffs, triggers }, b: { skills: { strike } } }, [[10, "a.strike"], [20, "b.strike"]]);
    expect(landed).toEqual([[15, "a.strike 1", 1.8], [25, "b.strike 1", 1.2]]);
  });

  it("doesn't raise damage read from an event, which a recording buff doesn't record again", () => {
    const buffs = [raises("records", 1, { duration: 1, records: { rate: 0.5 } })];
    const burst = { ...hitOf("burst", { scaleValue: 0, frames: [0] }), fixedDamage: { eventRecorded: true } } as const;
    const triggers = [when("start", onCast("battle"), gives("records")), when("end", { event: "buffEnded", buff: "records" }, { kind: "hits", hits: [burst] })];
    const { landed } = play({ a: { skills: { strike }, buffs, triggers } }, [[10, "a.strike"]]);
    expect(landed.map(([frame, , damage]) => [frame, damage])).toEqual([[15, 2], [40, 1]]);
  });

  it("lands what two operators hit on one frame in the order of their ids, whoever pressed first", () => {
    const { landed } = play({ a: { skills: { strike } }, b: { skills: { strike } } }, [[10, "b.strike"], [10, "a.strike"]]);
    expect(landed.map(([, what]) => what)).toEqual(["a.strike 1", "b.strike 1"]);
  });
});

describe("buffs", () => {
  const layered = (more: Partial<KitBuff>) => ({
    skills: { strike },
    buffs: [raises("layer", 0.1, { duration: 1, maxStacks: 2, ...more })],
    triggers: [when("layer", onCast("battle"), gives("layer"))],
  });

  it("keeps as many layers as it may, the oldest going first", () => {
    const { landed } = play({ a: layered({}) }, [[0, "a.strike"], [10, "a.strike"], [20, "a.strike"], [36, "a.strike"]]);
    expect(landed).toEqual([[5, "a.strike 1", 1.1], [15, "a.strike 1", 1.2], [25, "a.strike 1", 1.2], [41, "a.strike 1", 1.2]]);
  });

  it("starts every layer's time again on a shared timer", () => {
    const late: Act = { kind: "battle", hits: [{ at: 32 }] };
    const presses = [[0, "a.strike"], [10, "a.late"]] as const;
    const own = { ...layered({}), skills: { strike, late } };
    const shared = { ...layered({ sharedTimer: true }), skills: { strike, late } };
    expect(play({ a: own }, presses).landed.at(-1)).toEqual([42, "a.late 1", 1]);
    expect(play({ a: { ...shared, skills: { strike, late: { kind: "battle", hits: [{ at: 28 }] } } } }, presses).landed.at(-1)).toEqual([38, "a.late 1", 1.2]);
    expect(play({ a: { ...own, skills: { strike, late: { kind: "battle", hits: [{ at: 28 }] } } } }, presses).landed.at(-1)).toEqual([38, "a.late 1", 1.1]);
  });

  it("gives a buff a cast uses up to that cast's hits alone", () => {
    const buffs = [raises("next", 0.5, { consumedBy: ["battle"], target: "team" })];
    const triggers = [when("next", onCast("combo"), gives("next"))];
    const late: Act = { kind: "battle", hits: [{ at: 5 }, { at: 25 }] };
    const { landed } = play({ a: { skills: { call: { kind: "combo", hits: [] }, late }, buffs, triggers }, b: { skills: { strike } } }, [[0, "a.call"], [31, "a.late"], [45, "b.strike"]]);
    expect(landed).toEqual([[36, "a.late 1", 1.5], [50, "b.strike 1", 1], [56, "a.late 2", 1.5]]);
  });

  it("gives every Link there is to the next battle skill or ultimate", () => {
    const buffs = [raises("link", 0, { link: true, target: "team", maxStacks: 4, modifiers: [] })];
    const triggers = [when("link", onCast("combo"), gives("link"))];
    const kit = { skills: { call: { kind: "combo", hits: [] }, strike } as const, buffs, triggers };
    const { landed } = play({ a: kit }, [[0, "a.call"], [31, "a.call"], [62, "a.strike"], [93, "a.strike"]]);
    expect(landed).toEqual([[67, "a.strike 1", 1.3], [98, "a.strike 1", 1]]);
  });

  it("gives them all to the first one's cast, before its first hit: a teammate's a frame later has none", () => {
    // The logs' pairs of battle skills and ultimates near each other (round 121): always the one pressed first,
    // 4e5e's Rossi at 59.07 s before Gilberta at 61.10 s.
    const buffs = [raises("link", 0, { link: true, target: "team", maxStacks: 4, modifiers: [] })];
    const triggers = [when("link", onCast("combo"), gives("link"))];
    const a = { skills: { call: { kind: "combo", hits: [] }, strike } as const, buffs, triggers };
    const { landed } = play({ a, b: { skills: { strike } } }, [[0, "a.call"], [31, "a.call"], [62, "b.strike"], [63, "a.strike"]]);
    expect(landed).toEqual([[67, "b.strike 1", 1.3], [68, "a.strike 1", 1]]);
  });

  it("ticks from its start on, its first tick without the buff, and once more on the frame it ends", () => {
    const buffs = [raises("aura", 0.5, { duration: 2, every: 1, tickOnApply: true })];
    const triggers = [when("aura", onCast("battle"), gives("aura")), when("tick", { event: "buffTick", buff: "aura" }, { kind: "hits", hits: [hitOf("tick", { frames: [0], scale: ["atk_scale"] })] }, { skill: "a.none" })];
    const { landed } = play({ a: { skills: { none: { kind: "battle", hits: [] } }, buffs, triggers } }, [[10, "a.none"]]);
    expect(landed.map(([frame, , damage]) => [frame, damage])).toEqual([[10, 1], [40, 1.5], [70, 1]]);
  });

  it("lasts longer by what a trigger adds to a running one", () => {
    const buffs = [raises("long", 0.5, { duration: 1 })];
    const triggers = [when("long", onCast("battle"), gives("long")), when("longer", { event: "hit" }, { kind: "extendBuff", buff: "long", seconds: 1 })];
    const skills = { late: { kind: "battle", hits: [{ at: 5 }, { at: 58 }, { at: 91 }] } } as const;
    expect(play({ a: { skills, buffs, triggers } }, [[0, "a.late"]]).landed.map(([, , damage]) => damage)).toEqual([1.5, 1.5, 1]);
  });

  it("ends with the cast it lasts as long as", () => {
    const buffs = [raises("while", 0.5, { duration: 9, endsWithCast: true })];
    const triggers = [when("while", onCast("battle"), gives("while"))];
    const { landed } = play({ a: { skills: { strike, call: { kind: "combo" } }, buffs, triggers } }, [[0, "a.strike"], [25, "a.call"]]);
    expect(landed).toEqual([[5, "a.strike 1", 1.5], [30, "a.call 1", 1]]);
  });
});

describe("the enemy's statuses", () => {
  const applies = (...what: KitApplication[]): Act => ({ kind: "battle", hits: [{ applies: what }] });

  it.each(["fire", "cryst"] as const)("bursts when %s meets itself, and stacks up to 4", (element) => {
    const { landed, state } = play({ a: { skills: { again: applies(inflict(element, 3)) } } }, [[0, "a.again"], [40, "a.again"]]);
    expect(landed.map(([frame, what]) => [frame, what])).toEqual([[5, "a.again 1"], [45, "a.again 1"], [75, `a burst ${element}`]]);
    expect(state.statuses.infliction).toMatchObject({ element, stacks: 4, ends: 645 });
  });

  it("tells a trigger which kind of skill did it, a delayed burst's too", () => {
    const hits = [{ applies: [inflict("fire")] }];
    const more = { kind: "hits", hits: [hitOf("more")] } as const;
    const triggers = [
      when("by-combos", { event: "inflictionApplied", fromKinds: ["combo"] }, more, { skill: "a.combo" }),
      when("bursts-of-battle-skills", { event: "burst", elements: ["fire"], fromKinds: ["battle"] }, more, { skill: "a.battle" }),
    ];
    const { landed } = play({ a: { skills: { battle: { kind: "battle", hits }, combo: { kind: "combo", hits } }, triggers } }, [[0, "a.battle"], [40, "a.battle"], [90, "a.combo"]]);
    expect(landed.map(([frame, what]) => `${frame} ${what}`)).toEqual(["5 a.battle 1", "45 a.battle 1", "75 a burst fire", "80 a.battle more", "95 a.combo 1", "100 a.combo more", "125 a burst fire"]);
  });

  it("tells a trigger which reaction it was", () => {
    const buffs = [raises("heard", 0.5)];
    const skills = { fire: applies(inflict("fire")), cryst: applies(inflict("cryst")), strike };
    const hears = (status: "solidification" | "combustion") => [when("heard", { event: "reaction", statuses: [status] }, gives("heard"))];
    const after = (status: "solidification" | "combustion") => play({ a: { skills, buffs, triggers: hears(status) } }, [[0, "a.fire"], [40, "a.cryst"], [50, "a.strike"]], { durationFrames: 60 }).landed.at(-1);
    expect([after("solidification"), after("combustion")]).toEqual([[55, "a.strike 1", 1.5], [55, "a.strike 1", 1]]);
  });

  it("forgets an infliction and Vulnerable once their time is over", () => {
    const skills = { fire: applies(inflict("fire", 2), { kind: "vulnerable" }), hit: { kind: "battle" }, again: applies(inflict("cryst")) } as const;
    const after = (...then: [number, string][]) => play({ a: { skills } }, [[0, "a.fire"], ...then], { durationFrames: 640 });
    expect(after([620, "a.hit"]).landed.map(([frame, what]) => [frame, what])).toEqual([[5, "a.fire 1"], [625, "a.hit 1"]]);
    expect(after([620, "a.again"]).landed.map(([, what]) => what)).toEqual(["a.fire 1", "a.again 1"]);
  });

  it("makes a reaction of the infliction another element meets, at the level of its stacks", () => {
    const { landed, state } = play({ a: { skills: { fire: applies(inflict("fire", 2)), cryst: applies(inflict("cryst")) } } }, [[0, "a.fire"], [40, "a.cryst"]], { durationFrames: 60 });
    expect(landed.map(([frame, what]) => [frame, what])).toEqual([[5, "a.fire 1"], [45, "a.cryst 1"], [45, "a reaction cryst"]]);
    expect(state.statuses.infliction).toBeNull();
    expect(state.statuses.reactions[2]).toMatchObject({ level: 2 });
  });

  it("ticks Combustion with the ATK its operator had at the tick before", () => {
    const skills = { cryst: applies(inflict("cryst")), fire: applies(inflict("fire")), rise: { kind: "battle", hits: [] } } as const;
    const buffs = [raises("rise", 0, { duration: 1, modifiers: [{ zone: "atk", value: 1 }] })];
    const triggers = [when("rise", { event: "cast", skills: ["a.rise"] }, gives("rise"))];
    const { landed } = play({ a: { skills, buffs, triggers } }, [[0, "a.cryst"], [40, "a.fire"], [80, "a.rise"]], { durationFrames: 170 });
    const ticks = landed.filter(([frame]) => frame > 45).map(([frame, , damage]) => [frame, damage]);
    expect(ticks.map(([frame]) => frame)).toEqual([75, 105, 135, 165]);
    const [plain] = ticks.map(([, damage]) => damage) as [number];
    expect(ticks.map(([, damage]) => Number(((damage as number) / plain).toFixed(2)))).toEqual([1, 1, 2, 1]);
  });

  it("starts a reaction's time after the stop it is made in", () => {
    const burst: Act = { ...applies(inflict("fire")), kind: "ultimate", timing: { slowdowns: [{ from: 0, scales: new Array<number>(30).fill(0) }] } };
    const { landed } = play({ a: { skills: { cryst: applies(inflict("cryst")), burst } } }, [[0, "a.cryst"], [40, "a.burst"]], { durationFrames: 140 });
    // Made on frame 45, of a stop until 70, and a tick every 30 frames.
    expect(landed.filter(([, what]) => what === "a combustionTick fire").map(([frame]) => frame)).toEqual([100, 130]);
  });

  // Each on frame 45, of a stop from 40 on; what it is over after, with the stop and without. A control: lean-enemy.test.ts.
  const made = (does: KitTrigger["do"][number], stop: number, before: KitApplication = { kind: "vulnerable" }) => {
    const burst: Act = { kind: "ultimate", hits: [], timing: { slowdowns: [{ from: 0, scales: new Array<number>(stop).fill(0) }] } };
    return play({ a: { skills: { before: applies(before), burst, combo: { kind: "combo" } }, triggers: [when("made", onCast("ultimate"), does, { delay: 5, skill: "a.burst" })] } }, [[0, "a.before"], [40, "a.burst"]], { durationFrames: 80 });
  };
  it.each<[string, KitTrigger["do"][number], (state: EndState) => number | undefined]>([
    ["an infliction", { kind: "apply", applies: [inflict("fire")] }, (state) => state.statuses.infliction?.ends],
    ["Vulnerable", { kind: "apply", applies: [{ kind: "vulnerable" }] }, (state) => state.statuses.vulnerable?.ends],
    // The Lift, not a forced one, finds no Vulnerable left and does nothing to the Breach.
    ["a Breach", { kind: "apply", applies: [{ kind: "physicalStatus", status: "breach" }, { kind: "physicalStatus", status: "lift" }] }, (state) => state.statuses.breach?.ends],
    ["a combo's icon", { kind: "openCombo" }, (state) => state.windows.open[0]?.until],
    ["a Link", { kind: "link" }, (state) => state.buffs.active[0]?.ends],
  ])("starts the time of %s after the stop it is made in", (_, does, ends) => {
    const over = (stop: number) => ends(made(does, stop).state) as number;
    expect(over(30) - over(0)).toBe(25);
  });

  it("lets a trigger's hit fired in a stop come as if there were none", () => {
    const hits = { kind: "hits", hits: [hitOf("own", { frames: [10] })] } as const;
    expect(made(hits, 30).landed).toEqual(made(hits, 0).landed);
  });

  it("raises a reaction's damage by what a trigger on it gives, but not by a DMG bonus", () => {
    const skills = { fire: applies(inflict("fire")), cryst: applies(inflict("cryst")) };
    const reaction = (zone: "damageBonus" | "amp", value: number) => {
      const buffs = [raises("heard", 0, { modifiers: [{ zone, value }] })];
      const triggers = [when("heard", { event: "reaction" }, gives("heard"), { beforeDamage: true })];
      return play({ a: { skills, buffs, triggers } }, [[0, "a.fire"], [40, "a.cryst"]], { durationFrames: 60 }).landed.at(-1) as Landed;
    };
    expect(reaction("damageBonus", 0.5)).toEqual(reaction("amp", 0));
    expect(reaction("amp", 0.5)[2] / reaction("amp", 0)[2]).toBeCloseTo(1.5, 3);
  });

  it("lifts a Vulnerable enemy, and makes any other Vulnerable", () => {
    const lift = applies({ kind: "physicalStatus", status: "lift" });
    const { landed, state } = play({ a: { skills: { lift } } }, [[0, "a.lift"], [40, "a.lift"]], { durationFrames: 60 });
    expect(landed.map(([frame, what]) => [frame, what])).toEqual([[5, "a.lift 1"], [45, "a lift physical"], [45, "a.lift 1"]]);
    expect(state.statuses.vulnerable).toMatchObject({ stacks: 2 });
  });

  it("shatters a Solidification by Vulnerable", () => {
    const skills = { fire: applies(inflict("fire")), cryst: applies(inflict("cryst")), crack: applies({ kind: "vulnerable" }) };
    const { landed, state } = play({ a: { skills } }, [[0, "a.fire"], [40, "a.cryst"], [80, "a.crack"]], { durationFrames: 100 });
    expect(landed.slice(3).map(([frame, what]) => [frame, what])).toEqual([[85, "a.crack 1"], [85, "a shatter physical"]]);
    expect(state.statuses.reactions[2]).toBeNull();
  });

  it("counts the stacks a hit used up in that hit", () => {
    const skills = { fire: applies(inflict("fire", 3)), take: { kind: "battle", hits: [{ applies: [{ kind: "consumeInfliction" }], scale: [], scaleValue: { consumed: true } }] } } as const;
    const { landed, state } = play({ a: { skills } }, [[0, "a.fire"], [40, "a.take"]]);
    expect(landed.at(-1)).toEqual([45, "a.take 1", 3]);
    expect(state.statuses.infliction).toBeNull();
  });

  describe("whose own damage crits", () => {
    const ALWAYS = { [Attr.CriticalRate]: 1 };
    const layer = raises("layer", 0.5, { duration: 10, maxStacks: 9 });
    const hears = (id: string, on: Partial<Extract<KitTrigger["on"], { event: "hit" }>> = {}) => when(id, { event: "hit", crit: true, ...on }, gives("layer"));
    const skills = {
      fire: applies(inflict("fire")),
      cryst: applies(inflict("cryst")),
      weak: applies({ kind: "vulnerable" }),
      lift: applies({ kind: "physicalStatus", status: "lift" }),
      breach: applies({ kind: "physicalStatus", status: "breach" }),
    };
    /** Everything crits, and each crit that is heard gives a layer. */
    const layers = (presses: readonly (readonly [number, string])[], kit: Kit = { triggers: [hears("crit")] }, more = {}) =>
      play({ a: { skills, buffs: [layer], panel: ALWAYS, ...kit } }, presses, { options: { crit: "distribution" }, ...more });
    const ended = ({ state }: { readonly state: EndState }) => state.buffs.active.length;

    it("tells a trigger on crits, a Lift's before the hit behind it lands", () => {
      const { landed } = layers([[0, "a.weak"], [40, "a.lift"]], undefined, { durationFrames: 60 });
      expect(landed.map(([frame, what]) => [frame, what])).toEqual([[5, "a.weak 1"], [45, "a lift physical"], [45, "a.lift 1"]]);
      // The first hit's layer raises the Lift's hit, and so does the Lift's own.
      expect((landed[2]?.[2] as number) / (landed[0]?.[2] as number)).toBeCloseTo(2, 3);
    });

    it.each([
      ["a reaction", [[0, "a.fire"], [40, "a.cryst"]], 3],
      ["a Breach", [[0, "a.weak"], [40, "a.breach"]], 3],
      ["a Shatter", [[0, "a.fire"], [40, "a.cryst"], [80, "a.weak"]], 5],
      ["a burst, a while after its hit,", [[0, "a.fire"], [40, "a.fire"]], 3],
    ] as const)("tells it of %s after the hit behind it", (_, presses, crits) => {
      const played = layers(presses, undefined, { durationFrames: 100 });
      expect(ended(played)).toBe(crits);
      expect(played.landed).toHaveLength(crits);
    });

    it("lets a trigger's hit on the crit of the hit land without the layer of its reaction's crit", () => {
      const extra = { kind: "hits", now: true, hits: [hitOf("extra", { frames: [0], damageType: "none" })] } as const;
      const triggers = [hears("crit"), when("extra", { event: "hit", crit: true, kinds: ["battle"] }, extra, { skill: "a.none" })];
      const { landed } = layers([[0, "a.fire"], [40, "a.cryst"]], { skills: { ...skills, none: { kind: "battle", hits: [] } }, triggers }, { durationFrames: 60 });
      expect(landed.map(([, what]) => what)).toEqual(["a.fire 1", "a.none extra", "a.cryst 1", "a reaction cryst", "a.none extra"]);
      // The layers of the first hit, its extra one and the second hit.
      expect((landed[4]?.[2] as number) / (landed[0]?.[2] as number)).toBeCloseTo(2.5, 3);
    });

    it("tells no trigger that asks for the hit's skill or for a status, nor a teammate's, nor of a tick of Combustion", () => {
      const presses = [[0, "a.cryst"], [40, "a.fire"]] as const;
      const more = { durationFrames: 120 };
      expect(ended(layers(presses, { triggers: [hears("crit")] }, more))).toBe(3);
      expect(ended(layers(presses, { triggers: [hears("crit", { kinds: ["battle"] })] }, more))).toBe(2);
      expect(ended(layers(presses, { triggers: [when("shatter", { event: "shatter" }, gives("layer"))] }, more))).toBe(0);
      const teammates = play({ a: { skills, panel: ALWAYS }, b: { buffs: [layer], triggers: [hears("crit")] } }, presses, { options: { crit: "distribution" }, ...more });
      expect(ended(teammates)).toBe(0);
    });

    it("is one of its hit's cast for a trigger that acts once a cast, a burst's too", () => {
      const kit = { triggers: [hears("crit", {}), { ...hears("once"), maxPerCast: 1 }] };
      // A layer of each crit, and one more of each cast.
      expect(ended(layers([[0, "a.weak"], [40, "a.lift"]], kit, { durationFrames: 60 }))).toBe(3 + 2);
      expect(ended(layers([[0, "a.fire"], [40, "a.fire"]], kit, { durationFrames: 100 }))).toBe(3 + 2);
    });

    it("lets the triggers on the status and on its crit act in the kit's order, before what either sets off", () => {
      const more = (id: string, on: KitTrigger["on"], then = {}) => when(id, on, { kind: "gain", gains: [{ stack: "n", amount: 1 }] }, then);
      const kit = { stacks: [{ id: "n", label: "n", max: 9 }], buffs: [layer, raises("late", 1)] };
      const triggers = [more("burst", { event: "burst" }), when("late", { event: "stackAtLeast", stack: "n", atLeast: 1 }, gives("late"), { if: { buffLayers: "layer", atLeast: 3 } }), hears("crit")];
      const { state } = layers([[0, "a.fire"], [40, "a.fire"]], { ...kit, triggers }, { durationFrames: 80 });
      // Three layers, the burst's among them, by the time what its trigger gained is heard.
      expect(state.buffs.active).toHaveLength(4);
      // The burst's own layer too is there to be ended.
      const ends = [hears("crit"), when("burst", { event: "burst" }, { kind: "endBuff", buff: "layer" })];
      expect(ended(layers([[0, "a.fire"], [40, "a.fire"]], { triggers: ends }, { durationFrames: 80 }))).toBe(0);
    });
  });

  it("holds the enemy's inflictions through a freeze, and not its reactions", () => {
    const freeze: KitApplication = { kind: "control", status: "frozen", seconds: 2, freezes: true };
    const kit = (...then: KitApplication[]) => ({ a: { skills: { cryst: applies(inflict("cryst")), fire: applies(inflict("fire")), hold: applies(...then) } } });
    const ends = (presses: readonly (readonly [number, string])[], ...then: KitApplication[]) => play(kit(...then), presses, { durationFrames: 60 }).state.statuses;
    expect(ends([[0, "a.fire"], [20, "a.hold"]], freeze).infliction?.ends).toBe((ends([[0, "a.fire"], [20, "a.hold"]]).infliction?.ends ?? 0) + 60);
    const reaction = [[0, "a.cryst"], [10, "a.fire"], [20, "a.hold"]] as const;
    expect(ends(reaction, freeze).reactions[0]).toEqual(ends(reaction).reactions[0]);
  });
});

describe("Stagger", () => {
  it("breaks once the bar is empty, takes no more until it is over, and raises damage meanwhile", () => {
    const heavy: Act = { kind: "battle", hits: [{ poise: 9999 }] };
    const { landed, state } = play({ a: { skills: { heavy, strike } } }, [[0, "a.heavy"], [60, "a.strike"], [90, "a.heavy"]], { durationFrames: 120 });
    expect(landed.map(([, , damage]) => damage)).toEqual([1, 1.3, 1.3]);
    expect(state.stagger).toMatchObject({ bar: 0 });
    expect(state.stagger.staggered_until).toBeGreaterThan(120);
  });

  const status = (status: "lift" | "knockdown" | "crush" | "breach", forced = false, poise?: number): Act => ({
    kind: "battle",
    hits: [{ ...(poise === undefined ? {} : { poise }), applies: [{ kind: "physicalStatus", status, ...(forced ? { forced } : {}) }] }],
  });

  it("falls by 10 more at each Lift and Knock Down that lands, not at a Crush, a Breach or one the enemy refuses", () => {
    const skills = { lift: status("lift", true), knock: status("knockdown", true, 5), refused: status("lift"), crush: status("crush"), breach: status("breach") };
    const bar = (...pressed: string[]) => play({ a: { skills } }, pressed.map((skill, n) => [n * 40, `a.${skill}`]), { durationFrames: 160 }).state.stagger.bar;
    expect([bar("lift"), bar("knock"), bar("refused"), bar("refused", "lift")]).toEqual([270, 265, 280, 270]);
    expect([bar("refused", "refused"), bar("lift", "crush"), bar("lift", "breach")]).toEqual([270, 270, 270]);
  });

  it("falls by a Lift's 10 raised half a percent for each point of its operator's Arts Intensity", () => {
    const buffs = [raises("arts", 0, { modifiers: [{ zone: "artsIntensity", value: 100 }] })];
    const kit = { skills: { lift: status("lift", true, 20) }, buffs, triggers: [when("arts", onCast("battle"), gives("arts"))] };
    expect(play({ a: kit }, [[0, "a.lift"]], { durationFrames: 30 }).state.stagger.bar).toBe(280 - 15 - 20);
  });

  it("falls by a Lift's or Knock Down's 10 × its operator's Stagger efficiency, but not one for Final Strikes alone", () => {
    const bar = (what: "lift" | "knockdown", more: { decorations?: "finalStrike"[] }) => {
      const buffs = [raises("force", 0, { modifiers: [{ attr: 26, value: 0.5, ...more }] })];
      const kit = { skills: { press: status(what, true, 20) }, buffs, triggers: [when("force", onCast("battle"), gives("force"))] };
      return play({ a: kit }, [[0, "a.press"]], { durationFrames: 30 }).state.stagger.bar;
    };
    for (const what of ["lift", "knockdown"] as const) expect([bar(what, {}), bar(what, { decorations: ["finalStrike"] })]).toEqual([280 - 15 - 30, 280 - 10 - 20]);
  });

  it("breaks at a Lift before the hit that made it, which the Stagger raises and the Lift's own damage misses", () => {
    const skills = { heavy: { kind: "battle", hits: [{ poise: 275 }] }, lift: status("lift", true), strike } as const;
    const { landed } = play({ a: { skills } }, [[0, "a.heavy"], [40, "a.strike"], [80, "a.lift"]]);
    const unbroken = play({ a: { skills } }, [[80, "a.lift"]]).landed;
    expect(landed.slice(1)).toEqual([[45, "a.strike 1", 1], unbroken[0], [85, "a.lift 1", 1.3]]);
  });

  it("raises the hit behind a Lift that breaks the bar by what is for a Staggered enemy too", () => {
    const buffs = [raises("while", 0, { modifiers: [{ zone: "amp", value: 0.5, if: { enemyStaggered: true } }] })];
    const kit = { skills: { lift: status("lift", true), heavy: { kind: "battle", hits: [{ poise: 275 }] } }, buffs, triggers: [when("while", onCast("battle"), gives("while"))] } as const;
    expect(play({ a: kit }, [[0, "a.heavy"], [40, "a.lift"]]).landed.at(-1)).toEqual([45, "a.lift 1", 1.95]);
  });

  it("tells the triggers on a Stagger of a Lift's before the hit behind it lands", () => {
    const kit = { skills: { lift: status("lift", true), heavy: { kind: "battle", hits: [{ poise: 275 }] } }, buffs: [raises("after", 0.5)], triggers: [when("after", { event: "staggered" }, gives("after"))] } as const;
    expect(play({ a: kit }, [[0, "a.heavy"], [40, "a.lift"]]).landed.at(-1)).toEqual([45, "a.lift 1", 1.95]);
  });
});

describe("SP, energy and cooldowns", () => {
  it("regenerates 8 SP a second, half a second after any is spent", () => {
    const skills = { strike: { ...strike, sp: 180 } };
    expect(press({ a: { skills } }, [["a", "battle"], ["a", "battle"]], { durationFrames: 900 })).toEqual(["0 a.strike"]);
    const cheaper = { strike: { ...strike, sp: 120 } };
    expect(press({ a: { skills: cheaper } }, [["a", "battle"], ["a", "battle"]])).toEqual(["0 a.strike", "165 a.strike"]);
  });

  it("has the stage's SP to begin with and at most, and its share of what regenerates and is given", () => {
    const gives50: Act = { kind: "battle", hits: [{ sp: 50 }] };
    const after = (durationFrames: number, stageSp: StageSp) => play({ a: { skills: { gives50 } } }, [[0, "a.gives50"]], { durationFrames, stageSp }).state.sp.amount;
    expect(after(30, { start: 700, max: 900, regenScale: 2, gainScale: 3 })).toBeCloseTo(700 + 16 + 150);
    expect(after(30, { start: 700, max: 750 })).toBe(750);
  });

  it("spends the SP skills gave back first, which gives no ultimate energy", () => {
    const back: Act = { kind: "battle", sp: 100, hits: [{ sp: 50, spKind: "returned" }] };
    const energy = (skill: string) => play({ a: { skills: { back, plain: { kind: "battle", sp: 100 }, big: { kind: "ultimate", energy: 300 } } } }, [[0, skill], [40, "a.plain"]], { startEnergy: {} }).state.energy[0] as number;
    expect(energy("a.back") / energy("a.plain")).toBeCloseTo(0.75, 9);
  });

  it("starts a skill again once its cooldown is over, sooner by what a trigger takes off", () => {
    const slow: Act = { kind: "battle", cooldown: 5 };
    const triggers = [when("sooner", { event: "hit" }, { kind: "cooldown", who: "self", skills: "battle", seconds: -2 })];
    expect(press({ a: { skills: { slow } } }, [["a", "battle"], ["a", "battle"]])).toEqual(["0 a.slow", "150 a.slow"]);
    expect(press({ a: { skills: { slow }, triggers } }, [["a", "battle"], ["a", "battle"]])).toEqual(["0 a.slow", "90 a.slow"]);
  });
});

describe("time standing still", () => {
  const slowdown = (frames: number) => ({ slowdowns: [{ from: 0, scales: new Array<number>(frames).fill(0) }] });
  const burst: Act = { kind: "ultimate", timing: slowdown(30) };

  it("holds a buff given inside it for the rest of it, the caster's own in their own combo too", () => {
    const kit: Kit = { skills: { call: { kind: "combo", hits: [], timing: slowdown(10) }, strike }, buffs: [raises("own", 0.5, { duration: 1 })], triggers: [when("own", onCast("combo"), gives("own"))] };
    expect([34, 35].map((at) => play({ a: kit }, [[0, "a.call"], [at, "a.strike"]]).landed.at(-1))).toEqual([[39, "a.strike 1", 1.5], [40, "a.strike 1", 1]]);
  });

  it("holds teammates and buffs through an ultimate, and not who cast it", () => {
    const buffs = [raises("short", 0.5, { duration: 1, target: "team" })];
    const triggers = [when("short", onCast("battle"), gives("short"))];
    const { landed } = play({ a: { skills: { burst } }, b: { skills: { long: { kind: "battle", hits: [{ at: 28 }] } }, buffs, triggers } }, [[0, "b.long"], [10, "a.burst"]]);
    expect(landed).toEqual([[15, "a.burst 1", 1.5], [58, "b.long 1", 1.5]]);
  });

  const throws: Act = { kind: "battle", hits: [{ at: 28, launch: 0, thrown: true }] };

  it("holds what the caster of an ultimate has thrown, for all of its stop, and neither what is on their body nor what this cast throws", () => {
    const lands = (kind: Act["kind"], thrown = throws) =>
      play({ a: { skills: { throws: thrown, stops: { kind, hits: [{ at: 12, launch: 0, thrown: true }], timing: slowdown(30) } } } }, [[0, "a.throws"], [10, "a.stops"]]).landed.map(([frame, what]) => [frame, what]);
    expect(lands("ultimate")).toEqual([[22, "a.stops 1"], [58, "a.throws 1"]]);
    expect(lands("ultimate", { kind: "battle", hits: [{ at: 28, launch: 0 }] })).toEqual([[22, "a.stops 1"], [28, "a.throws 1"]]);
    // A combo's slow-down names what its caster has thrown.
    expect(lands("combo")).toEqual([[22, "a.stops 1"], [28, "a.throws 1"]]);
  });

  it("holds what a trigger throws as what a skill does, and what waits for an entity it has sent out, from its launch on", () => {
    const thrown = { kind: "hits", hits: [hitOf("thrown", { at: 25, thrown: true })] } as const;
    const onArrival = { kind: "hits", hits: [hitOf("arrived", { at: 0 })] } as const;
    const lands = (trigger: KitTrigger, ultimateAt: number) => {
      const { landed } = play({ a: { skills: { throws: { kind: "battle", hits: [] }, burst }, triggers: [trigger] } }, [[0, "a.throws"], [ultimateAt, "a.burst"]]);
      return landed.find(([, what]) => what !== "a.burst 1")?.[0];
    };
    expect(lands(when("throws", onCast("battle"), thrown, { skill: "a.throws" }), 10)).toBe(55);
    const waits = (more: Partial<KitTrigger>) => when("waits", onCast("battle"), onArrival, { skill: "a.throws", delay: 25, ...more });
    // The ultimate cuts its cast short, so what hasn't left it by then never comes.
    expect([lands(waits({ launch: 0 }), 10), lands(waits({ launch: 10 }), 10), lands(waits({ launch: 11 }), 10), lands(waits({}), 10)]).toEqual([55, 55, undefined, undefined]);
  });

  it("holds a throw for each frame once, whichever stops share it", () => {
    // Under a teammate's stop from 5 to 35 and its operator's own from 10 to 40, it needs 23 frames more after both.
    const free = { kind: "ultimate", energy: 0, hits: [], timing: { ...slowdown(30), showFrames: 0 } } as const;
    const lands = (own: number, other: number, combo?: number) => {
      const a = { skills: { throws, combo: { kind: "combo", hits: [], timing: slowdown(18) }, burst: free } } as const;
      const presses = [[0, "a.throws"], [own, "a.burst"], [other, "b.burst"], ...(combo === undefined ? [] : [[combo, "a.combo"] as const])] as const;
      return play({ a, b: { skills: { burst: free } } }, [...presses].sort((x, y) => x[0] - y[0])).landed.find(([, what]) => what === "a.throws 1")?.[0];
    };
    expect([lands(10, 5), lands(5, 10), lands(5, 35)]).toEqual([63, 63, 88]);
    // Its operator's combo doesn't hold it, so the ultimate that cuts the combo short holds it whole.
    expect(lands(10, 80, 5)).toBe(58);
    grid({ own: [4, 12, 27, 28], other: [3, 12, 20, 33, 42, 57], combo: [2, 11, 26] }, ({ own, other, combo }) => lands(own, other, combo));
  });

  it("starts an ultimate only once the cinematics of those before it are over, and any other skill inside one", () => {
    const free: Act = { ...burst, energy: 0 };
    const shown = (showFrames: number): Act => ({ ...free, timing: { ...slowdown(30), showFrames } });
    const turns = (first: Act) => press({ a: { skills: { burst: first } }, b: { skills: { burst: free } } }, [["a", "ultimate"], ["b", "ultimate"], ["a", "ultimate"]]);
    expect(turns(shown(24))).toEqual(["0 a.burst", "24 b.burst", "54 a.burst"]);
    expect(turns(shown(36))).toEqual(["0 a.burst", "36 b.burst", "66 a.burst"]);
    const skills = { burst: free, strike, combo: { kind: "combo" } } as const;
    expect(press({ a: { skills }, b: { skills } }, [["a", "ultimate"], ["b", "ultimate"], ["a", "ultimate"]])).toEqual(["0 a.burst", "30 b.burst", "60 a.burst"]);
    // A combo's slow-down holds no ultimate.
    expect(press({ a: { skills: { combo: { kind: "combo", timing: slowdown(30) } } }, b: { skills } }, [["a", "combo"], ["b", "ultimate"]])).toEqual(["0 a.combo", "0 b.burst"]);
    for (const other of ["battle", "combo"] as const) expect(press({ a: { skills }, b: { skills } }, [["a", "ultimate"], ["b", other]])[1]).toBe(`0 b.${other === "battle" ? "strike" : other}`);
  });

  it("holds everyone for both stops where an ultimate starts inside the last frames of another's, its caster only after them", () => {
    // a's stop from 10 to 40, its cinematic to 34, when b's starts, to 64.
    const long: Act = { ...burst, hits: [{ at: 40 }, { at: 49 }, { at: 50 }], energy: 0, timing: { ...slowdown(30), showFrames: 24 } };
    const a: Kit = { skills: { strike, burst: long }, buffs: [raises("second", 0.5, { duration: 1 })], triggers: [when("second", onCast("battle"), gives("second"))] };
    const { landed } = play({ a, b: { skills: { burst: { ...burst, energy: 0 } } } }, [[0, "a.strike"], [10, "a.burst"], [34, "b.burst"]]);
    // The buff's second is up on frame 30, held for the 54 frames.
    expect(landed.filter(([, what]) => what.startsWith("a.burst"))).toEqual([[74, "a.burst 1", 1.5], [83, "a.burst 2", 1.5], [84, "a.burst 3", 1]]);
  });

  it("holds from a cast's later stop on what came up before it, and nothing where the cast ends or skips it", () => {
    const later = (more: object = {}): Act => ({ kind: "battle", timing: { slowdowns: [{ from: 20, scales: new Array<number>(30).fill(0) }], ...more } });
    const b = { skills: { strike: { kind: "battle", hits: [{ at: 25 }] } } } as const;
    const lands = (skills: Readonly<Record<string, Act>>, presses: readonly (readonly [number, string])[]) => play({ a: { skills }, b }, presses).landed.filter(([, what]) => what.startsWith("b."));
    expect(lands({ slow: later() }, [[0, "a.slow"], [10, "b.strike"]])).toEqual([[65, "b.strike 1", 1]]);
    expect(lands({ slow: later(), strike }, [[0, "a.slow"], [10, "b.strike"], [15, "a.strike"]])).toEqual([[35, "b.strike 1", 1]]);
    expect(lands({ slow: later({ jumps: [{ at: 5, to: 40 }] }) }, [[0, "a.slow"], [10, "b.strike"]])).toEqual([[35, "b.strike 1", 1]]);
    expect(lands({ slow: later({ jumps: [{ at: 5, to: 15 }] }) }, [[0, "a.slow"], [5, "b.strike"]])).toEqual([[60, "b.strike 1", 1]]);
  });

  it("lets two combos pressed together each run on", () => {
    const combo: Act = { kind: "combo", hits: [{ at: 20 }], timing: slowdown(10) };
    const { landed } = play({ a: { skills: { combo } }, b: { skills: { combo, strike } } }, [[0, "a.combo"], [2, "b.combo"]]);
    expect(landed).toEqual([[20, "a.combo 1", 1], [22, "b.combo 1", 1]]);
  });

  /** A hit-stop of every strike, from one of its frames on. */
  const hitStop = (frame: number, scales: readonly number[]): KitTrigger => when("stop", onCast("battle"), { kind: "timeDilation", skill: "a.strike", frame, scales, operator: true, target: false }, { delay: frame });

  it("moves what a skill still has to do by what its hit-stop has taken by then, and not what has left it", () => {
    const hits = [{ at: 5 }, { at: 6 }, { at: 25 }, { at: 26, launch: 6 }, { at: 25, launch: 5 }];
    const { landed } = play({ a: { skills: { strike: { kind: "battle", hits } }, triggers: [hitStop(5, [0, 0, 0.5, 0.5, 0.5, 0.5])] } }, [[0, "a.strike"]]);
    expect(landed.map(([frame, what]) => [frame, what])).toEqual([[5, "a.strike 1"], [9, "a.strike 2"], [25, "a.strike 5"], [29, "a.strike 3"], [30, "a.strike 4"]]);
  });

  it("holds nothing that comes on the first frame of its hit-stop", () => {
    const hits = [{ at: 5 }, { at: 5, launch: 0 }, { at: 6 }];
    const { landed } = play({ a: { skills: { strike: { kind: "battle", hits } }, triggers: [hitStop(5, [0, 0, 0])] } }, [[0, "a.strike"]]);
    expect(landed.map(([frame]) => frame)).toEqual([5, 5, 9]);
  });

  it("lets nothing start in a hit-stop but an ultimate", () => {
    const skills = { strike, combo: { kind: "combo" }, ultimate: { kind: "ultimate", energy: 0 } } as const;
    const after = (cast: "combo" | "ultimate") => press({ a: { skills, triggers: [hitStop(5, new Array<number>(10).fill(0.1))] } }, [["a", "battle"], ["a", cast]]).at(-1);
    expect([after("combo"), after("ultimate")]).toEqual(["15 a.combo", "5 a.ultimate"]);
  });

  it("holds a hit-stop, and the chain of attacks, through a teammate's slow-down", () => {
    // b's ultimate comes at 8, once its battle skill has hit.
    const b: Kit = { skills: { wait: { kind: "battle", hits: [{ at: 8 }] }, burst: { ...burst, energy: 0 } } };
    const pressed = (a: Kit, first: "basic" | "battle", then: "basic" | "combo") => press({ a, b }, [["a", first], ["b", "battle"], ["b", "ultimate"], ["a", then]], { durationFrames: 60 })[3];
    const stopped: Kit = { skills: { strike, combo: { kind: "combo" } }, triggers: [hitStop(5, new Array<number>(10).fill(0.1))] };
    expect(pressed(stopped, "battle", "combo")).toBe("45 a.combo");
    const window = { from: 10, to: 25, skills: ["a.two"] };
    const chain: Kit = { skills: { one: { kind: "basic", timing: { windows: [window], inputMap: ["a.two"] } }, two: { kind: "basic", chainStep: true } } };
    expect(pressed(chain, "basic", "basic")).toBe("40 a.two");
  });

  it("leaves a jump judged again inside a hit-stop where the stop has moved it", () => {
    const skips: Act = { kind: "battle", hits: [{ at: 8 }], jumps: [{ at: 7, to: 20, if: { enemyVulnerable: 0 } }], timing: { jumps: [{ at: 7, to: 20, conditional: true }] } };
    const stop = when("stop", onCast("battle"), { kind: "timeDilation", skill: "a.skips", frame: 5, scales: new Array<number>(8).fill(0.5), operator: true, target: false }, { delay: 5 });
    const judge = when("judge", onCast("battle"), { kind: "judgeJump", skill: "a.skips", at: 7 }, { delay: 6 });
    expect(play({ a: { skills: { skips }, triggers: [stop, judge] } }, [[0, "a.skips"]]).landed).toEqual([]);
  });

  it("lets a hit-stop inside a longer one end nothing", () => {
    const triggers = [hitStop(5, new Array<number>(10).fill(0.5)), { ...hitStop(7, [0, 0]), id: "inner" }];
    expect(press({ a: { skills: { strike, combo: { kind: "combo" } }, triggers } }, [["a", "battle"], ["a", "combo"]])).toEqual(["0 a.strike", "17 a.combo"]);
  });

  it("keeps a buff that ends with the cast through its hit-stop, and no other", () => {
    const strikes = (endsWithCast?: true) => {
      const buffs = [raises("short", 0.5, { duration: 0.2, ...(endsWithCast ? { endsWithCast } : {}) })];
      const triggers = [when("short", onCast("battle"), gives("short")), hitStop(2, [0, 0, 0, 0])];
      return play({ a: { skills: { strike }, buffs, triggers } }, [[0, "a.strike"]]).landed;
    };
    expect([strikes(true), strikes()]).toEqual([[[9, "a.strike 1", 1.5]], [[9, "a.strike 1", 1]]]);
  });
});

describe("a cast", () => {
  it("loses the hits that haven't left it when another skill starts", () => {
    const long: Act = { kind: "battle", hits: [{ at: 5 }, { at: 25 }, { at: 26, launch: 10 }, { at: 27, launch: 11 }] };
    const { landed } = play({ a: { skills: { long, call: { kind: "combo", hits: [] } } } }, [[0, "a.long"], [10, "a.call"]]);
    expect(landed.map(([frame, what]) => [frame, what])).toEqual([[5, "a.long 1"], [26, "a.long 3"]]);
  });

  it("loses them too where a stop has moved the frame it began past the one it is cut short on", () => {
    const stop = { from: 0, scales: new Array<number>(25).fill(0) };
    const one: Act = { kind: "basic", hits: [{ launch: 3 }] };
    const burst: Act = { kind: "ultimate", hits: [], energy: 0, timing: { slowdowns: [stop] } };
    const { landed } = play({ a: { skills: { one } }, b: { skills: { burst } } }, [[4, "b.burst"], [26, "a.one"], [27, "b.burst"], [28, "a.one"]]);
    expect(landed.filter(([, what]) => what === "a.one 1")).toHaveLength(1);
  });

  it("loses of a volley the shots not yet thrown, and a player lets the last one out first", () => {
    const volley: Act = { kind: "battle", hits: [{ frames: [10, 12, 30], count: 3, launch: [4, 8, 20] }] };
    const team: { a: Kit } = { a: { skills: { volley, call: { kind: "combo", hits: [] } } } };
    expect(play(team, [[0, "a.volley"], [8, "a.call"]]).landed.map(([frame]) => frame)).toEqual([10, 12]);
    expect(press(team, [["a", "battle"], ["a", "combo"]])).toEqual(["0 a.volley", "20 a.call"]);
  });

  it("skips the frames of a jump", () => {
    const skips: Act = { kind: "battle", hits: [{ at: 5 }, { at: 15 }, { at: 25 }], timing: { jumps: [{ at: 10, to: 20, conditional: false }] } };
    const { landed } = play({ a: { skills: { skips } } }, [[0, "a.skips"]]);
    expect(landed.map(([frame, what]) => [frame, what])).toEqual([[5, "a.skips 1"], [15, "a.skips 3"]]);
  });

  it("throws a shot as much sooner as a jump before it skips", () => {
    const skips: Act = { kind: "battle", hits: [{ at: 40, launch: 30 }], timing: { jumps: [{ at: 10, to: 20, conditional: false }] } };
    const cutAt = (frame: number) => play({ a: { skills: { skips, call: { kind: "combo", hits: [] } } } }, [[0, "a.skips"], [frame, "a.call"]]).landed.map(([lands]) => lands);
    expect([cutAt(19), cutAt(20)]).toEqual([[], [30]]);
  });

  it("never comes to a jump among the frames another one skips", () => {
    const jumps = [{ at: 10, to: 20, conditional: false }, { at: 15, to: 45, conditional: false }];
    const kit: Kit = { skills: { skips: { kind: "battle", hits: [{ at: 15 }, { at: 30 }], timing: { jumps } }, ultimate: { kind: "ultimate", energy: 0 } } };
    expect(play({ a: kit }, [[0, "a.skips"]]).landed.map(([frame]) => frame)).toEqual([20]);
    // Which could start at once, but for the hit still to come.
    expect(press({ a: kit }, [["a", "battle"], ["a", "ultimate"]], { durationFrames: 90 })).toEqual(["0 a.skips", "20 a.ultimate"]);
  });

  it("comes to a jump on whose frame it is held only after that, and later by as much", () => {
    const skips: Act = { kind: "battle", hits: [{ at: 3 }, { at: 12 }, { at: 25 }], timing: { jumps: [{ at: 5, to: 20, conditional: false }] } };
    const slows: Act = { kind: "combo", hits: [], timing: { slowdowns: [{ from: 3, scales: new Array<number>(10).fill(0) }] } };
    const { landed } = play({ a: { skills: { skips } }, b: { skills: { slows } } }, [[0, "a.skips"], [2, "b.slows"]]);
    expect(landed.map(([frame, what]) => [frame, what])).toEqual([[3, "a.skips 1"], [20, "a.skips 3"]]);
  });

  it("takes as many as three jumps", () => {
    const jumps = [{ at: 2, to: 10, conditional: false }, { at: 12, to: 20, conditional: false }, { at: 22, to: 30, conditional: false }];
    const three: Act = { kind: "battle", hits: [{ at: 11 }, { at: 21 }, { at: 31 }], timing: { durationFrames: 60, jumps } };
    expect(play({ a: { skills: { three } } }, [[0, "a.three"]]).landed.map(([frame]) => frame)).toEqual([3, 5, 7]);
  });

  it("isn't a finisher while the attack button is an attack of the ultimate's", () => {
    const finisher: Act = { kind: "basic", timing: { specification: 8 } };
    const raised: Act = { kind: "basic", group: "ultimate", available: { buffActive: "raised" }, hits: [] };
    const breaks: Act = { kind: "battle", hits: [{ poise: 1000 }] };
    const buffs: KitBuff[] = [{ id: "raised", label: "Raised", target: "self", duration: 2, modifiers: [] }];
    const triggers: KitTrigger[] = [{ id: "raise", on: { event: "cast", skills: ["a.breaks"] }, by: "self", do: [{ kind: "buff", buff: "raised" }] }];
    const attacks = press({ a: { skills: { finisher, raised, breaks }, buffs, triggers } }, [["a", "battle"], ["a", "basic"], ["a", "basic"], ["a", "basic"]], { durationFrames: 100 });
    expect(attacks.map((x) => x.split(".")[1])).toEqual(["breaks", "raised", "raised", "finisher"]);
    const made = (raised: Act) => press({ a: { skills: { finisher, raised, breaks }, buffs: [{ ...(buffs[0] as KitBuff), basicAttack: "a.raised" }], triggers } }, [["a", "battle"], ["a", "basic"], ["a", "basic"], ["a", "basic"]], { durationFrames: 100 });
    expect(made(raised).slice(0, 4)).toEqual(attacks);
    // One of the ordinary chain leaves the finisher be.
    expect(made({ ...raised, group: "basic" }).slice(0, 2).map((x) => x.split(".")[1])).toEqual(["breaks", "finisher"]);
    const { available: _available, ...always } = raised;
    expect(() => made(always)).toThrow("which doesn't wait for that buff");
  });

  it("lets the next one start near its end, or at once for a skill of a higher priority", () => {
    const skills = { strike, ultimate: { kind: "ultimate", energy: 0 } } as const;
    expect(press({ a: { skills } }, [["a", "battle"], ["a", "battle"], ["a", "ultimate"]])).toEqual(["0 a.strike", "20 a.strike", "25 a.ultimate"]);
  });

  it("lets nothing start on the frames that hold every skill off, but an ultimate where they let one", () => {
    const holds = (finisher: boolean): Act => ({ kind: "battle", hits: [{ at: 12 }], timing: { channels: [{ from: 10, to: 28, cantCastSkill: true, cantSwitch: false, ...(finisher ? { finisher } : {}) }] } });
    const next = (finisher: boolean, cast: "battle" | "ultimate") => press({ a: { skills: { holds: holds(finisher), ultimate: { kind: "ultimate", energy: 0 } } } }, [["a", "battle"], ["a", cast]], { durationFrames: 40 }).at(-1);
    expect([next(false, "battle"), next(false, "ultimate"), next(true, "ultimate")]).toEqual(["28 a.holds", "28 a.ultimate", "12 a.ultimate"]);
  });

  // Round 149: frames on which the game's tag forbids a combo skill alone (Rossi's battle skill around its wolves' launch).
  it("holds off a combo on the frames that let none, though it outranks the skill, and nothing else", () => {
    const holds: Act = { kind: "battle", hits: [], timing: { channels: [{ from: 10, to: 28, cantCastSkill: false, cantSwitch: false, forbids: ["combo"] }], exclusiveFrames: 15, durationFrames: 40 } };
    const wait = (at: number): Act => ({ kind: "battle", hits: [{ at }], timing: { exclusiveFrames: 1, durationFrames: 2 } });
    const skills = { holds, combo: { kind: "combo", comboWindow: false, hits: [] }, ultimate: { kind: "ultimate", energy: 0, hits: [] } } as const;
    const next = (at: number, cast: "battle" | "combo" | "ultimate", ...how: ["frames"] | []) =>
      press({ a: { skills }, b: { skills: { wait: wait(at), burst: { kind: "ultimate", energy: 0, hits: [] } } } }, [["a", "battle"], ["b", "battle"], ["b", "ultimate"], ["a", cast]], { durationFrames: 60 }, ...how).at(-1);
    expect([next(9, "combo"), next(10, "combo"), next(27, "combo"), next(28, "combo")]).toEqual(["9 a.combo", "28 a.combo", "28 a.combo", "28 a.combo"]);
    expect(next(10, "combo", "frames")).toBe("28 a.combo");
    expect([next(12, "battle"), next(12, "ultimate")]).toEqual(["15 a.holds", "12 a.ultimate"]);
  });

  // Typhoeus's fifth attack in the air: the tag stands behind a check of whether she is controlled.
  it("holds a combo off on frames that count only while its operator is controlled, only then", () => {
    const holds: Act = { kind: "battle", hits: [], timing: { channels: [{ from: 0, to: 20, cantCastSkill: false, cantSwitch: false, forbids: ["combo"], whileControlled: true }] } };
    const next = (controlled: "a" | "b") => press({ a: { skills: { holds, combo: { kind: "combo", comboWindow: false, hits: [] } } }, b: { skills: { strike } } }, [["a", "battle"], ["a", "combo"]], { durationFrames: 40, controlled: IDS[controlled] }).at(-1);
    expect([next("a"), next("b")]).toEqual(["20 a.combo", "0 a.combo"]);
  });

  // Round 129: a stop moves a running skill's start at once by all it holds. Channel 0–20 in a skill of 120 frames, a
  // teammate's stop of 30.
  it("holds a skill off on a channel's frames as the stop found them: before it, inside it and after it", () => {
    const combo: Act = { kind: "combo", comboWindow: false, hits: [] };
    const burst: Act = { kind: "ultimate", energy: 0, hits: [], timing: { slowdowns: [{ from: 0, scales: new Array<number>(30).fill(0) }] } };
    const starts = (stop: number, from = 0) => {
      const holds: Act = { kind: "battle", hits: [], timing: { channels: [{ from, to: 20, cantCastSkill: true, cantSwitch: false }], exclusiveFrames: 100, durationFrames: 120 } };
      const wait: Act = { kind: "battle", hits: [{ at: stop }], timing: { exclusiveFrames: 1, durationFrames: 2 } };
      const presses = [["a", "battle"], ["b", "battle"], ["b", "ultimate"], ["a", "combo"]] as const;
      return press({ a: { skills: { holds, combo } }, b: { skills: { wait, burst } } }, presses, { durationFrames: 200 }, "frames").at(-1);
    };
    expect([5, 15, 19].map((stop) => starts(stop))).toEqual(["50 a.combo", "50 a.combo", "50 a.combo"]);
    expect([5, 9, 10].map((stop) => starts(stop, 10))).toEqual(["5 a.combo", "9 a.combo", "50 a.combo"]);
    expect([20, 21, 30, 45, 60].map((stop) => starts(stop))).toEqual(["20 a.combo", "21 a.combo", "30 a.combo", "45 a.combo", "60 a.combo"]);
  });

  it("ends a channel in a slow-down where the skill gets to its end, whether every frame is asked or only those that change something", () => {
    const holds: Act = { kind: "battle", hits: [], timing: { channels: [{ from: 0, to: 20, cantCastSkill: true, cantSwitch: false }], exclusiveFrames: 100, durationFrames: 120 } };
    const combo: Act = { kind: "combo", comboWindow: false, hits: [] };
    const slow: Act = { kind: "ultimate", energy: 0, hits: [], timing: { slowdowns: [{ from: 0, scales: new Array<number>(40).fill(0.5) }] } };
    const wait: Act = { kind: "battle", hits: [{ at: 10 }], timing: { exclusiveFrames: 1, durationFrames: 2 } };
    const last = (...how: ["frames"] | []) => press({ a: { skills: { holds, combo } }, b: { skills: { wait, slow } } }, [["a", "battle"], ["b", "battle"], ["b", "ultimate"], ["a", "combo"]], { durationFrames: 200 }, ...how).at(-1);
    // Ten frames of the skill at half speed from frame 10 on, to the nearest frame.
    expect([last("frames"), last()]).toEqual(["29 a.combo", "29 a.combo"]);
  });

  it("doesn't hold a skill off again on a channel it had passed before two stops, or one a jump took it past in a stop", () => {
    const channel = (from: number, to: number) => ({ channels: [{ from, to, cantCastSkill: true, cantSwitch: false }], exclusiveFrames: 100, durationFrames: 120 });
    const combo: Act = { kind: "combo", comboWindow: false, hits: [] };
    const stops: Act = { kind: "ultimate", energy: 0, hits: [], timing: { slowdowns: [{ from: 0, scales: new Array<number>(30).fill(0) }], exclusiveFrames: 1, durationFrames: 2 } };
    const breaking: Act = { kind: "battle", hits: [{ at: 25, poise: 100_000 }], timing: { exclusiveFrames: 1, durationFrames: 2 } };
    const holds: Act = { kind: "battle", hits: [], timing: channel(0, 20) };
    const twice = press({ a: { skills: { holds, combo } }, b: { skills: { breaking, stops } } }, [["a", "battle"], ["b", "battle"], ["b", "ultimate"], ["a", "combo"]], { durationFrames: 300 }, "frames");
    expect(twice.slice(2)).toEqual(["25 b.stops", "25 a.combo"]);
    // On frame 4 the stop begins and the skill jumps past its channel (0–14).
    const jumps: Act = { kind: "battle", hits: [], timing: { ...channel(0, 14), jumps: [{ at: 4, to: 15, conditional: false }] } };
    const breaks: Act = { kind: "battle", hits: [{ at: 4, poise: 100_000 }] };
    expect(press({ a: { skills: { jumps, combo } }, b: { skills: { breaks } } }, [["b", "battle"], ["a", "battle"], ["a", "combo"]], {}, "frames").at(-1)).toBe("4 a.combo");
  });

  // The skill had come past a jump before the stop: it stands still past it, not before it (round 129's code review).
  it("holds a skill off by a channel on the frame a stop found it on after a jump", () => {
    const start = (channel: readonly [number, number], stop: number) => {
      const jumps: Act = { kind: "battle", hits: [], timing: { channels: [{ from: channel[0], to: channel[1], cantCastSkill: true, cantSwitch: false }], jumps: [{ at: 4, to: 12, conditional: false }], exclusiveFrames: 100, durationFrames: 120 } };
      const combo: Act = { kind: "combo", comboWindow: false, hits: [] };
      const burst: Act = { kind: "ultimate", energy: 0, hits: [], timing: { slowdowns: [{ from: 0, scales: new Array<number>(20).fill(0) }] } };
      const wait: Act = { kind: "battle", hits: [{ at: stop }], timing: { exclusiveFrames: 1, durationFrames: 2 } };
      return press({ a: { skills: { jumps, combo } }, b: { skills: { wait, burst } } }, [["a", "battle"], ["b", "battle"], ["b", "ultimate"], ["a", "combo"]], { durationFrames: 200 }, "frames").at(-1);
    };
    // On frame 5 it is on its frame 13, twelve short of the channel's end; on 14 on its frame 22, past it.
    expect([start([6, 25], 5), start([0, 20], 14)]).toEqual(["37 a.combo", "14 a.combo"]);
  });

  // Round 134: whatever is asked of the frame a skill is on is asked of the one the stop found it on.
  it("lets a skill go where the stop found it: before a window, inside it, past it and once it is free", () => {
    const long: Act = { kind: "battle", hits: [], timing: { windows: [{ from: 10, to: 20, skills: ["a.long"] }], exclusiveFrames: 40, durationFrames: 60 } };
    const burst: Act = { kind: "ultimate", energy: 0, hits: [], timing: { slowdowns: [{ from: 0, scales: new Array<number>(30).fill(0) }] } };
    const start = (stop: number) => {
      const wait: Act = { kind: "battle", hits: [{ at: stop }], timing: { exclusiveFrames: 1, durationFrames: 2 } };
      const presses = [["a", "battle"], ["b", "battle"], ["b", "ultimate"], ["a", "battle"]] as const;
      return press({ a: { skills: { long } }, b: { skills: { wait, burst } } }, presses, { durationFrames: 200 }, "frames").at(-1);
    };
    expect([5, 10, 20, 21, 39, 40, 59].map(start)).toEqual(["40 a.long", "10 a.long", "20 a.long", "70 a.long", "70 a.long", "40 a.long", "59 a.long"]);
  });

  it("jumps from the frame a stop found the skill on, or not at all once that is past", () => {
    const burst: Act = { kind: "ultimate", energy: 0, hits: [], timing: { slowdowns: [{ from: 0, scales: new Array<number>(30).fill(0) }], exclusiveFrames: 1, durationFrames: 2 } };
    const b: Kit = { skills: { burst, call: { kind: "combo", comboWindow: false, hits: [] } } };
    const landed = (a: Kit, skill: string, stop: number) => play({ a, b }, [[0, skill], [stop, "b.burst"], [stop + 5, "b.call"]], { durationFrames: 200 }).landed.map(([frame]) => frame);
    const whenCalled = (...actions: KitTrigger["do"]): KitTrigger => ({ id: "called", on: { event: "cast", kinds: ["combo"] }, by: "teammate", do: actions });
    const long: Act = { kind: "battle", hits: [{ at: 50 }], timing: { exclusiveFrames: 100, durationFrames: 120 } };
    const jumps: Kit = { skills: { long }, triggers: [whenCalled({ kind: "jump", skill: "a.long", from: 10, until: 30, to: 45 })] };
    // From its frame 20 to 45, five short of the hit; on 38 it is past the part it jumps from.
    expect([landed(jumps, "a.long", 20), landed(jumps, "a.long", 38)]).toEqual([[55], [80]]);
    const skips: Act = { ...long, hits: [{ at: 15 }], jumps: [{ at: 7, to: 20, if: { buffActive: "mark" } }], timing: { ...long.timing, jumps: [{ at: 7, to: 20, conditional: true }] } };
    const judges: Kit = { skills: { skips }, buffs: [raises("mark", 0)], triggers: [whenCalled(gives("mark"), { kind: "judgeJump", skill: "a.skips", at: 7 })] };
    // Judged again on its frame 5, and on 10, when it has gone past the jump.
    expect([landed(judges, "a.skips", 5), landed(judges, "a.skips", 10)]).toEqual([[], [45]]);
  });

  it("goes on with the attack chain in the next step's window, and else starts it anew", () => {
    const window = { from: 10, to: 25, skills: ["a.two"] };
    const skills = {
      one: { kind: "basic", timing: { windows: [window], inputMap: ["a.two"] } },
      two: { kind: "basic", chainStep: true },
    } as const;
    expect(press({ a: { skills } }, [["a", "basic"]], { durationFrames: 60 })).toEqual(["0 a.one", "10 a.two", "30 a.one", "40 a.two", "60 a.one"]);
  });

  // Perlica's attack 1 (round 129): the game keeps an attack input for the next step.
  it("waits for the next step's window where the attack is free before it opens, and for a later choice of step only in its window", () => {
    const two = { kind: "basic", chainStep: true } as const;
    const early = { one: { kind: "basic", timing: { windows: [{ from: 30, to: 40, skills: ["a.two"] }], inputMap: ["a.two"] } }, two } as const;
    expect(press({ a: { skills: early } }, [["a", "basic"]], { durationFrames: 60 })).toEqual(["0 a.one", "30 a.two", "50 a.one"]);
    // Its hit on frame 15 keeps it past the first window; the second one is still to come.
    const windows = [{ from: 5, to: 10, skills: ["a.two"] }, { from: 50, to: 55, skills: ["a.three"] }];
    const later = { one: { kind: "basic", hits: [{ at: 15 }], timing: { windows, inputMap: ["a.two", "a.three"] } }, two, three: two } as const;
    expect(press({ a: { skills: later } }, [["a", "basic"]], { durationFrames: 30 })).toEqual(["0 a.one", "20 a.one"]);
  });

  it("keeps the attack chain for a while through a skill that says so", () => {
    const kit = (keepsChain: boolean, at: number): Kit => ({
      skills: {
        one: { kind: "basic", timing: { windows: [{ from: 10, to: 60, skills: ["a.two"] }], inputMap: ["a.two"] } },
        two: { kind: "basic", chainStep: true },
        quick: { kind: "battle", hits: [{ at }], timing: { keepsChain } },
      },
    });
    const next = (keepsChain: boolean, at: number) => press({ a: kit(keepsChain, at) }, [["a", "basic"], ["a", "battle"], ["a", "basic"]], { durationFrames: 90 })[2];
    expect([next(true, 5), next(false, 5), next(true, 60)]).toEqual(["25 a.two", "25 a.one", "65 a.one"]);
  });

  it("goes over into the skills its window names while it is there", () => {
    const first = (at: number): Act => ({ kind: "combo", comboWindow: false, hits: [{ at }], timing: { windows: [{ from: 8, to: 12, skills: ["a.second"] }] } });
    const second = (at: number) => press({ a: { skills: { first: first(at), second: strike } } }, [["a", "combo"], ["a", "battle"]]).at(-1);
    expect([second(5), second(14)]).toEqual(["8 a.second", "20 a.second"]);
  });
});

describe("combos", () => {
  const combo: Act = { kind: "combo", cooldown: 10 };
  const lights = (seconds?: number) => when("light", onCast("battle"), { kind: "openCombo", ...(seconds === undefined ? {} : { seconds }) }, { by: "anyone" });

  it("starts a combo only while its icon is up", () => {
    const late: Act = { kind: "battle", hits: [{ at: 35 }], timing: { durationFrames: 80 } };
    expect(press({ a: { skills: { strike, combo }, triggers: [lights()] } }, [["a", "battle"], ["a", "combo"]])).toEqual(["0 a.strike", "5 a.combo"]);
    expect(press({ a: { skills: { late, combo }, triggers: [lights(1)] } }, [["a", "battle"], ["a", "combo"]])).toEqual(["0 a.late"]);
  });

  it("lights no icon while the combo's cooldown runs", () => {
    const again = (cooldown: number) => press({ a: { skills: { strike, combo: { ...combo, cooldown } }, triggers: [lights(2)] } }, [["a", "battle"], ["a", "combo"], ["a", "battle"], ["a", "combo"]]);
    expect(again(0)).toEqual(["0 a.strike", "5 a.combo", "25 a.strike", "30 a.combo"]);
    expect(again(2)).toEqual(["0 a.strike", "5 a.combo", "25 a.strike"]);
  });

  const resets = when("resets", onCast("battle"), { kind: "cooldown", who: "self", skills: "combo", set: 0 }, { by: "teammate" });
  const ownLight = (seconds: number) => when("light", onCast("battle"), { kind: "openCombo", seconds });
  const twice = [["a", "battle"], ["a", "combo"], ["b", "battle"], ["a", "combo"]] as const;

  it("uses an icon up with its press: a cooldown that ends sooner brings none back", () => {
    const again = (light: KitTrigger) => press({ a: { skills: { strike, combo }, triggers: [resets, light] }, b: { skills: { strike } } }, twice);
    expect(again(ownLight(6))).toEqual(["0 a.strike", "5 a.combo", "5 b.strike"]);
    expect(again(lights(6))).toEqual(["0 a.strike", "5 a.combo", "5 b.strike", "25 a.combo"]);
  });

  it("lights an operator's icon for what their own combo does, too", () => {
    const long: Act = { ...combo, hits: [{ at: 40 }], timing: { durationFrames: 60, exclusiveFrames: 50 } };
    const own = when("own", { event: "hit", kinds: ["combo"] }, { kind: "openCombo" });
    expect(press({ a: { skills: { strike, combo: long }, triggers: [resets, ownLight(0.5), own] }, b: { skills: { strike } } }, twice)).toEqual(["0 a.strike", "5 a.combo", "5 b.strike", "55 a.combo"]);
  });

  it("uses what lights the icon on the press's frame with it, if it comes before the press", () => {
    const starts = when("starts", { event: "fightStart" }, { kind: "openCombo" });
    const three = (cooldown: number, order: readonly ("a" | "b")[]) =>
      press({ a: { skills: { combo: { ...combo, cooldown } }, triggers: [starts, lights()] }, b: { skills: { strike } } }, order.map((name) => [name, name === "a" ? "combo" : "battle"] as const));
    expect(three(0, ["b", "a", "a"])).toEqual(["0 b.strike", "0 a.combo"]);
    expect(three(0, ["a", "b", "a"])).toEqual(["0 a.combo", "0 b.strike", "20 a.combo"]);
    expect(three(1, ["a", "b", "a"])).toEqual(["0 a.combo", "0 b.strike"]);
  });

  it("keeps the highest count of a window's openings, but for those before its combo's last cooldown", () => {
    const fire: Act = { kind: "battle", hits: [{ applies: [inflict("fire", 2)] }] };
    const shared: Act = { ...combo, cooldown: 2, cooldownGroup: "both", hits: [{}] };
    const opens = { kind: "openCombo", skills: ["a.two"] } as const;
    const buffs = [raises("count", 0, { modifiers: [{ zone: "damageBonus", value: { product: [0.25, { eventCount: true }] } }] })];
    const triggers = [when("two", { event: "inflictionApplied" }, opens), when("one", { event: "cast", skills: ["a.strike"] }, opens), when("count", onCast("combo"), gives("count"))];
    const a: Kit = { skills: { fire, strike, one: { ...shared, comboWindow: false }, two: shared }, buffs, triggers };
    const last = (...between: (readonly [number, string])[]) => play({ a }, [[0, "a.fire"], ...between, [80, "a.strike"], [90, "a.two"]]).landed.at(-1);
    expect([last(), last([10, "a.one"])]).toEqual([[95, "a.two 1", 1.5], [95, "a.two 1", 1.25]]);
  });

  it("fires the icon that came up first, and another one only after it", () => {
    const early = lights(1);
    const later = when("light", { event: "hit", kinds: ["battle"] }, { kind: "openCombo" }, { by: "anyone" });
    const kits = { a: { skills: { strike, combo }, triggers: [later] }, b: { skills: { combo }, triggers: [early] } };
    expect(press(kits, [["a", "battle"], ["b", "combo"], ["a", "combo"]])).toEqual(["0 a.strike", "0 b.combo", "5 a.combo"]);
    expect(press(kits, [["a", "battle"], ["a", "combo"], ["b", "combo"]])).toEqual(["0 a.strike", "31 a.combo"]);
  });
});

describe("the others", () => {
  it("attack by themselves, one chain after the other, and wait for a skill of theirs", () => {
    const attack: Act = { kind: "basic", timing: { inputMap: ["b.attack"] } };
    const { landed } = play({ b: { skills: { attack, strike } } }, [[100, "b.strike"]], { durationFrames: 300 });
    const [first, second] = landed.map(([frame]) => frame) as [number, number];
    expect(second - first).toBeGreaterThan(30);
    expect(landed.filter(([frame]) => frame > 105 && frame < 125)).toEqual([]);
  });

  // The attack's pause counts from the jump, on the skill's frame 5; the stop holds 25 frames of it, whether the teammate
  // looks for the skill's end before it or after (round 129).
  it("wait a stop's length longer after a skill that jumped, as without a jump", () => {
    const attack: Act = { kind: "basic", timing: { inputMap: ["b.attack"] } };
    const jumps: Act = { kind: "battle", hits: [], timing: { jumps: [{ at: 5, to: 24, conditional: false }], exclusiveFrames: 20, durationFrames: 40 } };
    const burst = (stop: number): Act => ({ kind: "ultimate", energy: 0, hits: [], timing: { slowdowns: [{ from: 0, scales: new Array<number>(stop).fill(0) }] } });
    const next = (at: number, stop: number) => play({ a: { skills: { burst: burst(stop) } }, b: { skills: { attack, jumps } } }, [[at, "b.jumps"], [at + 17, "a.burst"]], { durationFrames: 500 }).landed.find(([frame]) => frame > at + 5)?.[0];
    for (const at of [100, 130, 160, 190, 220, 250]) expect(next(at, 25), `pressed on ${at}`).toBe((next(at, 0) as number) + 25);
  });

  it("don't attack when the player controls them", () => {
    expect(play({ a: { skills: { attack: { kind: "basic" } } } }, []).landed).toEqual([]);
  });
});

// A log on the core (docs/design/lean-core-stage5.md): the old engine has no such player, so these fights are the core's
// alone. What a cast isn't said to do, it does as the kit has it.
describe("a fight somebody watched", () => {
  const burst: Act = { kind: "ultimate", energy: 0, hits: [], timing: { slowdowns: [{ from: 0, scales: new Array<number>(20).fill(0) }] } };
  const two: Act = { kind: "battle", hits: [{ at: 5 }, { at: 25 }] };
  const jump = { at: 3, to: 13, conditional: false };
  /** What cuts another skill short. */
  const nothing: Act = { kind: "basic", hits: [] };

  it("lands a hit on the frame it was seen, which nothing cuts, holds or skips, and the others as the kit has them", () => {
    const long: Act = { ...two, timing: { durationFrames: 60, jumps: [{ at: 20, to: 40, conditional: false }] } };
    const lands = (what: "end" | "burst" | "nothing", hits: readonly (readonly [number, number])[]) =>
      watch({ a: { skills: { long, two, nothing } }, b: { skills: { burst } } }, (is) => [
        [10, is.cast(what === "nothing" ? "a.long" : "a.two", { hits })],
        ...(what === "end" ? [[20, is.cast("a.nothing")] as const] : what === "burst" ? [[20, is.cast("b.burst")] as const] : []),
      ]).landed.map(([frame, hit]) => [frame, hit.slice(-1)]);
    for (const what of ["end", "burst", "nothing"] as const) expect(lands(what, [[2, 33]]), what).toEqual([[15, "1"], [33, "2"]]);
    expect([lands("end", []), lands("burst", []), lands("nothing", [])]).toEqual([[[15, "1"]], [[15, "1"], [55, "2"]], [[15, "1"]]]);
  });

  it("lets a cast cut short do what it does up to the frame after a hit seen of it leaves, and nothing after", () => {
    const sets = (delay: number) => when(`after${delay}`, onCast("battle"), { kind: "hits", hits: [hitOf(`x${delay}`, { frames: [0] })] }, { delay, skill: "a.two" });
    const lands = (hit: number, on: number) => watch({ a: { skills: { two, nothing }, triggers: [sets(18), sets(26), sets(27)] } }, (is) => [[10, is.cast("a.two", { hits: [[hit, on]] })], [20, is.cast("a.nothing")]]).landed.map(([frame, what]) => `${frame} ${what}`);
    expect([lands(1, 15), lands(2, 40)]).toEqual([["15 a.two 1"], ["15 a.two 1", "28 a.two x18", "36 a.two x26", "40 a.two 2"]]);
  });

  it("lets a cast cut short neither stop its operator any more nor cast, whatever hit was seen of it", () => {
    const does = (does: KitTrigger["do"][number]) => when("does", onCast("battle"), does, { delay: 18, skill: "a.two" });
    const stops = does({ kind: "timeDilation", skill: "a.two", frame: 18, scales: [0, 0, 0], operator: true, target: false });
    const casts = does({ kind: "cast", skill: "a.after" });
    const after: Act = { kind: "basic", followUpOnly: true, hits: [{ at: 1 }] };
    const next: Act = { kind: "basic", hits: [{ at: 12 }] };
    const lands = (trigger: KitTrigger, cut: boolean) => watch({ a: { skills: { two, next, after }, triggers: [trigger] } }, (is) => [[10, is.cast("a.two", { hits: [[2, 40]] })], ...(cut ? [[20, is.cast("a.next")] as const] : [])]).landed.map(([frame, what]) => `${frame} ${what}`);
    const passes = ["15 a.two 1", "32 a.next 1", "40 a.two 2"];
    expect([lands(stops, true), lands(casts, true), lands(casts, false)]).toEqual([passes, passes, ["15 a.two 1", "29 a.after 1", "40 a.two 2"]]);
  });

  it("lets a cast cut short jump on its way to that frame, the first jump first", () => {
    const three: Act = { kind: "battle", hits: [{ at: 5 }, { at: 25 }, { at: 45 }, { at: 60 }] };
    const lands = (jumps: readonly (readonly [number, number])[], cut: boolean) =>
      watch({ a: { skills: { three, nothing } } }, (is) => [[10, is.cast("a.three", { jumps, hits: [[3, 41]] })], ...(cut ? [[20, is.cast("a.nothing")] as const] : [])]).landed.map(([frame, hit]) => `${frame} ${hit.slice(-1)}`);
    expect([lands([[15, 30]], true), lands([[15, 30]], false)]).toEqual([["15 1", "41 3"], ["15 1", "41 3", "55 4"]]);
    // The second jump is on frames the first one skips.
    expect(lands([[15, 30], [22, 100]], true)).toEqual(["15 1", "41 3"]);
  });

  it("takes the jumps a cast was seen to take, whatever the kit says of them, and else judges them", () => {
    const never = { ...jump, conditional: true };
    const skips: Act = { ...two, jumps: [{ at: 3, to: 13, if: { enemyVulnerable: 1 } }], timing: { jumps: [never] } };
    const always: Act = { ...two, timing: { jumps: [jump] } };
    const judges = when("judges", onCast("battle"), { kind: "judgeJump", skill: "a.skips", at: 3 }, { delay: 1 });
    const frames = (skill: string, jumps?: readonly (readonly [number, number])[]) => watch({ a: { skills: { skips, always }, triggers: [judges] } }, (is) => [[10, is.cast(skill, jumps ? { jumps } : {})]]).landed.map(([frame]) => frame);
    expect([frames("a.skips"), frames("a.skips", [[3, 13]]), frames("a.always"), frames("a.always", [])]).toEqual([[15, 35], [25], [25], [15, 35]]);
    const jumps = when("jumps", onCast("battle"), { kind: "jump", skill: "a.two", from: 2, until: 20, to: 24 }, { delay: 10 });
    const landsWith = (path?: readonly (readonly [number, number])[]) => watch({ a: { skills: { two }, triggers: [jumps] } }, (is) => [[10, is.cast("a.two", path ? { jumps: path } : {})]]).landed.map(([frame]) => frame);
    expect([landsWith(), landsWith([])]).toEqual([[15, 21], [15, 35]]);
  });

  it("takes a hit seen on frames the cast skips for the one that comes at the same moment after the jump", () => {
    const strikes: Act = { kind: "battle", hits: [{ at: 5 }, { at: 15 }, { at: 25 }] };
    const { landed } = watch({ a: { skills: { strikes } } }, (is) => [[10, is.cast("a.strikes", { jumps: [[3, 13]], hits: [[1, 17]] })]]);
    expect(landed.map(([frame, hit]) => [frame, hit])).toEqual([[17, "a.strikes 2"], [25, "a.strikes 3"]]);
    const landsWith = (at: number) => {
      const ways: Act = { kind: "battle", hits: [{ at: 5 }, { at }, { at: 25 }] };
      return watch({ a: { skills: { ways } } }, (is) => [[10, is.cast("a.ways", { jumps: [[3, 13]], hits: [[1, 17]] })]]).landed.map(([frame]) => frame);
    };
    expect([landsWith(15), landsWith(16)]).toEqual([[17, 25], [16, 17, 25]]);
  });

  it("lands the hits of a frame in the order they were seen, before one who uses up an infliction", () => {
    const uses: Act = { kind: "battle", hits: [{ applies: [{ kind: "consumeInfliction", elements: ["fire"] }] }] };
    const order = (b: Act, ...places: number[]) => {
      const hits = (n: number) => [[1, 15, places.length > 0 ? { place: places[n] as number } : {}]] as const;
      return watch({ a: { skills: { strike } }, b: { skills: { b } } }, (is) => [[10, is.cast("a.strike", { hits: hits(0) })], [10, is.cast("b.b", { hits: hits(1) })]]).landed.map(([, hit]) => hit.slice(0, 1)).join("");
    };
    expect([order(strike), order(strike, 0, 1), order(strike, 1, 0)]).toEqual(["ab", "ab", "ba"]);
    expect([order(uses), order(uses, 0, 1), order(uses, 1, 0)]).toEqual(["ba", "ab", "ba"]);
  });

  it("refuses a hit the skill doesn't have", () => {
    const other = { cast: { skill: 0, byItself: false, jumps: null, hits: [{ hit: 1, nth: 0, frame: 15, seen: { crit: null, place: null, damage: null } }] } };
    expect(() => watch({ a: { skills: { strike } }, b: { skills: { strike } } }, () => [[10, other]])).toThrow(/which has none such/);
  });

  it("lands a crit where one was seen, no crit where none was, and the mean where nobody knows", () => {
    const damage = (crit?: boolean) => watch({ a: { skills: { strike } } }, (is) => [[10, is.cast("a.strike", { hits: [[1, 15, crit === undefined ? {} : { crit }]] })]]).landed[0]?.[2];
    const [mean, plain, critical] = [damage(), damage(false), damage(true)] as [number, number, number];
    expect([mean, critical].map((x) => x / plain)).toEqual([expect.closeTo(1.025, 3), expect.closeTo(1.5, 3)]);
  });

  it("deals damage that comes later when it was seen, else at its moment after its hit", () => {
    const later: Act = { kind: "battle", hits: [{ enemyDelay: 10 }] };
    const lands = (damage?: number) => watch({ a: { skills: { later } } }, (is) => [[10, is.cast("a.later", { hits: [[1, 20, damage === undefined ? {} : { damage }]] })], [25, { hold: { frames: 7, all: false } }]]).landed.map(([frame]) => frame);
    expect([lands(), lands(47)]).toEqual([[30], [47]]);
  });

  it("ends a Stagger when that was seen, whatever held the clocks since, and staggers the enemy at no other time", () => {
    const heavy: Act = { kind: "battle", hits: [{ poise: 9999 }] };
    const at = (calm: number) => watch({ a: { skills: { heavy, strike } } }, (is) => [[0, is.cast("a.heavy")], [20, is.cast("a.strike")], [40, is.staggered("a")], [60, { hold: { frames: 30, all: false } }], [calm, "calm"], [calm + 10, is.cast("a.strike")]], { durationFrames: 900 }).landed.map(([, , damage]) => damage);
    expect([at(100), at(800)]).toEqual([[1, 1, 1], [1, 1, 1]]);
    expect(watch({ a: { skills: { strike } } }, (is) => [[0, is.staggered("a")], [800, is.cast("a.strike")]], { durationFrames: 900 }).landed).toEqual([[805, "a.strike 1", 1.3]]);
  });

  it("stops the clocks as the bar breaks, unless they were seen to stand still for it already", () => {
    const lands = (stops: boolean) => watch({ a: { skills: { strike } } }, (is) => [[10, is.cast("a.strike")], [12, is.staggered("a", stops)]]).landed.map(([frame]) => frame);
    expect([lands(true), lands(false)]).toEqual([[29], [15]]);
  });

  it("has a full Stagger bar as the enemy is seen to be calm, whose nodes the next hits pass again", () => {
    const heavy: Act = { kind: "battle", hits: [{ poise: 9999 }] };
    const strikes = when("strikes", { event: "staggerNode" }, gives("more"));
    const layers = (...calm: number[]) => watch({ a: { skills: { heavy }, buffs: [raises("more", 0.5, { duration: 99, maxStacks: 9 })], triggers: [strikes] } }, (is) => [[0, is.cast("a.heavy")], [20, is.staggered("a")], ...calm.map((frame) => [frame, "calm"] as const), [60, is.cast("a.heavy")]]).state.buffs.active.length;
    expect([layers(), layers(40)]).toEqual([1, 2]);
  });

  it("tells the triggers on a Stagger whose hit was seen to break the bar", () => {
    const kit: Kit = { skills: { strike }, buffs: [raises("after", 0.5, { duration: 99 })], triggers: [when("after", { event: "staggered" }, gives("after"))] };
    const layers = (by: "a" | "b") => watch({ a: kit, b: { skills: { strike } } }, (is) => [[10, is.staggered(by)]]).state.buffs.active.length;
    expect([layers("a"), layers("b")]).toEqual([1, 0]);
  });

  it("stops the world's clock for so long, or everyone's", () => {
    const kit: Kit = { skills: { two }, buffs: [raises("one", 0.5, { duration: 1 })], triggers: [when("one", onCast("battle"), gives("one"))] };
    const lands = (all: boolean, frames = 10) => {
      const { landed, state } = watch({ a: kit }, (is) => [[10, is.cast("a.two")], [20, { hold: { frames, all } }]], { durationFrames: 36 });
      return [...landed.map(([frame]) => frame), state.buffs.active[0]?.ends];
    };
    expect([lands(false, 0), lands(false), lands(true)]).toEqual([[15, 35, 40], [15, 35, 50], [15, 50]]);
  });

  it("lets a trigger choose what it was seen to choose, one after the other, until more is said", () => {
    const option = (id: string) => ({ weight: 1, do: [{ kind: "hits", hits: [hitOf(id, { frames: [0] })] }] }) as const;
    const choose = { kind: "choose", options: [option("x"), option("y"), option("z")] } as const;
    const picks: KitTrigger = { ...when("picks", onCast("battle"), choose, { skill: "a.none" }), do: [choose, choose] };
    const none: Act = { kind: "battle", hits: [] };
    const { landed } = watch({ a: { skills: { none }, triggers: [picks] } }, (is) => [[10, is.chose("a.picks", 2, 0, 1)], [10, is.cast("a.none")], [50, is.chose("a.picks", 0, 1)], [50, is.cast("a.none")]]);
    expect(landed.map(([frame, hit]) => `${frame} ${hit.slice(-1)}`)).toEqual(["10 z", "10 x", "50 x", "50 y"]);
  });

  it("ticks a buff whose hits show its ticks when they were seen, while it is on, and any other by itself", () => {
    const lands = (shown: boolean) => {
      const ticking = raises("ticking", 0, { duration: 3, every: 1, ...(shown ? { ticksShownByHits: true } : {}) });
      const hits = when("hits", { event: "buffTick", buff: "ticking" }, { kind: "hits", hits: [hitOf("x", { frames: [0] })] }, { skill: "a.none" });
      const none: Act = { kind: "battle", hits: [] };
      return watch({ a: { skills: { none }, buffs: [ticking], triggers: [when("on", onCast("battle"), gives("ticking")), hits] } }, (is) => [[10, is.cast("a.none")], ...(shown ? [36, 81, 110].map((frame) => [frame, is.lasts("a.ticking", { ticks: frame })] as const) : [])]).landed.map(([frame]) => frame);
    };
    expect([lands(true), lands(false)]).toEqual([[36, 81], [40, 70, 100]]);
  });

  it("lands none of a cast's hits that were seen to miss from that frame on, but one that was seen, and goes on with the skill", () => {
    const three: Act = { kind: "battle", hits: [{ at: 5 }, { at: 10 }, { at: 15 }], timing: { durationFrames: 40 } };
    const after = when("after", onCast("battle"), { kind: "hits", hits: [hitOf("x")] }, { delay: 20, skill: "a.three" });
    const lands = (from: number, ...hits: number[]) => watch({ a: { skills: { three }, triggers: [after] } }, (is) => [[10, is.cast("a.three", { hits: [[3, 27]] })], [from, is.misses("a.three", ...hits)]]).landed.map(([frame]) => frame);
    expect([lands(10, 1, 2, 3), lands(15, 1, 2, 3), lands(30, 1, 2, 3), lands(10, 2)]).toEqual([[27, 35], [15, 27, 35], [15, 20, 27, 35], [15, 27, 35]]);
  });

  it("ends and ticks a buff that is on when it was seen to, whichever is told, before or on that frame", () => {
    const none: Act = { kind: "battle", hits: [] };
    const starts = when("starts", { event: "cast", skills: ["a.none"] }, gives("mark"));
    const marks = (["buffEnded", "buffTick"] as const).map((event) => when(event, { event, buff: "mark" }, { kind: "hits", hits: [hitOf(event === "buffTick" ? "t" : "e", { frames: [0] })] }, { skill: "a.none" }));
    const seen = (frame: number, when: { readonly given?: number; readonly ends?: number; readonly ticks?: number }) => watch({ a: { skills: { none }, buffs: [raises("mark", 0.5, { duration: 2, every: 1.5 })], triggers: [starts, ...marks] } }, (is) => (frame < 10 ? [[frame, is.lasts("a.mark", when)], [10, is.cast("a.none")]] : [[10, is.cast("a.none")], [frame, is.lasts("a.mark", when)]])).landed.map(([at, what]) => `${at} ${what.slice(-1)}`);
    expect(seen(5, { ends: 20 })).toEqual(["55 t", "70 e"]);
    expect(seen(30, { ends: 30 })).toEqual(["30 e"]);
    expect(seen(30, { ends: 80 })).toEqual(["55 t", "80 e"]);
    expect(seen(30, { ticks: 40 })).toEqual(["40 t", "70 e"]);
    expect(seen(30, { ends: 90, ticks: 85 })).toEqual(["85 t", "90 e"]);
    // One given on a frame has to be near its own end.
    const given = (given: number, frame: number) => seen(frame, { given, ends: 80 });
    expect([given(10, 50), given(11, 50), given(10, 49)]).toEqual([["55 t", "80 e"], ["55 t", "70 e"], ["55 t", "70 e"]]);
  });

  it("makes a reaction of as many stacks as the enemy was seen to have, if it has an infliction", () => {
    const [fire, cryst] = (["fire", "cryst"] as const).map((element): Act => ({ kind: "battle", hits: [{ applies: [{ kind: "infliction", element }] }] })) as [Act, Act];
    const met = (before: boolean) => watch({ a: { skills: { fire, cryst } } }, (is) => [...(before ? [[5, is.cast("a.fire")] as const] : []), [10, is.stacks(3)], [10, is.cast("a.cryst")]]).state.statuses;
    expect([met(true).reactions.find((x) => x)?.level, met(false).infliction?.stacks]).toEqual([3, 1]);
  });

  it("lets a trigger act on what was picked up, if its condition holds", () => {
    const takes = (needs: number) => when("takes", { event: "pickup", entity: "sword" }, gives("more"), { if: { not: { enemyVulnerable: needs } } });
    const damage = (needs: number) => watch({ a: { skills: { strike }, buffs: [raises("more", 0.5)], triggers: [takes(needs)] } }, (is) => [[10, is.touched("a.takes")], [10, is.cast("a.strike")]]).landed[0]?.[2];
    expect([damage(1), damage(0)]).toEqual([1.5, 1]);
  });

  it("asks for the enemy's HP as it was seen last", () => {
    const ends: Act = { kind: "battle", hits: [{ extraScale: [{ value: 2, if: { enemyHpBelow: 0.5 } }] }] };
    const { landed } = watch({ a: { skills: { ends } } }, (is) => [[0, is.cast("a.ends")], [30, { enemy: 0.5 }], [30, is.cast("a.ends")], [60, { enemy: 0.49 }], [60, is.cast("a.ends")]]);
    expect(landed.map(([, , damage]) => damage)).toEqual([1, 1, 2]);
  });

  it("has the SP and the energy somebody saw", () => {
    const costs: Act = { kind: "battle", sp: 100, hits: [] };
    const after = (...seen: readonly Seen[]) => {
      const { state } = watch({ a: { skills: { costs, burst: { ...burst, energy: 80 } } }, b: {} }, (is) => [[10, is.cast("a.costs")], ...seen.map((what) => [30, what] as const)], { durationFrames: 30 });
      return [Math.round(state.sp.amount), Math.max(...state.energy) >= 80];
    };
    expect([after(), after({ sp: 250 }, { energy: [80, 0] })]).toEqual([[104, false], [250, true]]);
  });

  it("follows whom the player was seen to control, and lets nobody attack who wasn't seen to", () => {
    const attack: Act = { kind: "basic", timing: { inputMap: ["b.attack"] } };
    const follows: Act = { kind: "battle", hits: [{ extraScale: [{ value: 2, if: { controlled: true } }] }] };
    const { landed } = watch({ a: { skills: { attack: { kind: "basic", timing: { inputMap: ["a.attack"] } } } }, b: { skills: { attack, follows } } }, (is) => [[0, is.cast("b.follows")], [30, is.control("b")], [30, is.cast("b.follows")], [60, is.cast("b.attack", { byItself: true })]], { durationFrames: 600 });
    expect(landed.map(([frame, , damage]) => [frame, damage])).toEqual([[5, 1], [35, 2], [65, 1]]);
  });

  it("gives the team the SP of the enemy's shield as it is seen to break", () => {
    const sp = (...seen: readonly number[]) => watch({ a: { skills: { strike } } }, (is) => seen.map((frame) => [frame, is.touched(`a.${SHIELD_BROKEN}`)] as const), { durationFrames: 30, target: { enemy: "eny_0127_bigents_hdg032" } }).state.sp.amount;
    expect(sp(10) - sp()).toBeCloseTo(20);
  });
});
