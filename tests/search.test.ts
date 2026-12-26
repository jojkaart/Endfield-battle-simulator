// Rotation search: found rotations are legal (they replay through simulate) and beat a hand-written one;
// with random outcomes, candidates are ranked over several seeded battles and the result is a distribution.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  FPS,
  advance,
  apply,
  candidateActions,
  committedDamage,
  createContext,
  init,
  legalActions,
  memoised,
  randomOutcomes,
  resourcePrices,
  resourceValue,
  rotationSpread,
  searchBeams,
  searchRotation,
  simulate,
  simulateRuns,
  type Build,
  type Candidate,
  type TimelineContext,
  type TimelineScenario,
  type TimelineState,
} from "@efsim/engine";
import { loadGameData } from "@efsim/data";
import { formatSimulation, readScenario } from "../packages/cli/src/simulate.ts";
import { landedHits } from "@efsim/engine/core";

const data = loadGameData();
const example = readScenario(new URL("../examples/laevatain-solo.scenario.json", import.meta.url).pathname);
const { rotation: handWritten, ...open } = example;
const fx = JSON.parse(readFileSync(new URL("../fixtures/zmdlogs-40d9a3c1da37.json", import.meta.url), "utf8")) as { team: Build[] };
const duo = {
  team: fx.team.filter((b) => b.operator === "chr_0016_laevat" || b.operator === "chr_0013_aglina"),
  target: { enemy: "eny_0051_rodin", level: 90 },
  durationFrames: 20 * FPS,
  options: { crit: "expected" as const },
};

/** The choices at a state as the search judged them before its shortcut: every candidate in full, then the soonest, the controlled basics and the asides. */
function judgedInFull(ctx: TimelineContext, state: TimelineState): Candidate[] {
  const all = candidateActions(ctx, state);
  if (all.length === 0) return [];
  // The controlled operator's dive and the swaps are always choices and don't count for what's soonest (tests/batch4-dive.test.ts;
  // a swap nearly always can start at the state's frame: counted, it hid every skill that could start a few frames later).
  const aside = (c: Candidate) => c.action.skill === "swap" || (c.action.operator === state.controlled && c.action.skill === data.operators[c.action.operator]?.dive?.end);
  const soonest = Math.min(...all.filter((c) => !aside(c)).map((c) => c.frame));
  // The candidates' basic attacks are the controlled operator's next ones.
  const basic = (c: Candidate) => data.kits.operators[c.action.operator]?.skills.find((s) => s.skillId === c.action.skill)?.kind === "basic";
  return all.filter((c) => c.frame === soonest || (c.action.operator === state.controlled && basic(c)) || aside(c));
}

