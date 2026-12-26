// Arcane's combo cut short by her own ultimate (round 134).
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readScenario } from "@efsim/cli";
import { loadGameData } from "@efsim/data";
import { createContext, init, landedHits, replayCast } from "@efsim/engine";

const data = loadGameData();
const ARCANE = "chr_0032_lizhiyan";

describe("Arcane's combo", () => {
  // The data makes the buff that hits on the combo's frame 9; in the logs her ultimate 0 to 7 frames after the combo's
  // start (e82d 5.46 s, af7b 66.72 s, db87 11.52 s) still finds the hit, as its stop ends.
  it.each([1, 4, 20])("her ultimate %i frames after its start keeps the Tactical Doubles hit", (later) => {
    const full = readScenario(join(import.meta.dirname, "../examples/typhoeus-arcane-liino-kay.scenario.json"));
    const team = full.team.filter((b) => b.operator === ARCANE);
    const ctx = createContext(data, { ...full, team, controlled: ARCANE, rotation: [], options: { crit: "never" } });
    const combo = replayCast(ctx, init(ctx), ARCANE, `${ARCANE}_combo_skill`, 30, {});
    const after = replayCast(ctx, combo, ARCANE, `${ARCANE}_ultimate_skill`, 30 + later, {});
    const next = replayCast(ctx, after, ARCANE, `${ARCANE}_attack1`, 30 + 150, {});
    expect(landedHits(next).filter((h) => h.hitId === "touch")).toHaveLength(1);
  });
});
