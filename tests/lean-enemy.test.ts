// What a hit does to the enemy on the lean core (packages/lean/core/src/landing.rs, afflict.rs, status_damage.rs), one
// made-up kit a rule, as tests/lean-rules.test.ts has them: the engine plays every fight beside it and must agree.
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import { Attr, type ArtsElement, type KitApplication, type KitBuff, type KitHit, type KitTrigger, type ValueExpr } from "@efsim/engine";
import { builtCore } from "@efsim/lean";
import { playBoth } from "../scripts/lean-kits.ts";
import { gives, hitOf, inflict, onCast, play, raises, strike, when, type Act, type EndState, type Kit, type Landed } from "./helpers/lean-rules.ts";

builtCore("checked");

const applies = (...what: KitApplication[]): Act => ({ kind: "battle", hits: [{ applies: what }] });
/** An ultimate that stops everyone else for so many frames. */
const stops = (frames: number): Act => ({ kind: "ultimate", hits: [], timing: { slowdowns: [{ from: 0, scales: new Array<number>(frames).fill(0) }] as never } });
const vulnerable: KitApplication = { kind: "vulnerable" };
const isVulnerable = { enemyVulnerable: 1 } as const;
/** What landed, without its damage. */
const names = (landed: readonly Landed[]) => landed.map(([frame, what]) => `${frame} ${what}`);
const REACTIONS = ["combustion", "electrification", "solidification", "corrosion"] as const;
const presses = (...skills: string[]) => skills.map((skill, i) => [i * 40, `a.${skill}`] as const);
const played = (kit: Kit, ...skills: string[]) => play({ a: kit }, presses(...skills), { durationFrames: 40 * skills.length });
const reactions = ({ statuses }: EndState) => statuses.reactions.map((x) => x?.level ?? 0);

describe("a hit under a condition", () => {
  it("lands only where its condition holds before anything it does, and the skill's SP comes without it", () => {
    const hits = [{ if: isVulnerable, applies: [vulnerable] }, { at: 9, applies: [vulnerable] }];
    const after = (atb: number) => played({ skills: { cracks: { kind: "battle", values: { atb }, hits } } }, "cracks", "cracks");
    expect(names(after(20).landed)).toEqual(["9 a.cracks 2", "45 a.cracks 1", "49 a.cracks 2"]);
    expect(after(20).state.sp.amount - after(0).state.sp.amount).toBeCloseTo(40, -1);
  });

  // Ardelia's ram: the first of the two makes the enemy Vulnerable, which the other asks for.
  const ram = (at: number): Partial<KitHit>[] => [
    { if: { not: isVulnerable }, branch: "ram", applies: [vulnerable] },
    { if: isVulnerable, branch: "ram", scale: [], scaleValue: 3 },
  ].map((hit) => ({ ...hit, frames: [at] }));

  it("lands one hit of a branch, whatever that one makes of the others' conditions", () => {
    const { landed } = played({ skills: { ram: { kind: "battle", hits: ram(5) } } }, "ram", "ram");
    expect(landed).toEqual([[5, "a.ram 1", 1], [45, "a.ram 2", 3]]);
  });

  it("skips and waits for a branch as for one hit", () => {
    const jumped: Act = { kind: "battle", hits: [...ram(15), { at: 25 }], timing: { jumps: [{ at: 10, to: 20, conditional: false }] } };
    expect(names(played({ skills: { jumped } }, "jumped").landed)).toEqual(["15 a.jumped 3"]);
    const cut = { skills: { late: { kind: "battle", hits: ram(20) } as Act, call: { kind: "combo", hits: [] } as Act } };
    expect(play({ a: cut }, [[0, "a.late"], [10, "a.call"]]).landed).toEqual([]);
  });

  it("only staggers with a hit that is nothing else, which no trigger hears", () => {
    const triggers = [when("more", { event: "hit", kinds: ["battle"] }, { kind: "hits", hits: [hitOf("more", { damageType: "combo" })] }, { skill: "a.strike" })];
    const { landed, state } = played({ skills: { strike, push: { kind: "battle", hits: [{ poiseOnly: true, poise: 30 }] } }, triggers }, "push", "strike");
    expect(names(landed)).toEqual(["45 a.strike 1", "50 a.strike more"]);
    expect(state.stagger.bar).toBeLessThan(played({ skills: { strike } }, "strike", "strike").state.stagger.bar);
  });
});

describe("a hit that needs a Link", () => {
  it("lands where its cast took one", () => {
    const link: KitBuff = { ...raises("own", 0), link: true, modifiers: [] };
    const linked: Act = { kind: "ultimate", hits: [{ at: 25, if: { castLink: {} } }] };
    const kit = { skills: { strike, linked }, buffs: [link], triggers: [when("own", onCast("battle"), gives("own"))] };
    expect(names(played(kit, "strike", "linked").landed)).toEqual(["5 a.strike 1", "65 a.linked 1"]);
    expect(names(played(kit, "linked", "strike").landed)).toEqual(["45 a.strike 1"]);
  });
});

