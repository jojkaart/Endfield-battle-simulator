// @efsim/data operatorId: display names to ids for scripts (round 6: a check ran on Gilberta's id meant for Arcane's).
import { describe, expect, it } from "vitest";
import { loadGameData, operatorId } from "@efsim/data";
import { devFixtures } from "@efsim/logs";

const data = loadGameData();

describe("operatorId", () => {
  it("takes an id, a display name in any case, or a unique part", () => {
    expect(operatorId(data, "chr_0032_lizhiyan")).toBe("chr_0032_lizhiyan");
    expect(operatorId(data, "Arcane")).toBe("chr_0032_lizhiyan");
    expect(operatorId(data, "gilberta")).toBe("chr_0013_aglina");
    expect(operatorId(data, "lizhiyan")).toBe("chr_0032_lizhiyan");
  });

  it("refuses an unknown or ambiguous name, naming the candidates", () => {
    expect(() => operatorId(data, "nobody-called-this")).toThrow(/no operator/);
    expect(() => operatorId(data, "Endministrator")).toThrow(/names 2 operators: .*chr_0002_endminm/);
  });

  it("lets devFixtures take names", () => {
    const byName = devFixtures({ ids: ["0eef", "4e5e"], withAllOperators: ["Arcane"] }).map((d) => d.id);
    const byId = devFixtures({ ids: ["0eef", "4e5e"], withAllOperators: ["chr_0032_lizhiyan"] }).map((d) => d.id);
    expect(byName).toEqual(byId);
  });

  it("devFixtures' withAllOperators keeps the teams with every one, withAnyOperator those with one (round 52, the round-51-energy report point 3)", () => {
    const ops = ["Arcane", "Rossi", "Si"];
    const all = devFixtures({ withAllOperators: ops });
    const any = devFixtures({ withAnyOperator: ops });
    const each = ops.map((op) => new Set(devFixtures({ withAllOperators: [op] }).map((d) => d.id)));
    expect(any.map((d) => d.id).sort()).toEqual([...new Set(each.flatMap((s) => [...s]))].sort());
    expect(all.every((d) => each.every((s) => s.has(d.id)))).toBe(true);
    expect(any.length).toBeGreaterThan(all.length);
  });
});
