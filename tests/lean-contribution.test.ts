// How much of a fight's damage each operator is responsible for (packages/lean/src/contribution.ts; docs/design/rules.md
// "The contribution report"): small fights of made-up kits, whose every credit can be counted by hand, and the example
// teams, whose credits must come to the fight's damage.
// scans: examples/, packages/lean/
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { Attr, type KitApplication, type KitBuff, type KitTrigger, type TimelineScenario } from "@efsim/engine";
import { operatorId } from "@efsim/data";
import { LeanCore, RuleFight, builtCore, compileFight, contributionOf, controlledAttackSp, energyAtStart, pressesOf, spIncomeTotal, type ContributionReport } from "@efsim/lean";
import { readScenario } from "@efsim/cli";
import { exampleTeams } from "../packages/cli/src/exampleteams.ts";
import { fightOf, type More, type Name, type Presses } from "../scripts/lean-kits.ts";
import { readFight } from "../scripts/lean-fights.ts";
import { IDS, UNIT, gives, hitOf, inflict, onCast, play, raises, strike, when, type Act, type Kit } from "./helpers/lean-rules.ts";

builtCore("checked");
builtCore();

type Kits = Partial<Record<Name, Kit>>;
/** Whose credit, from what, on whose landings ("b buff:bonus on a"), in hits of 100% ATK. */
type Credits = Readonly<Record<string, number>>;

function reported(kits: Kits, presses: Presses, more: More = {}): ContributionReport {
  const { data, scenario } = fightOf(kits, { durationFrames: 120, ...more });
  const fight = compileFight(data, scenario);
  const rotation = presses.map(([at, skill]) => ({ at, skill, operator: IDS[skill.slice(0, 1) as Name] }));
  const energy = energyAtStart(fight.names, scenario);
  const report = new LeanCore(fight.model, "checked").playOne(1, { presses: pressesOf(fight.names, rotation) }, { energy, record: true, looks: true, endState: true });
  return contributionOf({ fight, energy, report, frames: scenario.durationFrames });
}

function named(credits: ContributionReport["credits"]): Credits {
  const name = (operator: string) => (operator === IDS.a ? "a" : "b");
  return Object.fromEntries(credits.map(({ operator, source, hitter, damage }) => [`${name(operator)} ${source} on ${name(hitter)}`, damage / UNIT]));
}

function credited(kits: Kits, presses: Presses, more?: More): Credits {
  const { total, credits } = reported(kits, presses, more);
  expect(credits.reduce((all, { damage }) => all + damage, 0) / total).toBeCloseTo(1, 9);
  return named(credits);
}

/** What the credits should be, as near as floating point has them. */
const near = (credits: Credits): Credits => Object.fromEntries(Object.entries(credits).map(([key, x]) => [key, expect.closeTo(x, 6) as number]));
/** An operator's buff on the whole team all fight long. */
const buffing = (id: string, ...modifiers: KitBuff["modifiers"]): Kit => ({ buffs: [raises(id, 0, { target: "team", duration: 99, modifiers })], triggers: [when(id, { event: "fightStart" }, gives(id))] });
const applies = (...what: KitApplication[]): Act => ({ kind: "battle", hits: [{ scaleValue: 0, applies: what }] });
const [once, more] = [[[0, "a.strike"]], [[0, "b.first"], [10, "a.then"], [20, "a.strike"]]] as const satisfies readonly Presses[];

