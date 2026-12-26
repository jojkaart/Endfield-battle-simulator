// `efsim search --loop --sync` as the CLI prints it (the plain loop: search-loop-cli.test.ts; apart so they run in
// parallel) (loopCommand: 45–60 s each alone, 2026-11-16): moved here from tests/search-loop.test.ts, where they set
// the default suite's wall time and ran into its timeout under load. Here, that the text says what the search found.
// `npm run test:logs` runs them.
//
// Round 65 (the suites' time): the synchronized search's own checks (its rounds, simulate's replay and the energy
// lost, the loop) moved here from tests/search-loop.test.ts, whose top-level searchLoop of the same scenario and
// options was the larger part of that file's 145 s: both read one searchLoop now (the CLI's loopCommand makes its own).
// The leads' test, which needs no search, stayed there.
import { describe, expect, it } from "vitest";
import { FPS, LOOP_MAX_FRAMES, apply, createContext, energyLostIn, init, leadUltimates, searchLoop, simulate, ultimatesUnready, type KitHit } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { loopCommand, readScenario } from "../../packages/cli/src/simulate.ts";
import { withoutHitStops } from "../helpers/rotation.ts";

// Without her hit-stops (round 91): with them Laevatain alone settles into no exact loop within 12 rounds either.
const still = withoutHitStops(loadGameData());
// Nor with her attack 4's projectiles in flight (round 129: no loop at beams 4 to 12), or lost to a cut before they
// leave (round 134): as before both, on their launch frames and kept by every cut (launch 0).
const atLaunch = (hit: KitHit): KitHit => (hit.launch == null ? hit : { ...hit, frames: [hit.launch].flat(), launch: 0 });
const operators = Object.fromEntries(Object.entries(still.kits.operators).map(([id, kit]) =>
  [id, id === "chr_0016_laevat" ? { ...kit, skills: kit.skills.map((s) => (s.skillId === "chr_0016_laevat_attack4" ? { ...s, hits: s.hits.map(atLaunch) } : s)) } : kit]));
const data = { ...still, kits: { ...still.kits, operators } };
// Under the data's Stagger length and the buff rule before 2026-11-18 (engine assumptions stagger-recovery=none,
// buff-in-stop=runs): with the 2 s Stagger recovery (test 110) or Twilight held by her own stop (tests 18, 21),
// Laevatain alone settles into no exact loop within 12 rounds at beam 6; these tests are about the loop machinery.
const read = readScenario(new URL("../../examples/laevatain-solo.scenario.json", import.meta.url).pathname);

const example = { ...read, options: { ...read.options, assume: { "stagger-recovery": "none", "buff-in-stop": "runs" } } };
const { rotation: _r, ...open } = example;
const options = { beamWidth: 6, plays: 5 };
const LAEV = "chr_0016_laevat";
const ULT = "chr_0016_laevat_ultimate_skill";

