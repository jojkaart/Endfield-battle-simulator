// Round 68 (the round-67-world-hold report point 1): a fixture's clock holds have one source, replaysteps.ts
// logClockHolds (its pauses, the placed hidden holds, the break holds placed before their ms), which the log replay's
// steps (replayrun.ts replayOnce) and the unaided run (unaided.ts unaidedHolds) both read. Round 67 had found 2ca3's
// "world hold the simulation lacks" to be its fixture pause, which the unaided run, building its own steps, never read.
// Its source scan registers here (round 70, the round-68-unaided report point 8; registry-checks.ts headerScans):
// scans: packages/engine/src/, packages/logs/src/, packages/data/src/, packages/cli/src/
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { codeLines } from "./helpers/code-text.ts";
import { loadGameData } from "@efsim/data";
import { logBuffReplay, logClockHolds, loggedStagger, replaySteps, unaidedClockHolds, unaidedHolds } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";
import { ROOT } from "./logverdicts.ts";

const data = loadGameData();

describe("logClockHolds", () => {
  it("lists the pauses (every clock), the hidden holds (the world's) and the breaks placed before their ms, in frame order", () => {
    const holds = logClockHolds({ pauses: [{ at: 1000, ms: 500, why: "a test" }] }, { hidden: [{ frame: 30, frames: 4 }, { frame: 10, frames: 2 }], breaks: [{ at: 40, from: 36 }, { at: 50, from: 50 }], breakFrames: 9 });
    expect(holds).toEqual([
      { kind: "hidden", frame: 10, frames: 2, clocks: "world" },
      { kind: "pause", frame: 30, frames: 15, clocks: "all" },
      { kind: "hidden", frame: 30, frames: 4, clocks: "world" },
      { kind: "break", frame: 36, frames: 9, clocks: "all" },
    ]);
  });

  it("is what the replay's steps hold at and what the unaided run takes (2ca3: one 3.64 s pause at 19.00 s)", () => {
    const fx = devFixture("2ca3");
    const replay = logBuffReplay(data, fx);
    const holds = logClockHolds(fx, { hidden: replay.replay.hiddenHolds?.holds ?? [] });
    expect(holds.filter((h) => h.kind === "pause")).toEqual([{ kind: "pause", frame: 570, frames: 109, clocks: "all" }]);
    expect(unaidedHolds(fx, replay.replay, "hidden")).toEqual(holds.filter((h) => h.frames > 0));
    const steps = replaySteps(loggedStagger(fx), holds, [], []);
    expect(steps.filter((s) => s.pause !== undefined).map((s) => [s.frame, s.pause])).toEqual([[570, 109]]);
    expect(steps.filter((s) => s.hold !== undefined).length).toBe(holds.filter((h) => h.kind === "hidden").length);
  });

  // Round 68: the unaided run hands them to the engine as TimelineScenario.clockHolds (B's field), whole frames from 1.
  it("become the unaided scenario's clock holds: a pause every clock, a hidden hold the world's, whole frames from frame 1", () => {
    expect(unaidedClockHolds([{ kind: "pause", frame: 0, frames: 15, clocks: "all" }, { kind: "hidden", frame: 30, frames: 0.4, clocks: "world" }, { kind: "hidden", frame: 40, frames: 2.6, clocks: "world" }])).toEqual([
      { frame: 1, frames: 15, clocks: "all" },
      { frame: 40, frames: 3, clocks: "world" },
    ]);
  });
});

/** The source files allowed to read a fixture's `pauses` (`<x>.pauses`) and why. */
const PAUSE_READERS: Readonly<Record<string, string>> = {
  "packages/logs/src/replaysteps.ts": "logClockHolds itself",
  "packages/logs/src/awayview.ts": "a view printing the fixture's pauses beside the casts they stretch (no clock)",
};

describe("a fixture's pauses have one reader", () => {
  it("reads LogFixture.pauses only in logClockHolds (and the listed views)", () => {
    const found: string[] = [];
    for (const pkg of ["engine", "data", "logs", "cli"]) {
      const dir = join(ROOT, "packages", pkg, "src");
      const walk = (d: string): void => {
        for (const e of readdirSync(d, { withFileTypes: true })) {
          const p = join(d, e.name);
          if (e.isDirectory()) walk(p);
          // A read in code (`fx.pauses`, `d.fx.pauses`), not a comment's "LogFixture.pauses".
          else if (e.name.endsWith(".ts") && codeLines(readFileSync(p, "utf8"), /\b(?!LogFixture\b)\w+\.pauses\b/).length) found.push(p.slice(ROOT.length + 1));
        }
      };
      walk(dir);
    }
    expect(found.filter((f) => !(f in PAUSE_READERS)).sort()).toEqual([]);
  });
});
