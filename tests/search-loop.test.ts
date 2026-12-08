// Opener and loop (searchLoop, efsim search --loop; owner, 2026-11-14): rounds from a cast of the slowest ultimate to
// its next, each the best closing plan from where the last ended or the last one replayed exactly, until one plays
// `repeats` more times; the whole replays with simulate.
//
// Round 65 (the suites' time): the checks of the two whole searches (opener and loop, and --sync's rounds) moved to
// tests/slow/search-loop-cli.test.ts and search-loop-cli-sync.test.ts, which read the same searchLoop for the CLI's
// text: each search was a top-level call here of over a minute. Here: the closing rounds' hooks and the leads.
import { describe, expect, it } from "vitest";
import { FPS, SP, STACK_MISMATCH, advance, closingScore, createContext, init, apply, leadUltimates, searchLoop, searchRotation, ultimatesUnready, type RotationAction, landedHits } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { readScenario } from "../packages/cli/src/simulate.ts";

const data = loadGameData();
// Under the data's Stagger length and the buff rule before 2026-11-18 (engine assumptions stagger-recovery=none,
// buff-in-stop=runs): with the 2 s Stagger recovery (test 110) or Twilight held by her own stop (tests 18, 21),
// Laevatain alone settles into no exact loop within 12 rounds at beam 6; these tests are about the loop machinery. The
// same since round 47 for a combo trigger during the cooldown (combo-window-cooldown `trigger`: a window kept from
// inside the cooldown reaches into the next round at another offset): the engine's reading before it, `shut`.
const { rotation: _r, ...plain } = readScenario(new URL("../examples/laevatain-solo.scenario.json", import.meta.url).pathname);
const open = { ...plain, options: { ...plain.options, assume: { "stagger-recovery": "none", "buff-in-stop": "runs", "combo-window-cooldown": "shut" } } };
const options = { beamWidth: 6, plays: 5 };
const LAEV = "chr_0016_laevat";
const ULT = "chr_0016_laevat_ultimate_skill";

