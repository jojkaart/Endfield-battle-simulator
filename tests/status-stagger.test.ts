// A Lift's or Knock Down's own Stagger (round 124; docs/combat-mechanics.md §5): 10 of its buff × (1 + the applier's
// Arts Intensity ÷ 200) × their Stagger efficiency, beside the hit's. Its rules on made-up kits, in both engines:
// tests/lean-rules.test.ts "Stagger". Here: the data's value, what the log's bar shows, and the bars the replay follows.
import { describe, expect, it } from "vitest";
import { FPS } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { landingStatusStagger, logBuffReplay, loggedPoiseBars, type LogFixture } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();

describe("BattleConstants.statusStagger", () => {
  it("is the poise of the Lift's and the Knock Down's buff", () => {
    expect(data.constants.statusStagger).toEqual({ lift: 10, knockdown: 10 });
  });
});

describe("the log's bar at a Lift", () => {
  // 4e5e, the fight the old rule ("no Stagger of its own") was settled on: its lines list the hits' Stagger alone.
  // 12.219 s: 169.043 → 112.123 = Estella's ultimate 24, Rossi's battle skill 5 and their two Lifts.
  // 65.097 s: 67.0433 → 15.1231 = Estella's ultimate 24, Camille's battle skill 10 and Estella's Lift.
  it("falls by the listed hits and the Lifts' own, to the last digit the log gives", () => {
    const fx = devFixture("4e5e1390");
    const hits = logBuffReplay(data, fx).replay.hits;
    const lifts = (ms: number) => hits.filter((h) => Math.abs((h.frame * 1000) / FPS - ms) <= 50).reduce((s, h) => s + landingStatusStagger(data, h), 0);
    expect(lifts(12219)).toBeCloseTo(169.043 - 112.123 - 24 - 5, 3);
    expect(lifts(65097)).toBeCloseTo(67.0433 - 15.1231 - 24 - 10, 3);
  });
});

describe("loggedPoiseBars", () => {
  const hit = (t: number, event: string, bar: number, dealt: number) => ({ ...(devFixture("4e5e1390").hits[0] as LogFixture["hits"][number]), t, event, poise: { bar, dealt } }) as LogFixture["hits"][number];
  const bars = (hits: LogFixture["hits"][number][]) => loggedPoiseBars({ ...devFixture("4e5e1390"), hits }).map((x) => x.bar);

  it("starts a Lift's group from the bar before it, which its lines' Stagger falls short of", () => {
    expect(bars([hit(1000, "chr_0005_chen_attack5", 200, 20), hit(2000, "buff_physical_airborne", 170, 20), hit(2000, "chr_0005_chen_normal_skill", 170, 20)])).toEqual([220, 200]);
  });

  it("takes the lowest bar of a group before it with several lines, whatever their order (4aa7 16.21 s)", () => {
    const before = [hit(1000, "chr_0015_lifeng_normal_skill", 200, 5), hit(1000, "buff_physical_knockdown", 200, 5), hit(1000, "chr_0039_mimino_attack1", 205, 5)];
    expect(bars([...before, hit(2000, "buff_physical_airborne", 175, 15), hit(2000, "chr_0039_mimino_combo_skill", 175, 15)])).toEqual([210, 200]);
  });

  it("leaves another group's bar at what its lines say, and one after a recovery at the recovered", () => {
    expect(bars([hit(1000, "chr_0005_chen_attack5", 200, 20), hit(2000, "chr_0005_chen_normal_skill", 170, 20)])).toEqual([220, 190]);
    expect(bars([hit(1000, "chr_0005_chen_attack5", 200, 20), hit(2000, "buff_physical_airborne", 250, 20)])).toEqual([220, 270]);
  });
});
