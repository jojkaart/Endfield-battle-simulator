// Liino's soundwave reach in the log check (round 61, kit assumption liino-soundwave-reach): choices.ts decides each
// Vocalist tick's choose from her weapon's Medicant layers the log lists on her teammates (a `since` within the
// soundwave's flight of the tick's logged cast event): two or more teammates reached, the team option; one, the
// controlled one; none, nobody. A log listing no Medicant layer decides nothing.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { chooseDecisions, loggedChoices } from "@efsim/logs";
import { chooseLines } from "../packages/cli/src/commands/kit.ts";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();
const reach = (id: string) => loggedChoices(data, devFixture(id)).filter((c) => c.owner === "chr_0035_liino" && c.trigger === "stance_song");

describe("Liino: whom each Vocalist tick reached, from the listing", () => {
  it("bdf2 (verified): 8 ticks, 4 the team's, 2 the controlled operator's, 1 nobody's, 1 undecided (one teammate seen)", () => {
    const cs = reach("bdf2");
    // The choose's options: 0 heals the team, 1 the controlled operator, 2 nobody (chr_0035_liino.json stance_song).
    expect([0, 1, 2].map((o) => cs.filter((c) => c.option === o).length)).toEqual([4, 2, 1]);
    expect(cs.every((c) => c.place.length === 1 && c.place[0] === 1 && c.to - c.from === 80)).toBe(true);
  });

  it("1d91 lists none of her buffs: nothing decided (the ticks roll)", () => {
    expect(reach("1d91")).toEqual([]);
  });
});

// Round 62 (the round-61-liino report point 1): whether the log decides a choose, without a fixture, as `efsim kit
// --chooses` and lint:changed print it.
describe("which kit chooses the log decides (choices.ts chooseDecisions)", () => {
  const liino = data.kits.operators["chr_0035_liino"] as NonNullable<(typeof data.kits.operators)[string]>;
  const decided = (kit: Pick<typeof liino, "buffs" | "triggers">, id: string) => chooseDecisions(kit, kit.triggers.find((t) => t.id === id) as (typeof kit.triggers)[number]).map((d) => [d.where, d.decided]);
  it("her tick choose is read from the listing only with her Medicant weapon worn; her Cosmovoice beats' and first beat's roll", () => {
    expect(decided(liino, "stance_song")).toEqual([["do[1]", "rolls"]]);
    const weapon = data.kits.equipment["wpn_lance_0014"] as NonNullable<(typeof data.kits.equipment)[string]>;
    expect(decided({ buffs: [...liino.buffs, ...weapon.buffs], triggers: [...liino.triggers, ...weapon.triggers] }, "stance_song")).toEqual([["do[1]", "tick"]]);
    expect(decided(liino, "cosmovoice_beat")).toEqual([["do[2]", "rolls"]]);
    expect(decided(liino, "first_beat_heal")).toEqual([["do[1]", "rolls"]]);
    const lines = chooseLines(data, "Liino");
    expect(lines).toContainEqual(expect.stringMatching(/^chr_0035_liino stance_song do\[1\]: log-decided \(tick\): with wpn_lance_0014.* worn: /));
    expect(lines).toContainEqual(expect.stringMatching(/^chr_0035_liino cosmovoice_beat do\[2\]: rolls in the log check .*clocks of the hidden holds/));
  });
  it("Purrchena's cast triggers' chooses are read from her logged hits", () => {
    const purr = data.kits.operators["chr_0038_purrche"] as NonNullable<(typeof data.kits.operators)[string]>;
    expect(decided(purr, "giftbox")).toEqual([["do[2]", "cast"]]);
    expect(decided(purr, "ult_rolls").every(([, d]) => d === "cast")).toBe(true);
  });
});