describe("rotation search", () => {
  const found = searchRotation(data, open, { beamWidth: 8 });

  it("finds a rotation that replays to the same result with simulate", () => {
    const replay = simulate(data, { ...open, rotation: found.rotation } as TimelineScenario);
    expect(replay.total).toBe(found.result.total);
    expect(found.rotation.every((a) => a.at !== undefined && a.at <= open.durationFrames)).toBe(true);
  });

  it("says when the expansion cap cut it short", () => {
    expect(found.capped).toBe(false);
    const cut = searchRotation(data, open, { beamWidth: 8, maxExpansions: 20 });
    expect(cut.capped).toBe(true);
    expect(cut.expanded).toBeGreaterThanOrEqual(20);
    // Counted: what the beam compared, merged as equivalent, and cut.
    expect(found.counts.compared).toBeGreaterThan(found.counts.merged + found.counts.pruned);
  });

  it("is deterministic", () => {
    expect(searchRotation(data, open, { beamWidth: 8 }).result.total).toBe(found.result.total);
  });

  it("beats the hand-written example rotation over the same fight", () => {
    const hand = simulate(data, { ...open, rotation: handWritten });
    expect(found.result.total).toBeGreaterThan(hand.total);
  });

  it("without random outcomes: one battle, no distribution, and the totals the search found before seeds and its speed-ups", () => {
    expect(found.random).toEqual([]);
    expect(found.seeds).toEqual([1]);
    expect(found.spread).toBeUndefined();
    // Pinned 2026-10-20 from the search before seeded battles, memoAdvance and startsNow (a kit change may move them);
    // re-pinned after batch 3's S1 / D1 (MarkCanInterrupt, IfElse jumps), which free Laevatain sooner: 1,079,511.708 → 1,176,753.682, 530 → 529 states; then after batch 4's Link correction (a combo
    // gives no Link by itself): 1,070,547.094, 538 states; then with dives among the choices (batch-1 S10): 1,161,308.759,
    // 524 states (the found rotation has no dive; the dive children changed which states the beam kept); 523 states
    // since the key leaves out deadlines already past (2026-10-25: one more merge, same rotation and total). 2026-11-12, SP
    // regen through time stops and a 0.5 s pause: 1,148,635.809, 527 states. The rotation found before is still legal
    // and still totals 1,161,308.759; with SP sooner the width-8 beam keeps other states and misses it.
    // 2026-11-13 (proposal, the owner to confirm): Laevatain's battle skill by the game-1.6 data (in-game test 20):
    // 1,118,447.887, 513 states. Since 2026-11-14 that's the ranking by damage so far alone (valueWeight 0, bit for
    // bit); the default ranking adds the resources' worth (resourceValue) and its beam of 8 keeps other states here:
    // 1,113,946.019, 510 states (−0.4%; wider beams: docs/design/search.md "How the beam ranks").
    // 2026-11-18, buffs created inside a running stop are held (engine assumption buff-in-stop): her Twilight lasts 2 s
    // longer after her own ultimate's stop: 1,258,965.998 (+12.6%). 2026-12-05 (round 47), a combo trigger during the
    // cooldown opens the window (engine assumption combo-window-cooldown `trigger`): 1,278,921.123 (+1.6%), 531 → 523
    // states; the default ranking's rotation is unchanged. 2026-12-22 (round 91), her own hit-stops hold her: both
    // rankings find 1,066,156.274 (−17% and −12%; without the stops both old totals, to the bit). 2026-12-22 (round 97),
    // such a trigger is lost (combo-window-cooldown `shut`): the same total, fewer states. 2026-12-25 (round 129),
    // Laevatain's attack 4 flies 3 frames: the ranking by damage alone finds 1,034,901.318 with its beam of 8 (the
    // rotation it had still totals 1,066,156.274, which the default ranking finds), 499 and 507 states.
    const unvalued = searchRotation(data, open, { beamWidth: 8, valueWeight: 0 });
    expect(unvalued.result.total).toBeCloseTo(1034901.318, 3);
    expect(unvalued.expanded).toBe(499);
    expect(found.result.total).toBeCloseTo(1066156.274, 3); // 2026-11-18 (buff-in-stop): 1,113,946.019 → 1,218,069.057
    expect(found.expanded).toBe(507);
  });

  it("works for a team: casts of both operators interleave, all legal; no swaps unless asked for", () => {
    const r = searchRotation(data, duo, { beamWidth: 6 });
    expect(new Set(r.rotation.map((a) => a.operator)).size).toBe(2);
    expect(r.rotation.some((a) => a.skill === "swap")).toBe(false);
    expect(simulate(data, { ...duo, rotation: r.rotation }).total).toBe(r.result.total);
    // Pinned as above.
    expect(r.result.total).toBeCloseTo(DUO_NO_SWAPS_TOTAL, 3);
    const swapping = searchRotation(data, duo, { beamWidth: 6, swaps: true });
    expect(simulate(data, { ...duo, rotation: swapping.rotation }).total).toBe(swapping.result.total);
    expect(swapping.result.total).toBeCloseTo(DUO_TOTAL, 3);
    expect(searchRotation(data, duo, { beamWidth: 6, swaps: true, valueWeight: 0 }).result.total).toBeCloseTo(DUO_TOTAL_UNVALUED, 3);
  });

  it("prices ultimate energy and SP by probing the kits; a state's resources and casts in progress count for the beam", () => {
    const p = resourcePrices(data, open);
    // Deterministic (plain casts on a copy of the scenario).
    expect(resourcePrices(data, open)).toEqual(p);
    const lae = "chr_0016_laevat";
    const ult = p.casts[lae]?.chr_0016_laevat_ultimate_skill;
    const bs = p.casts[lae]?.chr_0016_laevat_normal_skill;
    // Laevatain's ultimate deals little itself and much through her enhanced attacks: worth far more than a battle skill,
    // and most of it still to come right after the cast.
    expect(ult && bs && ult.worth > 10 * bs.worth).toBe(true);
    expect(ult?.remaining[0]).toBeGreaterThan(0.5 * (ult?.worth ?? 0));
    expect(ult?.remaining.at(-1)).toBe(0);
    expect(ult?.remaining.every((r, i, xs) => i === 0 || r <= (xs[i - 1] as number))).toBe(true);
    expect(p.energy[lae]).toBeGreaterThan(0);
    const ctx = createContext(data, { ...open, rotation: [] });
    const s = init(ctx);
    const full = resourceValue(ctx, p, s, 1);
    expect(full).toBeGreaterThan(resourceValue(ctx, p, { ...s, energy: { [lae]: 0 } }, 1));
    expect(resourceValue(ctx, p, s, 0)).toBe(0);
    // Nothing at the fight's end: there's no time left to spend it.
    expect(resourceValue(ctx, p, { ...s, frame: open.durationFrames }, 1)).toBe(0);
    // Casting the ultimate turns the energy's worth into the cast's (what of it is still to come), not into nothing.
    const cast = apply(ctx, s, { operator: lae, skill: "chr_0016_laevat_ultimate_skill" });
    expect(committedDamage(ctx, cast) + resourceValue(ctx, p, cast, 1)).toBeGreaterThan(0.8 * (committedDamage(ctx, s) + full));
  });

  it("a wider beam keeps the narrower one's best rotation (searchBeams guides it): the widths never fall", () => {
    const narrow = searchRotation(data, duo, { beamWidth: 8 });
    // A beam of 2 guided by the beam of 8's rotation finds at least as much.
    const guided = searchRotation(data, duo, { beamWidth: 2 }, { guide: narrow.rotation });
    expect(guided.score).toBeGreaterThanOrEqual(narrow.score);
    expect(simulate(data, { ...duo, rotation: guided.rotation }).total).toBe(guided.result.total);
    const r = searchBeams(data, duo, { beams: [2, 4, 8] });
    for (let i = 1; i < r.beams.length; i++) expect(r.beams[i]?.score).toBeGreaterThanOrEqual(r.beams[i - 1]?.score as number);
    expect(simulate(data, { ...duo, rotation: r.rotation }).total).toBe(r.result.total);
  });

  it("judges the choices at a state as judging every candidate in full would (startsNow and a memoised advance are exact)", () => {
    for (const scenario of [open, duo]) {
      const r = scenario === open ? found : searchRotation(data, scenario, { beamWidth: 4 });
      const ctx = createContext(data, { ...scenario, rotation: [] });
      const fastCtx = memoised(ctx);
      let state = init(ctx);
      let compared = 0;
      for (const step of r.rotation) {
        const fast = legalActions(fastCtx, state);
        const full = judgedInFull(ctx, state);
        expect(fast).toEqual(full);
        // Every choice's child too (states the search judged but didn't keep).
        for (const c of fast.slice(0, 3)) {
          const child = apply(ctx, state, { ...c.action, at: c.frame });
          expect(legalActions(fastCtx, child)).toEqual(judgedInFull(ctx, child));
          compared++;
        }
        state = apply(ctx, state, step);
      }
      expect(compared).toBeGreaterThan(20);
    }
    // Memoised or not, a battle comes out the same; the cache is the memoised context's only.
    const m = memoised(createContext(data, example));
    expect(memoised(m)).toBe(m);
    expect(createContext(data, example).advanceMemo).toBeUndefined();
    let s = init(m);
    for (const a of example.rotation) s = apply(m, s, a);
    s = advance(m, s, example.durationFrames);
    expect(landedHits(s).reduce((t, h) => t + h.exact, 0)).toBe(simulate(data, example).total);
  });

  it("in a team, offers the soonest action other than a swap or dive, not only what starts at the state's frame", () => {
    // Review round two (5): a swap can nearly always start at the state's frame, which made every action that couldn't
    // start right then no choice; skills then started only where a basic attack or swap did.
    const si = readScenario(new URL("../examples/si-laevatain.scenario.json", import.meta.url).pathname);
    const ctx = createContext(data, { ...si, rotation: [] });
    const fastCtx = memoised(ctx);
    const dive = (c: Candidate) => c.action.skill === data.operators[c.action.operator]?.dive?.end;
    let state = init(ctx);
    let later = 0;
    for (const step of si.rotation) {
      const all = candidateActions(ctx, state).filter((c) => c.action.skill !== "swap" && !dive(c));
      const soonest = Math.min(...all.map((c) => c.frame));
      const choices = legalActions(fastCtx, state);
      for (const c of all.filter((x) => x.frame === soonest)) expect(choices).toContainEqual(c);
      if (all.some((c) => c.frame === soonest && c.frame > state.frame)) later++;
      state = apply(ctx, state, step);
    }
    // States whose soonest action starts after the state's own frame (4 of the 14; before the fix the search offered
    // none of those actions there: a swap could start at the state's frame).
    expect(later).toBeGreaterThanOrEqual(4);
  });

  // Merging states (stateKey: what it keeps apart, deadlines past, pairs a small beam meets): tests/search-merge.test.ts.
});

