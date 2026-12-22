// What the lean core refuses, and in which words (docs/design/lean-core.md, principle 9): a kit's feature the compiler
// doesn't know, a compiled fight the core reads otherwise than it was written, and a stop in the middle of a fight.
// scans: packages/lean/
import { describe, expect, it } from "vitest";
import { LeanCore, amountOf, builtCore, compileFight, compileRules, type Part } from "@efsim/lean";
import type { KitTrigger, PolicyCue, PolicyStep } from "@efsim/engine";
import { census } from "../scripts/lean.ts";
import { play, type Act } from "./helpers/lean-rules.ts";
import { fightWithoutHitStops, leavesOf, withLeaf } from "./helpers/lean.ts";

builtCore();
const fight = fightWithoutHitStops();
const { model, names, folded } = compileFight(fight.data, fight.scenario);
const rules = compileRules(names, fight.list);
const load = (changed: object) => new LeanCore(changed).play([1], { rules });
const changed = (path: (string | number)[], value: unknown) => withLeaf(model, path, value) as object;

describe("the kit compiler", () => {
  const playing = (act: Partial<Act>) => () => play({ a: { skills: { strike: { kind: "battle", ...act } } } }, []);

  it("refuses a field it doesn't know by the kit's part and the field's name", () => {
    expect(playing({ madeUp: 1 } as object)).toThrow("skill a.strike: skill.madeUp isn't supported");
    expect(playing({ hits: [{ madeUp: 1 } as object] })).toThrow("skill a.strike hit 1: hit.madeUp isn't supported");
  });

  it("refuses what a rule of the core would be needed for", () => {
    expect(playing({ hits: [{ applies: [{ kind: "physicalStatus", status: "crush" }] }] })).toThrow("physical status crush isn't supported");
    expect(playing({ hits: [{ if: { enemyStaggered: true } }] })).toThrow("hit.if isn't supported");
  });

  it("refuses an operator's own hit-stop, waiting for the port of round 91's rules", () => {
    const stop = { id: "stop", on: { event: "cast" }, by: "self", do: [{ kind: "timeDilation", scales: [0, 0], operator: true }] } as unknown as KitTrigger;
    expect(() => play({ a: { skills: { strike: { kind: "battle" } }, triggers: [stop] } }, [])).toThrow("trigger stop: an operator's own hit-stop isn't supported");
  });

  it("refuses what it doesn't know of a rule list, in the list, a rule or a step", () => {
    const [si] = names.operators as [string];
    const other = names.operators.find((_, i) => i !== names.controlled) as string;
    const list = (when: PolicyCue, step: PolicyStep, more: object = {}) => () => compileRules(names, { opener: [], rules: [{ when, do: step }], ...more });
    const press: PolicyStep = { operator: si, cast: "battle" };
    expect(list({ staggered: true }, press)).not.toThrow();
    expect(list({ staggered: true }, press, { filler: "dive" })).toThrow("the rule list: filler dive");
    expect(list({ staggered: true }, press, { madeUp: 1 })).toThrow("the rule list: list.madeUp");
    expect(list({ staggered: true }, { ...press, madeUp: 1 } as PolicyStep)).toThrow("rule 1: step.madeUp");
    expect(list({ staggered: true }, { operator: other, cast: "basic" })).toThrow(`rule 1: a basic attack of ${other}, whom the player doesn't control`);
    expect(list({ staggered: true }, { ...press, shows: "Made up" })).toThrow("that shows Made up, no skill of theirs");
    expect(list({ buff: { operator: si, buff: "made_up" } }, press)).toThrow("rule 1: buff made_up of");
  });

  it("takes every kit there is or says what it lacks for it", () => {
    const kits = [...census(fight)];
    expect(kits.length).toBeGreaterThan(140);
    expect(kits.filter(([, lacks]) => lacks.size === 0).length).toBeGreaterThan(60);
  });
});

describe("the border", () => {
  it("refuses a field the core doesn't have, one it misses and a word it doesn't know, each by its place", () => {
    const { controlled: _controlled, ...without } = model as Record<string, unknown>;
    expect(() => load(changed(["enemy", "madeUp"], 1))).toThrow(/the lean core stopped: .*enemy.*madeUp/s);
    expect(() => load(without)).toThrow(/the lean core stopped: .*controlled/s);
    expect(() => load(changed(["skills", 0, "kind"], "madeUp"))).toThrow(/the lean core stopped: .*skills\[0\]\.kind.*madeUp/s);
  });

  it("refuses a number that is none before it crosses", () => {
    expect(() => load(changed(["sp", "max"], Number.NaN))).toThrow("the compiled fight has NaN at max");
    expect(() => load(changed(["sp", "max"], undefined))).toThrow("the compiled fight has undefined at max");
  });

  it("says why a fight stopped, and plays the next one as if nothing had happened", () => {
    const core = new LeanCore(model);
    const before = core.play([1], { rules });
    expect(() => core.play([1], { presses: [[0, 9999]] })).toThrow(/the lean core stopped: .*out of bounds/s);
    expect(core.play([1], { rules })).toEqual(before);
    expect(() => core.play([1], { presses: [[9, 0], [3, 0]] })).toThrow("a press at frame 3 comes after frame 9 or the fight's end");
  });
});

describe("the parts of a folded number", () => {
  it("make the number the core gets, for every damage class and every hit", () => {
    const { classes, hits } = model as { readonly classes: readonly { readonly start: Record<string, number> }[]; readonly hits: readonly { readonly damage: { readonly strength?: { readonly fixed?: number } } }[] };
    expect(folded.classes.map((zones) => Object.fromEntries(Object.entries(zones).map(([zone, of]) => [zone, amountOf(of)])))).toEqual(classes.map(({ start }) => start));
    const fixed = hits.flatMap(({ damage }, i) => (damage.strength?.fixed === undefined ? [] : [[damage.strength.fixed, amountOf(folded.hits[i]?.strength as Part)]]));
    expect(fixed.length).toBeGreaterThan(20);
    expect(fixed.map(([sent]) => sent)).toEqual(fixed.map(([, parts]) => parts));
  });

  it("have a name each", () => {
    const words = leavesOf(folded).filter(({ path }) => path.at(-1) === "what");
    expect(words.length).toBeGreaterThan(100);
    expect(words.filter(({ value }) => typeof value !== "string" || value === "")).toEqual([]);
  });
});
