// Who is controlled and who is in slot 1, asked before a search (cli settle.ts; docs/design/rules.md "Who is controlled, and who is
// in slot 1"), on fights nobody plays: each is worth what the test says of its two.
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadGameData } from "@efsim/data";
import type { TimelineScenario } from "@efsim/engine";
import { readScenario } from "@efsim/cli";
import { builtCore } from "@efsim/lean";
import rulesCommand from "../packages/cli/src/commands/rules.ts";
import { COMPARE_SEED } from "../packages/cli/src/guided.ts";
import { SearchRuns, type ListRun } from "../packages/cli/src/ruleruns.ts";
import { settle } from "../packages/cli/src/settle.ts";
import { ROOT } from "./logverdicts.ts";

builtCore();
const data = loadGameData();
const PATH = join(ROOT, "examples/si-mimino-rossi-akekuri.scenario.json");
const scenario = readScenario(PATH);
const zero = readScenario(PATH.replace(".scenario.json", "-zero.scenario.json"));

type Fight = Omit<TimelineScenario, "rotation">;
const nameOf = (id: string | undefined) => data.operators[id ?? ""]?.name ?? "";
const slot1Of = ({ team }: Fight) => nameOf(team[0]?.operator);
const orderOf = ({ team }: Fight) => team.map(({ operator }) => nameOf(operator));
const controlledOf = (fight: Fight) => nameOf(fight.controlled) || slot1Of(fight);

/** Every list deals what its fight is worth. */
const worth = (of: (fight: Fight, seed: number) => number) => {
  vi.spyOn(SearchRuns.prototype, "rollouts").mockImplementation((_, __, ___, fights) => Array.from({ length: fights }, () => []));
  return vi.spyOn(SearchRuns.prototype, "play").mockImplementation((fight, list, seeds, first = 1) =>
    Array.from({ length: seeds }, (__, i) => ({ dps: of(fight, first + i), fired: list.rules.map(() => 1), cuts: [] }) as unknown as ListRun));
};
afterEach(() => void vi.restoreAllMocks());

const settled = (margin = 0.05) => {
  const said: string[] = [];
  const options = { seconds: 5, screenSeeds: 2, confirmSeeds: 2, maxSeeds: 2, extend: 1, verifySeeds: 2, also: { scenario: zero, label: "zero" }, progress: (line: string) => said.push(line) };
  const found = settle(data, [scenario, zero], options, margin);
  return { ...found, searched: said.flatMap((line) => /^settle: (\S+) controlled, (\S+) in slot 1/.exec(line)?.slice(1).join("/") ?? []) };
};
const EACH = ["Si/Si", "Mimino/Si", "Rossi/Si", "Akekuri/Si"];

