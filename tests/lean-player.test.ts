// What the lean core's player does with a rule list (packages/lean/core/src/player.rs), one rule of theirs each, on
// made-up kits (tests/helpers/lean-rules.ts): the engine follows the same list beside it and must press the same.
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import type { KitBuff, KitTrigger, PolicyRule, RuleList } from "@efsim/engine";
import { builtCore } from "@efsim/lean";
import { IDS, follow, play, type Act, type Kit } from "./helpers/lean-rules.ts";

builtCore();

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
    return follow(kits, { opener: [strikes], rules: [{ when, do: othersStrike }] }, upTo(60)).presses.slice(1);
  };

  it("reads an infliction on the enemy, by its element and its stacks", () => {
    const fire = { applies: [{ kind: "infliction", element: "fire" }] } as const;
    expect(after({ infliction: { element: "heat", atLeast: 2 } }, fire)).toEqual(["50 b.strike"]);
    expect(after({ infliction: {} }, fire)).toEqual(["10 b.strike", "30 b.strike", "50 b.strike"]);
    expect(after({ infliction: { element: "cryo" } }, fire)).toEqual([]);
  });

  it("reads a reaction on the enemy, and its level", () => {
    const burns = (level: number) => ({ applies: [{ kind: "forcedReaction", status: "combustion", level }] }) as const;
    expect(after({ status: "combustion" }, burns(1), burns(2))).toEqual(["12 b.strike", "32 b.strike", "52 b.strike"]);
    expect(after({ status: "corrosion" }, burns(1), burns(2))).toEqual([]);
    expect(after({ statusLevel: { status: "combustion", atLeast: 2 } }, burns(1), burns(2))).toEqual(["51 b.strike"]);
    expect(after({ statusLevel: { status: "combustion", below: 2 } }, burns(1), burns(2))).toEqual(["11 b.strike", "31 b.strike"]);
  });

  it("reads a Breach on the enemy", () => {
    const vulnerable = { applies: [{ kind: "vulnerable", stacks: 1 }] } as const;
    const breach = { applies: [{ kind: "physicalStatus", status: "breach" }] } as const;
    expect(after({ status: "breach" }, vulnerable, breach).map((press) => Number.parseInt(press) > 45)).toEqual([true]);
  });

  it("reads whether a combo is off its cooldown, though nothing opened its window", () => {
    const combo: Act = { kind: "combo", cooldown: 1, hits: [] };
    const strikesWhile = (opened: Partial<Kit>, when: PolicyRule["when"], opener: RuleList["opener"]) => {
      const kits = { a: { skills: { combo }, ...opened }, b: { skills: { strike } } };
      return follow(kits, { opener, rules: [{ when, do: othersStrike }] }, upTo(45)).presses.map((press) => Number.parseInt(press));
    };
    const window = (atStart: boolean): Partial<Kit> => ({ triggers: [{ id: "opens", on: { event: "fightStart" }, by: "self", ...(atStart ? {} : { if: { enemyVulnerable: 1 } }), do: [{ kind: "openCombo" }] }] });
    const cooled = { comboCooldown: "a" };
    expect(strikesWhile(window(false), cooled, []).length).toBeGreaterThan(1);
    // Pressed at once, it is on its cooldown up to frame 30.
    const [pressed, ...others] = strikesWhile(window(true), cooled, [{ operator: "a", cast: "combo" }]);
    expect(pressed).toBeLessThan(30);
    expect(Math.min(...others)).toBeGreaterThan((pressed as number) + 30);
  });

  it("reads how full an ultimate's gauge is, and the Stagger bar", () => {
    expect(after({ energy: { operator: "a", atLeast: 50 } }, { energy: 30 })).toEqual(["55 b.strike"]);
    expect(after({ stagger: { atLeast: 50, below: 90 } }, { poise: 100 })).toEqual(["53 b.strike"]);
  });

  it("reads a Stagger bar filled by exactly what the rule asks for", () => {
    const bar = play({}, []).state.stagger.bar;
    const percents = Array.from({ length: 19 }, (_, i) => 5 * (i + 1));
    const strikesFrom = (percent: number) => Number.parseInt(after({ stagger: { atLeast: percent } }, { poise: (bar * percent) / 100 })[0] as string);
    // Each after the first hit, not only once the second has landed.
    expect(percents.filter((percent) => strikesFrom(percent) > 45)).toEqual([]);
  });
});

