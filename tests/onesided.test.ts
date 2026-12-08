// The fight totals' one-sided landings (packages/logs/src/onesided.ts: `zmdlogs totals --kinds`, measure's hold-out
// means by kind) and the placement and landing rules they led to (2026-11-23, one-sided round): Zhuang Fangyi's
// Sunderblade variants in turn, a trigger's alternative paths as one landing (Si's Artful Intent burst), a detached
// series at its own pace (Typhoeus's Barrage Array).

import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { awayWindows, engineHits, engineReport, kindsAggregate, kindShares, logBuffReplay, matchedParts, oneSidedByEvent, oneSidedByEventLines, parseEventClasses, placeHits, siblingsWords, totalsKindsView, totalsShares, whiffsFightView, type LogFixture, type LogHit, type OneSided } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();
const fixture = devFixture;
const totalsOf = (fx: LogFixture) => {
  const replay = logBuffReplay(data, fx);
  return { replay, totals: engineReport(data, fx, replay, engineHits(data, fx, replay)).totals };
};

describe("one-sided landings by kind", () => {
  const item = (o: Partial<OneSided>): OneSided => ({ side: "replay", operator: "op", t: 0, damage: 10, key: "k", skill: "basic", nature: "kit hit", context: "cast tail", flags: [], ...o });

  it("sums a fight's one-sided landings by kind and by operator and key, as % of the logged total, with the flags' gross shares", () => {
    const { kinds, keys } = kindShares([item({ flags: ["stop"] }), item({ damage: 30 }), item({ side: "log", damage: -20, context: "twin like", nature: "burst", skill: "status", key: "e" })], 1000);
    expect(kinds).toEqual([
      { context: "cast tail", nature: "kit hit", skill: "basic", replay: 4, log: 0, n: 2, flagged: { stop: 1 } },
      { context: "twin like", nature: "burst", skill: "status", replay: 0, log: -2, n: 1, flagged: {} },
    ]);
    expect(keys.map((k) => [k.side, k.key, k.share])).toEqual([["replay", "k", 4], ["log", "e", -2]]);
  });

  it("averages kinds over fights (a fight without a kind counts as 0), largest gross first, with the fights it occurs in", () => {
    const a = kindShares([item({ damage: 40 })], 1000).kinds;
    const b = kindShares([item({ side: "log", damage: -10, context: "no cast" })], 1000).kinds;
    expect(kindsAggregate([a, b], (k) => k.context).map((k) => [k.kind, k.replay, k.log, k.fights])).toEqual([["cast tail", 2, 0, 1], ["no cast", 0, -0.5, 1]]);
  });

  it("renders the kinds per group and the keys over the development fights", () => {
    const shares = (items: OneSided[]) => ({ logged: 1000, error: 0, matched: 0, replayOnly: 0, logOnly: 0, awayLeftOut: 0, awaySeconds: 0, perOperator: [], ...kindShares(items, 1000) });
    const text = totalsKindsView(data, [
      { short: "aaaa", group: "development", shares: shares([item({ operator: "chr_0036_jsspsi", damage: 50 })]) },
      { short: "bbbb", group: "earlier", shares: shares([]) },
    ]);
    expect(text).toContain("development: 1 fight(s); by where they sit:");
    expect(text).toMatch(/5\.00% +\+5\.00% +\+0\.00% +net +\+5\.00% +1 fight\(s\) +cast tail/);
    expect(text).toMatch(/\+2\.50% +Si replay k \[cast tail\] ×1: aaaa \+5\.00%/);
  });

  it("classifies a real fight's one-sided landings, and their kinds add up to its replay-only and log-only shares (fc63)", () => {
    const fx = fixture("fc63a2001251");
    const { totals } = totalsOf(fx);
    const s = totalsShares(fx.hits, totals);
    const sum = (k: "replay" | "log") => s.kinds.reduce((a, x) => a + x[k], 0);
    expect(sum("replay")).toBeCloseTo(s.replayOnly, 6);
    expect(sum("log")).toBeCloseTo(s.logOnly, 6);
    expect(totals.oneSided.every((x) => x.context !== "?")).toBe(true);
  });

  it("gives each replay-only row of a cast its hit's siblings: the same hit in the skill's other casts (the round-63-laevatain-wulfgard report point 3; fc63)", () => {
    const fx = fixture("fc63a2001251");
    const { totals } = totalsOf(fx);
    const inCast = totals.oneSided.filter((x) => x.side === "replay" && x.context.startsWith("cast "));
    expect(inCast.length).toBeGreaterThan(0);
    for (const x of inCast) {
      const s = x.siblings;
      expect(s, `${x.key} ${x.t}`).toBeDefined();
      if (!s) continue;
      expect(s.landsAll).toBeLessThanOrEqual(s.casts);
      expect(s.landed + s.replayOnly).toBeLessThanOrEqual(s.landings);
      expect(s.landings).toBeGreaterThanOrEqual(s.casts);
    }
    expect(totals.oneSided.some((x) => x.side === "log" && x.siblings)).toBe(false);
    expect(totals.oneSided.some((x) => x.context === "no cast" && x.siblings)).toBe(false);
    const text = whiffsFightView(data, fx.id, totals.oneSided, 1e6, 500);
    expect(text).toContain(siblingsWords(inCast[0]?.siblings as NonNullable<OneSided["siblings"]>));
  });

  it("words a row's siblings", () => {
    expect(siblingsWords({ casts: 9, landsAll: 9, landings: 27, landed: 27, replayOnly: 0 })).toBe("other casts: 9 of 9 land it (27 of 27 landings matched, 0 replay-only)");
    expect(siblingsWords({ casts: 5, landsAll: 3, landings: 47, landed: 44, replayOnly: 2 })).toBe("other casts: 3 of 5 land it (44 of 47 landings matched, 2 replay-only, 1 left out of the totals)");
    expect(siblingsWords({ casts: 0, landsAll: 0, landings: 0, landed: 0, replayOnly: 0 })).toBe("other casts: none reaches this hit");
  });

  it("gives a stop-flagged row its slow-down and its twin its place against it (c28e)", () => {
    const { totals } = totalsOf(fixture("c28e9ea4f0fe"));
    // A `stop`-flagged row carries its slow-down (OneSided.stop) and its twin its place against it (round 35, the
    // round-37-one-sided report point 2); an unflagged row none.
    const flagged = totals.oneSided.filter((x) => x.flags.includes("stop"));
    expect(flagged.length).toBeGreaterThan(0);
    for (const x of flagged) {
      const st = x.stop as NonNullable<OneSided["stop"]>;
      expect(st.at).toBe(Math.round(x.t - st.start));
      expect(st.start <= Math.round(x.t) && Math.round(x.t) <= st.end).toBe(true);
      expect(typeof st.kind).toBe("string");
      if (x.twin) expect(x.twin.stopAt).toBe(Math.round(x.twin.t - st.start));
    }
    expect(totals.oneSided.filter((x) => !x.flags.includes("stop")).every((x) => x.stop === undefined && x.twin?.stopAt === undefined)).toBe(true);
  });

  it("gives an away-flagged row the side of its stretch (round 53: 94e2 45.47 s, Tangtang's spout2 0.24 s before the 45.71–65.30 s stretch)", () => {
    const fx = fixture("94e292004a54");
    const { totals } = totalsOf(fx);
    const away = awayWindows(fx);
    const flagged = totals.oneSided.filter((x) => x.flags.includes("away"));
    expect(flagged.some((x) => x.key === "chr_0027_tangtang_normal_skill spout2" && x.flags.includes("away before"))).toBe(true);
    for (const x of flagged) {
      const w = away.find((a) => x.t >= a.from - 1000 && x.t <= a.to + 1000);
      const sides = x.flags.filter((f) => f.startsWith("away "));
      expect(sides, `${x.t}`).toEqual([x.t <= (w?.from ?? 0) ? "away before" : x.t >= (w?.to ?? 0) ? "away after" : "away inside"]);
    }
    expect(totals.oneSided.filter((x) => !x.flags.includes("away")).every((x) => !x.flags.some((f) => f.startsWith("away ")))).toBe(true);
  });
});

