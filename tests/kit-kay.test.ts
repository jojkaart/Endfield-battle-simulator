// Kay (game 1.7; packages/data/kits/operators/chr_0040_sweetpie.json): her Picnic Snacks and talent 2's Picnic Waffle
// give SP when picked up (in-game test 114, the owner, 2026-12-01), under kit assumption kay-pickups: `all` (the
// default: eaten as they land) or `none`. 543f's replay has one ultimate (three snacks) and one Stagger Node waffle.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { logBuffReplay, readLogFixture } from "@efsim/logs";

const ROOT = join(import.meta.dirname, "..");
const data = loadGameData();
const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-543f9273c31e.json"));

/** Kay's SP grants by source at the replay's end. */
function kaySp(assume: Readonly<Record<string, string>>): Record<string, number> {
  const { replay } = logBuffReplay(data, fx, { assume });
  const end = replay.stateAt(Math.max(...replay.hits.map((h) => h.frame)));
  return Object.fromEntries(Object.entries(end.spGained["chr_0040_sweetpie"] ?? {}).filter(([k]) => k.startsWith("kit:")));
}

describe("Kay's pickups (kay-pickups)", () => {
  it("defaults to all (test 114), the waffle's cooldown from talent 2", () => {
    const a = (data.kits.operators["chr_0040_sweetpie"]?.assumptions ?? []).find((x) => x.id === "kay-pickups");
    expect(a?.default).toBe("all");
    expect(Object.keys(a?.readings ?? {}).sort()).toEqual(["all", "none"]);
  });

  it("all: the ultimate's three snacks and a waffle at a Stagger Node give SP; none: no pickup SP", () => {
    expect(kaySp({})).toEqual({ "kit:snacks": 30, "kit:waffle_node": 10 });
    expect(kaySp({ "kay-pickups": "none" })).toEqual({});
  });
});
