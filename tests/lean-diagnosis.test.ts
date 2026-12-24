// What a rule list leaves on the table (packages/lean/src/diagnosis.ts), told from what the lean core records of a fight:
// small fights of made-up kits, whose every number can be counted by hand. A fight up to frame 89 has 90 frames, 3 s.
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import type { KitApplication, KitTrigger, PolicyDiagnosis } from "@efsim/engine";
import { LeanCore, RuleFight, builtCore, compileFight, compileRules, energyAtStart, type Raise } from "@efsim/lean";
import { fightOf, type More } from "../scripts/lean-kits.ts";
import { IDS, STEADY, gives, inflict, listOf, onCast, raises, strike, when, type Act, type Kit, type Rules } from "./helpers/lean-rules.ts";

builtCore();

type Kits = Parameters<typeof fightOf>[0];

function diagnosed(kits: Kits, rules: Rules, more: More = {}): PolicyDiagnosis {
  const { data, scenario } = fightOf(kits, { durationFrames: 89, ...more });
  const fight = new RuleFight(data, scenario);
  return fight.play(fight.list(listOf(rules), STEADY), scenario, 1, { diagnose: true }).diagnosis as PolicyDiagnosis;
}

const ofOperator = ({ operators }: PolicyDiagnosis, name: "a" | "b") => operators.find(({ operator }) => operator === IDS[name]) as PolicyDiagnosis["operators"][number];
const frames = (seconds: number | undefined) => Math.round((seconds ?? NaN) * 30);
const near = (x: number) => expect.closeTo(x, 9) as number;
const always = { sp: { atLeast: 0 } } as const;
const never = { sp: { atLeast: 0, below: 0 } } as const;
const steps = (...of: readonly (readonly ["a" | "b", "battle" | "combo" | "ultimate"])[]) => of.map(([operator, cast]) => ({ operator, cast }));

describe("an ultimate that is ready and not cast", () => {
  const ultimate: Act = { kind: "ultimate", energy: 40, hits: [] };
  const long: Act = { kind: "battle", timing: { durationFrames: 80, exclusiveFrames: 80 } };
  const kits = { a: { skills: { long } }, b: { skills: { ultimate } } };
  const casts = steps(["b", "ultimate"])[0] as Exclude<Rules["opener"], undefined>[number];
  /** The frames it was held by each reason, and its casts. */
  const held = (rules: Rules) => {
    const { ultimate } = ofOperator(diagnosed(kits, rules, { startEnergy: { [IDS.b]: "full" } }), "b");
    const { reaction, priority, condition, noRule } = ultimate?.held ?? {};
    expect(frames(ultimate?.heldSeconds)).toBe([reaction, priority, condition, noRule].map(frames).reduce((a, b) => a + b));
    return { reaction: frames(reaction), priority: frames(priority), condition: frames(condition), noRule: frames(noRule), casts: ultimate?.casts };
  };
  const none = { reaction: 0, priority: 0, condition: 0, noRule: 0, casts: 0 };

  it("waits for the player to notice it, who takes 20 frames", () => {
    expect(held({ rules: [{ when: { ultimate: "b" }, do: casts }] })).toEqual({ ...none, reaction: 20, casts: 1 });
  });

  it("waits for what comes before it once it is noticed", () => {
    // The opener's second press can't start before frame 80.
    expect(held({ opener: steps(["a", "battle"], ["a", "battle"]), rules: [{ when: { ultimate: "b" }, do: casts }] })).toEqual({ ...none, reaction: 20, priority: 60, casts: 1 });
  });

  it("waits for its rule's condition, also as a later press of a rule", () => {
    expect(held({ rules: [{ when: { all: [{ ultimate: "b" }, never] }, do: casts }] })).toEqual({ ...none, condition: 90 });
    expect(held({ rules: [{ when: never, do: [...steps(["a", "battle"]), casts] }] })).toEqual({ ...none, condition: 90 });
    // Called for all along, while its first press can't start.
    const second = [...steps(["a", "battle"]), casts];
    expect(held({ opener: steps(["a", "battle"], ["a", "battle"]), rules: [{ when: always, do: second }] })).toEqual({ ...none, condition: 90 });
  });

  it("waits for its rule's condition where that is a combo's icon behind an older one", () => {
    const combo: Act = { kind: "combo", cooldown: 5, hits: [] };
    const lights = (delay: number): KitTrigger => when("lights", { event: "fightStart" }, { kind: "openCombo", seconds: 3 }, { delay });
    const both = { a: { skills: { combo }, triggers: [lights(0)] }, b: { skills: { combo, ultimate }, triggers: [lights(5)] } };
    const rules = [{ when: { all: [{ combo: "b" }, { ultimate: "b" }] }, do: casts }];
    const { ultimate: told } = ofOperator(diagnosed(both, { rules }, { startEnergy: { [IDS.b]: "full" } }), "b");
    expect([frames(told?.held.condition), told?.casts]).toEqual([90, 0]);
  });

  it("waits for a rule there isn't", () => {
    expect(held({ rules: [{ when: never, do: steps(["a", "battle"]) }] })).toEqual({ ...none, noRule: 90 });
  });
});

