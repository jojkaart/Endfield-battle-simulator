// What the lean core's player notices (packages/lean/core/src/noticing.rs) and does with a rule list (player.rs), one rule
// of theirs each, on made-up kits (tests/helpers/lean-rules.ts): the engine follows the same list beside it and must
// press the same. STEADY takes 10 frames for a combo's icon, 20 for an ultimate's, 30 for a gauge, a buff and a battle
// skill's button, 15 for the Stagger bar, 25 for what is on the enemy and 60 for the small bars in the corner.
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import { Attr, type KitBuff, type KitTrigger, type PolicyRule, type RuleList } from "@efsim/engine";
import { LeanCore, builtCore, compileFight, energyAtStart } from "@efsim/lean";
import { fightOf } from "../scripts/lean-kits.ts";
import { CASUAL, IDS, STEADY, follow, play, type Act, type Kit, type Rules } from "./helpers/lean-rules.ts";

builtCore("checked");

const strike: Act = { kind: "battle" };
const combo: Act = { kind: "combo", cooldown: 5 };
const buff = (id: string, seconds: number): KitBuff => ({ id, label: id, target: "self", duration: seconds, visible: { on: "glows", off: "doesn't", why: "a test" }, modifiers: [] });
const onStrike = (id: string, action: KitTrigger["do"][number], more: Partial<KitTrigger> = {}): KitTrigger => ({ id, on: { event: "cast", kinds: ["battle"] }, by: "anyone", do: [action], ...more });
const lights = onStrike("light", { kind: "openCombo" });
const strikes = { operator: "a", cast: "battle" } as const;
const othersStrike = { operator: "b", cast: "battle" } as const;
const always: PolicyRule["when"] = { sp: { atLeast: 0 } };
const upTo = (durationFrames: number) => ({ durationFrames });