describe("the rules the kinds led to", () => {
  it("a variant's landings take the slots in turn: Zhuang Fangyi's 8-Sunderblade cast in 3aa6 lands its final on the logged final (87.52 s), not a strike", () => {
    const fx = fixture("3aa6ab93bad4");
    const replay = logBuffReplay(data, fx).replay;
    const final = fx.hits.find((h) => h.event === "buff_chr_0030_zhuangfy_sword_triggerd" && h.t > 87500 && h.t < 87600) as LogHit;
    const l = replay.landing(final);
    expect("unknown" in l ? l.unknown : l.hitId).toBe("final_8");
    expect(placeHits(data, fx).hits.get(final)?.at?.size).toBeGreaterThan(0);
  });

  it("a trigger's alternative paths are one landing: Si's Artful Intent burst logged through the Inksoul takes the replay's mark burst (c779 60.37 s), and a recorded burst looks further (4e36: the log's 0.9 s after the replay's)", () => {
    for (const [id, t] of [["c7790d76a4f0", 60366], ["4e3651100056", 36813]] as const) {
      const fx = fixture(id);
      const replay = logBuffReplay(data, fx).replay;
      const burst = fx.hits.find((h) => h.operator === "chr_0036_jsspsi" && h.t === t) as LogHit;
      const l = replay.landing(burst);
      expect("unknown" in l ? l.unknown : l.hitId).toMatch(/^burst_/);
    }
  });

  it("a detached series goes on at its own pace: Typhoeus's 18th Barrage Array tick at 94.26 s (fc63), after her ultimate's stop, is her 80.3 s combo's, not a combo of its own", () => {
    const fx = fixture("fc63a2001251");
    const p = placeHits(data, fx);
    const tick = fx.hits.find((h) => h.event === "chr_0034_typhoea_combo_persistentdamage" && h.t === 94263) as LogHit;
    const placed = p.hits.get(tick);
    expect(placed?.index).toBe(17);
    expect(Math.round((placed?.cast.start ?? 0) / 100)).toBe(803);
  });
});

