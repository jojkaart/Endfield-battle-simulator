// A fight against several targets under one enemy id read per target (engine assumption several-targets `targets`:
// packages/logs targets.ts, enginecheck.ts fightTargets; docs/design/data.md "Several targets"): each logged hit on a
// target, each target's own debuffs, a kill ending its own target's only, a kill gap with targets left, and a landing
// counted once per target in the totals.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import type { LandedHit } from "@efsim/engine";
import { assignTargets, checkLog, devFixtures, enemyBuffCarriers, engineHits, gapsWithTargetsLeft, killGaps, logBuffReplay, type LogFixture, type LogHit, type TargetHitInput } from "@efsim/logs";

const data = loadGameData();
const fixture = (id: string) => (devFixtures({ ids: [id] })[0] as { fx: LogFixture }).fx;
const ONE = { "several-targets": "one" };

/** A logged hit at `t` ms (`uncapped` above its value: a kill). */
const hit = (t: number, value: number, uncapped?: number): LogHit => ({ t, operator: "op", event: "op_hit", value, crit: false, element: null, effects: [], boundaryEffects: [], unquantified: [], ...(uncapped !== undefined ? { uncapped } : {}) }) as unknown as LogHit;
const landing = (frame: number) => ({ frame, operator: "op", skillId: "s", hitId: "h", exact: 0 }) as unknown as LandedHit;
/** A hit whose reading fits its value exactly when `fitsWithout` is the set of units it drops (any order). */
const input = (h: LogHit, l: LandedHit, units: string[], fitsWithout: string[][]): TargetHitInput => ({
  hit: h,
  landing: l,
  frame: l.frame,
  units: units.map((key) => ({ key, appliedAt: 0, expiresAt: 10_000 })),
  fits: (drop) => fitsWithout.some((w) => w.length === drop.size && w.every((k) => drop.has(k))),
});