describe("closing rounds", () => {
  it("SearchHooks.stopAt ends a rotation at the chosen step and returns it with its state", () => {
    const s = { ...open, durationFrames: 20 * FPS };
    const r = searchRotation(data, s, { beamWidth: 3, runs: 0 }, { stopAt: (a) => a.skill === ULT });
    expect(r.stops?.length).toBeGreaterThan(0);
    for (const x of r.stops ?? []) {
      expect(x.rotation.at(-1)?.skill).toBe(ULT);
      expect(x.rotation.slice(0, -1).some((a) => a.skill === ULT)).toBe(false);
      expect(x.state.frame).toBe(x.rotation.at(-1)?.at);
    }
    // Without the hook: no stops.
    expect(searchRotation(data, s, { beamWidth: 3, runs: 0 }).stops).toBeUndefined();
  });

  it("closingScore charges what a round takes from the SP and energy it found as the time regeneration needs (the longest)", () => {
    const s = { ...open, durationFrames: 30 * FPS };
    const ctx = createContext(data, { ...s, rotation: [] });
    const from = init(ctx);
    const rotation: RotationAction[] = [{ operator: LAEV, skill: "chr_0016_laevat_normal_skill" }];
    const end = rotation.reduce((st, a) => apply(ctx, st, a), from);
    const later = { ...end, frame: end.frame + 60 };
    const damage = landedHits(later).filter((h) => h.frame >= 0 && h.frame < later.frame).reduce((a, h) => a + h.exact, 0);
    const spent = from.sp - later.sp;
    expect(spent).toBeGreaterThan(0);
    // Her battle skill gains energy: only the SP is charged.
    expect(closingScore({ [LAEV]: 5 }, from, later, 0)).toBeCloseTo(damage / (later.frame / FPS + spent / SP.perSecond), 6);
    // Starting with 200 more energy than it ends with, at 5 a second: 40 s, longer than the SP's.
    const richer = { ...from, energy: { [LAEV]: (later.energy[LAEV] ?? 0) + 200 } };
    expect(closingScore({ [LAEV]: 5 }, richer, later, 0)).toBeCloseTo(damage / (later.frame / FPS + 40), 6);
    // Stacks left different: × STACK_MISMATCH.
    const stacked = { ...later, stacks: { [LAEV]: { melting_flame: 3 } } };
    expect(closingScore({}, from, stacked, 0)).toBeCloseTo(STACK_MISMATCH * closingScore({}, from, later, 0), 6);
  });

  it("refuses a fight with random outcomes", () => {
    expect(() => searchLoop(data, { ...open, options: { ...open.options, crit: "rolled" } }, options)).toThrow(/random outcomes/);
    expect(() => searchLoop(data, { ...open, options: { ...open.options, crit: "rolled" } }, { ...options, sync: true })).toThrow(/random outcomes/);
  });

  it("SearchHooks.stopAt sees the state after the step and the rotation; SearchHooks.allow keeps refused actions out", () => {
    const s = { ...open, durationFrames: 20 * FPS };
    const seen: { step: RotationAction; frame: number; last?: RotationAction }[] = [];
    const r = searchRotation(data, s, { beamWidth: 3, runs: 0 }, {
      stopAt: (step, state, rotation) => {
        seen.push({ step, frame: state.frame, ...(rotation.at(-1) ? { last: rotation.at(-1) as RotationAction } : {}) });
        return false;
      },
      allow: (a) => a.skill !== ULT,
    });
    expect(seen.length).toBeGreaterThan(0);
    for (const x of seen) {
      expect(x.frame).toBe(x.step.at);
      expect(x.last).toEqual(x.step);
    }
    expect(r.rotation.some((a) => a.skill === ULT)).toBe(false);
    expect(seen.some((x) => x.step.skill === ULT)).toBe(false);
  });

  it("SearchHooks.hitsFrom leaves the prefix's earlier hits out of the states, not the choices", () => {
    const s = { ...open, durationFrames: 25 * FPS };
    const prefix = searchRotation(data, { ...s, durationFrames: 8 * FPS }, { beamWidth: 3, runs: 0 }).rotation;
    const from = prefix.at(-1)?.at as number;
    const hooks = { prefix, stopAt: (a: RotationAction) => a.skill === "chr_0016_laevat_combo_skill" };
    const all = searchRotation(data, s, { beamWidth: 3, runs: 0 }, hooks);
    const cut = searchRotation(data, s, { beamWidth: 3, runs: 0 }, { ...hooks, hitsFrom: from });
    expect(cut.stops?.length).toBeGreaterThan(0);
    expect(cut.stops?.map((x) => x.rotation)).toEqual(all.stops?.map((x) => x.rotation));
    expect(cut.score).toBe(all.score);
    expect(cut.rotation).toEqual(all.rotation);
    for (const x of cut.stops ?? []) expect(landedHits(x.state).every((h) => h.frame >= from)).toBe(true);
    expect(all.stops?.some((x) => landedHits(x.state).some((h) => h.frame < from))).toBe(true);
  });
});

describe("synchronized burst rounds (--sync)", () => {
  const team = readScenario(new URL("../examples/estella-si-akekuri-arcane.scenario.json", import.meta.url).pathname);
  const zero = readScenario(new URL("../examples/estella-si-akekuri-arcane-zero.scenario.json", import.meta.url).pathname);
  const ARCANE = "chr_0032_lizhiyan";

  it("leads: each operator's ultimates castable from the fight's start (Arcane's array, not her sequence 2)", () => {
    const ctx = createContext(data, { ...team, rotation: [] });
    const leads = leadUltimates(ctx);
    expect([...leads.keys()]).toEqual(team.team.map((b) => b.operator));
    expect(leads.get(ARCANE)).toEqual([`${ARCANE}_ultimate_skill`]);
    // Full energy at the start: every ultimate is ready; from zero: not.
    expect(ultimatesUnready(ctx, leads, init(ctx))).toBeUndefined();
    const z = createContext(data, { ...zero, rotation: [] });
    expect(ultimatesUnready(z, leadUltimates(z), init(z))).toMatch(/chr_0019_karin_ultimate_skill needs 108 energy, 0\.0/);
    // Cast, Arcane's array is up: her ultimate isn't ready though her energy is refilled.
    const cast = apply(ctx, init(ctx), { operator: ARCANE, skill: `${ARCANE}_ultimate_skill`, at: 0 });
    const s = { ...cast, energy: { ...cast.energy, [ARCANE]: 1e6 } };
    expect(ultimatesUnready(ctx, leads, advance(ctx, s, 60))).toMatch(/isn't available|cooldown/);
  });

  // The synchronized search's rounds, loop and its text as printed (loopCommand): tests/slow/search-loop-cli-sync.test.ts.
});
