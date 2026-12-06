// The log replay's team SP lines (tests/sp-view.test.ts), on a stage's own SP and a pre-fight press: c28e's Tower 25
// grants and af7c's cast at frame −30. Split from tests/sp-view.test.ts in round 56 (the round-54-tools report point 2:
// that file took 52 s alone, 64 s in a premerge).
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { readLogFixture, replayView } from "@efsim/logs";

const ROOT = join(import.meta.dirname, "..");
const data = loadGameData();

describe("zmdlogs replay: TOPUP and --sp (0eef's and 79cc's openings)", () => {

  it("c28e's Tower 25: the stage's 10 SP at each combo is a grant at the cast, no spend (the round-37-stage report point 3)", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-c28e9ea4f0fe.json"));
    const text = replayView(data, fx, { from: 2000, to: 3200, sp: true });
    expect(text).toMatch(/2\.37 {2}SP {5}\+10\.0 stage grant at Tangtang's cast \(stage team buff, after the cast's spend\)/);
    expect(text).not.toMatch(/SP {5}−\S+ \S+ combo_skill/);
  });

  it("af7c: a pre-fight press (a cast at frame −30) is sampled at 0, not a step back (2026-12-01: --sp threw)", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-af7ca2c6337c.json"));
    const text = replayView(data, fx, { to: 6000, sp: true });
    expect(text).toMatch(/SP {5}[+−]/);
  });
});
