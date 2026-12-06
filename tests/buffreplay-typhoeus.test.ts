// The log check's kit-buff replay (tests/buffreplay.test.ts), part 2: Typhoeus's shots that hit nothing, her hover
// through her shots, and Corrosion from the replay's landings (bdf2). A separate file so the default suite's workers
// balance.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { activeAt, advance, createContext, FPS, init, replayCast, type Build, type TimelineState } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { type LogHit } from "@efsim/logs";
import { checkLog, logBuffReplay, readLogFixture, type HitVerdict } from "@efsim/cli";

const data = loadGameData();
const target = { enemy: "eny_0051_rodin", level: 90 };

describe("Typhoeus's shots that hit nothing (2026-11-15)", () => {
  const T = "chr_0034_typhoea";
  const typhoeus = JSON.parse(readFileSync(new URL("../examples/typhoeus-p5.json", import.meta.url), "utf8")) as Build;

  it("replayCast `missed`: no hit lands, but the Hunting Arrow is used at the cast and the shot counts and keeps her hover", () => {
    const ctx = createContext(data, { team: [typhoeus], target, durationFrames: 20 * FPS, rotation: [], options: { crit: "never" }, controlled: T });
    const hovering = (st: TimelineState) => st.buffs.some((b) => b.id === "hovering" && b.owner === T && activeAt(b, st.frame));
    let st = replayCast(ctx, init(ctx), T, `${T}_normal_skill_floating_start`, 0);
    st = advance(ctx, st, 40);
    const before = st.stacks[T] as Record<string, number>;
    st = replayCast(ctx, st, T, `${T}_floating_attack1`, 40, { missed: true });
    st = advance(ctx, st, 90);
    // floating_attack1 timeline action 33, frame 1: FinishBuffAdvanced of arrow_num (1 layer) before the projectile
    // launches, so a shot that hits nothing still uses its arrow; the Sign and team energy come from the projectile's
    // hit (floating_attack1_01_projhit), so none.
    expect(st.hits.filter((h) => h.skillId === `${T}_floating_attack1`)).toEqual([]);
    expect(st.stacks[T]?.arrows).toBe((before.arrows as number) - 1);
    expect(st.stacks[T]?.signs).toBe(before.signs);
    expect(st.stacks[T]?.abatk).toBe(1);
    // Her idle restarts from the shot (its loop at frame 22, floating_end 27 frames on, the landing 8 after: frame 97), so
    // at frame 90 she still hovers, where the battle skill's own idle (loop at 37: frame 72) would have ended it.
    expect(hovering(st)).toBe(true);
    expect(hovering(advance(ctx, st, 98))).toBe(false);
  });

  it("9090afbacec9: her hover lasts from her shot at 57615 ms to her logged shot at 60630 ms across Arcane's ultimate stop, so the combo is the hovering one", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-9090afbacec9.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx).replay;
    // Her shot at 57615 ms, then no hit by anyone until 60630 ms: Arcane's ultimate stop (59.03–60.70 s), played before
    // Liino's in turn (logcasts.ts inTurn, 2026-11-25), holds her idle hover (1.9 s after a shot). Before, with Arcane's
    // stop over Liino's, the replay added a shot that hit nothing at 58733 ms to keep the hover.
    expect(r.unlogged).toEqual([]);
    const at = (t: number, event: string) => fx.hits.find((h) => h.operator === T && h.t === t && h.event === `${T}_${event}`) as LogHit;
    const combo = at(63748, "combo_01_projhit");
    const l = r.landing(combo);
    expect("unknown" in l ? l.unknown : l.skillId).toBe(`${T}_combo_skillfloating`);
    // Hovering ATK (P1) on her hits after the combo, as the log lists it.
    for (const h of [combo, at(64503, "floating_attack1_01_projhit"), at(65785, "floating_attack1_01_projhit")]) expect(r.instances(h, "buff_chr_0034_typhoea_potential_atkup")).toBe(1);
  });

  it("dbaee23b801d: her battle skill from its event (0.85 s, before Li Zhiyan's ultimate stop); the first shot that hit nothing is looked for past the stop", () => {
    const fx = readLogFixture(new URL("../fixtures/zmdlogs-dbaee23b801d.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx).replay;
    // The state at the battle skill's action's end (1.7 s) gave a first shot inside the stop, which no shot can be.
    expect(r.unlogged.map((m) => [m.skillId, Math.round(m.start / 100) / 10])).toEqual([
      [`${T}_floating_attack1`, 3.8],
      [`${T}_floating_attack3`, 6.6],
    ]);
  });

  it("1cd1657bc305: her combo pressed at 34.70 s inside her hover, its arrows after Liino's ultimate stop, is the hovering one", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-1cd1657bc305.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx).replay;
    const combo = fx.hits.find((h) => h.operator === T && h.event === `${T}_combo_01_projhit` && h.t > 39000) as LogHit;
    const l = r.landing(combo);
    expect("unknown" in l ? l.unknown : l.skillId).toBe(`${T}_combo_skillfloating`);
    const later = fx.hits.find((h) => h.operator === T && h.event === `${T}_floating_attack1_01_projhit` && h.t > 40000) as LogHit;
    expect(r.instances(later, "buff_chr_0034_typhoea_potential_atkup")).toBe(1);
  });

  it("9c6e97486a9d: Power Shots in the kill gap (63.34–67.64 s) use the arrows, so the 77.36 s shot, whose burst the log never shows, is a plain one (replayrun.ts spentNeed, round 38); they hit the target left (round 39)", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-9c6e97486a9d.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx).replay;
    // No hit at all between the kill at 63.34 s and the next logged hit at 67.64 s: her hover's shots 2–5 there each
    // used a Hunting Arrow (floating_attack1 frame 1). Without them the replay had an arrow left at 77.36 s and dealt a
    // 9.7% Nature burst the log doesn't have. Round 39: a target was left (gapsWithTargetsLeft), so they hit it at
    // their first frames (`landed`), the hover's every shot: her weapon lists four burst layers from 64.71 to 67.53 s.
    expect(r.unlogged.map((m) => [m.skillId, Math.round(m.start / 100) / 10, m.hits])).toEqual([
      [`${T}_floating_attack2`, 63.6, "landed"],
      [`${T}_floating_attack3`, 64.2, "landed"],
      [`${T}_floating_attack4`, 64.8, "landed"],
      [`${T}_floating_attack5`, 65.8, "landed"],
    ]);
    // Their bursts gave the weapon's Arts DMG layers: 73.95 s reads all four (with shots that hit nothing, three).
    const at7395 = fx.hits.find((h) => h.operator === T && h.t === 73949) as LogHit;
    expect(r.instances(at7395, "buff_wpn_funnel_0019_spelldmgup")).toBe(4);
    for (const h of fx.hits.filter((x) => x.operator === T && x.t === 77358)) {
      const l = r.landing(h);
      expect("unknown" in l ? l.unknown : l.hitId).toBe("plain_shot");
    }
  });

  it("fc63a2001251: none where the log shows a shot in the gap (a cast the placement started elsewhere)", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-fc63a2001251.json", import.meta.url).pathname);
    expect(logBuffReplay(data, fx).replay.unlogged).toEqual([]);
  });
});