describe("rotation search with random outcomes", () => {
  const short = { ...open, durationFrames: 12 * FPS };
  const rolled = { ...short, options: { ...short.options, crit: "rolled" as const } };

  it("knows a scenario's random outcomes: rolled crits, a dodge chance with attacks to dodge, kit trigger chances", () => {
    expect(randomOutcomes(data, short)).toEqual([]);
    expect(randomOutcomes(data, rolled)).toEqual(["rolled crits"]);
    const attacks = { ...short, enemyActions: [{ kind: "attack" as const, every: 3 * FPS }] };
    expect(randomOutcomes(data, { ...attacks, options: { ...short.options, dodge: { chance: 0.5 } } })).toEqual(["dodge chance 0.5"]);
    // A sure dodge, or none to make, isn't random.
    expect(randomOutcomes(data, { ...attacks, options: { ...short.options, dodge: { chance: 1 } } })).toEqual([]);
    // A weighted random choice among a trigger's actions is random too (Purrchena's giftbox and Prezzies).
    const purrchena = readScenario(new URL("../examples/purrchena-shield.scenario.json", import.meta.url).pathname);
    expect(randomOutcomes(data, purrchena).some((x) => x.startsWith("trigger chance (Purrchena:"))).toBe(true);
    expect(randomOutcomes(data, { ...short, options: { ...short.options, dodge: { chance: 0.5 } } })).toEqual([]);
    const antal = readScenario(new URL("../examples/antal-focus.scenario.json", import.meta.url).pathname);
    expect(randomOutcomes(data, antal).join()).toMatch(/trigger chance/);
    // simulate says the battle is one of a distribution.
    expect(formatSimulation(data, { ...example, options: { ...example.options, crit: "rolled" } }, false)).toMatch(/Note: random outcomes \(rolled crits\): this is one battle \(seed 1\)/);
    expect(formatSimulation(data, example, false)).not.toMatch(/Note: random outcomes/);
  });

  it("ranks candidates over several seeded battles and reports the found rotation's distribution", () => {
    const r = searchRotation(data, rolled, { beamWidth: 4, seeds: 3, runs: 12 });
    expect(r.random).toEqual(["rolled crits"]);
    expect(r.seeds).toEqual([1, 2, 3]);
    expect(r.rankedBy).toBe("mean");
    // The rotation replays exactly in every seeded battle; the one reported is the scenario's own seed.
    const battle = (seed: number) => simulate(data, { ...rolled, rotation: r.rotation, options: { ...rolled.options, seed } }).total;
    expect(battle(1)).toBe(r.result.total);
    const spread = r.spread;
    if (!spread) throw new Error("no distribution");
    expect(spread.runs).toBe(12);
    expect(spread.illegal).toBe(0);
    expect(spread.totals[0]).toBe(r.result.total);
    // With rolled crits it's simulateRuns' spread.
    expect(spread.totals).toEqual(simulateRuns(data, { ...rolled, rotation: r.rotation }, 12).totals);
    expect(spread.sd).toBeGreaterThan(0);
    expect(spread.min).toBeLessThanOrEqual(spread.p5);
    expect(spread.p95).toBeLessThanOrEqual(spread.max);
    // One seed: the search on the scenario's own battle only.
    const one = searchRotation(data, rolled, { beamWidth: 4, seeds: 1, runs: 0 });
    expect(one.seeds).toEqual([1]);
    expect(one.spread).toBeUndefined();
    // A low percentile ranks by the battles that went worst.
    const safe = searchRotation(data, rolled, { beamWidth: 4, seeds: 3, percentile: 0, runs: 0 });
    expect(safe.rankedBy).toEqual({ percentile: 0 });
    expect(simulate(data, { ...rolled, rotation: safe.rotation }).total).toBe(safe.result.total);
  });

  it("with dodges, every seeded battle plays the same actions (each at its own earliest frame from the step's `at`)", () => {
    const dodgy = { ...short, options: { ...short.options, dodge: { chance: 0.5 } }, enemyActions: [{ kind: "attack" as const, every: 2 * FPS }] };
    const r = searchRotation(data, dodgy, { beamWidth: 4, seeds: 3, runs: 10 });
    expect(r.seeds).toEqual([1, 2, 3]);
    const dodges = r.seeds.map((seed) => simulate(data, { ...dodgy, rotation: r.rotation, options: { ...dodgy.options, seed } }).casts.filter((c) => c.skill === "dodge").length);
    expect(new Set(dodges).size).toBeGreaterThan(1);
    expect(r.spread?.runs).toBe(10);
    // A battle where the rotation can't be played (its dice went otherwise) is counted, not thrown.
    const spread = rotationSpread(data, { ...dodgy, rotation: r.rotation }, 10);
    expect(spread.totals.length + spread.illegal).toBe(10);
  });
});

