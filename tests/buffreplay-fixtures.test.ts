// The log check's kit-buff replay (tests/buffreplay.test.ts), part 3: on 4e5e1390085e, where the log stops listing
// Camille's weapon buffs; simulateLog; casts the log shows only indirectly; a hitless ultimate's cast. A separate file
// so the default suite's workers balance; round 56 split it again (158 s alone): tests/buffreplay-reactions.test.ts,
// tests/buffreplay-listing.test.ts and tests/slow/arcane-window-cases.test.ts.
import { describe, expect, it } from "vitest";
import { effectiveKit, FPS, type OperatorKit } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { type LogHit } from "@efsim/logs";
import { kitBuffValue } from "./helpers/landings.ts";
import { castsFromTriggerHits, checkLog, LOG_LISTING, logBuffReplay, readLogFixture, replayedCasts, simulateLog } from "@efsim/cli";
import { placeHits } from "../packages/logs/src/logcasts.ts";

const data = loadGameData();

describe("4e5e1390085e: Camille's weapon buffs after the log stops listing them", () => {
  const fx = readLogFixture(new URL("../fixtures/zmdlogs-4e5e1390085e.json", import.meta.url).pathname);
  const r = logBuffReplay(data, fx);

  it("gives Rossi's MI Security layers (on her logged crits) where the log lists one, and counts layers that push each other out", () => {
    const at = (t: number) => fx.hits.find((x) => x.t === t && x.operator === "chr_0028_wulfa" && x.event === "chr_0028_wulfa_attack4") as LogHit;
    // 15015 ms: five layers on one timer (the oldest pushed out by each new one: an instance ends at the newest layer's start).
    expect(r.replay.instances(at(15015), "buff_equipsuit_critsuitatk_01")).toBe(5);
    expect(r.replayed.layersAt.get(at(15015))?.get("buff_equipsuit_critsuitatk_01")).toBe(5);
    const v = checkLog(data, fx, { replay: r }).find((x) => x.hit === at(15015));
    expect(v?.kind === "match" && v.assumed.some((a) => a.includes("critsuitatk"))).toBe(false);
  });

  it("has both on to the end by Camille's casts, and reports the log's gaps", () => {
    const late = fx.hits.filter((x) => x.t > 66000);
    expect(late.every((x) => r.replay.instances(x, "buff_wpn_lance_0015_atkup") !== 0 && r.replay.instances(x, "buff_wpn_lance_0015_dmgup") !== 0)).toBe(true);
    const gaps = r.runs.filter((x) => x.on === "replay" && x.buff.startsWith("buff_wpn_lance_0015_") && x.operator === "chr_0028_wulfa");
    expect(gaps.find((x) => x.buff === "buff_wpn_lance_0015_atkup")?.from).toBeGreaterThan(49418);
    expect(gaps.find((x) => x.buff === "buff_wpn_lance_0015_dmgup")?.from).toBeGreaterThanOrEqual(65597);
  });

  it("matches Rossi's hits under them without a hand annotation (every one, accuracy plan A1 and B1)", () => {
    const rossi = checkLog(data, fx, { replay: r }).filter((v) => v.hit.operator === "chr_0028_wulfa");
    expect(rossi.filter((v) => v.kind === "match").length).toBe(162);
    // His finisher at 69142 ms lies in the log's last Stagger (66.6 s), which the replay's own bar missed by 24 (the
    // log's bar drops 36 at 53177 ms, of which only Estella's projectile's 12 is logged): since 2026-11-11 the replay
    // follows the log's bar at its hits with Stagger (loggedPoiseBars), and it matches.
    expect(rossi.filter((v) => v.kind !== "match").map((v) => [v.hit.t, v.kind])).toEqual([]);
    // …by the replay's buffs, not the log's listing, in the fallback's readings (the engine's own fall back where its
    // Wolven Blood layers or Stagger differ from the log's: the report's leads).
    const listing = checkLog(data, fx, { replay: r, engine: false }).filter((v) => v.hit.operator === "chr_0028_wulfa");
    expect(listing.filter((v) => v.kind === "match" && v.hit.t > 65500 && v.assumed.some((a) => a.startsWith(LOG_LISTING)))).toEqual([]);
  });

  it("says why each landing it didn't land and each cast it didn't make (backlog after round 11 point 3)", () => {
    const dropped = fx.hits.filter((h) => {
      const l = r.replay.landing(h);
      return "unknown" in l && l.unknown === "a landing the replay didn't land";
    });
    expect(dropped.length).toBeGreaterThan(0);
    for (const h of dropped) expect(r.replay.droppedLanding(h)).toMatch(/\S/);
    // A landed hit has no drop reason.
    const landedHit = fx.hits.find((h) => !("unknown" in r.replay.landing(h)));
    expect(landedHit && r.replay.droppedLanding(landedHit)).toBeNull();
    for (const x of r.replay.skipped) expect(x.why).not.toBe("not made");
  });
});

