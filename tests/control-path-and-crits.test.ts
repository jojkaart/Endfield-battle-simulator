// Two readings of the 0c14 round (2026-11-26):
// - a teammate's attack on its kit's not-controlled path (engine drivers.ts controlPathLandings): Rossi's attack 4
//   jumps 0 → 189 to hit_ai (× 0.5 a hit, the controlled path × 0.2) when she isn't controlled, as the log shows at
//   0c14's 154.09 s (Si controlled) and 2fd9's 8.71 s (Mi Fu); with her controlled (0c14's 44.39 s), the controlled
//   path (d572's 9.89 s stays hit_ai: the placement put 7 landings in one cast of 5 hits, so they aren't moved);
// - a crit-unknown hit's crit read from its value in the totals (engine assumption totals-crits `read`): 0c14's Rossi
//   combo at 165.49 s, 55,903, her crit reading ×0.988, counted at it, not at expected crits (×0.82; since
//   2026-11-28 its reading is exact, the Lift's crit layer before it: the test reads Si's 122.30 s hit too). The round's
//   cases now read exactly: her ultimate's final at 27.74 s since Alesh's 12.0 s combo from the listing
//   (listed-paths.test.ts), the stab at 25.45 s (8,790) since a Lift's crit adds a Wolven Blood layer (2026-11-26).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { checkLog, controlSpans, devFixtures, engineHits, engineReport, logBuffReplay } from "@efsim/logs";

const data = loadGameData();
const ROSSI = "chr_0028_wulfa";
const fixture = (id: string) => (devFixtures({ ids: [id] })[0] as { fx: Parameters<typeof logBuffReplay>[1] }).fx;

describe("a teammate's attack 4 on its not-controlled path", () => {
  const landed = (id: string, t: number) => {
    const fx = fixture(id);
    const { replay } = logBuffReplay(data, fx);
    const h = fx.hits.find((x) => x.operator === ROSSI && x.event === `${ROSSI}_attack4` && x.t === t);
    const l = h ? replay.landing(h) : undefined;
    return l && !("unknown" in l) ? l.hitId : undefined;
  };
  it("lands hit_ai where the log shows someone else controlled", () => {
    expect(landed("0c14", 154094)).toBe("hit_ai");
    expect(landed("2fd9", 8711)).toBe("hit_ai");
  });
  it("lands the controlled path's hit where the log shows her controlled", () => {
    expect(landed("0c14", 44392)).toBe("hit");
  });
});

describe("totals-crits", () => {
  const fx = fixture("0c14");
  const parts = (assume: Record<string, string>) => {
    const replay = logBuffReplay(data, fx, undefined, { assume });
    const byHit = engineHits(data, fx, replay);
    const t = engineReport(data, fx, replay, byHit, checkLog(data, fx, { replay, engineHits: byHit })).totals;
    return (operator: string, ms: number, value: number) => t.parts.find((p) => p.logged?.operator === operator && p.logged.t === ms && p.logged.value === value)?.damage;
  };
  it("counts a crit-unknown hit at the crit its value shows under `read`, at expected crits under `expected`", () => {
    const read = parts({});
    const expected = parts({ "totals-crits": "expected" });
    // Si's ultimate hit at 122.30 s (2,238, no crit by its value): read without the crit, ×1.025 at expected crits.
    const si = "chr_0036_jsspsi";
    expect(Math.abs((read(si, 122299, 2238) as number) / 2324 - 1)).toBeLessThan(0.005);
    expect(expected(si, 122299, 2238) as number).toBeGreaterThan(1.015 * (read(si, 122299, 2238) as number));
    // Rossi's combo at 165.49 s, the round's case: since its Lift's crit layer counts before it (engine assumption
    // status-hit-order `first`, 2026-11-28) its primary reading is the logged value, which both readings take.
    expect(read(ROSSI, 165486, 55903)).toBe(55903);
    expect(expected(ROSSI, 165486, 55903)).toBe(55903);
  });
});

// Round 49: a finisher (skillSpecification 8) is the controlled operator's, Staggered or not (castassembly.ts
// controlSwaps; scripts/probes/arcane/finisher-control.ts: 99 development finishers, none within 2 s of another
// operator's). c627's Tangtang finisher at 61.56 s comes inside a Stagger after the last basic hit with Stagger
// (Xaihi's); the game fired Arcane's controlled-only Finisher-path Cluster Strike, its four lasers 0.36–0.71 s after.
describe("control from a finisher", () => {
  it("makes Tangtang controlled at c627's 61.56 s finisher and lands Arcane's four lasers after it", () => {
    const fx = fixture("c627");
    const span = controlSpans(data, fx).find((s) => s.evidence?.t === 61560);
    expect(span?.operator).toBe("chr_0027_tangtang");
    expect(span?.evidence?.finisher).toBe(true);
    const { replay } = logBuffReplay(data, fx);
    const lasers = fx.hits.filter((h) => h.event === "chr_0032_lizhiyan_ultimate_skill_laser" && h.t > 61500 && h.t < 62300);
    expect(lasers.map((h) => h.t)).toEqual([61916, 62018, 62142, 62267]);
    expect(lasers.map((h) => {
      const l = replay.landing(h);
      return "unknown" in l ? null : l.hitId;
    })).toEqual(["laser", "laser", "laser", "laser"]);
  });
});

// Round 31: control shown by a controlled-only Final Strike trigger's landing (castassembly.ts controlSwaps). 94e2 logs
// no Stagger (Ruan Yi's guard) and all four operators attack on their own: Last Rite's Mirage at 24.05 s (`_phantom`,
// another holder's) shows Arcane's attack 5 at 23.73 s controlled; the Mirage fires in the replay and lands its two hits.
describe("control from a Mirage's landing", () => {
  it("makes Arcane controlled in 94e2 and lands Last Rite's 24.05 s Mirage", () => {
    const fx = fixture("94e2");
    const spans = controlSpans(data, fx);
    expect(spans[0]?.operator).toBe("chr_0032_lizhiyan");
    expect(spans[0]?.evidence?.t).toBe(23733);
    const { replay } = logBuffReplay(data, fx);
    const mirage = fx.hits.filter((h) => h.event === "buff_chr_0026_lastrite_normal_skill_phantom" && h.t === 24045);
    expect(mirage).toHaveLength(2);
    expect(mirage.map((h) => {
      const l = replay.landing(h);
      return "unknown" in l ? null : l.hitId;
    }).sort()).toEqual(["mirage_1", "mirage_2"]);
  });
});

