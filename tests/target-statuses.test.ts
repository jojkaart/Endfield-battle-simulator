// The enemy's statuses per target in a replay of several targets under one enemy id (replay assumption
// target-statuses `per-target`; engine TimelineScenario.landingTargets, timeline/targets.ts; packages/logs
// logcheck.ts logBuffReplay's second pass, enginecheck.ts replayTargets; docs/design/data.md "Statuses per target"):
// a landing lands on its target, a landing logged on several applies what it inflicts on each, a death ends its own
// target's statuses, and the views read the replay's record (DEATH lines, `zmdlogs statuses`).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { advance, createContext, TARGET_SITUATION_KEYS, effectiveKit, init, NO_STATUS, replayCast, targetDies, targetEnemy, type ActiveStatus, type EnemyStatus, type KitHit, type KitSkill, type OperatorKit, type TimelineScenario, type TimelineState } from "@efsim/engine";
import { rampRunsOn, shiftEnemy, statusesRunOn } from "../packages/engine/src/timeline/clock.ts";
import { atTargetSituation, deathDecisions, formatRecord, hitRecords, logBuffReplay, statusesView, targetDisagreements, targetMismatches } from "@efsim/logs";
import { devFixture } from "./helpers/fixtures.ts";
import { withOperatorKit } from "./helpers/synthetic.ts";

const data = loadGameData();
const fixture = devFixture;
const CAMILLE = "chr_0033_camille";
const SKILL = `${CAMILLE}_normal_skill`;

describe("engine: statuses per target (TimelineScenario.landingTargets)", () => {
  const fx = fixture("6339");
  const team = fx.team.filter((b) => b.operator === CAMILLE);
  const base: TimelineScenario = { team, target: { enemy: fx.enemy.id, level: fx.enemy.level }, durationFrames: 900, rotation: [], options: { crit: "never" } };
  const kit = effectiveKit(data, team[0] as (typeof team)[number]);
  const event = kit?.skills.find((k) => k.skillId === SKILL)?.hits[0]?.events[0] as string;
  // Where Camille's battle skill's first hit lands with one enemy.
  const one = advance(createContext(data, base), replayCast(createContext(data, base), init(createContext(data, base)), CAMILLE, SKILL, 0), 60);
  const landing = one.hits.find((h) => h.operator === CAMILLE)?.frame as number;
  const heat = (st: TimelineState, t: number) => {
    const e = targetEnemy(st, t);
    return e.infliction?.element === "fire" ? e.infliction.stacks : 0;
  };
  const run = (targets: readonly number[]) => {
    const ctx = createContext(data, { ...base, landingTargets: [{ operator: CAMILLE, event, frame: landing, targets }] });
    return { ctx, st: advance(ctx, replayCast(ctx, init(ctx), CAMILLE, SKILL, 0), 60) };
  };

  it("one enemy without landingTargets: no per-target state", () => {
    expect(one.targets).toBeUndefined();
    expect(heat(one, 0)).toBeGreaterThan(0);
  });

  it("a landing on target 1 inflicts target 1 only, and makes it current", () => {
    const { st } = run([1]);
    expect(st.targets?.current).toBe(1);
    expect(heat(st, 1)).toBe(heat(one, 0));
    expect(heat(st, 0)).toBe(0);
    expect(st.hits.find((h) => h.frame === landing && h.operator === CAMILLE)?.target).toBe(1);
  });

  it("a landing logged on two targets inflicts both; its LandedHit records the other's statuses before", () => {
    const { st } = run([0, 1]);
    expect(st.targets?.current).toBe(0);
    expect(heat(st, 0)).toBeGreaterThan(0);
    expect(heat(st, 1)).toBe(heat(st, 0));
    const l = st.hits.find((h) => h.frame === landing && h.operator === CAMILLE);
    expect(l?.otherTargets?.map((x) => x.target)).toEqual([1]);
  });

  it("a death of one target ends its statuses only, the target hit last current again", () => {
    const { ctx, st } = run([0, 1]);
    const after = advance(ctx, targetDies(ctx, st, 300, [], { target: 1, except: new Set([`${CAMILLE}:vesperwings_move`, `${CAMILLE}:vesperwings_move_cast`]) }), 310);
    expect(after.targets?.current).toBe(0);
    expect(heat(after, 1)).toBe(0);
    expect(heat(after, 0)).toBe(heat(st, 0));
  });
});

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

