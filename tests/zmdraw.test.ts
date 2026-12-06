// The raw ZMDLogs detail cache and `efsim zmdlogs raw` (packages/logs/src/zmdraw.ts), on a synthetic detail, with the
// cache in a temporary folder and no network.
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { readLogSplit } from "../packages/logs/src/logs.ts";
import { battleIdOf, buffLanesAgainstListing, formatRaw, rawDetail, rawDir, rawLaneSummary } from "../packages/logs/src/zmdraw.ts";
import raw from "../packages/cli/src/commands/zmdlogs/raw.ts";

const dir = mkdtempSync(join(tmpdir(), "efsim-raw-"));
const before = process.env["EFSIM_CACHE_DIR"];
process.env["EFSIM_CACHE_DIR"] = dir;
afterAll(() => {
  if (before === undefined) delete process.env["EFSIM_CACHE_DIR"];
  else process.env["EFSIM_CACHE_DIR"] = before;
  rmSync(dir, { recursive: true, force: true });
});

const detail = {
  battle: { id: "btl_upload_aaaaaaaaaaaa" },
  timelineEvents: [
    { laneType: "buff", eventKey: "buff_chr_0036_jsspsi_talent1_speedup::1", sourceCharacterKey: "chr_0036_jsspsi", targetCharacterKey: "chr_0036_jsspsi", targetEnemyKey: null, actualStartMsFromStart: 1000, actualEndMsFromStart: 6000, effects: [], dynamicEffects: [] },
    { laneType: "skill", eventKey: "chr_0036_jsspsi_normal_skill_burst", sourceCharacterKey: "chr_0036_jsspsi", targetCharacterKey: "eny_x", tsMsFromStart: 2000, value: 900, poiseDamage: { value: -10, current_value: 50, orig_source: "chr_0036_jsspsi_normal_skill_2" } },
  ],
};

describe("raw battle details", () => {
  it("fetches a detail once, then reads it from the cache", async () => {
    let calls = 0;
    const fetch = async () => {
      calls++;
      return detail;
    };
    expect((await rawDetail("btl_upload_aaaaaaaaaaaa", fetch)).fetched).toBe(true);
    expect((await rawDetail("btl_upload_aaaaaaaaaaaa", fetch)).fetched).toBe(false);
    expect(calls).toBe(1);
    expect(existsSync(join(rawDir(), "btl_upload_aaaaaaaaaaaa.json"))).toBe(true);
  });

  it("zmdlogs raw is offline unless --fetch: an uncached battle is refused as not cached (round 52, the round-50-signs report point 1)", async () => {
    const run = (fetch: boolean) => raw.run({ values: { lanes: true, fetch }, args: ["btl_upload_bbbbbbbbbbbb"], data: () => undefined as never, assume: {}, operators: [], selection: {} as never, workers: undefined, cache: false, progress: () => undefined, usage: "" });
    await expect(run(false)).rejects.toThrow("zmdlogs raw: not cached: bbbbbbbbbbbb");
    expect(existsSync(join(rawDir(), "btl_upload_bbbbbbbbbbbb.json"))).toBe(false);
    // The cached one reads without it.
    await expect(raw.run({ values: { lanes: true, fetch: false }, args: ["btl_upload_aaaaaaaaaaaa"], data: () => undefined as never, assume: {}, operators: [], selection: {} as never, workers: undefined, cache: false, progress: () => undefined, usage: "" })).resolves.toBeDefined();
  });

  it("refuses a hold-out's detail", async () => {
    const [h] = readLogSplit().holdout;
    await expect(rawDetail(battleIdOf(h as string), async () => detail)).rejects.toThrow(/hold-out/);
  });

  it("prints buff lanes and events, filtered by key", () => {
    expect(battleIdOf("zmdlogs-0eef2474a26f")).toBe("btl_upload_0eef2474a26f");
    const all = formatRaw(detail);
    expect(all).toContain("buff  1000–6000 ms  buff_chr_0036_jsspsi_talent1_speedup::1");
    expect(all).toContain("Stagger -10 from chr_0036_jsspsi_normal_skill_2");
    expect(formatRaw(detail, { buffs: "speedup" }).split("\n")).toHaveLength(1);
    expect(formatRaw(detail, { events: "burst" })).not.toContain("speedup");
  });

  // Round 48 (the round-47-stage-resources report point 1): a time window, a lane spanning its edge marked.
  it("prints only the records inside a time window, a lane across its edge marked", () => {
    const inside = formatRaw(detail, { fromMs: 1500, toMs: 2500 });
    expect(inside).toContain("buff_chr_0036_jsspsi_talent1_speedup::1  on chr_0036_jsspsi  from chr_0036_jsspsi  effects 0  [from before the window, on past it]");
    expect(inside).toContain("2000 ms  chr_0036_jsspsi_normal_skill_burst");
    expect(formatRaw(detail, { fromMs: 2500, toMs: 7000 }).split("\n")).toEqual([expect.stringMatching(/speedup::1 .*\[from before the window\]$/)]);
    expect(formatRaw(detail, { fromMs: 7000 })).toBe("");
  });

  // Round 54 (the round-52-views-records report point 3): the detail's buff lanes against the fixture's listing.
  it("holds the buff lane keys, their instance suffix cut, against the buffs the hits list", () => {
    const effect = (buff: string) => ({ buff, zone: "atk", element: null, value: 0.1 });
    const hit = (buffs: string[]) => ({ effects: buffs.map(effect), boundaryEffects: [], unquantified: [] });
    const fx = { hits: [hit(["buff_chr_0036_jsspsi_talent1_speedup"]), hit(["buff_listed_only"])] } as unknown as Parameters<typeof buffLanesAgainstListing>[1];
    expect(buffLanesAgainstListing(detail, fx)).toEqual({ lanes: 1, both: 1, laneOnly: [], listedOnly: ["buff_listed_only"] });
    expect(rawLaneSummary(detail, fx).split("\n").at(-1)).toMatch(/^buff lane keys 1, 1 of them listed on a hit; a lane no hit lists: none; listed with no lane: buff_listed_only/);
    expect(rawLaneSummary(detail)).not.toMatch(/buff lane keys/);
  });
});
