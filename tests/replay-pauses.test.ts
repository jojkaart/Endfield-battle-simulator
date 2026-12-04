// A whole-game pause the log's clock runs through (LogFixture.pauses, engine pauseHold; 2026-12-01, round 29's Typhoeus
// branch): every clock stops, the world's and every operator's own (her delayed follow-ups), and the replay of 2ca3
// needs no shot that hit nothing to keep Typhoeus's hover from her ultimate to her first shot.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { activeAt, advance, createContext, FPS, init, pauseHold, replayCast, type Build, type TimelineState } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { type LogHit } from "@efsim/logs";
import { logBuffReplay, readLogFixture } from "@efsim/cli";

const data = loadGameData();
const T = "chr_0034_typhoea";

describe("pauseHold: every clock stops (engine)", () => {
  const typhoeus = JSON.parse(readFileSync(new URL("../examples/typhoeus-p5.json", import.meta.url), "utf8")) as Build;
  const target = { enemy: "eny_0051_rodin", level: 90 };

  it("holds an operator's own delayed follow-ups: her battle skill's idle hover lands as many frames later", () => {
    const ctx = createContext(data, { team: [typhoeus], target, durationFrames: 20 * FPS, rotation: [], options: { crit: "never" }, controlled: T });
    const hovering = (st: TimelineState) => st.buffs.some((b) => b.id === "hovering" && b.owner === T && activeAt(b, st.frame));
    const st = replayCast(ctx, init(ctx), T, `${T}_normal_skill_floating_start`, 0);
    // Her idle: floating_loop at frame 37, floating_end 27 frames on, the landing 8 after: frame 72.
    expect(hovering(advance(ctx, st, 71))).toBe(true);
    expect(hovering(advance(ctx, st, 73))).toBe(false);
    // A pause of 60 frames at frame 20 (inside the battle skill, before its loop): the landing at frame 132.
    const paused = pauseHold(ctx, advance(ctx, st, 20), 20, 60);
    expect(hovering(advance(ctx, paused, 131))).toBe(true);
    expect(hovering(advance(ctx, paused, 133))).toBe(false);
  });
});

describe("2ca3fd1b7041: the log's pause (19.0 s for 3.64 s)", () => {
  it("holds Typhoeus's hover from her ultimate to her first shot at 23.37 s: none hit nothing, the shot at 25.12 s is her 3rd", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-2ca3fd1b7041.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx).replay;
    // Before (no pause): two shots that hit nothing at 19.60 and 21.20 s, the 25.12 s shot made as the 5th against its
    // key (floating_attack1_01_projhit, the 5th's is its own, at 31.55 s) and value, the hover ended at 25.6 s.
    expect(r.unlogged).toEqual([]);
    const at = (t: number, event: string) => fx.hits.find((h) => h.operator === T && h.t === t && h.event === `${T}_${event}`) as LogHit;
    const third = r.landing(at(25149, "floating_attack1_01_projhit"));
    expect("unknown" in third ? third.unknown : third.skillId).toBe(`${T}_floating_attack3`);
    // Hovering ATK (P5) on her shots after the combo, as the log lists it (the 5th's, at 31.55 s, ends it 15 frames on:
    // unjudged there).
    for (const h of [at(28094, "floating_attack1_01_projhit"), at(30387, "floating_attack1_01_projhit")]) expect(r.instances(h, "buff_chr_0034_typhoea_potential_atkup")).toBe(1);
  });
});
