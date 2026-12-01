// `efsim gamedata diff <version> <version>` (packages/cli/src/gamedatadiff.ts): what a patch changes in the compiled
// data, section by section and key by key (the Kay report point 2). Synthetic records, then the two kept versions.
import { describe, expect, it } from "vitest";
import { diffLines, gameDataDiff, gameDataSections, leafChanges, sectionDiff } from "../packages/cli/src/gamedatadiff.ts";

describe("gamedata diff", () => {
  it("names each changed leaf by its path, and a section's keys added, removed and changed", () => {
    expect(leafChanges({ a: 1, b: [1, 2], c: { d: "x" } }, { a: 1, b: [1, 3, 4], c: {} })).toEqual([
      { path: ".b[1]", before: 2, after: 3 },
      { path: ".b[2]", before: undefined, after: 4 },
      { path: ".c.d", before: "x", after: undefined },
    ]);
    const d = sectionDiff("skills", { s1: { cd: 1 }, s2: { cd: 2 } }, { s2: { cd: 3 }, s3: { cd: 1 } });
    expect(d).toMatchObject({ added: ["s3"], removed: ["s1"], changed: [{ key: "s2", leaves: [{ path: ".cd", before: 2, after: 3 }] }] });
    expect(diffLines([d])).toEqual(["skills: 1 added, 1 removed, 1 changed", "  added: s3", "  removed: s1", "  s2: .cd 2 → 3"]);
    expect(diffLines([sectionDiff("x", { a: {} }, { a: {} })])).toEqual(["nothing differs"]);
    // kits by kind; a value section (constants) as one key.
    const s = gameDataSections({ kits: { operators: { k: { v: 1 } } }, constants: { atk: 1 }, provenance: {} }, { kits: { operators: { k: { v: 2 } } }, constants: { atk: 2 }, provenance: { x: 1 } });
    expect(s.map((x) => x.section)).toEqual(["constants", "kits.operators"]);
  });

  it("between the kept versions: Kay and her weapons added in 1.7, Lustrous Carmine's buffs a stack group there", () => {
    const text = gameDataDiff("1.6", "1.7", { only: "kits.equipment" });
    expect(text).toMatch(/^gamedata diff: game 1\.6 \(rmxlinux 8b955ea, 555me 2737bc0\) → game 1\.7/);
    expect(text).toContain("added: wpn_lance_0017, wpn_lance_0018");
    expect(text).toMatch(/wpn_lance_0007: .*stackGroup/);
  });
});