describe("Typhoeus's 5th shot: its arrow's hit-stop holds her hover's end and its burst (2026-12-02)", () => {
  const T = "chr_0034_typhoea";
  const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-fc63a2001251.json", import.meta.url).pathname);
  const r = logBuffReplay(data, fx).replay;
  // The hover's window around a moment (ms), as the replay ran it.
  const hover = (t: number) => r.kitWindows(`${T}:hovering`, T).find((w) => w.start <= t && w.end > t - 2000);

  // Round 39 (schedule.ts consumerOperators): at 84.13 s her Power Shot and Arcane's ultimate array land at one logged
  // ms; her shot consumed the touch's Nature first, and the array's infliction of the enemy's element found none (the
  // log lists no Nature burst of Arcane's after it). By operator ID the array came first: a Nature burst at 88.53 s.
  it("fc63a2001251 84.13 s: her Power Shot's consumption before Arcane's array at one ms, no Nature burst of Arcane's at 88.53 s", () => {
    const at = (s: number) => Math.round(s * 30);
    const consumed = r.reactions.find((x) => x.kind === "consumed" && x.operator === T && x.frame >= at(84.1) && x.frame <= at(84.2));
    expect(consumed).toBeDefined();
    expect(r.reactions.filter((x) => x.kind === "burst" && x.operator === "chr_0032_lizhiyan" && x.frame >= at(88) && x.frame <= at(89))).toEqual([]);
  });

  it("fc63a2001251 15.28 s: an arrow logged at its earliest (0.78 s after the 4th's), its burst at 16.00 s (0.72 s after it) lists Hovering ATK, her Barrage Array tick at 16.35 s doesn't: the hover ends 23 frames from the cast", () => {
    const w = hover(16003);
    expect(w?.end).toBeGreaterThan(16003);
    expect(w?.end).toBeLessThan(16350);
  });

  it("fc63a2001251 46.82 s: an arrow logged 1.17 s after the 4th's (inside the hit-stop): the cast starts where its burst (47.16 s) says, and the hover is gone by the Barrage Array tick at 47.48 s", () => {
    const w = hover(47162);
    expect(w?.end).toBeGreaterThan(47162);
    expect(w?.end).toBeLessThan(47484);
    const arrow = fx.hits.find((h) => h.operator === T && h.t === 46820 && h.event === `${T}_floating_attack5_01_projhit`) as LogHit;
    const l = r.landing(arrow);
    expect("unknown" in l ? l.unknown : l.skillId).toBe(`${T}_floating_attack5`);
  });
});

