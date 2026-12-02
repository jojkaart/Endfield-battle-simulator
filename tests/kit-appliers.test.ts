// Round 30 (the round-31 Liino report point 1): which kit hits and triggers apply each game buff (scripts/kit-appliers.ts),
// and what an edit changed of that. Liino's finale was given her stance's game buff from a new hit, and the log check's
// cast inference from that game buff's listing moved af7b and 4d60 by hundreds of plain hits, seen only in a measure.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { applierChanges, gameBuffAppliers } from "../scripts/kit-appliers.ts";

const kit = (finaleBuffs: unknown[]) => ({
  buffs: [
    { id: "stance", gameBuff: "buff_atkup" },
    { id: "cosmo_atk", gameBuff: "buff_atkup" },
    { id: "marker", gameBuff: null },
  ],
  skills: [
    { skillId: "normal", hits: [{ id: "projhit", buffs: [{ buff: "stance", beforeDamage: true }] }] },
    { skillId: "ult", hits: [{ id: "finale", buffs: finaleBuffs }] },
  ],
  triggers: [
    { id: "start", on: { event: "cast" }, do: [{ kind: "buff", buff: "cosmo_atk" }, { kind: "buff", buff: "marker" }] },
    { id: "end", on: { event: "buffTick", buff: "stance" }, if: { buffActive: "stance" }, do: [{ kind: "endBuff", buff: "stance" }] },
  ],
});

describe("a kit's game-buff appliers", () => {
  it("names each hit and trigger that applies a kit buff with a game buff, not those that end, read or tick it", () => {
    expect(gameBuffAppliers(kit([]))).toEqual(new Map([["buff_atkup", ["skill normal hit projhit (kit buff stance)", "trigger start (kit buff cosmo_atk)"]]]));
  });

  it("says which appliers an edit added: a log-only correction on an existing game buff", () => {
    const lines = applierChanges("chr_x.json", kit([]), kit([{ buff: "cosmo_atk", beforeDamage: true }]));
    expect(lines).toEqual(["chr_x.json:", "  buff_atkup: 2 → 3 applier(s)", "    + skill ult hit finale (kit buff cosmo_atk)"]);
    // A kit buff of its own (no game buff) changes nothing the check infers from.
    expect(applierChanges("chr_x.json", kit([]), kit([{ buff: "marker" }]))).toEqual([]);
  });

  it("reads a real kit file", () => {
    const liino = gameBuffAppliers(JSON.parse(readFileSync(new URL("../packages/data/kits/operators/chr_0035_liino.json", import.meta.url), "utf8")));
    expect(liino.get("buff_chr_0035_liino_atkup")).toContain("skill chr_0035_liino_normal_skill hit projhit (kit buff vocalist_stance)");
  });
});