describe("synchronized burst rounds (--sync)", () => {
  // One search, made by the first test that reads it.
  let kept: ReturnType<typeof searchLoop> | undefined;
  const loop = () => (kept ??= searchLoop(data, open, { ...options, sync: true }));

  it("cuts the fight at moments every ultimate is ready: each round casts every lead ultimate once and ends with all ready", () => {
    const r = loop();
    expect(r.boundary).toBeUndefined();
    expect(r.ultimates).toEqual([{ operator: LAEV, skills: [ULT], bar: expect.any(Number) }]);
    // Full energy at the start: no opener search.
    expect(r.opener).toBeUndefined();
    expect(r.repetitions[0]?.start).toBe(0);
    const ctx = createContext(data, { ...open, durationFrames: r.frames, rotation: [] });
    const leads = leadUltimates(ctx);
    // The rotation: the opener's actions (none here), then each round's.
    const played = r.repetitions.flatMap((c) => c.actions.map((a) => ({ ...a, at: (a.at as number) + c.start })));
    expect(r.rotation.slice(r.rotation.length - played.length)).toEqual(played);
    let s = r.rotation.slice(0, r.rotation.length - played.length).reduce((st, a) => apply(ctx, st, a), init(ctx));
    r.repetitions.forEach((c, k) => {
      expect(c.actions.filter((a) => a.skill === ULT)).toHaveLength(1);
      expect(c.frames).toBeLessThanOrEqual(LOOP_MAX_FRAMES);
      expect(c.actions.at(-1)?.at).toBe(c.frames);
      expect(r.repetitions[k + 1]?.start ?? r.frames).toBe(c.start + c.frames);
      // Every ultimate ready after the round's last step.
      s = c.actions.reduce((st, a) => apply(ctx, st, { ...a, at: (a.at as number) + c.start }), s);
      expect(s.frame).toBe(c.start + c.frames);
      expect(ultimatesUnready(ctx, leads, s)).toBeUndefined();
    });
  });

  it("replays with simulate; the energy lost to full bars is the overflow between the rounds' starts", () => {
    const r = loop();
    const sim = simulate(data, { ...open, durationFrames: r.frames, rotation: r.rotation });
    expect(sim.total).toBe(r.total);
    for (const c of r.repetitions) expect(c.damage).toBe(sim.hits.filter((h) => h.frame >= c.start && h.frame < c.start + c.frames).reduce((a, h) => a + h.exact, 0));
    const lost = energyLostIn(data, open, r.rotation, [...r.repetitions.map((c) => c.start), r.frames]);
    expect(r.repetitions.map((c) => c.energyLost)).toEqual(lost);
    // Held: lost while her ultimate was ready (a part of all that's lost); here most of it, at the round's start before she casts it.
    for (const c of r.repetitions) for (const [op, held] of Object.entries(c.energyLost.held)) expect(held).toBeLessThanOrEqual((c.energyLost.lost[op] ?? 0) + 1e-9);
    expect(r.repetitions.some((c) => (c.energyLost.held[LAEV] ?? 0) > 0)).toBe(true);
  });

  it("finds a loop for Laevatain alone, every play the same actions and the same energy lost", () => {
    // 2026-11-14, beam 6: round 1 spends the start's SP; round 2's plan replays 3 more times (53.3 s, 31,247 DPS).
    const r = loop();
    const l = r.loop;
    expect(l, r.reason).toBeDefined();
    if (!l) return;
    expect(l.plays).toBe(5);
    const plays = r.repetitions.slice(l.first);
    for (const c of plays) {
      expect(c.actions).toEqual(l.actions);
      for (const part of ["lost", "held"] as const) {
        expect(Object.keys(c.energyLost[part])).toEqual(Object.keys(plays[0]?.energyLost[part] ?? {}));
        for (const [op, v] of Object.entries(c.energyLost[part])) expect(v).toBeCloseTo(plays[0]?.energyLost[part][op] ?? 0, 6);
      }
    }
    expect(l.energyLost.held[LAEV]).toBeCloseTo(plays[0]?.energyLost.held[LAEV] ?? 0, 6);
    expect([...l.opener, ...plays.flatMap((c) => c.actions.map((a) => ({ ...a, at: (a.at as number) + c.start })))]).toEqual(r.rotation);
  });

  it("efsim search --loop --sync says how rounds are cut and what holding cost", () => {
    const r = loop();
    const text = loopCommand(data, example, { beam: 6, loops: 5, sync: true });
    expect(text).toMatch(/Each round runs from a moment every ultimate is ready \(Laevatain\)/);
    expect(text).toMatch(/Ultimate energy lost at full bars while held, a play \(\+ lost otherwise to full bars\): Laevatain \d+/);
    expect(text).toContain(`${Math.round(r.total).toLocaleString("en-US")} damage in ${(r.frames / FPS).toFixed(1)} s`);
  });
});
