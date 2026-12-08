// The enemy's statuses per target in a replay of several targets under one enemy id (replay assumption
// target-statuses `per-target`; engine TimelineScenario.landingTargets, timeline/targets.ts; packages/logs
// logcheck.ts logBuffReplay's second pass, enginecheck.ts replayTargets; docs/design/data.md "Statuses per target"):
// a landing lands on its target, a landing logged on several applies what it inflicts on each, a death ends its own
// target's statuses, and the views read the replay's record (DEATH lines, `zmdlogs statuses`). 9c6e's second replay is
// tests/target-statuses-9c6e.test.ts, the check's targets against the landings' tests/slow/target-statuses-assignment.test.ts
// (round 58: the file ran about 51 s).
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { advance, createContext, effectiveKit, init, NO_STATUS, replayCast, targetDies, targetEnemy, type ActiveStatus, type EnemyStatus, type KitHit, type KitSkill, type OperatorKit, type TimelineScenario, type TimelineState, landedHits } from "@efsim/engine";
import { rampRunsOn, shiftEnemy, statusesRunOn } from "../packages/engine/src/timeline/clock.ts";
import { deathDecisions, logBuffReplay, statusesView } from "@efsim/logs";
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
  const landing = landedHits(one).find((h) => h.operator === CAMILLE)?.frame as number;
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
    expect(landedHits(st).find((h) => h.frame === landing && h.operator === CAMILLE)?.target).toBe(1);
  });

  it("a landing logged on two targets inflicts both; its LandedHit records the other's statuses before", () => {
    const { st } = run([0, 1]);
    expect(st.targets?.current).toBe(0);
    expect(heat(st, 0)).toBeGreaterThan(0);
    expect(heat(st, 1)).toBe(heat(st, 0));
    const l = landedHits(st).find((h) => h.frame === landing && h.operator === CAMILLE);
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
    const at = landedHits(advance(plain, replayCast(plain, init(plain), CAMILLE, SKILL, 0), 60)).find((h) => h.operator === CAMILLE)?.frame as number;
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
