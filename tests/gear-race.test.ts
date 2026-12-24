// How the gear ascent chooses on few fights (gearrace.ts), on made-up numbers: who gets more seeds, which loadout is
// taken on seeds it wasn't chosen by, and which set builds go on.
import { describe, expect, it } from "vitest";
import { freshSeeds, holdsAfresh, race, screen, TAKE_SEED, type RaceOptions } from "../packages/cli/src/gearrace.ts";

/** A loadout's gain over the current gear and its spread from seed to seed, on the choosing seeds and on the deciding ones of each start. */
interface MadeUp {
  readonly chosen: readonly [gain: number, spread: number];
  readonly fresh?: readonly (readonly [gain: number, spread: number])[];
}
const flat = (gain: number, spread = 0): MadeUp => ({ chosen: [gain, spread], fresh: [[gain, spread], [gain, spread]] });

/** The race over made-up loadouts (the current gear first), and what it asked to be played. */
function raceOf(loadouts: readonly MadeUp[], o: Partial<RaceOptions> = {}) {
  const asked: { loadout: number; seeds: number; first: number; start: number }[] = [];
  const result = race([flat(0), ...loadouts].length, { seeds: 6, maxSeeds: 128, starts: 1, ...o }, (loadout, seeds, first, start) => {
    asked.push({ loadout, seeds, first, start });
    const made = [flat(0), ...loadouts][loadout] as MadeUp;
    const [gain, spread] = first === TAKE_SEED ? (made.fresh?.[start] ?? made.chosen) : made.chosen;
    // Seed by seed above and below the gain, so any even number of seeds has it exactly.
    return Array.from({ length: seeds }, (_, s) => 100 * (1 + gain + (s % 2 ? spread : -spread)));
  });
  return { ...result, decided: asked.filter((x) => x.first === TAKE_SEED) };
}
const names = (x: readonly { loadout: number }[]) => x.map((v) => v.loadout);

describe("the race between an operator's loadouts", () => {
  it("goes on when the deciding seeds refuse the best: one behind it gets more seeds and is taken", () => {
    const lucky: MadeUp = { chosen: [0.09, 0.05], fresh: [[0.01, 0.1]] };
    const r = raceOf([lucky, flat(0.04, 0.06)]);
    expect(names(r.refused)).toEqual([1]);
    expect(r.taken).toMatchObject({ loadout: 2, gain: expect.closeTo(0.04) as number });
    expect([r.rows[1]?.seeds, (r.rows[2]?.seeds ?? 0) > 6]).toEqual([6, true]);
  });

  it("takes nothing the deciding seeds refuse", () => {
    const r = raceOf([{ chosen: [0.05, 0.01], fresh: [[0, 0.01]] }]);
    expect([r.taken, names(r.refused)]).toEqual([undefined, [1]]);
  });

  it("gives more seeds to those that may be the best, and none to those clearly behind it or behind the current gear", () => {
    const r = raceOf([flat(0.03, 0.09), flat(-0.2, 0.05), flat(0.02, -0.09), flat(0.001)]);
    expect(r.rows.map((x) => x.seeds)).toEqual([6, 48, 6, 48, 6]);
    expect(r.taken?.loadout).toBe(1);
  });

  it("takes the best of those beyond their noise, a surer smaller gain only when it stays within its own", () => {
    expect(raceOf([flat(0.02), flat(0.05)]).taken?.loadout).toBe(2);
    const r = raceOf([flat(0.02), flat(0.03, 0.5)]);
    expect([r.taken?.loadout, r.rows[2]?.seeds]).toEqual([1, 128]);
  });

  it("decides on few seeds, on all where they are noisy there: by the noise on them, not on the choosing ones, and on either start", () => {
    const decided = (chosen: MadeUp["chosen"], fresh: NonNullable<MadeUp["fresh"]>) => raceOf([{ chosen, fresh }], { starts: fresh.length }).taken?.seeds;
    expect(decided([0.05, 0], [[0.05, 0]])).toBe(16);
    expect(decided([0.05, 0], [[0.05, 0.05]])).toBe(128);
    expect(decided([0.05, 0.03], [[0.05, 0]])).toBe(16);
    expect(decided([0.05, 0], [[0.05, 0], [0.05, 0.012]])).toBe(128);
  });

  it("plays both starts to decide: the gain is their mean's, and a loss on the second refuses it", () => {
    const [good, bad] = [0.01, -0.01].map((second) => raceOf([{ chosen: [0.05, 0], fresh: [[0.05, 0], [second, 0]] }], { starts: 2 }));
    expect(good?.taken).toMatchObject({ gain: expect.closeTo(0.03) as number, also: { gain: expect.closeTo(0.01) as number } });
    expect([bad?.taken, bad?.refused[0]?.also?.gain]).toEqual([undefined, expect.closeTo(-0.01)]);
  });

  it("doesn't ask again for a loadout refused before", () => {
    const r = raceOf([{ chosen: [0.09, 0], fresh: [[0, 0]] }, flat(0.04)], { refused: new Set([1]) });
    expect([r.taken?.loadout, r.refused]).toEqual([2, []]);
    expect(names(r.decided)).not.toContain(1);
  });

  it("holds a gain beyond the noise and no loss on the second start beyond its error", () => {
    const [gain, noisy, loss] = [{ gain: 0.03, se: 0.01 }, { gain: 0.03, se: 0.02 }, { gain: -0.03, se: 0.01 }];
    expect([holdsAfresh(gain), holdsAfresh(noisy), holdsAfresh(loss)]).toEqual([true, false, false]);
    expect([holdsAfresh(gain, noisy), holdsAfresh(gain, { gain: -0.01, se: 0.02 }), holdsAfresh(gain, loss)]).toEqual([true, true, false]);
  });

  it("never plays more deciding seeds than the most a loadout gets", () => {
    expect([4, 128].map((most) => freshSeeds(most, () => [{ gain: 0.1, se: 0.1 }]))).toEqual([4, 128]);
    expect(freshSeeds(4, () => [{ gain: 0.1, se: 0 }])).toBe(4);
  });
});

describe("the set builds' screen", () => {
  /** Each build's mean DPS on the first six seeds and on those after. */
  const screened = (builds: readonly (readonly [first: number, later: number])[]) => {
    const seeds = builds.map(() => 0);
    const { best, finalists } = screen(builds.length, 2, 6, 16, (j, n) => {
      seeds[j] = Math.max(seeds[j] ?? 0, n);
      return Array.from({ length: n }, (_, s) => (builds[j]?.[s < 6 ? 0 : 1] ?? 0) + (s % 2 ? j + 1 : -j - 1));
    });
    return { best, finalists, seeds };
  };

  it("keeps the best, best first, and plays only those not clearly behind the last kept on more seeds", () => {
    expect(screened([[50, 50], [103, 103], [60, 60], [108, 108]])).toEqual({ best: [3, 1], finalists: [1, 3], seeds: [6, 16, 6, 16] });
  });

  it("a build close behind on the first seeds can still be kept", () => {
    expect(screened([[100, 100], [101, 101], [99, 120]]).best).toEqual([2, 1]);
  });

  it("fewer builds than it keeps: all of them", () => {
    expect(screened([[100, 100]])).toMatchObject({ best: [0], finalists: [0] });
  });
});
