// Typhoeus in the replay, her Signs and hover in bb80, 1d91, bdf2 and d9e5: split from tests/buffreplay-typhoeus.test.ts
// (round 65, the suites' time: that file ran 107 s in premerge, over CLAUDE.md's 40 s; no fixture is read in both).
import { describe, expect, it } from "vitest";
import { FPS } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { type LogHit } from "@efsim/logs";
import { checkLog, logBuffReplay, readLogFixture, type HitVerdict } from "@efsim/cli";

const data = loadGameData();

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
