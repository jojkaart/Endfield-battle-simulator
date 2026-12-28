// Another weapon or piece of gear for an operator of the owner's (scripts/roster.ts), in a copy of examples/: every scenario
// tests/examples.test.ts holds to the roster gets it, no other, and setting it back leaves every file as it was.
// scans: examples/
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, relative } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { loadGameData, operatorId } from "@efsim/data";
import { readScenario } from "@efsim/cli";
import { readRoster, type Owned } from "../packages/cli/src/slot.ts";
import { otherGear, rosterChange, rosterTeams } from "../scripts/roster.ts";

const data = loadGameData();
const root = mkdtempSync(join(tmpdir(), "roster-set-"));
cpSync(join(import.meta.dirname, "../examples"), join(root, "examples"), { recursive: true });
afterAll(() => rmSync(root, { recursive: true }));

const ROSTER = join(root, "examples/roster.json");
/** Sets, and what the files were. */
const set = (operator: string, ...settings: string[]) => {
  const { files, ...rest } = rosterChange(data, operator, settings, root);
  const before = new Map([...files.keys()].map((file) => [file, readFileSync(file, "utf8")]));
  for (const [file, text] of files) writeFileSync(file, text);
  return { before, ...rest };
};
const buildOf = (name: string) => readRoster(data, ROSTER).get(operatorId(data, name))?.build;
const teams = rosterTeams(root).map((file) => ({ file, operators: readScenario(file).team.map(({ operator }) => operator) }));
const teamsWith = (name: string) => teams.filter(({ operators }) => operators.includes(operatorId(data, name))).map(({ file }) => file);
const unchanged = (before: ReadonlyMap<string, string>) => {
  for (const [file, text] of before) expect(readFileSync(file, "utf8"), relative(root, file)).toBe(text);
};

describe("roster.ts set", () => {
  it("gives a weapon at the owner's dupes to every copy of the build, and back changes nothing", () => {
    const was = buildOf("Ardelia")?.weapon;
    const { before, names } = set("Ardelia", "weapon=wpn_funnel_0006");
    expect(names).toEqual([data.weapons[was?.id ?? ""]?.name]);
    expect(teamsWith("Ardelia").length).toBeGreaterThan(2);
    expect([...before.keys()].sort()).toEqual(teamsWith("Ardelia").sort());
    const { dupes } = JSON.parse(readFileSync(join(root, "examples/owned-weapons.json"), "utf8")) as { dupes: Record<string, number> };
    const now = { id: "wpn_funnel_0006", level: 90, skillLevels: [9, 9, 4 + (dupes["wpn_funnel_0006"] as number)] };
    for (const file of teamsWith("Ardelia")) expect(readScenario(file).team.find(({ operator }) => operator === operatorId(data, "Ardelia"))?.weapon, file).toEqual(now);
    set("Ardelia", `weapon=${data.weapons[was?.id ?? ""]?.name}`);
    unchanged(before);
  });

  it("knows the Endministrator by name, one of the game's two, and gives a 4★ weapon at full dupes", () => {
    const { before, names } = set("Endministrator", "weapon=Prominent Edge");
    expect(names).toEqual(["Grand Vision"]);
    expect(readRoster(data, ROSTER).get("chr_0003_endminf")?.build.weapon).toEqual({ id: "wpn_sword_0008", level: 90, skillLevels: [9, 9, 9] });
    set("Endministrator", "weapon=wpn_sword_0021");
    unchanged(before);
  });

  it("writes the same weapon again where the owner has more of it", () => {
    const owned = join(root, "examples/owned-weapons.json");
    const text = readFileSync(owned, "utf8");
    const weapon = buildOf("Ardelia")?.weapon?.id as string;
    writeFileSync(owned, text.replace(new RegExp(`("${weapon}": )\\d`), "$15"));
    const { before } = set("Ardelia", `weapon=${weapon}`);
    expect(buildOf("Ardelia")?.weapon?.skillLevels).toEqual([9, 9, 9]);
    writeFileSync(owned, text);
    set("Ardelia", `weapon=${weapon}`);
    unchanged(before);
  });

  it("gives a piece of gear where the build wears the roster's, whatever its place there, and says who keeps theirs", () => {
    const { before, said } = set("Si", "gear.0=item_equip_t4_suit_atb01_body_04");
    const other = teamsWith("Si").filter((file) => otherGear(basename(file, ".scenario.json"), "Si").length > 0);
    expect(other.length).toBeGreaterThan(0);
    expect([...before.keys()].sort()).toEqual(teamsWith("Si").filter((file) => !other.includes(file)).sort());
    expect(said.filter((line) => line.includes("keeps its gear")).length).toBe(other.length);
    expect(said.at(-1)).toMatch(/the owner named the old gear \(2026-12-20, /);
    set("Si", "gear.0=Type 50 Yinglung Soft Armor");
    unchanged(before);
  });

  it("writes a build the roster has itself there, and one of a file that shows a kit into the roster, not into that file", () => {
    const owned = join(root, "examples/owned-weapons.json");
    writeFileSync(owned, readFileSync(owned, "utf8").replace('"dupes": {', '"dupes": {"wpn_claym_0004": 2, '));
    const { before } = set("Ember", "weapon=Exemplar");
    expect([...before.keys()]).toEqual([ROSTER]);
    set("Ember", "weapon=wpn_claym_0012");
    unchanged(before);
    const [was, id] = [readRoster(data, ROSTER), operatorId(data, "Da Pan")];
    expect([...set("Da Pan", "weapon=Exemplar").before.keys()]).toEqual([ROSTER]);
    const its = was.get(id) as Owned;
    const expected = { ...its, build: { ...its.build, weapon: { id: "wpn_claym_0004", level: 90, skillLevels: [9, 9, 6] } }, note: "a default: mifu-dapan.scenario.json" };
    expect(readRoster(data, ROSTER)).toEqual(new Map([...was, [id, expected]]));
  });

  it("refuses what the owner lacks, what somebody else wears, what doesn't fit and what changes nothing", () => {
    const refused = (operator: string, setting: string) => () => rosterChange(data, operator, [setting], root);
    expect(refused("Perlica", `weapon=${buildOf("Ardelia")?.weapon?.id}`)).toThrow(/^Ardelia wears Dreams of the Starry Beach/);
    expect(refused("Last Rite", "weapon=wpn_claym_0006")).toThrow(/the owner doesn't have /);
    expect(refused("Ardelia", "weapon=wpn_sword_0006")).toThrow(/isn't a weapon of Ardelia's type/);
    expect(refused("Si", "gear.0=Type 50 Yinglung Beacon")).toThrow(/doesn't go in place 0: 0 Type 50 Yinglung Soft Armor, 1 /);
    expect(refused("Si", "gear.7=Type 50 Yinglung Beacon")).toThrow(/doesn't go in place 7/);
    expect(refused("Si", "level=1")).toThrow(/weapon=<weapon> or gear/);
    expect(refused("Camille", "weapon=x")).toThrow(/isn't in the roster/);
    expect(refused("Ardelia", `weapon=${buildOf("Ardelia")?.weapon?.id}`)).toThrow(/wears that already/);
  });
});
