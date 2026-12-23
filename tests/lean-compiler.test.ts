// The parts of the lean core's kit compiler a whole compiled fight wouldn't show to be wrong.
// scans: none
import { describe, expect, it } from "vitest";
import { Classes, type DamageClass } from "../packages/lean/src/compiler/classes.ts";
import type { Team } from "../packages/lean/src/compiler/team.ts";

describe("damage classes", () => {
  const plain: DamageClass = {
    operator: 0,
    element: "fire",
    kind: "battle",
    skillType: "battle",
    finalStrike: false,
    finisher: false,
    dive: false,
    ofStatus: false,
    own: { bonuses: [{ zone: "critRate", amount: 1 }, { zone: "critDamage", amount: 1 }], withoutAtk: false, susceptibility: 1 },
  };
  const { own } = plain;
  const others: readonly Partial<DamageClass>[] = [
    { operator: 1 },
    { element: "physical" },
    { kind: "burst" },
    { skillType: null },
    { skillType: "combo" },
    { finalStrike: true },
    { finisher: true },
    { dive: true },
    { ofStatus: true },
    { own: { ...own, bonuses: [] } },
    { own: { ...own, bonuses: [...own.bonuses].reverse() } },
    { own: { ...own, bonuses: [{ zone: "critRate", amount: 2 }, { zone: "critDamage", amount: 1 }] } },
    { own: { ...own, withoutAtk: true } },
    { own: { ...own, susceptibility: 2 } },
  ];

  it("are one where all is the same, and two where anything differs", () => {
    expect(Object.keys(plain).filter((field) => !others.some((other) => field in other))).toEqual([]);
    const classes = new Classes({} as Team);
    const numbers = [{}, ...others].map((other) => classes.number({ ...plain, ...other }));
    expect(numbers).toEqual(numbers.map((_, i) => i));
    expect([{}, ...others].map((other) => classes.number(structuredClone({ ...plain, ...other })))).toEqual(numbers);
  });
});