describe("what a hit gives after its damage", () => {
  it("raises only the next hit by it", () => {
    const hits = [{ buffs: [{ buff: "own" }] }, { at: 9 }];
    expect(played({ skills: { strike: { kind: "battle", hits } }, buffs: [raises("own", 0.5)] }, "strike").landed).toEqual([[5, "a.strike 1", 1], [9, "a.strike 2", 1.5]]);
  });

  it("gives a buff under a condition, which sees what the hit applied", () => {
    const giving = (beforeDamage: boolean) => {
      const hits = [{ buffs: [{ buff: "own", if: isVulnerable, beforeDamage }] }, { at: 9, applies: [vulnerable], buffs: [{ buff: "own", if: isVulnerable, beforeDamage }] }, { at: 12 }];
      return played({ skills: { strike: { kind: "battle", hits } }, buffs: [raises("own", 0.5)] }, "strike").landed.map(([, , damage]) => damage);
    };
    expect([giving(true), giving(false)]).toEqual([[1, 1.5, 1.5], [1, 1, 1.5]]);
  });

  it("is multiplied by one more number where it used up an infliction, which is known only then", () => {
    const takes: Act = { kind: "battle", hits: [{ extraScale: [{ value: 2, if: { consumedAtLeast: 2 } }], applies: [{ kind: "consumeInfliction" }] }] };
    const after = (stacks: number) => played({ skills: { fire: applies(inflict("fire", stacks)), takes } }, "fire", "takes").landed.at(-1)?.[2];
    expect([after(1), after(2)]).toEqual([1, 2]);
  });

  it("is multiplied by one more number where something held before the hit did anything", () => {
    const burns = (scaleValue: number): Act => ({ kind: "battle", hits: [{ scaleValue, extraScale: [{ value: 2, if: { enemyStatus: "combustion" } }], applies: [{ kind: "forcedReaction", status: "combustion" }] }] });
    const twice = (scaleValue: number) => played({ skills: { burns: burns(scaleValue) } }, "burns", "burns").landed.filter(([, what]) => what === "a.burns 1").map(([, , damage]) => damage);
    expect([twice(1), twice(3)]).toEqual([[1, 2], [3, 6]]);
  });

  it("is as strong as a buff has layers", () => {
    const counts: Act = { kind: "battle", hits: [{ scaleValue: { sum: [1, { buffLayers: "own" }] }, buffs: [{ buff: "own" }] }] };
    expect(played({ skills: { counts }, buffs: [raises("own", 0, { duration: 9, maxStacks: 2 })] }, "counts", "counts", "counts").landed.map(([, , damage]) => damage)).toEqual([1, 2, 3]);
  });

  it("has the multiplier the fight says before the hit applies anything, or a trigger on that acts", () => {
    const count: KitTrigger = when("count", { event: "inflictionApplied" }, { kind: "gain", gains: [{ stack: "own", amount: 1 }] }, { beforeDamage: true });
    const reads = (value: ValueExpr): Act => ({ kind: "battle", hits: [{ scaleValue: { sum: [1, value] }, applies: [inflict("fire")] }] });
    const after = (value: ValueExpr) => played({ skills: { reads: reads(value) }, stacks: [{ id: "own", label: "own", max: 9 }], triggers: [count] }, "reads", "reads").landed.filter(([, what]) => what === "a.reads 1").map(([, , damage]) => damage);
    expect([after({ enemyInflictionStacks: "fire" }), after({ stackCount: "own" })]).toEqual([[1, 2], [1, 2]]);
  });

  it("uses an infliction up after the damage it raised, and before the buff that asks for it", () => {
    const hits = [{ extraScale: [{ value: 2, if: { enemyInfliction: "fire" } }], applies: [{ kind: "consumeInfliction", afterDamage: true }], buffs: [{ buff: "own", if: { consumedAtLeast: 1 } }] }, { at: 9 }] as const;
    const { landed, state } = played({ skills: { fire: applies(inflict("fire")), take: { kind: "battle", hits } }, buffs: [raises("own", 0.5)] }, "fire", "take");
    expect(landed.slice(1).map(([, , damage]) => damage)).toEqual([2, 1.5]);
    expect(state.statuses.infliction).toBeNull();
  });
});

describe("damage on a Staggered enemy", () => {
  it("is raised by what the panel has against one, a status's too, and adds to the damage bonus", () => {
    const heavy: Act = { kind: "battle", hits: [{ poise: 9999 }] };
    const kit = (more: number): Kit => ({ skills: { heavy, strike, fire: applies(inflict("fire")), cryst: applies(inflict("cryst")) }, buffs: [raises("own", 0.5)], triggers: [when("own", { event: "cast", skills: ["a.strike"] }, gives("own"))], panel: { [Attr.DamageToBrokenUnitIncrease]: more } });
    const after = (more: number) => played(kit(more), "heavy", "strike", "fire", "cryst").landed.map(([, , damage]) => damage);
    const [plain, raised] = [after(0), after(0.5)];
    expect(plain.slice(0, 2)).toEqual([1, 1.95]);
    expect(raised.slice(0, 2)).toEqual([1, 2.6]);
    expect((raised.at(-1) as number) / (plain.at(-1) as number)).toBeCloseTo(1.5, 3);
  });
});

describe("a reaction made without an infliction", () => {
  const burns = (more: Partial<Extract<KitApplication, { kind: "forcedReaction" }>> = {}): KitApplication => ({ kind: "forcedReaction", status: "combustion", ...more });

  it("deals no damage of its own, leaves the infliction there, and ticks at its level", () => {
    const { landed, state } = play({ a: { skills: { burn: applies(inflict("cryst"), burns({ level: 2 })) } } }, [[0, "a.burn"]], { durationFrames: 70 });
    expect(names(landed)).toEqual(["5 a.burn 1", "35 a combustionTick fire", "65 a combustionTick fire"]);
    expect(state.statuses.infliction).toMatchObject({ element: "cryst", stacks: 1 });
    expect(reactions(state)).toEqual([2, 0, 0, 0]);
  });

  it("lasts as long and burns as strongly as its skill says", () => {
    const tick = (more: Parameters<typeof burns>[0], values = {}) => play({ a: { skills: { burn: { ...applies(burns(more)), values } } } }, [[0, "a.burn"]], { durationFrames: 70 });
    const [plain, own] = [tick({}), tick({ durationKey: "long", scaleKey: "strong", extraSeconds: 2 }, { long: 7, strong: 1.5 })];
    expect((own.landed[1]?.[2] as number) / (plain.landed[1]?.[2] as number)).toBeCloseTo(1.5, 3);
    expect([plain, own].map(({ state }) => state.statuses.reactions[0]?.ends)).toEqual([5 + 300, 5 + 270]);
  });

  it("has the level of what the hit used up, and none of level 0", () => {
    const takes = applies({ kind: "consumeInfliction", afterDamage: true }, burns({ level: { consumed: true }, afterDamage: true }));
    expect(reactions(played({ skills: { fire: applies(inflict("fire", 3)), takes } }, "fire", "takes").state)).toEqual([3, 0, 0, 0]);
    expect(reactions(played({ skills: { takes } }, "takes").state)).toEqual([0, 0, 0, 0]);
  });

  it("is a reaction for a trigger, of no element met", () => {
    const heard = (status: typeof REACTIONS[number]) => {
      const kit = { skills: { force: applies({ kind: "forcedReaction", status }) }, buffs: [raises("own", 0.5)], triggers: [when("own", { event: "reaction", statuses: [status] }, gives("own"))] };
      return played(kit, "force").state.buffs.active.length;
    };
    expect(REACTIONS.map(heard)).toEqual([1, 1, 1, 1]);
  });
});

