// `efsim search --loop` as the CLI prints it (loopCommand: 45–60 s each alone, 2026-11-16): moved here from
// tests/search-loop.test.ts, where they set the default suite's wall time and ran into its timeout under load. Here,
// that the text says what the search found. `npm run test:logs` runs them. The --sync one is in
// search-loop-cli-sync.test.ts, so the two (~2.5 min each) run in parallel.
//
// Round 65 (the suites' time): the search's own checks (opener and loop: its rounds, simulate's replay, the loop) moved
// here from tests/search-loop.test.ts, whose top-level searchLoop of the same scenario and options was most of that
// file's 145 s: both read one searchLoop now (the CLI's loopCommand makes its own).
import { describe, expect, it } from "vitest";
import { FPS, LOOP_MAX_FRAMES, searchLoop, simulate } from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { loopCommand, readScenario } from "../../packages/cli/src/simulate.ts";
import { withoutHitStops } from "../helpers/rotation.ts";

// Without her hit-stops (round 91): with them Laevatain alone settles into no exact loop within 12 rounds either.
const data = withoutHitStops(loadGameData());
// Under the data's Stagger length and the buff rule before 2026-11-18 (engine assumptions stagger-recovery=none,
// buff-in-stop=runs): with the 2 s Stagger recovery (test 110) or Twilight held by her own stop (tests 18, 21),
// Laevatain alone settles into no exact loop within 12 rounds at beam 6; these tests are about the loop machinery. The
// same since round 47 for a combo trigger during the cooldown (combo-window-cooldown `trigger`: a window kept from
// inside the cooldown reaches into the next round at another offset): the engine's reading before it, `shut`.
const read = readScenario(new URL("../../examples/laevatain-solo.scenario.json", import.meta.url).pathname);
const example = { ...read, options: { ...read.options, assume: { "stagger-recovery": "none", "buff-in-stop": "runs", "combo-window-cooldown": "shut" } } };
const { rotation: _r, ...open } = example;
const options = { beamWidth: 6, plays: 5 };
const LAEV = "chr_0016_laevat";
const ULT = "chr_0016_laevat_ultimate_skill";

describe("opener and loop", () => {
  // Opener and loop (searchLoop, efsim search --loop; owner, 2026-11-14): rounds from a cast of the slowest ultimate to
  // its next, each the best closing plan from where the last ended or the last one replayed exactly, until one plays
  // `repeats` more times; the whole replays with simulate. One search, made by the first test that reads it.
  let kept: ReturnType<typeof searchLoop> | undefined;
  const loop = () => (kept ??= searchLoop(data, open, options));

  it("cuts the fight at the slowest ultimate's casts, each round from one to the next", () => {
    const r = loop();
    expect(r.boundary).toEqual({ operator: LAEV, skill: ULT });
    expect(r.repetitions.length).toBeGreaterThanOrEqual(2);
    r.repetitions.forEach((c, i) => {
      expect(c.actions[0]).toEqual({ ...r.boundary, at: 0 });
      expect(c.frames).toBeGreaterThan(0);
      expect(c.frames).toBeLessThanOrEqual(LOOP_MAX_FRAMES);
      // The boundary ultimate only at the round's start; the next starts where this one ends.
      expect(c.actions.slice(1).some((a) => a.operator === r.boundary?.operator && a.skill === r.boundary?.skill)).toBe(false);
      expect(r.repetitions[i + 1]?.start ?? r.frames).toBe(c.start + c.frames);
      // A replayed round plays the round before it exactly.
      if (c.replayed) expect(c.actions).toEqual(r.repetitions[i - 1]?.actions);
    });
  });

  it("replays with simulate: opener and rounds, their total and each round's damage", () => {
    const r = loop();
    const sim = simulate(data, { ...open, durationFrames: r.frames, rotation: r.rotation });
    expect(sim.total).toBe(r.total);
    for (const c of r.repetitions) {
      expect(c.damage).toBe(sim.hits.filter((h) => h.frame >= c.start && h.frame < c.start + c.frames).reduce((a, h) => a + h.exact, 0));
    }
    // The rounds' actions are the rotation's last ones, in order (an action may share the next round's first frame).
    const played = r.repetitions.flatMap((c) => c.actions.map((a) => ({ ...a, at: (a.at as number) + c.start })));
    expect(r.rotation.slice(r.rotation.length - played.length)).toEqual(played);
    expect(r.rotation[r.rotation.length - played.length]?.at).toBe(r.repetitions[0]?.start);
    expect(r.dps).toBeCloseTo(r.total / (r.frames / FPS), 6);
  });

  it("finds a loop for Laevatain alone: one plan played 5 times exactly, after an opener", () => {
    // 2026-11-14, beam 6: the first rounds still spend the opener's SP (200 at the start) and change her Melting Flame
    // stacks; then a plan that leaves both as it found them repeats. Its plays' damage differs by the enemy's Stagger.
    const r = loop();
    const l = r.loop;
    expect(l, r.reason).toBeDefined();
    if (!l) return;
    expect(l.plays).toBe(5);
    expect(l.first + l.plays).toBe(r.repetitions.length);
    const plays = r.repetitions.slice(l.first);
    expect(plays.slice(1).every((c) => c.replayed)).toBe(true);
    for (const c of plays) {
      expect(c.actions).toEqual(l.actions);
      expect(c.frames).toBe(l.frames);
    }
    expect(l.openerFrames).toBe(plays[0]?.start);
    expect([...l.opener, ...plays.flatMap((c) => c.actions.map((a) => ({ ...a, at: (a.at as number) + c.start })))]).toEqual(r.rotation);
    expect(l.dps).toBeCloseTo(plays.reduce((a, c) => a + c.damage, 0) / ((l.frames * l.plays) / FPS), 6);
    expect(l.agrees).toBe(l.damageApart <= r.tolerance);
  });

  it("efsim search --loop prints the rounds, the loop and the total that simulate replays (the same again: deterministic)", () => {
    const r = loop();
    const text = loopCommand(data, example, { beam: 6, loops: 5 });
    expect(text).toMatch(/Each round runs from Laevatain's ultimate/);
    expect(text).toMatch(/Loop: rounds \d+–\d+ play the same actions at the same times/);
    expect(text).toContain(`Opener and 5 plays of the loop: ${Math.round(r.total).toLocaleString("en-US")} damage in ${(r.frames / FPS).toFixed(1)} s`);
  });
});
