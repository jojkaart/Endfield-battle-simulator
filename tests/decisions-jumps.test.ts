// The replay's decisions (tests/decisions.test.ts), its jump cases (JUMPDROP: 489c's Rossi, f879's Laevatain, c779's
// Wulfgard) and `totals --by crit` (enginecheck.ts TotalsCrit). Split from tests/decisions.test.ts in round 56 (the
// round-54-tools report point 2: that file took 72 s alone, 110 s in a premerge).
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { pathWords, logBuffReplay, readLogFixture, replayDecisions, totalsView } from "@efsim/logs";
import { ROOT } from "./logverdicts.ts";

const data = loadGameData();

describe("the replay's decisions", () => {

  it("489c's Rossi sequence 2 at 51.57 s: the late path's jump dropped for the perfect landing the log shows (JUMPDROP)", () => {
    // Two teammates' combos between her sequences put it past the ring by the replay; the 18.43 s one is inside it since
    // round 89 (her own hit-stop before the perfect hit: the press 10 frames sooner), so the kit's condition agrees.
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-489c0be3e162.json"));
    const drops = replayDecisions(data, logBuffReplay(data, fx).replay).filter((x) => x.kind === "JUMPDROP" && x.t < 60000);
    expect(drops.map((x) => x.text)).toEqual([expect.stringMatching(/^Rossi combo_3_skill \(made at 51\.57\): its jump 0 → 212 dropped, the logged landing\(s\) perfect@52\.87/)]);
  });

  // Round 44 (the round-43-time-gates report point 2): a JUMPDROP line names the cast's other planned jumps and what
  // became of each, so a dropped jump behind another path reads as such without a SkillData dig.
  it("f879's Laevatain battle skill at 18.27 s: each JUMPDROP line names the cast's path (the other jumps, dropped or kept)", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-f8793bc8aea2.json"));
    const drops = replayDecisions(data, logBuffReplay(data, fx).replay).filter((x) => x.kind === "JUMPDROP" && x.t > 19000 && x.t < 20000);
    expect(drops.map((x) => x.text)).toEqual([
      expect.stringMatching(/its jump 30 → 80 dropped, .*; the cast's path: 37 → 215 dropped, 214 → 231 kept$/),
      expect.stringMatching(/its jump 37 → 215 dropped, .*; the cast's path: 30 → 80 dropped, 214 → 231 kept$/),
    ]);
    expect(pathWords(undefined)).toBe("");
    expect(pathWords([])).toBe("; the cast's path: no other planned jump");
    expect(pathWords([{ frame: 400, from: 117, to: 247, fate: "unreached", why: "in the part an earlier kept jump skips" }, { frame: 314, from: 31, to: 118, fate: "kept" }])).toBe("; the cast's path: 117 → 247 unreached (in the part an earlier kept jump skips), 31 → 118 kept");
  });

  // A jump in the part an earlier kept jump of the cast skips is never reached: Wulfgard's battle skill on a Combusted
  // enemy jumps 31 → 118 past the plain path's 117 → 247, so the Combusted path's extra shot doesn't drop it (c779's
  // four casts, each a JUMPDROP line before).
  it("c779's Wulfgard battle skills on a Combusted enemy: the extra shot drops no unreached plain-path jump (round 43)", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-c7790d76a4f0.json"));
    const { replay } = logBuffReplay(data, fx);
    expect(replayDecisions(data, replay).filter((x) => x.kind === "JUMPDROP" && x.operator === "chr_0006_wolfgd")).toEqual([]);
    const st = replay.stateAt(384);
    expect(st?.acting["chr_0006_wolfgd"]?.skips?.some((k) => k.from === 31 && k.to === 118)).toBe(true);
  });
});

describe("totals --by crit", () => {
  it("0c14: every matched landing in one of the four kinds, the known and exact ones the log's or the value's", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-0c14fb3ce77d.json"));
    const text = totalsView(data, fx, { byCrit: true, operators: ["chr_0028_wulfa"] });
    expect(text).toMatch(/Rossi: matched [\d,]+ vs [\d,]+/);
    expect(text).toMatch(/ {6}exact +\d+ {2}([\d,]+) vs \1 \(\+0\.0%/);
    // The kinds' landings add up to the matched ones (since break-hold, 2026-11-27, none of Rossi's is `expected`).
    const matched = Number(/Rossi: matched [\d,]+ vs [\d,]+ \([^,]+, (\d+) landing/.exec(text)?.[1]);
    const kinds = [...text.matchAll(/ {6}(?:known|exact|read|expected) +(\d+) /g)].reduce((t, m) => t + Number(m[1]), 0);
    expect(kinds).toBe(matched);
  });
});