describe("bb809d7281ec: Xaihi's hitless ultimate event read at its stop's end across Arcane's stop (2026-12-02)", () => {
  const T = "chr_0034_typhoea";
  it("no shot that hit nothing: her 22.34 s shot is the first of her hover, her 24.20 s one the 4th", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-bb809d7281ec.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx).replay;
    expect(r.unlogged).toEqual([]);
    const shot = fx.hits.find((h) => h.operator === T && h.event === `${T}_floating_attack1_01_projhit` && h.t > 24100 && h.t < 24300) as LogHit;
    const l = r.landing(shot);
    expect("unknown" in l ? l.unknown : l.skillId).toBe(`${T}_floating_attack4`);
  });
});

describe("1d9198480e75: her own and a teammate's Nature bursts 0.1 s apart each give a Sign (typhoeus-sign-cooldown, 2026-11-27)", () => {
  const T = "chr_0034_typhoea";
  const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-1d9198480e75.json", import.meta.url).pathname);
  const at = (t: number, event: string) => fx.hits.find((h) => h.operator === T && h.t === t && h.event === event) as LogHit;
  const burst = at(40032, "buff_common_natural_natural_triggered_typhoea");
  let kept: ReturnType<typeof logBuffReplay> | undefined;
  const replayed = () => (kept ??= logBuffReplay(data, fx));

  it("Arcane's burst at 11.79 s and hers at 11.90 s: the combo at 28.68 s has 8 Signs, four Hunting Arrows, the 4th shot's burst at 40.03 s lands", () => {
    // Under `shared` (one cooldown for every burst on the enemy) one Sign short: three arrows, the 4th shot a plain one
    // without a burst (measured 2026-11-27; not replayed here, 5 s).
    const l = replayed().replay.landing(burst);
    expect("unknown" in l ? l.unknown : l.hitId).toBe("burst");
  });

  it("a Sign added at 8 opens the ordinary window, her max Signs alone none (in-game test 124, the owner 2026-12-05): the combo at 8.6 s finds it open, those at 28.7 and 70.2 s, 15 and 14 s after the last Sign, shut", () => {
    // Round 49's kit buff max_signs held the window while she kept 8 Signs; the owner: her combo never comes up
    // unless something adds a Sign, even at full Signs. Neither the log nor the replay shows a Sign source in the 6 s
    // before 28.7 or 70.2 s (round 50: her grounded chain, no Nature burst, no floating shot): an honest gap.
    const combos = replayed().replay.made.filter((m) => m.cast.operator === T && m.cast.kind === "combo" && !m.cast.unlogged);
    const at = (t: number) => combos.find((c) => Math.abs(c.frame / FPS - t) < 0.5);
    expect(at(8.6)?.window, "the combo at 8.6 s").toBeGreaterThanOrEqual(1);
    for (const t of [28.7, 70.2]) {
      expect(at(t), `the combo at ${t} s`).toBeDefined();
      expect(at(t)?.window ?? 0, `the combo at ${t} s`).toBe(0);
    }
  });

  it("kit assumption typhoeus-combo-kept `ready` (round 53, test 127): the Signs at 8 added inside her cooldown (13.83 and 56.10 s) open her window at its end, so the combos at 28.7 and 70.2 s find it open", () => {
    const ready = logBuffReplay(data, fx, { assume: { "typhoeus-combo-kept": "ready" } });
    const combos = ready.replay.made.filter((m) => m.cast.operator === T && m.cast.kind === "combo" && !m.cast.unlogged);
    for (const t of [8.6, 28.7, 70.2]) {
      const c = combos.find((x) => Math.abs(x.frame / FPS - t) < 0.5);
      expect(c?.window ?? 0, `the combo at ${t} s`).toBeGreaterThanOrEqual(1);
    }
  });
});

