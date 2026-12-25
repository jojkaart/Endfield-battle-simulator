// The check's targets against the replay's landings' targets in the fights read per target (6339, 7b54, 9c6e: about
// 20 s of replays, a single test of tens of seconds, so here in tests/slow/; split from tests/target-statuses.test.ts
// by scripts/split-tests.ts in round 58, the round-56-engine-records report point 4).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { formatRecord, hitRecords, targetDisagreements, targetMismatches } from "@efsim/logs";
import { devFixture } from "../helpers/fixtures.ts";

const data = loadGameData();
const fixture = devFixture;

// Round 21 (the statuses-per-target report point 2): the check's target ids against the replay's landings' targets
// (HitRecord.target `landing`, `≠ landing` in `zmdlogs hits`). Numbered in order of first hit (SECOND_PASS_TARGETS
// `free`), 7b54's second assignment had 147 of 210 hits' targets otherwise than their landings, a candidate read at
// another slug's statuses; `mapped` (a new target takes an id its landing has, targets.ts AssignOptions.ids) left
// the hits the second assignment puts on another slug than the first did, 55 of 210 (from 16.36 s: Laevatain's
// attack 2 at 1701 on a slug of its own, so the 19.59 s kill and Si's 20.21 s attacks follow), and a third replay on
// the second assignment (logcheck.ts TARGET_REPLAYS) gives the same assignment again: none.
describe("the check's targets are the replay's landings' targets (hits --json target.landing)", () => {
  it("6339 and 7b54: every hit with both; 9c6e: all but two", () => {
    const one = targetMismatches(hitRecords(data, fixture("6339")));
    expect(one.both).toBeGreaterThan(100);
    expect(one.differ).toHaveLength(0);
    const two = targetMismatches(hitRecords(data, fixture("9c6e")));
    expect(two.both).toBeGreaterThan(300);
    // Round 33 loosened this to 34 (Arcane's 58.90 s burst's Arts DMG Taken, once landed, read as decided off on the
    // 70–79 s slugs, numbered the 58.90–63.34 s hits a slug of their own); round 34 reads a unit by its latest instance
    // (targets.ts unitsAt) and the slug killed at 63.34 s is one target again: one hit differs (77.46 s, a twin).
    // Round 129: Liino's 46.63 s shot too. The replay had fired two volleys 3 frames apart for the log's one; now it
    // fires one, whose last landing is on another slug than the check puts the hit on, and its value fits both.
    expect(two.differ.length).toBeLessThanOrEqual(2);
    const records = hitRecords(data, fixture("7b54"));
    const slugs = targetMismatches(records);
    expect(slugs.both).toBeGreaterThan(200);
    expect(slugs.differ).toHaveLength(0);
    // Every hit whose target the assignment made new on it is on its landing (the id is the landing's).
    const firsts = new Map<number, (typeof records)[number]>();
    for (const r of [...records].sort((x, y) => x.t - y.t)) if (r.target && !firsts.has(r.target.index)) firsts.set(r.target.index, r);
    const made = [...firsts.values()].filter((r) => r.target?.landing !== undefined);
    expect(made.length).toBeGreaterThan(3);
    expect(made.filter((r) => !(r.target?.landing ?? []).includes(r.target?.index ?? -1)).map((r) => r.t)).toEqual([]);
    // Round 22 (the check-targets report point 1): each record carries the replay's own target and the replay count;
    // 7b54 took the third replay, and none of its hits disagree now (`zmdlogs hits --targets`).
    expect(records.filter((r) => r.target).every((r) => r.target?.replay !== undefined && r.target?.replays === 3)).toBe(true);
    expect(targetDisagreements(records)).toEqual([]);
    const off = { ...(records.find((r) => r.target) as (typeof records)[number]) };
    const moved = { ...off, target: { ...(off.target as NonNullable<(typeof off)["target"]>), replay: (off.target?.index ?? 0) + 1 } };
    expect(targetDisagreements([moved])).toHaveLength(1);
    expect(formatRecord(moved, false)).toMatch(new RegExp(`T${off.target?.index} ≠ replay T${(off.target?.index ?? 0) + 1}`));
  });
});
