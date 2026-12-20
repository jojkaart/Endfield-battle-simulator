// Hard 33's number shields (round 32): a slug's shield count the team's hits take to 0 creates
// buff_common_enemy_numshield_zero, whose ObtainCostAction gives the team 20 natural SP (EnemyData.numberShield;
// packages/data stageRules.ts loadNumberShieldSp); the stage's own unshielding gives none (round 33: the slug's own
// buffs, loadNumberShieldRules, decide in-game test 119). The log shows a break only as a target's first logged hit
// while another the log has hit is alive (targets.ts shieldBreaks), and the replay of a fight read per target grants
// the SP there (replaysteps.ts shieldSpEvent). Its evidence: each Hard 33 log's one TOPUP (6339 28.0, 7b54 17.6, f574
// 29.7 SP short) is paid by the breaks before it.
import { describe, expect, it } from "vitest";
import { loadGameData, loadNumberShieldRules, NUMBER_SHIELD_BUFFS, NUMBER_SHIELD_ENEMIES } from "@efsim/data";
import { devFixtures, logBuffReplay, shieldBreaks, matchTargets, targetSpans, targetsAgainst, targetsView, type HitTarget, type LogHit } from "@efsim/logs";
import { testTimeout } from "./helpers/timeout.ts";

const data = loadGameData();

describe("a number shield's SP", () => {
  it("is the slug's: 20 natural SP from buff_common_enemy_numshield_zero, on no other enemy", () => {
    const shielded = Object.values(data.enemies).filter((e) => e.numberShield).map((e) => e.id);
    expect(shielded).toEqual(["eny_0129_slwood_hdg033"]);
    expect(data.enemies["eny_0129_slwood_hdg033"]?.numberShield).toEqual({ zeroSp: 20, spKind: "natural" });
  });

  it("comes from the hits' break only: the slug's own buffs give the stage's unshielding none (in-game test 119)", () => {
    // Every number-shielded enemy names its own buffs; loadNumberShieldRules refuses a stage unshielding that makes the
    // zero buff, or a hit path that takes from the count without it.
    expect(Object.keys(NUMBER_SHIELD_BUFFS)).toEqual(Object.keys(NUMBER_SHIELD_ENEMIES));
    const slug = NUMBER_SHIELD_BUFFS["eny_0129_slwood_hdg033"];
    expect(slug && loadNumberShieldRules("rmxlinux", slug)).toEqual({ stacks: 3, restoredTo: 3, hitPaths: 4 });
  });

  it("is granted at a target's first hit while another hit target is alive, not at the stage's next after a death", () => {
    const of = new Map<LogHit, HitTarget>();
    const hit = (t: number, target: number, kills = false) => of.set({ t } as LogHit, { target, drop: new Set(), how: "fits", kills });
    hit(1000, 0);
    hit(5000, 0, true); // the stage's first slug, dead at 5 s
    hit(5000, 1); // the stage's next, at that ms
    hit(6000, 2); // hit while 1 lives: broken
    hit(8000, 1, true);
    hit(8000, 3, true); // killed by the hit that killed 1, its HP taken before: broken
    hit(9000, 4); // after every death: the stage's next
    hit(9500, 4);
    hit(12000, 5); // 4 had no logged kill and no hit since 9.5 s: the stage's next
    expect(shieldBreaks({ of })).toEqual([
      { target: 2, t: 6000 },
      { target: 3, t: 8000 },
    ]);
    // Round 31 (the round-32-stages report point 3): the same targets as spans, which `zmdlogs targets` prints.
    expect(targetSpans({ of }).find((x) => x.target === 0)).toEqual({ target: 0, first: 1000, last: 5000, kill: 5000, hits: 2 });
    expect(targetSpans({ of }).find((x) => x.target === 4)).toEqual({ target: 4, first: 9000, last: 9500, kill: null, hits: 2 });
  });

  it("matches two assignments' targets by what they are, not their ids (zmdlogs targets --against; round 33, the round-35-several-targets report point 2)", () => {
    const assign = (rows: readonly [number, number, boolean][]) => {
      const of = new Map<LogHit, HitTarget>();
      for (const [t, target, kills] of rows) of.set({ t, operator: "op", event: "e", value: 10 } as LogHit, { target, drop: new Set(), how: "fits", kills });
      return { of, count: new Set(rows.map((r) => r[1])).size };
    };
    // The second assignment numbers the same targets the other way round and moves one hit (6 s) to the other target.
    const a = assign([[1000, 0, false], [6000, 0, false], [8000, 0, true], [2000, 1, false], [9000, 1, false]]);
    const b = assign([[1000, 1, false], [6000, 0, false], [8000, 1, true], [2000, 0, false], [9000, 0, false]]);
    expect(matchTargets(targetSpans(a), targetSpans(b))).toEqual(new Map([[0, 1], [1, 0]]));
    const lines = targetsAgainst({ id: "x" } as Parameters<typeof targetsAgainst>[0], a, b, "r=x");
    expect(lines.at(-2)).toBe("1 hit(s) on another target than their matched one:");
    expect(lines.at(-1)).toMatch(/^ {2}6\.00 +op +e +10 +T0 -> T0 \(plain's T1\)$/);
  });

  it("prints 6339's targets as spans with the shields its hits broke (zmdlogs targets)", () => {
    const fx = (devFixtures({ ids: ["6339"] })[0] as { fx: Parameters<typeof targetsView>[1] }).fx;
    const text = targetsView(data, fx);
    // Round 35: each target's logged damage and its difference from the fixture's severalTargets.hp (T0's 29 hits sum to 132,072 within rounding).
    expect(text).toMatch(/^ {2}T0 +4\.53 +10\.35 +10\.35 +\d+ +\d+ +[+-]\d+ +stage /m);
    expect(text).toMatch(/^ {2}T0 .* \+3 +stage /m);
    expect(text.split("\n").filter((l) => / broken /.test(l)).length).toBe(shieldBreaks((logBuffReplay(data, fx).replay.targets as { assignment: Parameters<typeof shieldBreaks>[0] }).assignment).length);
  }, testTimeout(60_000));

  it("names the hits the applier rule moved (HitTarget.applied: 7b54's 29.50 s Si battle skill; the backlog-after-round-34 point 3)", () => {
    const fx = (devFixtures({ ids: ["7b54"] })[0] as { fx: Parameters<typeof targetsView>[1] }).fx;
    const assignment = (logBuffReplay(data, fx).replay.targets as { assignment: { of: ReadonlyMap<LogHit, HitTarget> } }).assignment;
    const moved = [...assignment.of].filter(([, x]) => x.applied);
    expect(moved.map(([h, x]) => [h.t, h.operator, x.applied?.from !== x.target])).toEqual([[29499, "chr_0036_jsspsi", true]]);
    const text = targetsView(data, fx);
    expect(text).toMatch(/^1 hit\(s\) moved by the applier rule/m);
    expect(text).toMatch(/^ {2}29\.50 {2}Si {2}chr_0036_jsspsi_normal_skill_abilityrange_1 {2}\d+ {2}T\d+ -> T\d+$/m);
  }, testTimeout(60_000));

  it("pays each Hard 33 log's logged casts (no TOPUP left)", () => {
    for (const { short, fx } of devFixtures({ ids: ["6339", "7b54", "f574"] })) {
      const { replay } = logBuffReplay(data, fx);
      expect(replay.spTopUps, short).toEqual([]);
    }
  }, testTimeout(120_000));
});
