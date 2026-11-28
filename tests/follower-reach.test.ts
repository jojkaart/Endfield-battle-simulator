// Engine assumption follower-reach (timeline/reach.ts): a follower's projectiles (KitHit.followsControlled: Liino's
// song beats and finale) deal their damage × the share of them that reach the enemy, by the controlled operator's reach
// class; their heals and buffs come whole; TimelineOptions.reachShare takes the place of the reading; a replayed fight
// keeps every landing whole.

import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { type KitHit, type LandedHit, simulate } from "@efsim/engine";
import { followerShare, reachClass } from "@efsim/engine/core";
import { loadGameData } from "@efsim/data";
import { readScenario } from "@efsim/cli";

const data = loadGameData();
const examples = new URL("../examples/", import.meta.url).pathname;
const typhoeus = readScenario(join(examples, "typhoeus-arcane-liino-perlica.scenario.json"));
const L = "chr_0035_liino";
const kit = data.kits.operators[L];
const kitHits: readonly KitHit[] = [...(kit?.skills ?? []).flatMap((s) => s.hits), ...(kit?.triggers ?? []).flatMap((t) => t.do.flatMap((a) => (a.kind === "hits" ? a.hits : [])))];
const beats = kitHits.find((h) => h.id === "beats") as KitHit;
const shares = beats.followsControlled;
const SONG = new Set(["first_beat", "beats", "finale"]);
const song = (hits: readonly LandedHit[]) => hits.filter((h) => h.operator === L && SONG.has(h.hitId));
const others = (hits: readonly LandedHit[]) => hits.filter((h) => !(h.operator === L && SONG.has(h.hitId)));
const under = (assume: Record<string, string>, extra: object = {}) => ({ ...typhoeus, options: { ...typhoeus.options, assume, ...extra } });
const ratios = (a: readonly LandedHit[], b: readonly LandedHit[]) => b.map((h, i) => h.exact / (a[i] as LandedHit).exact);

describe("follower-reach", () => {
  it("reads each operator's reach class from its basic attack 1's SkillData", () => {
    expect(reachClass(data, "chr_0034_typhoea")).toBe("far");
    expect(reachClass(data, "chr_0006_wolfgd")).toBe("far");
    expect(reachClass(data, "chr_0032_lizhiyan")).toBe("ranged");
    expect(reachClass(data, "chr_0030_zhuangfy")).toBe("ranged");
    expect(reachClass(data, "chr_0004_pelica")).toBe("ranged");
    expect(reachClass(data, "chr_0017_yvonne")).toBe("ranged");
    expect(reachClass(data, "chr_0016_laevat")).toBe("melee");
    expect(reachClass(data, L)).toBe("melee");
  });

  it("marks Liino's song beats and finale, not her volleys or Pyrotechnics", () => {
    expect(kitHits.filter((h) => h.followsControlled).map((h) => h.id).sort()).toEqual(["beats", "finale", "first_beat"]);
    expect(kitHits.filter((h) => h.followsControlled).every((h) => JSON.stringify(h.followsControlled) === JSON.stringify(shares))).toBe(true);
  });

  it("behind Typhoeus the song deals the far share; every other landing as with every beat landing", () => {
    const full = simulate(data, under({ "follower-reach": "full" }));
    const logged = simulate(data, under({}));
    const a = song(full.hits);
    const b = song(logged.hits);
    expect(a.length).toBeGreaterThan(5);
    expect(b.map((h) => [h.hitId, h.frame])).toEqual(a.map((h) => [h.hitId, h.frame]));
    for (const r of ratios(a, b)) expect(r).toBeCloseTo(shares?.far as number, 9);
    // What the song gives the team (its heals: Medicant layers; its buffs) is whole: the rest of the fight is the same.
    expect(others(logged.hits).map((h) => [h.operator, h.hitId, h.frame, h.exact])).toEqual(others(full.hits).map((h) => [h.operator, h.hitId, h.frame, h.exact]));
  });

  it("close play takes the kit's close share; a given reachShare takes the place of any reading", () => {
    const full = song(simulate(data, under({ "follower-reach": "full" })).hits);
    const close = song(simulate(data, under({ "follower-reach": "close" })).hits);
    const given = song(simulate(data, under({ "follower-reach": "full" }, { reachShare: 0.6 })).hits);
    for (const r of ratios(full, close)) expect(r).toBeCloseTo(shares?.close as number, 9);
    for (const r of ratios(full, given)) expect(r).toBeCloseTo(0.6, 9);
  });

  it("is 1 in a replayed fight, for the controlled operator's own landing and for a hit without shares", () => {
    const ctx = (replayed: boolean) => ({ data, scenario: typhoeus, ...(replayed ? { replayed: true as const } : {}) }) as unknown as Parameters<typeof followerShare>[0];
    expect(followerShare(ctx(false), beats, L, "chr_0034_typhoea")).toBe(shares?.far);
    expect(followerShare(ctx(false), beats, L, "chr_0032_lizhiyan")).toBe(shares?.ranged);
    expect(followerShare(ctx(false), beats, L, "chr_0016_laevat")).toBe(shares?.melee);
    expect(followerShare(ctx(true), beats, L, "chr_0034_typhoea")).toBe(1);
    expect(followerShare(ctx(false), beats, L, L)).toBe(1);
    const { followsControlled: _f, ...plain } = beats;
    expect(followerShare(ctx(false), plain, L, "chr_0034_typhoea")).toBe(1);
  });
});