// Round 22 (the check-targets report point 2): the backlog said no fight read per target had a freeze; 6339 has one,
// Si's Immobilization at 4.53 s, found by a scratch script then, by `zmdlogs statuses --controls` now.
describe("`zmdlogs statuses --controls`: a fight's freezes", () => {
  it("lists 6339's Immobilization at 4.53 s, its freeze's end and every target's statuses", () => {
    const text = statusesView(data, fixture("6339"), { controls: true });
    expect(text).toMatch(/^ +4\.53 {2}T0 {2}Si +immobilization \d+ frames \(freezes\): froze the enemy to 6\.\d\d s; every target's statuses: T0: /m);
    expect(text).toMatch(/^\d+ control status\(es\), \d+ freezing, [1-9]\d* froze the enemy$/m);
  });
});

describe("DEATH lines: every death the replay made (6339), not only the moves", () => {
  it("lists the kills without a move too (10.35, 11.31 s)", () => {
    const fx = fixture("6339");
    const r = logBuffReplay(data, fx, { assume: { "target-statuses": "one" } }).replay;
    const lines = deathDecisions(data, r);
    expect(lines.map((l) => Math.round(l.t / 10) / 100)).toEqual([10.33, 11.3, 19.6, 20.37, 24.03, 29.27, 31.63]);
    expect(lines.filter((l) => /pinned at the logged hit/.test(l.text))).toHaveLength(5);
  });
});

// Round 21 (the statuses-per-target report point 2): the check's target ids against the replay's landings' targets
// (HitRecord.target `landing`, `≠ landing` in `zmdlogs hits`). Numbered in order of first hit (SECOND_PASS_TARGETS
// `free`), 7b54's second assignment had 147 of 210 hits' targets otherwise than their landings, a candidate read at
// another slug's statuses; `mapped` (a new target takes an id its landing has, targets.ts AssignOptions.ids) left
// the hits the second assignment puts on another slug than the first did, 55 of 210 (from 16.36 s: Laevatain's
// attack 2 at 1701 on a slug of its own, so the 19.59 s kill and Si's 20.21 s attacks follow), and a third replay on
// the second assignment (logcheck.ts TARGET_REPLAYS) gives the same assignment again: none.
describe("the check's targets are the replay's landings' targets (hits --json target.landing)", () => {
  it("6339 and 7b54: every hit with both; 9c6e: all but one", () => {
    const one = targetMismatches(hitRecords(data, fixture("6339")));
    expect(one.both).toBeGreaterThan(100);
    expect(one.differ).toHaveLength(0);
    const two = targetMismatches(hitRecords(data, fixture("9c6e")));
    expect(two.both).toBeGreaterThan(300);
    // Round 33 loosened this to 34 (Arcane's 58.90 s burst's Arts DMG Taken, once landed, read as decided off on the
    // 70–79 s slugs, numbered the 58.90–63.34 s hits a slug of their own); round 34 reads a unit by its latest instance
    // (targets.ts unitsAt) and the slug killed at 63.34 s is one target again: one hit differs (77.46 s, a twin).
    expect(two.differ.length).toBeLessThanOrEqual(1);
    const records = hitRecords(data, fixture("7b54"));
    const slugs = targetMismatches(records);
    expect(slugs.both).toBeGreaterThan(200);
    expect(slugs.differ).toHaveLength(0);
    // Every hit whose target the assignment made new on it is on its landing (the id is the landing's).
    const firsts = new Map<number, (typeof records)[number]>();
    for (const r of [...records].sort((x, y) => x.t - y.t)) if (r.target && !firsts.has(r.target.index)) firsts.set(r.target.index, r);
    const made = [...firsts.values()].filter((r) => r.target?.landing !== undefined);
    expect(made.length).toBeGreaterThan(3);
    expect(made.filter((r) => !(r.target?.landing ?? []).includes(r.target?.index ?? -1)).map((r) => r.t)).toEqual([]);
    // Round 22 (the check-targets report point 1): each record carries the replay's own target and the replay count;
    // 7b54 took the third replay, and none of its hits disagree now (`zmdlogs hits --targets`).
    expect(records.filter((r) => r.target).every((r) => r.target?.replay !== undefined && r.target?.replays === 3)).toBe(true);
    expect(targetDisagreements(records)).toEqual([]);
    const off = { ...(records.find((r) => r.target) as (typeof records)[number]) };
    const moved = { ...off, target: { ...(off.target as NonNullable<(typeof off)["target"]>), replay: (off.target?.index ?? 0) + 1 } };
    expect(targetDisagreements([moved])).toHaveLength(1);
    expect(formatRecord(moved, false)).toMatch(new RegExp(`T${off.target?.index} ≠ replay T${(off.target?.index ?? 0) + 1}`));
  });
});

// A freeze in a fight read per target (clock.ts rampRunsOn, statusesRunOn; the backlog after round 21's accuracy
// list): its ramp and statuses run on on every target it held, and a target it didn't hold is left as it was. The fights
// read per target have three (6339 4.53 s, 7b54 3.40, 29.50 s: `zmdlogs statuses --controls`), none with an Arts
// reaction status on any target, so the states are synthetic.
describe("a freeze's run-on on every target (clock.ts rampRunsOn, statusesRunOn)", () => {
  const fx = fixture("6339");
  const team = fx.team.filter((b) => b.operator === CAMILLE);
  const ctx = createContext(data, { team, target: { enemy: fx.enemy.id, level: fx.enemy.level }, durationFrames: 900, rotation: [], options: { crit: "never" }, landingTargets: [] });
  const corrosion = (appliedAt: number): ActiveStatus => ({ status: "corrosion", level: 2, appliedAt, expiresAt: appliedAt + 450, operator: CAMILLE, artsIntensity: 0 });
  const enemy = (appliedAt: number): EnemyStatus => ({ ...NO_STATUS, statuses: [corrosion(appliedAt)] });
  // Target 0 current, target 1 waiting, each with a Corrosion; a 45-frame freeze at frame 100.
  const st: TimelineState = { ...init(ctx), enemy: enemy(30), targets: { current: 0, others: { 1: enemy(60) } } };
  const ramp = (s: TimelineState, t: number) => targetEnemy(s, t).statuses[0] as ActiveStatus;

  it("held on every target (shiftEnemy with others): each target's ramp and statuses as they were", () => {
    const frozen = shiftEnemy(st, 100, 45);
    expect(ramp(frozen, 1).appliedAt).toBe(60 + 45);
    const runs = rampRunsOn(st, frozen);
    for (const t of [0, 1]) {
      expect(ramp(runs, t).appliedAt).toBe(ramp(st, t).appliedAt);
      expect(ramp(runs, t).expiresAt).toBe(ramp(st, t).expiresAt + 45);
    }
    const statuses = statusesRunOn(st, frozen);
    for (const t of [0, 1]) expect(targetEnemy(statuses, t).statuses).toEqual(targetEnemy(st, t).statuses);
  });

  it("held on the current target only (a freeze's own hold): the other target unchanged by the run-on", () => {
    const frozen = shiftEnemy(st, 100, 45, false);
    expect(targetEnemy(rampRunsOn(st, frozen), 1)).toEqual(targetEnemy(st, 1));
    expect(ramp(rampRunsOn(st, frozen), 0).appliedAt).toBe(30);
    expect(targetEnemy(statusesRunOn(st, frozen), 1)).toEqual(targetEnemy(st, 1));
    expect(targetEnemy(statusesRunOn(st, frozen), 0).statuses).toEqual(st.enemy.statuses);
  });
});

// Round 21 (the target-statuses report point 1): a stack's arrival, from the replay's states.
describe("`zmdlogs statuses --inflictions` (6339)", () => {
  it("prints each target's infliction change at a frame of kit landings, with them", () => {
    const text = statusesView(data, fixture("6339"), { from: 19000, to: 21000, inflictions: true });
    expect(text).toMatch(/19\.70 {2}T3 {2}infliction none → fire×1 {2}\(landings: Camille normal_skill /);
    expect(text).toMatch(/20\.37 {2}T3 {2}infliction fire×1 → none/);
  });
});

// Round 56 (the round-55-typhoeus-team report point 4): which of a landing's phases read only its first target, pinned
// on one two-target landing whose second target alone holds the Nature infliction the hit consumes (docs/design/timeline.md
// "A landing on several targets: what each phase reads"). Round 55's 9c6e 53.98 s came down to the gains reading only
// the first target's consumption (gainsOnOthers since); a phase that moves from "first" to "each" here is a verdict
// move: measure it.
describe("a landing on two targets, the second alone consuming: which phases see it (landing.ts landHit)", () => {
  const fx = fixture("6339");
  const team = fx.team.filter((b) => b.operator === CAMILLE);
  const raw = data.kits.operators[CAMILLE] as OperatorKit;
  const skill = raw.skills.find((k) => k.skillId === SKILL) as KitSkill;
  const own = skill.hits[0] as KitHit;
  const consumes = { consumedAtLeast: 1 };
  const probe: KitHit = { ...own, applies: [{ kind: "consumeInfliction", elements: ["natural"] }], gains: [{ stack: "p_gain", if: consumes, amount: 1 }], buffs: [{ buff: "p_buff", if: consumes }], sp: { consumed: true }, energy: { consumed: true }, poise: undefined as never };
  const kitData = withOperatorKit(data, CAMILLE, {
    skills: raw.skills.map((k) => (k.skillId === SKILL ? { ...k, hits: [probe] } : k)),
    stacks: ["p_gain", "p_consumed", "p_hit"].map((id) => ({ id, label: id, max: 9 })),
    buffs: [{ id: "p_buff", label: "p_buff", target: "self", duration: 30, modifiers: [] }],
    triggers: [
      { id: "p_consumed", on: { event: "inflictionConsumed" }, by: "self", do: [{ kind: "gain", gains: [{ stack: "p_consumed", amount: 1 }] }] },
      // A trigger on the hit itself, its `if` on the enemy (the second target alone is Vulnerable).
      { id: "p_hit", on: { event: "hit", skills: [SKILL] }, by: "self", if: { enemyVulnerable: 1 }, do: [{ kind: "gain", gains: [{ stack: "p_hit", amount: 1 }] }] },
    ],
  });
  const event = own.events[0] as string;
  const base: TimelineScenario = { team, target: { enemy: fx.enemy.id, level: fx.enemy.level }, durationFrames: 900, rotation: [], options: { crit: "never" } };
  const nature: EnemyStatus = { ...NO_STATUS, infliction: { element: "natural", stacks: 2, expiresAt: 900 }, vulnerable: { stacks: 1, expiresAt: 900 } };
  const land = (targets: readonly number[], first: EnemyStatus, second: EnemyStatus) => {
    const plain = createContext(kitData, base);
    const at = advance(plain, replayCast(plain, init(plain), CAMILLE, SKILL, 0), 60).hits.find((h) => h.operator === CAMILLE)?.frame as number;
    const ctx = createContext(kitData, { ...base, landingTargets: [{ operator: CAMILLE, event, frame: at, targets }] });
    const st0 = replayCast(ctx, init(ctx), CAMILLE, SKILL, 0);
    const st = advance(ctx, { ...st0, enemy: first, targets: { current: 0, others: { 1: second } } }, at + 1);
    const stacks = st.stacks[CAMILLE] ?? {};
    return {
      gain: stacks.p_gain ?? 0, consumedTrigger: stacks.p_consumed ?? 0, hitTrigger: stacks.p_hit ?? 0,
      buff: st.buffs.some((b) => b.id === "p_buff"), sp: (st.spGained?.[CAMILLE] ?? {})[`hit ${SKILL} ${own.id}`] ?? 0, energy: st.energy[CAMILLE] ?? 0,
      secondLeft: targetEnemy(st, 1).infliction?.stacks ?? 0,
    };
  };
  // The cast's own energy (its skill's) beside the hit's: the hit's part is what a consumption adds.
  const none = land([0, 1], NO_STATUS, NO_STATUS);
  const onFirst = land([0, 1], nature, NO_STATUS);
  const onSecond = land([0, 1], NO_STATUS, nature);

  it("the first target consuming: every phase sees it (the control)", () => {
    expect(none).toMatchObject({ gain: 0, consumedTrigger: 0, hitTrigger: 0, buff: false, sp: 0 });
    expect(onFirst).toMatchObject({ gain: 1, consumedTrigger: 1, hitTrigger: 1, buff: true });
    expect(onFirst.sp).toBeGreaterThan(0);
    expect(onFirst.energy).toBeGreaterThan(none.energy);
  });

  it("the second target alone consuming: its applications run there, the gains and the inflictionConsumed trigger see it; the hit's buffs, SP, energy and a hit trigger's `if` on the enemy read the first target", () => {
    expect(onSecond.secondLeft).toBe(0);
    expect(onSecond).toMatchObject({ gain: 1, consumedTrigger: 1, hitTrigger: 0, buff: false, sp: 0, energy: none.energy });
  });
});