describe("ultimate energy", () => {
  it("is told by what gave it, with what a full gauge lost and what is left", () => {
    const skills: Kit["skills"] = { strike: { kind: "battle", hits: [{ energy: 30 }] }, ultimate: { kind: "ultimate", energy: 40, hits: [] } };
    const triggers = [when("more", onCast("battle"), { kind: "energy", value: 5 })];
    const kits = { a: { skills, triggers } };
    const { energy, ultimate } = ofOperator(diagnosed(kits, { opener: steps(["a", "battle"], ["a", "ultimate"]) }, { startEnergy: { [IDS.a]: 20 } }), "a");
    // 5 at the cast and 30 as it lands, of which 15 have room.
    expect(energy).toEqual({ start: 20, gained: 35, bySource: { hits: 30, "kit:more": 5 }, spent: 40, wasted: 15, end: 0, efficiency: 1, cost: 40 });
    expect(ultimate).toMatchObject({ casts: 1, perMinute: (1 * 60 * 30) / 89 });
  });

  it("comes from the SP the team spends as well", () => {
    const kits = { a: { skills: { strike: { kind: "battle", sp: 100, hits: [] } } }, b: { skills: { ultimate: { kind: "ultimate", energy: 40, hits: [] } } } } as const;
    const { energy } = ofOperator(diagnosed(kits, { opener: steps(["a", "battle"]) }), "b");
    expect(Object.keys(energy.bySource)).toEqual(["sp"]);
    expect(energy).toMatchObject({ gained: energy.end, spent: 0, wasted: 0 });
  });
});

describe("the team's SP", () => {
  /** The bar starts with 200 of 300. */
  const fills = when("fills", { event: "fightStart" }, { kind: "sp", value: 100 });

  it("is lost while the bar is full: 8 a second, and what is given", () => {
    const gift = when("gift", { event: "hit" }, { kind: "sp", value: 25 });
    const kits = { a: { skills: { strike }, triggers: [fills, gift] } };
    expect(diagnosed(kits, { opener: steps(["a", "battle"]) }).sp).toEqual({ atCapSeconds: 3, wastedRegen: 24, wastedGrants: 25 });
  });

  it("isn't lost while there is room", () => {
    // After half a second in which none come 16 are back in 2 s: on frame 75.
    const kits = { a: { skills: { strike: { kind: "battle", sp: 16 } }, triggers: [fills] } } as const;
    const { sp } = diagnosed(kits, { opener: steps(["a", "battle"]) });
    expect([frames(sp.atCapSeconds), sp.wastedGrants]).toEqual([15, 0]);
    expect(sp.wastedRegen).toBeCloseTo(4, 9);
  });

  it("isn't lost by a full bar that is on hold", () => {
    // Spent and given back on one frame.
    const back = when("back", onCast("battle"), { kind: "sp", value: 16 });
    const kits = { a: { skills: { strike: { kind: "battle", sp: 16 } }, triggers: [fills, back] } } as const;
    const { sp } = diagnosed(kits, { opener: steps(["a", "battle"]) });
    expect(frames(sp.atCapSeconds)).toBe(90);
    expect(sp.wastedRegen).toBeCloseTo((75 * 8) / 30, 9);
  });
});

