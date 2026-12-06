// `efsim repair` (packages/cli/src/commands/repair.ts) and gear.ts repairRotation: a timeline that stops playing after
// a timing change, fixed by moving or dropping the steps that can't start, the file rewritten with only its rotation
// changed.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { EngineError, simulate } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { againstRepair, repairScenario, stepStarts, withRotation } from "../packages/cli/src/commands/repair.ts";
import { underAssume } from "../packages/cli/src/assume.ts";
import { readingsView } from "../packages/cli/src/commands/simulate.ts";
import { repairRotation } from "../packages/cli/src/gear.ts";
import { ROOT } from "./logverdicts.ts";

const data = loadGameData();
const example = join(ROOT, "examples/akekuri-laevatain.scenario.json");

describe("efsim repair", () => {
  it("leaves a timeline that plays as it is", () => {
    expect(repairScenario(data, example)).toMatch(/plays as it is/);
  });

  it("moves or drops a step that can't start, and writes the file with only its rotation changed", () => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-repair-"));
    const text = readFileSync(example, "utf8");
    type Doc = { rotation: { operator: string; skill: string; at?: number }[] } & Record<string, unknown>;
    // A second ultimate right after the first: no energy for it there.
    const broken = text.replace(/("rotation": \[\n(\s*)\{[^\n]*\},)/, `$1\n$2{ "operator": "chr_0019_karin", "skill": "chr_0019_karin_ultimate_skill", "at": 1 },`);
    expect(broken).not.toBe(text);
    const file = join(dir, "broken.scenario.json");
    // The team files are relative to the scenario: point them at examples/.
    writeFileSync(file, broken.replace(/"([a-z-]+\.json)"/g, (_m, f: string) => JSON.stringify(join(ROOT, "examples", f))));
    expect(() => simulate(data, readScenario(file))).toThrow(EngineError);
    const fixed = repairRotation(data, readScenario(file), { variants: true });
    expect(fixed.moved.length + fixed.dropped.length).toBeGreaterThan(0);
    expect(fixed.over).toBe(false);
    const out = join(dir, "fixed.scenario.json");
    const report = repairScenario(data, file, out);
    expect(report).toMatch(/repaired: \d+ step\(s\) moved, \d+ dropped/);
    expect(report).toMatch(/Wrote .* it plays/);
    const written = JSON.parse(readFileSync(out, "utf8")) as Doc;
    const original = JSON.parse(readFileSync(file, "utf8")) as Doc;
    // Only the rotation changed.
    expect({ ...written, rotation: [] }).toEqual({ ...original, rotation: [] });
    expect(written.rotation).toHaveLength(fixed.rotation.length);
    // The other steps keep their own text.
    expect(readFileSync(out, "utf8")).toContain(`{ "operator": "chr_0016_laevat", "skill": "chr_0016_laevat_normal_skill", "at": 2.5 }`);
    expect(simulate(data, readScenario(out)).total).toBeGreaterThan(0);
    expect(withRotation(readFileSync(file, "utf8"), readScenario(file), fixed)).toBe(readFileSync(out, "utf8"));
  });

  // Round 48 (the round-47-combo-windows report point 1): with another code's starts, a single step set to its start
  // there is tried first (earliest first), before the usual repair's cascade of moves and drops.
  it("sets the one step whose start differs at the other code (--against), else falls back", () => {
    // Round 47's case: Perlica's combo pressed at 25 s finds its window open and starts at 25.27 s, before the 26 s the
    // file's code started it at, so Arcane's ultimate right after it is short of energy; the usual repair moved 16
    // steps and dropped 9.
    const zero = join(ROOT, "examples/typhoeus-arcane-liino-perlica-zero.scenario.json");
    const there = stepStarts(data, readScenario(zero));
    expect(there.error).toBeUndefined();
    const dir = mkdtempSync(join(tmpdir(), "efsim-repair-against-"));
    const text = readFileSync(zero, "utf8");
    const broken = text.replace(/("skill": "chr_0004_pelica_combo_skill",\n\s*"at": )26\n/, "$125\n");
    expect(broken).not.toBe(text);
    const file = join(dir, "broken.scenario.json");
    writeFileSync(file, broken);
    const scenario = readScenario(file);
    const here = stepStarts(data, scenario);
    expect(here.error).toMatch(/chr_0032_lizhiyan_ultimate_skill/);
    const failing = here.starts.findIndex((s) => s === null);
    expect(scenario.rotation[failing - 1]?.skill).toBe("chr_0004_pelica_combo_skill");
    expect(againstRepair(data, scenario, there.starts)).toMatchObject({ index: failing - 1, to: 780, from: 758 });
    const out = join(dir, "fixed.scenario.json");
    const report = repairScenario(data, file, { out, against: { ref: "there", starts: there.starts } });
    expect(report).toMatch(/repaired against there: one step set to its start there; total 4,332,014\./);
    expect(report).toMatch(/ {2}set {5}step \d+ \(Perlica chr_0004_pelica_combo_skill at 25 s\) → at 26 s \(here it started at 25\.2667 s\)$/m);
    expect(simulate(data, readScenario(out)).total).toBeCloseTo(simulate(data, readScenario(zero)).total, 3);
    // No start there that plays: the usual repair, said so.
    const none = repairScenario(data, file, { against: { ref: "there", starts: scenario.rotation.map(() => null) } });
    expect(none).toMatch(/no single step set to its start at there plays: the usual repair/);
    expect(none).toMatch(/repaired: \d+ step\(s\) moved/);
    expect(() => againstRepair(data, scenario, [0])).toThrow(/steps here and 1 there/);
  });

  // Round 48 (the round-47-combo-windows report point 2): repair and simulate run under another reading.
  it("runs under --assume", () => {
    const total = (s: string) => Number(/total ([\d,]+)/.exec(s)?.[1]?.replaceAll(",", ""));
    const plain = simulate(data, readScenario(example)).total;
    const paused = simulate(data, underAssume(readScenario(example), { "teammate-pause": "3.5s" })).total;
    expect(paused).not.toBeCloseTo(plain, 0);
    expect(total(repairScenario(data, example))).toBe(Math.round(plain));
    expect(total(repairScenario(data, example, { assume: { "teammate-pause": "3.5s" } }))).toBe(Math.round(paused));
    const cli = (...args: string[]) => execFileSync("node", [join(ROOT, "packages/cli/src/main.ts"), "simulate", example, ...args], { encoding: "utf8", stdio: "pipe" });
    const simulated = (out: string) => Number(/Total ([\d,]+) damage/.exec(out)?.[1]?.replaceAll(",", ""));
    expect(simulated(cli("--assume", "teammate-pause=3.5s"))).toBe(Math.round(paused));
    expect(() => cli("--assume", "teammate-pause")).toThrow(/--assume takes <id>=<reading>/);
  });

  // Round 50 (the round-48-views-and-records report point 2): which readings an example reads, and what each moves.
  it("lists the readings a simulation read with the total under each other one (--readings)", () => {
    const view = readingsView(data, readScenario(example));
    const plain = simulate(data, readScenario(example)).total;
    const paused = simulate(data, underAssume(readScenario(example), { "teammate-pause": "3.5s" })).total;
    expect(view).toContain(`Total ${Math.round(plain).toLocaleString("en-US")} damage`);
    const d = Math.round(paused) - Math.round(plain);
    expect(view).toMatch(new RegExp(`^ {2}teammate-pause = 6\\.5s \\(default\\): 3\\.5s ${Math.round(paused).toLocaleString("en-US")} \\(${d > 0 ? "\\+" : "−"}`, "m"));
    // A given reading says so.
    expect(readingsView(data, underAssume(readScenario(example), { "teammate-pause": "3.5s" }))).toMatch(/^ {2}teammate-pause = 3\.5s \(given\): 6\.5s /m);
  });
});
