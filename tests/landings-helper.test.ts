// tests/helpers/landings.ts: a kit buff matched by owner and id, the owner an operator id or name (kitBuffKey's spec).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { hasKitBuff, kitBuffValue } from "./helpers/landings.ts";

const data = loadGameData();
const mods = [
  { kitBuff: { owner: "chr_0021_whiten", id: "suit_atk02.edge" }, value: 0.2 },
  { kitBuff: { owner: "chr_0021_whiten", id: "suit_atk02.edge" }, value: 0.2 },
  { kitBuff: { owner: "chr_0036_jsspsi", id: "suit_atk02.edge" }, value: 0.2 },
  { value: 0.1 },
];

describe("tests/helpers/landings.ts", () => {
  it("checks the owner: the same gear's buff on another wearer is not this one's", () => {
    expect(kitBuffValue(mods, "chr_0021_whiten:suit_atk02.edge")).toBeCloseTo(0.4);
    expect(kitBuffValue(mods, "chr_0036_jsspsi:suit_atk02.edge")).toBeCloseTo(0.2);
    expect(hasKitBuff(mods, "chr_0011_seraph:suit_atk02.edge")).toBe(false);
    expect(hasKitBuff(undefined, "chr_0021_whiten:suit_atk02.edge")).toBe(false);
  });

  it("resolves an operator's name with data, and refuses a name without it", () => {
    expect(kitBuffValue(mods, "Estella:suit_atk02.edge", data)).toBeCloseTo(0.4);
    expect(() => hasKitBuff(mods, "Estella:suit_atk02.edge")).toThrow(/needs data/);
    expect(() => hasKitBuff(mods, "suit_atk02.edge")).toThrow(/owner:id/);
  });
});
