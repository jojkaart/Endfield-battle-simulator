// The parts of the lean core's kit compiler a whole compiled fight wouldn't show to be wrong.
// scans: none
import { describe, expect, it, vi } from "vitest";
import { causeMatches, eventMatches, type TriggerOn } from "@efsim/engine";

import { Classes, type DamageClass } from "../packages/lean/src/compiler/classes.ts";
import { Hearing } from "../packages/lean/src/compiler/listeners.ts";
import type { Team } from "../packages/lean/src/compiler/team.ts";
import { readFight, supported } from "../scripts/lean.ts";
import { examples, madeUpKits } from "../scripts/lean-models.ts";

describe("the triggers that hear an event", () => {
  it("are those the engine's matcher finds when each of them is asked", () => {
    const { data } = readFight();
    let events = 0;
    const hear = Hearing.prototype.hear;
    const spy = vi.spyOn(Hearing.prototype, "hear").mockImplementation(function (this: Hearing, event, stacks) {
      events++;
      const found = hear.call(this, event, stacks);
      const every = this.team.triggers.flatMap(({ operator, part }, number) => {
        const on = { ...part.on, fromKinds: undefined } as TriggerOn;
        const owner = this.team.id(operator);
        return eventMatches(on, event, owner, stacks ?? {}) && causeMatches(part.by, event, owner, on) ? [number] : [];
      });
      if (found.join() !== every.join()) expect.fail(`${JSON.stringify(event)}: ${found.join()} hear it, not ${every.join()}`);
      return found;
    });
    try {
      for (const team of [...examples(data), ...madeUpKits(20)]) supported(team.data, team.scenario);
    } finally {
      spy.mockRestore();
    }
    expect(events).toBeGreaterThan(50_000);
  });
});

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