describe("d774d0ce7bd3: a skipped press names its reason", () => {
  it("skips Liino's ultimates pressed while no enemy is there for want of ultimate energy, by earliestStart's own words", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-d774d0ce7bd3.json", import.meta.url).pathname);
    const skips = logBuffReplay(data, fx).replay.skipped.filter((x) => x.cast.skillId === "chr_0035_liino_ultimate_skill");
    const energy = skips.filter((x) => /^a press whose hits had no one to land on: chr_0035_liino_ultimate_skill needs 160 ultimate energy/.test(x.why));
    expect(energy.map((x) => Math.round(x.cast.start / 1000))).toEqual(expect.arrayContaining([31, 126]));
  });
});

describe("simulateLog: the logged casts simulated, each hit against its landing (the end point, a diagnostic)", () => {
  it("lands 4e5e's hits with the engine's buffs and the log's crits; Gilberta's and Estella's mostly within ±1", () => {
    const fx = readLogFixture(new URL("../fixtures/zmdlogs-4e5e1390085e.json", import.meta.url).pathname);
    const sim = simulateLog(data, fx);
    const within = (op: string) => sim.filter((x) => x.hit.operator === op && typeof x.simulated === "number" && Math.abs(x.simulated - (x.hit.uncapped ?? x.hit.value)) <= 1).length;
    expect(within("chr_0013_aglina")).toBeGreaterThanOrEqual(40);
    expect(within("chr_0021_whiten")).toBeGreaterThanOrEqual(15);
    expect(sim.filter((x) => typeof x.simulated === "number").length).toBeGreaterThan(300);
  });

  it("gives a pinned landing its own logged hit's crit, also where hits of its event crit and not at one frame (4e5e: Rossi)", () => {
    // Until 2026-10-25 a landing took the crit of the logged hits of its event within a frame, none where they differed:
    // 10 pinned landings (Rossi's, Gilberta's, Camille's) had no crit though their own hit has one, and crit-triggered buffs (Wolven Blood) missed them.
    const fx = readLogFixture(new URL("../fixtures/zmdlogs-4e5e1390085e.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx);
    const missing = r.replay.hits.filter((h) => h.ref !== undefined && h.loggedCrit === null && fx.hits[Number(h.ref)]?.crit !== null);
    expect(missing.map((h) => `${h.operator} ${h.skillId}:${h.hitId} @${h.frame}`)).toEqual([]);
    const wrong = r.replay.hits.filter((h) => h.ref !== undefined && typeof h.loggedCrit === "boolean" && fx.hits[Number(h.ref)]?.crit !== null && h.loggedCrit !== fx.hits[Number(h.ref)]?.crit);
    expect(wrong).toEqual([]);
    // Where the log gives no crit, only crits the replay infers (shownCrits, layerCrits, valueCrits), never a non-crit.
    expect(r.replay.hits.some((h) => h.ref !== undefined && h.loggedCrit === false && fx.hits[Number(h.ref)]?.crit === null)).toBe(false);
  });
});

describe("b6aa15281db4: a battle skill the log shows only by a trigger that needs its buff", () => {
  const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-b6aa15281db4.json", import.meta.url).pathname);

  it("casts Last Rite's battle skill (run beside her basic attack, no timeline) before the Final Strike her Mirage at 6141 ms needs it for", () => {
    const kits = fx.team.map((b) => effectiveKit(data, b) as OperatorKit);
    const base = replayedCasts(placeHits(data, fx), fx);
    const added = castsFromTriggerHits(data, fx, kits, base).filter((c) => !base.some((b) => b.operator === c.operator && b.skillId === c.skillId && b.start === c.start));
    expect(added.map((c) => [c.skillId, Math.round(c.start)])).toEqual([["chr_0026_lastrite_normal_skill", Math.round(6141 - (24 * 1000) / FPS)]]);
    // Its Mirage adds the third Cryo stack: Arcane's Nature at 11432 ms makes level 3 Corrosion, as the log's ×1.25 shred says.
    const corrosion = logBuffReplay(data, fx).replay.reactions.find((x) => x.kind === "reaction" && x.status === "corrosion");
    expect(corrosion && "level" in corrosion ? corrosion.level : null).toBe(3);
  });
});

describe("a7a7a40c97ed: a cast inferred from a buff's end and the cast after it", () => {
  it("keeps the inferred Final Stroke's Artful Intent end through Si's attack 2 0.3 s later: the killing burst at 56469 ms lands", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-a7a7a40c97ed.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx).replay;
    const bursts = r.hits.filter((h) => h.operator === "chr_0036_jsspsi" && h.hitId === "burst_inksoul").map((h) => Math.round((h.frame * 1000) / FPS));
    expect(bursts.some((t) => Math.abs(t - 56469) < 50)).toBe(true);
  });
});

