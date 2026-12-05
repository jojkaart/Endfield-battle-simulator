// Each totals leave-out's cited example, run again (round 49; tests/exemption-examples.test.ts does the same for the
// verdict exemptions, an UnquantifiedReason each, and this file is its half for the totals: one file of both would run
// past 40 s). A leave-out takes a replay-only landing's damage out of the fight totals (enginecheck.ts TotalsLeaveOut);
// its example is its premise: the test fails when the cited row is counted again (the engine now matches it, or a rule
// of onesided.ts whiffsLeftOut keeps it) or its premise stops holding. A failure here is news, not a regression:
// re-read the leave-out (does it still hide real errors?), then cite a row it still leaves out, or drop the reason.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { checkLog, devFixtures, engineHits, engineReport, logBuffReplay } from "@efsim/logs";

const data = loadGameData();

/**
 * One example per totals leave-out reason a default reading uses: the fixture, a left-out row's ms (rounded to 10 ms)
 * and operator, under the reading that leaves it out. fight-opening `damage` isn't a default reading:
 * tests/totals-leave-out.test.ts runs its 9d9b example.
 */
const EXAMPLES: Record<string, { readonly fixture: string; readonly t: number; readonly operator: string; readonly assume: Readonly<Record<string, string>> }> = {
  // Tangtang's first battle-skill shot in c627 (4.70 s): the log's bar takes no step for it, the cast's later shots logged.
  whiff: { fixture: "c627", t: 4700, operator: "chr_0027_tangtang", assume: { "totals-whiffs": "left-out" } },
};

describe("each totals leave-out's cited example", () => {
  for (const [reason, ex] of Object.entries(EXAMPLES)) {
    it(`${reason}: ${ex.fixture} ${ex.t} ms is still left out for it, its own effects absent from the log`, () => {
      const fx = (devFixtures({ ids: [ex.fixture] })[0] as { fx: Parameters<typeof checkLog>[1] }).fx;
      const replay = logBuffReplay(data, fx, undefined, { assume: ex.assume });
      const byHit = engineHits(data, fx, replay);
      const totals = engineReport(data, fx, replay, byHit, checkLog(data, fx, { replay, engineHits: byHit })).totals;
      const row = totals.oneSided.find((x) => x.side === "replay" && x.operator === ex.operator && Math.round(x.t / 10) * 10 === ex.t);
      expect(row, `no replay-only row of ${ex.operator} at ${ex.t} ms in ${ex.fixture}`).toBeDefined();
      expect(row?.leftOut, `${ex.fixture} ${ex.t} ms is counted now (${row?.context}, ${row?.own?.verdict}): re-read the ${reason} leave-out (onesided.ts whiffsLeftOut), then cite a row it still leaves out or drop it`).toBe(reason);
      expect(row?.own?.effects.some((e) => e.log === "not seen") && !row?.own?.effects.some((e) => e.log === "seen"), "its premise: an own effect the log lacks, none it shows").toBe(true);
    });
  }
});
