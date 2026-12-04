// scripts/identity.ts' words (round 32, round 31's own report point 1): which part of the compiled data differs, and
// the readings both sides replay under. The hold-outs' side is tests/holdout-blindness.test.ts'.
import { describe, expect, it } from "vitest";
import { dataPartsLine, engineSourcesLine, parseReadings } from "../scripts/identity.ts";

describe("identity's data parts", () => {
  it("names the sections and, per kit, its fields, saying where only the notes moved", () => {
    const parts = [
      "game 1.7: skills",
      "game 1.7: kits.operators.chr_0027_tangtang.triggers",
      "game 1.7: kits.operators.chr_0027_tangtang.triggers sans notes",
      "game 1.7: kits.operators.chr_0040_sweetpie.buffs",
      "game 1.7: kits.equipment.wpn_x.note",
      "game 1.7: kits.equipment.wpn_x.note sans notes",
    ];
    expect(dataPartsLine([...parts, "game 1.6: kits.operators.chr_0027_tangtang.triggers", "game 1.6: kits.operators.chr_0027_tangtang.triggers sans notes"])).toBe("  data parts that differ: section game 1.7: skills; kits: chr_0027_tangtang (triggers; game 1.6, 1.7); chr_0040_sweetpie (buffs: notes only; game 1.7); wpn_x (note; game 1.7)");
    expect(dataPartsLine([])).toBeNull();
  });

  it("reads --assume's readings and refuses a malformed one", () => {
    expect(parseReadings(["a=x", "b=y"])).toEqual({ a: "x", b: "y" });
    expect(() => parseReadings(["a"])).toThrow(/<id>=<reading>/);
  });
});

// Round 42 (the backlog-after-round-40 point 5): "the same" names the engine sources whose pinned unit tests to run.
describe("identity's engine sources line", () => {
  it("names the changed engine files and the related tests' command, nothing when none changed", () => {
    expect(engineSourcesLine([])).toBeNull();
    expect(engineSourcesLine(["packages/engine/src/timeline/buffs.ts", "packages/engine/src/core.ts"])).toBe(
      "engine sources changed (2): unit tests pin event and state shapes identity doesn't hash; run node scripts/test-inputs.ts --related packages/engine/src/timeline/buffs.ts packages/engine/src/core.ts",
    );
  });
});
