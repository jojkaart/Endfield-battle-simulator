// The log check's kit-buff replay (tests/buffreplay.test.ts), part 2: Typhoeus's shots that hit nothing, her hover
// through her shots, and Corrosion from the replay's landings (bdf2). A separate file so the default suite's workers
// balance. Round 65 (the suites' time, 107 s in premerge): 9090's tests are tests/buffreplay-typhoeus-9090.test.ts, the
// Signs, bdf2's hover and Corrosion and d9e5's window tests/buffreplay-typhoeus-signs.test.ts.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { activeAt, advance, createContext, FPS, init, replayCast, type Build, type TimelineState, landedHits } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { type LogHit } from "@efsim/logs";
import { logBuffReplay, readLogFixture } from "@efsim/cli";

const data = loadGameData();
const target = { enemy: "eny_0051_rodin", level: 90 };

describe("Typhoeus's shots that hit nothing (2026-11-15)", () => {
  const T = "chr_0034_typhoea";
  const typhoeus = JSON.parse(readFileSync(new URL("../examples/typhoeus-p5.json", import.meta.url), "utf8")) as Build;

  it("replayCast `missed`: no hit lands, but the Hunting Arrow is used at the cast and the shot counts and keeps her hover", () => {
    const ctx = createContext(data, { team: [typhoeus], target, durationFrames: 20 * FPS, rotation: [], options: { crit: "never" }, controlled: T });
    const hovering = (st: TimelineState) => st.buffs.some((b) => b.id === "hovering" && b.owner === T && activeAt(b, st.frame));
    let st = replayCast(ctx, init(ctx), T, `${T}_normal_skill_floating_start`, 0);
    st = advance(ctx, st, 40);
    const before = st.stacks[T] as Record<string, number>;
    st = replayCast(ctx, st, T, `${T}_floating_attack1`, 40, { missed: true });
    st = advance(ctx, st, 90);
    // floating_attack1 timeline action 33, frame 1: FinishBuffAdvanced of arrow_num (1 layer) before the projectile
    // launches, so a shot that hits nothing still uses its arrow; the Sign and team energy come from the projectile's
    // hit (floating_attack1_01_projhit), so none.
    expect(landedHits(st).filter((h) => h.skillId === `${T}_floating_attack1`)).toEqual([]);
    expect(st.stacks[T]?.arrows).toBe((before.arrows as number) - 1);
    expect(st.stacks[T]?.signs).toBe(before.signs);
    expect(st.stacks[T]?.abatk).toBe(1);
    // Her idle restarts from the shot (its loop at frame 22, floating_end 27 frames on, the landing 8 after: frame 97), so
    // at frame 90 she still hovers, where the battle skill's own idle (loop at 37: frame 72) would have ended it.
    expect(hovering(st)).toBe(true);
    expect(hovering(advance(ctx, st, 98))).toBe(false);
  });

  it("dbaee23b801d: her battle skill from its event (0.85 s, before Li Zhiyan's ultimate stop); the first shot that hit nothing is looked for past the stop", () => {
    const fx = readLogFixture(new URL("../fixtures/zmdlogs-dbaee23b801d.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx).replay;
    // The state at the battle skill's action's end (1.7 s) gave a first shot inside the stop, which no shot can be.
    expect(r.unlogged.map((m) => [m.skillId, Math.round(m.start / 100) / 10])).toEqual([
      [`${T}_floating_attack1`, 3.8],
      [`${T}_floating_attack3`, 6.6],
    ]);
  });

  it("1cd1657bc305: her combo pressed at 34.70 s inside her hover, its arrows after Liino's ultimate stop, is the hovering one", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-1cd1657bc305.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx).replay;
    const combo = fx.hits.find((h) => h.operator === T && h.event === `${T}_combo_01_projhit` && h.t > 39000) as LogHit;
    const l = r.landing(combo);
    expect("unknown" in l ? l.unknown : l.skillId).toBe(`${T}_combo_skillfloating`);
    const later = fx.hits.find((h) => h.operator === T && h.event === `${T}_floating_attack1_01_projhit` && h.t > 40000) as LogHit;
    expect(r.instances(later, "buff_chr_0034_typhoea_potential_atkup")).toBe(1);
  });

  it("9c6e97486a9d: Power Shots in the kill gap (63.34–67.64 s) use the arrows, so the 77.36 s shot, whose burst the log never shows, is a plain one (replayrun.ts spentNeed, round 38); they hit the target left (round 39)", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-9c6e97486a9d.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx).replay;
    // No hit at all between the kill at 63.34 s and the next logged hit at 67.64 s: her hover's shots 2–5 there each
    // used a Hunting Arrow (floating_attack1 frame 1). Without them the replay had an arrow left at 77.36 s and dealt a
    // 9.7% Nature burst the log doesn't have. Round 39: a target was left (gapsWithTargetsLeft), so they hit it at
    // their first frames (`landed`), the hover's every shot: her weapon lists four burst layers from 64.71 to 67.53 s.
    expect(r.unlogged.map((m) => [m.skillId, Math.round(m.start / 100) / 10, m.hits])).toEqual([
      [`${T}_floating_attack2`, 63.6, "landed"],
      [`${T}_floating_attack3`, 64.2, "landed"],
      [`${T}_floating_attack4`, 64.8, "landed"],
      [`${T}_floating_attack5`, 65.8, "landed"],
    ]);
    // Their bursts gave the weapon's Arts DMG layers: 73.95 s reads all four (with shots that hit nothing, three).
    const at7395 = fx.hits.find((h) => h.operator === T && h.t === 73949) as LogHit;
    expect(r.instances(at7395, "buff_wpn_funnel_0019_spelldmgup")).toBe(4);
    for (const h of fx.hits.filter((x) => x.operator === T && x.t === 77358)) {
      const l = r.landing(h);
      expect("unknown" in l ? l.unknown : l.hitId).toBe("plain_shot");
    }
  });

  it("fc63a2001251: none where the log shows a shot in the gap (a cast the placement started elsewhere)", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-fc63a2001251.json", import.meta.url).pathname);
    expect(logBuffReplay(data, fx).replay.unlogged).toEqual([]);
  });
});

