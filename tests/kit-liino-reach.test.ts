// Liino's soundwave reach in the log check (round 61, kit assumption liino-soundwave-reach): choices.ts decides each
// Vocalist tick's choose from her weapon's Medicant layers the log lists on her teammates (a `since` within the
// soundwave's flight of the tick's logged cast event): two or more teammates reached, the team option; one, the
// controlled one; none, nobody. A log listing no Medicant layer decides nothing.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { loggedChoices } from "@efsim/logs";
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