describe("a hit that buffs raise", () => {
  const hits = { skills: { strike } } as const;

  it("is its hitter's, and what a team mate's buff added is theirs: twice as much for twice the buff", () => {
    const by = (value: number) => credited({ a: hits, b: buffing("bonus", { zone: "damageBonus", value }) }, once);
    expect(by(0.5)).toEqual(near({ "a battle on a": 1, "b buff:bonus on a": 0.5 }));
    expect(by(1)).toEqual(near({ "a battle on a": 1, "b buff:bonus on a": 1 }));
  });

  it("shares what buffs of one zone added by their size", () => {
    const kits = { a: { ...hits, ...buffing("own", { zone: "damageBonus", value: 0.2 }) }, b: buffing("bonus", { zone: "damageBonus", value: 0.3 }) };
    expect(credited(kits, once)).toEqual(near({ "a battle on a": 1, "a buff:own on a": 0.2, "b buff:bonus on a": 0.3 }));
  });

  it("shares what two zones added together by the logs of what each multiplies", () => {
    const by = (zone: "amp" | "multiplicative" | "susceptibility" | "damageTaken") => credited({ a: { ...hits, ...buffing("own", { zone: "damageBonus", value: 1 }) }, b: buffing("bonus", { zone, value: 0.5 }) }, once);
    const expected = near({ "a battle on a": 1, "a buff:own on a": (2 * Math.log(2)) / Math.log(3), "b buff:bonus on a": (2 * Math.log(1.5)) / Math.log(3) });
    expect([by("amp"), by("multiplicative"), by("susceptibility"), by("damageTaken")]).toEqual([expected, expected, expected, expected]);
  });

  it("shares what two buffs that each multiply it added by their logs, not their size", () => {
    const kits = { a: { ...hits, ...buffing("own", { zone: "multiplicative", value: 0.5 }) }, b: buffing("bonus", { zone: "multiplicative", value: 1 }) };
    expect(credited(kits, once)).toEqual(near({ "a battle on a": 1, "a buff:own on a": (2 * Math.log(1.5)) / Math.log(3), "b buff:bonus on a": (2 * Math.log(2)) / Math.log(3) }));
  });

  it("shares the ATK between a share of it and an attribute behind it, by what each would add alone", () => {
    const attr = fightOf({}, {}).data.operators[IDS.a]?.mainAttr as number;
    const own: Kit = { buffs: [raises("own", 0, { duration: 9, modifiers: [{ attr, value: 100 }] })], triggers: [when("own", { event: "fightStart" }, gives("own"))] };
    const by = (a: Kit, b: Kit) => credited({ a: { ...hits, ...a }, b }, once);
    const atk = buffing("bonus", { zone: "atk", value: 0.5 });
    const [ofPoints, ofAtk] = [by(own, {})["a buff:own on a"], by({}, atk)["b buff:bonus on a"]] as [number, number];
    expect([ofPoints > 0.01, ofAtk]).toEqual([true, expect.closeTo(0.5, 6)]);
    const both = (1 + ofPoints) * (1 + ofAtk) - 1;
    expect(by(own, atk)).toEqual(near({ "a battle on a": 1, "a buff:own on a": (both * ofPoints) / (ofAtk + ofPoints), "b buff:bonus on a": (both * ofAtk) / (ofAtk + ofPoints) }));
  });

  it("isn't raised by Arts Intensity, which a status's damage is", () => {
    const intensity = buffing("bonus", { zone: "artsIntensity", value: 100 });
    expect(credited({ a: hits, b: intensity }, once)).toEqual(near({ "a battle on a": 1 }));
    const bursts = (b: Kit) => credited({ a: { skills: { strike: applies(inflict("fire", 1), inflict("fire", 1)) } }, b }, once);
    const own = bursts({})["a status:burst on a"] as number;
    expect(bursts(intensity)).toEqual(near({ "a status:burst on a": own, "b buff:bonus on a": own }));
  });

  it("is of the talent whose trigger made it", () => {
    const triggers = [when("extra", { event: "hit", skills: ["a.strike"] }, { kind: "hits", hits: [hitOf("extra", { scaleValue: 0.25 })] })];
    expect(credited({ a: { ...hits, triggers } }, once)).toEqual(near({ "a battle on a": 1, "a talent:extra on a": 0.25 }));
  });

  it("is whole its hitter's where nothing raises its damage", () => {
    const records = raises("records", 1, { duration: 1, records: { rate: 0.5 } });
    const burst = { ...hitOf("burst", { scaleValue: 0, frames: [0] }), fixedDamage: { eventRecorded: true } } as const;
    const triggers = [when("start", onCast("battle"), gives("records")), when("burst", { event: "buffEnded", buff: "records" }, { kind: "hits", hits: [burst] })];
    const kits = { a: { ...hits, buffs: [records], triggers }, b: buffing("bonus", { zone: "amp", value: 1 }) };
    // The strike does 4, half of which is recorded.
    expect(credited(kits, once)).toMatchObject(near({ "a battle on a": 1, "a talent:burst on a": 2 }));
  });
});

describe("a hit whose cast took Links", () => {
  /** What an operator has beside their skills to give the team so many Links with each combo. */
  const linking = (id: string, layers = 1): Kit => ({ buffs: [raises(id, 0, { target: "team", duration: 9, link: true, maxStacks: 9, modifiers: [] })], triggers: [when(id, onCast("combo"), { ...gives(id), layers })] });
  const call: Act = { kind: "combo", hits: [] };
  const taking: Kit = { skills: { strike, call, burst: { kind: "ultimate" } } };

  it("owes what they added to whoever gave the Link, that of a battle skill and that of an ultimate", () => {
    const by = (skill: string) => credited({ a: taking, b: { ...linking("song"), skills: { call } } }, [[0, "b.call"], [40, skill], [80, skill]]);
    // Only the first of the two has it.
    expect(by("a.strike")).toEqual(near({ "a battle on a": 2, "b buff:song on a": 0.3 }));
    expect(by("a.burst")).toEqual(near({ "a ultimate on a": 2, "b buff:song on a": 0.2 }));
  });

  it("owes the hitter what their own Link added", () => {
    expect(credited({ a: { ...linking("own"), ...taking } }, [[0, "a.call"], [40, "a.strike"]])).toEqual(near({ "a battle on a": 1, "a buff:own on a": 0.3 }));
  });

  it("owes each giver as much for each Link", () => {
    const by = (own: number, theirs: number) => credited({ a: { ...linking("own", own), ...taking }, b: { ...linking("song", theirs), skills: { call } } }, [[0, "a.call"], [10, "b.call"], [60, "a.strike"]]);
    // Two add 45%, three 60%.
    expect(by(1, 1)).toEqual(near({ "a battle on a": 1, "a buff:own on a": 0.225, "b buff:song on a": 0.225 }));
    expect(by(1, 2)).toEqual(near({ "a battle on a": 1, "a buff:own on a": 0.2, "b buff:song on a": 0.4 }));
    // No more than four count, of the five that are gone.
    expect(by(1, 4)).toEqual(near({ "a battle on a": 1, "a buff:own on a": 0.15, "b buff:song on a": 0.6 }));
  });

  it("shares what a Link and another buff added together as what two buffs did", () => {
    const [song, bonus] = [linking("song"), buffing("bonus", { zone: "damageBonus", value: 1 })];
    const credits = credited({ a: { ...taking, ...bonus }, b: { ...song, skills: { call } } }, [[0, "b.call"], [40, "a.strike"]]);
    expect(credits).toEqual(near({ "a battle on a": 1, "a buff:bonus on a": (1.6 * Math.log(2)) / Math.log(2.6), "b buff:song on a": (1.6 * Math.log(1.3)) / Math.log(2.6) }));
  });

  it("owes the hitter all else, where it lands only with a Link", () => {
    const needing: Act = { kind: "battle", hits: [{}, { at: 9, if: { castLink: {} } }] };
    const presses: Presses = [[0, "b.call"], [40, "a.needing"], [80, "a.needing"]];
    expect(credited({ a: { skills: { needing } }, b: { ...linking("song"), skills: { call } } }, presses)).toEqual(near({ "a battle on a": 3, "b buff:song on a": 0.6 }));
  });

  it("owes the giver a part in what paid for it as any buff's owner", () => {
    const costly: Act = { kind: "battle", sp: 100 };
    const gift = when("gift", { event: "fightStart" }, { kind: "sp", value: 30 });
    const song = linking("song");
    const { sp, spCredits } = reported({ a: { skills: { strike: costly } }, b: { ...song, skills: { call }, triggers: [...(song.triggers ?? []), gift] } }, [[0, "b.call"], [40, "a.strike"]]);
    const share = 30 / spIncomeTotal(sp);
    expect(named(spCredits)).toEqual(near({ "a sp-funded on a": -share, "b sp-funded on a": -0.3 * share, "b sp:talent:gift on a": 1.3 * share }));
  });
});