describe("Electrification", () => {
  const skills = { fire: applies(inflict("fire", 2)), pulse: applies(inflict("pulse")), strike, arts: { kind: "battle", hits: [{ element: "natural" }] } } as const;
  const last = ({ landed }: ReturnType<typeof played>) => landed.at(-1)?.[2] as number;
  const after = (before: readonly string[], skill: string, kit: Kit = {}) => last(played({ skills, ...kit }, ...before, skill)) / last(played({ skills, ...kit }, skill));

  it("raises the damage of every Arts hit by its level, and no Physical one", () => {
    expect(after(["fire", "pulse"], "arts")).toBeCloseTo(1.16, 3);
    expect(after(["fire", "pulse"], "strike")).toBeCloseTo(1, 3);
  });

  it("does more with its operator's Arts Intensity as it is made", () => {
    expect(after(["fire", "pulse"], "arts", { panel: { [Attr.PhysicalAndSpellInflictionEnhance]: 100 } })).toBeCloseTo(1 + 0.16 * 1.5, 3);
  });

  it("raises its own damage only by the one before", () => {
    const own = ({ landed }: ReturnType<typeof played>) => landed.filter(([, what]) => what === "a reaction pulse").map(([, , damage]) => damage);
    const [first, second] = own(played({ skills }, "fire", "pulse", "fire", "pulse"));
    expect((second as number) / (first as number)).toBeCloseTo(1.16, 3);
  });
});

describe("a reaction's own damage", () => {
  const skills = { cryst: applies(inflict("cryst")), pulse: applies(inflict("pulse")) };
  const own = (kit: Kit) => played({ skills, ...kit }, "cryst", "pulse").landed.find(([, what]) => what === "a reaction pulse")?.[2] as number;
  const raisedBy = (on: KitTrigger["on"]) => own({ buffs: [raises("own", 0.5)], triggers: [when("own", on, gives("own"), { beforeDamage: true })] }) / own({});

  it("is raised by what a trigger gives on the infliction that made it, and not on the reaction", () => {
    expect(raisedBy({ event: "inflictionApplied", reactions: true, elements: ["pulse"] })).toBeCloseTo(1.5, 3);
    expect(raisedBy({ event: "reaction" })).toBeCloseTo(1, 3);
  });

  it("isn't raised by a bonus against an enemy with that reaction", () => {
    const bonus = raises("own", 0.5, { modifiers: [{ zone: "damageBonus", value: 0.5, if: { enemyStatus: "electrification" } }] });
    const against = { buffs: [bonus], triggers: [when("own", onCast("battle"), gives("own"))] };
    expect(own(against) / own({})).toBeCloseTo(1, 3);
  });
});

describe("Corrosion", () => {
  const skills = { cryst: applies(inflict("cryst")), more: applies(inflict("cryst", 4)), natural: applies(inflict("natural")), strike };
  /** What a strike does so many frames after a Corrosion of level 1, against one without. */
  const taken = (frames: number, kit: Kit = {}, before: readonly (readonly [number, string])[] = [[0, "a.cryst"], [40, "a.natural"]]) => {
    const all = { skills, ...kit };
    const { landed } = play({ a: all }, [...before, [40 + frames, "a.strike"]], { durationFrames: 40 + frames + 10 });
    return Number(((landed.at(-1)?.[2] as number) - 1).toFixed(4));
  };

  it("takes resistance from every hit, more with each full second, up to a limit", () => {
    expect([29, 30, 60, 330, 449].map((frames) => taken(frames))).toEqual([0.036, 0.0444, 0.0528, 0.12, 0.12]);
  });

  it("goes on from what the one before had taken, though that is more than its own limit", () => {
    const again = [[0, "a.more"], [40, "a.natural"], [380, "a.cryst"], [400, "a.natural"]] as const;
    expect(taken(390, {}, again)).toBeCloseTo(0.24, 3);
  });

  it("stands at what it had reached while a stop holds the enemy, and goes on after it", () => {
    const stop: Act = { kind: "ultimate", hits: [], timing: { slowdowns: [{ from: 0, scales: new Array<number>(40).fill(0) }] as never } };
    const during = (frames: number) => taken(frames, { skills: { ...skills, stop } }, [[0, "a.cryst"], [40, "a.natural"], [80, "a.stop"]]);
    expect([60, 90, 110].map(during)).toEqual([0.0444, 0.0444, 0.0528]);
  });

  const priority = -593023102;
  const slows: Act = { kind: "combo", hits: [], timing: { slowdowns: [{ from: 0, scales: new Array<number>(40).fill(0.5), priority }] } };
  const resets: Act = { kind: "combo", hits: [], timing: { resets: [{ at: 9, priority }] } };

  it("grows at its own second where a reset ends a slow-down, and by so much sooner after it", () => {
    // Its first second, at 75, comes at 95; the slow-down from 74 ends at 98 instead of 114, so the next one at 117.
    const at = (frames: number) => taken(frames, { skills: { ...skills, slows, resets } }, [[0, "a.cryst"], [40, "a.natural"], [74, "a.slows"], [89, "a.resets"]]);
    expect([71, 72].map(at)).toEqual([0.0444, 0.0528]);
  });

  it("has not grown before that second, though the cast says beforehand that the reset comes", () => {
    // The engine counts it as older from the press on ("Changes on their way", docs/design/lean-core.md).
    const strikeAt94 = (...more: [number, string][]) => {
      const { report } = playBoth({ a: { skills: { ...skills, slows, resets } } }, [[0, "a.cryst"], [40, "a.natural"], [73, "a.slows"], ...more, [89, "a.strike"]]);
      return report.statistics.record?.landings.at(-1)?.damage;
    };
    expect(strikeAt94([88, "a.resets"])).toBeCloseTo(strikeAt94() as number, 6);
  });

  it("lasts longer and takes more by its operator's own", () => {
    const statusTweaks = [{ status: "corrosion", extraSeconds: 5, capScale: 1.5 }] as const;
    expect([taken(560), taken(560, { statusTweaks })]).toEqual([0, 0.18]);
  });
});

describe("a reaction used up", () => {
  const ends = (...statuses: ("combustion" | "solidification")[]): KitApplication => ({ kind: "consumeStatus", afterDamage: true, ...(statuses.length > 0 ? { statuses } : {}) });
  const skills = { fire: applies(inflict("fire", 2)), cryst: applies(inflict("cryst")), other: applies(ends("combustion")), any: applies(ends()), strike };

  it("ends where it runs, and a trigger hears its level", () => {
    const buffs = [raises("own", 0, { modifiers: [{ zone: "damageBonus", value: { product: [0.25, { eventCount: true }] } }] })];
    const triggers = [when("own", { event: "statusConsumed", statuses: ["solidification"] }, gives("own"))];
    const after = (skill: string) => played({ skills, buffs, triggers }, "fire", "cryst", skill, "strike");
    expect([after("other"), after("any")].map(({ state }) => reactions(state))).toEqual([[0, 0, 2, 0], [0, 0, 0, 0]]);
    expect([after("other"), after("any")].map(({ landed }) => landed.at(-1)?.[2])).toEqual([1, 1.5]);
  });
});