describe("the combos' icons", () => {
  const combo: Act = { kind: "combo", cooldown: 5, hits: [] };
  const lights = (delay: number): KitTrigger => when("lights", { event: "fightStart" }, { kind: "openCombo", seconds: 2 }, { delay });
  const kits = { a: { skills: { combo, strike }, triggers: [lights(0)] }, b: { skills: { combo, strike }, triggers: [lights(15)] } };

  it("are lit until they are pressed or their time is over, one behind the other", () => {
    const told = diagnosed(kits, {});
    const [a, b] = (["a", "b"] as const).map((name) => ofOperator(told, name).combo);
    expect([a, b].map((x) => [frames(x?.litSeconds), frames(x?.behindSeconds), frames(x?.holdingSeconds), x?.casts])).toEqual([[61, 0, 46, 0], [61, 46, 0, 0]]);
    expect(Object.entries(b?.behindBy ?? {}).map(([whose, seconds]) => [whose, frames(seconds)])).toEqual([[IDS.a, 46]]);
  });

  it("end with their press", () => {
    // The icon is noticed after 10 frames.
    const { combo: told } = ofOperator(diagnosed(kits, { rules: [{ when: { combo: "a" }, do: steps(["a", "combo"]) }] }), "a");
    expect([frames(told?.litSeconds), told?.casts]).toEqual([10, 1]);
    // An opener takes no time: pressed on the frame it lights up on, it is over at that frame's end.
    const { combo: atOnce } = ofOperator(diagnosed({ b: kits.b }, { opener: steps(["b", "combo"]) }), "b");
    expect([frames(atOnce?.litSeconds), atOnce?.casts]).toEqual([0, 1]);
  });

  it("neither light up again nor hold another once pressed, whose cooldown is over before their time", () => {
    const quick = { a: { ...kits.a, skills: { combo: { ...combo, cooldown: 0.5 } } }, b: { ...kits.b, triggers: [lights(5)] } };
    const told = diagnosed(quick, { rules: [{ when: { combo: "a" }, do: steps(["a", "combo"]) }] });
    const [a, b] = (["a", "b"] as const).map((name) => ofOperator(told, name).combo);
    // a's is pressed on frame 10; b's is lit from frame 5 to 65.
    expect([a, b].map((x) => [frames(x?.litSeconds), frames(x?.behindSeconds), frames(x?.holdingSeconds), x?.casts])).toEqual([[10, 0, 5, 1], [61, 5, 0, 0]]);
  });

  it("count a rule begun while its later combo waits behind an older icon", () => {
    const begun = (first: "a" | "b") => {
      const later = { a: "b", b: "a" }[first] as "a" | "b";
      const rules = [{ when: never, do: steps(["b", "battle"], ["b", "combo"]) }, { when: always, do: steps([first, "battle"], [later, "combo"]) }];
      // Both icons are up before the strike of frame 10.
      return diagnosed({ a: kits.a, b: { ...kits.b, triggers: [lights(5)] } }, { rules }, { durationFrames: 45 }).startedBehind;
    };
    expect([begun("a"), begun("b")]).toEqual([[0, 1], [0, 0]]);
    // The older one is its own first press.
    const both = { when: { combo: "b" }, do: steps(["b", "combo"], ["a", "combo"]) } as const;
    const crossed = { a: { ...kits.a, triggers: [lights(5)] }, b: { ...kits.b, triggers: [lights(0)] } };
    expect(diagnosed(crossed, { rules: [both] }).startedBehind).toEqual([1]);
  });
});

