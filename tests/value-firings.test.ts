// A decorated-hit trigger's firing the log shows by its hit's value alone (packages/logs valuefirings.ts): Tangtang's
// early rogue wave after a dive that hit nothing (round 30). And a cast before the log a listed buff needs
// (castassembly.ts castsBeforeLogByNeeds): Xaihi's battle skill before e30b began.
import { describe, expect, it } from "vitest";
import { effectiveKit, FPS, type OperatorKit } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { castFrames, castsBeforeLogByNeeds, castTimeStops, checkLog, logBuffReplay, placeHits, readLogFixture, replayedCasts, triggerValueHits, valueFirings, withLoggedCasts, type LogHit } from "@efsim/logs";

const data = loadGameData();
const fixture = (id: string) => readLogFixture(new URL(`../fixtures/pending/zmdlogs-${id}.json`, import.meta.url).pathname);
const T = "chr_0027_tangtang";

describe("valueFirings: Tangtang's early rogue wave with no logged dive", () => {
  it("finds 94e2's 38.32 s and c703's 86.93 s waves (×17.5 the stares), not c703's after its logged dives", () => {
    const at = (id: string) => valueFirings(data, fixture(id)).map((f) => [f.owner, f.trigger.id, f.hit.id, f.logged.t]);
    expect(at("94e292004a54")).toEqual([[T, "olden_stare_dive", "early_rogue_wave", 38320]]);
    // c703 44.79 and 129.40 s follow Perlica's logged dives (44.69, 129.29 s): the decorated firing stands.
    expect(at("c703bd6824e1")).toEqual([[T, "olden_stare_dive", "early_rogue_wave", 86934]]);
  });

  it("places 94e2's Riot Bringer Waterspouts as the dive trigger's, with no battle skill at 38 s", () => {
    const fx = fixture("94e292004a54");
    const placement = placeHits(data, fx);
    const spouts = fx.hits.filter((h) => h.operator === T && h.t >= 38800 && h.t <= 42500 && h.event === "chr_0027_tangtang_normal_skill_water_projhit_1");
    expect(spouts.length).toBeGreaterThan(10);
    expect(new Set(spouts.map((h) => placement.hits.get(h)?.cast.group))).toEqual(new Set(["trigger:olden_stare_dive"]));
    expect(placement.casts.filter((c) => c.operator === T && c.skillId === "chr_0027_tangtang_normal_skill" && c.start > 37000 && c.start < 40000)).toEqual([]);
  });

  it("anchors 2495's spouts to the 42.21 s firing in the world's time (across Arcane's ultimate stop and Liino's combo), pinned in the replay", () => {
    const fx = fixture("24956b97f14e");
    const first = fx.hits.filter((h) => h.operator === T && h.t === 45465 && h.event === "chr_0027_tangtang_normal_skill_water_projhit_1");
    expect(first).toHaveLength(2);
    const placement = placeHits(data, fx);
    expect(first.map((h) => placement.hits.get(h)?.cast.group)).toEqual(["trigger:olden_stare_dive", "trigger:olden_stare_dive"]);
    const r = logBuffReplay(data, fx).replay;
    const l = r.landing(first[0] as LogHit);
    expect("unknown" in l ? null : [l.hitId, l.frame]).toEqual(["riot_spout2_first", Math.round(45.465 * FPS)]);
  });

  it("makes the wave in 94e2's replay at its logged frame, and the stare ends there", () => {
    const fx = fixture("94e292004a54");
    const r = logBuffReplay(data, fx).replay;
    const wave = fx.hits.find((h) => h.operator === T && h.t === 38320) as LogHit;
    const l = r.landing(wave);
    expect("unknown" in l ? null : l.hitId).toBe("early_rogue_wave");
    // No stare or plain wave of that ultimate after it (the replay landed them to 42.40 s before).
    const after = r.hits.filter((h) => h.operator === T && (h.hitId === "stare" || h.hitId === "rogue_wave") && h.frame > Math.round(38.4 * FPS) && h.frame < 43 * FPS);
    expect(after.map((h) => h.hitId)).toEqual([]);
    expect(checkLog(data, fx).filter((v) => v.hit.operator === T && v.kind === "mismatch").length).toBeLessThanOrEqual(1);
  });
});

