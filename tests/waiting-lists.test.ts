// The gear loop's extra starts (round 104, docs/design/gear.md "Ultimates ready together"): whose ultimates buff the
// main damage dealer's comes from the kits, the waiting lists from the given list, and which end is kept from the gains.

import { describe, expect, it } from "vitest";
import type { PolicyCue, PolicyRule, RuleList } from "@efsim/engine";
import { loadGameData, operatorId } from "@efsim/data";
import { keptEnd, loopsWords } from "../packages/cli/src/gearstarts.ts";
import { readScenario } from "../packages/cli/src/simulate.ts";
import { ultimateGivers, waitingList, waitingLists } from "../packages/cli/src/waitinglists.ts";

const data = loadGameData();
const id = (name: string) => operatorId(data, name);
const [si, rossi, gilberta, akekuri] = ["Si", "Rossi", "Gilberta", "Akekuri"].map(id) as [string, string, string, string];
const ult = (op: string, when: PolicyCue = { ultimate: op }): PolicyRule => ({ when, do: { operator: op, cast: "ultimate" } });
const noCryo: PolicyCue = { not: { infliction: { element: "cryo" } } };
const battle: PolicyRule = { when: { sp: { atLeast: 100 } }, do: { operator: rossi, cast: "battle" } };
const list = (...rules: PolicyRule[]): RuleList => ({ opener: [], rules });
const made = (l: RuleList, givers: readonly string[]) => {
  const r = waitingList(data, l, rossi, givers);
  if (typeof r === "string") throw new Error(r);
  return r.rules;
};

describe("whose ultimate buffs the main damage dealer's", () => {
  const givers = (file: string, main: string) => new Map(ultimateGivers(data, readScenario(file), main).map((g) => [g.operator, g]));

  it("a buff counts by the hits it can reach: Si's Amp and Gilberta's Susceptibility on Rossi's Heat ultimate, not Mimino's Physical one", () => {
    const withGilberta = givers("examples/variants/si-gilberta-rossi-akekuri.scenario.json", rossi);
    expect(withGilberta.get(si)?.buffs).toEqual(["ultimate_amp"]);
    expect(withGilberta.get(gilberta)?.buffs).toEqual(["arts_susceptibility"]);
    expect(givers("examples/si-mimino-rossi-akekuri.scenario.json", rossi).has(id("Mimino"))).toBe(false);
    // On a Physical ultimate it does count.
    expect([...givers("examples/mimino-chen.scenario.json", id("Chen Qianyu")).keys()]).toEqual([id("Mimino")]);
  });

  it("the longest is pressed first; a buff that ends with its cast lasts as long as the cast", () => {
    const g = ultimateGivers(data, readScenario("examples/variants/si-gilberta-rossi-akekuri.scenario.json"), rossi);
    expect(g.map((x) => x.seconds)).toEqual([...g.map((x) => x.seconds)].sort((a, b) => b - a));
    expect(g.find((x) => x.operator === akekuri)?.seconds).toBeLessThan(20);
  });

  it("a buff the build's potential doesn't unlock is none (Akekuri's team ATK, P3)", () => {
    const s = readScenario("examples/si-mimino-rossi-akekuri.scenario.json");
    const at = (potential: number) => ultimateGivers(data, { ...s, team: s.team.map((b) => (b.operator === akekuri ? { ...b, potential } : b)) }, rossi).some((g) => g.operator === akekuri);
    expect([at(2), at(3)]).toEqual([false, true]);
  });
});

describe("the waiting lists", () => {
  const given = list(battle, ult(si), ult(rossi, { all: [{ ultimate: rossi }, noCryo] }), ult(gilberta, { all: [{ ultimate: gilberta }, { ultimate: rossi }] }), ult(akekuri));

  it("one rule in the first one's place, with what the list asks for the main damage dealer's; the others keep theirs", () => {
    const rules = made(given, [si, gilberta]);
    expect(rules).toEqual([
      battle,
      { when: { all: [{ ultimate: si }, { ultimate: gilberta }, { ultimate: rossi }, noCryo] }, do: [si, gilberta, rossi].map((operator) => ({ operator, cast: "ultimate" })) },
      ult(akekuri),
    ]);
    expect(made(given, [si])).toContainEqual(given.rules[3]);
  });

  it("three givers: the main damage dealer's follows in a rule of its own", () => {
    const [, first, second] = made(given, [si, gilberta, akekuri]);
    expect([first?.do].flat()).toHaveLength(3);
    expect(second).toMatchObject({ when: { all: [{ ultimate: rossi }, { energy: { operator: akekuri, below: 50 } }] }, do: { operator: rossi, cast: "ultimate" } });
    expect(second?.note).toMatch(/^Right after Akekuri's ultimate/);
  });

  it("several rules for the main damage dealer's: any of what they ask, nothing where one asks nothing", () => {
    const stagger: PolicyCue = { stagger: { below: 70 } };
    const two = (b: PolicyCue) => made(list(ult(si), ult(rossi, { all: [{ ultimate: rossi }, noCryo] }), ult(rossi, b)), [si])[0]?.when;
    expect(two({ all: [{ ultimate: rossi }, stagger] })).toEqual({ all: [{ ultimate: si }, { ultimate: rossi }, { any: [noCryo, stagger] }] });
    expect(two({ ultimate: rossi })).toEqual({ all: [{ ultimate: si }, { ultimate: rossi }] });
  });

  it("says why there is none", () => {
    const why = (l: RuleList) => waitingList(data, l, rossi, [si]);
    expect(why(list(ult(rossi)))).toMatch(/no rule for Si's ultimate/);
    expect(why(list({ when: { ultimate: si }, do: [{ operator: si, cast: "ultimate" }, { operator: rossi, cast: "ultimate" }] }))).toMatch(/already presses two/);
    expect(why(list(ult(si), { when: { ultimate: rossi }, do: [{ operator: rossi, cast: "ultimate" }, { operator: rossi, cast: "battle" }] }))).toMatch(/together with something else/);
    expect(why(list({ ...ult(si), set: "a" }, ult(rossi)))).toMatch(/different rule sets/);
  });

  it("one list per set of givers", () => {
    const s = readScenario("examples/variants/si-gilberta-rossi-akekuri.scenario.json");
    const w = waitingLists(data, s, given, rossi);
    expect(w.lists).toHaveLength(2 ** w.givers.length - 1);
    expect(new Set(w.lists.map((l) => l.text)).size).toBe(w.lists.length);
    expect(w.left).toEqual([]);
  });
});

it("says how long the loops take", () => {
  expect(loopsWords(3)).toBe("3 loops to run, 9 to 54 min in all by those measured");
  expect(loopsWords(1)).toBe("1 loop to run, 3 to 18 min in all by those measured");
});

describe("the end kept", () => {
  it("the given list's own unless another is beyond twice the error, then the largest gain", () => {
    expect(keptEnd([{ gain: 0, se: 0 }, { gain: 0.02, se: 0.015 }])).toBe(0);
    expect(keptEnd([{ gain: 0, se: 0 }, { gain: -0.05, se: 0.01 }])).toBe(0);
    expect(keptEnd([{ gain: 0, se: 0 }, { gain: 0.03, se: 0.01 }, { gain: 0.05, se: 0.01 }])).toBe(2);
    expect(keptEnd([{ gain: 0, se: 0 }, { gain: 0.03, se: 0.01 }, { gain: 0.05, se: 0.04 }])).toBe(1);
  });
});
