// The single cases of tests/replayrecord.test.ts that replay 4d60 under a trace or a reading (40–60 s each alone):
// moved here in round 56 (the round-54-tools report point 2: the file took 147 s alone and timed out under load).
// `npm run test:logs` runs them.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { logBuffReplay, readLogFixture, replayView } from "@efsim/logs";
import { ROOT } from "../logverdicts.ts";

const data = loadGameData();
// The readings these cases were found under: since round 61 (kit assumption liino-soundwave-reach `logged`) the
// replay's Medicant layers follow the listing's, and those clocks place hidden holds of their own in 4d60 (one frame
// before Zhuang Fangyi's 10.00 s combo slow-down; 210 frames inside the 27.38–37.00 s stretch under pause-holds `away`).
const TEAM = { "liino-soundwave-reach": "team" };

describe("the replay's record", () => {

  it("traces an enemy status by applier, a moved application read as a hold, without changing the replay", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-4d60e7fe92c2.json"));
    const plain = logBuffReplay(data, fx, { assume: TEAM }).replay;
    const traced = logBuffReplay(data, fx, { assume: TEAM, trace: ["status:electrification"] }).replay;
    expect(traced.hits.map((h) => h.damage)).toEqual(plain.hits.map((h) => h.damage));
    // Perlica's Electrification from 4.67 s, held by Zhuang Fangyi's combo slow-down at 10.00 s: its application moves.
    const held = traced.statusTraces.find((x) => x.status === "electrification" && x.operator === "chr_0004_pelica" && x.from !== null && x.to !== null && x.to.appliedAt !== x.from.appliedAt);
    expect(held?.step).toMatch(/^cast /);
    const text = replayView(data, fx, { trace: ["status:electrification"], from: 4000, to: 11000, assume: TEAM });
    expect(text).toMatch(/TRACE {2}status:electrification by Perlica: none → level 1 applied \d+\.\d\d expiry \d+\.\d\d at cast /);
    expect(text).toMatch(/\(application moved \+\d+ frames: a hold, not a reapplication\)/);
    expect(text).toMatch(/LANE {3}status:electrification by Perlica: the log's run since 4\.67, listed to \d+\.\d\d/);
  });

  it("holds every timer across an away stretch the log shows as a pause (4d60 27.38–37.00 s; pause-holds `paused`)", () => {
    // Arcane's string goes on across it (attack 2 → attack 3) and every clock spanning it runs past its end by most of
    // its length: the holds go there, so Perlica's Electrification from 21.37 s is still on for Zhuang Fangyi's combo at
    // 37.00 s, and her battle skill at 42.98 s strikes 6 times, as logged (3 without the pause).
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-4d60e7fe92c2.json"));
    const strikes = (assume?: Record<string, string>) => {
      const { replay } = logBuffReplay(data, fx, { assume: { ...TEAM, ...assume } });
      const inStretch = (replay.hiddenHolds?.holds ?? []).filter((h) => h.frame >= 821 && h.frame <= 1110).reduce((t, h) => t + h.frames, 0);
      const n = replay.hits.filter((h) => h.operator === "chr_0030_zhuangfy" && /^(strike|final)_/.test(h.hitId) && h.frame >= 1289 && h.frame < 1400).length;
      return { inStretch, n };
    };
    const paused = strikes();
    expect(paused.n).toBe(6);
    expect(paused.inStretch).toBeGreaterThan(240);
    expect(strikes({ "pause-holds": "away" })).toEqual({ inStretch: 0, n: 3 });
  });
});