describe("targets.ts assignTargets", () => {
  it("puts two logged hits one landing stands for on two targets, and a kill ends its own", () => {
    const l = landing(30);
    const [a, b, c] = [hit(1000, 100), hit(1000, 100), hit(2000, 50, 80)];
    const t = assignTargets({ severalTargets: { why: "", atOnce: 2 } }, [input(a, l, [], [[]]), input(b, l, [], [[]]), input(c, landing(60), [], [[]])]);
    expect(t.of.get(a)?.target).not.toBe(t.of.get(b)?.target);
    expect(t.of.get(c)?.kills).toBe(true);
    expect(t.count).toBe(2);
  });

  it("decides an open unit by the first hit only one choice fits, and holds the target to it", () => {
    // 7b54's shape: the first slug's hit fits with Jade Vessel, the next one only without it; a later hit that fits
    // with it goes back to the first slug, one that fits only without it to the second.
    const [h1, h2, h3, h4] = [hit(1000, 1), hit(2000, 2), hit(3000, 3), hit(4000, 4)];
    const t = assignTargets({ severalTargets: { why: "", atOnce: 8, fromStart: true } }, [
      input(h1, landing(30), ["jv"], [[]]),
      input(h2, landing(60), ["jv"], [["jv"]]),
      input(h3, landing(90), ["jv"], [[]]),
      input(h4, landing(120), ["jv"], [["jv"]]),
    ]);
    const [a, b, c, d] = [h1, h2, h3, h4].map((h) => t.of.get(h));
    expect(a?.target).toBe(0);
    expect(b?.target).toBe(1);
    expect([...(b?.drop ?? [])]).toEqual(["jv"]);
    expect(c?.target).toBe(0);
    expect(d?.target).toBe(1);
    expect(d?.how).toBe("fits");
  });

  it("puts a hit no state fits on the target hit last, read with what it is known to lack", () => {
    const [h1, h2, h3] = [hit(1000, 1), hit(2000, 2), hit(3000, 3)];
    const t = assignTargets({ severalTargets: { why: "", atOnce: 1 + 1 } }, [input(h1, landing(30), ["x"], [["x"]]), input(h2, landing(60), ["x"], [[]]), input(h3, landing(90), ["x"], [])]);
    expect(t.of.get(h3)?.how).toBe("none fits");
    expect(t.of.get(h3)?.target).toBe(t.of.get(h2)?.target);
    expect([...(t.of.get(h3)?.drop ?? [])]).toEqual([]);
  });

  it("with ids `landings` (the second replay's assignment), numbers a new target as a target its landing reached", () => {
    // The second replay's landings carry the first assignment's ids (LandedHit.target, otherTargets): a new target
    // takes one of its landing's no target has yet, the first that fits; none free, an id past every landing's.
    const on = (frame: number, target: number, ...others: number[]) => ({ ...landing(frame), target, ...(others.length ? { otherTargets: others.map((t) => ({ target: t, enemy: {} })) } : {}) }) as unknown as LandedHit;
    const twins = on(30, 4, 2);
    const [a, b, c, d] = [hit(1000, 1), hit(1000, 1), hit(2000, 2), hit(3000, 3)];
    // a and b one landing on targets 4 and 2, each with unit x; c, landed on target 2, fits only without x, so on a new
    // target (2 is taken); d, landed on 4, with x.
    const fx = { severalTargets: { why: "", atOnce: 8, fromStart: true as const } };
    const inputs = [input(a, twins, ["x"], [[]]), input(b, twins, ["x"], [[]]), input(c, on(60, 2), ["x"], [["x"]]), input(d, on(90, 4), ["x"], [[]])];
    const t = assignTargets(fx, inputs, { ids: "landings" });
    expect([a, b, c, d].map((h) => t.of.get(h)?.target)).toEqual([4, 2, 5, 4]);
    // In order of first hit (the default).
    const o = assignTargets(fx, inputs);
    expect([a, b, c, d].map((h) => o.of.get(h)?.target)).toEqual([0, 1, 2, 0]);
  });

  it("moves a hit that applied an enemy-side buff to the target that had it (7b54's 29.50 s Si battle skill)", () => {
    // hA (frame 30) applies op:b; the target it went to (hit last) is read without that instance at 33, a new target
    // opening 0.2 s after it with it at 36: hA was on the new one. Not when another hit of its key shares its ms.
    const unit = (key: string) => ({ key, appliedAt: 30, expiresAt: 900 });
    const at = (h: LogHit, frame: number, units: { key: string; appliedAt: number; expiresAt: number }[], fitsWithout: string[][]): TargetHitInput => ({ ...input(h, landing(frame), [], fitsWithout), units });
    const [h0, hA, h1, h2] = [hit(500, 1), hit(1000, 2), hit(1100, 3), hit(1200, 4)];
    const fx = { severalTargets: { why: "", atOnce: 8, fromStart: true as const } };
    const t = assignTargets(fx, [at(h0, 15, [], [[]]), at(hA, 30, [], [[]]), at(h1, 33, [unit("op:b")], [["op:b"]]), at(h2, 36, [unit("op:b")], [[]])]);
    expect([h0, hA, h1, h2].map((h) => t.of.get(h)?.target)).toEqual([0, 1, 0, 1]);
    const hB = hit(1000, 2);
    const two = assignTargets(fx, [at(h0, 15, [], [[]]), at(hA, 30, [], [[]]), at(hB, 30, [], [[]]), at(h1, 33, [unit("op:b")], [["op:b"]]), at(h2, 36, [unit("op:b")], [[]])]);
    expect(two.of.get(hA)?.target).toBe(0);
  });

  it("puts a landing's third logged hit on a target its twins have when atOnce allows no third", () => {
    const l = landing(30);
    const hs = [hit(1000, 1), hit(1000, 1), hit(1000, 1)];
    const t = assignTargets({ severalTargets: { why: "", atOnce: 2, fromStart: true } }, hs.map((h) => input(h, l, [], [[]])));
    expect(t.count).toBe(2);
    expect(t.of.get(hs[2] as LogHit)?.how).toBe("none fits");
  });
});