describe("a hit's crits", () => {
  /** The log of what a rate and its damage multiply by. */
  const log = (rate: number, damage: number) => Math.log(1 + rate * damage);
  // The panel has 5% and 50%.
  const base = Math.exp(log(0.05, 0.5));
  const kits = (rate: number, damage: number): Kits => ({ a: { skills: { strike }, ...buffing("own", { zone: "critDamage", value: damage }) }, b: buffing("bonus", { zone: "critRate", value: rate }) });
  const total = (credits: Credits) => Object.values(credits).reduce((a, x) => a + x, 0);

  it("are shared between their rate and their damage: the mean of what each does alone and beside the other", () => {
    const credits = credited(kits(0.2, 0.5), once);
    const own = credits["a battle on a"] as number;
    const [ofRate, ofDamage] = [log(0.25, 0.5) - log(0.05, 0.5) + log(0.25, 1) - log(0.05, 1), log(0.05, 1) - log(0.05, 0.5) + log(0.25, 1) - log(0.25, 0.5)].map((x) => x / 2) as [number, number];
    const raised = own * (1.25 / base - 1);
    expect(credits).toEqual(near({ "a battle on a": own, "b buff:bonus on a": (raised * ofRate) / (ofRate + ofDamage), "a buff:own on a": (raised * ofDamage) / (ofRate + ofDamage) }));
  });

  it("are shared alike where they are rolled", () => {
    const rolled: More = { options: { crit: "distribution" }, durationFrames: 12 };
    const hears = when("hears", { event: "hit", crit: true }, gives("own"));
    const all = kits(2, 0.5);
    const credits = credited({ a: { ...all.a, triggers: [...(all.a?.triggers ?? []), hears] }, b: all.b as Kit }, once, rolled);
    expect(total(credits) / (credits["a battle on a"] as number)).toBeCloseTo(2 / base, 9);
    expect(credits["b buff:bonus on a"]).toBeGreaterThan(credits["a buff:own on a"] as number);
  });

  it("are shared alike where a status's own are rolled", () => {
    const rolled: More = { options: { crit: "distribution" }, durationFrames: 12 };
    const hears = when("hears", { event: "hit", crit: true }, gives("own"));
    const all = kits(2, 0.5);
    const breaks = applies({ kind: "physicalStatus", status: "lift", forced: true });
    const lifts = { a: { ...all.a, skills: { breaks }, triggers: [...(all.a?.triggers ?? []), hears] }, b: all.b as Kit };
    const ofLift = Object.fromEntries(Object.entries(credited(lifts, [[0, "a.breaks"]], rolled)).filter(([key]) => key === "a status:lift on a"));
    const mean = credited({ ...lifts, a: { ...lifts.a, triggers: all.a?.triggers ?? [] } }, [[0, "a.breaks"]], rolled);
    expect(ofLift["a status:lift on a"]).toBeCloseTo(mean["a status:lift on a"] as number, 6);
  });

  it("give no more than a rate of 100% does", () => {
    expect(total(credited(kits(2, 0), once)) / total(credited(kits(0.95, 0), once))).toBeCloseTo(1, 9);
    expect(credited(kits(2, 0), once)["b buff:bonus on a"]).toBeCloseTo(credited(kits(0.95, 0), once)["b buff:bonus on a"] as number, 9);
  });

  it("are nothing for damage that can't crit", () => {
    const burn = applies({ kind: "forcedReaction", status: "combustion" });
    expect(Object.keys(credited({ ...kits(0.5, 0.5), a: { skills: { burn }, ...buffing("own", { zone: "critDamage", value: 1 }) } }, [[0, "a.burn"]]))).toEqual(["a status:combustion on a"]);
  });
});