describe("a physical status", () => {
  type Physical = Extract<KitApplication, { kind: "physicalStatus" }>;
  const puts = (status: Physical["status"], more: Partial<Physical> = {}): KitApplication => ({ kind: "physicalStatus", status, ...more });
  const solid = { fire: applies(inflict("fire")), cryst: applies(inflict("cryst")) };
  const skills = { crack: applies(vulnerable), cracks: applies({ kind: "vulnerable", stacks: 3 }), crush: applies(puts("crush")), knock: applies(puts("knockdown", { forced: true })), breach: applies(puts("breach")), strike, ...solid };
  const own = ({ landed }: ReturnType<typeof played>, what: string) => landed.filter((x) => x[1] === what).map(([, , damage]) => damage);

  it("only makes an enemy Vulnerable who isn't, but a forced Knock Down knocks them down too", () => {
    const [crush, knock] = [played({ skills }, "crush"), played({ skills }, "knock")];
    expect([crush, knock].map(({ landed }) => names(landed))).toEqual([["5 a.crush 1"], ["5 a knockdown physical", "5 a.knock 1"]]);
    expect([crush, knock].map(({ state }) => state.statuses.vulnerable?.stacks)).toEqual([1, 1]);
  });

  it("adds a stack of Vulnerable, or as a Crush or Breach uses up all for its damage", () => {
    const after = (cracks: "crack" | "cracks", skill: string) => played({ skills }, cracks, skill);
    expect(["knock", "crush", "breach"].map((skill) => after("cracks", skill).state.statuses.vulnerable?.stacks)).toEqual([4, undefined, undefined]);
    const more = (skill: string, what: string) => (own(after("cracks", skill), what)[0] as number) / (own(after("crack", skill), what)[0] as number);
    expect([more("knock", "a knockdown physical"), more("crush", "a crush physical"), more("breach", "a breach physical")].map((x) => Number(x.toFixed(2)))).toEqual([1, 2, 2]);
  });

  it("deals more damage by a number of its skill", () => {
    const ground: Act = { ...applies(puts("crush", { multiplierKey: "more" })), values: { more: 1.5 } };
    const [plain, more] = [played({ skills }, "crack", "crush"), played({ skills: { ...skills, crush: ground } }, "crack", "crush")].map((x) => own(x, "a crush physical")[0] as number);
    expect((more as number) / (plain as number)).toBeCloseTo(1.5, 3);
  });

  it("raises Physical damage as a Breach, by its level and for so long, and not its own", () => {
    const arts: Act = { kind: "battle", hits: [{ element: "natural" }] };
    const after = (...before: string[]) => (skill: string) => (played({ skills: { ...skills, arts } }, ...before, skill).landed.at(-1)?.[2] as number) / (played({ skills: { ...skills, arts } }, skill).landed.at(-1)?.[2] as number);
    expect(["strike", "arts"].map(after("cracks", "breach")).map((x) => Number(x.toFixed(3)))).toEqual([1.2, 1]);
    const { landed, state } = played({ skills }, "crack", "breach", "crack", "breach");
    const [first, again] = own({ landed, state }, "a breach physical");
    expect(first).toBe(again);
    expect([state, played({ skills }, "cracks", "breach").state].map(({ statuses }) => statuses.breach?.ends)).toEqual([125 + 360, 45 + 720]);
  });

  it("lasts longer as a Breach by the stops that hold the enemy", () => {
    const { state } = played({ skills: { ...skills, stop: stops(20) } }, "cracks", "breach", "stop");
    expect(state.statuses.breach?.ends).toBe(45 + 720 + 20);
  });

  it("breaches with the Arts Intensity a trigger on it gives before the damage", () => {
    const triggers = [when("own", { event: "physicalStatus" }, gives("own"), { beforeDamage: true })];
    const more = (value: number) => played({ skills, buffs: [raises("own", 0, { modifiers: [{ zone: "artsIntensity", value }] })], triggers }, "crack", "breach").landed.find(([, what]) => what === "a.breach 1")?.[2];
    expect([more(0), more(100)]).toEqual([1.12, 1.18]);
  });

  it("lands before the hit that brings it, and what it sets off raises that hit; a Breach after it", () => {
    const triggers = [when("own", { event: "physicalStatus" }, gives("own"))];
    const { landed } = played({ skills, buffs: [raises("own", 0.5)], triggers }, "crack", "crush", "strike", "crack", "breach");
    expect(names(landed)).toEqual(["5 a.crack 1", "45 a crush physical", "45 a.crush 1", "85 a.strike 1", "125 a.crack 1", "165 a.breach 1", "165 a breach physical"]);
    expect(landed.map(([, , damage]) => damage).filter((_, i) => i === 2 || i === 5)).toEqual([1.5, 1.12]);
    expect(played({ skills, buffs: [raises("own", 0.5)], triggers }, "knock").landed.at(-1)).toEqual([5, "a.knock 1", 1.5]);
  });

  it("lands as it was before the Shatter it makes, which raises the hit", () => {
    const last = (buff: KitBuff, trigger: KitTrigger) => played({ skills, buffs: [buff], triggers: [trigger] }, "fire", "cryst", "knock").landed.slice(-3);
    /** How much a buff of the damage bonus raises each. */
    const raised = (more: Partial<KitBuff["modifiers"][number]>, trigger: KitTrigger) => {
      const [without, all] = [0, 0.5].map((value) => last(raises("own", 0, { duration: 9, modifiers: [{ zone: "damageBonus", value, ...more }] }), trigger));
      return without?.map(([, what, damage], i) => `${what} ×${((all?.[i]?.[2] as number) / damage).toFixed(2)}`);
    };
    expect(raised({}, when("own", { event: "shatter" }, gives("own"), { beforeDamage: true }))).toEqual(["a knockdown physical ×1.00", "a.knock 1 ×1.50", "a shatter physical ×1.50"]);
    expect(raised({ if: { enemyStatus: "solidification" } }, when("own", onCast("battle"), gives("own")))).toEqual(["a knockdown physical ×1.50", "a.knock 1 ×1.00", "a shatter physical ×1.00"]);
  });

  it("is a condition as a Breach", () => {
    const after: Act = { kind: "battle", hits: [{ if: { enemyPhysical: "breach" } }] };
    expect([["crack", "breach"], ["crack", "crush"]].map((before) => played({ skills: { ...skills, after } }, ...before, "after").landed.at(-1)?.[1])).toEqual(["a.after 1", "a.crush 1"]);
  });
});

