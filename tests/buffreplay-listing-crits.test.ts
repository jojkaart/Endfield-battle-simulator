// The kit-buff replay against the log's listing, on a7a7 (Liino's Vocalist beats) and 489c (Rossi's crits the log leaves
// out, her bleed's ticks): split from tests/buffreplay-listing.test.ts (round 65, the suites' time: that file ran 42 s in
// premerge, over CLAUDE.md's 40 s; the halves read no fixture in common).
import { describe, expect, it } from "vitest";
import { effectiveKit, FPS } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { layerCrits, shownCrits, type LogEffect, type LogFixture, type LogHit } from "@efsim/logs";
import { logBuffReplay, readLogFixture } from "@efsim/cli";
import { placeHits } from "../packages/logs/src/logcasts.ts";

const data = loadGameData();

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