describe("who is controlled and who is in slot 1", () => {
  it("is asked of each controlled, then of each other in slot 1 with the best, and is the two that deal most", () => {
    worth((fight) => 100 + (controlledOf(fight) === "Rossi" ? 20 : 0) + (slot1Of(fight) === "Akekuri" ? 10 : 0));
    const { words, fights, searched } = settled();
    // Mimino or Rossi in slot 1 is as Si there.
    expect(searched).toEqual([...EACH, "Rossi/Akekuri"]);
    expect(words).toBe("Rossi controlled, Akekuri in slot 1");
    // The others in their order, from each start with its own energy.
    expect(fights.map((fight) => [controlledOf(fight), ...orderOf(fight)])).toEqual(Array(2).fill(["Rossi", "Akekuri", "Si", "Mimino", "Rossi"]));
    expect(fights.map(({ startEnergy }) => startEnergy)).toEqual([scenario.startEnergy, zero.startEnergy]);
  });

  it("asks slot 1 with the best two controlled where the second is within the margin, never with a third", () => {
    // With Akekuri in slot 1 the second is ahead, which only shows with Rossi controlled.
    const slot1: Readonly<Record<string, number>> = { Mimino: -3, Rossi: -4 };
    worth((fight) => ({ Si: 100, Mimino: 97, Rossi: 98, Akekuri: 90 })[controlledOf(fight)] as number + (slot1Of(fight) !== "Akekuri" ? (slot1[slot1Of(fight)] ?? 0) : controlledOf(fight) === "Rossi" ? 10 : -5));
    const { words, searched, report } = settled();
    expect(searched).toEqual([...EACH, "Si/Mimino", "Si/Rossi", "Si/Akekuri", "Rossi/Mimino", "Rossi/Rossi", "Rossi/Akekuri"]);
    expect(words).toBe("Rossi controlled, Akekuri in slot 1");
    expect(report).not.toContain("Can't be told");
  });

  it("names those it can't be told from, by the player's margin", () => {
    worth((fight) => (controlledOf(fight) === "Si" ? 100 : controlledOf(fight) === "Rossi" ? 92 : 80));
    expect(settled(0.05).report).not.toContain("Can't be told");
    vi.restoreAllMocks();
    worth((fight) => (controlledOf(fight) === "Si" ? 100 : controlledOf(fight) === "Rossi" ? 92 : 80));
    expect(settled(0.1).report).toMatch(/Can't be told from it \(10% or less.*: Rossi controlled, Si in slot 1 \(-8%\)\.\n/);
  });

  it("searches for nobody in slot 1 whom nothing asks for there, the order of two combos aside", () => {
    worth((fight) => 100 + (fight.comboPriority === undefined && slot1Of(fight) !== "Si" ? 50 : 0));
    const { words, searched, report } = settled();
    expect(searched).toEqual(EACH);
    expect(words).toBe("Si controlled, Si in slot 1");
    expect(report).toContain("In slot 1 nothing changes with Mimino, Rossi, Akekuri");
  });

  it("is told by both starts", () => {
    // Si leads from the given start by less than Mimino does from the other.
    worth((fight) => 100 + (controlledOf(fight) === (fight.startEnergy === undefined ? "Mimino" : "Si") ? (fight.startEnergy === undefined ? 20 : 10) : 0));
    const { words, report } = settled();
    expect(words).toBe("Mimino controlled, Si in slot 1");
    expect(report).toMatch(/Mimino controlled, Si in slot 1 +110 +100 +120 \*/);
  });

  it("is decided on seeds no search played", () => {
    // Each search's own seeds have Mimino ahead.
    worth((fight, seed) => 100 + (controlledOf(fight) === (seed >= COMPARE_SEED ? "Rossi" : "Mimino") ? 20 : 0));
    expect(settled().words).toBe("Rossi controlled, Si in slot 1");
  });

  it("asks slot 1 of the operators controlled it goes on with, not of the given one", () => {
    worth((fight) => (controlledOf(fight) === "Rossi" ? 120 + (slot1Of(fight) === "Mimino" ? 5 : 0) : 100));
    expect(settled().searched).toEqual([...EACH, "Rossi/Mimino"]);
  });
});

describe("efsim rules --guided --settle", () => {
  const run = async (...more: string[]) => {
    vi.spyOn(process.stderr, "write").mockImplementation(() => true);
    const { values, positionals } = parseArgs({ args: [PATH, "--duration", "5", "--verify-seeds", "2", ...more], options: rulesCommand.options, allowPositionals: true });
    return rulesCommand.run({ values, args: positionals, data: () => data, need: () => undefined } as unknown as Parameters<typeof rulesCommand.run>[0]);
  };

  it("searches the fight it settled on, and writes it beside the list for both starts", async () => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-settle-"));
    try {
      const played = worth((fight) => 100 + (controlledOf(fight) === "Rossi" ? 20 : 0) + (slot1Of(fight) === "Akekuri" ? 10 : 0));
      const report = await run("--guided", "--settle", "--rounds", "0", "--out", join(dir, "team.rules.json"));
      expect(report).toContain("Goes on with: Rossi controlled, Akekuri in slot 1.");
      const written = ["team", "team-zero"].map((name) => readScenario(join(dir, `${name}.scenario.json`)));
      expect(written.map((fight) => [controlledOf(fight), ...orderOf(fight)])).toEqual(Array(2).fill(["Rossi", "Akekuri", "Si", "Mimino", "Rossi"]));
      for (const [i, given] of [scenario, zero].entries()) {
        expect(written[i]?.startEnergy).toEqual(given.startEnergy);
        expect(new Map(written[i]?.team.map((build) => [build.operator, build]))).toEqual(new Map(given.team.map((build) => [build.operator, build])));
      }
      expect(existsSync(join(dir, "team.rules.json"))).toBe(true);
      // All lists are worth the same here, so the first start goes on: what was found for the pair, not a simple list afresh.
      expect(report).toContain("(from the list its quick search found)");
      const last = played.mock.calls.at(-1)?.[0] as Fight;
      expect([controlledOf(last), slot1Of(last)]).toEqual(["Rossi", "Akekuri"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("is refused with a list, a scenario variant, an --out it can't write beside, what can't be played, and without --guided", async () => {
    const played = worth(() => 100);
    await expect(run("--guided", "--settle", "--assume", "combo-queue=free")).rejects.toThrow("a rule list can't be played with the engine reading combo-queue=free");
    await expect(run("--guided", "--settle", "--controlled-variant", "Rossi")).rejects.toThrow("not with a scenario variant");
    await expect(run("--guided", "--settle", "--out", "scratch/list.json")).rejects.toThrow("give <name>.rules.json");
    await expect(run("--guided", "--settle", "--out", "examples/team")).rejects.toThrow("examples/");
    await expect(run(PATH.replace(".scenario.", ".rules."), "--guided", "--settle")).rejects.toThrow("not with a rules file");
    await expect(run(PATH.replace(".scenario.", ".rules."), "--settle")).rejects.toThrow("--settle goes with --guided");
    expect(played).not.toHaveBeenCalled();
  });
});
