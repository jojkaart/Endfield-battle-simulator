// 9090afbacec9's Typhoeus hover, Liino's volleys and its Stagger windows, and 4360's Cosmovoice Amp: split from
// tests/buffreplay-typhoeus.test.ts (round 65, the suites' time: that file ran 107 s in premerge, and replayed 9090
// twice, the memo's first replay evicted by the ten logs between its two tests; here the second test reads it).
import { describe, expect, it } from "vitest";
import { FPS } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { type LogHit } from "@efsim/logs";
import { logBuffReplay, readLogFixture } from "@efsim/cli";

const data = loadGameData();

describe("Typhoeus's shots that hit nothing (2026-11-15)", () => {
  const T = "chr_0034_typhoea";

  it("9090afbacec9: her hover lasts from her shot at 57615 ms to her logged shot at 60630 ms across Arcane's ultimate stop, so the combo is the hovering one", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-9090afbacec9.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx).replay;
    // Her shot at 57615 ms, then no hit by anyone until 60630 ms: Arcane's ultimate stop (59.03–60.70 s), played before
    // Liino's in turn (logcasts.ts inTurn, 2026-11-25), holds her idle hover (1.9 s after a shot). Before, with Arcane's
    // stop over Liino's, the replay added a shot that hit nothing at 58733 ms to keep the hover.
    expect(r.unlogged).toEqual([]);
    const at = (t: number, event: string) => fx.hits.find((h) => h.operator === T && h.t === t && h.event === `${T}_${event}`) as LogHit;
    const combo = at(63748, "combo_01_projhit");
    const l = r.landing(combo);
    expect("unknown" in l ? l.unknown : l.skillId).toBe(`${T}_combo_skillfloating`);
    // Hovering ATK (P1) on her hits after the combo, as the log lists it.
    for (const h of [combo, at(64503, "floating_attack1_01_projhit"), at(65785, "floating_attack1_01_projhit")]) expect(r.instances(h, "buff_chr_0034_typhoea_potential_atkup")).toBe(1);
  });
});

describe("Liino in the replay: volleys from the log, End Stance before a battle skill in Cosmovoice (2026-11-18)", () => {
  const L = "chr_0035_liino";

  it("9090: each logged volley is replayed (its tick taken from the log: the game's clock runs slower than the replay's)", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-9090afbacec9.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx);
    const volleys = fx.hits.filter((h) => h.operator === L && h.event === "chr_0035_liino_normal_skill_projhit_hit");
    expect(volleys).toHaveLength(60);
    const landed = volleys.filter((h) => !("unknown" in r.replay.landing(h)));
    // All but the first volley's six: her opening battle skill began 0.69 s before the log, the replay plays it at 0, so
    // its volley comes that much later and behind Arcane's combo stop at 2.5 s (3.17 s for the logged 2.07 s).
    expect(landed.length).toBeGreaterThanOrEqual(54);
    // Round 53: her ultimate's own forced Electrification (Electrifying Extravaganza, 65.03 s) opens no window of her
    // combo (combo_on_reaction `by: teammate`): 24 such windows over the development logs, 0 pressed.
    const opened = (r.replay.windowEvents ?? []).filter((e) => e.key === L && ["opened", "refreshed", "replaced"].includes(e.kind) && Math.abs(e.frame / FPS - 65.03) < 0.1);
    expect(opened, "a window of Liino's at her bomb").toEqual([]);
  });

  it("4360: Cosmovoice's Amp leaves the team where the log stops listing it (62.1 s), before the battle skill at 63.6 s, not at its own end", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-4360447193ac.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx);
    const w = r.replay.kitWindows(`${L}:cosmovoice_amp`, "chr_0004_pelica").find((x) => x.start > 50000 && x.start < 60000);
    expect(w?.end).toBeGreaterThan(62100);
    expect(w?.end).toBeLessThanOrEqual(62757);
  });
});

// From tests/buffreplay.test.ts (round 65, the suites' time): the replay of 9090 the tests above make.
describe("the log's Stagger state (loggedStaggerSteps): the replay follows its listing", () => {
  it("9090afbacec9: the log's two Stagger windows (53.0–69.2 s, 129.0–142.5 s), past the engine's own end", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-9090afbacec9.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx).replay;
    // The damage confirms the listing: the replay used to end the first at 64.3 s and break the bar again at 67.7 s
    // (the engine's own now ends 2 s later, at 66.7 s: the recovery, engine assumption stagger-recovery, test 110; at
    // 68.1 s since 2026-11-25, Arcane's ultimate stop placed in turn at 59.03 s inside the window, not over Liino's).
    expect(r.staggerSpans.length).toBe(2);
    const own = r.staggerHolds.filter((h) => h.engineUntil !== null).map((h) => Math.round(((h.engineUntil as number) * 1000) / FPS / 100) / 10);
    expect(own[0]).toBeLessThan(69.2);
    expect(own[1]).toBeLessThan(143);
    let differ = 0;
    for (const h of fx.hits) {
      const l = r.landing(h);
      if ("unknown" in l || !l.inputs) continue;
      if ((l.inputs.options.staggered === true) !== h.effects.some((e) => /poise_break/.test(e.buff))) differ++;
    }
    expect(differ).toBeLessThanOrEqual(1);
  });
});
