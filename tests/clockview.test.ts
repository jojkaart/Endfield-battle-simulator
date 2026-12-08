// `zmdlogs clock` (packages/logs/src/clockview.ts): a kit buff's own clock in the replay against the log's run.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { withCurveReading } from "@efsim/engine";
import { CHECK_PAIR_MS, clockView, composeCheck, damageClockView, damageSidesRecord, devFixtures, fixtureData, kitBuffCandidates, kitBuffClock, kitBuffKey, laneOfInstance, pairInstances, type BuffLane, type DamageSidesRecord } from "@efsim/logs";

const data = loadGameData();
const AMP = "chr_0036_jsspsi:ultimate_amp";

describe("a kit buff's clock (zmdlogs clock)", () => {
  const logs = devFixtures({ ids: ["c779"] });
  const fx = (logs[0] as (typeof logs)[number]).fx;

  it("gives each instance its first and own expiry, how it ended, and the log's run", () => {
    const [row] = kitBuffClock(data, fx, AMP);
    expect(row).toBeDefined();
    const r = row as NonNullable<typeof row>;
    // Si's Amp lasts 12 s from its cast; the replay's own clock holds it by the stops after.
    expect(((r.first as number) - r.start) / 1000).toBeCloseTo(12, 1);
    expect(r.own as number).toBeGreaterThanOrEqual(r.first as number);
    expect(r.ended.how).toBe("ran out");
    expect(r.ended.at).toBeCloseTo(r.own as number, 0);
    expect(r.lane?.lastListed).toBeGreaterThan(r.own as number);
    expect(r.late?.real).toBeCloseTo((r.lane?.lastListed as number) - (r.own as number), 6);
    expect(r.check).not.toBeNull();
  });

  it("prints a row per instance and refuses a kit buff the team lacks", () => {
    expect(clockView(data, logs, AMP)).toMatch(/c779: 1 instance\(s\)\n\s+16\.\d\d {2}first .* own .* ended .* ran out; check .*; log since/);
    expect(() => kitBuffClock(data, fx, "chr_0036_jsspsi:no_such_buff")).toThrow(/no kit buff/);
  });

  it("pairs the check's instances with the own clock's by the nearest start, not the same frame (round 15: c4f3's 68.50 s against 72.30 s)", () => {
    const at = (start: number) => ({ start, first: null, own: null, ended: { at: null, how: "fight's end" } });
    const [a, b, c] = [at(68500), at(110970), at(153700)];
    const [x, y] = [at(72300), at(120770)];
    const { paired, unpaired } = pairInstances([a, b, c], [x, y]);
    expect(paired).toEqual([x, null, null]);
    expect(unpaired).toEqual([y]);
    expect(CHECK_PAIR_MS).toBe(5000);
  });
});

