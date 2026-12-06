// The single cases of tests/buffreplay-reactions.test.ts (Arcane's WILL combo touch under window-reaction `press`) that
// replay three or four logs each (15–30 s each alone): moved here in round 56 (the round-54-tools report point 2: their
// file, tests/buffreplay-fixtures.test.ts then, took 158 s alone and timed out under load). `npm run test:logs` runs them.
import { describe, expect, it } from "vitest";
import { FPS } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { type LogFixture, type LogHit } from "@efsim/logs";
import { logBuffReplay, readLogFixture } from "@efsim/cli";

const data = loadGameData();

describe("Arcane's WILL combo touch: the element of what opened her window (element \"window\", in-game test 33)", () => {
  const A = "chr_0032_lizhiyan";
  const logged = (fx: LogFixture, t: number, operator: string, event: string) => fx.hits.find((h) => h.t === t && h.operator === operator && h.event === event) as LogHit;
  const frameOf = (l: { frame: number } | { unknown: string }) => {
    if ("unknown" in l) throw new Error(l.unknown);
    return l.frame;
  };

  it("window-reaction press: 2495's touch at 46.01 s takes the Solidification's Cryst (the window's latest event before her press), so her 52.07 s battle skill forms the logged Corrosion; 9a80's 2167 ms touch keeps Cryst (her own Corrosion lands after the press)", () => {
    const corrosionAt = (f: string, from: number, to: number, assume: Record<string, string>) => {
      const fx = readLogFixture(new URL(`../../fixtures/${f}.json`, import.meta.url).pathname);
      const r = logBuffReplay(data, fx, { assume }).replay;
      return r.reactions.some((x) => x.kind === "reaction" && x.status === "corrosion" && x.operator === A && x.frame >= from * FPS && x.frame <= to * FPS);
    };
    expect(corrosionAt("pending/zmdlogs-24956b97f14e", 51.9, 52.3, { "window-reaction": "consumed" })).toBe(false);
    // Round 38: the Solidification 1 frame before her placed cast is at the press's instant (casting.ts
    // SAME_INSTANT_FRAMES), so the touch takes the Nature it consumed and the logged Corrosion stays unmade: the one
    // log against the same-instant rule (a live lead: docs/open-problems.md "Arcane's combo touch after a reaction").
    expect(corrosionAt("pending/zmdlogs-24956b97f14e", 51.9, 52.3, { "window-reaction": "press" })).toBe(false);
    const fx = readLogFixture(new URL("../../fixtures/pending/zmdlogs-9a8097fcf351.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx, { assume: { "window-reaction": "press" } }).replay;
    const lift = frameOf(r.statusLanding(logged(fx, 7807, "chr_0028_wulfa", "buff_physical_airborne")));
    const consumed = r.reactions.filter((x) => x.kind === "consumed" && x.operator === "chr_0028_wulfa" && x.frame === lift);
    expect(consumed.map((x) => (x.kind === "consumed" ? x.element : null))).toEqual(["cryst"]);
  });

  it("window-reaction press: 543f's 31.57 s press, its window shut by the cooldown at Kay's 30.03 s Corrosion, takes that event's Nature, the stack for Arcane's 35.46 s Nature burst (round 34)", () => {
    const fx = readLogFixture(new URL("../../fixtures/pending/zmdlogs-543f9273c31e.json", import.meta.url).pathname);
    const element = (assume: Record<string, string>) => {
      const l = logBuffReplay(data, fx, { assume }).replay.statusLanding(logged(fx, 35460, A, "buff_common_natural_natural_triggered"));
      return "unknown" in l ? "none" : l.element;
    };
    expect(element({ "window-reaction": "consumed" })).toBe("none");
    expect(element({ "window-reaction": "press" })).toBe("natural");
  });

  it("window-reaction press (the default from round 38): a reaction at the press's instant gives the infliction it consumed, one well before it the element it applied", () => {
    const burst = (f: string, t: number, operator: string, event: string, assume: Record<string, string>) => {
      const fx = readLogFixture(new URL(`../../fixtures/${f}.json`, import.meta.url).pathname);
      const l = logBuffReplay(data, fx, { assume }).replay.statusLanding(logged(fx, t, operator, event));
      return "unknown" in l ? "none" : l.element;
    };
    // e30b: the Corrosion 5 frames before her placed cast (11.23 s, at the logged press's ms): the touch Cryo, the
    // second stack of Xaihi's 24.05 s Cryo burst; under `applied` the touch is Nature and the burst goes.
    expect(burst("pending/zmdlogs-e30ba5d3b63a", 24053, "chr_0011_seraph", "buff_common_cryst_cryst_triggered", {})).toBe("cryst");
    expect(burst("pending/zmdlogs-e30ba5d3b63a", 24053, "chr_0011_seraph", "buff_common_cryst_cryst_triggered", { "window-reaction": "applied" })).toBe("none");
    // c28e: the Corrosion 34 frames before (79.90 s, 226 ms before the logged press): the touch Nature, which Last
    // Rite's 88.94 s Cryo turns into the logged Solidification; under `consumed` the touch is Cryo and it goes.
    expect(burst("pending/zmdlogs-c28e9ea4f0fe", 88939, "chr_0026_lastrite", "buff_common_cryst_natural_triggered", {})).not.toBe("none");
    expect(burst("pending/zmdlogs-c28e9ea4f0fe", 88939, "chr_0026_lastrite", "buff_common_cryst_natural_triggered", { "window-reaction": "consumed" })).toBe("none");
  });
});
