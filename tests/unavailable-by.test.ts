// Which part of a kit's `available` refused a press (round 70, the round-69-team-chains report point 3): timing.ts
// unavailableBy (situation.ts failedPart on the state then) names the failed part, earliestStart's refusal says it
// (unavailableWords), and the unaided run's "unavailable to frame n" words carry it.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createContext, earliestStart, FPS, init, predicateWords, unavailableBy, unavailableWords, type Build, type TimelineScenario } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { unaidedRun, type UnaidedPress } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();
const build = (f: string) => JSON.parse(readFileSync(new URL(`../examples/${f}`, import.meta.url), "utf8")) as Build;
const scenario = (who: Build): TimelineScenario => ({ team: [who], target: { enemy: "eny_0051_rodin", level: 90 }, durationFrames: 20 * FPS, rotation: [], options: { crit: "never" }, controlled: who.operator });

describe("unavailableBy", () => {
  it("names an `all`'s first failing member (Typhoeus's aerial attack 2 without her hover: buffActive hovering)", () => {
    const t = build("typhoeus-p5.json");
    const ctx = createContext(data, scenario(t));
    const skill = `${t.operator}_floating_attack2`;
    const failed = unavailableBy(ctx, init(ctx), t.operator, skill, 0);
    expect(failed).toEqual({ buffActive: "hovering" });
    expect(predicateWords(failed as NonNullable<typeof failed>)).toBe("buffActive hovering");
    expect(unavailableWords(ctx, init(ctx), t.operator, skill, 0)).toMatch(/^chr_0034_typhoea_floating_attack2 isn't available at frame 0: buffActive hovering fails \(of \{"all":/);
    const r = earliestStart(ctx, init(ctx), { operator: t.operator, skill });
    expect("error" in r && r.error).toMatch(/: buffActive hovering fails/);
    // A skill without a condition, or one that holds: none.
    expect(unavailableBy(ctx, init(ctx), t.operator, `${t.operator}_attack1`, 0)).toBeUndefined();
  });

  it("gives a leaf itself, and words for a `not` and an `any`", () => {
    const a = build("arcane-will.json");
    const ctx = createContext(data, scenario(a));
    expect(unavailableBy(ctx, init(ctx), a.operator, `${a.operator}_ultimate_skill2`, 0)).toEqual({ buffActive: "gloompurge_arcana" });
    expect(unavailableWords(ctx, init(ctx), a.operator, `${a.operator}_ultimate_skill2`, 0)).toBe("chr_0032_lizhiyan_ultimate_skill2 isn't available at frame 0: buffActive gloompurge_arcana fails");
    expect(predicateWords({ not: { any: [{ buffActive: "x" }, { stack: "y", atLeast: 2 }] } })).toBe("not (any of (buffActive x; stack y atLeast 2))");
    expect(predicateWords({ enemyModifier: { zone: "amp" } })).toBe('{"enemyModifier":{"zone":"amp"}}');
  });
});

describe("unaidedRun, an unavailable press's words", () => {
  it("name the failed part (c779 61.10 s: Si's plain battle skill waits for Artful Intent's end)", () => {
    const r = unaidedRun(data, "c779", { ...devFixture("c779") });
    const plain = r.presses.find((p) => p.skillId === "chr_0036_jsspsi_normal_skill" && p.logged === Math.round(61.1 * FPS)) as UnaidedPress;
    expect(plain.words).toMatch(/^unavailable to frame \d+ \(not \(buffActive artful_intent\)\)/);
  });
});
