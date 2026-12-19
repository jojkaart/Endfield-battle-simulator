// The kept game versions (packages/data/versions.json; docs/design/data.md#game-versions): the registry agrees with the
// submodule gitlinks, a log's version is read from its battle's start (never its pins), every fixture maps to a kept
// version whose tables have its team (the hold-outs as counts only), and each version's data loads with the kits its
// tables allow.
import { describe, expect, it } from "vitest";
import { gameVersion, keptVersions, loadGameData, newestVersion, parseRegistry, pinsKey, versionOf, versionOfTime, VERSIONS, type VersionRegistry } from "@efsim/data";
import { developmentVersions, holdoutVersionCounts } from "@efsim/logs";
import { gitlinkPins, pinMoveLines } from "../scripts/fetch-data.ts";

const A = "a".repeat(40);
const B = "b".repeat(40);
const C = "c".repeat(40);
const registry = (extra: object = {}): string =>
  JSON.stringify({
    newest: "2.1",
    versions: [
      { id: "2.0", pins: { rmxlinux: A, "555me": B } },
      { id: "2.1", pins: { rmxlinux: C, "555me": B }, released: { after: "2030-01-10T00:00:00+08:00", by: "2030-01-12T00:00:00+08:00" } },
    ],
    ...extra,
  });

