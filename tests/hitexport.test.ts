// `efsim zmdlogs hits` (packages/logs/src/hitexport.ts): one record per logged hit, with the same verdicts and primary
// readings as the log check, and the reading's parts that analyses across logs need.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { checkLog, engineHits, logBuffReplay, readLogFixture, verdictCounts } from "@efsim/cli";
import { atkSteps, baseBreakdown, filterRecords, formatRecord, hitRecords, layerCastLines, layerLines, layerRows, layerSourceLines, layerTraceWords, listedSincesOf, withKitLayers, zoneDifference, type HitRecord } from "../packages/logs/src/hitexport.ts";
import type { ActiveBuff, KitHit, LandingInputs } from "@efsim/engine";
import { devFixtures, readDevFixture, resolveFixture, shortId } from "../packages/logs/src/logs.ts";
import { ROOT } from "./logverdicts.ts";

const data = loadGameData();
const file = "fixtures/zmdlogs-0eef2474a26f.json";
const fx = readLogFixture(join(ROOT, file));
const records = hitRecords(data, fx, file);

describe("per-hit records of the log check", () => {
  it("replays under another reading when asked (zmdlogs hits --assume; round 6: it was ignored)", () => {
    const assume = { "hidden-holds": "none" };
    const under = hitRecords(data, fx, file, assume);
    const replay = logBuffReplay(data, fx, undefined, { assume });
    const byHit = engineHits(data, fx, replay);
    fx.hits.forEach((h, i) => {
      const p = byHit.get(h)?.primary;
      if (p !== null && p !== undefined) expect(under[i]?.predicted).toBe(p);
    });
  });

  it("has one record per logged hit, with the check's verdict classes and primary readings", () => {
    expect(records).toHaveLength(fx.hits.length);
    const replay = logBuffReplay(data, fx);
    const byHit = engineHits(data, fx, replay);
    const counts = verdictCounts(fx, checkLog(data, fx, { replay, engineHits: byHit }));
    const mine: Record<string, Record<string, number>> = {};
    for (const r of records) (mine[r.operator] ??= {})[r.class] = (mine[r.operator]?.[r.class] ?? 0) + 1;
    for (const [op, c] of Object.entries(counts)) for (const [k, n] of Object.entries(c)) if (n) expect(mine[op]?.[k], `${op} ${k}`).toBe(n);
    fx.hits.forEach((h, i) => {
      const p = byHit.get(h)?.primary;
      if (p !== null && p !== undefined) expect(records[i]?.predicted).toBe(p);
    });
  });

  it("gives the reading the verdict rests on beside the primary (verdictReading, verdictError)", () => {
    records.forEach((r, i) => {
      // A match is judged on the uncapped value where the log has one (the killing blow: 0eef 10030 ms, 17238 of 173880).
      const judged = fx.hits[i]?.uncapped ?? r.value;
      if (r.verdict === "match") expect(Math.abs(judged - (r.verdictReading as number)), `${r.t} ${r.event}`).toBeLessThanOrEqual(1);
      if (r.verdict === "uncovered") expect(r.verdictReading).toBeNull();
      if (r.verdictReading) expect(r.verdictError).toBeCloseTo(r.value / r.verdictReading - 1, 9);
    });
  });

  it("gives a plain match's reading with its scale parts, zones and modifier sources, a status hit's reaction, a kit hit's enemy statuses", () => {
    const plain = records.find((r) => r.class === "plain" && r.landing);
    expect(plain?.landing?.scaleParts.length).toBeGreaterThan(0);
    expect(plain?.landing?.zones.atk).toBeGreaterThan(0);
    expect(plain?.landing?.modifiers.some((m) => m.source.startsWith("stat panel"))).toBe(true);
    expect(Math.round(plain?.landing?.exact ?? 0)).toBe(plain?.predicted);
    const status = records.find((r) => r.kind !== "skill" && r.landing);
    expect(status?.landing?.reaction).toBeDefined();
    const kit = records.find((r) => r.kind === "skill" && r.landing?.enemy?.length);
    expect(kit?.landing?.enemy?.[0]).toMatchObject({ level: expect.any(Number), operator: expect.any(String), artsIntensity: expect.any(Number) });
    const s = kit?.landing?.enemy?.[0];
    expect(s?.appliedAtMs).toBeCloseTo(((s?.appliedAt ?? 0) * 1000) / 30, 6);
  });

  it("gives the log's listing beside the engine's side, and where they disagree", () => {
    fx.hits.forEach((h, i) => expect(records[i]?.listed.length).toBe(new Set(h.effects.map((e) => e.buff)).size));
    const differing = records.filter((r) => r.differences?.length);
    expect(differing.length).toBeGreaterThan(0);
    // Round 43: a burst's hit too (her 3.73 s burst reads plain with Solemn Phalanx's WILL burst debuff the log doesn't
    // list, now made before the burst's damage).
    expect(differing.every((r) => (r.kind === "skill" || r.kind === "burst") && r.landing && r.differences?.every((d) => ["engine", "log", "values"].includes(d.kind)))).toBe(true);
    expect(differing.some((r) => r.kind === "burst" && r.t === 3729)).toBe(true);
    // Round 29 (the round-30 team-buffs report point 3): an entry both sides have by other counts names both counts.
    const entries = differing.flatMap((r) => (r.differences ?? []).flatMap((d) => [...d.engine, ...d.log]));
    expect(entries.filter((e) => !/^(\w+ -?[\d.e-]+( ×\d+| \+\d+ \(\d+× against the (log|replay)'s \d+×\))?|Staggered|buff_common_poise_break_damage_taken_scale)$/.test(e))).toEqual([]);
  });

  // Round 20 (the Liino report point 3): a buff listed several times, each entry's lane start.
  it("gives the lane starts of a buff the log lists more than once (listedSinces)", () => {
    expect(listedSincesOf([{ buff: "a", since: 10 }, { buff: "b", since: 5 }, { buff: "a" }])).toEqual({ listedSinces: { a: [10, null] } });
    expect(listedSincesOf([{ buff: "a", since: 10 }])).toEqual({});
    for (const [i, h] of fx.hits.entries()) {
      const many = [...new Set(h.effects.map((e) => e.buff))].filter((b) => h.effects.filter((e) => e.buff === b).length > 1);
      expect(Object.keys(records[i]?.listedSinces ?? {}).sort()).toEqual(many.sort());
    }
  });

  // Round 20 (the build-fits report point 4): 04d4's Catcher strikes at 300 + 5 × DEF, DEF = 160 + 31.2 + 25.2% of the line.
  it("takes a base other than ATK apart: the attributes it reads, their panel lines and the fight's buffs on them", () => {
    const line = { attr: 3, name: "Def", base: 0, add: 160, percent: 0, flat: 0, multiply: 1, total: 160, contributions: [{ source: "gear", slot: 5, value: 160 }] };
    const inputs = { kind: "hit", operator: "chr_x", panel: { attrs: { 3: line } } } as unknown as LandingInputs;
    const hit = { id: "strike", base: { sum: ["dmg_base", { product: [{ attr: 3 }, "def_scale"] }] } } as unknown as KitHit;
    const buffs = [{ id: "talent", owner: "chr_x", target: "self", appliedAt: 0, expiresAt: 100, modifiers: [], attrs: [{ attr: 3, value: 31.2 }] }, { id: "other", owner: "chr_x", target: "self", appliedAt: 0, expiresAt: 100, modifiers: [], attrs: [{ attr: 1, value: 9 }] }] as unknown as ActiveBuff[];
    const b = baseBreakdown(inputs, hit, { attrBonus: (a) => (a === 3 ? 79.4 : 0) }, 50, 1457.6, buffs);
    expect(b?.value).toBe(1457.6);
    expect(b?.attrs).toEqual([{ attr: 3, name: "Def", value: 239.4, panel: { base: 0, add: 160, percent: 0, flat: 0, multiply: 1, total: 160, contributions: [{ source: "gear", value: 160 }] }, inFight: 79.4, buffs: [{ buff: "chr_x:talent", value: 31.2 }] }]);
    expect(baseBreakdown(inputs, { id: "atk" } as unknown as KitHit, undefined, 50, 1000, null)).toBeUndefined();
  });

  it("filters by kind and operator, and prints JSON lines or a row", () => {
    expect(filterRecords(records, { kind: "skill" }).every((r) => r.kind === "skill")).toBe(true);
    const op = records[0]?.operator as string;
    expect(filterRecords(records, { operators: [op] }).every((r) => r.operator === op)).toBe(true);
    const r = records[0] as (typeof records)[number];
    expect(JSON.parse(formatRecord(r, true))).toEqual(JSON.parse(JSON.stringify(r)));
    expect(formatRecord(r, false)).toContain(`logged ${r.value}`);
  });

  it("gives the log's reading: the kit buffs as the log lists them, the same as the primary where the two agree", () => {
    const agree = records.filter((r) => r.landing && !r.differences?.length && r.logReading !== undefined && r.logReading !== null);
    expect(agree.length).toBeGreaterThan(0);
    expect(agree.filter((r) => r.logReading === r.predicted).length / agree.length).toBeGreaterThan(0.95);
    const differing = records.filter((r) => r.differences?.some((d) => d.kind !== "values") && r.logReading);
    expect(differing.some((r) => r.logReading !== r.predicted)).toBe(true);
    for (const r of records) if (r.logReading) expect(r.logError).toBeCloseTo(r.value / r.logReading - 1, 9);
    const r = records.find((x) => x.logReading) as (typeof records)[number];
    expect(formatRecord(r, false, "log")).toContain(`log reading ${r.logReading}`);
  });

  it("gives the pair the check judges: the uncapped logged value against the verdict's reading (round 10)", () => {
    const graded = records.filter((r) => r.graded);
    expect(graded.length).toBeGreaterThan(records.length / 2);
    for (const r of graded) {
      const g = r.graded as NonNullable<typeof r.graded>;
      expect(g.predicted).toBe(r.verdictReading);
      expect(g.logged).toBeGreaterThanOrEqual(r.value);
      if (r.verdict !== "mismatch") expect(g.error).toBeCloseTo(g.logged / g.predicted - 1, 9);
    }
    expect(records.filter((r) => r.verdict === "uncovered").every((r) => r.graded === null)).toBe(true);
  });

  it("gives each disagreement taken the log's way, the crit flipped where logged (counterfactuals, round 11)", () => {
    const withDiffs = records.filter((r) => r.differences?.length);
    expect(withDiffs.length).toBeGreaterThan(0);
    for (const r of withDiffs) for (const d of r.differences ?? []) expect(r.counterfactuals?.some((c) => c.what === d.what && c.kind === d.kind)).toBe(true);
    const crits = records.filter((r) => r.landing && r.crit !== null);
    expect(crits.length).toBeGreaterThan(0);
    for (const r of crits) expect(r.counterfactuals?.filter((c) => c.kind === "crit").length).toBe(1);
    // A crit flipped moves a hit that can crit; none of the readings is the primary's own number by construction.
    expect(crits.some((r) => r.counterfactuals?.some((c) => c.kind === "crit" && c.reading !== null && c.reading !== r.predicted))).toBe(true);
  });

  it("filters by a window of log time (ms, both ends included)", () => {
    const t = records[Math.floor(records.length / 2)]?.t as number;
    const kept = filterRecords(records, { from: t, to: t + 1000 });
    expect(kept.length).toBeGreaterThan(0);
    expect(kept.every((x) => x.t >= t && x.t <= t + 1000)).toBe(true);
    expect(kept.length).toBe(records.filter((x) => x.t >= t && x.t <= t + 1000).length);
  });

  it("filters by the logged event key", () => {
    const ev = records[0]?.event as string;
    const kept = filterRecords(records, { event: new RegExp(`^${ev}$`) });
    expect(kept.length).toBeGreaterThan(0);
    expect(kept.every((x) => x.event === ev)).toBe(true);
  });

  it("refuses a hold-out fixture", () => {
    expect(() => readDevFixture(join(ROOT, "fixtures/holdout/zmdlogs-anything.json"))).toThrow(/hold-out/);
  });
});

describe("fixture arguments", () => {
  it("takes a path, or a log's id or the start of it among the development logs", () => {
    expect(resolveFixture(join(ROOT, file))).toBe(join(ROOT, file));
    expect(resolveFixture("0eef")).toBe(join(ROOT, file));
    expect(resolveFixture("zmdlogs-0eef2474")).toBe(join(ROOT, file));
    expect(readDevFixture("0eef").id).toBe(fx.id);
    expect(shortId(fx.id)).toBe("0eef");
    expect(() => resolveFixture("0e")).toThrow(/four characters/);
    expect(() => resolveFixture("zzzz")).toThrow(/no development log/);
  });

  it("loads the development logs for a scan, never a hold-out", () => {
    const all = devFixtures();
    expect(all.length).toBeGreaterThan(10);
    expect(all.every((d) => !d.file.includes("/holdout/") && (d.dir === "verified" || d.dir === "pending"))).toBe(true);
    expect(all.find((d) => d.short === "0eef")?.fx.id).toBe(fx.id);
    const op = fx.team[0]?.operator as string;
    expect(devFixtures({ withAllOperators: [op] }).every((d) => d.fx.team.some((b) => b.operator === op))).toBe(true);
    expect(devFixtures({ ids: ["0eef"] }).map((d) => d.id)).toEqual([fx.id]);
  });
});

describe("zmdlogs hits --against-hit (round 17, the exposed-totals report point 4)", () => {
  // Only the fields zoneDifference reads: a landing's zones and modifiers, the replay's crit.
  const record = (resistance: number, ignore: number, crit: boolean): HitRecord =>
    ({ replayCrit: crit, landing: { zones: { atk: 100, resistance }, modifiers: [{ source: "Corrosion level 2", zone: "ignoreResistance", value: ignore }, { kitBuff: "op:a", zone: "damageBonus", value: 0.2 }] } }) as unknown as HitRecord;

  it("prints only what differs from the reference hit: a zone, the crit, a modifier's value", () => {
    expect(zoneDifference(record(1.183, 18.27, false), record(1.202, 20.23, true))).toBe("resistance 1.183 vs 1.202; crit no vs yes; Corrosion level 2:ignoreResistance 18.27 vs 20.23");
    expect(zoneDifference(record(1.2, 20, true), record(1.2, 20, true))).toBe("same zones and modifiers");
    expect(zoneDifference({ landing: undefined } as unknown as HitRecord, record(1, 1, true))).toBe("no landing");
  });
});

// Round 21 (backlog after round 20 point 3): a layered kit buff's layers, the log's count against the replay's and the
// value's (`zmdlogs hits --layers`).
describe("layerRows", () => {
  const record = (value: number, predicted: number, layers: number, listed: string[]): HitRecord => ({
    fixture: "fixtures/pending/zmdlogs-0eef2474a26f.json", t: 1000, operator: "a", event: "a_attack1", kind: "skill", value, crit: false, verdict: "match", class: "plain", listed, predicted, error: value / predicted - 1,
    landing: { frame: 30, operator: "a", skillId: "a_attack1", hitId: "h", exact: predicted, scaleParts: [], zones: { atk: 1000 * (1 + 0.05 * layers), scale: 1 } as never, modifiers: Array.from({ length: layers }, () => ({ source: "w", zone: "atk", value: 0.05, kitBuff: "o:w" })) },
  }) as unknown as HitRecord;
  it("counts the log's entries, the reading's layers and the layers the value implies (ATK: base × a layer's value)", () => {
    // 4 layers read, the value 5% of base ATK over the reading: 5 layers' worth (1000 × 1.25 / 1.20 … implied 5).
    const rows = layerRows([record(1250, 1200, 4, ["g ×9"]), record(1200, 1200, 4, ["g ×9"]), record(100, 100, 0, [])], "o:w", "g");
    expect(rows.map((r) => [r.listed, r.replay, r.implied === null ? null : Number(r.implied.toFixed(2))])).toEqual([[9, 4, 5], [9, 4, 4]]);
    const lines = layerLines(rows, "o:w", "g");
    expect(lines.at(-1)).toBe("  listed  9:     2 hit(s), the replay's layers median 4, implied 4:1 5:1");
  });

  // Round 50 (the round-49-mismatched-kits report point 2): the ATK zone holds the panel's ATK% too (here 30%), so a
  // point of ATK% is Δzone ÷ ΔS between hits of different sums, not zone ÷ (1 + S); 9847 64.755 s (Avywenna under
  // Liino's Medicant, listed 3) reads implied 4.00 now, 2.70 before.
  it("reads a point of ATK% from the fight's hits of different sums, the panel's ATK% aside (atkSteps)", () => {
    const panel = (value: number, predicted: number, layers: number, listed: string[]): HitRecord => {
      const r = record(value, predicted, layers, listed) as unknown as { landing: { zones: { atk: number } } };
      r.landing.zones.atk = 1000 * (1 + 0.3 + 0.05 * layers);
      return r as unknown as HitRecord;
    };
    expect([...atkSteps([panel(1500, 1500, 4, []), panel(1300, 1300, 0, [])]).values()].map((x) => Number(x.toFixed(6)))).toEqual([1000]);
    // 3 layers read, the value one layer (50) over the reading: implied 4; a fight of one sum falls back to zone ÷ (1 + S).
    const rows = layerRows([panel(1500, 1450, 3, ["g ×3"]), panel(1300, 1300, 0, [])], "o:w", "g");
    expect(rows.map((r) => Number((r.implied as number).toFixed(2)))).toEqual([4]);
    expect(Number((layerRows([panel(1500, 1450, 3, ["g ×3"])], "o:w", "g")[0]?.implied as number).toFixed(2))).toBe(3.79);
  });

  // Round 33 (the round-35-order report point 4; the round-34-several-targets report point 2).
  it("says `listing n` where the check read an unjudged kit buff's layers from the listing, and groups by cast", () => {
    const fromLog = (value: number): HitRecord => {
      const r = record(value, 1200, 0, ["g ×4"]) as unknown as { landing: { modifiers: unknown[]; cast?: number } };
      r.landing.modifiers = Array.from({ length: 4 }, () => ({ source: "log buff g", zone: "atk", value: 0.05 }));
      r.landing.cast = 7;
      return r as unknown as HitRecord;
    };
    const rows = layerRows([fromLog(1200), fromLog(1200)], "o:w", "g");
    expect(rows.map((r) => [r.replay, r.listing])).toEqual([[0, 4], [0, 4]]);
    expect(layerLines(rows, "o:w", "g")[2]).toContain("listing 4  implied 4.00");
    expect(layerCastLines(rows, "o:w")[1]).toBe("zmdlogs-0eef2474a26f  t=1000  a  a_attack1 (cast 7)  2 hit(s)  listed 4  listing 4  implied 4.00  2 plain");
    // The kit's own count beside the listing's (the round-61-liino report point 2: withKitLayers, from the replay's
    // kitWindows in the hits view), where read; a row of the replay's layers keeps none.
    const kit = withKitLayers(rows, () => 6);
    expect(kit.map((r) => r.kit)).toEqual([6, 6]);
    expect(layerLines(kit, "o:w", "g")[2]).toContain("listing 4 kit 6  implied 4.00");
    expect(layerLines(kit, "o:w", "g").at(-1)).toContain("the kit's own median 6 (2 hit(s) read from the listing)");
    expect(layerCastLines(kit, "o:w")[1]).toContain("listing 4 kit 6  implied");
    expect(withKitLayers(layerRows([record(1250, 1200, 4, ["g ×9"])], "o:w", "g"), () => 6)[0]?.kit).toBeUndefined();
    // --sources (the round-63-estella-akekuri report point 3): the lines a source callback gives go under each cast.
    const lines = layerCastLines(rows, "o:w", (first, previous) => [`    sources of ${first.t}${previous ? "" : " (first)"}`]);
    expect(lines.slice(2)).toEqual(["zmdlogs-0eef2474a26f  t=1000  a  a_attack1 (cast 7)  2 hit(s)  listed 4  listing 4  implied 4.00  2 plain", "    sources of 1000 (first)"]);
  });

  it("--sources: each instance reaching a consuming cast with its applier, age and end, then those ended since the previous cast's landing", () => {
    // Frames at 30 a second: 0.3 s = frame 9.
    const traces = [
      { buff: "o:w", appliedAt: 9, frame: 9, step: "cast b_skill", from: null, to: 100 },
      { buff: "o:w", appliedAt: 9, frame: 60, step: "cast a_combo", from: 100, to: null },
      { buff: "o:w", appliedAt: 30, frame: 30, step: "cast c_skill", from: null, to: 45 },
      { buff: "o:w", appliedAt: 30, frame: 50, step: "time passes", from: 45, to: null },
    ];
    expect(layerTraceWords(traces, "o:w", 9)).toEqual({ applied: "applied at 0.30 s by cast b_skill", ended: "ended at 2.00 s by cast a_combo" });
    expect(layerTraceWords(traces, "o:w", 30)).toEqual({ applied: "applied at 1.00 s by cast c_skill", ended: "ran out at 1.50 s" });
    expect(layerTraceWords(traces, "o:x", 9)).toEqual({ applied: "applied at 0.30 s (no trace of its start)" });
    const windows = [
      { start: 300, end: 2000, expired: false, appliedAt: 9 },
      { start: 1000, end: 1500, expired: true, appliedAt: 30 },
      { start: 100, end: 200, expired: true, appliedAt: 3 },
    ];
    const lines = layerSourceLines(windows, 2000, 2600, 250, (w) => layerTraceWords(traces, "o:w", w.appliedAt));
    expect(lines).toEqual([
      "    reaching it from its press at 2.00 s to its landing at 2.60 s: 1 instance(s)",
      "      0.30–2.00 s (age 1.70 s at the press): applied at 0.30 s by cast b_skill; ended at 2.00 s by cast a_combo",
      "    ended since 0.25 s: 1",
      "      1.00–1.50 s: applied at 1.00 s by cast c_skill; ran out at 1.50 s",
    ]);
  });
});