describe("a hit whose damage is computed in its own way", () => {
  /** What each of a skill's hits deals, with a buff on (or one of no value). */
  const dealt = (hits: readonly Partial<KitHit>[], modifier: KitBuff["modifiers"][number], values = {}): number[] => {
    const own = raises("own", 0, { modifiers: [modifier] });
    const cast: Act = { kind: "battle", values, hits: hits.map((hit, i) => ({ at: 5 + i, ...hit })) };
    return played({ skills: { cast }, buffs: [own], triggers: [when("own", onCast("battle"), gives("own"))] }, "cast").landed.map(([, , damage]) => damage);
  };
  const none = { zone: "damageBonus", value: 0 } as const;

  it("has bonuses of its own, one as a multiplier", () => {
    const hits = [{}, { bonuses: [{ zone: "damageBonus", key: "more" }] }, { bonuses: [{ zone: "multiplicative", key: "more" }] }] as const;
    expect(dealt(hits, none, { more: 0.5 })).toEqual([1, 1.5, 1.5]);
    expect(dealt(hits, { zone: "damageBonus", value: 0.5 }, { more: 0.5 })).toEqual([1.5, 2, 2.25]);
  });

  it("multiplies an attribute that buffs raise, a share of it also of what the others give", () => {
    const def = (id: string, value: number, percent = false) => raises(id, 0, { modifiers: [{ attr: Attr.Def, value, percent }] });
    const [more, half] = [def("points", 100), def("share", 0.5, true)];
    const [plain, points, share, both] = [[], [more], [half], [half, more]].map((buffs) => {
      const triggers = buffs.map(({ id }) => when(id, onCast("battle"), gives(id)));
      return played({ panel: { [Attr.Def]: 200 }, skills: { strike: { kind: "battle", hits: [{ base: { attr: Attr.Def } }] } }, buffs, triggers }, "strike").landed[0]?.[2];
    }) as [number, number, number, number];
    expect(points).toBeGreaterThan(plain);
    expect(share / plain).toBeCloseTo(1.5, 3);
    expect(both / points).toBeCloseTo(1.5, 3);
  });

  it("multiplies an attribute that a buff alone in its stack group raises, once however often it is given", () => {
    const raised = (id: string, instances = 1): KitBuff => ({ ...raises(id, 0, { modifiers: [{ attr: Attr.Def, value: 0.5, percent: true }] }), stackGroup: "group", instances, priority: { from: "kit", value: 1 } });
    const strikes: Act = { kind: "battle", hits: [{ base: { attr: Attr.Def } }, { at: 10, base: { attr: Attr.Def } }] };
    const dealt = (buffs: readonly KitBuff[]) => {
      const triggers = buffs.flatMap(({ id }) => [when(id, onCast("battle"), gives(id)), when(`${id} again`, { event: "hit" }, gives(id))]);
      return played({ panel: { [Attr.Def]: 200 }, skills: { strikes }, buffs, triggers }, "strikes").landed.map(([, , damage]) => damage);
    };
    const [[plain], [once, again]] = [dealt([]), dealt([raised("alone")])] as [[number], [number, number]];
    expect(once / plain).toBeCloseTo(1.5, 3);
    expect(again).toBe(once);
    const several = /several buffs on an attribute \w+ uses, of which only the strongest counts isn't supported/;
    expect(() => dealt([raised("one"), raised("other")])).toThrow(several);
    expect(() => dealt([raised("twice", 2)])).toThrow(several);
  });

  it("multiplies another base than the ATK, which no share of ATK raises", () => {
    const [plain, based] = dealt([{}, { base: 1000 }], none) as [number, number];
    const [morePlain, moreBased] = dealt([{}, { base: 1000 }], { zone: "atk", value: 0.5 }) as [number, number];
    expect([morePlain > plain, moreBased === based, based !== plain]).toEqual([true, true, true]);
  });

  it("makes more of every Susceptibility", () => {
    const scaled = { zoneScale: [{ zone: "susceptibility", value: 2 }] } as const;
    expect(dealt([{}, scaled], { zone: "susceptibility", value: 0.25 })).toEqual([1.25, 1.5]);
  });

  it("is a burst's or a Crush's, by Arts Intensity and not as a skill's, and a burst is one for a trigger", () => {
    const hits = [{}, { reaction: { kind: "burst", element: "natural" } }, { status: "crush" }] as const;
    const ratio = (modifier: KitBuff["modifiers"][number]) => dealt(hits, modifier).map((damage, i) => Number((damage / (dealt(hits, none)[i] as number)).toFixed(3)));
    expect(ratio({ zone: "artsIntensity", value: 100 })).toEqual([1, 2, 2]);
    expect(ratio({ zone: "damageBonus", value: 0.5, skillType: "battle" })).toEqual([1.5, 1, 1]);
    expect(ratio({ zone: "damageBonus", value: 0.5, onlyKinds: ["burst"] })).toEqual([1, 1.5, 1]);
    const skills = { bursts: { kind: "battle", hits: [hits[1]] }, strike } as const;
    const triggers = [when("own", { event: "burst" }, gives("own"))];
    expect(played({ skills, buffs: [raises("own", 0.5)], triggers }, "bursts", "strike").landed.at(-1)?.[2]).toBe(1.5);
  });

  it("is as strong as there are stacks of an infliction", () => {
    const counts: Act = { kind: "battle", hits: [{ scaleValue: { enemyInflictionStacks: "fire" } }] };
    expect(["fire", "cryst"].map((element) => played({ skills: { arts: applies(inflict(element as "fire", 3)), counts } }, "arts", "counts").landed.at(-1)?.[2])).toEqual([3, 0]);
  });
});

