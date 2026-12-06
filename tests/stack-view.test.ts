// `zmdlogs stack <owner:stack>` (packages/logs/src/stackview.ts, round 18, the log-only report point 3): a kit stack's
// value at each cast the replay made, from the replay's stack trace. Structural, on 1d91's Typhoeus and her Signs: each
// row's value after is its value before carried through the changes it lists.
import { describe, expect, it } from "vitest";
import { loadGameData, operatorId } from "@efsim/data";
import { consumerPath, devFixtures, stackAtCasts, stackView } from "@efsim/logs";

const data = loadGameData();
const logs = devFixtures({ ids: ["1d91"] });
const fx = (logs[0] as (typeof logs)[number]).fx;
const T = operatorId(data, "Typhoeus");

describe("a kit stack's value at each cast (stackAtCasts)", () => {
  const rows = stackAtCasts(data, fx, T, "signs", { skill: /combo/ });
  it("gives a row per matching cast, each after its value before carried through the changes it lists", () => {
    expect(rows.length).toBeGreaterThan(2);
    expect(rows.some((r) => r.operator === T && (r.before ?? 0) > 0)).toBe(true);
    for (const r of rows) {
      const last = r.changes.at(-1);
      if (last) expect(last).toMatch(new RegExp(`→ ${r.after ?? "unset"} at `));
      else expect(r.after).toBe(r.before);
    }
  });
  it("prints a line per cast and a count per skill and value before", () => {
    const text = stackView(data, logs, T, "signs", { skill: /combo/ });
    expect(text).toMatch(/^Typhoeus:signs at each cast the replay made/);
    expect(text).toMatch(/Typhoeus combo_skill\w*( \(placed as \w+\))?: \d+ → \d+/);
    expect(text).toMatch(/Over 1 log\(s\) with Typhoeus: casts by skill and the value before them:/);
  });
});

// Round 54, the round-53-laevatain report point 5: a use-up on the frame of the owner's next cast belongs to the next
// row, so a row whose span changed nothing names it (atNext); 7b54's 34.47 s battle skill at 4 Melting Flame used
// them up only at her 36.83 s combo's frame.
describe("a row whose span changed nothing names the next cast's frame's changes (atNext)", () => {
  const L = operatorId(data, "Laevatain");
  const seven = (devFixtures({ ids: ["7b54"] })[0] as (typeof logs)[number]).fx;
  const rows = stackAtCasts(data, seven, L, "melting_flame", { skill: /normal_skill/ });
  it("is set only on a row with no change of its own", () => {
    for (const r of rows) if (r.atNext) expect(r.changes).toEqual([]);
    const late = rows.find((r) => Math.abs(r.t - 34470) < 40);
    expect(late?.before).toBe(4);
    expect(late?.after).toBe(4);
    expect(late?.atNext?.[0]).toMatch(/^4 → 0 at 36\.83 \(cast \w*combo_skill\)/);
  });
});

// Round 56 (the round-55-laevatain report point 3): 1a77's 60.47 s battle skill read "4 → 4", and only `decisions
// --kind JUMPDROP` showed why: its 30 → 80 jump dropped for a Magma Fragment tick, so the extra hit that consumes
// Melting Flame (frame 104) sat in the part its 37 → 215 jump skips. The row names its path where that is so.
describe("a row whose cast's consumer of the stack sits on a skipped part names the path (consumerPath)", () => {
  const L = operatorId(data, "Laevatain");
  const one = (devFixtures({ ids: ["1a77"] })[0] as (typeof logs)[number]).fx;
  const rows = stackAtCasts(data, one, L, "melting_flame", { skill: /normal_skill/ });
  it("1a77 60.47 s: 30 → 80 dropped, 37 → 215 taken, the consumer at frame 104 skipped; the casts whose consumer lands have none", () => {
    expect(rows.filter((r) => r.path !== undefined).map((r) => [Math.round(r.t / 10) / 100, r.path])).toEqual([[60.47, "30 → 80 dropped (JUMPDROP), 37 → 215 taken, 214 → 231 unreached: its consumer empowered_extra (frame 104) on a skipped part"]]);
  });
  it("reads the jumps from the records only, the consumer by its StackRequirement", () => {
    const hits = [{ id: "extra", frames: [104], requires: { stack: "s", atLeast: 4 } }, { id: "plain", frames: [50] }] as never;
    expect(consumerPath(hits, "s", {})).toBeUndefined();
    expect(consumerPath(hits, "s", { keptSkipped: [{ frame: 0, from: 37, to: 215, landings: [], path: [] }] })).toBe("37 → 215 taken (BOTHPATHS): its consumer extra (frame 104) on a skipped part");
    expect(consumerPath(hits, "other", { keptSkipped: [{ frame: 0, from: 37, to: 215, landings: [], path: [] }] })).toBeUndefined();
    expect(consumerPath(hits, "s", { dropped: [{ frame: 0, from: 37, to: 215, landings: [], path: [] }] })).toBeUndefined();
  });
});
