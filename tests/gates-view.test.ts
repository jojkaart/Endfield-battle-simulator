// `zmdlogs gates` and measure's time gates (round 43, cast lengths and time gates): packages/logs gatesview.ts.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { gateRows, gateSummary, gatesView, readLogFixture, type GateRow } from "@efsim/logs";
import { ROOT } from "./logverdicts.ts";

const data = loadGameData();

const row = (over: Partial<GateRow>): GateRow => ({ log: "aaaa", operator: "chr_0016_laevat", kind: "basic", skillId: "chr_0016_laevat_attack2", frame: 300, ...over });

describe("time gates", () => {
  it("summarises a fight's rows as counts: locks by kind, cooldowns, combo windows (measure's describing extra)", () => {
    const rows = [
      row({ lock: { frame: 310, slack: -10, words: "w" } }),
      row({ lock: { frame: 299, slack: 1, words: "w" } }),
      row({ lock: { frame: 301, slack: -1, words: "w" } }),
      row({ kind: "combo", skillId: "chr_0016_laevat_combo_skill", lock: { frame: 290, slack: 10, words: "w" }, cooldown: { ready: 320, slack: -20 }, window: false }),
      row({ kind: "combo", skillId: "chr_0016_laevat_combo_skill", cooldown: { ready: 200, slack: 100 }, window: true }),
    ];
    expect(gateSummary(rows)).toEqual({ lock: { basic: { n: 3, early: 1 }, combo: { n: 1, early: 0 } }, cooldown: { n: 2, early: 1 }, windowShut: { n: 2, shut: 1 } });
  });

  it("prints per operator the lock pairs by smallest slack, the cooldowns and the combo windows, then the early presses", () => {
    const rows = [
      row({ prev: { skillId: "chr_0016_laevat_attack1", kind: "basic", frame: 280 }, lock: { frame: 310, slack: -10, words: "w" }, chainFrom: 310 }),
      row({ kind: "combo", skillId: "chr_0016_laevat_combo_skill", frame: 400, cooldown: { ready: 420, slack: -20 }, window: false }),
    ];
    const text = gatesView(data, [{ rows, windows: [{ log: "aaaa", operator: "chr_0016_laevat", from: 10, until: 40, source: "fire infliction", used: false }] }]);
    expect(text).toContain("Laevatain: 2 cast(s), 1 with a lock, 1 early");
    expect(text).toContain("  lock attack1 → attack2: 1, 1 early; smallest -0.33");
    expect(text).toContain("  cooldown combo_skill: 1, 1 early; smallest -0.67");
    expect(text).toContain("  combo: 1 press(es), 1 with the window shut (aaaa 13.33); windows opened 1, used 0: fire infliction 0/1");
    expect(text).toContain("  aaaa 10.00 Laevatain attack2: lock -0.33 after attack1 at 9.33 (its chain window from 10.33)");
  });

  // The lock is read where the previous cast's action stood last before the press: a jump it took later frees it
  // sooner (f879 14.73 s: Laevatain's plain battle skill, its 37 → 215 jump; with the replay keeping that jump).
  it("follows the previous cast's action through its jumps: f879's attack 4 at 16.13 s after the plain battle skill isn't early", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-f8793bc8aea2.json"));
    const { rows } = gateRows(data, "f879", fx);
    const r = rows.find((x) => x.operator === "chr_0016_laevat" && Math.abs(x.frame - Math.round(16.13 * 30)) <= 1);
    expect(r?.prev?.skillId).toBe("chr_0016_laevat_normal_skill");
    expect(r?.lock?.slack).toBeGreaterThanOrEqual(0);
  });
});