describe("Typhoeus's 5th shot: its arrow's hit-stop holds her hover's end and its burst (2026-12-02)", () => {
  const T = "chr_0034_typhoea";
  const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-fc63a2001251.json", import.meta.url).pathname);
  const r = logBuffReplay(data, fx).replay;
  // The hover's window around a moment (ms), as the replay ran it.
  const hover = (t: number) => r.kitWindows(`${T}:hovering`, T).find((w) => w.start <= t && w.end > t - 2000);

  // Round 39 (schedule.ts consumerOperators): at 84.13 s her Power Shot and Arcane's ultimate array land at one logged
  // ms; her shot consumed the touch's Nature first, and the array's infliction of the enemy's element found none (the
  // log lists no Nature burst of Arcane's after it). By operator ID the array came first: a Nature burst at 88.53 s.
  it("fc63a2001251 84.13 s: her Power Shot's consumption before Arcane's array at one ms, no Nature burst of Arcane's at 88.53 s", () => {
    const at = (s: number) => Math.round(s * 30);
    const consumed = r.reactions.find((x) => x.kind === "consumed" && x.operator === T && x.frame >= at(84.1) && x.frame <= at(84.2));
    expect(consumed).toBeDefined();
    expect(r.reactions.filter((x) => x.kind === "burst" && x.operator === "chr_0032_lizhiyan" && x.frame >= at(88) && x.frame <= at(89))).toEqual([]);
  });

  it("fc63a2001251 15.28 s: an arrow logged at its earliest (0.78 s after the 4th's), its burst at 16.00 s (0.72 s after it) lists Hovering ATK, her Barrage Array tick at 16.35 s doesn't: the hover ends 23 frames from the cast", () => {
    const w = hover(16003);
    expect(w?.end).toBeGreaterThan(16003);
    expect(w?.end).toBeLessThan(16350);
  });

  it("fc63a2001251 46.82 s: an arrow logged 1.17 s after the 4th's (inside the hit-stop): the cast starts where its burst (47.16 s) says, and the hover is gone by the Barrage Array tick at 47.48 s", () => {
    const w = hover(47162);
    expect(w?.end).toBeGreaterThan(47162);
    expect(w?.end).toBeLessThan(47484);
    const arrow = fx.hits.find((h) => h.operator === T && h.t === 46820 && h.event === `${T}_floating_attack5_01_projhit`) as LogHit;
    const l = r.landing(arrow);
    expect("unknown" in l ? l.unknown : l.skillId).toBe(`${T}_floating_attack5`);
  });
});