describe("the away stretch's leaving edge (enginecheck.ts LEAVING_EDGE_MS, round 53)", () => {
  it("leaves out a landing no logged hit stands for a frame before the stretch's last logged hit: 3aa6 45.53 s, Zhuang Fangyi's ninth strike before the Si boss's life-ending hits at 45.568 s", () => {
    const { totals } = totalsOf(fixture("3aa6ab93bad4"));
    expect(totals.oneSided.some((x) => x.key === "chr_0030_zhuangfy_normal_skill_ult strike_9" && Math.abs(x.t - 45533) < 50)).toBe(false);
    expect(totals.away.leftOut).toBeGreaterThan(0);
  });
});

describe("the one-sided landings by operator and event over fights (totals --all --by event, the round-61-arcane report point 1)", () => {
  const row = (o: Partial<OneSided>): OneSided => ({ side: "replay", operator: "a", t: 0, damage: 10, key: "k", skill: "basic", nature: "kit hit", context: "cast tail", flags: [], ...o });
  const hit = (event: string, value: number, operator = "a") => ({ operator, event, value });
  const fights = [
    { hits: [hit("laser_ult", 100), hit("laser_ult", 100), hit("boom", 50), hit("other", 30, "b")], oneSided: [row({ key: "ultimate_skill laser", damage: 40 }), row({ side: "log", key: "laser_ult", damage: -100 })] },
    { hits: [hit("laser_ult", 200), hit("boom", 50)], oneSided: [row({ key: "combo_skill laser_final", damage: 20 }), row({ key: "combo_skill early_boom", damage: 5 })] },
  ];

  it("sums matched, replay-only and log-only hits per operator and key over the fights", () => {
    const rows = oneSidedByEvent(fights, { operators: ["a"] });
    const laser = rows.find((r) => r.key === "laser_ult");
    expect(laser).toMatchObject({ matched: 2, matchedLogged: 300, logOnly: 1, logDamage: 100, fights: 2, logged: 500 });
    expect(laser?.share).toBeCloseTo(-20);
    expect(rows.find((r) => r.key === "[replay only] combo_skill early_boom")).toMatchObject({ replayOnly: 1, replayDamage: 5, fights: 1 });
    expect(rows.some((r) => r.operator === "b")).toBe(false);
    expect(Math.abs(rows[0]?.share ?? 0)).toBeGreaterThanOrEqual(Math.abs(rows[1]?.share ?? 0));
  });

  it("sums the keys a --match class names into one labelled row", () => {
    const classes = parseEventClasses(["laser=lasers", "boom=booms"]);
    expect(classes.map((c) => c.label)).toEqual(["lasers", "booms"]);
    expect(() => parseEventClasses(["nolabel"])).toThrow(/regex>=<label>/);
    const rows = oneSidedByEvent(fights, { operators: ["a"], classes });
    const lasers = rows.find((r) => r.label === "lasers");
    expect(lasers).toMatchObject({ matched: 2, replayOnly: 2, replayDamage: 60, logOnly: 1, logDamage: 100 });
    expect(lasers?.keys).toEqual(["[replay only] combo_skill laser_final", "[replay only] ultimate_skill laser", "laser_ult"]);
    expect(lasers?.share).toBeCloseTo(-8);
    expect(rows.find((r) => r.label === "booms")).toMatchObject({ matched: 2, replayOnly: 1, keys: ["[replay only] combo_skill early_boom", "boom"] });
    const lines = oneSidedByEventLines(rows, 2, (op) => op.toUpperCase(), (k) => k, 1);
    expect(lines[1]).toMatch(/-8\.00% {2}A \[lasers\]: matched 2, replay only \+12\.00% \(2\), log only -20\.00% \(1\); 2 fight\(s\); keys: /);
    expect(lines.at(-1)).toMatch(/and 1 more/);
  });

  it("adds the matched hits' counted − logged error from the fights' kept matched parts (the round-62-views-kit-checks report point 2)", () => {
    const logged = (event: string, value: number, extra: object = {}) => ({ operator: "a", event, value, ...extra }) as unknown as LogHit;
    // The worker's record: per operator and logged event, twins and a capped kill left out.
    const parts = matchedParts([
      { operator: "a", damage: 110, logged: logged("laser_ult", 100) },
      { operator: "a", damage: 90.4, logged: logged("laser_ult", 100) },
      { operator: "a", damage: 300, logged: logged("laser_ult", 100), twin: true },
      { operator: "a", damage: 500, logged: logged("laser_ult", 50, { uncapped: 400 }) },
      { operator: "a", damage: 40 },
      { operator: "a", damage: 55, logged: logged("boom", 50) },
    ]);
    expect(parts).toEqual([{ operator: "a", event: "boom", n: 1, counted: 55, logged: 50 }, { operator: "a", event: "laser_ult", n: 2, counted: 200, logged: 200 }]);
    // Only the first fight has kept records: the second's laser hits count in `matched` but not in the error.
    const rows = oneSidedByEvent([{ ...(fights[0] as (typeof fights)[number]), matched: [{ operator: "a", event: "laser_ult", n: 2, counted: 210, logged: 200 }] }, fights[1] as (typeof fights)[number]], { operators: ["a"] });
    const laser = rows.find((r) => r.key === "laser_ult");
    expect(laser).toMatchObject({ matched: 2, matchedCounted: 210, matchedPartsLogged: 200, matchedFights: 1, fights: 2 });
    expect(laser?.matchedError).toBeCloseTo(0.05);
    expect(rows.find((r) => r.key === "boom")?.matchedError).toBeUndefined();
    const lines = oneSidedByEventLines(rows, 2, (op) => op.toUpperCase(), (k) => k, 25, 1);
    expect(lines[1]).toMatch(/from measure's kept records of 1 of the 2 fight\(s\) \(the other 1 have none at this code/);
    expect(lines.find((l) => l.includes("A laser_ult"))).toContain("matched 2 (counted − logged +5.00% in 1 of its fights)");
    // Without kept records the lines are as before.
    expect(oneSidedByEventLines(oneSidedByEvent(fights, { operators: ["a"] }), 2, (op) => op, (k) => k).some((l) => l.includes("counted − logged"))).toBe(false);
  });
});