describe("a status's damage", () => {
  const kits = (first: Act, then: Act): Kits => ({ a: { skills: { then, strike } }, b: { skills: { first, again: then } } });
  /** The parts a status's damage is in, by who has them. */
  const shares = (credits: Credits, status: string): readonly number[] => {
    const of = (["a", "b"] as const).map((name) => ["a", "b"].reduce((all, hitter) => all + (credits[`${name} status:${status} on ${hitter}`] ?? 0), 0)) as [number, number];
    expect(of[0] + of[1]).toBeGreaterThan(0);
    return of.map((x) => Number((x / (of[0] + of[1])).toFixed(9)));
  };
  const thirds = [Number((1 / 3).toFixed(9)), Number((2 / 3).toFixed(9))];
  const vulnerable = (stacks: number): KitApplication => ({ kind: "vulnerable", stacks });

  it.each<[string, KitApplication, KitApplication, string, readonly number[]]>([
    ["an Arts Burst, one part for each stack it bursts on and one for who set it off", inflict("fire", 2), inflict("fire"), "burst", thirds],
    ["the same of a full infliction", inflict("fire", 4), inflict("fire"), "burst", [0.2, 0.8]],
    ["a reaction", inflict("fire", 2), inflict("cryst"), "solidification", thirds],
    ["a Combustion's ticks", inflict("cryst", 2), inflict("fire"), "combustion", thirds],
    ["a reaction made without the infliction there", inflict("cryst", 2), { kind: "forcedReaction", status: "combustion" }, "combustion", [1, 0]],
    ["a Crush, which uses the Vulnerable up", vulnerable(2), { kind: "physicalStatus", status: "crush" }, "crush", thirds],
    ["a Breach, too", vulnerable(2), { kind: "physicalStatus", status: "breach" }, "breach", thirds],
    ["a Knockdown, which only adds to it", vulnerable(2), { kind: "physicalStatus", status: "knockdown" }, "knockdown", [1, 0]],
    ["a Shatter, of the Solidification", { kind: "forcedReaction", status: "solidification" }, { kind: "physicalStatus", status: "knockdown", forced: true }, "shatter", [0.5, 0.5]],
  ])("is of those who made it: %s", (_what, first, then, status, expected) => {
    expect(shares(credited(kits(applies(first), applies(then)), more), status)).toEqual(expected);
  });

  it("counts the stacks that are left, the oldest being used up first", () => {
    const skills = { fire: applies(inflict("fire", 1)), takes: applies({ kind: "consumeInfliction", stacks: 1 }), cryst: applies(inflict("cryst")), crack: applies(vulnerable(1)), crush: applies({ kind: "physicalStatus", status: "crush" }) };
    // b's stack is gone, a's is left.
    expect(shares(credited({ a: { skills }, b: { skills } }, [[0, "b.fire"], [10, "a.fire"], [20, "a.takes"], [30, "b.cryst"]]), "solidification")).toEqual([0.5, 0.5]);
    // The first Crush leaves nothing for the second one.
    expect(shares(credited({ a: { skills }, b: { skills } }, [[0, "b.crack"], [10, "b.crush"], [20, "a.crack"], [30, "a.crush"]]), "crush").map((x) => x > 0)).toEqual([true, true]);
    const second = credited({ a: { skills }, b: { skills } }, [[0, "b.crack"], [10, "b.crush"], [20, "a.crack"], [30, "a.crush"]]);
    expect(second["b status:crush on a"]).toBeUndefined();
  });

  it("counts no stacks whose time was over", () => {
    const skills = { fire: applies(inflict("fire")), cryst: applies(inflict("cryst")), crack: applies(vulnerable(1)), crush: applies({ kind: "physicalStatus", status: "crush" }) };
    const late: Presses = [[1300, "a.fire"], [1310, "a.fire"], [1340, "a.cryst"], [1360, "a.crack"], [1370, "a.crush"]];
    const credits = credited({ a: { skills }, b: { skills } }, [[0, "b.fire"], [10, "b.crack"], ...late], { durationFrames: 1500 });
    expect(Object.keys(credits).filter((key) => key.startsWith("b"))).toEqual([]);
    expect(Object.keys(credits)).toEqual(expect.arrayContaining(["burst", "crush", "solidification"].map((status) => `a status:${status} on a`)));
  });

  it("is an Arts Burst's own maker's where no infliction bursts, or the burst is a hit of its own", () => {
    const own: Act = { kind: "battle", hits: [{ enemyDelay: 10, launch: 0, element: "fire", reaction: { kind: "burst", element: "fire" } }] };
    const skills = { fire: applies(inflict("fire")), forced: applies({ kind: "forcedBurst", element: "fire" }), own };
    const of = (...presses: Presses) => credited({ a: { skills }, b: { skills } }, [[0, "b.fire"], ...presses]);
    const [first, second] = [of([10, "a.fire"]), of([10, "a.fire"], [40, "a.forced"])];
    expect(second["b status:burst on a"]).toBeCloseTo(first["b status:burst on a"] as number, 9);
    expect(shares(of([10, "a.own"], [40, "a.fire"]), "burst")).toEqual([0.5, 0.5]);
  });

  it("goes with each of two bursts still to land", () => {
    // The first is on b's stack, the second on that and a's own.
    const twice: Act = { kind: "battle", hits: [{ scaleValue: 0, applies: [inflict("fire")] }, { at: 6, scaleValue: 0, applies: [inflict("fire")] }] };
    expect(shares(credited(kits(applies(inflict("fire")), twice), more), "burst")).toEqual([(1 / 2 + 2 / 3) / 2, (1 / 2 + 1 / 3) / 2].map((x) => Number(x.toFixed(9))));
  });

  it("goes with the bursts in the order they were made", () => {
    const { data, scenario } = fightOf({}, {});
    const delay = compileFight(data, scenario).ctx.burstDelayFrames.fire;
    // The bar breaks between the two bursts, and the panel has as much again against a Staggered enemy, a part of the base.
    const { bar } = play({}, []).state.stagger;
    const nothing = { scaleValue: 0 } as const;
    const hits = [{ ...nothing, applies: [inflict("fire")] }, { ...nothing, at: 9, applies: [inflict("fire")] }, { ...nothing, at: 7 + delay, poise: bar * 2 }];
    const two: Kits = { a: { skills: { then: { kind: "battle", hits, timing: { durationFrames: 90 } } }, panel: { [Attr.DamageToBrokenUnitIncrease]: 1 } }, b: { skills: { first: applies(inflict("fire")) } } };
    // The first is on b's stack, the second, of twice the base, on that and a's own.
    const [ofA, ofB] = [1 / 2 + (2 * 2) / 3, 1 / 2 + 2 / 3];
    expect(shares(credited(two, [[0, "b.first"], [10, "a.then"]]), "burst")).toEqual([ofA / 3, ofB / 3].map((x) => Number(x.toFixed(9))));
  });
});

