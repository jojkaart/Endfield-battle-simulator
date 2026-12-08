// The small public API for probes (round 26, the Kay-pickups report points 1–2 and round 25's own report point 1):
// replayStates (a rotation's states without a hand-written loop), readRules (a rule list read and resolved), and
// rewriteFixture (a fixture edited as written, never with its overrides applied).
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { replayStates, simulate, landedHits } from "@efsim/engine";
import { readRules, readScenario } from "@efsim/cli";
import { readLogFixture, readLogFixtureRaw, rewriteFixture } from "@efsim/logs";
import { ROOT } from "./logverdicts.ts";

const data = loadGameData();

describe("replayStates", () => {
  const scenario = readScenario(join(ROOT, "examples/arclight-solo.scenario.json"));

  it("ends where simulate ends, with each press's states and a grid", () => {
    const run = replayStates(data, scenario, { every: 30 });
    const sim = simulate(data, scenario);
    expect(landedHits(run.final).reduce((s, h) => s + h.exact, 0)).toBeCloseTo(sim.total, 6);
    expect(run.final.frame).toBe(scenario.durationFrames);
    expect(run.presses.length).toBe(scenario.rotation.length);
    for (const p of run.presses) expect(p.after.casts.length).toBeGreaterThan(p.before.casts.length);
    expect(run.samples.map((s) => s.frame)).toEqual(Array.from({ length: Math.floor(scenario.durationFrames / 30) + 1 }, (_, i) => i * 30));
    expect(replayStates(data, scenario).samples).toEqual([]);
  });
});

describe("readRules", () => {
  it("reads a rule list and resolves it for the team", () => {
    const scenario = readScenario(join(ROOT, "examples/estella-si-akekuri-arcane.scenario.json"));
    const list = readRules(join(ROOT, "examples/estella-si-akekuri-arcane.rules.json"), data, scenario.team);
    expect(list.rules.length).toBeGreaterThan(0);
    const ids = new Set(scenario.team.map((b) => b.operator));
    for (const r of list.rules) if ("operator" in r && typeof r.operator === "string") expect(ids.has(r.operator)).toBe(true);
  });
});

describe("rewriteFixture", () => {
  it("edits the fixture as written: its buildOverrides stay overrides", () => {
    const src = join(ROOT, "fixtures/pending/zmdlogs-99fb3c35fda2.json");
    const dir = mkdtempSync(join(tmpdir(), "rewrite-fixture-"));
    const file = join(dir, "zmdlogs-99fb3c35fda2.json");
    try {
      copyFileSync(src, file);
      expect(readLogFixture(file).team).not.toEqual(readLogFixtureRaw(file).team);
      expect(rewriteFixture(file, (raw) => raw)).toBe(false);
      expect(readFileSync(file, "utf8")).toBe(readFileSync(src, "utf8"));
      expect(rewriteFixture(file, (raw) => ({ ...raw, description: `${raw.description} (edited)` }))).toBe(true);
      expect(readLogFixtureRaw(file).team).toEqual(readLogFixtureRaw(src).team);
      expect(() => rewriteFixture(file, (raw) => ({ ...raw, hits: "none" }) as never)).toThrow(/invalid/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
