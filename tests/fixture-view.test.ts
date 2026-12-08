// `efsim zmdlogs fixture` (round 50, the round-49-combo-gates report point 4): a development fixture by its id,
// whatever its directory, its JSON, a jq expression or the logged hits and casts around a moment; a hold-out refused.
import { describe, expect, it } from "vitest";
import fixture, { aroundLines, FIXTURE_FIELDS } from "../packages/cli/src/commands/zmdlogs/fixture.ts";
import type { LogFixture } from "@efsim/logs";

const ctx = (args: string[], values: Record<string, unknown> = {}) => ({ args, values }) as unknown as Parameters<typeof fixture.run>[0];

describe("zmdlogs fixture", () => {
  it("lists the logged hits and casts around a moment in time order", () => {
    const hit = (t: number, event: string, extra: object = {}) => ({ t, operator: "chr_a", event, value: 10, crit: null, element: null, effects: [], boundaryEffects: [], unquantified: [], ...extra });
    const fx = { hits: [hit(800, "early"), hit(1500, "late", { crit: true, element: "heat", poise: { dealt: 5, bar: 10 } }), hit(1100, "mid")], casts: [{ t: 1000, operator: "chr_b", skill: "chr_b_combo_skill" }] } as unknown as LogFixture;
    expect(aroundLines(fx, 1.2, 0.3)).toEqual(["   1.000  CAST  chr_b chr_b_combo_skill", "   1.100  HIT   chr_a mid 10", "   1.500  HIT   chr_a late 10 crit heat stagger 5"]);
  });
  it("reads a development fixture by id, its path, a jq expression and a moment", async () => {
    expect(await fixture.run(ctx(["9c6e"], { path: true }))).toBe("fixtures/pending/zmdlogs-9c6e97486a9d.json\n");
    expect(await fixture.run(ctx(["9c6e"], { jq: ".team | length" }))).toBe("4\n");
    expect(await fixture.run(ctx(["9c6e"], { around: "48.384", span: "0.01" }))).toMatch(/^fixtures\/pending\/zmdlogs-9c6e97486a9d\.json: the logged hits and casts within 0\.01 s of 48\.384 s[\s\S]*CAST {2}chr_0034_typhoea chr_0034_typhoea_normal_skill/);
  });
  it("names the record fields in its help, every key a development fixture's records carry (the round-61-arcane report point 5)", async () => {
    expect(fixture.usage).toMatch(/hits\[\]: t \(ms\), operator \(id\)[\s\S]*value \(damage\)/);
    expect(fixture.usage).toMatch(/casts\[\]: t \(ms\), operator \(id\), skill/);
    const fx = JSON.parse((await fixture.run(ctx(["9c6e"]))).split("\n").slice(1).join("\n")) as LogFixture;
    const keys = (rows: readonly object[]) => [...new Set(rows.flatMap((r) => Object.keys(r)))];
    expect(keys([fx]).filter((k) => !(k in FIXTURE_FIELDS.fixture))).toEqual([]);
    expect(keys(fx.hits).filter((k) => !(k in FIXTURE_FIELDS.hits))).toEqual([]);
    expect(keys(fx.casts ?? []).filter((k) => !(k in FIXTURE_FIELDS.casts))).toEqual([]);
    expect(keys(fx.hits.flatMap((h) => h.effects)).filter((k) => !(k in FIXTURE_FIELDS.effects))).toEqual([]);
  });
  it("refuses a hold-out unread", async () => {
    await expect(Promise.resolve().then(() => fixture.run(ctx(["fixtures/holdout/zmdlogs-000000000000.json"])))).rejects.toThrow(/hold-out/);
  });
});
