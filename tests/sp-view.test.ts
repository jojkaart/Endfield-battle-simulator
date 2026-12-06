// The log replay's team SP as a record and lines (round 23, the team-SP report points 1 and 3): TimelineState.spGained
// (each grant's operator and source), `zmdlogs replay`'s TOPUP and `--sp` lines (packages/logs spview.ts), the
// snapshots' describing `sp short` keys and measure's summary of them.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { energyShortKeys, ENERGY_SHORT_KEYS, logBuffReplay, readLogFixture, replayView, spGrants, spShortKeys, SP_SHORT_KEYS } from "@efsim/logs";
import { ENERGY_SHORT, isDescribingKey, SP_SHORT, type Snapshots } from "../scripts/accuracy.ts";
import { spShortLines } from "../scripts/measure.ts";

const ROOT = join(import.meta.dirname, "..");
const data = loadGameData();

describe("the SP keys and measure's lines", () => {
  it("are the same keys in the snapshots' writer and the scoreboard's reader, present only where a cast was short", () => {
    expect(SP_SHORT).toEqual(SP_SHORT_KEYS);
    expect(spShortKeys([])).toEqual({});
    expect(spShortKeys([{ sp: 0.2 }])).toEqual({});
    expect(spShortKeys([{ sp: 18.2 }, { sp: 73.9 }])).toEqual({ "sp short": 92, "sp short casts": 2 });
  });

  it("sums the shortfall per group, names the development logs that moved and only counts the hold-outs", () => {
    const split = { development: new Set(["zmdlogs-aaaa11112222", "zmdlogs-bbbb11112222"]), holdout: new Set(["zmdlogs-cccc11112222"]) };
    const t = (sp?: number) => ({ totals: { damage: 0, ...(sp ? { "sp short": sp, "sp short casts": 1 } : {}) } });
    const s = (a?: number, b?: number, c?: number): Snapshots => ({ verified: {}, split, pending: { "pending/zmdlogs-aaaa11112222.json": t(a), "pending/zmdlogs-bbbb11112222.json": t(b), "holdout/zmdlogs-cccc11112222.json": t(c) } });
    const keys = ["pending/zmdlogs-aaaa11112222.json", "pending/zmdlogs-bbbb11112222.json", "holdout/zmdlogs-cccc11112222.json"];
    const lines = spShortLines(s(100, undefined, 50), s(40, 10, 20), keys, split);
    expect(lines[1]).toBe("  development: 1 log(s), 1 cast(s), 100 SP → 2 log(s), 2 cast(s), 50 SP; moved: aaaa 100 → 40, bbbb 0 → 10");
    expect(lines[2]).toBe("  holdout: 1 log(s), 1 cast(s), 50 SP → 1 log(s), 1 cast(s), 20 SP");
    expect(lines.join("\n")).not.toContain("cccc");
    expect(spShortLines(s(), s(), keys, split)).toEqual([]);
  });

  it("round 43: the energy keys count the later ultimates only (an operator's first starts from an energy the log doesn't give), describe, and get measure's line", () => {
    expect(ENERGY_SHORT).toEqual(ENERGY_SHORT_KEYS);
    for (const k of Object.values(ENERGY_SHORT)) expect(isDescribingKey(k)).toBe(true);
    const u = (energy: number, first = false, beforeHits = false) => ({ cost: 100, energy, first, beforeHits });
    expect(energyShortKeys([u(99.8), u(10, true), u(0, false, true)])).toEqual({});
    expect(energyShortKeys([u(80), u(92.6), u(100)])).toEqual({ "energy short": 27, "energy short casts": 2 });
    const split = { development: new Set(["zmdlogs-aaaa11112222"]), holdout: new Set(["zmdlogs-cccc11112222"]) };
    const t = (e?: number) => ({ totals: { damage: 0, ...(e ? { "energy short": e, "energy short casts": 1 } : {}) } });
    const s = (a?: number, c?: number): Snapshots => ({ verified: {}, split, pending: { "pending/zmdlogs-aaaa11112222.json": t(a), "holdout/zmdlogs-cccc11112222.json": t(c) } });
    const lines = spShortLines(s(30, 5), s(10, 5), ["pending/zmdlogs-aaaa11112222.json", "holdout/zmdlogs-cccc11112222.json"], split);
    expect(lines[0]).toMatch(/^Ultimate energy the replay lacked/);
    expect(lines[1]).toBe("  development: 1 log(s), 1 cast(s), 30 energy → 1 log(s), 1 cast(s), 10 energy; moved: aaaa 30 → 10");
    expect(lines[2]).toBe("  holdout: 1 log(s), 1 cast(s), 5 energy → 1 log(s), 1 cast(s), 5 energy");
  });
});