describe("what raises the main damage dealer's hits", () => {
  const onMain = ({ effects }: PolicyDiagnosis) => effects.map((x) => x.onMain);

  const kits = {
    a: {
      skills: { strike: { kind: "battle", hits: [{ at: 5 }, { at: 40 }] }, ultimate: { kind: "ultimate", energy: 40, hits: [{ scaleValue: 2 }] } },
      buffs: [raises("own", 0.5, { modifiers: [{ zone: "amp", value: 0.5 }] })],
      triggers: [when("own", onCast("ultimate"), gives("own"))],
    },
    b: { skills: { call: { kind: "battle", hits: [] } }, buffs: [raises("bonus", 0.5, { target: "team", duration: 1 })], triggers: [when("bonus", onCast("battle"), gives("bonus"))] },
  } as const;

  it("is told with its time and its share of the damage and of the ultimate's, where it is another's", () => {
    const start = { startEnergy: { [IDS.a]: "full" } } as const;
    const calls = steps(["b", "battle"], ["a", "battle"]);
    const { main, effects } = diagnosed(kits, { opener: calls }, start);
    expect(main).toBe(IDS.a);
    // On for 30 of the 90 frames; the first hit does 1.5 of the 2.5.
    expect(effects).toEqual([{ owner: IDS.b, id: "bonus", label: "bonus", uptime: near(1 / 3), onMain: near(0.6), onMainUltimate: 0 }]);
    // The ultimate lands under it and under a's own, with 2 × 1.5 × 1.5, and the strike's second hit after it.
    const [withUltimate] = diagnosed(kits, { opener: [...steps(["b", "battle"], ["a", "ultimate"]), ...calls.slice(1)] }, start).effects;
    expect([withUltimate?.id, withUltimate?.onMainUltimate]).toEqual(["bonus", near(1)]);
    expect(withUltimate?.onMain).toBeLessThan(1);
  });

  it("is told by zone and amount, in the unit of what the hit had without it", () => {
    const modifiers = (["amp", "critRate", "damageTaken", "ignoreResistance", "multiplicative", "atk"] as const).map((zone, i) => ({ zone, value: zone === "ignoreResistance" ? 20 : (i + 1) / 10 }));
    const { data, scenario } = fightOf({ a: { skills: { strike } }, b: { buffs: [raises("many", 0, { target: "team", modifiers })], triggers: [when("many", { event: "fightStart" }, gives("many"))] } }, { durationFrames: 89 });
    const { model, names } = compileFight(data, scenario);
    const [landing] = new LeanCore(model).playOne(1, { rules: compileRules(names, listOf({ opener: steps(["a", "battle"]) }), STEADY) }, { energy: energyAtStart(names, scenario), record: true, looks: true }).statistics.record?.landings ?? [];
    const { classes } = model as { readonly classes: readonly { readonly start: Readonly<Record<string, number>> }[] };
    const nameOf = (by: Raise["by"]) => (typeof by === "object" ? names.buffs[by.buff] : undefined);
    expect(landing?.raises.map(({ by, zone, amount }) => [nameOf(by)?.owner, nameOf(by)?.id, zone, amount])).toEqual([
      [IDS.b, "many", "amp", 0.1],
      [IDS.b, "many", "critRate", 0.2],
      [IDS.b, "many", "damageTaken", near(0.3)],
      [IDS.b, "many", "resistance", near(0.2)],
      [IDS.b, "many", "multiplicative", 0.5],
      // Nothing else raises the made-up operators' ATK.
      [IDS.b, "many", "atk", near(0.6 * (classes[0]?.start.atk as number))],
    ]);
  });

  it("raises the cast that used it up, and is over", () => {
    const { b } = kits;
    const once = { a: { skills: { strike } }, b: { ...b, buffs: [raises("bonus", 0.5, { target: "team", consumedBy: ["battle"] })] } } as const;
    expect(diagnosed(once, { opener: steps(["b", "battle"], ["a", "battle"]) }).effects).toEqual([{ owner: IDS.b, id: "bonus", label: "bonus", uptime: 0, onMain: near(1), onMainUltimate: 0 }]);
  });

  it("is what raised it, not what is on as it lands: a reaction has the damage bonus of the moment before it", () => {
    const applies = (element: "cryst" | "pulse"): Act => ({ kind: "battle", hits: [{ scaleValue: 0, applies: [inflict(element)] }] });
    const share = (on: KitTrigger["on"]) => {
      const more = when("bonus", on, gives("bonus"), { by: "anyone", beforeDamage: true });
      const skills = { cold: applies("cryst"), shock: { ...applies("pulse"), kind: "combo" } } as const;
      return onMain(diagnosed({ a: { skills }, b: { buffs: [raises("bonus", 0.5, { target: "team" })], triggers: [more] } }, { opener: steps(["a", "battle"], ["a", "combo"]) }));
    };
    expect(share({ event: "inflictionApplied", reactions: true, elements: ["pulse"] })).toEqual([near(1)]);
    // It is on as the reaction lands.
    expect(share({ event: "reaction" })).toEqual([0]);
  });

  it("is what raised the ATK of a Combustion's tick: that of the tick before", () => {
    const burn: Act = { kind: "battle", hits: [{ scaleValue: 0, applies: [{ kind: "forcedReaction", status: "combustion" }] }] };
    /** The part of the ticks on frames 35 and 65 that a buff of b's raised, on from one frame to another. */
    const share = (zone: "atk" | "amp", from: number, to: number) => {
      const buff = raises("more", 0.5, { target: "team", duration: (to - from) / 30, modifiers: [{ zone, value: 0.5 }] });
      return onMain(diagnosed({ a: { skills: { burn } }, b: { buffs: [buff], triggers: [when("more", { event: "fightStart" }, gives("more"), { delay: from })] } }, { opener: steps(["a", "battle"]) }));
    };
    const [first] = share("atk", 0, 20) as [number];
    expect([first > 0.5, first < 0.8]).toEqual([true, true]);
    expect(share("atk", 40, 60)).toEqual([]);
    expect(share("atk", 40, 70)).toEqual([]);
    // It raised the hit that burns, whose damage is 0, and the ticks have only that hit's ATK.
    expect(share("amp", 0, 20)).toEqual([0]);
    expect(share("amp", 6, 20)).toEqual([]);
    expect(share("amp", 60, 70)).toEqual([near(0.6)]);
  });
});

