// The log check's kit-buff replay (tests/buffreplay.test.ts), where the listing and the replay part: kit buffs the
// replay can't judge, Liino's beats, Rossi's crits the log leaves out, a buff listed past the replay's expiry, and
// instance buffs read as clocks. Split from tests/buffreplay-fixtures.test.ts in round 56 (the round-54-tools report
// point 2: that file took 158 s alone).
import { describe, expect, it } from "vitest";
import { effectiveKit, FPS } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { layerCrits, shownCrits, type LogEffect, type LogFixture, type LogHit } from "@efsim/logs";
import { checkLog, logBuffReplay, loggedLaneEnds, readLogFixture } from "@efsim/cli";
import { placeHits } from "../packages/logs/src/logcasts.ts";

const data = loadGameData();

describe("kit buffs the replay can't judge, where the log records none of their operator's buffs", () => {
  it("are the engine's: 1d91 never lists Liino's buffs, so her lance's ATK layers (on her heals' targets) stay in; 1cd1 lists them", () => {
    const key = "chr_0035_liino:wpn_lance_0014.atk";
    const unjudged = (f: string) => logBuffReplay(data, readLogFixture(new URL(`../fixtures/pending/zmdlogs-${f}.json`, import.meta.url).pathname)).replay.unjudgedKitBuffs.has(key);
    expect(unjudged("1d9198480e75")).toBe(false);
    expect(unjudged("1cd1657bc305")).toBe(true);
  });

  it("include a buff only a chance path's hit applies: ad7f, Alesh's P3 ATK after a Rare Fin the replay rolled; Arcane's hits under it match", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-ad7f5ee2c91c.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx);
    expect(r.replay.unjudgedKitBuffs.get("chr_0024_deepfin:p3_atk")).toMatch(/rare_fin: a chance/);
    const arcane = checkLog(data, fx, { replay: r }).filter((v) => v.hit.operator === "chr_0032_lizhiyan" && v.hit.t >= 14798 && v.hit.t <= 22984);
    expect(arcane.length).toBeGreaterThanOrEqual(30);
    expect(arcane.every((v) => v.kind === "match")).toBe(true);
  });
});

describe("a7a7a40c97ed: Liino's battle-skill events in Vocalist Stance are its beats", () => {
  const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-a7a7a40c97ed.json", import.meta.url).pathname);
  const r = logBuffReplay(data, fx).replay;
  const L = "chr_0035_liino";
  it("casts none of them: the stance began before the log (its ATK listed since -1776 ms), so no projectiles from 2205 ms to 35353 ms, and no volley before the log's first at 12.58 s", () => {
    const own = r.hits.filter((h) => h.operator === L && h.skillId === `${L}_normal_skill`).map((h) => ({ s: (h.frame * 1000) / FPS, hit: h.hitId }));
    expect(own.filter((h) => h.hit !== "volley" && h.s < 36000)).toEqual([]);
    expect(Math.min(...own.filter((h) => h.hit === "volley").map((h) => h.s))).toBeGreaterThan(12000);
  });
  it("takes Arcane's press at 37415 ms for the battle skill placed at 40523 ms (351 ms later in the world's time): no Corrosion before her ultimate's at 40865 ms", () => {
    const corrosions = r.reactions.filter((x) => x.kind === "reaction" && x.status === "corrosion" && x.frame >= 38 * FPS && x.frame <= 43 * FPS).map((x) => (x.frame * 1000) / FPS);
    expect(corrosions.length).toBeGreaterThan(0);
    expect(Math.min(...corrosions)).toBeGreaterThan(40800);
  });
});

