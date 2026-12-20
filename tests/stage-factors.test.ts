// A stage's damage factor (LogFixture.stageFactors; packages/logs enginecheck.ts stageModifiers): c6d8's stage
// (indie_hard011_s) scales every hit from 15.75 to 75.59 s by ×0.1, which no table the project reads has and no listed
// buff marks; the fixture's window puts it into every reading and the fight's totals.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { devFixtures, fixtureData, hitRecords, logBuffReplay, stageFactorAt, stageFactorsOf, stageFight, stageModifiers, stageNote, stageSkillEntries } from "@efsim/logs";
import { createContext, enrageEnd, enrageModifiers, enrageWindows, framesOf, init, simulate, type Build, type EnemyData, type RotationAction, type TimelineResult, type TimelineScenario, type TimelineState } from "@efsim/engine";
import { readLogFixture } from "@efsim/cli";
import { enemyView } from "../packages/cli/src/enemyview.ts";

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
      { buff: COLD, damageTaken: { physical: 0.1, fire: 0.1, pulse: 0.1, cryst: 0.1, natural: 0.1, ether: 1 }, poiseDamageTaken: 1.5, calmPoiseTaken: 0.2 },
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

  it("is written as its start alone (StagePhaseEntry, round 53): the data's damage taken per element, ended at the log's break", () => {
    const hit = (t: number, element: string, bar?: number) => ({ t, element, ...(bar !== undefined ? { poise: { dealt: 1, bar, origin: "x" } } : {}) });
    const hits = [hit(500, "fire", 50), hit(1500, "fire", 20), hit(1500, "ether"), hit(2500, "fire", 0), hit(2500, "fire"), hit(3000, "fire")];
    const fx = { id: "x", enemy: c6d8.enemy, provenance: c6d8.provenance, hits, stageFactors: [{ from: 1000, phase: COLD, why: "" }] } as unknown as Parameters<typeof stageFactorsOf>[0];
    const [w] = stageFactorsOf(fx);
    expect(w).toMatchObject({ from: 1000, to: 2500, factor: 0.1, endsAtBreak: COLD });
    expect(stageFactorAt(fx, hits[1] as never)?.factor).toBe(0.1);
    // Ether takes ×1 in the phase (the data's), a window of its own, the same for every Ether hit.
    expect(stageFactorAt(fx, hits[2] as never)?.factor).toBe(1);
    expect(stageFactorAt(fx, hits[2] as never)).toBe(stageFactorAt(fx, hits[2] as never));
    // The breaking hit inside, the other hit of its ms after; a replay moment takes the common factor.
    expect(stageFactorAt(fx, hits[3] as never)?.factor).toBe(0.1);
    expect(stageFactorAt(fx, hits[4] as never)).toBeUndefined();
    expect(stageFactorAt(fx, 1500)?.factor).toBe(0.1);
    // A phase the enemy hasn't is refused by name.
    expect(() => stageFactorsOf({ ...fx, stageFactors: [{ from: 1000, phase: "buff_x", why: "" }] } as never)).toThrow(/buff_x, which isn't one of/);
  });

  it("in every development log naming one: the enemy has it, the factor is its damage taken, `to` the log's break", () => {
    const named = devFixtures().filter((d) => stageFactorsOf(d.fx).some((w) => w.endsAtBreak));
    expect(named.map((d) => d.short).sort()).toEqual(["8bca", "c627", "c6d8"]);
    for (const { short, fx } of named) {
      const enemy = fixtureData(data, fx).enemies[fx.enemy.id];
      for (const w of stageFactorsOf(fx)) {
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

describe("a boss's enrage (round 39: Hard 18's Skydrummer, its shields from its own skill)", () => {
  const SKILL = "eny_0082_hsbear_skill06_hdg018";

  it("is read from the enrage skill and its buffs: ×0.5 calm, ×0.1 absorb over frames 15–73, ×0.2 from frame 112 for 5 + phase layers", () => {
    expect(Object.values(data.enemies).filter((e) => e.enrage).map((e) => e.id)).toEqual(["eny_0082_hsbear_hdg018"]);
    const e = data.enemies["eny_0082_hsbear_hdg018"]?.enrage;
    expect(e).toMatchObject({
      skill: SKILL,
      calm: { buff: "buff_eny_0082_hsbear_hdg018_shield", damageTaken: { physical: 0.5, natural: 0.5, ether: 1 } },
      absorb: { buff: "buff_eny_0082_hsbear_skill06", from: 15, to: 74, factor: 0.1 },
      switchFrame: 112,
      enraged: { buff: "buff_eny_0082_hsbear_skill06_hdg018", shield: "buff_eny_0082_hsbear_skill06_hdg018_shield", baseLayers: 5, phaseBuff: "buff_eny_0082_hsbear_hdg018_phase", endsAtBreak: true },
      cooldownFrames: 900,
    });
    // Tower 7's variant (8f32) never enrages: its stage says so, and its skill06_race007 trades no shield.
    expect(data.enemies["eny_0082_hsbear_race007"]?.enrage).toBeUndefined();
    // `gamedata enemy` says so.
    expect(enemyView(data, "eny_0082_hsbear_hdg018")).toMatch(/enrage \(modelled: stageRules.ts loadEnrageShields\): eny_0082_hsbear_skill06_hdg018;.*at frame 112/);
  });

  it("is the windows the data's frames give around the cast, the enraged one to the given end", () => {
    const e = data.enemies["eny_0082_hsbear_hdg018"]?.enrage as NonNullable<EnemyData["enrage"]>;
    expect(enrageWindows(e, 1000, 3000)).toEqual([
      { from: 0, to: 1015, factor: 0.5, part: "calm" },
      { from: 1015, to: 1074, factor: 0.05, part: "absorb" },
      { from: 1074, to: 1112, factor: 0.5, part: "calm" },
      { from: 1112, to: 3000, factor: 0.2, part: "enraged" },
    ]);
    // A fixture's skill entry expands into them (ms), and names its enemy's enrage skill or is refused.
    const fx = { id: "x", enemy: { id: "eny_0082_hsbear_hdg018", level: 90 }, provenance: c6d8.provenance, stageFactors: [{ from: 30000, to: 90000, skill: SKILL, why: "w" }] };
    expect(stageFactorsOf(fx).map((w) => [w.part, w.factor, Math.round(w.from), Math.round(w.to)])).toEqual([
      ["calm", 0.5, 0, 30500],
      ["absorb", 0.05, 30500, 32467],
      ["calm", 0.5, 32467, 33733],
      ["enraged", 0.2, 33733, 90000],
    ]);
    expect(stageFactorAt(fx, 31000)?.factor).toBe(0.05);
    expect(stageFactorAt(fx, 90000)).toBeUndefined();
    expect(() => stageFactorsOf({ ...fx, stageFactors: [{ from: 1, to: 2, skill: "eny_0082_hsbear_skill06", why: "" }] })).toThrow(/isn't eny_0082_hsbear_hdg018's enrage skill/);
  });

  it("8915: the enraged shield ends at the replay's 5th Arts Reaction or Physical Status after the switch, the entry's `to`", () => {
    const [d] = devFixtures({ ids: ["8915"] });
    const fx = (d as { fx: typeof c6d8 }).fx;
    const entry = stageSkillEntries(fx).find((w) => w.skill === SKILL);
    expect(entry).toBeDefined();
    const e = fixtureData(data, fx).enemies[fx.enemy.id]?.enrage as NonNullable<EnemyData["enrage"]>;
    const replay = logBuffReplay(data, fx).replay;
    const events = replay.stateAt(Math.max(...replay.hits.map((h) => h.frame)))?.reactions ?? [];
    const end = enrageEnd(e, framesOf((entry?.from ?? 0) / 1000), events);
    // Within a frame: the log's ms against the replay's frame (86.768 s: frame 2603).
    expect(end).toBeDefined();
    expect(Math.abs(((end ?? 0) * 1000) / 30 - (entry?.to ?? 0))).toBeLessThan(1000 / 30);
  });
});

describe("a boss's enrage in a simulation (round 39: an enemy action `enrage`, stagerules.ts enrageModifiers)", () => {
  const build = JSON.parse(readFileSync(new URL("../examples/laevatain-forgeborn.json", import.meta.url), "utf8")) as Build;
  const chain = [1, 2, 3, 4, 5].map((n): RotationAction => ({ operator: build.operator, skill: `chr_0016_laevat_attack${n}` }));
  const scenario = (enemyActions?: TimelineScenario["enemyActions"]): TimelineScenario => ({
    team: [build],
    target: { enemy: "eny_0082_hsbear_hdg018", level: 90, controlImmune: false },
    durationFrames: 30 * 20,
    rotation: [...chain, ...chain, ...chain, ...chain],
    options: { crit: "never", assume: {} },
    ...(enemyActions ? { enemyActions } : {}),
  });
  const factorOf = (h: TimelineResult["hits"][number]) => h.modifiers.filter((m) => m.source.startsWith("enrage ")).reduce((f, m) => f * (1 + m.value), 1);

  it("holds the calm shield until the cast's switch, ×0.05 over the absorb frames, then ×0.2; none without the action", () => {
    const CAST = 90;
    const hits = simulate(data, scenario([{ kind: "enrage", at: [CAST] }])).hits;
    expect(hits.length).toBeGreaterThan(10);
    for (const h of hits) {
      const want = h.frame < CAST + 15 ? 0.5 : h.frame < CAST + 74 ? 0.05 : h.frame < CAST + 112 ? 0.5 : 0.2;
      expect(factorOf(h), `frame ${h.frame}`).toBeCloseTo(want, 9);
    }
    expect(hits.some((h) => h.frame >= CAST + 112)).toBe(true);
    expect(simulate(data, scenario()).hits.every((h) => factorOf(h) === 1)).toBe(true);
    // An enemy without an enrage refuses the action.
    expect(() => simulate(data, { ...scenario([{ kind: "enrage", at: [CAST] }]), target: { enemy: "eny_0051_rodin", level: 90, controlImmune: false } })).toThrow(/has no enrage skill/);
  });

  it("ends the enraged shield at its count's last layer or at a Stagger break after the switch", () => {
    const e = data.enemies["eny_0082_hsbear_hdg018"]?.enrage as NonNullable<EnemyData["enrage"]>;
    const ctx = createContext(data, scenario([{ kind: "enrage", at: [0] }]));
    const base = init(ctx);
    const reaction = (frame: number) => ({ kind: "reaction", frame, status: "combustion", level: 1, element: "fire", operator: build.operator }) as unknown as TimelineState["reactions"][number];
    const st = (reactions: number[], breaks: number[]): TimelineState => ({ ...base, reactions: reactions.map(reaction), enrage: { casts: [0], breaks } });
    const at = (s: TimelineState, frame: number) => enrageModifiers(ctx, s, frame).find((m) => m.element === "physical")?.value ?? 0;
    // Five reactions after the switch end it at the fifth; one before the switch doesn't count.
    const five = st([100, 120, 130, 140, 150, 160], []);
    expect(at(five, 159)).toBeCloseTo(-0.8, 9);
    expect(at(five, 160)).toBe(0);
    expect(enrageEnd(e, 0, five.reactions)).toBe(160);
    // A break ends it sooner; a break before the switch doesn't.
    expect(at(st([], [50, 300]), 299)).toBeCloseTo(-0.8, 9);
    expect(at(st([], [50, 300]), 300)).toBe(0);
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
