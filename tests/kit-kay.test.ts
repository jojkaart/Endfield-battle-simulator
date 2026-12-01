// Kay (game 1.7; packages/data/kits/operators/chr_0040_sweetpie.json): her Picnic Snacks and talent 2's Picnic Waffle
// give SP when picked up (in-game test 114, the owner, 2026-12-01), under kit assumption kay-pickups: `none` (the
// default: a pickup is rare and costs basic attacks, the owner 2026-12-01) or `all` (the upper bound: eaten as they
// land, free). 543f's replay has one ultimate (three snacks) and one Stagger Node waffle.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { logBuffReplay, readLogFixture } from "@efsim/logs";

const ROOT = join(import.meta.dirname, "..");
const data = loadGameData();
const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-543f9273c31e.json"));

/** The pickups' SP grants by source at the replay's end, and who obtained them (the controlled operator who touched). */
function pickupSp(assume: Readonly<Record<string, string>>): { readonly sp: Record<string, number>; readonly by: string[] } {
  const { replay } = logBuffReplay(data, fx, { assume });
  const end = replay.stateAt(Math.max(...replay.hits.map((h) => h.frame)));
  const sp: Record<string, number> = {};
  const by = new Set<string>();
  for (const [op, sources] of Object.entries(end?.spGained ?? {}))
    for (const [k, v] of Object.entries(sources)) {
      if (!/^kit:(snacks|waffle_)/.test(k)) continue;
      sp[k] = (sp[k] ?? 0) + v;
      by.add(op);
    }
  return { sp, by: [...by] };
}

describe("Kay's pickups (kay-pickups)", () => {
  it("defaults to none (the owner, 2026-12-01: rarely picked up at once), all the upper bound", () => {
    const a = (data.kits.operators["chr_0040_sweetpie"]?.assumptions ?? []).find((x) => x.id === "kay-pickups");
    expect(a?.default).toBe("none");
    expect(Object.keys(a?.readings ?? {}).sort()).toEqual(["all", "none"]);
  });

  it("all: the ultimate's three snacks and a waffle at a Stagger Node give SP, obtained by the controlled operator; none: no pickup SP", () => {
    const all = pickupSp({ "kay-pickups": "all" });
    expect(all.sp).toEqual({ "kit:snacks": 30, "kit:waffle_node": 10 });
    // Not Kay's own obtain (the snack's ObtainCostAction is on the toucher): her Sweet Deal's OnObtainAtb doesn't fire.
    expect(all.by).not.toContain("chr_0040_sweetpie");
    expect(pickupSp({}).sp).toEqual({});
  });
});