describe("several targets in the slug logs", () => {
  it("keeps 6339's kill gaps with slugs left (fromStart), and 9c6e's only by its assignment's spans", () => {
    const fx = fixture("6339");
    expect(fx.severalTargets).toMatchObject({ atOnce: 8, fromStart: true });
    // Kills at 10.35, 11.31 (two), 20.37, 24.02, 29.38 s and so on: every gap before the eighth kill has slugs left.
    expect(gapsWithTargetsLeft(fx, killGaps(fx)).map((g) => g.from)).toEqual(killGaps(fx).map((g) => g.from));
    const two = fixture("9c6e");
    expect(gapsWithTargetsLeft(two, killGaps(two))).toEqual([]);
    // Round 39: with the second replay's assignment, each gap a target spans (hit before its kill and at or after its
    // end, no kill inside): 63.34–67.64 s, the Wanderer hit from 58.90 s to its kill at 79.85 s; not 12.76–27.32 s.
    const assignment = logBuffReplay(data, two).replay.targets?.assignment;
    expect(assignment).toBeDefined();
    const kept = gapsWithTargetsLeft(two, killGaps(two), assignment).map((g) => g.from);
    expect(kept).toContain(63337);
    expect(kept).not.toContain(12758);
  });

  // 6339 23.04 s: Laevatain's battle skill on the slug after the 20.37 s kill, which had Camille's Vesperwings from
  // her 20.10 s landing (the log lists it from 20.60 s): read as one target the kill shed it (×1.12 low, the log's
  // listing fits), per target the next slug keeps it.
  it("reads 6339's 23.04 s hit with the Susceptibility the next slug kept (per target, not as one)", () => {
    const fx = fixture("6339");
    const h = fx.hits.find((x) => x.t === 23044 && x.event === "chr_0016_laevat_normal_skill_abilityentity") as LogHit;
    const verdictUnder = (assume: Readonly<Record<string, string>>) => {
      const replay = logBuffReplay(data, fx, { assume });
      const v = checkLog(data, fx, { replay, engineHits: engineHits(data, fx, replay) }).find((x) => x.hit === h);
      return v?.kind === "match" ? v.class : v?.kind;
    };
    expect(verdictUnder({})).toBe("plain");
    expect(verdictUnder(ONE)).toBe("fallback");
  });

  // 9c6e: two Wanderers, Typhoeus's shots and bursts logged twice at one ms; per target a landing stands for each
  // fitting twin, so less of the fight is log-only ("a landing a teammate's hit's"), and the shares still add up.
  it("counts 9c6e's landings once per target whose hit fits them", async () => {
    const { engineReport } = await import("../packages/logs/src/logcheck.ts");
    const { totalsShares } = await import("../packages/logs/src/enginecheck.ts");
    const fx = fixture("9c6e");
    const shares = (assume: Readonly<Record<string, string>>) => {
      const replay = logBuffReplay(data, fx, { assume });
      return totalsShares(fx.hits, engineReport(data, fx, replay, engineHits(data, fx, replay)).totals);
    };
    const [per, once] = [shares({}), shares({ "several-targets": "targets-once" })];
    expect(per.logOnly).toBeGreaterThan(once.logOnly + 0.02);
    expect(per.matched + per.replayOnly + per.logOnly).toBeCloseTo(per.error, 6);
  });

  // 9c6e 79.85 s: Typhoeus's burst on both Wanderers, 412,733 uncapped, capped at 143,320 and 33,858: neither value fits
  // its target's state (the uncapped one is ×1.05 the reading), but one value before two caps is one landing's, so both
  // count, each at its capped value.
  it("counts both of 9c6e's 79.85 s killing twins, whatever their fit", async () => {
    const { engineReport } = await import("../packages/logs/src/logcheck.ts");
    const fx = fixture("9c6e");
    const replay = logBuffReplay(data, fx);
    const parts = engineReport(data, fx, replay, engineHits(data, fx, replay)).totals.parts;
    const twins = fx.hits.filter((h) => h.t === 79852 && h.event === "buff_common_natural_natural_triggered_typhoea");
    expect(twins.map((h) => h.value).sort((a, b) => a - b)).toEqual([33858, 143320]);
    for (const h of twins) expect(parts.filter((p) => p.logged === h).map((p) => p.damage)).toEqual([h.value]);
  });

  // f574 20.70 s (round 37): Chen Qianyu's battle skill on three slugs, 37,294 and two kills (43,285 and 45,286
  // uncapped, capped at 17,210 and 11,406), against one reading of 35,698: no value fits a target's state, and the kills'
  // uncapped values aren't the matched hit's, but a twin that killed its target counts at no more than its capped value.
  it("counts f574's 20.70 s killing twins at their capped values, whatever their fit", async () => {
    const { engineReport } = await import("../packages/logs/src/logcheck.ts");
    const fx = fixture("f574");
    const replay = logBuffReplay(data, fx);
    const parts = engineReport(data, fx, replay, engineHits(data, fx, replay)).totals.parts;
    const kills = fx.hits.filter((h) => h.t === 20697 && h.event === "chr_0005_chen_normal_skill" && h.uncapped);
    expect(kills.map((h) => h.value).sort((a, b) => a - b)).toEqual([11406, 17210]);
    for (const h of kills) expect(parts.filter((p) => p.logged === h).map((p) => p.damage)).toEqual([h.value]);
  });

  // 7b54 29.50 s: Si's battle skill on the slug her Jade Vessel DMG taken (and her Artful Intent) went to, killed at
  // 32.94 s, not the one hit last: its Heat then is Laevatain's fourth Melting Flame (her 31.05 s Final Strike on that
  // slug absorbs it), so her 34.47 s battle skill is the empowered one and its 36.84 s extra hit (87,261) lands.
  it("puts 7b54's 29.50 s Immobilization on the slug that had its Jade Vessel, and lands Laevatain's 36.84 s extra hit", () => {
    const fx = fixture("7b54");
    const replay = logBuffReplay(data, fx).replay;
    const si = fx.hits.find((h) => h.t === 29_499 && h.operator === "chr_0036_jsspsi") as LogHit;
    const kill = fx.hits.find((h) => h.t === 32_944 && h.operator === "chr_0036_jsspsi") as LogHit;
    const of = replay.targets?.assignment.of;
    expect(of?.get(si)?.target).toBe(of?.get(kill)?.target);
    const extra = fx.hits.find((h) => h.t === 36_844 && h.event === "chr_0016_laevat_normal_skill") as LogHit;
    const l = replay.landing(extra);
    expect("unknown" in l ? l.unknown : l.hitId).toBe("empowered_extra");
  });

  // 6339 11.31 s: the second slug's final, the placement's twin of the first's, took the unlogged slot-9 slash 8 frames
  // before it as its own landing (read and counted as a slash, 7,461); a twin takes its twin's landing.
  it("gives 6339's 11.31 s twin final its twin's landing, not a free one nearby", () => {
    const fx = fixture("6339");
    const replay = logBuffReplay(data, fx).replay;
    const [a, b] = fx.hits.filter((h) => h.t === 11_308 && h.operator === "chr_0036_jsspsi");
    const [la, lb] = [replay.landing(a as LogHit), replay.landing(b as LogHit)];
    expect("unknown" in la ? null : la.hitId).toBe("final");
    expect(lb).toBe(la);
  });

  // 6339 19.91 s (round 38): Si's Inksoul burst logged on two slugs at one ms, 60,940 each. The record is one number
  // (xianjing_inkhurteffect's SaveDamageContext adds to its creator's EntityBB_ink_damage), dealt to every target the
  // burst reaches: both logged hits take the one landing (landingpairs.ts recordedTwins), and the totals count its Fixed
  // DMG once per logged hit (enginecheck.ts fightTotals), not one of them log-only.
  it("gives 6339's 19.91 s Inksoul burst twin its twin's landing, counted on both slugs", async () => {
    const { engineReport } = await import("../packages/logs/src/logcheck.ts");
    const fx = fixture("6339");
    const replay = logBuffReplay(data, fx);
    const twins = fx.hits.filter((h) => h.t === 19_914 && h.event === "chr_0036_jsspsi_normal_skill_inkmove_2");
    expect(twins.map((h) => h.value)).toEqual([60940, 60940]);
    const [la, lb] = twins.map((h) => replay.replay.landing(h));
    expect("unknown" in (la as object) ? null : (la as { hitId: string }).hitId).toBe("burst_inksoul");
    expect(lb).toBe(la);
    const parts = engineReport(data, fx, replay, engineHits(data, fx, replay)).totals.parts;
    const counted = parts.filter((p) => twins.includes(p.logged as LogHit));
    expect(counted.map((p) => p.hitId)).toEqual(["burst_inksoul", "burst_inksoul"]);
    expect(counted[0]?.damage).toBe(counted[1]?.damage);
  });

  // 7b54 25.77 s (round 39): Si's 2.90 s battle skill shows no hit (its landings on a shielded slug: shielded-targets
  // `casts`), so its Artful Intent marked a shielded slug, which took 0 while it recorded: the burst dealt 0 and isn't
  // logged. The replay's record sums every landing (39,090); the totals count only its carrier's (enginecheck.ts
  // recordedBurstRuns, targets.ts onRecordCarriers).
  it("counts 7b54's replay-only 25.77 s Inksoul burst at what its shielded carrier took: 0", async () => {
    const { engineReport } = await import("../packages/logs/src/logcheck.ts");
    const fx = fixture("7b54");
    const replay = logBuffReplay(data, fx);
    const burst = replay.replay.hits.find((l) => l.operator === "chr_0036_jsspsi" && l.hitId === "burst_inksoul" && Math.abs(l.frame - 773) <= 3);
    expect(burst?.exact).toBeGreaterThan(30_000);
    // Round 40 (the round-39-several-targets report point 2): the burst names the Artful Intent instance whose end
    // fired it (TriggerFiring.fromBuff), the one its carriers come from: no nearest-instance search.
    const from = burst?.fired?.fromBuff;
    expect(from?.buff).toBe("chr_0036_jsspsi:artful_intent");
    expect(enemyBuffCarriers(replay.replay).some((x) => x.buff === from?.buff && x.appliedAt === from?.appliedAt && x.appliedAt <= (burst?.frame ?? 0))).toBe(true);
    const parts = engineReport(data, fx, replay, engineHits(data, fx, replay)).totals.parts;
    expect(parts.find((p) => p.frame === burst?.frame && p.hitId === "burst_inksoul")?.damage).toBe(0);
  });
});