describe("Tangtang's ultimate placed from its stares (round 31)", () => {
  const ultimates = (id: string) => placeHits(data, fixture(id)).casts.filter((c) => c.operator === T && c.group === "chr_0027_tangtang_ultimate_skill").map((c) => c.start);

  it("takes a value-fitted early wave for the dive trigger's, not the plain wave's slot (logged dive or not)", () => {
    const fx = fixture("c703bd6824e1");
    const hits = triggerValueHits(data, fx);
    expect([...hits].filter((h) => h.operator === T).map((h) => h.t)).toEqual([44791, 86934, 129396]);
    // The third ultimate: press 125.47 s (its event at the stop's end, 128.20 s), not 122.47 s (stares moved to slots 5-7).
    expect(ultimates("c703bd6824e1").filter((s) => s > 120000).map((s) => Math.round(s / 100))).toEqual([1255]);
  });

  it("places 9c13's ultimate at its press, its stares held by its own stop, and the battle skill's last spout tick as that cast's", () => {
    // Logged at its press (37.73 s); the first stare at the stop's end + 0.11 s.
    const starts = ultimates("9c13013fb2a7");
    expect(starts.some((s) => Math.abs(s - 37733) <= 150)).toBe(true);
    const fx = fixture("9c13013fb2a7");
    const placement = placeHits(data, fx);
    const tick = fx.hits.find((h) => h.operator === T && h.t === 40678) as LogHit;
    expect(placement.hits.get(tick)?.cast.start).toBeLessThan(34000);
    expect(placement.casts.filter((c) => c.operator === T && c.skillId === "chr_0027_tangtang_normal_skill" && c.start > 38000 && c.start < 41000)).toEqual([]);
  });
});

describe("castsBeforeLogByNeeds: a cast before the log a listed buff needs", () => {
  it("casts Xaihi's battle skill before e30b began: her crystal's Amp is listed from 4.12 s, her first event at 14.96 s", () => {
    const fx = fixture("e30ba5d3b63a");
    const kits = fx.team.map((b) => effectiveKit(data, b) as OperatorKit);
    const placement = placeHits(data, fx);
    const base = withLoggedCasts(replayedCasts(placement, fx), fx, kits, data, castTimeStops(data, placement.casts, castFrames(placement)));
    const added = castsBeforeLogByNeeds(kits, fx, base).filter((c) => !base.includes(c));
    expect(added.map((c) => [c.operator, c.skillId, c.beforeLog, c.start < 0])).toEqual([["chr_0011_seraph", "chr_0011_seraph_normal_skill", true, true]]);
    // Typhoeus's grounded hits at 12.2–14 s now take the Amp: matched by the replay, not the listing.
    const typhoeus = checkLog(data, fx).filter((v) => v.hit.operator === "chr_0034_typhoea" && v.hit.t > 12000 && v.hit.t < 14000);
    expect(typhoeus.length).toBeGreaterThan(4);
    expect(typhoeus.every((v) => v.kind === "match" && v.class === "plain")).toBe(true);
  });

  it("adds nothing where the listed game buff is shared by other kit buffs of its owner (Arcane's Susceptibilities in 489c)", () => {
    const fx = fixture("489c0be3e162");
    const kits = fx.team.map((b) => effectiveKit(data, b) as OperatorKit);
    const placement = placeHits(data, fx);
    const base = replayedCasts(placement, fx);
    expect(castsBeforeLogByNeeds(kits, fx, base).filter((c) => !base.includes(c))).toEqual([]);
  });
});
