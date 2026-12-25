// scripts/smoke.ts --examples: every example scenario played outside the lock (round 54), and under readings against
// the defaults (round 60, the round-59-combo-windows report point 5: a kit assumption's default flip broke an example,
// found by editing the kit, since smoke took no reading).
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { assumeLines, assumeValues, exampleReaders, examplesAssume, examplesLines } from "../scripts/smoke.ts";

// Round 54 (the round-53-combo-windows report point 1): the examples played outside the lock when a kit file changed.
describe("smoke --examples", () => {
  it("names each example that stops playing, its error and the tests reading it", () => {
    expect(examplesLines([{ file: "a.scenario.json", error: null }], () => [])).toEqual(["smoke --examples: all 1 examples play (their totals are tests/examples.test.ts's; the engine's timing tests are plain smoke's, not run here)"]);
    const lines = examplesLines([{ file: "a.scenario.json", error: null }, { file: "b.scenario.json", error: "step 4: Liino's combo window is shut" }], (f) => (f === "b.scenario.json" ? ["tests/kit-x.test.ts"] : []));
    expect(lines[0]).toMatch(/^smoke --examples: 1 of 2 examples stop playing/);
    expect(lines.slice(1)).toEqual(["  b.scenario.json: step 4: Liino's combo window is shut", "    read by tests/kit-x.test.ts"]);
  });
  it("finds the test files naming an example", () => {
    expect(exampleReaders("liino-laevatain.scenario.json")).toEqual(expect.arrayContaining(["tests/kit-antal.test.ts", "tests/kit-camille.test.ts"]));
  });
});

describe("smoke --examples --assume", () => {
  it("reads every --assume, and checks the readings against the kits' and the engine's", async () => {
    expect(assumeValues(["--examples", "--assume", "a=b", "--assume=c=d"])).toEqual(["a=b", "c=d"]);
    expect(assumeValues(["--examples"])).toEqual([]);
    expect(await examplesAssume(["liino-combo-cosmovoice=vocalist-only"])).toEqual({ "liino-combo-cosmovoice": "vocalist-only" });
    await expect(examplesAssume(["liino-combo-cosmovoice=never"])).rejects.toThrow(/no reading never/);
  });

  it("lists only the examples that stop, play only under the readings or move, the rest counted", () => {
    const plain = [
      { file: "a.scenario.json", error: null, total: 1000 },
      { file: "b.scenario.json", error: null, total: 2000 },
      { file: "c.scenario.json", error: null, total: 3000 },
      { file: "d.scenario.json", error: "step 2: shut" },
    ];
    const under = [
      { file: "a.scenario.json", error: null, total: 1000 },
      { file: "b.scenario.json", error: "frame 427: its combo trigger hasn't happened" },
      { file: "c.scenario.json", error: null, total: 2970 },
      { file: "d.scenario.json", error: null, total: 10 },
    ];
    const lines = assumeLines(plain, under, { "liino-combo-cosmovoice": "vocalist-only" }, (f) => (f === "b.scenario.json" ? ["tests/policy.test.ts"] : []));
    expect(lines).toEqual([
      "smoke --examples --assume liino-combo-cosmovoice=vocalist-only: 4 examples played at the defaults and under the readings; 1 play with the same total",
      "smoke --examples: 1 stop playing under the readings (repair under them: npm run -s efsim -- repair examples/<file> --assume liino-combo-cosmovoice=vocalist-only):",
      "  b.scenario.json: frame 427: its combo trigger hasn't happened",
      "    read by tests/policy.test.ts",
      "smoke --examples: 1 whose total moves under the readings:",
      "  c.scenario.json: total 3000 → 2970 (-1.00%)",
      "  d.scenario.json: plays only under them (at the defaults: step 2: shut)",
    ]);
    expect(() => assumeLines(plain, under.slice(1), {}, () => [])).toThrow(/the plays differ/);
  });

  // Round 84 (the round-75-contribution report point 2): a background --examples waited on for smoke's done line.
  it("ends with a done line of its own, not smoke's, and leaves no run record", () => {
    const runs = mkdtempSync(join(tmpdir(), "efsim-smoke-runs-"));
    const r = spawnSync(process.execPath, [join(import.meta.dirname, "..", "scripts", "smoke.ts"), "--examples", "--assume", "liino-combo-cosmovoice=never"], { encoding: "utf8", env: { ...process.env, EFSIM_RUNS_DIR: runs } });
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/no reading never/);
    expect(r.stdout).toBe("EFSIM-DONE smoke-examples fail\n");
    expect(existsSync(join(runs, "smoke.json"))).toBe(false);
    rmSync(runs, { recursive: true, force: true });
  });

  it("refuses --assume without --examples", () => {
    const r = spawnSync(process.execPath, [join(import.meta.dirname, "..", "scripts", "smoke.ts"), "--assume", "liino-combo-cosmovoice=vocalist-only"], { encoding: "utf8" });
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/--assume goes with --examples/);
  });
});