describe("a cue", () => {
  /** When b strikes, by a rule with the cue, after a's skill landed twice, on frames 5 and 45. */
  const after = (when: PolicyRule["when"], hit: NonNullable<Act["hits"]>[number], later = hit) => {
    const twice: Act = { kind: "battle", hits: [hit, { ...later, at: 45 }], timing: { durationFrames: 90, exclusiveFrames: 90 } };
    const ultimate: Act = { kind: "ultimate", energy: 100 };
    const kits = { a: { skills: { twice, ultimate } }, b: { skills: { strike } } };
    return follow(kits, { opener: [strikes], rules: [{ when, do: othersStrike }] }, upTo(100)).presses.slice(1);
  };

  it("reads an infliction on the enemy, by its element and its stacks", () => {
    const fire = { applies: [{ kind: "infliction", element: "fire" }] } as const;
    expect(after({ infliction: { element: "heat", atLeast: 2 } }, fire)).toEqual(["70 b.strike"]);
    expect(after({ infliction: {} }, fire)).toEqual(["30 b.strike", "61 b.strike", "92 b.strike"]);
    expect(after({ infliction: { element: "cryo" } }, fire)).toEqual([]);
  });

  it("reads a reaction on the enemy, and its level", () => {
    const burns = (level: number) => ({ applies: [{ kind: "forcedReaction", status: "combustion", level }] }) as const;
    expect(after({ status: "combustion" }, burns(1), burns(2))).toEqual(["30 b.strike", "61 b.strike", "92 b.strike"]);
    expect(after({ status: "corrosion" }, burns(1), burns(2))).toEqual([]);
    expect(after({ statusLevel: { status: "combustion", atLeast: 2 } }, burns(1), burns(2))).toEqual(["70 b.strike"]);
    expect(after({ statusLevel: { status: "combustion", below: 2 } }, burns(1), burns(2))).toEqual(["30 b.strike"]);
  });

  it("reads a Breach on the enemy", () => {
    const vulnerable = { applies: [{ kind: "vulnerable", stacks: 1 }] } as const;
    const breach = { applies: [{ kind: "physicalStatus", status: "breach" }] } as const;
    expect(after({ status: "breach" }, vulnerable, breach)).toEqual(["70 b.strike"]);
  });

  it("reads how many stacks of Vulnerable the enemy has", () => {
    const vulnerable = { applies: [{ kind: "vulnerable", stacks: 1 }] } as const;
    expect(after({ vulnerable: { atLeast: 1 } }, vulnerable)).toEqual(["30 b.strike", "61 b.strike", "92 b.strike"]);
    expect(after({ vulnerable: { atLeast: 2 } }, vulnerable)).toEqual(["70 b.strike"]);
    expect(after({ vulnerable: { atLeast: 1, below: 2 } }, vulnerable)).toEqual(["30 b.strike"]);
  });

  it("reads how many ultimates are ready", () => {
    // b's from the start, and a's from frame 45 on.
    const ultimate: Act = { kind: "ultimate", energy: 40 };
    const fills: Act = { kind: "battle", hits: [{ at: 45, energy: 50 }], timing: { durationFrames: 90, exclusiveFrames: 90 } };
    const kits = { a: { skills: { fills, ultimate } }, b: { skills: { strike, ultimate } } };
    const strikesWhile = (when: PolicyRule["when"]) =>
      follow(kits, { opener: [strikes], rules: [{ when, do: othersStrike }] }, { ...upTo(100), startEnergy: { [IDS.b]: "full" } }).presses.slice(1).map((press) => Number.parseInt(press));
    expect(strikesWhile({ ultimates: { atLeast: 1 } })).toEqual([30, 61, 92]);
    expect(strikesWhile({ ultimates: { atLeast: 2 } })).toEqual([65, 96]);
    expect(strikesWhile({ ultimates: { below: 2 } })).toEqual([30]);
    expect(strikesWhile({ not: { ultimates: { atLeast: 1, below: 2 } } })).toEqual([65, 96]);
    expect(strikesWhile({ any: [{ ultimates: { below: 1 } }, { ultimates: { atLeast: 3 } }] })).toEqual([]);
    expect(strikesWhile({ ultimates: { atLeast: 0 } })).toEqual([30, 61, 92]);
  });

  it("reads whether a combo is off its cooldown, though nothing opened its window", () => {
    const combo: Act = { kind: "combo", cooldown: 1, hits: [] };
    const strikesWhile = (opened: Partial<Kit>, when: PolicyRule["when"], opener: RuleList["opener"]) => {
      const kits = { a: { skills: { combo }, ...opened }, b: { skills: { strike } } };
      return follow(kits, { opener, rules: [{ when, do: othersStrike }] }, upTo(100)).presses.map((press) => Number.parseInt(press));
    };
    const window = (atStart: boolean): Partial<Kit> => ({ triggers: [{ id: "opens", on: { event: "fightStart" }, by: "self", ...(atStart ? {} : { if: { enemyVulnerable: 1 } }), do: [{ kind: "openCombo" }] }] });
    const cooled = { comboCooldown: "a" };
    expect(strikesWhile(window(false), cooled, [])).toEqual([30, 61, 92]);
    // Pressed at once, it is on its cooldown up to frame 30.
    const pressed = [{ operator: "a", cast: "combo" }] as const;
    expect(strikesWhile(window(true), cooled, pressed)).toEqual([0, 90]);
    // A buff brings its end sooner, and nothing else happens on that frame.
    const twiceAsFast: KitBuff = { ...buff("fast", 2), modifiers: [{ attr: Attr.ComboSkillCooldownRecoveryScalar, value: 1 }] };
    const speeds: KitTrigger = { id: "speeds", on: { event: "cast", kinds: ["combo"] }, by: "self", do: [{ kind: "buff", buff: "fast" }] };
    expect(strikesWhile({ buffs: [twiceAsFast], triggers: [...(window(true).triggers ?? []), speeds] }, cooled, pressed)).toEqual([0, 75]);
  });

  it("reads how full an ultimate's gauge is, and the Stagger bar", () => {
    expect(after({ energy: { operator: "a", atLeast: 20 } }, { energy: 30 })).toEqual(["65 b.strike", "96 b.strike"]);
    expect(after({ energy: { operator: "a", atLeast: 50 } }, { energy: 30 })).toEqual([]);
    expect(after({ stagger: { atLeast: 50, below: 90 } }, { poise: 100 })).toEqual(["60 b.strike", "91 b.strike"]);
  });

  it("reads a Stagger bar filled by exactly what the rule asks for", () => {
    const bar = play({}, []).state.stagger.bar;
    const percents = Array.from({ length: 19 }, (_, i) => 5 * (i + 1));
    const strikesFrom = (percent: number) => Number.parseInt(after({ stagger: { atLeast: percent } }, { poise: (bar * percent) / 100 })[0] as string);
    // Each after the first hit, not only once the second has landed.
    expect(percents.filter((percent) => strikesFrom(percent) > 45)).toEqual([]);
  });
});