describe("the version registry", () => {
  it("names the newest version the submodule gitlinks pin", () => {
    expect(gameVersion(newestVersion()).pins).toEqual(gitlinkPins());
    expect(keptVersions()).toContain(newestVersion());
  });

  it("refuses a registry it can't read: no newest, a short pin, a later version without a release window", () => {
    expect(() => parseRegistry(registry({ newest: "3.0" }))).toThrow(/newest 3.0 is not a kept version/);
    expect(() => parseRegistry(JSON.stringify({ newest: "2.0", versions: [{ id: "2.0", pins: { rmxlinux: "abc", "555me": B } }] }))).toThrow(/not a full commit/);
    expect(() => parseRegistry(JSON.stringify({ newest: "2.1", versions: [{ id: "2.0", pins: { rmxlinux: A, "555me": B } }, { id: "2.1", pins: { rmxlinux: C, "555me": B } }] }))).toThrow(/only the oldest/);
    expect(pinsKey({ rmxlinux: A, "555me": B })).toBe(`${"a".repeat(12)}-${"b".repeat(12)}`);
  });

  it("says what a pin move in place would touch, as counts (fetch-data --dry-run --pins; the batch-6-mimino report point 2)", () => {
    const r = parseRegistry(registry());
    const lines = pinMoveLines(r, "2.1", { rmxlinux: A, "555me": B }, { development: 4, holdouts: 2 });
    expect(lines[0]).toMatch(/moving game 2\.1's pins in place \(rmxlinux c{9} → a{9}\) changes the data of 4 development and 2 hold-out/);
    expect(lines[1]).toMatch(/new kept version instead \(named <patch>\.<n>/);
    expect(pinMoveLines(r, "2.1", { rmxlinux: C, "555me": B }, { development: 4, holdouts: 2 })).toEqual(["pin move: these are game 2.1's own pins: nothing moves"]);
    expect(pinMoveLines(r, "9.9", { rmxlinux: C, "555me": B }, { development: 0, holdouts: 0 })[0]).toMatch(/not a kept version/);
  });

  it("reads a log's version from its battle's start: before a release window the older, after it the newer, inside it none", () => {
    const r: VersionRegistry = parseRegistry(registry());
    expect(versionOfTime("2029-06-01T10:00:00+08:00", r)).toEqual({ version: "2.0" });
    expect(versionOfTime("2030-01-10T00:00:00+08:00", r)).toEqual({ version: "2.0" });
    expect(versionOfTime("2030-01-12T00:00:00+08:00", r)).toEqual({ version: "2.1" });
    expect(versionOfTime("2030-01-11T00:00:00+08:00", r)).toHaveProperty("unsure");
    // Inside the window the fixture names its version; a date-less fixture must name one too. Never by its pins.
    const fx = (measured: string, dataVersion?: string) => ({ id: "zmdlogs-x", provenance: { measured, ...(dataVersion ? { dataVersion } : {}) } });
    expect(() => versionOf(fx("2030-01-11T00:00:00+08:00"), r)).toThrow(/release window.*dataVersion/);
    expect(versionOf(fx("2030-01-11T00:00:00+08:00", "2.1"), r)).toBe("2.1");
    expect(() => versionOf(fx("a stat panel, game ~1.1"), r)).toThrow(/dataVersion/);
    expect(() => versionOf(fx("2030-02-01T00:00:00+08:00", "1.9"), r)).toThrow(/isn't kept/);
  });
});

describe("every fixture's game version", () => {
  it("every development log maps to a kept version whose tables have its team, and was verified against its pins", () => {
    const rows = [...developmentVersions()];
    expect(rows.length).toBeGreaterThan(50);
    const bad = rows.filter(([, v]) => v.version === null || v.missing.length || !v.pinsOfVersion).map(([f, v]) => `${f}: ${v.version ?? v.why} ${v.missing.join(" ")} ${v.pinsOfVersion ? "" : "verifiedAgainst isn't its version's pins"}`);
    expect(bad).toEqual([]);
    const byVersion = Object.fromEntries(keptVersions().map((k) => [k, rows.filter(([, v]) => v.version === k).length]));
    process.stdout.write(`data-versions: development logs by game version: ${JSON.stringify(byVersion)}\n`);
    // A version released after every development log has none until its logs are imported (a mid-patch update's, the
    // batch-6-mimino report point 2): the failure names the version and its release date.
    const released = (k: string) => gameVersion(k).released?.by;
    for (const k of keptVersions())
      expect(byVersion[k], `no development log of game ${k}${released(k) ? ` (released by ${released(k)})` : ""}: a version released after every development log has none until one of it is imported; import its logs on the same branch (data/README.md "An update within a patch"), never an exemption`).toBeGreaterThan(0);
  });

  it("every hold-out maps to a kept version whose tables have its team (counts only)", () => {
    const c = holdoutVersionCounts();
    process.stdout.write(`data-versions: hold-outs ${c.total}: ${JSON.stringify(c.byVersion)}, unmapped ${c.unmapped}, a team member missing ${c.missingTeam}, verified on other pins ${c.otherPins}\n`);
    expect({ unmapped: c.unmapped, missingTeam: c.missingTeam }).toEqual({ unmapped: 0, missingTeam: 0 });
  });
});

describe("each version's data", () => {
  it("loads with its own pins and names its version; an older version leaves out the kits of operators and weapons its tables lack", () => {
    for (const v of VERSIONS.versions) {
      const data = loadGameData(v.id);
      expect(data.provenance.gameVersion).toBe(v.id);
      expect(Object.fromEntries(data.provenance.sources.map((s) => [s.name, s.commit]))).toEqual(v.pins);
      // Every kit's operator, weapon and gear set is in the version's own tables.
      expect(Object.keys(data.kits.operators).filter((op) => !data.operators[op])).toEqual([]);
      expect(Object.keys(data.kits.equipment).filter((id) => !data.weapons[id] && !data.gearSets[id])).toEqual([]);
    }
    // Kay (game 1.7) and her weapons: in the newest, not in 1.6.
    const [old, now] = [loadGameData("1.6"), loadGameData(newestVersion())];
    expect(now.kits.operators["chr_0040_sweetpie"]).toBeDefined();
    expect(old.kits.operators["chr_0040_sweetpie"]).toBeUndefined();
    expect(old.kits.equipment["wpn_lance_0017"]).toBeUndefined();
    // Her kit's assumption stays a valid reading for a 1.6 log's run (it reads nothing there): one set of readings for
    // every log, as measure --assume / --variant give them.
    expect(old.kits.absentAssumptions).toContain("kay-pickups");
    expect(now.kits.absentAssumptions).toBeUndefined();
    expect(Object.keys(old.kits.operators).length).toBeGreaterThan(30);
    // Mimino and Star of Tomorrow (game 1.7's 2026-12-16 update, kept version 1.7.2): in the newest, not in 1.7.
    const v17 = loadGameData("1.7");
    expect(now.kits.operators["chr_0039_mimino"]).toBeDefined();
    expect(v17.kits.operators["chr_0039_mimino"]).toBeUndefined();
    expect(v17.kits.equipment["wpn_pistol_0013"]).toBeUndefined();
    expect(v17.kits.absentAssumptions).toContain("mimino-zone-reach");
  });
});