describe("what the enemy suffers from", () => {
  const applies = (what: KitApplication): Act => ({ kind: "battle", hits: [{ applies: [{ kind: "vulnerable" }] }, { at: 14, applies: [what] }] });

  it.each<[string, KitApplication]>([
    ["Heat infliction", inflict("fire")],
    ["Electric infliction", inflict("pulse")],
    ["Cryo infliction", inflict("cryst")],
    ["Nature infliction", inflict("natural")],
    ["Combustion", { kind: "forcedReaction", status: "combustion" }],
    ["Electrification", { kind: "forcedReaction", status: "electrification" }],
    ["Solidification", { kind: "forcedReaction", status: "solidification" }],
    ["Corrosion", { kind: "forcedReaction", status: "corrosion" }],
  ])("is told with its time: %s", (label, what) => {
    const { enemy } = diagnosed({ a: { skills: { strike: applies(what) } } }, { opener: steps(["a", "battle"]) });
    // On from frames 5 and 14 on.
    expect(enemy.map((x) => [x.label, frames(x.uptime * 3)])).toEqual([["Vulnerable", 85], [label, 76]]);
  });

  it("is told of a Breach too, which uses the Vulnerable up", () => {
    const { enemy } = diagnosed({ a: { skills: { strike: applies({ kind: "physicalStatus", status: "breach" }) } } }, { opener: steps(["a", "battle"]) });
    expect(enemy.map((x) => [x.label, frames(x.uptime * 3)]).sort()).toEqual([["Breach", 76], ["Vulnerable", 9]]);
  });
});

describe("the casts", () => {
  it("are the player's, not a trigger's", () => {
    const skills = { strike, more: { kind: "battle", followUpOnly: true, hits: [] }, ultimate: { kind: "ultimate", energy: 40, hits: [] } } as const;
    const kits: Kits = { b: { skills, triggers: [when("more", { event: "hit", skills: ["b.strike"] }, { kind: "cast", skill: "b.more" })] } };
    const told = diagnosed(kits, { opener: steps(["b", "battle"], ["b", "battle"], ["b", "ultimate"]) }, { startEnergy: { [IDS.b]: "full" }, durationFrames: 1800 });
    expect([told.main, told.mainUltimates, told.seconds]).toEqual([IDS.b, 1, 60]);
    expect([ofOperator(told, "b").battlePerMinute, ofOperator(told, "b").ultimate?.perMinute, ofOperator(told, "a").battlePerMinute]).toEqual([2, 1, 0]);
  });
});

describe("the damage", () => {
  it("is told by element, by kind of skill, and what of it met a Staggered enemy", () => {
    const burn = [{ kind: "forcedReaction", status: "combustion" }] as const;
    const kits: Kits = {
      a: { skills: { strike: { kind: "battle", hits: [{ scaleValue: 3 }, { at: 14, poise: 10000, applies: burn }] }, combo: { kind: "combo", hits: [{ scaleValue: 2 }] } } },
      b: { skills: { strike } },
    };
    // Combustion ticks once.
    const told = diagnosed(kits, { opener: steps(["a", "battle"], ["b", "battle"], ["a", "combo"]) }, { durationFrames: 60 });
    const [a, b] = [ofOperator(told, "a"), ofOperator(told, "b")];
    // b's one hit does 1.
    const units = (amounts: Readonly<Record<string, number>>) => Object.fromEntries(Object.entries(amounts).map(([what, amount]) => [what, Number((amount / b.damage).toFixed(4))]));
    const { other: tick = 0 } = units(a.byKind);
    expect(tick).toBeGreaterThan(0);
    // The combo's 2 and the tick against a Staggered enemy, who takes 1.3 times as much.
    expect([units(a.byElement), units(a.byKind), units(b.byKind)]).toEqual([{ physical: 6.6, fire: tick }, { battle: 4, combo: 2.6, other: tick }, { battle: 1 }]);
    expect(units({ staggered: a.whileStaggered })).toEqual({ staggered: near(2.6 + tick) });
    expect([a.share, told.enemy.find(({ label }) => label === "Staggered")?.onMain]).toEqual([a.damage / (a.damage + b.damage), a.whileStaggered / a.damage]);
  });
});