describe("489c0be3e162: Rossi's ultimate crits the log leaves out, and her bleed's ticks (2026-11-22)", () => {
  const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-489c0be3e162.json", import.meta.url).pathname);
  const r = logBuffReplay(data, fx);
  const rossi = (event: string, from: number, to: number) => fx.hits.filter((h) => h.operator === "chr_0028_wulfa" && h.event === event && h.t >= from && h.t <= to);

  it("lands the Seething Blood extras her crit stabs fire: the log gives the stabs no crit, but logs each extra at its stab's ms (shownCrits)", () => {
    const stabs = rossi("chr_0028_wulfa_ultimate_skill", 94000, 96200);
    expect(stabs.every((h) => h.crit === null)).toBe(true);
    const extras = rossi("buff_chr_0028_wulfa_normal_bleed_crit_extra_damage", 94000, 96200);
    expect(extras.length).toBeGreaterThan(20);
    expect(extras.every((h) => !("unknown" in r.replay.landing(h)))).toBe(true);
  });

  it("counts as crits the crit-less hits where Wolven Blood's listed layers show them (layerCrits): her final before 57 s, not at 59.5 s", () => {
    const kits = fx.team.flatMap((b) => effectiveKit(data, b) ?? []);
    const placement = placeHits(data, fx);
    const crits = layerCrits(kits, fx, placement, shownCrits(kits, fx, placement));
    // 55610 ms: a power attack with no crit flag, listed with a layer from its ms and the max-stack final.
    const power = fx.hits.findIndex((h) => h.t === 55610 && h.event === "chr_0028_wulfa_power_attack");
    expect(fx.hits[power]?.crit).toBeNull();
    expect(crits.get(power)).toBe(true);
    const finals = r.replay.kitWindows("chr_0028_wulfa:wpn_sword_0022.final", "chr_0028_wulfa").map((w) => w.start);
    // The log's final from 55.61 s; the replay's from 56.73 s, two layers short from two bleed ticks it lands off the
    // log's (47.13 s at 46.60 s, before the first final's end clears the layers; 52.18 s none): not crits.
    expect(finals.some((s) => s > 55000 && s < 57000)).toBe(true);
  });

  it("reads her logged crits back from the layers when every flag is hidden, and not from the listing moved at random (negative control)", () => {
    const kits = fx.team.flatMap((b) => effectiveKit(data, b) ?? []);
    const rossiHit = (h: LogHit) => h.operator === "chr_0028_wulfa";
    const precision = (moved: (since: number) => number) => {
      const move = (e: LogEffect) => (e.since !== undefined && e.buff === "buff_wpn_sword_0022_layer" ? { ...e, since: moved(e.since) } : e);
      const hidden: LogFixture = { ...fx, hits: fx.hits.map((h) => (rossiHit(h) ? { ...h, crit: null, effects: h.effects.map(move), boundaryEffects: h.boundaryEffects.map(move) } : h)) };
      const placement = placeHits(data, hidden);
      const inferred = [...layerCrits(kits, hidden, placement, shownCrits(kits, hidden, placement)).keys()].map((i) => fx.hits[i]?.crit).filter((c) => c !== null);
      return { n: inferred.length, right: inferred.filter((c) => c === true).length / inferred.length };
    };
    const flagged = fx.hits.filter((h) => rossiHit(h) && h.crit !== null);
    const base = flagged.filter((h) => h.crit === true).length / flagged.length;
    // As measured 2026-11-23: 152 of 156 right (0.97) against a base rate of 0.64.
    const own = precision((s) => s);
    expect(own.n).toBeGreaterThan(100);
    expect(own.right).toBeGreaterThan(0.95);
    // Each listed start moved to another of her hits' moments (a fixed shuffle): no better than the base rate.
    const moments = [...new Set(fx.hits.filter(rossiHit).map((h) => h.t))].sort((a, b) => a - b);
    const shuffled = precision((s) => moments[(moments.indexOf(s) * 7919 + 13) % moments.length] ?? s);
    expect(shuffled.right).toBeLessThan(base + 0.1);
  });

  it("takes each bleed tick from its logged one (KitBuff.ticksShownByHits): the replay's clock runs 0.3–0.6 s off the log's within one application", () => {
    // Unpinned, the replay ticked 368 ms after the first two and had none within 0.5 s of the third.
    for (const t of [30565, 31564, 41667]) {
      const tick = rossi("buff_chr_0028_wulfa_normal_bleed", t, t)[0] as LogHit;
      const landing = r.replay.landing(tick);
      expect("unknown" in landing ? null : Math.abs((landing.frame * 1000) / FPS - t)).toBeLessThan(40);
    }
  });
});

