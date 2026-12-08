// Cast placement of ultimates placed from several keys, variants by a stack range and Si's strokes (0eef, 3aa6, d774,
// 5082, af7b, 9c6e): split from tests/logcasts.test.ts (round 65, the suites' time: that file ran 66 s in premerge, over
// CLAUDE.md's 40 s).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { type LogHit } from "@efsim/logs";
import { readLogFixture } from "@efsim/cli";
import { distinctCasts, placeHits } from "../packages/logs/src/logcasts.ts";

const data = loadGameData();

describe("Si's strokes and Artful Intent's burst (accuracy plan A2)", () => {
  it("0eef: the logged press under Artful Intent is Initial Stroke, Final Stroke is inferred from the burst after the buff's end, and the burst lands at its logged time", async () => {
    const { logBuffReplay } = await import("@efsim/cli");
    const fx = readLogFixture(new URL("../fixtures/zmdlogs-0eef2474a26f.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx).replay;
    const si = "chr_0036_jsspsi";
    const burst = r.hits.find((h) => h.operator === si && h.hitId === "burst_inksoul");
    expect(Math.abs(((burst?.frame ?? 0) * 1000) / 30 - 10030)).toBeLessThan(50);
    // Liino's logged battle skill during her Vocalist Stance (4187 ms) leads to nothing the log shows: not cast as End
    // Stance, so the stance's ATK stays on Si's combo at 8026 ms.
    const hit = fx.hits.find((h) => h.operator === si && h.t === 8026);
    const l = r.landing(hit as LogHit);
    expect("unknown" in l ? [] : l.modifiers.map((m) => m.source).filter((x) => x.includes("Vocalist Stance"))).toHaveLength(1);
  });
});

describe("variants by a stack range (Zhuang Fangyi's strike_N / final_N by Sunderblade count)", () => {
  it("slots follow the variant with the most landings, and a logged press starts a new cast", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-3aa6ab93bad4.json", import.meta.url).pathname);
    const Z = "chr_0030_zhuangfy";
    const p = placeHits(data, fx);
    // One cast's seven strikes (32.9–34.0 s, 0.2 s apart): one cast, slots 0–6 in order (final_1 at frame 32 had taken the second).
    const strikes = fx.hits.filter((h) => h.operator === Z && h.event === `${Z}_normal_skill_ult_abilityrange` && h.t >= 32900 && h.t <= 34035);
    expect(strikes).toHaveLength(7);
    expect(new Set(strikes.map((h) => p.hits.get(h)?.cast)).size).toBe(1);
    expect(strikes.map((h) => p.hits.get(h)?.index)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("her Empyrean attacks 1 and 2, alike in every key (attack1_ult_1..4_abilityrange), are told apart by attack 1's windows, past her Empyrean battle skill (it keeps the chain)", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-d774d0ce7bd3.json", import.meta.url).pathname);
    const Z = "chr_0030_zhuangfy";
    const p = placeHits(data, fx);
    const step = (t: number) => p.hits.get(fx.hits.find((h) => h.operator === Z && h.t === t) as LogHit)?.cast.skillId.replace(`${Z}_`, "");
    // 17231 / 17896 ms: attack 1, then attack 2 in its window from frame 22 (the log's damage ×1.4 the first's); 24821 /
    // 26504 ms: the same with her Empyrean battle skill cast between (25.08 s).
    expect([17231, 17896, 24821, 26504].map(step)).toEqual(["attack1_ult", "attack2_ult", "attack1_ult", "attack2_ult"]);
    // The entities' keys beyond the first are placed (attack1_ult_2 / _3_abilityrange: 32 groups unplaced before).
    expect(fx.hits.filter((h) => h.operator === Z && /attack1_ult_[2-4]_abilityrange$/.test(h.event)).every((h) => p.hits.has(h))).toBe(true);
  });
});

describe("an ultimate placed from several keys", () => {
  it("is one cast within its own duration (Liino's at 116.5 s in d774: beats, projectiles and side projectiles 2 s apart)", async () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-d774d0ce7bd3.json", import.meta.url).pathname);
    const L = "chr_0035_liino";
    const ults = distinctCasts(placeHits(data, fx)).filter((c) => c.operator === L && c.skillId === `${L}_ultimate_skill`);
    expect(ults.filter((c) => c.start > 110000 && c.start < 125000)).toHaveLength(1);
    // So the replay lands one bomb per logged one.
    const { logBuffReplay } = await import("@efsim/cli");
    const bombs = logBuffReplay(data, fx).replay.hits.filter((h) => h.operator === L && h.hitId === "bomb");
    expect(bombs).toHaveLength(fx.hits.filter((h) => h.operator === L && h.event === `${L}_ultimate_skill_projhit_damage_02`).length);
  });

  it("is one cast placed from one key whose landings miss their slots' frames, across the operator's other casts (Ardelia's sheep in 5082 and af7b); the replay lands the sheep the log shows (a random landed count)", async () => {
    const { logBuffReplay } = await import("@efsim/cli");
    const A = "chr_0025_ardelia";
    for (const [file, n] of [["5082ceaffad1", 10], ["af7b7f865906", 5]] as const) {
      const fx = readLogFixture(new URL(`../fixtures/pending/zmdlogs-${file}.json`, import.meta.url).pathname);
      const p = placeHits(data, fx);
      const sheep = fx.hits.filter((h) => h.operator === A && h.event === `${A}_ultimate_skill_sheep_projhit`);
      expect(sheep).toHaveLength(n);
      // The sheep fly at random: 5082's land 0.2-0.9 s apart over 4 s, around her combo's bomb (5082) or attack 3 (af7b).
      expect(new Set(sheep.map((h) => p.hits.get(h)?.cast)).size).toBe(1);
      expect(sheep.map((h) => p.hits.get(h)?.index)).toEqual([...Array(n).keys()]);
      expect(distinctCasts(p).filter((c) => c.operator === A && c.kind === "ultimate")).toHaveLength(1);
      // Of the 14 (P5, 5082) or 11 (P2, af7b) planned, not the others (KitHit.landedCount).
      expect(logBuffReplay(data, fx).replay.hits.filter((h) => h.operator === A && h.skillId === `${A}_ultimate_skill`)).toHaveLength(n);
    }
  });

  it("placed from one key and overflowing its slots, is still one cast within its duration (Liino's projectiles in 9c6e at 71.8-74.2 s)", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-9c6e97486a9d.json", import.meta.url).pathname);
    const L = "chr_0035_liino";
    const ults = distinctCasts(placeHits(data, fx)).filter((c) => c.operator === L && c.kind === "ultimate");
    expect(ults).toHaveLength(1);
  });
});