describe("a rule", () => {
  it("is followed 0.3 s after its cue, more or less by half, and again after another such delay while the cue stays", () => {
    const quick: Act = { kind: "battle", timing: { durationFrames: 1, exclusiveFrames: 1 }, hits: [{ at: 0 }] };
    const { presses } = follow({ a: { skills: { quick } } }, { rules: [{ when: always, do: strikes }] }, upTo(60));
    const frames = presses.map((press) => Number(press.split(" ")[0]));
    const delays = frames.map((frame, i) => frame - (i === 0 ? 0 : (frames[i - 1] as number) + 1));
    expect(delays).toEqual([9, 5, 13, 11, 13]);
  });

  it("is seen anew when its cue was gone for a moment", () => {
    const flickers: Kit = {
      skills: { strike },
      buffs: [buff("short", 0.1), buff("long", 1)],
      triggers: [onStrike("short", { kind: "buff", buff: "short" }, { by: "self" }), onStrike("long", { kind: "buff", buff: "long" }, { by: "self", delay: 5 })],
    };
    const either: PolicyRule["when"] = { any: ["short", "long"].map((id) => ({ buff: { operator: "a", buff: id } })) };
    const { presses } = follow({ a: flickers, b: { skills: { strike } } }, { opener: [strikes], rules: [{ when: either, do: othersStrike }] }, upTo(20));
    // Later than any delay from the first cue on.
    expect(presses).toEqual(["0 a.strike", "15 b.strike"]);
  });

  it("comes before those below it, and all of them after the opener", () => {
    const big: Act = { kind: "ultimate", energy: 0 };
    const rules: PolicyRule[] = [{ when: always, do: { operator: "a", cast: "ultimate" } }, { when: always, do: strikes }];
    const { presses } = follow({ a: { skills: { strike, big } } }, { opener: [strikes, strikes], rules }, upTo(75));
    expect(presses).toEqual(["0 a.strike", "20 a.strike", "25 a.big", "45 a.big", "65 a.big"]);
  });

  it("goes on with its later steps before any rule, and gives one up after 6 s", () => {
    const unlit: Kit = { skills: { combo }, triggers: [{ ...lights, on: { event: "cast", kinds: ["ultimate"] } }] };
    const rules: PolicyRule[] = [{ when: always, do: [strikes, { operator: "b", cast: "combo" }, strikes] }];
    const { presses, givenUp } = follow({ a: { skills: { strike } }, b: unlit }, { rules }, upTo(195));
    expect([presses, givenUp]).toEqual([["11 a.strike", "191 a.strike"], 1]);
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
    expect([presses, givenUp]).toEqual([["0 a.strike", "30 a.strike", "60 a.strike"], 1]);
  });

  it("reads how long ago the player pressed something, which at first is long enough", () => {
    const { presses } = follow({ a: { skills: { strike } } }, { rules: [{ when: { since: { ...strikes, atLeast: 2 } }, do: strikes }] }, upTo(100));
    expect(presses).toEqual(["6 a.strike", "79 a.strike"]);
  });
});

it("a combo behind an older icon waits for that one's press", () => {
  const a: Kit = { skills: { strike, combo }, triggers: [{ ...lights, on: { event: "hit", kinds: ["battle"] } }] };
  const b: Kit = { skills: { combo }, triggers: [lights] };
  const later: PolicyRule["when"] = { all: [{ combo: "b" }, { since: { ...strikes, atLeast: 1 } }] };
  const rules: PolicyRule[] = [{ when: { combo: "a" }, do: { operator: "a", cast: "combo" } }, { when: later, do: { operator: "b", cast: "combo" } }];
  expect(follow({ a, b }, { opener: [strikes], rules }, upTo(70)).presses).toEqual(["0 a.strike", "39 b.combo", "40 a.combo"]);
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

  it("holds the rules below off its operator, and off nobody else", () => {
    const rules: PolicyRule[] = [{ when: { combo: "a" }, do: inTime }, { when: always, do: strikes }, { when: always, do: othersStrike }];
    expect(follow({ a: rings, b: { skills: { strike } } }, { opener: [strikes], rules }, upTo(40)).presses).toEqual(["0 a.strike", "10 b.strike", "25 a.combo", "30 b.strike"]);
  });
});
