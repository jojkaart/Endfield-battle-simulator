// A stage's damage factor (LogFixture.stageFactors; packages/logs enginecheck.ts stageModifiers): c6d8's stage
// (indie_hard011_s) scales every hit from 15.75 to 75.59 s by ×0.1, which no table the project reads has and no listed
// buff marks; the fixture's window puts it into every reading and the fight's totals.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { devFixtures, fixtureData, hitRecords, stageFactorAt, stageFight, stageModifiers, stageNote } from "@efsim/logs";
import { readLogFixture } from "@efsim/cli";

const data = loadGameData();
const c6d8 = readLogFixture(new URL("../fixtures/pending/zmdlogs-c6d80590f5ea.json", import.meta.url).pathname);

describe("stage factors", () => {
  it("are a multiplicative modifier from a window's first ms up to its end, none outside", () => {
    const fx = { stageFactors: [{ from: 1000, to: 2000, factor: 0.2, why: "" }] };
    expect(stageModifiers(fx, 999)).toEqual([]);
    expect(stageModifiers(fx, 1000)).toEqual([{ zone: "multiplicative", value: -0.8, source: "stage factor ×0.2" }]);
    expect(stageModifiers(fx, 1999)[0]?.value).toBeCloseTo(-0.8);
    expect(stageModifiers(fx, 2000)).toEqual([]);
    expect(stageModifiers({}, 1500)).toEqual([]);
  });

  it("let the check judge the rest of a stage window's hits (c6d8 ×0.1: most of them plain, none plain without it)", () => {
    const inside = (fx: typeof c6d8) => hitRecords(data, fx).filter((r) => r.t >= 15750 && r.t < 76585);
    const withIt = inside(c6d8);
    const without = inside({ ...c6d8, stageFactors: [] });
    const plain = (rs: typeof withIt) => rs.filter((r) => r.class === "plain").length;
    expect(withIt.length).toBeGreaterThan(400);
    expect(plain(withIt)).toBeGreaterThan(0.75 * withIt.length);
    expect(plain(without)).toBeLessThan(0.05 * without.length);
  });
});

describe("a break phase (round 32: Hard 11's ×0.1, ended by the Stagger break)", () => {
  const COLD = "buff_eny_0090_wgabyss_State_Cold_hdg010";

  it("is read from the boss's born buff: abilityEvent 21 ends State_Cold_hdg010, ×0.1 to every element but Ether", () => {
    const withPhases = Object.values(data.enemies).filter((e) => e.breakPhases).map((e) => e.id).sort();
    expect(withPhases).toEqual(["eny_0090_wgabyss_hdg011", "eny_0091_wgshoal_hdg010"]);
    expect(data.enemies["eny_0090_wgabyss_hdg011"]?.breakPhases).toEqual([
      { buff: COLD, damageTaken: { physical: 0.1, fire: 0.1, pulse: 0.1, cryst: 0.1, natural: 0.1, ether: 1 }, poiseDamageTaken: 1.5 },
    ]);
  });

  it("covers the breaking hit at its end, not the other hits of that ms nor a replay moment there", () => {
    const fx = { stageFactors: [{ from: 1000, to: 2000, factor: 0.1, why: "", endsAtBreak: COLD }] };
    const breaking = { t: 2000, poise: { dealt: 30, bar: 0, origin: "x" } };
    expect(stageFactorAt(fx, breaking)?.factor).toBe(0.1);
    expect(stageFactorAt(fx, { t: 2000 })).toBeUndefined();
    expect(stageFactorAt(fx, 2000)).toBeUndefined();
    expect(stageFactorAt(fx, { t: 1999 })?.factor).toBe(0.1);
    // An entry that isn't a break phase ends at its `to` for every hit.
    expect(stageFactorAt({ stageFactors: [{ from: 1000, to: 2000, factor: 0.1, why: "" }] }, breaking)).toBeUndefined();
  });

  it("in every development log naming one: the enemy has it, the factor is its damage taken, `to` the log's break", () => {
    const named = devFixtures().filter((d) => d.fx.stageFactors?.some((w) => w.endsAtBreak));
    expect(named.map((d) => d.short).sort()).toEqual(["8bca", "c627", "c6d8"]);
    for (const { short, fx } of named) {
      const enemy = fixtureData(data, fx).enemies[fx.enemy.id];
      for (const w of fx.stageFactors ?? []) {
        if (!w.endsAtBreak) continue;
        const phase = enemy?.breakPhases?.find((p) => p.buff === w.endsAtBreak);
        expect(phase, short).toBeDefined();
        const inside = fx.hits.filter((h) => stageFactorAt(fx, h) === w);
        for (const el of new Set(inside.map((h) => h.element))) expect(phase?.damageTaken[el as keyof NonNullable<typeof phase>["damageTaken"]], `${short} ${el}`).toBe(w.factor);
        // The log's Stagger break: the first hit at or after `from` whose bar reaches 0, alone at its ms with a bar.
        const breaks = fx.hits.filter((h) => h.t >= w.from && h.poise?.bar === 0).sort((a, b) => a.t - b.t);
        expect(breaks[0]?.t, short).toBe(w.to);
        expect(fx.hits.filter((h) => h.t === w.to && h.poise).length, short).toBe(1);
      }
    }
  });
});

describe("a stage factor in the views and the scoreboard (round 17)", () => {
  it("prints a replay landing's damage as the check reads it there (the Arcane stage-factors report point 3)", () => {
    expect(stageNote(c6d8, 67014, 20000)).toBe(" (×0.1 stage: 6701)");
    expect(stageNote(c6d8, 67014, 10000)).toBe("");
  });

  it("tells a stage fight by its stageFactors, a stage status or its enemy (the snapshots' `stage` key)", () => {
    expect(stageFight(c6d8)).toMatch(/stageFactors/);
    const by = (id: string) => stageFight((devFixtures({ ids: [id] })[0] as { fx: typeof c6d8 }).fx);
    expect(by("207f")).toMatch(/stage status/);
    expect(by("6339")).toMatch(/shield and phase/);
    expect(by("4d60")).toBeNull();
  });
});