describe("spGrants", () => {
  it("is the change of spGained per operator and source", () => {
    expect(spGrants({ spGained: { a: { "hit x h": 5 } } }, { spGained: { a: { "hit x h": 12, dodge: 7.5 }, b: { "kit:t": 3 } } })).toEqual([
      { operator: "a", source: "dodge", sp: 7.5 },
      { operator: "a", source: "hit x h", sp: 7 },
      { operator: "b", source: "kit:t", sp: 3 },
    ]);
  });
});

describe("zmdlogs replay: TOPUP and --sp (0eef's and 79cc's openings)", () => {
  it("names the casts the replay's SP couldn't pay and where its SP came from", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/zmdlogs-0eef2474a26f.json"));
    const { replay } = logBuffReplay(data, fx);
    const gained = replay.stateAt(Math.max(...replay.hits.map((h) => h.frame)))?.spGained ?? {};
    // Swift Pursuit's grants and Typhoeus's arrow grant SP in the opening; the statistic keys them by source.
    expect(Object.keys(gained).length).toBeGreaterThan(0);
    const text = replayView(data, fx, { to: 12000, sp: true });
    expect(text).toMatch(/TOPUP {2}Typhoeus normal_skill_floating_start: the replay's SP was [\d.]+ short of its cost/);
    expect(text).toMatch(/SP {5}\+50\.0 from Arcane kit:suit_usp01\.sp/);
    expect(text).toMatch(/SP {5}−100\.0 \S+ normal_skill: the team's SP/);
  });

  it("79cc's Glaiver File stage: 700 SP at the start pays the four battle skills, its grants halved (Arcane's 17 → 8.5)", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-79cc42ff7a18.json"));
    const text = replayView(data, fx, { to: 12000, sp: true });
    expect(text).not.toMatch(/TOPUP/);
    expect(text).toMatch(/SP {5}\+8\.5 from Arcane hit attack5/);
    expect(text).toMatch(/SP {5}−100\.0 Si normal_skill: the team's SP 600\.0 after/);
  });

  it("c28e's Tower 25: the stage's 10 SP at each combo is a grant at the cast, no spend (the round-37-stage report point 3)", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-c28e9ea4f0fe.json"));
    const text = replayView(data, fx, { from: 2000, to: 3200, sp: true });
    expect(text).toMatch(/2\.37 {2}SP {5}\+10\.0 stage grant at Tangtang's cast \(stage team buff, after the cast's spend\)/);
    expect(text).not.toMatch(/SP {5}−\S+ \S+ combo_skill/);
  });

  it("9847 64.53 s: two casts at one frame each spend from what the one before left (round 51: Gilberta's basic attack read −100)", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-984748cfa662.json"));
    const text = replayView(data, fx, { from: 64400, to: 64600, sp: true });
    expect(text).toMatch(/64\.53 {2}SP {5}−100\.0 Avywenna normal_skill: the team's SP 200\.0 after/);
    expect(text).not.toMatch(/SP {5}−\S+ Gilberta/);
  });

  it("af7c: a pre-fight press (a cast at frame −30) is sampled at 0, not a step back (2026-12-01: --sp threw)", () => {
    const fx = readLogFixture(join(ROOT, "fixtures/pending/zmdlogs-af7ca2c6337c.json"));
    const text = replayView(data, fx, { to: 6000, sp: true });
    expect(text).toMatch(/SP {5}[+−]/);
  });
});
