// Counterfactual replays (packages/logs counterfactual.ts; round 21, the tail-cut report point 2): the replay with a cast
// cut (ReplayProbe.cutCasts) composed into the snapshots' check, compared hit by hit; `zmdlogs decisions --why-kept`.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { changeLine, changesShown, counterfactualPairLines, counterfactualPairs, devFixtures, hitChanges, landingWords, whyKeptView, type HitRecord, type HitSide, type LogFixture, type LogHit } from "@efsim/logs";

const data = loadGameData();

describe("zmdlogs counterfactuals --pairs (the round-63-estella-akekuri report point 1)", () => {
  type Rec = Pick<HitRecord, "t" | "operator" | "kind" | "value" | "predicted" | "logReading" | "counterfactuals">;
  // A Lift read 1000 with the weapon's DMG off and the Shatter's ATK on; the log's 960 is DMG on (×1.2) and ATK off (×0.8).
  const lift = (t: number, value = 960): Rec => ({
    t,
    operator: "chr_0021_whiten",
    kind: "skill",
    value,
    predicted: 1000,
    logReading: 1100,
    counterfactuals: [
      { kind: "boundary on", what: "chr_0021_whiten:wpn_lance_0013.dmg", reading: 1200 },
      { kind: "engine", what: "chr_0021_whiten:shatter_atk", reading: 800 },
      { kind: "crit", what: "crit flipped", reading: 1500 },
      { kind: "boundary off", what: "chr_0021_whiten:wpn_lance_0013.dmg", reading: 950 },
    ],
  });

  it("ranks the pairs of singles that put the off hits no single explains on their logged value, by the hits they explain together", () => {
    const pairs = counterfactualPairs([lift(14630), lift(44990), lift(63630), lift(70000, 1000), { ...lift(80000), counterfactuals: [{ kind: "engine", what: "x", reading: 960 }] }]);
    // 70 s is on its reading; 80 s has a single that fits: neither counts.
    expect(pairs.unexplained).toBe(3);
    expect(pairs.counts[0]).toMatchObject({ pair: ["boundary on: chr_0021_whiten:wpn_lance_0013.dmg", "engine: chr_0021_whiten:shatter_atk"], composed: ["zones"], hits: 3, times: [14630, 44990, 63630] });
    // A kit buff's boundary on and off are one thing: never a pair.
    expect(pairs.counts.some((c) => c.pair.every((x) => x.endsWith("wpn_lance_0013.dmg")))).toBe(false);
    expect(counterfactualPairs([lift(14630)], { from: 20000 }).unexplained).toBe(0);
    const lines = counterfactualPairLines(data, pairs, 1);
    expect(lines[0]).toMatch(/^ {2}3 off kit hit\(s\) no single counterfactual explains/);
    expect(lines[1]).toBe("       3  boundary on: chr_0021_whiten:wpn_lance_0013.dmg  +  engine: chr_0021_whiten:shatter_atk  [zones]  (Estella; at 14.63, 44.99, 63.63)");
  });

  it("composes one additive zone by adding the two singles' excesses", () => {
    // 1000 → 1100 and 1000 → 1150 in one zone: 1250 added, 1265 multiplied.
    const r: Rec = { t: 1, operator: "a", kind: "skill", value: 1250, predicted: 1000, logReading: null, counterfactuals: [{ kind: "engine", what: "a:x", reading: 1100 }, { kind: "engine", what: "a:y", reading: 1150 }] };
    expect(counterfactualPairs([r]).counts.map((c) => c.composed)).toEqual([["one zone"]]);
  });
});

describe("hitChanges", () => {
  const hit = (t: number): LogHit => ({ t, operator: "chr_0016_laevat", event: "chr_0016_laevat_attack1", value: 100, crit: false, effects: [] }) as unknown as LogHit;
  it("lists the hits whose class, prediction or landing moved, in time order", () => {
    const [a, b, c] = [hit(3000), hit(1000), hit(2000)];
    const side = (cls: HitSide["class"], predicted: number | null, landing: string): HitSide => ({ class: cls, predicted, landing });
    const before = new Map([[a, side("plain", 100, "attack1 hit1 @3.00")], [b, side("plain", 100, "attack1 hit1 @1.00")], [c, side("mismatch", 90, "attack1 hit1 @2.00")]]);
    const after = new Map([[a, side("mismatch", null, "none (a landing the replay didn't land)")], [b, side("plain", 100, "attack1 hit1 @1.00")], [c, side("mismatch", 91, "attack1 hit1 @2.00")]]);
    const changes = hitChanges(before, after);
    expect(changes.map((x) => x.hit.t)).toEqual([2000, 3000]);
    expect(changeLine(data, changes[0] as (typeof changes)[number])).toMatch(/2\.00 +Laevatain attack1 logged 100: mismatch 90 → mismatch 91 \[attack1 hit1 @2\.00\]$/);
    expect(changeLine(data, changes[1] as (typeof changes)[number])).toMatch(/plain 100 \[attack1 hit1 @3\.00\] → mismatch - \[none/);
    expect(landingWords({ unknown: "x" })).toBe("none (x)");
    // Round 31 (the round-32-kay report point 5): the hits that lose their landing first.
    expect(changesShown(changes).map((x) => x.hit.t)).toEqual([3000, 2000]);
  });
});

describe("zmdlogs decisions --why-kept (9847: Liino's 75.44 s battle skill, kept as `needed`)", () => {
  it("cuts each kept tail and names the logged hits that lose their landing", () => {
    const fx = (devFixtures({ ids: ["9847"] })[0] as { fx: LogFixture }).fx;
    const text = whyKeptView(data, fx);
    const line = text.split("\n").find((l) => /TAILKEPT Liino normal_skill \(placed at 75\.44\) \[needed\], cut:/.test(l));
    expect(line, text.slice(0, 2000)).toBeDefined();
    expect(line).toMatch(/\d+ lose their landing/);
    expect(text).toMatch(/78\.36 +(?:LOST )?Liino normal_skill_projhit_hit logged 1099: plain 1099 \[normal_skill volley @78\.\d\d\] → mismatch - \[none/);
  });
});
