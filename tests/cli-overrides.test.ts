// What-if options of the CLI: --kit <file> (withKitFiles: a kit file in place of the operator's own, loaded and
// checked as the loader does) and --duration on simulate and search.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { loadGameData, withKitFiles } from "@efsim/data";
import { ROOT } from "./logverdicts.ts";

const data = loadGameData();
const dir = mkdtempSync(join(tmpdir(), "efsim-kit-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const kitFile = join(ROOT, "packages/data/kits/operators/chr_0004_pelica.json");
const cli = (...args: string[]) => execFileSync("node", [join(ROOT, "packages/cli/src/main.ts"), ...args], { encoding: "utf8", stdio: "pipe" });
const total = (out: string) => Number(/Total ([\d,]+) damage/.exec(out)?.[1]?.replaceAll(",", ""));

describe("--kit", () => {
  it("replaces one operator's kit by a file of any name, loaded as the loader loads it", () => {
    const copy = join(dir, "perlica-what-if.json");
    writeFileSync(copy, readFileSync(kitFile, "utf8"));
    const d = withKitFiles(data, [copy]);
    expect(d.kits.operators["chr_0004_pelica"]).not.toBe(data.kits.operators["chr_0004_pelica"]);
    expect(d.kits.operators["chr_0004_pelica"]).toEqual(data.kits.operators["chr_0004_pelica"]);
    expect(d.kits.operators["chr_0016_laevat"]).toBe(data.kits.operators["chr_0016_laevat"]);
    expect(withKitFiles(data, [])).toBe(data);
  });

  it("refuses a file that isn't an operator kit, or one the schema rejects", () => {
    const bad = join(dir, "bad.json");
    writeFileSync(bad, '{"skills": []}');
    expect(() => withKitFiles(data, [bad])).toThrow(/not an operator kit/);
    const invalid = join(dir, "invalid.json");
    writeFileSync(invalid, JSON.stringify({ ...JSON.parse(readFileSync(kitFile, "utf8")), notAField: 1 }));
    expect(() => withKitFiles(data, [invalid])).toThrow(/chr_0004_pelica/);
  });

  // Round 26 (the game-1.7 report point 5): a kit hit under a status's key pairs with nothing; the loader says so.
  it("refuses a kit hit whose event is a status's key", () => {
    const kit = JSON.parse(readFileSync(kitFile, "utf8")) as { skills: { hits?: { events?: string[] }[] }[] };
    const hit = kit.skills.flatMap((s) => s.hits ?? [])[0] as { events?: string[] };
    hit.events = ["buff_common_pulse_pulse_triggered"];
    const file = join(dir, "status-key.json");
    writeFileSync(file, JSON.stringify(kit));
    expect(() => withKitFiles(data, [file])).toThrow(/a status's key .*forcedBurst/);
  });
});

// Round 155: a run that hadn't done what it was asked ended 0.
describe("an option the command never read", () => {
  it("fails the run after its output, naming what takes it", () => {
    expect(() => cli("gamedata", "text", "Si", "--census")).toThrow(/gamedata text never read --census \(gamedata stages takes it\), so what stands above was worked out without it/);
    expect(cli("gamedata", "text", "Si")).toContain("Si");
  });
});

// Round 151: `runstate.ts wait` read a slot sweep that had ended well as STOPPED.
describe("a command of minutes that runs outside the lock", () => {
  it("ends with a done line on stderr, how it ended in it", () => {
    const run = (...args: string[]) => spawnSync("node", [join(ROOT, "packages/cli/src/main.ts"), ...args], { encoding: "utf8" });
    const example = [join(ROOT, "examples/ink-melt.scenario.json"), "none.json"];
    const slot = run("slot", ...example, "--slot", "nobody");
    expect([slot.status, slot.stderr.trimEnd().split("\n").at(-1), slot.stdout]).toEqual([1, "EFSIM-DONE slot fail", ""]);
    expect(run("rules", ...example, "--guided", "--reaction", "x").stderr).toMatch(/\nEFSIM-DONE rules fail\n$/);
    expect(run("rules", ...example, "--reaction", "x").stderr).not.toContain("EFSIM-DONE");
  });
});

describe("--duration", () => {
  it("shortens a simulation's fight", () => {
    const scenario = join(ROOT, "examples/perlica-estella.scenario.json");
    const whole = total(cli("simulate", scenario));
    const short = total(cli("simulate", scenario, "--duration", "8"));
    expect(short).toBeGreaterThan(0);
    expect(short).toBeLessThan(whole);
    expect(() => cli("simulate", scenario, "--duration", "0")).toThrow(/--duration must be/);
  });
});
