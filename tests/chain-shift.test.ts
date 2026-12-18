// clock.ts shiftOperator keeps every ChainStep field (round 70, the round-69-cast-locks report point 4): it rebuilds a
// chain step field by field, so a new ChainStep field (round 69's windowEnd) was dropped by every operator's clock
// shift until the copy named it, and no test noticed. The step below is a Required<ChainStep>: a new field fails this
// file's typecheck until it is set here, and then the shift must keep it.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createContext, init, type Build, type ChainStep, type TimelineState } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { shiftOperator } from "../packages/engine/src/timeline/clock.ts";

const data = loadGameData();
const build = JSON.parse(readFileSync(new URL("../examples/laevatain-forgeborn.json", import.meta.url), "utf8")) as Build;
const op = build.operator;

describe("shiftOperator and a chain step", () => {
  it("keeps every ChainStep field, its alternatives' too, each frame shifted", () => {
    const ctx = createContext(data, { team: [build], target: { enemy: "eny_0051_rodin", level: 90 }, durationFrames: 600, rotation: [], options: { crit: "never" } });
    const step: Required<ChainStep> = { skill: "x_attack2", from: 100, until: 130, windowEnd: 120 };
    const base = init(ctx);
    const st: TimelineState = { ...base, chainNext: { ...base.chainNext, [op]: { ...step, alternatives: [{ ...step, skill: "x_attack3" }] } } };
    const shifted = shiftOperator(st, op, 50, 10).chainNext[op];
    expect(Object.keys(shifted ?? {}).sort()).toEqual([...Object.keys(step), "alternatives"].sort());
    expect(shifted).toEqual({ skill: "x_attack2", from: 110, until: 140, windowEnd: 130, alternatives: [{ skill: "x_attack3", from: 110, until: 140, windowEnd: 130 }] });
  });
});
