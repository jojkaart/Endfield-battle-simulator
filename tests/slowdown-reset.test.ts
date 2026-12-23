// A reset (SkillTiming.resets: a global dilation back to scale 1, Arcane's combo at its frame 9) ends the running
// slow-downs of its priority, its own too (engine assumption combo-reset), and a freeze holds Corrosion's end but not
// its ramp (freeze-ramp). timeline/clock.ts cutAtResets, resetSlowdowns, rampRunsOn.
import { describe, expect, it } from "vitest";
import { loadGameData, readSkillFile } from "@efsim/data";
import { rampElapsed, type SkillTiming, type TimelineContext, type TimelineState } from "@efsim/engine";
import { cutAtResets, rampRunsOn, shiftEnemy, slowDown, statusesRunOn } from "../packages/engine/src/timeline/clock.ts";

const data = loadGameData();
const COMBO = -593023102;
const timingOf = (id: string) => data.skills[id]?.timing as SkillTiming;
const SI = "chr_0036_jsspsi_combo_skill";
const ARCANE = "chr_0032_lizhiyan_combo_skill";

const ctxWith = (assume: Record<string, string> = {}) => ({ scenario: { options: { assume }, team: [{ operator: "si" }, { operator: "arc" }] } }) as unknown as TimelineContext;
const corrosion = { status: "corrosion", level: 1, appliedAt: 0, expiresAt: 900, operator: "arc", artsIntensity: 0 };
const state = (): TimelineState =>
  ({
    frame: 0, link: [], casts: [], scheduled: [], slowdowns: [], enemyFrozenUntil: 0, enemyFrozenBy: {}, energyBlockedUntil: {}, comboWindow: {}, stagger: { until: null }, acting: {}, chainNext: {}, readyAt: {}, triggerState: {},
    buffs: [{ id: "x", owner: "si", target: "team", appliedAt: 0, expiresAt: 300 }],
    enemy: { vulnerable: null, physical: [], controls: [], infliction: null, statuses: [corrosion] },
  }) as unknown as TimelineState;
const expiry = (st: TimelineState) => st.buffs[0]?.expiresAt;

describe("a slow-down's identity", () => {
  it("carries its dilation's index in the skill file, so two at one frame are told apart (Rossi's combo_3)", () => {
    const rossi = timingOf("chr_0028_wulfa_combo_3_skill").slowdowns.filter((d) => d.from === 0);
    expect(rossi.length).toBe(2);
    expect(new Set(rossi.map((d) => d.n)).size).toBe(2);
    const file = readSkillFile("chr_0028_wulfa_combo_3_skill");
    for (const d of rossi) expect(file?.dilations.find((x) => x.n === d.n)).toMatchObject({ frame: 0, compiled: "slow-down" });
  });
});