describe("what a status adds to later hits", () => {
  const arts: Act = { kind: "battle", hits: [{ element: "natural" }] };
  const added = (first: Act, then: Act, hit: Act) => {
    const { "a battle on a": own, ...effects } = credited({ a: { skills: { then, strike: hit } }, b: { skills: { first } } }, more);
    expect(own).toBeCloseTo(1, 6);
    return Object.fromEntries(Object.entries(effects).filter(([key]) => key.includes("status-effect")));
  };

  it("is of those who made the Breach", () => {
    // A Breach of three stacks: 20% more Physical damage.
    const breach = added(applies({ kind: "vulnerable", stacks: 3 }), applies({ kind: "physicalStatus", status: "breach" }), strike);
    expect(breach).toEqual(near({ "a status-effect:breach on a": 0.05, "b status-effect:breach on a": 0.15 }));
  });

  it.each(["electrification", "corrosion"] as const)("is of who forced the %s", (status) => {
    const effect = added(applies({ kind: "forcedReaction", status }), applies({ kind: "vulnerable" }), arts);
    expect(Object.keys(effect)).toEqual([`b status-effect:${status} on a`]);
    expect(Object.values(effect)[0]).toBeGreaterThan(0.01);
  });

  it("is still of who made the one before, for a hit just before it is made again and for the new one's own damage", () => {
    const skills = { fire: applies(inflict("fire")), again: { kind: "battle", hits: [{ element: "natural" }, { scaleValue: 0, applies: [inflict("pulse")] }] }, strike: arts } as const;
    const first = { first: applies({ kind: "forcedReaction", status: "electrification" }) } as const;
    const effects = (...after: Presses) => {
      const credits = credited({ a: { skills }, b: { skills: first } }, [[0, "b.first"], [10, "a.fire"], [20, "a.again"], ...after]);
      expect(credits["a status:electrification on a"]).toBeGreaterThan(0);
      return ["a", "b"].map((name) => credits[`${name} status-effect:electrification on a`]);
    };
    const [none, before] = effects() as [undefined, number];
    expect([none, before > 0]).toEqual([undefined, true]);
    const [own, ofBefore] = effects([30, "a.strike"]) as [number, number];
    expect([own > 0, ofBefore]).toEqual([true, expect.closeTo(before, 9)]);
  });
});

describe("the Stagger", () => {
  const { bar } = play({}, []).state.stagger;
  const pushes = (share: number): Act => ({ kind: "battle", hits: [{ scaleValue: 0, poise: bar * share }] });
  const kits = (own: number): Kits => ({ a: { skills: { heavy: pushes(9), strike }, panel: { [Attr.DamageToBrokenUnitIncrease]: own } }, b: { skills: { push: pushes(0.4), heavy: pushes(9) } } });
  const breaks: Presses = [[0, "b.push"], [10, "a.heavy"], [20, "a.strike"]];

  it("is of those who emptied the bar, by what each took off it", () => {
    expect(credited(kits(0), breaks)).toEqual(near({ "a battle on a": 1, "a stagger on a": 0.18, "b stagger on a": 0.12 }));
  });

  it("leaves the hitter what their own panel has against a Staggered enemy", () => {
    expect(credited(kits(0.5), breaks)).toEqual(near({ "a battle on a": 1.5, "a stagger on a": 0.27, "b stagger on a": 0.18 }));
  });

  it("begins anew once the bar was empty", () => {
    // The second time b alone empties it.
    expect(credited(kits(0), [[0, "b.push"], [10, "a.heavy"], [900, "b.heavy"], [910, "a.strike"]], { durationFrames: 1000 })).toEqual(near({ "a battle on a": 1, "b stagger on a": 0.3 }));
  });
});