describe("bdf223db8e49: Typhoeus's hover through her shots and her hovering combo", () => {
  it("keeps the hover when a logged shot cuts the loop the previous one started, and casts the combo the slot holds", () => {
    const fx = readLogFixture(new URL("../fixtures/zmdlogs-bdf223db8e49.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx);
    // The combo at ~11 s: logged as the shared combo keys, replayed as the hovering combo (it keeps the hover and its P1 ATK).
    const combo = fx.hits.find((h) => h.event === "chr_0034_typhoea_combo_01_projhit") as LogHit;
    const l = r.replay.landing(combo);
    expect("unknown" in l ? l.unknown : l.skillId).toBe("chr_0034_typhoea_combo_skillfloating");
    expect(r.replay.instances(combo, "buff_chr_0034_typhoea_potential_atkup")).toBe(1);
    const v = checkLog(data, fx, { replay: r }).filter((x) => x.hit.operator === "chr_0034_typhoea" && x.kind === "match");
    expect(v.filter((x) => x.kind === "match" && x.class === "plain").length).toBeGreaterThanOrEqual(44);
  });
});

describe("bdf223db8e49: Corrosion from the replay's landings", () => {
  it("reads hits under Corrosion at the engine's level and shred where the replay landed them (levels tried only elsewhere)", () => {
    const fx = readLogFixture(new URL("../fixtures/zmdlogs-bdf223db8e49.json", import.meta.url).pathname);
    const under = checkLog(data, fx).filter((v) => v.hit.unquantified.some((u) => u.buff.startsWith("buff_common_natural")));
    const matched = under.filter((v): v is Extract<HitVerdict, { kind: "match" }> => v.kind === "match");
    const tried = matched.filter((v) => v.assumptions.some((a) => a.kind === "corrosion"));
    expect(matched.length).toBeGreaterThan(60);
    expect(tried.length).toBeLessThanOrEqual(3);
    expect(tried.every((v) => v.assumed.some((a) => a.includes("the replay can't say")))).toBe(true);
  });
});

describe("A buff created inside a running stop is held by its rest (engine assumption buff-in-stop, 2026-11-18)", () => {
  it("d9e59d0fb737: her Hail of Arrows window, created inside Gilberta's and Arcane's stops, is open for her 5th rain at 13.62 s", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-d9e59d0fb737.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx).replay;
    const w = r.kitWindows("chr_0034_typhoea:hail_window", "chr_0034_typhoea")[0];
    expect(w?.end ?? 0).toBeGreaterThan(14000);
    const sub2 = fx.hits.filter((h) => h.event === "chr_0034_typhoea_ultimate_skill_arrowrain_sub2");
    expect(sub2.length).toBe(6);
    expect(sub2.every((h) => !("unknown" in r.landing(h)))).toBe(true);
  });
});

describe("Liino in the replay: volleys from the log, End Stance before a battle skill in Cosmovoice (2026-11-18)", () => {
  const L = "chr_0035_liino";

  it("9090: each logged volley is replayed (its tick taken from the log: the game's clock runs slower than the replay's)", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-9090afbacec9.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx);
    const volleys = fx.hits.filter((h) => h.operator === L && h.event === "chr_0035_liino_normal_skill_projhit_hit");
    expect(volleys).toHaveLength(60);
    const landed = volleys.filter((h) => !("unknown" in r.replay.landing(h)));
    // All but the first volley's two after Arcane's combo stop at 2.5 s (the replay's lands 4 before it).
    expect(landed.length).toBeGreaterThanOrEqual(58);
    // Round 53: her ultimate's own forced Electrification (Electrifying Extravaganza, 65.03 s) opens no window of her
    // combo (combo_on_reaction `by: teammate`): 24 such windows over the development logs, 0 pressed.
    const opened = (r.replay.windowEvents ?? []).filter((e) => e.key === L && ["opened", "refreshed", "replaced"].includes(e.kind) && Math.abs(e.frame / FPS - 65.03) < 0.1);
    expect(opened, "a window of Liino's at her bomb").toEqual([]);
  });

  it("4360: Cosmovoice's Amp leaves the team where the log stops listing it (62.1 s), before the battle skill at 63.6 s, not at its own end", () => {
    const fx = readLogFixture(new URL("../fixtures/pending/zmdlogs-4360447193ac.json", import.meta.url).pathname);
    const r = logBuffReplay(data, fx);
    const w = r.replay.kitWindows(`${L}:cosmovoice_amp`, "chr_0004_pelica").find((x) => x.start > 50000 && x.start < 60000);
    expect(w?.end).toBeGreaterThan(62100);
    expect(w?.end).toBeLessThanOrEqual(62757);
  });
});