describe("resets", () => {
  it("the data: Arcane's combo resets the combo priority at its frame 9, its own 18-frame slow-down among them", () => {
    const t = timingOf(ARCANE);
    expect(t.resets).toEqual([{ at: 9, priority: COMBO }]);
    expect(t.slowdowns).toEqual([expect.objectContaining({ from: 0, priority: COMBO })]);
    expect(t.slowdowns[0]?.scales.length).toBe(18);
  });

  it("cutAtResets ends the slow-downs of the reset's priority running at its frame, not others", () => {
    const stops = [
      { start: 0, scales: Array(24).fill(0.01), priority: COMBO },
      { start: 5, scales: Array(10).fill(0), priority: 7 },
      { start: 20, scales: Array(10).fill(0.01), priority: COMBO },
    ];
    const cut = cutAtResets(stops, [{ frame: 12, priority: COMBO }]);
    expect(cut.map((s) => s.scales.length)).toEqual([12, 10, 10]);
  });

  it("Arcane's combo pressed in Si's slow-down ends both at its frame 9: the world is held those frames only", () => {
    const ctx = ctxWith();
    const si = slowDown(ctx, state(), "si", timingOf(SI), 0);
    // Si's alone: its 24 frames hold the world 15.8 frames.
    expect(expiry(si)).toBe(316);
    const both = slowDown(ctx, si, "arc", timingOf(ARCANE), 3);
    // To frame 12 at 0.01 (12 × 0.99), then nothing: the 4 frames Si's would still have taken come back.
    expect(expiry(both)).toBe(312);
    expect(both.slowdowns.map((s) => [s.start, s.scales.length])).toEqual([
      [0, 12],
      [3, 9],
    ]);
    // Corrosion's ramp runs on from frame 12, as the world's clock does.
    const c = both.enemy.statuses[0] as typeof corrosion;
    expect(rampElapsed(c, 40) - rampElapsed(c, 30)).toBe(10);
    expect(40 - rampElapsed(c, 40)).toBe(12);
    // Without the reset: Si's whole slow-down, and Arcane's where it runs lower.
    const none = slowDown(ctxWith({ "combo-reset": "none" }), slowDown(ctxWith({ "combo-reset": "none" }), state(), "si", timingOf(SI), 0), "arc", timingOf(ARCANE), 3);
    expect(expiry(none)).toBe(316);
    expect(none.slowdowns.map((s) => s.scales.length)).toEqual([24, 18]);
  });

  it("a reset gives time back only to what the slow-down held: not to a skill pressed inside it, nor to an operator it spared", () => {
    const ctx = { scenario: { options: { assume: {} }, team: ["si", "arc", "own", "kay"].map((operator) => ({ operator })) } } as unknown as TimelineContext;
    const hit = (operator: string, index: number, frame: number) => ({ kind: "hit", clock: { operator }, cast: { operator, index }, operator, hitId: `${operator}${index}`, frame });
    const acting = (cast: number, frame: number) => ({ skill: "x", frame, cast });
    const add = (st: TimelineState, items: readonly unknown[], operator: string, cast: number, frame: number): TimelineState =>
      ({ ...st, casts: Array.from({ length: cast + 1 }, () => ({})), scheduled: [...st.scheduled, ...items], acting: { ...st.acting, [operator]: acting(cast, frame) } }) as unknown as TimelineState;
    const frames = (st: TimelineState) => Object.fromEntries(st.scheduled.map((x) => [(x as unknown as { hitId: string }).hitId, x.frame]));
    // Casts: 0 Kay's and 1 "own"'s combo under way, 2 Si's combo at frame 0; then, inside it, 3 Kay's next skill and 4 Arcane's combo at frame 3.
    let st = add(state(), [hit("kay", 0, 40)], "kay", 0, -10);
    st = slowDown(ctx, add(st, [hit("own", 1, 40)], "own", 1, -5), "own", { ...timingOf(SI), resets: [], slowdowns: [{ from: 0, scales: new Array<number>(8).fill(0.01), priority: COMBO }] } as unknown as SkillTiming, -5, "combo");
    st = slowDown(ctx, add(st, [hit("si", 2, 40)], "si", 2, 0), "si", timingOf(SI), 0, "combo");
    const held = frames(st).kay0 as number;
    st = add(st, [hit("kay", 3, 30)], "kay", 3, 2);
    st = slowDown(ctx, add(st, [hit("arc", 4, 18)], "arc", 4, 3), "arc", timingOf(ARCANE), 3, "combo");
    const after = frames(st);
    // Kay's first skill gets back the 4 frames Si's slow-down would still have taken (Arcane's own holds it no more than Si's did).
    expect(after.kay0).toBe(held - 4);
    // Pressed inside: held by nothing that ended, so no sooner. Arcane's touch comes 15 frames after her press, as ever.
    expect(after.kay3).toBe(30);
    expect(after.arc4).toBe(18);
    expect(st.acting.arc?.frame).toBe(3);
    // Its own combo still ran as Si's began, so Si's never held it (combo-overlap), nor Arcane's, pressed 3 frames later while Si's ran.
    expect(after.own1).toBe(40);
    expect(st.acting.own?.frame).toBe(-5);
  });

  it("with nothing running, the next chain step goes with its operator's last cast: made inside the slow-down, it comes no sooner", () => {
    const ctx = { scenario: { options: { assume: {} }, team: ["si", "arc", "kay"].map((operator) => ({ operator })) } } as unknown as TimelineContext;
    const casts = (...operators: string[]) => operators.map((operator) => ({ operator, skill: "x", frame: 0 }));
    const step = (st: TimelineState, list: readonly unknown[], chain?: object): TimelineState => ({ ...st, casts: list, ...(chain ? { chainNext: { kay: chain } } : {}) }) as unknown as TimelineState;
    const chain = { skill: "attack2", from: 30, until: 60 };
    const arcane = (st: TimelineState) => slowDown(ctx, st, "arc", timingOf(ARCANE), 3, "combo").chainNext.kay;
    // Kay's cast before Si's combo: held by it, then given back the 4 frames it would still have taken.
    const held = slowDown(ctx, step(state(), casts("kay", "si"), chain), "si", timingOf(SI), 0, "combo");
    const from = held.chainNext.kay?.from as number;
    expect(from).toBeGreaterThan(30);
    expect(arcane(step(held, casts("kay", "si", "arc")))?.from).toBe(from - 4);
    // Her cast inside it.
    const inside = slowDown(ctx, step(state(), casts("si")), "si", timingOf(SI), 0, "combo");
    expect(arcane(step(inside, casts("si", "kay", "arc"), chain))).toEqual(chain);
  });

  it("a teammate's combo pressed inside Arcane's first 9 frames ends at her frame 9 too, and doesn't hold her (reaches)", () => {
    const ctx = ctxWith();
    const arc = slowDown(ctx, state(), "arc", timingOf(ARCANE), 0);
    expect(arc.resets).toEqual([{ frame: 9, priority: COMBO, by: "arc" }]);
    const both = slowDown(ctx, arc, "si", timingOf(SI), 6);
    // Si's 24 frames cut to 3: the world is held to frame 9 only (9 × 0.99), as with Arcane's alone.
    expect(both.slowdowns.map((s) => [s.start, s.scales.length])).toEqual([
      [0, 9],
      [6, 3],
    ]);
    expect(expiry(both)).toBe(309);
    // The log tools' lists cut it the same (withResets over cutAtResets).
    expect(cutAtResets([{ start: 6, scales: timingOf(SI).slowdowns[0]?.scales ?? [], priority: COMBO }], [{ frame: 9, priority: COMBO }])[0]?.scales.length).toBe(3);
    // Under `resets` (the engine before) Si's runs whole: the world is held 6 + Si's 15.8.
    const before = slowDown(ctxWith({ "combo-reset": "resets" }), slowDown(ctxWith({ "combo-reset": "resets" }), state(), "arc", timingOf(ARCANE), 0), "si", timingOf(SI), 6);
    expect(before.slowdowns.map((s) => s.scales.length)).toEqual([9, 24]);
    expect(expiry(before)).toBeGreaterThan(320);
  });

  it("a reset that has passed cuts nothing: a combo after Arcane's frame 9 runs whole", () => {
    const ctx = ctxWith();
    const later = slowDown(ctx, slowDown(ctx, state(), "arc", timingOf(ARCANE), 0), "si", timingOf(SI), 9);
    expect(later.slowdowns.map((s) => s.scales.length)).toEqual([24]);
    expect(later.resets).toEqual([]);
  });

  it("Arcane's combo alone holds the world 9 frames, not its 18", () => {
    expect(expiry(slowDown(ctxWith(), state(), "arc", timingOf(ARCANE), 0))).toBe(309);
    expect(expiry(slowDown(ctxWith({ "combo-reset": "none" }), state(), "arc", timingOf(ARCANE), 0))).toBe(312);
  });
});

describe("a freeze and Corrosion's ramp", () => {
  it("rampRunsOn keeps the ramp's progress through the freeze; its end is held", () => {
    const st = state();
    const frozen = shiftEnemy(st, 60, 45);
    const kept = rampRunsOn(st, frozen).enemy.statuses[0] as typeof corrosion;
    expect(kept.expiresAt).toBe(945);
    expect(rampElapsed(kept, 90)).toBe(90);
    // The enemy's clock held: the ramp stands still for the freeze.
    expect(rampElapsed(frozen.enemy.statuses[0] as typeof corrosion, 90)).toBe(60);
  });

  it("statusesRunOn (the default, freeze-ramp `statuses`) holds neither the ramp nor the end; the enemy's other timers stay held", () => {
    const st = state();
    const frozen = shiftEnemy(st, 60, 45);
    const kept = statusesRunOn(st, frozen);
    const c = kept.enemy.statuses[0] as typeof corrosion;
    expect(c.expiresAt).toBe(900);
    expect(rampElapsed(c, 90)).toBe(90);
    expect(kept.enemyFrozenUntil).toBe(frozen.enemyFrozenUntil);
  });
});
