// A kit hit's Stagger is its skill table's value, never the default a buff or projectile file carries for a parameter its
// creator overrides (round 124: Arcane's last combo laser had the buff's unused 10 for the table's 0, Kay's combo none of
// its 5). scripts/probes/stagger/kit-stagger.ts checks the kits against the tables and against the logged Stagger bars.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readScenario } from "@efsim/cli";
import { loadGameData } from "@efsim/data";
import { advance, createContext, init, replayCast, type GameData } from "@efsim/engine";

const data = loadGameData();
const COMBO = "chr_0040_sweetpie_combo_skill";
const KAY = "chr_0040_sweetpie";

/** The `poise` of every object of a kit that is a hit (it has frames), with its id. */
function staggers(x: unknown): { readonly id: string; readonly poise: unknown }[] {
  if (Array.isArray(x)) return x.flatMap(staggers);
  if (!x || typeof x !== "object") return [];
  const o = x as Readonly<Record<string, unknown>>;
  const own = o["poise"] !== undefined && Array.isArray(o["frames"]) ? [{ id: String(o["id"]), poise: o["poise"] }] : [];
  return [...own, ...Object.values(o).flatMap(staggers)];
}

/** What Kay's combo takes off the enemy's Stagger bar, alone on the field. */
function taken(game: GameData, path: string): number {
  const full = readScenario(join(import.meta.dirname, "../examples/typhoeus-arcane-liino-kay.scenario.json"));
  const kay = full.team.find((b) => b.operator === KAY);
  if (!kay) throw new Error("no Kay in the example");
  const ctx = createContext(game, { ...full, team: [kay], controlled: KAY, rotation: [], options: { crit: "never", assume: { "kay-combo-path": path } } });
  const start = init(ctx);
  return start.stagger.poise - advance(ctx, replayCast(ctx, start, KAY, COMBO, 30, {}), 30 + 40).stagger.poise;
}

describe("a kit hit's Stagger", () => {
  it("is never a number written in a kit", () => {
    const written = Object.entries(data.kits.operators).flatMap(([op, kit]) => staggers(kit).filter((h) => typeof h.poise === "number").map((h) => `${op} ${h.id}`));
    expect(written).toEqual([]);
  });

  it("Arcane's last combo laser: the table's poise_laser, 0", () => {
    const laser = staggers(data.kits.operators["chr_0032_lizhiyan"]).filter((h) => h.id === "laser_final");
    expect(laser.map((h) => h.poise)).toEqual(["poise_laser"]);
    expect(data.skills["chr_0032_lizhiyan_combo_skill"]?.levels.map((l) => l.blackboard["poise_laser"]).every((v) => v === 0)).toBe(true);
  });

  it.each(["far", "mid", "near"])("Kay's combo deals its table's 5 on the %s path", (path) => {
    expect(taken(data, path)).toBeCloseTo(5, 6);
  });
});
