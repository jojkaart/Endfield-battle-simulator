// engine model.ts windowCombos: the combo skills a combo window gates (round 58, the round-57-combo-windows report
// point 3: a probe's `kind === "combo"` read Camille's windowless Hunter Pursuit as her combo, and her ready frame 0).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { windowCombos } from "@efsim/engine";

const data = loadGameData();

describe("windowCombos", () => {
  it("leaves out a combo-kind skill cast without a window (Camille's Hunter Pursuit)", () => {
    const kit = data.kits.operators["chr_0033_camille"];
    const combos = kit?.skills.filter((s) => s.kind === "combo") ?? [];
    const windowless = combos.filter((s) => s.comboWindow === false);
    expect(windowless.length).toBeGreaterThan(0);
    const gated = windowCombos(kit).map((s) => s.skillId);
    expect(gated.length).toBeGreaterThan(0);
    for (const s of windowless) expect(gated).not.toContain(s.skillId);
    expect(gated).toEqual(combos.filter((s) => s.comboWindow !== false).map((s) => s.skillId));
  });

  it("is every combo skill of a kit with no windowless one, and none of a missing kit", () => {
    const kit = data.kits.operators["chr_0036_jsspsi"];
    expect(windowCombos(kit).map((s) => s.skillId)).toEqual((kit?.skills ?? []).filter((s) => s.kind === "combo").map((s) => s.skillId));
    expect(windowCombos(undefined)).toEqual([]);
  });
});