describe("the player", () => {
  const second = 30;
  /** A buff of a's from some frames of the opener's strike on, for so many frames each time. */
  const lit = (frames: number, ...from: number[]): Kit => ({
    skills: { strike },
    buffs: [buff("on", frames / second)],
    triggers: from.map((delay) => onStrike(`on from ${delay}`, { kind: "buff", buff: "on" }, { by: "self", delay })),
  });
  const on: PolicyRule["when"] = { buff: { operator: "a", buff: "on" } };
  const b: Kit = { skills: { strike } };
  const frames = (kits: Parameters<typeof follow>[0], rules: Rules, until: number, who = STEADY) => follow(kits, rules, upTo(until), who).presses.map((press) => Number.parseInt(press));
  /** When b strikes after a has, on frame 0. */
  const after = (a: Kit, rules: readonly PolicyRule[], until = 100) => frames({ a, b }, { opener: [strikes], rules }, until).slice(1);

  it("notices each thing a rule needs as long after its change as its kind takes, and presses after the last", () => {
    const a: Kit = { ...lit(200, 40), skills: { strike: { ...strike, hits: [{ at: 40, poise: 100, applies: [{ kind: "infliction", element: "fire" }] }] } } };
    const [bar, enemy]: PolicyRule["when"][] = [{ stagger: { atLeast: 10 } }, { infliction: {} }];
    const first = (when: PolicyRule["when"]) => after(a, [{ when, do: othersStrike }])[0];
    expect([bar, enemy, on].map((when) => first(when as PolicyRule["when"]))).toEqual([55, 65, 70]);
    expect(first({ all: [bar, enemy, on] as PolicyRule["when"][] })).toBe(70);
    expect(first({ any: [bar, enemy, on] as PolicyRule["when"][] })).toBe(55);
    // The button alone, lit since the start.
    expect(first(always)).toBe(30);
  });

  it("notices that something is gone as late as that it is there, and starts anew when it was gone for a moment", () => {
    expect(after(lit(60, 1), [{ when: { not: on }, do: othersStrike }])).toEqual([91]);
    expect(after(lit(10, 5), [{ when: on, do: othersStrike }])).toEqual([]);
    expect(after(lit(10, 5, 17, 28, 39), [{ when: on, do: othersStrike }], 50)).toEqual([]);
    expect(after(lit(40, 5), [{ when: on, do: othersStrike }], 50)).toEqual([35]);
  });

  it("notices what only runs out: an infliction, a Stagger", () => {
    /** When b strikes again after what a hit of a's on frame 5 did is over. */
    const again = (hit: NonNullable<Act["hits"]>[number], is: PolicyRule["when"]) => after({ skills: { strike: { ...strike, hits: [hit] } } }, [{ when: { not: is }, do: othersStrike }], 900).find((frame) => frame > 150);
    // The infliction ends on frame 605, the Stagger on 369.
    expect(again({ applies: [{ kind: "infliction", element: "fire" }] }, { infliction: {} })).toBe(605 + 25);
    expect(again({ poise: 100_000 }, { staggered: true })).toBe(369 + 25);
  });

  it("knows at once what the own skill changes as it starts, but not what a basic attack does", () => {
    const attack: Act = { kind: "basic", group: "basic" };
    const at = (cast: "battle" | "basic") => {
      const starts: Kit = { skills: { strike, attack }, buffs: [buff("on", 5)], triggers: [{ id: "on", on: { event: "cast", kinds: [cast] }, by: "self", do: [{ kind: "buff", buff: "on" }] }] };
      return follow({ a: starts, b }, { opener: [{ operator: "a", cast }], rules: [{ when: on, do: othersStrike }] }, upTo(50)).presses.filter((press) => press.endsWith("b.strike"));
    };
    // b's button takes until frame 30 itself.
    expect(at("battle")).toEqual(["30 b.strike"]);
    expect(at("basic")).toEqual(["31 b.strike"]);
  });

  it("makes a rule's finisher of the attack button only while it is one: once a Stagger, before the rules below", () => {
    const a: Kit = { skills: { breaks: { ...strike, hits: [{ poise: 1000 }] }, finisher: { kind: "basic", timing: { specification: 8 } }, attack: { kind: "basic", group: "basic" } } };
    const pressed = (rules: PolicyRule[]) => follow({ a, b }, { opener: [strikes], rules }, upTo(130)).presses.filter((press) => !press.endsWith("a.attack"));
    const finish: PolicyRule = { when: { staggered: true }, do: { operator: "a", cast: "finisher" } };
    const again: PolicyRule = { when: { staggered: true }, do: strikes };
    expect(pressed([finish, again])).toEqual(["0 a.breaks", "34 a.finisher", "54 a.breaks", "85 a.breaks", "116 a.breaks"]);
    expect(pressed([again, finish])).toEqual(["0 a.breaks", "34 a.breaks", "54 a.finisher", "74 a.breaks", "105 a.breaks"]);
    expect(() => follow({ a: { skills: { breaks: strike } }, b }, { opener: [strikes], rules: [finish] }, upTo(130))).toThrow(/rule 1: a finisher of \w+, who has none, isn't supported/);
  });

  it("has a finisher again in the next Stagger, though it was used in the one before", () => {
    const a: Kit = { skills: { breaks: { ...strike, hits: [{ poise: 100_000 }] }, finisher: { kind: "basic", timing: { specification: 8 } } } };
    const rules: PolicyRule[] = [{ when: { staggered: true }, do: { operator: "a", cast: "finisher" } }, { when: { not: { staggered: true } }, do: strikes }];
    const { presses } = follow({ a, b }, { opener: [strikes], rules }, upTo(800));
    expect(presses.slice(0, 4)).toEqual(["0 a.breaks", "34 a.finisher", "394 a.breaks", "428 a.finisher"]);
  });

  it("looks at a button anew after each press a rule made, not after the opener's", () => {
    const quick: Act = { kind: "battle", timing: { durationFrames: 1, exclusiveFrames: 1 }, hits: [{ at: 0 }] };
    const rules: PolicyRule[] = [{ when: always, do: strikes }];
    expect(frames({ a: { skills: { quick } } }, { opener: [strikes], rules }, 95)).toEqual([0, 30, 61, 92]);
  });

  it("follows a rule before it has noticed what that one needs where another asks for the same press", () => {
    const rules: PolicyRule[] = [{ when: on, do: othersStrike }, { when: { not: on }, do: othersStrike }];
    // On since 15: for the player it isn't yet, and then the second rule asks for the press.
    expect(after(lit(100, 15), rules.slice(0, 1), 50)).toEqual([45]);
    expect(after(lit(100, 15), rules, 50)).toEqual([30]);
  });

  it("looks for a button from when it lights up: with its SP or energy there, whoever is busy", () => {
    // Each press takes 100 of the 200 SP, which come back at 8 a second; the opener's took the first.
    const first = (skill: Act, hits: Act["hits"], when: PolicyRule["when"]) => after({ skills: { strike: { ...strike, hits: hits ?? [] }, skill } }, [{ when, do: { operator: "a", cast: skill.kind as "ultimate" } }], 200)[0];
    const big: Act = { kind: "ultimate", energy: 30 };
    expect(first(big, [{ at: 40, energy: 30 }], always)).toBe(60);
    expect(first(big, [{ at: 40, energy: 30 }], { ultimate: "a" })).toBe(60);
    const dear: Kit = { skills: { strike: { ...strike, sp: 100 } } };
    expect(frames({ a: dear }, { opener: [strikes, strikes], rules: [{ when: always, do: strikes }] }, 500)).toEqual([0, 20, 435]);
  });

  it("is as slow over one press as over another called for on the same frame, and by a new draw after each", () => {
    const rules: PolicyRule[] = [{ when: on, do: othersStrike }, { when: on, do: strikes }];
    const { presses } = follow({ a: lit(3000, 40), b }, { opener: [strikes], rules }, upTo(3000), CASUAL);
    const of = (name: string) => presses.slice(1).filter((press) => press.endsWith(name)).map((press) => Number.parseInt(press));
    expect(of("b.strike")).toEqual(of("a.strike"));
    const waits = of("b.strike").map((frame, i, all) => frame - (all[i - 1] ?? 40));
    expect(waits.length).toBeGreaterThan(5);
    expect(new Set(waits).size).toBeGreaterThan(waits.length / 2);
    // A rule that stopped asking before the player was ready leaves nothing behind.
    const long = Array.from({ length: 20 }, (_, i) => 60 + 15 * i);
    const once = (...from: number[]) => follow({ a: lit(20, ...from), b }, { opener: [strikes], rules: rules.slice(0, 1) }, upTo(360), CASUAL).presses;
    expect(once(3)).toEqual(["0 a.strike"]);
    expect(once(3, ...long)).toEqual(once(...long));
    expect(once(...long).length).toBeGreaterThan(1);
  });

  it("never takes a button not looked at yet for lit, by whichever skill a rule for it wants to see", () => {
    const quick: Act = { kind: "battle", timing: { durationFrames: 1, exclusiveFrames: 1 } };
    const a: Kit = { skills: { quick, other: { ...quick, available: { buffActive: "on" } } }, buffs: [buff("on", 5)], triggers: [{ ...lights, id: "on", on: { event: "cast", kinds: ["ultimate"] }, do: [{ kind: "buff", buff: "on" }] }] };
    const rules: PolicyRule[] = ["a.other", "a.quick"].map((shows) => ({ when: always, do: { ...strikes, shows } }));
    expect(frames({ a }, { rules }, 95)).toEqual([30, 61, 92]);
  });

  it("is quick over everything and counts right where nobody has measured them (`tight`)", () => {
    const quick: Act = { kind: "battle", timing: { durationFrames: 1, exclusiveFrames: 1 } };
    const pressed = follow({ a: { skills: { quick } } }, { rules: [{ when: always, do: strikes }] }, upTo(3000), null).presses.map((press) => Number.parseInt(press));
    const waits = pressed.slice(1).map((frame, i) => frame - (pressed[i] as number) - 1);
    // 9 frames, up to half of it less or more.
    expect(new Set(waits)).toEqual(new Set([5, 6, 7, 8, 9, 10, 11, 12, 13]));
    // 2.24 s are 67.2 frames, and the wait isn't over before.
    expect(follow({ a: { skills: { strike } } }, { opener: [strikes], rules: [{ when: { since: { ...strikes, atLeast: 2.24 } }, do: strikes }] }, upTo(100), null).presses).toEqual(["0 a.strike", "68 a.strike"]);
  });

  it("counts a wait since a press in the head, some wrongly, by a new draw for each press", () => {
    const waitsOf = (timerError: number) => {
      const pressed = frames({ a: { skills: { strike } } }, { opener: [strikes], rules: [{ when: { since: { ...strikes, atLeast: 4 } }, do: strikes }] }, 2000, { ...STEADY, timerError });
      return pressed.slice(1).map((frame, i) => frame - (pressed[i] as number));
    };
    expect(new Set(waitsOf(0))).toEqual(new Set([120]));
    const wrong = waitsOf(0.3);
    expect([Math.min(...wrong) >= 0.4 * 120, Math.min(...wrong) < 120, Math.max(...wrong) > 120, Math.max(...wrong) <= 1.6 * 120]).toEqual([true, true, true, true]);
    expect(new Set(wrong).size).toBeGreaterThan(wrong.length / 2);
  });
});

describe("a rule", () => {
  it("comes before those below it, and all of them after the opener", () => {
    const big: Act = { kind: "ultimate", energy: 0 };
    const rules: PolicyRule[] = [{ when: always, do: { operator: "a", cast: "ultimate" } }, { when: always, do: strikes }];
    const { presses } = follow({ a: { skills: { strike, big } } }, { opener: [strikes, strikes], rules }, upTo(75));
    expect(presses).toEqual(["0 a.strike", "20 a.strike", "25 a.big", "45 a.strike", "50 a.big", "71 a.big"]);
  });

  it("goes on with its later steps before any rule, and gives one up after 6 s", () => {
    const unlit: Kit = { skills: { combo }, triggers: [{ ...lights, on: { event: "cast", kinds: ["ultimate"] } }] };
    const rules: PolicyRule[] = [{ when: always, do: [strikes, { operator: "b", cast: "combo" }, strikes] }];
    const { presses, givenUp } = follow({ a: { skills: { strike } }, b: unlit }, { rules }, upTo(215));
    expect([presses, givenUp]).toEqual([["30 a.strike", "210 a.strike"], 1]);
  });

  it("presses on after what the frame's presses before landed at once: an ultimate spends the energy of a skill's SP too", () => {
    const spends: Act = { kind: "battle", sp: 100, teamEnergy: [{ frame: 0, ratio: 1 }] };
    // A skill's SP gives 6.5 energy: two in a row fill the gauge, one alone doesn't.
    const big: Act = { kind: "ultimate", energy: 10 };
    const ultimate = { operator: "b", cast: "ultimate" } as const;
    const { presses } = follow({ a: { skills: { spends } }, b: { skills: { big } } }, { opener: [strikes, ultimate, strikes, ultimate] }, { ...upTo(100), startEnergy: { [IDS.b]: 10 } });
    expect(presses).toEqual(["0 a.spends", "0 b.big", "20 a.spends"]);
    const filled = follow({ a: { skills: { spends } }, b: { skills: { big } } }, { opener: [strikes, ultimate] }, { ...upTo(100), startEnergy: { [IDS.b]: 5 } });
    expect(filled.presses).toEqual(["0 a.spends", "0 b.big"]);
  });

  it("isn't followed while its button shows another skill, and a later step of that button is given up at once", () => {
    const other: Act = { kind: "battle", available: { buffActive: "on" } };
    const changes: Kit = { skills: { strike, other }, buffs: [buff("on", 1)], triggers: [onStrike("on", { kind: "buff", buff: "on" }, { by: "self", on: { event: "cast", skills: ["a.strike"] } })] };
    const plain = { ...strikes, shows: "a.strike" };
    const { presses, givenUp } = follow({ a: changes }, { opener: [plain, plain], rules: [{ when: always, do: plain }] }, upTo(60));
    expect([presses, givenUp]).toEqual([["0 a.strike", "60 a.strike"], 1]);
  });

  it("reads how long ago the player pressed something, which at first is long enough", () => {
    const { presses } = follow({ a: { skills: { strike } } }, { rules: [{ when: { since: { ...strikes, atLeast: 2 } }, do: strikes }] }, upTo(100));
    expect(presses).toEqual(["30 a.strike", "90 a.strike"]);
  });
});

describe("presses known before the fight", () => {
  const glows: Kit = { skills: { strike }, buffs: [buff("on", 1)], triggers: [onStrike("on", { kind: "buff", buff: "on" }, { by: "self" })] };
  const { data, scenario } = fightOf({ a: glows, b: { skills: { strike } } }, upTo(100));
  const { model, names } = compileFight(data, scenario);
  const core = new LeanCore(model, "checked");
  const energy = energyAtStart(names, scenario);
  const [first, second] = [0, 1];

  it("are made whatever a press waits for, or left out where they couldn't start", () => {
    // The second one comes before the first landed, and cuts it off if it is made.
    const presses = [[0, first], [1, first], [1, second], [50, first]] as const;
    const landed = (onlyWhatStarts: boolean) => core.playOne(1, { presses, onlyWhatStarts }, { energy, record: true }).statistics.record?.landings.map(({ frame }) => frame);
    expect([landed(false), landed(true)]).toEqual([[6, 6, 55], [5, 6, 55]]);
  });

  it("show the buffs at the end of each frame asked for, a press on it already made", () => {
    const presses = [[10, first]] as const;
    const { buffs } = core.playOne(1, { presses, buffsAt: [9, 10, 39, 40, 100] }, { energy });
    expect(buffs.map((on) => on.map(({ given, ends, kept_by }) => [given, ends, kept_by]))).toEqual([[], [[10, 40, null]], [[10, 40, null]], [], []]);
  });
});

describe("whom the player controls", () => {
  const basic = (more: Partial<Act> = {}): Act => ({ kind: "basic", group: "basic", ...more });
  const special = basic({ group: "ultimate" });
  const state = { id: "state", on: { event: "cast", kinds: ["ultimate"] }, by: "self", do: [{ kind: "buff", buff: "state" }] } as const;
  /** b's ultimate takes control and brings attacks of its own, on for 2 s from some frames on. */
  const taking = (delay: number, buffs: readonly KitBuff[], own: Partial<Act> = {}): Kit => ({
    skills: { big: { kind: "ultimate", energy: 0, takesControl: true, timing: { durationFrames: 50, exclusiveFrames: 50 } }, attack: basic({ available: { not: { buffActive: "state" } } }), special: { ...special, ...own } },
    buffs,
    triggers: [{ ...state, delay }],
  });
  const lasts: Kit = taking(0, [buff("state", 3)], { available: { buffActive: "state" } });
  const ultimate = { operator: "b", cast: "ultimate" } as const;
  const a: Kit = { skills: { attack: basic(), strike } };

  const pressed = (b: Kit) => follow({ a, b }, { opener: [ultimate] }, upTo(125)).presses;

  it("is the own operator again as soon as the attacks an ultimate brought are over; until then those are pressed", () => {
    const presses = ["0 b.big", "50 b.special", "70 b.special", "90 swap", "90 a.attack", "110 a.attack"];
    expect(pressed(lasts)).toEqual(presses);
    // Or a buff makes the attack button one, whatever else there is.
    expect(pressed(taking(0, [{ ...buff("state", 3), basicAttack: "b.special" }], { available: { buffActive: "state" } }))).toEqual(presses);
    // Not where it makes it one of the ordinary chain.
    expect(pressed(taking(0, [{ ...buff("state", 3), basicAttack: "b.special" }], { group: "basic" }))).toEqual(["0 b.big", "50 swap", "50 a.attack", "70 a.attack", "90 a.attack", "110 a.attack"]);
  });

  it("isn't yet while that ultimate can't be cut short, though the attacks it brings are still to come", () => {
    expect(pressed(taking(40, [buff("state", 2)], { available: { buffActive: "state" } }))).toEqual(["0 b.big", "50 b.special", "70 b.special", "90 b.special", "100 swap", "100 a.attack", "120 a.attack"]);
  });

  it("makes the Final Strikes a rule counts, whoever it is, since a rule for the same press was followed", () => {
    const theirs: Kit = { ...lasts, skills: { ...lasts.skills, special: { ...special, available: { buffActive: "state" }, values: { atb: 10 } } } };
    const mine: Kit = { skills: { attack: basic({ values: { atb: 10 } }), strike, combo }, triggers: [{ ...lights, on: { event: "fightStart" } }] };
    const rules: PolicyRule[] = [{ when: { finalStrikes: { atLeast: 2 } }, do: strikes }, { when: { finalStrikes: { atLeast: 3 } }, do: { operator: "a", cast: "combo" } }];
    const { presses } = follow({ a: mine, b: theirs }, { opener: [ultimate], rules }, upTo(240));
    const of = (...names: string[]) => presses.filter((press) => names.includes(press.split(".")[1] as string));
    expect(of("special", "attack")).toEqual(["50 b.special", "70 b.special", "90 a.attack", "110 a.attack", "161 a.attack", "181 a.attack", "201 a.attack", "221 a.attack"]);
    // Each 50 frames after the look that finds the last attack it needs.
    expect(of("strike", "combo")).toEqual(["121 a.strike", "141 a.combo", "232 a.strike"]);
  });
});

it("a combo that needs no window has no icon on the shared key: an older icon holds nothing of it up", () => {
  const a: Kit = { skills: { strike, pursuit: { kind: "combo", comboWindow: false } } };
  const b: Kit = { skills: { combo }, triggers: [lights] };
  const rules: PolicyRule[] = [{ when: { all: [{ combo: "a" }, { since: { ...strikes, atLeast: 1 } }] }, do: { operator: "a", cast: "combo" } }];
  expect(follow({ a, b }, { opener: [strikes], rules }, upTo(45)).presses).toEqual(["0 a.strike", "30 a.pursuit"]);
});

it("a combo behind an older icon is noticed there, and pressed as soon as that one is", () => {
  const a: Kit = { skills: { strike, combo }, triggers: [{ ...lights, on: { event: "hit", kinds: ["battle"] } }] };
  const b: Kit = { skills: { combo }, triggers: [lights] };
  const later: PolicyRule["when"] = { all: [{ combo: "b" }, { since: { ...strikes, atLeast: 1 } }] };
  const rules: PolicyRule[] = [{ when: { combo: "a" }, do: { operator: "a", cast: "combo" } }, { when: later, do: { operator: "b", cast: "combo" } }];
  expect(follow({ a, b }, { opener: [strikes], rules }, upTo(70)).presses).toEqual(["0 a.strike", "30 b.combo", "31 a.combo"]);
  // Nothing new either when the older icon goes by itself, five frames before this one would.
  expect(follow({ a, b }, { opener: [strikes], rules: rules.slice(0, 1) }, upTo(200)).presses).toEqual(["0 a.strike", "181 a.combo"]);
  // Seen there, it readies the player for its press by another rule: the buff that has just come needn't be noticed.
  const comes: Kit = { ...a, buffs: [buff("on", 5)], triggers: [...(a.triggers ?? []), { ...lights, id: "comes", do: [{ kind: "buff", buff: "on" }], delay: 35 }] };
  const queued: PolicyRule[] = [{ when: { combo: "a" }, do: strikes }, { when: { buff: { operator: "a", buff: "on" } }, do: strikes }];
  expect(follow({ a: comes, b }, { opener: [strikes], rules: queued }, upTo(65)).presses).toEqual(["0 a.strike", "35 a.strike"]);
  expect(follow({ a: comes, b }, { opener: [strikes], rules: queued.slice(1) }, upTo(65)).presses).toEqual(["0 a.strike", "65 a.strike"]);
  // Its press is called for from there on, by the draw of that frame: ready when the older icon goes.
  const calls: PolicyRule[] = [{ when: { all: [{ combo: "a" }, { buff: { operator: "a", buff: "on" } }] }, do: { operator: "a", cast: "combo" } }];
  expect(follow({ a: comes, b }, { opener: [strikes], rules: calls }, upTo(200), CASUAL).presses).toEqual(["0 a.strike", "181 a.combo"]);
  // Until then it isn't there yet for a rule that needs it away.
  const away: PolicyRule = { when: { not: { combo: "a" } }, do: strikes };
  const away70 = (kits: Parameters<typeof follow>[0]) => follow(kits, { opener: [strikes], rules: [away] }, upTo(70)).presses;
  expect(away70({ a, b })).toEqual(["0 a.strike", "30 a.strike", "61 a.strike"]);
  expect(away70({ a })).toEqual(["0 a.strike"]);
});

describe("a ring", () => {
  const rings: Kit = {
    skills: { strike, combo: { ...combo, pressRing: "ring" } },
    buffs: [buff("ring", 0.5)],
    triggers: [lights, onStrike("ring", { kind: "buff", buff: "ring" }, { by: "self", delay: 25 })],
  };
  const inTime = { operator: "a", cast: "combo" } as const;

  it("is waited for, and pressed the moment it is there", () => {
    expect(follow({ a: rings }, { opener: [strikes], rules: [{ when: { combo: "a" }, do: inTime }] }, upTo(60)).presses).toEqual(["0 a.strike", "25 a.combo"]);
    expect(follow({ a: rings }, { opener: [strikes, inTime] }, upTo(60)).presses).toEqual(["0 a.strike", "25 a.combo"]);
  });

  it("is missed by some players sometimes, by a new draw for each cast", () => {
    const slow: Kit = { ...rings, skills: { strike, combo: { ...combo, cooldown: 9, pressRing: "ring" } } };
    const rules: PolicyRule[] = [{ when: { combo: "a" }, do: inTime }, { when: { since: { ...strikes, atLeast: 12 } }, do: strikes }];
    const { presses } = follow({ a: slow }, { opener: [strikes], rules }, upTo(3500), { ...STEADY, ringMiss: 0.5 });
    const waits = presses.flatMap((press, i) => (press.endsWith("combo") ? [Number.parseInt(press) - Number.parseInt(presses[i - 1] as string)] : []));

    // By the icon's delay alone, or in the ring.
    expect([waits.length, new Set(waits)]).toEqual([10, new Set([11, 25])]);
  });

  it("holds the rules below off its operator, and off nobody else", () => {
    const late: Kit = { ...rings, triggers: [lights, onStrike("ring", { kind: "buff", buff: "ring" }, { by: "self", delay: 50 })] };
    const rules: PolicyRule[] = [{ when: { combo: "a" }, do: inTime }, { when: always, do: strikes }, { when: always, do: othersStrike }];
    expect(follow({ a: late, b: { skills: { strike } } }, { opener: [strikes], rules }, upTo(75)).presses).toEqual(["0 a.strike", "30 b.strike", "50 a.combo", "61 b.strike", "70 a.strike"]);
  });

  it("needs no noticing: the player watches it come", () => {
    // It is there after 22 frames; the icon alone would take 60.
    const soon: Kit = { ...rings, triggers: [lights, onStrike("ring", { kind: "buff", buff: "ring" }, { by: "self", delay: 22 })] };
    const slow = { ...STEADY, delays: { ...STEADY.delays, icon: STEADY.delays.corner } };
    expect(follow({ a: soon }, { opener: [strikes], rules: [{ when: { combo: "a" }, do: inTime }] }, upTo(60), slow).presses).toEqual(["0 a.strike", "22 a.combo"]);
  });
});
