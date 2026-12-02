// scripts/identity.ts' words (round 32, round 31's own report point 1): which part of the compiled data differs, and
// the readings both sides replay under. The hold-outs' side is tests/holdout-blindness.test.ts'.
import { describe, expect, it } from "vitest";
import { dataPartsLine, parseReadings } from "../scripts/identity.ts";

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
    expect(dataPartsLine(parts)).toBe("  data parts that differ: section game 1.7: skills; kits: chr_0027_tangtang (1.7) (triggers); chr_0040_sweetpie (1.7) (buffs: notes only); wpn_x (1.7) (note)");
    expect(dataPartsLine([])).toBeNull();
  });

  it("reads --assume's readings and refuses a malformed one", () => {
    expect(parseReadings(["a=x", "b=y"])).toEqual({ a: "x", b: "y" });
    expect(() => parseReadings(["a"])).toThrow(/<id>=<reading>/);
  });
});