describe("an infliction", () => {
  it("bursts on its own element and makes its own reaction of any other, each heard as what it is", () => {
    const elements = ["fire", "pulse", "cryst", "natural"] as const;
    const heard = (id: string, event: "inflictionApplied" | "burst" | "reaction") => when(id, { event }, { kind: "hits", hits: [hitOf(id)] }, { skill: "a.second" });
    const after = (first: (typeof elements)[number], second: (typeof elements)[number]) => {
      const kit = { skills: { first: applies(inflict(first)), second: applies(inflict(second)) }, triggers: [heard("inflicted", "inflictionApplied"), heard("bursts", "burst"), heard("reacts", "reaction")] };
      const { landed, state } = play({ a: kit }, presses("first", "second"), { durationFrames: 120 });
      return [...landed.filter(([frame, what]) => frame >= 40 && what !== "a.second 1").map(([, what]) => what).sort(), state.statuses.infliction?.stacks];
    };
    for (const first of elements) {
      for (const second of elements) {
        const ticks = second === "fire" && first !== "fire" ? new Array<string>(2).fill("a combustionTick fire") : [];
        const made = first === second ? [`a burst ${second}`, "a.second bursts", "a.second inflicted", 2] : [...ticks, `a reaction ${second}`, "a.second reacts", undefined];
        expect(after(first, second)).toEqual(made);
      }
    }
  });

  it("tells of its burst as it is applied, before the damage", () => {
    const begins = when("own", { event: "burst", applied: true }, { kind: "hits", hits: [hitOf("begins", { frames: [0] })] }, { skill: "a.arts" });
    const after = (element: ArtsElement) => names(played({ skills: { arts: applies(inflict(element)) }, triggers: [begins] }, "arts", "arts").landed).slice(2);
    for (const element of ["fire", "pulse", "cryst", "natural"] as const) expect(after(element)).toEqual(["45 a.arts begins", `75 a burst ${element}`]);
  });

  it("bursts by force without one there, and leaves another's alone", () => {
    const { landed, state } = played({ skills: { cryst: applies(inflict("cryst")), burst: applies({ kind: "forcedBurst", element: "natural" }) } }, "cryst", "burst");
    expect(names(landed).slice(1)).toEqual(["45 a.burst 1", "75 a burst natural"]);
    expect(state.statuses.infliction).toMatchObject({ element: "cryst", stacks: 1 });
  });

  it("is used up as far as a value of the fight says", () => {
    const takes = applies({ kind: "consumeInfliction", stacks: { enemyVulnerableStacks: true } });
    const skills = { fire: applies(inflict("fire", 3)), cracks: applies(vulnerable), takes };
    expect(played({ skills }, "fire", "cracks", "cracks", "takes").state.statuses.infliction).toMatchObject({ element: "fire", stacks: 1 });
  });

  it("is used up in part, and the rest lasts as long as before", () => {
    const takes: Act = applies({ kind: "consumeInfliction", stacks: 2 });
    const strong: Act = { kind: "battle", hits: [{ scaleValue: { consumed: true }, applies: [{ kind: "consumeInfliction", stacks: 2 }] }] };
    const [before, after] = ["strike", "takes"].map((then) => played({ skills: { fire: applies(inflict("fire", 3)), takes, strike } }, "fire", then).state.statuses.infliction);
    expect(after).toEqual({ ...before, stacks: 1 });
    expect(played({ skills: { fire: applies(inflict("fire", 3)), strong } }, "fire", "strong", "strong").landed.slice(1).map(([, , damage]) => damage)).toEqual([2, 1]);
  });

  it("has as many stacks as a value of the fight says", () => {
    const again = applies({ kind: "consumeInfliction", elements: ["cryst"] }, { kind: "infliction", element: "fire", stacks: { consumed: true } });
    expect(played({ skills: { cryst: applies(inflict("cryst", 3)), again } }, "cryst", "again").state.statuses.infliction).toMatchObject({ element: "fire", stacks: 3 });
  });

  it("gets one more stack of whichever is there, and none without", () => {
    const more = applies({ kind: "infliction", element: "enemy" });
    const after = (...before: string[]) => played({ skills: { cryst: applies(inflict("cryst")), more } }, ...before, "more").state.statuses.infliction;
    expect([after("cryst")?.stacks, after()]).toEqual([2, null]);
  });
});

describe("a combo that repeats what opened its window", () => {
  const repeats: Act = { kind: "combo", cooldown: 5, hits: [{ applies: [{ kind: "infliction", element: "event" }, { kind: "physicalStatus", status: "event" }] }] };
  const lights = [when("arts", { event: "inflictionApplied", reactions: true }, { kind: "openCombo" }), when("physical", { event: "physicalStatus" }, { kind: "openCombo" })];
  const skills = { fire: applies(inflict("fire")), cryst: applies(inflict("cryst")), crack: applies(vulnerable), crush: applies({ kind: "physicalStatus", status: "crush" }), repeats };
  const after = (combo: number, ...before: string[]) => play({ a: { skills, triggers: lights } }, [...presses(...before), [combo, "a.repeats"]], { durationFrames: combo + 10 }).state.statuses;

  it("applies the infliction again", () => {
    expect(after(30, "fire").infliction).toMatchObject({ element: "fire", stacks: 2 });
  });

  it("applies a reaction's own element, or at the reaction's moment the one it used up", () => {
    expect([55, 56].map((combo) => after(combo, "fire", "cryst").infliction?.element)).toEqual(["fire", "cryst"]);
  });

  it("applies the physical status again, which needs a Vulnerable enemy as ever", () => {
    expect(after(75, "crack", "crush").vulnerable).toMatchObject({ stacks: 1 });
  });

  it("applies what opened the window, not what a trigger sees between the press and the hit (Arcane's touch)", () => {
    const touch: Act = { kind: "combo", cooldown: 5, hits: [{ at: 20, applies: [{ kind: "infliction", element: "window" }] }] };
    const heatAfter = (between: string) =>
      play({ a: { skills: { fire: skills.fire, touch }, triggers: lights.map((light) => ({ ...light, by: "anyone" as const })) }, b: { skills: { fire: skills.fire, cryst: skills.cryst } } }, [[0, "a.fire"], [30, "a.touch"], [40, between]], { durationFrames: 60 }).state.statuses.infliction;
    expect(heatAfter("b.fire")).toMatchObject({ element: "fire", stacks: 3 });
    expect(heatAfter("b.cryst")).toMatchObject({ element: "fire", stacks: 1 });
  });

  it("repeats what opened a window that ran out before the press", () => {
    expect(after(230, "fire").infliction).toMatchObject({ element: "fire", stacks: 2 });
  });

  it("repeats nothing at a press without an icon", () => {
    const quick: Act = { ...repeats, cooldown: 0 };
    const stacks = (triggers: typeof lights) => play({ a: { skills: { fire: skills.fire, quick }, triggers } }, [[0, "a.fire"], [30, "a.quick"], [70, "a.quick"]], { durationFrames: 90 }).state.statuses.infliction?.stacks;
    // What the first combo repeats lights its operator's icon again, so the second repeats it, too.
    expect([stacks([]), stacks(lights)]).toEqual([1, 3]);
  });
});