describe("the team's SP", () => {
  const costly: Act = { kind: "battle", sp: 100 };
  const [free, back] = [{ kind: "battle" }, when("back", onCast("battle"), { kind: "sp", value: 40 })] as const satisfies readonly [Act, KitTrigger];
  // 8 a second for 8 s, but for the half after the cast.
  const [frames, regenerated] = [{ durationFrames: 240 }, 60];
  const gives30: Kit = { triggers: [when("gift", { event: "fightStart" }, { kind: "sp", value: 30 })] };

  it("isn't what a cast gives back of its own cost", () => {
    const { sp, spCredits } = reported({ a: { skills: { strike: costly }, triggers: [back] } }, once, frames);
    expect([sp.refunds, sp.skills, sp.spent, spCredits]).toEqual([[{ operator: IDS.a, source: "talent:back", sp: 40 }], [], 100, []]);
    // Nor what the cast's own hit gives.
    const { sp: ofHit } = reported({ a: { skills: { strike: { ...costly, hits: [{ sp: 40 }] } } } }, once, frames);
    expect([ofHit.refunds, ofHit.skills]).toEqual([[{ operator: IDS.a, source: "battle", sp: 40 }], []]);
  });

  it("is what a trigger gives at a cast that costs nothing, or may cost nothing", () => {
    const { sp } = reported({ a: { skills: { strike: costly, free }, triggers: [back] } }, once, frames);
    expect([sp.refunds, sp.skills]).toEqual([[], [{ operator: IDS.a, source: "talent:back", sp: 40 }]]);
    const others = { ...back, by: "anyone" } as const;
    const { sp: ofOther } = reported({ a: { skills: { strike: costly } }, b: { skills: { strike: costly }, triggers: [others] } }, once, frames);
    expect([ofOther.refunds, ofOther.skills.map((x) => x.operator)]).toEqual([[], [IDS.b]]);
  });

  it("is shared where a skill gave it: its part of the income of what the damage of the skills that cost SP comes to", () => {
    const attack: Act = { kind: "basic", hits: [{ sp: 20 }] };
    const { sp, funded, spCredits, credits } = reported({ a: { skills: { strike: costly, free, attack } }, b: { ...gives30, skills: { free } } }, [...once, [40, "a.free"], [40, "b.free"], [70, "a.attack"]], frames);
    expect(sp).toMatchObject({ skills: [{ operator: IDS.b, source: "talent:gift", sp: 30 }], refunds: [], attacks: { [IDS.a]: 20 }, spent: 100, overflow: 0 });
    expect(sp.regenerated).toBeCloseTo(regenerated, 9);
    const share = 30 / (30 + 20 + regenerated);
    // The free ones aren't paid for.
    expect([named(credits)["a battle on a"], funded / UNIT]).toEqual([expect.closeTo(2, 6), expect.closeTo(1, 6)]);
    expect(named(spCredits)).toEqual(near({ "a sp-funded on a": -share, "b sp:talent:gift on a": share }));
  });

  it("isn't shared of what a skill recorded and replays: those hits have paid for it", () => {
    const records = raises("records", 0, { duration: 1, records: { rate: 0.5 } });
    const burst = { ...hitOf("burst", { scaleValue: 0, frames: [0] }), fixedDamage: { eventRecorded: true } } as const;
    const triggers = [when("start", onCast("battle"), gives("records")), when("burst", { event: "buffEnded", buff: "records" }, { kind: "hits", hits: [burst] }, { skill: "a.strike" })];
    const { sp, credits, funded, spCredits } = reported({ a: { skills: { strike: costly }, buffs: [records], triggers }, b: gives30 }, once, frames);
    const share = 30 / spIncomeTotal(sp);
    expect(named(credits)).toEqual(near({ "a battle on a": 1.5 }));
    expect([funded / UNIT, named(spCredits)]).toEqual([expect.closeTo(1, 6), near({ "a sp-funded on a": -share, "b sp:talent:gift on a": share })]);
  });

  it("is given up by whoever has a part of that damage", () => {
    const bonus = buffing("bonus", { zone: "damageBonus", value: 0.5 });
    const b: Kit = { ...bonus, triggers: [...(bonus.triggers ?? []), ...(gives30.triggers ?? [])] };
    const { sp, spCredits } = reported({ a: { skills: { strike: costly } }, b }, once, frames);
    const share = 30 / spIncomeTotal(sp);
    expect(named(spCredits)).toEqual({ ...near({ "a sp-funded on a": -share, "b sp:talent:gift on a": 1.5 * share }), "b sp-funded on a": expect.closeTo(-0.5 * share, 6) as number });
  });

  it("counts what a full bar lost as income all the same", () => {
    const fills = when("fills", { event: "fightStart" }, { kind: "sp", value: 125 });
    const { sp } = reported({ a: { skills: { strike: costly }, triggers: [fills] } }, once, frames);
    expect([sp.overflow, sp.regenerated, spIncomeTotal(sp)]).toEqual([25, expect.closeTo(regenerated, 9), expect.closeTo(125 + regenerated, 9)]);
  });
});