describe("pairing an instance with the log's run by value (round 16, arcane-will report point 2)", () => {
  it("pairs e82d's first Doubles Susceptibility with its own 0.1794 run, not Arcane's talent run under the same name", () => {
    const [e82d] = devFixtures({ ids: ["e82d"] });
    const rows = kitBuffClock(data, (e82d as NonNullable<typeof e82d>).fx, "chr_0032_lizhiyan:doubles_susceptibility");
    const first = rows.find((r) => Math.abs(r.start - 6900) < 100);
    expect(first?.values?.some((v) => Math.abs(v - 0.179399) < 1e-5)).toBe(true);
    // The refreshed run from 3.98 s (listed across the instance's start), not the talent's 0.197 run from 7.02 s.
    expect(first?.lane).toMatchObject({ since: 3983, byValue: true });
    expect(clockView(data, [e82d as NonNullable<typeof e82d>], "chr_0032_lizhiyan:doubles_susceptibility")).toMatch(/log since 3\.98, listed to 8\.56, next unlisted 8\.65 \(value 0\.179399, the instance's\)/);
  });

  it("keeps the rule by since where no value matches or none was traced", () => {
    const lane = (since: number, value: number, last: number): BuffLane => ({ buff: "b", source: "x", since, firstListed: since, lastListed: last, nextUnlisted: null, listedHits: 1, boundaryOnly: false, values: [value], hitters: ["x"] });
    const [a, b] = [lane(1000, 0.2, 5000), lane(3000, 0.1, 6000)];
    expect(laneOfInstance([a, b], 3000, Infinity, [0.2])).toEqual({ lane: a, byValue: true });
    expect(laneOfInstance([a, b], 3000, Infinity, [0.5])).toEqual({ lane: b, byValue: false });
    expect(laneOfInstance([a, b], 3000, Infinity)).toEqual({ lane: b, byValue: null });
  });
});

describe("kit buff keys by an owner's name (round 17, the away-statuses report point 2)", () => {
  it("reads the owner as an operator's name, an equipment buff's as its wearer's, and leaves ids and trace kinds", () => {
    expect(kitBuffKey(data, "Zhuang Fangyi:suit_expend_spell01.spell_dmg")).toBe("chr_0030_zhuangfy:suit_expend_spell01.spell_dmg");
    expect(kitBuffKey(data, "Arcane:wpn_funnel_0016.will_susc@Liino")).toBe("chr_0032_lizhiyan:wpn_funnel_0016.will_susc@Liino");
    expect(kitBuffKey(data, "chr_0030_zhuangfy:x")).toBe("chr_0030_zhuangfy:x");
    expect(kitBuffKey(data, "status:electrification")).toBe("status:electrification");
    expect(kitBuffKey(data, "suit_expend_spell01:spell_dmg")).toBe("suit_expend_spell01:spell_dmg");
  });

  it("names the team's keys with the id or its prefix in a refusal", () => {
    const names = { defs: new Map([["chr_0030_zhuangfy:suit_expend_spell01.spell_dmg", {}], ["chr_0032_lizhiyan:ultimate", {}]]) } as unknown as Parameters<typeof kitBuffCandidates>[0];
    expect(kitBuffCandidates(names, "suit_expend_spell01:spell_dmg")).toEqual(["chr_0030_zhuangfy:suit_expend_spell01.spell_dmg"]);
    expect(kitBuffCandidates(names, "Arcane:suit_expend_spell01.spell_dmg")).toEqual(["chr_0030_zhuangfy:suit_expend_spell01.spell_dmg"]);
    expect(kitBuffCandidates(names, "x:nothing")).toEqual([]);
  });
});

// Round 29 (the own-buff holds report point 2): an unlisted buff's end read from its holder's hits' damage.
describe("zmdlogs clock --by-damage", () => {
  it("reads Rossi's combo crit buff in 9a80 on to 24.99 s and off from 25.37 s, past the replay's end", () => {
    const text = damageClockView(data, devFixtures({ ids: ["9a80"] }), "chr_0028_wulfa:combo_crit", { verbose: true });
    // From 7.30 s: the 7.81 s sequence 2's late path (logcasts.ts skipNeeds, round 49: its perfect start 6.84 s came
    // before sequence 1's ring).
    // Each bracket names the holder's cast it belongs to (the round-61-arcane report point 4): the claw mark tick's
    // trigger last on, her next combo first off.
    expect(text).toMatch(/^ +7\.30–[\d.]+: last on 24\.99 \(trigger razor_clawmark_tick\), first off 25\.37 \(combo combo_2_skill\), late \+[\d.]+, early \+[\d.]+ \(\d+ on, \d+ off\)$/m);
    expect(text).toMatch(/^ {6}24\.99 \S+ logged \d+: with it \d+, without \d+ → on$/m);
    expect(text).toMatch(/^ {2}first off by the holder's cast kind: combo 1 /m);
  });

  // Round 66 (the backlog-after-round-64 point 2): measure keeps the damage sides (damageSidesRecord), read back through
  // JSON as the worker's answer is, and the view's lines from them are its own replay's, byte for byte.
  it("prints the same lines from measure's kept damage sides as from its own replay (9a80)", () => {
    const logs = devFixtures({ ids: ["9a80"] });
    const d = logs[0] as (typeof logs)[number];
    const record = JSON.parse(JSON.stringify(damageSidesRecord(withCurveReading(fixtureData(data, d.fx), {}), d.fx, composeCheck(data, d.fx).replay))) as DamageSidesRecord;
    for (const buff of ["chr_0028_wulfa:combo_crit", "chr_0028_wulfa:razor_clawmark"]) {
      let replayed = 0;
      const own = damageClockView(data, logs, buff, { verbose: true });
      expect(damageClockView(data, logs, buff, { verbose: true, kept: () => record, progress: () => replayed++ }), buff).toBe(own);
      expect(replayed).toBe(0);
    }
  });
});