describe("using up an infliction", () => {
  it("leaves it alone where there is nothing to use up, or less than that", () => {
    const takes: Act = { kind: "battle", hits: [{ applies: [{ kind: "consumeInfliction", stacks: { stackCount: "own" } }] }] };
    const kit = { skills: { fire: applies(inflict("fire", 2)), takes }, stacks: [{ id: "own", label: "own", max: 9 }], buffs: [raises("own", 0.5)], triggers: [when("own", { event: "inflictionConsumed" }, gives("own"))] };
    const { state } = played(kit, "fire", "takes");
    expect([state.statuses.infliction?.stacks, state.buffs.active.length]).toEqual([2, 0]);
  });

  it("is heard of every element", () => {
    const after = (element: ArtsElement) => {
      const skills = { arts: applies(inflict(element)), takes: applies({ kind: "consumeInfliction" }), strike };
      return played({ skills, buffs: [raises("own", 0.5)], triggers: [when("own", { event: "inflictionConsumed" }, gives("own"))] }, "arts", "takes", "strike").landed.at(-1)?.[2];
    };
    expect((["fire", "pulse", "cryst", "natural"] as const).map(after)).toEqual([1.5, 1.5, 1.5, 1.5]);
  });
});

describe("a reaction's own damage", () => {
  it("has the debuffs its hit gives afterwards, but for Corrosion's", () => {
    const after = (element: "pulse" | "natural", value: number) => {
      const skills = { cryst: applies(inflict("cryst")), makes: { kind: "battle", hits: [{ applies: [inflict(element)], buffs: [{ buff: "own" }] }] } } as const;
      const debuff: KitBuff = { ...raises("own", 0), target: "enemy", modifiers: [{ zone: "damageTaken", value }] };
      return played({ skills, buffs: [debuff] }, "cryst", "makes").landed.at(-1)?.[2] as number;
    };
    const raisedBy = (element: "pulse" | "natural") => after(element, 0.5) / after(element, 0);
    expect([raisedBy("pulse"), raisedBy("natural")].map((x) => Number(x.toFixed(2)))).toEqual([1.5, 1]);
  });
});

describe("what a trigger applies", () => {
  it("does all it does at once, and tells the trigger's later actions what it used up", () => {
    const takes = { kind: "apply", applies: [{ kind: "consumeInfliction" }] } as const;
    const kit: Kit = { skills: { fire: applies(inflict("fire", 2)), strike }, buffs: [raises("own", 0.5)], triggers: [{ id: "take", on: { event: "cast", skills: ["a.strike"] }, by: "self", do: [{ ...gives("own"), if: { consumedAtLeast: 1 } }, takes, { ...gives("own"), if: { consumedAtLeast: 2 } }] }] };
    const { landed, state } = played(kit, "fire", "strike");
    expect(landed.at(-1)).toEqual([45, "a.strike 1", 1.5]);
    expect(state.statuses.infliction).toBeNull();
  });

  it("adds to an infliction by so many stacks", () => {
    const more = when("more", { event: "cast", skills: ["a.strike"] }, { kind: "apply", applies: [inflict("fire", 2)] });
    expect(played({ skills: { fire: applies(inflict("fire")), strike }, triggers: [more] }, "fire", "strike").state.statuses.infliction?.stacks).toBe(3);
  });

  it("deals its statuses' damage, and lets the others hear them", () => {
    const skills = { fire: applies(inflict("fire", 2)), strike } as const;
    const reacts = when("react", { event: "cast", skills: ["a.strike"] }, { kind: "apply", applies: [inflict("cryst")] });
    const heard = when("heard", { event: "reaction" }, gives("own"));
    const { landed } = played({ skills, buffs: [raises("own", 0.5)], triggers: [reacts, heard] }, "fire", "strike");
    expect(names(landed)).toEqual(["5 a.fire 1", "40 a reaction cryst", "45 a.strike 1"]);
    expect(landed.at(-1)?.[2]).toBe(1.5);
  });

  const control = (seconds: number, more: object = {}): KitApplication => ({ kind: "control", status: "slow", seconds, ...more });

  it("puts a control on the enemy, on which a bonus of anybody's kit can depend", () => {
    const bonus = raises("own", 0.5, { modifiers: [{ zone: "damageBonus", value: 0.5, if: { enemyControl: "slow" } }] });
    const kit = { skills: { strike }, buffs: [bonus], triggers: [when("own", onCast("battle"), gives("own"))] };
    const b = { skills: { slows: applies(control(1)) } };
    const after = (frame: number) => play({ a: kit, b }, [[10, "b.slows"], [frame, "a.strike"]]).landed.at(-1)?.[2];
    expect([after(39), after(40)]).toEqual([1.5, 1]);
  });

  it("starts the time of a control on the enemy at once, though a stop runs", () => {
    const bonus = raises("own", 0.5, { duration: 9, modifiers: [{ zone: "damageBonus", value: 0.5, if: { enemyControl: "slow" } }] });
    const stop: Act = { kind: "ultimate", hits: [{ at: 10, applies: [control(1)] }], timing: { slowdowns: [{ from: 0, scales: new Array<number>(20).fill(0) }] as never } };
    const kit = { skills: { strike, stop }, buffs: [bonus], triggers: [when("own", onCast("ultimate"), gives("own"))] };
    const after = (frame: number) => play({ a: kit }, [[0, "a.stop"], [frame, "a.strike"]]).landed.at(-1)?.[2];
    expect([after(34), after(35)]).toEqual([1.5, 1]);
  });

  it("doesn't stop an immune enemy, but holds the debuffs of whoever gives the control, once for controls at once", () => {
    const debuff = raises("weak", 0.5, { target: "enemy", modifiers: [{ zone: "damageTaken", value: 0.5 }] });
    const kit: Kit = { skills: { weakens: applies(inflict("fire")), freezes: applies(control(1, { freezes: true })) }, buffs: [debuff], triggers: [when("weak", { event: "cast", skills: ["a.weakens", "b.weakens"] }, gives("weak"))] };
    const ends = (controlImmune: boolean) => {
      const { state } = play({ a: kit, b: kit }, [[0, "a.weakens"], [0, "b.weakens"], [10, "a.freezes"], [20, "a.freezes"]], { target: { controlImmune }, durationFrames: 30 });
      return { infliction: state.statuses.infliction?.ends, weak: state.buffs.active.map((x) => x.ends) };
    };
    const [stopped, immune] = [ends(false), ends(true)];
    expect(immune.weak).toEqual([100, 60]);
    expect(stopped.weak).toEqual([100, 100]);
    expect((stopped.infliction as number) - (immune.infliction as number)).toBe(40);
  });

  it("no longer has a control that a trigger ends early", () => {
    const bonus = raises("own", 0.5, { duration: 9, modifiers: [{ zone: "damageBonus", value: 0.5, if: { enemyControl: "slow" } }] });
    const ended = (status: string) => when("ended", { event: "cast", skills: ["a.ends"] }, { kind: "endControl", status });
    const skills = { strike, slows: applies(control(3)), ends: { kind: "ultimate", hits: [] } } as const;
    const kit = (status: string): Kit => ({ skills, buffs: [bonus], triggers: [when("own", onCast("battle"), gives("own")), ended(status)] });
    const after = (status: string) => play({ a: kit(status) }, [[0, "a.slows"], [20, "a.ends"], [30, "a.strike"]]).landed.at(-1)?.[2];
    expect([after("stare"), after("slow")]).toEqual([1.5, 1]);
  });

  it("stands still in a hit-stop that is the enemy's too, but not twice where a control stops it", () => {
    const stop = (target: boolean) => when("stop", onCast("battle"), { kind: "timeDilation", skill: "a.strike", frame: 5, scales: new Array<number>(20).fill(0.1), operator: true, target }, { delay: 5 });
    const debuff = raises("weak", 0.5, { target: "enemy", duration: 9, modifiers: [] });
    const skills = { fire: { ...applies(inflict("fire")), kind: "ultimate" }, freezes: { ...applies(control(1, { freezes: true })), kind: "ultimate" }, strike } as const;
    const ends = (target: boolean, controlImmune: boolean, freezeAt?: number) => {
      const kit: Kit = { skills, buffs: [debuff], triggers: [stop(target), when("weak", { event: "cast", skills: ["a.fire"] }, gives("weak"))] };
      const freezes = freezeAt === undefined ? [] : ([[freezeAt, "a.freezes"]] as const);
      const { state } = play({ a: kit }, [[0, "a.fire"], ...freezes, [50, "a.strike"]], { target: { controlImmune }, durationFrames: 90 });
      return [state.statuses.infliction?.ends as number, state.buffs.active.find((x) => x.ends > 200)?.ends as number];
    };
    const later = (from: readonly number[], to: readonly number[]) => to.map((x, i) => x - (from[i] as number));
    const none = ends(false, false);
    expect(later(none, ends(true, false))).toEqual([18, 18]);
    expect(later(none, ends(true, true))).toEqual([18, 18]);
    // Stopped from 30 to 60 anyway, so of the stop's 20 frames from 55 on only the last 15 count.
    expect(later(ends(false, false, 25), ends(true, false, 25))).toEqual([14, 14]);
    expect(later(ends(false, false, 5), ends(true, false, 5))).toEqual([18, 18]);
  });

  it("freezes the enemy", () => {
    const freeze = when("freeze", { event: "cast", skills: ["a.strike"] }, { kind: "apply", applies: [{ kind: "control", status: "frozen", seconds: 2, freezes: true }] });
    const infliction = (...triggers: Kit["triggers"] & object) => played({ skills: { fire: applies(inflict("fire")), strike }, triggers }, "fire", "strike").state.statuses.infliction;
    expect((infliction(freeze)?.ends ?? 0) - (infliction()?.ends ?? 0)).toBe(60);
  });

  it("freezes the enemy for longer by a stop that runs meanwhile, and another freeze adds only what is beyond that", () => {
    const skills = { fire: applies(inflict("fire")), freezes: applies(control(1, { freezes: true })), stop: stops(20) };
    const ends = (...more: (readonly [number, string])[]) => play({ a: { skills } }, [[0, "a.fire"], ...more], { durationFrames: 90 }).state.statuses.infliction?.ends as number;
    // Frozen from 15 on until 45, by the stop at 25 until 65; the freeze at 55 is until 85.
    const all = [[10, "a.freezes"], [25, "a.stop"], [50, "a.freezes"]] as const;
    expect([1, 2, 3].map((count) => ends(...all.slice(0, count)) - ends())).toEqual([30, 50, 70]);
  });
});