describe("the energy an ultimate was paid with", () => {
  /** A buff on the whole team's energy efficiency, all fight long. */
  const quicker = (id: string, value: number) => buffing(id, { attr: Attr.UltimateSpGainScalar, value });
  /** 200 SP spent give 13 at an efficiency of 1. */
  const [costly, two]: readonly [Act, Presses] = [{ kind: "battle", sp: 100, hits: [] }, [[0, "a.strike"], [40, "a.strike"], [80, "a.burst"]]];
  const costing = (energy: number) => ({ strike: costly, burst: { kind: "ultimate", energy } }) as const;
  const frames = { startEnergy: { [IDS.a]: 0 } };

  it("is by as much a team mate's as their buff has of the whole efficiency, and that part of the ultimate's damage with it", () => {
    const { energy, energyFunded, energyCredits, credits, spCredits } = reported({ a: { skills: costing(16.25) }, b: quicker("song", 0.25) }, two, frames);
    // 13 for the SP and a quarter of it on top.
    expect(energy[0]).toEqual({ operator: IDS.a, start: 0, spentSp: expect.closeTo(13, 6), own: 0, raised: [{ operator: IDS.b, source: "buff:song", energy: expect.closeTo(3.25, 6) }] });
    expect([energyFunded / UNIT, named(credits), spCredits]).toEqual([expect.closeTo(1, 6), near({ "a ultimate on a": 1 }), []]);
    expect(named(energyCredits)).toEqual(near({ "a energy-funded on a": -0.2, "b energy:buff:song on a": 0.2 }));
  });

  it("is nobody else's where it was there at the start, was their own or for the SP anyone spent", () => {
    const own: Kit = { skills: { ...costing(34.5), strike: { ...costly, hits: [{ scaleValue: 0, energy: 5 }] } }, ...quicker("own", 0.5) };
    const [toTeam] = quicker("theirs", 0.25).buffs as [KitBuff];
    const theirs: Kit = { ...quicker("theirs", 0.25), buffs: [{ ...toTeam, target: "self" }] };
    const { energy, energyCredits } = reported({ a: { ...own, buffs: own.buffs?.map((x) => ({ ...x, target: "self" })) ?? [] }, b: theirs }, two, { startEnergy: { [IDS.a]: 0, [IDS.b]: 0 } });
    expect([energy[0], energyCredits]).toEqual([{ operator: IDS.a, start: 0, spentSp: expect.closeTo(19.5, 6), own: expect.closeTo(15, 6), raised: [] }, []]);
    // What the hits gave is not b's.
    expect(energy[1]?.own).toBe(0);
    expect(reported({ a: own }, two, frames).energyCredits).toEqual([]);
    const ofStart = reported({ a: { skills: costing(13) }, b: quicker("song", 1) }, [[0, "a.burst"]], { startEnergy: { [IDS.a]: 13 } });
    expect([ofStart.energy[0]?.start, ofStart.energyFunded / UNIT, ofStart.energyCredits]).toEqual([13, expect.closeTo(1, 6), []]);
  });

  it("isn't what a full gauge didn't take", () => {
    const { energy, energyCredits } = reported({ a: { skills: costing(13) }, b: quicker("song", 1) }, two, { startEnergy: { [IDS.a]: 3 } });
    // Of the 26 that came 10 fit, half of them the buff's.
    expect(energy[0]).toMatchObject({ start: 3, spentSp: expect.closeTo(5, 6), raised: [{ energy: expect.closeTo(5, 6) }] });
    expect(named(energyCredits)).toEqual(near({ "a energy-funded on a": -5 / 13, "b energy:buff:song on a": 5 / 13 }));
  });

  it("has nothing of a buff in what a talent gives past the efficiency", () => {
    const gift = when("gift", { event: "fightStart" }, { kind: "energy", value: 5, ignoreEfficiency: true });
    const { energy } = reported({ a: { skills: costing(40), triggers: [gift] }, b: quicker("song", 1) }, [[0, "a.strike"]], frames);
    expect(energy[0]).toMatchObject({ spentSp: expect.closeTo(6.5, 6), own: 5, raised: [{ energy: expect.closeTo(6.5, 6) }] });
  });

  it("is given up by whoever has a part of that damage, by the split alone: what SP moved is in none of it", () => {
    const b = quicker("song", 0.25);
    const bonus = raises("bonus", 0, { target: "team", duration: 99, modifiers: [{ zone: "damageBonus", value: 0.5 }] });
    const sp = when("gift", { event: "fightStart" }, { kind: "sp", value: 30 });
    const kits: Kits = { a: { skills: { ...costing(16.25), strike: { kind: "battle", sp: 100 } } }, b: { buffs: [...(b.buffs ?? []), bonus], triggers: [...(b.triggers ?? []), when("bonus", { event: "fightStart" }, gives("bonus")), sp] } };
    const { energyCredits, spCredits, energyFunded, funded } = reported(kits, two, frames);
    expect(named(energyCredits)).toEqual({ ...near({ "a energy-funded on a": -0.2, "b energy:buff:song on a": 0.3 }), "b energy-funded on a": expect.closeTo(-0.1, 6) as number });
    expect([energyFunded / UNIT, funded / UNIT, Object.keys(named(spCredits)).length]).toEqual([expect.closeTo(1.5, 6), expect.closeTo(3, 6), 3]);
  });
});

describe("what the energy share takes for granted of every kit", () => {
  const { data } = readFight();
  const operators = Object.values(data.kits.operators);
  const kits = [...operators, ...Object.values(data.kits.equipment)];

  it("a buff on the energy efficiency is on all fight, one layer of it: every gain has it", () => {
    const passing = kits.flatMap((kit) => kit.buffs.filter((x) => x.modifiers.some(({ attr }) => attr === Attr.UltimateSpGainScalar)).filter((buff) => {
      const [giving, another] = kit.triggers.filter((x) => JSON.stringify(x.do).includes(`"${buff.id}"`));
      const isOneLayer = Object.keys(buff).every((key) => ["id", "label", "note", "target", "recipients", "modifiers"].includes(key));
      const isWhole = buff.modifiers.every((modifier) => Object.keys(modifier).every((key) => ["attr", "value"].includes(key)));
      const isFromTheStart = giving !== undefined && another === undefined && giving.on.event === "fightStart" && Object.keys(giving).every((key) => ["id", "note", "on", "by", "if", "do"].includes(key));
      const isOfTheBuild = Object.keys(giving?.if ?? {}).every((key) => ["talentAtLeast", "potentialAtLeast"].includes(key));
      const isGivenPlainly = giving?.do.every((action) => Object.keys(action).every((key) => ["kind", "buff"].includes(key)));
      return !(isOneLayer && isWhole && isFromTheStart && isOfTheBuild && isGivenPlainly);
    }).map(({ id }) => id));
    // One that comes and goes needs the core to say which gains it was in (GivenEnergy), before anyone is credited for it.
    expect(passing).toEqual([]);
  });

  it("a battle skill gives the team energy for the SP it spent, and no more than any other", () => {
    const parts = operators.flatMap(({ skills }) => skills.flatMap(({ skillId, teamEnergy }) => (teamEnergy ? [[skillId, teamEnergy.reduce((all, { ratio }) => all + ratio, 0)] as const] : [])));
    // Each of the two that say 2 has two paths, of which a cast takes one.
    expect(parts.filter(([, all]) => all !== 1).map(([id]) => id)).toEqual(["chr_0007_ikut_normal_skill", "chr_0026_lastrite_normal_skill"]);
  });

  it("no ultimate costs SP, so that a landing is in one share at most", () => {
    const ultimates = operators.flatMap(({ skills }) => skills.filter(({ kind }) => kind === "ultimate").map(({ skillId }) => skillId));
    const costType = { energy: 0 };
    expect(ultimates.filter((id) => data.skills[id]?.levels.some((level) => level.costType !== costType.energy))).toEqual([]);
  });
});

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const example = (team: string, start = "") => readFight(join(ROOT, "examples", `${team}${start}`));