describe("a press that leads to an inferred cast: the slot's variant by its kit's state, not the inferred skill again", () => {
  const S = "chr_0036_jsspsi";
  const burstAt = (file: string, t: number) => {
    const fx = readLogFixture(new URL(`../fixtures/pending/zmdlogs-${file}.json`, import.meta.url).pathname);
    const h = fx.hits.find((x) => x.operator === S && x.event === `${S}_normal_skill_inkmove_2` && x.t === t) as LogHit;
    const l = logBuffReplay(data, fx).replay.landing(h);
    return "unknown" in l ? null : { hitId: l.hitId, ms: Math.round((l.frame * 1000) / FPS) };
  };

  it("3f78: Si's press at 19708 ms, in her ultimate, is Initial Stroke (not her battle skill after Artful Intent's end): the Inksoul's burst at 22689 ms lands", () => {
    const l = burstAt("3f78ceb15bc3", 22689);
    expect(l?.hitId).toBe("burst_inksoul");
    expect(Math.abs((l?.ms ?? 0) - 22689)).toBeLessThan(50);
  });

  it("e989: her press at 67244 ms under the Inksoul isn't the Final Stroke the log's burst at 69192 ms is inferred from", () => {
    const l = burstAt("e9896c8d02be", 69192);
    expect(l?.hitId).toBe("burst_inksoul");
    expect(Math.abs((l?.ms ?? 0) - 69192)).toBeLessThan(50);
  });
});

describe("Si's strokes from the log (c83c): Initial Stroke at the first press, no Final Stroke where the burst is the Inksoul's own", () => {
  const S = "chr_0036_jsspsi";
  const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-c83c75d02a85.json", import.meta.url).pathname);
  const r = logBuffReplay(data, fx).replay;

  it("lands the Inksoul's bursts credited to the Inksoul itself (poise.origin normal_skill_inkmove_2) at their logged times, as Artful Intent's expiry", () => {
    for (const t of [23541, 57256, 87885]) {
      const h = fx.hits.find((x) => x.operator === S && x.event === `${S}_normal_skill_inkmove_2` && Math.abs(x.t - t) < 5) as LogHit;
      expect(h.poise?.origin).toBe(`${S}_normal_skill_inkmove_2`);
      const l = r.landing(h);
      expect("unknown" in l ? null : l.hitId).toBe("burst_inksoul");
      expect(Math.abs(("unknown" in l ? 0 : (l.frame * 1000) / FPS) - h.t)).toBeLessThan(250);
    }
  });

  it("counts the first press after her battle skill (Initial Stroke) for Type 50 Yinglung's Edge, not her later presses nor an inferred Final Stroke: the combos' implied layers", () => {
    const layers = (from: number) => {
      const h = fx.hits.find((x) => x.operator === S && x.event === `${S}_combo_skill_abilityrange` && x.t >= from) as LogHit;
      const l = r.landing(h);
      return "unknown" in l ? null : Math.round(kitBuffValue(l.modifiers, `${S}:suit_atk02.edge`) / 0.2);
    };
    // 55.6 s: one layer (before: two, a press at 51.8 s made Initial Stroke); 82.8 s: three (Initial Stroke at 68.6 s);
    // 98.4 s: two (before: three, a Final Stroke inferred from the Inksoul's own burst at 87.9 s).
    expect([layers(55000), layers(82700), layers(98300)]).toEqual([1, 3, 2]);
  });
});

describe("a hitless ultimate's logged cast at its time stop's end", () => {
  it("starts its stop's length earlier when nobody hits during it and another's hit lands at the event (b6aa: Xaihi at 31027 ms, her Amp on Last Rite's combo at 32034 ms)", async () => {
    const { logBuffReplay } = await import("@efsim/cli");
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-b6aa15281db4.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx).replay;
    const combo = fx.hits.find((h) => h.t === 32034 && h.operator === "chr_0026_lastrite" && h.value === 268211) as LogHit;
    const l = r.landing(combo);
    expect("unknown" in l ? [] : l.modifiers.filter((m) => m.source.includes("Stack Overflow"))).toHaveLength(1);
  });

  it("starts its stop's length earlier when another's hit comes soon after the event (c83c: Laevatain at 44548 ms, the team resuming 125 ms later)", async () => {
    const { logBuffReplay } = await import("@efsim/cli");
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-c83c75d02a85.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx).replay;
    const twilight = r.kitWindows("chr_0016_laevat:twilight", "chr_0016_laevat")[0];
    expect(Math.abs((twilight?.start ?? 0) - 42500)).toBeLessThan(100);
  });

  it("stays at the event without such a hit (e82d: Xaihi at 3896 ms; her Amp not yet on Arcane's ultimate at 7022 ms)", async () => {
    const { logBuffReplay } = await import("@efsim/cli");
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-e82d45c46040.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx).replay;
    const hit = fx.hits.find((h) => h.t === 7022 && h.operator === "chr_0032_lizhiyan") as LogHit;
    const l = r.landing(hit);
    expect("unknown" in l ? [] : l.modifiers.filter((m) => m.source.includes("Stack Overflow"))).toHaveLength(0);
  });
});