/**
 * The two-operator search's total at beam 6, pinned with the beam-8 solo one (216,663.530 before dives; its rotation
 * now has 19). Re-pinned 2026-10-24 when stateKey became exhaustive (269,470.931 → 264,948.959, 685 → 680 states):
 * the old key left out a pending hit's controlledAtCast, so it merged states whose hits judge `controlled`
 * differently; the beam keeps other states now (the old rotation is still legal; the beam doesn't reach it).
 * Re-pinned 2026-10-25 (review round two): offering the actions that start a few frames after a state (a swap no
 * longer counts for what's soonest) gave 247,209.285, a rotation of more choices that the beam of 6 kept less of;
 * keeping one state per family (prune: the swapped variants of one state filled half the beam) 269,470.931, which
 * by chance is the old key's total; the key's dead deadlines on their own move neither. 2026-11-12, SP regen through
 * time stops and a 0.5 s pause: 269,663.155. 2026-12-09 (round 69), a chain step's chain going on through its action
 * (timing.ts chainAfter): 268,625.145.
 */
const DUO_TOTAL_UNVALUED = 268625.1445;
/**
 * 2026-11-14, ranked with the resources' worth (resourceValue, the default since): 269,663.155 → 269,201.817 (−0.2%);
 * unvalued as before. 2026-12-09 (round 69), a chain step's chain going on through its action (timing.ts chainAfter):
 * 268,163.806 (−0.4%), the beam keeping other states; unvalued 268,625.145. 2026-12-22 (round 91), her own hit-stops:
 * 268,804.554, the beam keeping other states; the other two as before. 2026-12-26 (round 134), a shot not yet thrown is
 * lost with its cast and untimed casts wait for it (KitHit.launch): 255,271.780 (−5.0%), the beam keeping other states; unvalued as before.
 */
const DUO_TOTAL = 255271.7804;
/**
 * The same search without swaps, the default since 2026-10-25 (the owner doesn't swap in battle): the controlled
 * operator does every basic attack, the teammate casts its skills. Lower than with swaps (the swaps let both chains
 * run), as expected. 2026-11-12 (SP as above): 259,112.742 → 263,698.788. 2026-11-14: the same ranked with the
 * resources' worth (resourceValue).
 */
const DUO_NO_SWAPS_TOTAL = 263698.788;
