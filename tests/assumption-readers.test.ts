// Every reader of an assumption takes the run's readings (round 19; the break-hold reports point 1 and point 3):
// holds.ts tickBounds was called from buffreplay.ts without the replay's `assume`, so under `measure --variant
// break-hold=…` the engine held the breaks one way and the hidden holds' tick bounds another, with no warning.
//
// Two checks. The static one: no code reads a reading by hand (`assume?.[id] ?? …default`, `ENGINE_ASSUMPTIONS.find`)
// outside the registry's readingOf (packages/engine/src/assumptions.ts), so every read is traced. The run: a log's whole
// check (snapshotEntry: placement, replay, hidden holds, check, totals) under every assumption given explicitly at its
// default reading, so the run is the default one, with every read traced (traceReadings): a reader that was handed
// `{}` or nothing instead of the run's readings reports a default the run didn't give, and fails here. 6339 (Stagger
// breaks, several targets and kills: break-hold, break-hold-place, logged-purges, kill-gaps, enemy-hp) runs in under
// a second; 9090's and 4d60's (holds, away stretches, a whole-game pause) in tests/slow/assumption-readers-logs.test.ts.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { readingOf, SIMULATION_ASSUMPTIONS, traceReadings } from "@efsim/engine";
import { checkSide, readerLines, readingSites, siteName, sitesIn } from "../packages/cli/src/readingsites.ts";
import { defaultedReads, readSite } from "./helpers/readings.ts";

const data = loadGameData();
const ROOT = new URL("..", import.meta.url).pathname;

function sources(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith(".ts"))
    .map((f) => join(dir, f));
}

describe("assumption readers", () => {
  it("read a reading only through readingOf / engineReading (packages/engine, logs, cli, data)", () => {
    const byHand = /\bassume\??\.?\[|ENGINE_ASSUMPTIONS\.find\(|kitAssumptions\([^)]*\)\.find\(/;
    const offenders = ["packages/engine/src", "packages/logs/src", "packages/cli/src", "packages/data/src"]
      .flatMap(sources)
      .filter((f) => !f.endsWith("engine/src/assumptions.ts"))
      .flatMap((f) =>
        readFileSync(join(ROOT, f), "utf8")
          .split("\n")
          .map((line, i) => ({ i, line }))
          .filter(({ line }) => byHand.test(line) && !/^\s*(\/\/|\*)/.test(line))
          .map(({ i, line }) => `${f}:${i + 1}: ${line.trim().slice(0, 120)}`),
      );
    expect(offenders, "a run's reading goes through readingOf / engineReading; a registry entry's metadata (question, readings, checkReaders) through engineAssumption(id)").toEqual([]);
  });

  it("take the run's readings through a log's whole check (6339)", () => {
    const { defaulted, reads } = defaultedReads(data, "6339");
    expect(reads).toBeGreaterThan(0);
    expect(defaulted, "read at their defaults though the run gave every reading: a reader not handed the run's `assume`").toEqual([]);
  });

  // Round 33 (the round-35-order report point 1): a simulation reading the check reads too names its check readers,
  // both ways, so one reading's two code paths are listed beside it (`efsim assumptions --readers`).
  it("name every log-check reader of a simulation reading in its checkReaders, and each one reads it", () => {
    const sites = readingSites();
    expect(sitesIn("x.ts", 'export function f() {\n  return readingOf(\n    a, "b-c");\n}\nconst g = () => engineReading(s, "d");\n').map((s) => `${s.id} ${s.fn} ${s.line}`)).toEqual(["b-c f 2", "d g 5"]);
    const problems = SIMULATION_ASSUMPTIONS.flatMap((a) => {
      const check = new Set(sites.filter((s) => s.id === a.id && checkSide(s)).map(siteName));
      const listed = a.checkReaders ?? [];
      return [
        ...[...check].filter((s) => !listed.includes(s)).map((s) => `${a.id}: ${s} reads it in the log check: add it to the assumption's checkReaders (packages/engine/src/assumptions.ts)`),
        ...listed.filter((s) => !check.has(s)).map((s) => `${a.id}: checkReaders names ${s}, which doesn't read it (readingOf(…, "${a.id}"))`),
      ];
    });
    expect(problems).toEqual([]);
    expect(readerLines("combustion-snapshot", sites)).toEqual(["  read by the simulation: advance.ts advanceFrom", "  read by the log check: logcheck.ts tickSnapshotSource"]);
  });

  // Round 20 (the break-placement report point 1): a defaulted read names its caller, not only its id.
  it("names where a defaulted read was made", () => {
    const sites: string[] = [];
    const readerWithoutTheRun = () => readingOf(undefined, "break-hold");
    traceReadings((r) => {
      if (!r.given) sites.push(readSite(new Error().stack));
    }, readerWithoutTheRun);
    expect(sites).toHaveLength(1);
    expect(sites[0]).toMatch(/^tests\/assumption-readers\.test\.ts:\d+( \(\S+\))?$/);
  });
});
