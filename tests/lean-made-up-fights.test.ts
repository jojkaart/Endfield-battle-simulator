// Who acts when, and whom the player controls, in fights of made-up kits: the lean core against the engine
// (scripts/lean-made-up.ts). A changed timing rule meets cases here that no log and no example has (round 129: a taken
// jump's frame inside a stop, which 364 tests and a measure of every log passed), so lint:changed runs this file for
// one; what the kits' hits do to the enemy is in tests/slow/lean-random-lists.test.ts.
// scans: packages/engine/src/timeline/, packages/engine/src/assumptions.ts, packages/lean/src/compiler/, packages/lean/core/
import { describe, expect, it } from "vitest";
import { builtCore } from "@efsim/lean";
import { playMadeUp } from "../scripts/lean-made-up.ts";

builtCore("checked");

describe("kits made at random", () => {
  it.each(["paths", "control"] as const)("act in 300 fights (%s) as they do in the engine, but where they are meant to differ", (about) => {
    const lines: string[] = [];
    const seeds = Array.from({ length: 300 }, (_, i) => i + 1);
    expect(playMadeUp(seeds, about, (line) => lines.push(line)), lines.join("\n")).toBe(true);
    // Equal fights without a channel said nothing of round 129's fault, which was one.
    if (about === "paths") expect(lines.find((line) => line.startsWith("they had"))).toMatch(/presses with a jump [1-9]\d*, with a channel [1-9]\d*, with a stop [1-9]/);
  });
});
