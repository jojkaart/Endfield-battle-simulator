// Arcane's combo cut short by her own ultimate (round 134).
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readScenario } from "@efsim/cli";
import { loadGameData } from "@efsim/data";
import { createContext, init, landedHits, replayCast } from "@efsim/engine";

const data = loadGameData();
const ARCANE = "chr_0032_lizhiyan";

describe("Arcane's combo", () => {
  // The buff that hits, and that holds the Susceptibility, is made on the combo's frame 9.
  it.each([[1, 0], [4, 0], [30, 1]])("her ultimate %i frames after its start: %i hit and Susceptibility", (later, comes) => {
    const full = readScenario(join(import.meta.dirname, "../examples/typhoeus-arcane-liino-kay.scenario.json"));
    const team = full.team.filter((b) => b.operator === ARCANE);
    const ctx = createContext(data, { ...full, team, controlled: ARCANE, rotation: [], options: { crit: "never" } });
    const combo = replayCast(ctx, init(ctx), ARCANE, `${ARCANE}_combo_skill`, 30, {});
    const after = replayCast(ctx, combo, ARCANE, `${ARCANE}_ultimate_skill`, 30 + later, {});
    const next = replayCast(ctx, after, ARCANE, `${ARCANE}_attack1`, 30 + 150, {});
    expect(landedHits(next).filter((h) => h.hitId === "touch")).toHaveLength(comes);
    expect(next.buffs.filter((b) => b.id === "doubles_susceptibility")).toHaveLength(comes);
  });
});