describe("b6aa15281db4: a buff the log lists past the replay's expiry (engine assumption hidden-holds)", () => {
  const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-b6aa15281db4.json", import.meta.url).pathname);
  const placement = placeHits(data, fx);
  const end = (reading: string) => logBuffReplay(data, fx, placement, { assume: { "hidden-holds": reading } }).replay.kitWindows("chr_0011_seraph:cryo_fragility", "chr_0036_jsspsi").find((w) => Math.abs(w.start - 28200) < 100)?.end;

  it("runs on to its last listed hit (43.78 s), not past the first hit without it (43.88 s), held by the stops between (log)", () => {
    // The run from 28.21 s: listed to 43.78 s on four operators' hits, the next hit without it at 43.88 s; the replay's own
    // expiry 39.67 s (39.77 s before Arcane's combo at 37.27 s held the world only to its reset, 9 frames: engine
    // assumption combo-reset). Kept a step at a time, Last Rite's ultimate stop at 40.9 s doesn't hold it past the log's end.
    const log = end("log") as number;
    expect(log).toBeGreaterThan(43780);
    expect(log).toBeLessThan(43880);
    expect(Math.abs((end("none") as number) - 39667)).toBeLessThan(40);
  });

  it("places the fight's hidden holds outside the Stagger, and keeps the log's end on top of them (placed)", () => {
    const r = logBuffReplay(data, fx, placement, { assume: { "hidden-holds": "placed" } }).replay;
    const h = r.hiddenHolds;
    expect(h?.total).toBeGreaterThan(500);
    expect(h?.holds.filter((x) => r.staggerSpans.some((s) => x.frame >= s.start && x.frame < s.end))).toEqual([]);
    // Held to the stops past its expiry in world time (holds.ts bounds), the placed holds don't carry it past the log's end.
    const placed = end("placed") as number;
    expect(placed).toBeGreaterThan(43780);
    expect(placed).toBeLessThan(43880);
    // The holds alone hold it past the replay's own expiry.
    expect(end("holds") as number).toBeGreaterThan(40000);
  });
});

describe("4360447193ac: Gilberta's Vulnerable stacks past 20 s on a tower boss (2026-11-23)", () => {
  const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-4360447193ac.json", import.meta.url).pathname);

  it("takes runs listed side by side as two instances, not a refresh (loggedLaneEnds)", () => {
    const runs = loggedLaneEnds(fx).runs.get("buff_wpn_funnel_0008_magic_damage_taken_up|chr_0004_pelica") ?? [];
    // Perlica's Arts DMG Taken from 92.24 s is listed beside the one from 104.92 s until 108.27 s.
    expect(runs.find((r) => r.since === 92241)?.refreshed).toBe(false);
  });

  it("reads her 116.0 s ultimate's Susceptibility as listed (0.39, 3 stacks): the hold Perlica's run places keeps the stacks", () => {
    // Perlica's run from 92.24 s, 0.74 s late, places a hold that keeps the 90.87 s stacks to the 113.40 s Lift.
    // Avywenna's ultimate at 117.98 s under it was a mismatch at 0.33.
    const v = checkLog(data, fx).find((x) => x.hit.t === 117977 && x.hit.event === "chr_0012_avywen_ultimate_skill");
    expect(v?.kind === "match" ? v.class : v?.kind).toBe("plain");
  });
});

describe("5082ceaffad1: an instance buff's run with no reapplication inside it is a clock, however late (2026-11-23)", () => {
  const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-5082ceaffad1.json", import.meta.url).pathname);

  it("holds Xaihi's weapon team ATK from 27.37 s (her last instance) to Arcane's 50.51 s hits, as the log lists it", () => {
    // Listed on Arcane and Yvonne to 51.1 s, 1.67 s of world time past the replay's expiry (49.43 s): over
    // INSTANCE_LATE_MS, but nothing reapplies it inside the run, so no refresh in place explains it (buffreplay.ts
    // runBounds). Arcane's laser and attack 2 there were ×1.18.
    const v = checkLog(data, fx).filter((x) => x.hit.t === 50506 && x.hit.operator === "chr_0032_lizhiyan");
    expect(v.length).toBe(2);
    expect(v.map((x) => (x.kind === "match" ? x.class : x.kind))).toEqual(["plain", "plain"]);
  });
});
