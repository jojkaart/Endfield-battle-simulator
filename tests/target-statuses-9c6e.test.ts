// The second replay of 9c6e, a fight read per target (replay assumption target-statuses `per-target`; packages/logs
// logcheck.ts logBuffReplay's second pass): its landings and status records carry their targets, a landing on two
// records what it consumed on each, and the views read the record. Split from tests/target-statuses.test.ts (its
// synthetic phase tests stay there, seconds long) by scripts/split-tests.ts in round 58, the round-56-engine-records
// report point 4.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { TARGET_SITUATION_KEYS, NO_STATUS, type EnemyStatus } from "@efsim/engine";
import { atTargetSituation, deathDecisions, logBuffReplay, statusesView } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";

const data = loadGameData();
const fixture = devFixture;

describe("the second replay of a fight read per target (target-statuses `per-target`)", () => {
  const fx = fixture("9c6e");
  const per = logBuffReplay(data, fx).replay;
  const one = logBuffReplay(data, fx, { assume: { "target-statuses": "one" } }).replay;

  it("is made on the first one's assignment, its landings and status records carrying their targets", () => {
    expect(one.targets).toBeUndefined();
    expect(per.targets?.landings.some((l) => l.targets.length > 1)).toBe(true);
    expect(per.hits.every((h) => h.target !== undefined)).toBe(true);
    expect(per.reactions.every((r) => r.target !== undefined)).toBe(true);
    // Two Wanderers at once: status events on more than one target.
    expect(new Set(per.reactions.map((r) => r.target)).size).toBeGreaterThan(1);
  });

  it("a landing on two records what it consumed on each (94.32 s: the Power Shot's burst, Nature on one Wanderer only)", () => {
    // Round 41: the arrow found Nature on one target and none on the other; the burst there lacks the consumption's ×1.3
    // (89,125 against 115,862), which the check reads from LandedHit.otherTargets' `consumed` (enginecheck.ts atItsTarget).
    const burst = per.hits.find((h) => h.operator === "chr_0034_typhoea" && h.hitId === "burst" && h.frame === 2830);
    expect(burst?.otherTargets?.length).toBe(1);
    expect([burst?.facts?.consumed, burst?.otherTargets?.[0]?.consumed].sort()).toEqual([0, 1]);
  });

  it("a landing's stack gain reads the most any target consumed (49.95 s: Typhoeus's plain shot, Nature on T3 only)", () => {
    // Round 55 (landing.ts gainsOnOthers): the shot's first target, T4, held no Nature and T3 one stack; each target's
    // projectile hit makes its own consumption check in the data (floating_attack1_01_projhit: arrow_energy_buffer_2,
    // its 0.2 s adding cooldown one Sign a shot). The shot after it reads 7 Signs (6 before), and the 53.98 s combo press
    // finds the window her 5th shot's burst opened with the 8th.
    const shot = (frame: number) => per.hits.find((h) => h.operator === "chr_0034_typhoea" && h.hitId === "plain_shot" && h.frame === frame);
    expect([shot(1499)?.facts?.consumed, shot(1499)?.otherTargets?.[0]?.consumed]).toEqual([0, 1]);
    expect(shot(1499)?.facts?.stacks?.signs).toBe(6);
    expect(shot(1517)?.facts?.stacks?.signs).toBe(7);
  });

  it("the check reads a twin's hit with its target's TargetSituation (atTargetSituation: each per-target field in one place)", () => {
    // Round 42 (the round-41-several-targets report point 2): every field the target records replaces the first target's
    // in situation and modifierSituation, the statuses go in as modifiers, and the situation's `enemy` stays the first
    // target's (its predicates: docs/tried/2026-12-04-target-situation-enemy.diff, held back).
    const first: EnemyStatus = { ...NO_STATUS, vulnerable: { stacks: 2, expiresAt: 900 } };
    const options = { crit: "expected" as const, staggered: false, situation: { enemy: first, consumed: 2, staggered: false }, modifierSituation: { enemy: first, consumed: 2 }, modifiers: [] };
    const out = atTargetSituation(options, { enemy: NO_STATUS, consumed: 0, staggered: true, enemyHp: 0.4 }, 30);
    expect(out.situation).toEqual({ enemy: first, consumed: 0, staggered: true, enemyHp: 0.4 });
    expect(out.modifierSituation).toEqual({ enemy: first, consumed: 0, staggered: true, enemyHp: 0.4 });
    expect(atTargetSituation(options, { enemy: NO_STATUS }, 30).situation).toBe(options.situation);
    expect(TARGET_SITUATION_KEYS).toEqual(["enemy", "consumed", "staggered", "enemyHp"]);
  });

  it("each logged kill is its target's death (DEATH lines from the replay's record)", () => {
    const kills = fx.hits.filter((h) => h.uncapped !== undefined && h.uncapped !== null && h.uncapped > h.value && h.t < Math.max(...fx.hits.map((x) => x.t)));
    const lines = deathDecisions(data, per);
    expect(lines.length).toBe(new Set(kills.map((h) => per.targets?.kills.get(h))).size);
    expect(lines.every((l) => / dies, its statuses end/.test(l.text))).toBe(true);
  });

  it("`zmdlogs statuses` prints the record per target", () => {
    const text = statusesView(data, fx, { targets: [1] });
    const rows = text.split("\n").slice(1);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => /^\s+[\d.]+\s+T1\s/.test(r))).toBe(true);
  });
});