describe("damage that comes later than its hit", () => {
  const bursts: Act = { kind: "battle", hits: [{
    enemyDelay: 10, detached: true, element: "natural", reaction: { kind: "burst", element: "natural" },
    applies: [{ kind: "consumeInfliction", elements: ["natural"], stacks: 1 }],
    extraScale: [{ value: 2, if: { consumedAtLeast: 1 } }], poise: 10, energy: { if: { consumedAtLeast: 1 }, then: 7 },
  }] };
  const hearsOnTime = (id: string, on: KitTrigger["on"]) => when(id, on, { kind: "hits", hits: [hitOf(id, { frames: [0], damageType: "none" })] }, { skill: "a.none", if: { eventOperator: { controlled: true } } });
  const hears = [hearsOnTime("hit", { event: "hit", kinds: ["battle"] }), hearsOnTime("begins", { event: "burst", applied: true }), hearsOnTime("burst", { event: "burst" })];
  const skills = { natural: applies(inflict("natural")), bursts, none: { kind: "battle", hits: [] } } as const;

  it("has what the hit used up, which gives and takes at once; the others hear of it with the damage", () => {
    const { landed, state } = play({ a: { skills, triggers: hears } }, [[0, "a.natural"], [40, "a.bursts"], [80, "a.bursts"]], { durationFrames: 100 });
    const ofBursts = landed.filter(([frame]) => frame > 40);
    expect(names(ofBursts)).toEqual(["45 a.none begins", "55 a.bursts 1", "55 a.none hit", "55 a.none burst", "85 a.none begins", "95 a.bursts 1", "95 a.none hit", "95 a.none burst"]);
    expect((ofBursts[1]?.[2] as number) / (ofBursts[5]?.[2] as number)).toBeCloseTo(2, 3);
    expect(state.statuses.infliction).toBeNull();
  });

  it("waits for whatever holds the enemy", () => {
    const b: Kit = { skills: { freezes: applies(control(1)), burst: { kind: "ultimate", hits: [], timing: { slowdowns: [{ from: 0, scales: new Array<number>(20).fill(0) }] } } } };
    const at = (...more: [number, string][]) => play({ a: { skills }, b }, [[0, "a.bursts"], ...more]).landed.map(([frame]) => frame);
    expect(at([5, "b.freezes"])).toEqual([10, 45]);
    expect(at([7, "b.burst"])).toEqual([35]);
  });
});

const control = (seconds: number): KitApplication => ({ kind: "control", status: "stare", seconds, freezes: true });
