// `efsim repair` (packages/cli/src/commands/repair.ts) and gear.ts repairRotation: a timeline that stops playing after
// a timing change, fixed by moving or dropping the steps that can't start, the file rewritten with only its rotation
// changed.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { EngineError, engineAssumption, simulate } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { againstRepair, fromLists, listsOf, priorityView, repairScenario, stepStarts, withRotation } from "../packages/cli/src/commands/repair.ts";
import { underAssume } from "../packages/cli/src/assume.ts";
import { readingsView } from "../packages/cli/src/commands/simulate.ts";
import { refScenario, scenarioFile } from "../packages/cli/src/simulate.ts";
import { reorderRotation, repairRotation } from "../packages/cli/src/gear.ts";
import { ROOT } from "./logverdicts.ts";

const data = loadGameData();
const example = join(ROOT, "examples/akekuri-laevatain.scenario.json");
// The teammates' pause: its default and another reading from the registry, never their text (round 68, the
// round-67-teammates report point 5: a regex on `6.5s (default)` broke at each change of the default).
const PAUSE = engineAssumption("teammate-pause") ?? { default: "", readings: {} };
const OTHERS = Object.keys(PAUSE.readings).filter((r) => r !== PAUSE.default);
const ALT = OTHERS.at(-1) as string;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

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

  // Round 140 (the round-134-a-field-s-hidden-readers report point 1).
  it("takes the best run of the team's rule lists where that deals more", () => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-repair-lists-"));
    mkdirSync(join(dir, "variants"));
    const doc = JSON.parse(readFileSync(example, "utf8")) as { team: string[]; rotation: { skill: string }[] };
    const team = doc.team.map((f) => join(ROOT, "examples", f));
    const [ultimate, battle] = doc.rotation as [object, object];
    const write = (name: string, value: object) => {
      writeFileSync(join(dir, name), JSON.stringify(value, null, 2));
      return join(dir, name);
    };
    const list = (rules: object[]) => ({ opener: [], rules });
    const press = [{ when: { sp: { atLeast: 100 } }, do: { operator: "Laevatain", cast: "battle" } }];
    // Two ultimates in a row, the second without energy: the repair leaves one press of three.
    const broken = write("pair-zero.scenario.json", { ...doc, team, durationSeconds: 15, rotation: [ultimate, { ...ultimate, at: 1 }, battle] });
    const usual = simulate(data, { ...readScenario(broken), rotation: repairRotation(data, readScenario(broken), { variants: true }).rotation }).total;
    expect(repairScenario(data, broken)).not.toContain("rule lists");
    write("other-pair.rules.json", list(press));
    write("pair-other.rules.json", list(press));
    write("pair.rules.json", list(press));
    write("variants/pair-casual-stronger.rules.json", list(press));
    expect(listsOf(broken)).toEqual([join(dir, "pair.rules.json"), join(dir, "variants/pair-casual-stronger.rules.json")]);
    const best = fromLists(data, readScenario(broken), listsOf(broken));
    expect(best?.total).toBeGreaterThan(usual);
    const out = join(dir, "fixed.scenario.json");
    expect(repairScenario(data, broken, out)).toMatch(/repaired: .*\n(.*\n)* {2}taken instead: the best run of its rule lists .*\nWrote /);
    expect(simulate(data, readScenario(out)).total).toBeCloseTo(best?.total as number, 3);
    // One that plays goes only for over 1%: not for its own list's run again.
    const again = write("pair.scenario.json", JSON.parse(readFileSync(out, "utf8")) as object);
    const before = readFileSync(again, "utf8");
    expect(repairScenario(data, again, again)).toMatch(/plays as it is \(total [\d,]+\); nothing to repair\.\n {2}not taken: .*\(\+0\.00%; pair\.rules\.json/);
    expect(readFileSync(again, "utf8")).toBe(before);
    // A scenario without a rotation is one for the lists alone.
    expect(repairScenario(data, write("pair.scenario.json", { ...doc, team, rotation: [] }))).toMatch(/nothing to repair\.$/);
  });

  // Round 48 (the round-47-combo-windows report point 1): with another code's starts, a single step set to its start
  // there is tried first (earliest first), before the usual repair's cascade of moves and drops.
  it("sets the one step whose start differs at the other code (--against), else falls back", () => {
    // Round 47's case: Perlica's combo pressed at 25 s finds its window open and starts at 26.13 s, before the 26.67 s the
    // file's code started it at, so Arcane's ultimate right after it is short of energy; the usual repair moved 16
    // steps and dropped 9. On a fixed scenario: the example is searched again.
    const zero = join(ROOT, "tests/helpers/scenarios/perlica-combo-early.scenario.json");
    const assume = { "combo-window-cooldown": "trigger" };
    const read = (file: string) => underAssume(readScenario(file), assume);
    const there = stepStarts(data, read(zero));
    expect(there.error).toBeUndefined();
    const dir = mkdtempSync(join(tmpdir(), "efsim-repair-against-"));
    const text = readFileSync(zero, "utf8");
    const broken = text.replace('"skill": "chr_0004_pelica_combo_skill", "at": 26.6667 ', '"skill": "chr_0004_pelica_combo_skill", "at": 25 ');
    expect(broken).not.toBe(text);
    const file = join(dir, "broken.scenario.json");
    writeFileSync(file, broken);
    const scenario = read(file);
    const here = stepStarts(data, scenario);
    expect(here.error).toMatch(/chr_0032_lizhiyan_ultimate_skill/);
    const failing = here.starts.findIndex((s) => s === null);
    expect(scenario.rotation[failing - 1]?.skill).toBe("chr_0004_pelica_combo_skill");
    expect(againstRepair(data, scenario, there.starts)).toMatchObject({ index: failing - 1, to: 800, from: 784 });
    const out = join(dir, "fixed.scenario.json");
    const report = repairScenario(data, file, { out, assume, against: { ref: "there", starts: there.starts } });
    expect(report).toContain(`repaired against there: one step set to its start there; total ${Math.round(simulate(data, read(zero)).total).toLocaleString("en-US")}.`);
    expect(report).toMatch(/ {2}set {5}step \d+ \(Perlica chr_0004_pelica_combo_skill at 25 s\) → at 26\.6667 s \(here it started at 26\.1333 s\)$/m);
    expect(simulate(data, read(out)).total).toBeCloseTo(simulate(data, read(zero)).total, 3);
    // No start there that plays: the usual repair, said so.
    const none = repairScenario(data, file, { assume, against: { ref: "there", starts: scenario.rotation.map(() => null) } });
    expect(none).toMatch(/no single step set to its start at there plays: the usual repair/);
    expect(none).toMatch(/repaired: \d+ step\(s\) moved/);
    expect(() => againstRepair(data, scenario, [0])).toThrow(/steps here and 1 there/);
  });

  // Round 56 (the round-55-combo-order report point 1): an order rule (combo-queue `queue`: the oldest icon first) needs
  // a step pressed before another; later starts and drops can't do that. endministrator-crystals as it was before round
  // 55's repair: Estella's combo pressed at 6.3 s after the Endministrator's, though her icon came up first.
  it("reorders before the later starts and drops (--reorder), and tries every combo priority (--priority)", () => {
    const crystals = join(ROOT, "examples/endministrator-crystals.scenario.json");
    const dir = mkdtempSync(join(tmpdir(), "efsim-repair-reorder-"));
    const text = readFileSync(crystals, "utf8");
    const estella = `    { "operator": "chr_0021_whiten", "skill": "chr_0021_whiten_combo_skill" },\n`;
    const endmin = `    { "operator": "chr_0003_endminf", "skill": "chr_0003_endminf_normal_skill" },\n`;
    expect(text).toContain(estella);
    const broken = text.replace(estella, "").replace(endmin, `${endmin}    { "operator": "chr_0021_whiten", "skill": "chr_0021_whiten_combo_skill", "at": 6.3 },\n`);
    const file = join(dir, "broken.scenario.json");
    writeFileSync(file, broken.replace(/"([a-z0-9-]+\.json)"/g, (_m, f: string) => JSON.stringify(join(ROOT, "examples", f))));
    expect(() => simulate(data, readScenario(file))).toThrow(EngineError);
    const fixed = reorderRotation(data, readScenario(file));
    expect(fixed.reorders).toEqual([expect.objectContaining({ kind: "before", index: 2, other: 5, untimed: true })]);
    expect(fixed.moved).toEqual([]);
    expect(fixed.dropped).toEqual([]);
    const total = simulate(data, { ...readScenario(file), rotation: fixed.rotation }).total;
    expect(total).toBeCloseTo(simulate(data, readScenario(crystals)).total, 3);
    expect(total).toBeGreaterThan(fixed.repairOnly);
    const out = join(dir, "fixed.scenario.json");
    const report = repairScenario(data, file, { out, reorder: {} });
    expect(report).toContain(`reordered: 1 reorder(s), then 0 step(s) moved, 0 dropped; total ${Math.round(total).toLocaleString("en-US")} (the usual repair ${Math.round(fixed.repairOnly).toLocaleString("en-US")}).`);
    expect(report).toMatch(/^ {2}before {2}step 6 \(Estella chr_0021_whiten_combo_skill at 6\.3 s\) → before step 3 \(Gilberta chr_0013_aglina_combo_skill\), untimed: at 2\.8 s$/m);
    expect(simulate(data, readScenario(out)).total).toBeCloseTo(total, 3);
    // Without --reorder, the usual repair, as before.
    expect(repairScenario(data, file)).toMatch(/repaired: \d+ step\(s\) moved, \d+ dropped/);
    // --priority: each order of the team (three operators, six orders); a priority only breaks a tie on one frame, so
    // none plays this one, and nothing is written.
    const view = priorityView(data, file);
    expect(view).toMatch(/no combo priority \(team order\): doesn't play from step 3 \(Gilberta chr_0013_aglina_combo_skill\)/);
    expect(view).toMatch(/^ {2}Gilberta > Estella > Endministrator: doesn't play from step 6 \(Estella chr_0021_whiten_combo_skill at 6\.3 s\)$/m);
    expect(view.split("\n").filter((l) => /^ {2}\S/.test(l))).toHaveLength(6);
    expect(priorityView(data, file, { out: join(dir, "prioritized.scenario.json") })).toMatch(/Nothing written: no order plays better/);
    // An order that plays better than the file's own is written as its comboPriority: round 55's case, Gilberta's and
    // Laevatain's icons up on one frame (the team of si-laevatain-liino-gilberta; the steps are the test's own, so a
    // new search of the example can't take the tie away). Since the four ultimates' stops play in turn (round 124),
    // Laevatain first is the better one.
    const si = JSON.parse(readFileSync(join(ROOT, "examples/si-laevatain-liino-gilberta.scenario.json"), "utf8"));
    const step = (skill: string, at: number) => ({ operator: /^chr_\d+_[a-z]+/.exec(skill)?.[0], skill, at });
    const rotation = [
      step("chr_0035_liino_ultimate_skill", 0),
      step("chr_0013_aglina_ultimate_skill", 0),
      step("chr_0036_jsspsi_normal_skill", 0),
      step("chr_0036_jsspsi_ultimate_skill", 0),
      step("chr_0016_laevat_ultimate_skill", 0),
      step("chr_0036_jsspsi_combo_skill", 2.1333),
      step("chr_0013_aglina_combo_skill", 2.2333),
    ];
    const written = (name: string, scenario: object) => {
      const f = join(dir, name);
      writeFileSync(f, JSON.stringify(scenario).replace(/"([a-z0-9-]+\.json)"/g, (_m, b: string) => JSON.stringify(join(ROOT, "examples", b))));
      return f;
    };
    const siFile = written("si.scenario.json", { ...si, rotation });
    const siOut = join(dir, "si-prioritized.scenario.json");
    const siView = priorityView(data, siFile, { out: siOut });
    const siTotal = simulate(data, readScenario(written("si-team-order.scenario.json", { ...si, comboPriority: undefined, rotation }))).total;
    expect(siTotal).toBeGreaterThan(simulate(data, readScenario(siFile)).total);
    const words = Math.round(siTotal).toLocaleString("en-US");
    expect(siView).toContain(`\n  Si > Laevatain > Gilberta > Liino: ${words}\n`);
    expect(siView).toMatch(new RegExp(`Wrote .* with comboPriority \\["chr_0036_jsspsi",(?:"chr_0035_liino",)?"chr_0016_laevat",(?:"chr_0035_liino",)?"chr_0013_aglina"[^\\]]*\\]; it plays: total ${words}\\.`));
    expect(simulate(data, readScenario(siOut)).total).toBeCloseTo(siTotal, 3);
  });

  // Round 48 (the round-47-combo-windows report point 2): repair and simulate run under another reading.
  it("runs under --assume", () => {
    const total = (s: string) => Number(/total ([\d,]+)/.exec(s)?.[1]?.replaceAll(",", ""));
    const plain = simulate(data, readScenario(example)).total;
    const paused = simulate(data, underAssume(readScenario(example), { "teammate-pause": ALT })).total;
    expect(paused).not.toBeCloseTo(plain, 0);
    expect(total(repairScenario(data, example))).toBe(Math.round(plain));
    expect(total(repairScenario(data, example, { assume: { "teammate-pause": ALT } }))).toBe(Math.round(paused));
    const cli = (...args: string[]) => execFileSync("node", [join(ROOT, "packages/cli/src/main.ts"), "simulate", example, ...args], { encoding: "utf8", stdio: "pipe" });
    const simulated = (out: string) => Number(/Total ([\d,]+) damage/.exec(out)?.[1]?.replaceAll(",", ""));
    expect(simulated(cli("--assume", `teammate-pause=${ALT}`))).toBe(Math.round(paused));
    expect(() => cli("--assume", "teammate-pause")).toThrow(/--assume takes <id>=<reading>/);
  });

  // Round 50 (the round-48-views-and-records report point 2): which readings an example reads, and what each moves.
  it("lists the readings a simulation read with the total under each other one (--readings)", () => {
    const view = readingsView(data, readScenario(example));
    const plain = simulate(data, readScenario(example)).total;
    const paused = simulate(data, underAssume(readScenario(example), { "teammate-pause": ALT })).total;
    expect(view).toContain(`Total ${Math.round(plain).toLocaleString("en-US")} damage`);
    const d = Math.round(paused) - Math.round(plain);
    // Each other reading in the registry's order, the last (ALT) with its total and the sign of its change.
    const others = OTHERS.map((r) => (r === ALT ? `${esc(r)} ${Math.round(paused).toLocaleString("en-US")} \\(${d > 0 ? "\\+" : "−"}` : `${esc(r)} [\\d,]+ \\((?:[+−][\\d,]+|the same)\\)`));
    expect(view).toMatch(new RegExp(`^ {2}teammate-pause = ${esc(PAUSE.default)} \\(default\\): ${others.join("; ")}`, "m"));
    // A given reading says so.
    expect(readingsView(data, underAssume(readScenario(example), { "teammate-pause": ALT }))).toMatch(new RegExp(`^ {2}teammate-pause = ${esc(ALT)} \\(given\\): ${esc(Object.keys(PAUSE.readings).find((r) => r !== ALT) as string)} `, "m"));
  });

  // Round 60 (the round-57-teams report point 6): an earlier version of an example, its builds resolved at that commit.
  it("reads a scenario at a commit (<ref>:<path>) with the build files it names from the same commit", () => {
    expect(refScenario("examples/antal-focus.scenario.json")).toBeNull();
    expect(refScenario("HEAD~2:./examples/x.json")).toEqual({ ref: "HEAD~2", path: "examples/x.json" });
    const root = mkdtempSync(join(tmpdir(), "efsim-ref-scenario-"));
    const file = scenarioFile("HEAD:examples/antal-focus.scenario.json", ROOT, root);
    expect(file.startsWith(join(root, "scratch", "at-files"))).toBe(true);
    const builds = (JSON.parse(readFileSync(join(ROOT, "examples/antal-focus.scenario.json"), "utf8")) as { team: unknown[] }).team.filter((b) => typeof b === "string");
    expect(builds.length).toBeGreaterThan(0);
    expect(readScenario(file).team.map((b) => b.operator)).toEqual(readScenario(join(ROOT, "examples/antal-focus.scenario.json")).team.map((b) => b.operator));
    expect(() => scenarioFile("no-such-ref-xyz:examples/antal-focus.scenario.json", ROOT, root)).toThrow(/isn't a commit/);
    expect(() => scenarioFile("HEAD:examples/no-such.scenario.json", ROOT, root)).toThrow(/has no examples\/no-such\.scenario\.json/);
  });
});