describe("on a real team", () => {
  // One of physical damage and Stagger, one of Arts Bursts and reactions, one of Solidification and Shatter.
  it.each(["si-mimino-rossi-akekuri", "typhoeus-arcane-liino-kay", "estella-si-akekuri-arcane"])("comes to its damage and each hitter's, and changes nothing of the fight: %s", (team) => {
    expect(exampleTeams()).toContain(team);
    const { data, scenario, list } = example(team);
    const fight = new RuleFight(data, { ...scenario, durationFrames: 3600 });
    const played = fight.list(list, null);
    const { contribution, ...run } = fight.play(played, scenario, 3, { contribution: true });
    expect(run).toEqual(fight.play(played, scenario, 3));
    const { total, credits, spCredits, energyCredits } = contribution as ContributionReport;
    const sum = (xs: ContributionReport["credits"]) => xs.reduce((all, x) => all + x.damage, 0);
    expect([total, sum(credits) / total, sum(spCredits) / total, sum(energyCredits) / total]).toEqual([run.total, expect.closeTo(1, 9), expect.closeTo(0, 9), expect.closeTo(0, 9)]);
    for (const [operator, damage] of Object.entries(run.perOperator)) expect(sum(credits.filter((x) => x.hitter === operator)) / Math.max(1, damage)).toBeCloseTo(1, 9);
  });

  it("has Gilberta's part of Rossi's energy as 7 points of a whole efficiency have it", () => {
    const { data, scenario, list } = example(join("variants", "si-gilberta-rossi-akekuri"), "-zero");
    const fight = new RuleFight(data, { ...scenario, durationFrames: 3600 });
    const { energy, energyCredits, energyFunded } = fight.play(fight.list(list, null), scenario, 1, { contribution: true }).contribution as ContributionReport;
    const [rossi, gilberta] = [operatorId(data, "Rossi"), operatorId(data, "Gilberta")];
    const { start, spentSp, own, raised } = energy.find((x) => x.operator === rossi) as ContributionReport["energy"][number];
    // Rossi's own efficiency is 116.02%.
    expect([start, raised.map((x) => x.operator), (raised[0]?.energy as number) / (spentSp + own)]).toEqual([0, [gilberta], expect.closeTo(0.07 / 1.1602, 4)]);
    expect([energyFunded > 0, new Set(energyCredits.filter((x) => x.damage > 0).map((x) => x.operator))]).toEqual([true, new Set([gilberta])]);
  });

  const endmin = join("variants", "si-mimino-rossi-endmin");

  it("names what made each hit no cast made, and has a refund and no skill SP: Si's with the Endministrator", () => {
    const { data, scenario, list } = example(endmin);
    const fight = new RuleFight(data, { ...scenario, durationFrames: 1800 });
    const { byKind, contribution } = fight.play(fight.list(list, null), scenario, 1, { contribution: true });
    // The Endministrator's placeholder gear lands hits.
    const kinds = Object.values(byKind).flatMap((x) => Object.keys(x));
    expect(["gear:", "status:"].map((what) => kinds.some((x) => x.startsWith(what)))).toEqual([true, true]);
    // The owner, of Mimino's 50 SP back: it "is really a discount on her own skill rather than producing SP for the team";
    // and of the controlled operator's: "credited equally to the whole team".
    const { sp, spCredits, funded } = contribution as ContributionReport;
    const mimino = operatorId(data, "Mimino");
    expect([sp.skills, spCredits, funded > 0]).toEqual([[], [], true]);
    expect(sp.refunds.filter((x) => x.operator === mimino).map((x) => x.source)).toEqual(["battle"]);
    expect(sp.refunds.reduce((all, x) => all + x.sp, 0) % 50).toBe(0);
    expect(Object.keys(sp.attacks)).toEqual([scenario.controlled]);
  });

  it("knows what each operator's attacks would give as the controlled one", () => {
    const { data, scenario } = example(endmin);
    const rates = controlledAttackSp(data, { ...scenario, durationFrames: 900 });
    expect(Object.keys(rates)).toEqual(scenario.team.map((x) => x.operator));
    expect(Object.values(rates).every((x) => x > 2 && x < 20)).toBe(true);
  });

  it("the owner's gear variant (the Endministrator team page's contribution table) is that team's scenario but for the gear", () => {
    const [plain, owner] = ["", "-owner-gear"].map((which) => readScenario(join(ROOT, "examples", `${endmin}${which}.scenario.json`))) as [TimelineScenario, TimelineScenario];
    const builds = (of: TimelineScenario) => of.team.map(({ gear: _gear, ...build }) => build);
    expect(builds(owner)).toEqual(builds(plain));
    expect({ ...owner, team: [], description: "" }).toEqual({ ...plain, team: [], description: "" });
    expect(owner.team.map((x) => x.gear.map((piece) => piece.id))).not.toEqual(plain.team.map((x) => x.gear.map((piece) => piece.id)));
  });
});
