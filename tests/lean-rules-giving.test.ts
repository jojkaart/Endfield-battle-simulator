// The lean core's rules of what a kit remembers and gives (as tests/lean-rules.test.ts): when a buff counts, whom it is for,
// what a kit counts, and what raises more than damage.
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import type { KitBuffModifier } from "@efsim/engine";
import { builtCore } from "@efsim/lean";
import { gives, hitOf, inflict, onCast, play, raises, strike, when, type Act } from "./helpers/lean-rules.ts";

builtCore();

describe("a buff a cast keeps", () => {
  it("raises, where its kit says so, all its operator does until the cast is over", () => {
    const buffs = [raises("next", 0.5, { consumedBy: ["battle"], consumedScope: "whileCasting" })];
    const drops = [31, 60].map((delay) => when(`drops-${delay}`, onCast("combo"), { kind: "hits", hits: [hitOf(String(delay), { frames: [0] })] }, { skill: "a.call", delay, detached: true, launch: 1 }));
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

  it("reads the panel of whoever hits, not of whoever gave the buff", () => {
    const buffs = [raisesIf("controlled", { controlled: true }, { target: "team" })];
    const { landed } = play({ a: { skills: { strike }, buffs, triggers: [when("controlled", onCast("battle"), gives("controlled"))] }, b: { skills: { strike } } }, [[10, "a.strike"], [20, "b.strike"]]);
    expect(landed).toEqual([[15, "a.strike 1", 1.5], [25, "b.strike 1", 1]]);
  });
});
