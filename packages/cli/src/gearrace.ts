// How the gear ascent (gearrules.ts) chooses on few fights: which set builds go on (screen), and which of an operator's
// loadouts is taken (race). Both are given a way to score one, so what they choose can be tested on made-up numbers.

import { beyondNoise, dropped, MARGINAL_NOISY, paired } from "./diagnose.ts";

/** The first of the seeds that decide whether a loadout is taken; which one is asked is chosen on seeds 1, 2, … */
export const TAKE_SEED = 6001;
/** Seeds enough to settle a change without noise (one that moves no press). */
const TAKE_SEEDS = 16;

export interface Gain {
  readonly gain: number;
  readonly se: number;
}

const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/**
 * The seeds a comparison on fresh seeds takes: few, unless a gain there has a large noise (MARGINAL_NOISY).
 * `gains`: the comparison on that many seeds.
 */
export function freshSeeds(maxSeeds: number, gains: (seeds: number) => readonly Gain[]): number {
  const few = Math.min(TAKE_SEEDS, maxSeeds);
  return gains(few).some((g) => g.se > MARGINAL_NOISY) ? maxSeeds : few;
}

/**
 * The `keep` best of `count` builds, best first, and those played on `most` seeds: all on `first`, then only those not
 * clearly behind the last one that would be kept. `score`: a build's DPS on seeds 1…n.
 */
export function screen(count: number, keep: number, first: number, most: number, score: (build: number, seeds: number) => readonly number[]): { readonly best: readonly number[]; readonly finalists: readonly number[] } {
  const all = Array.from({ length: count }, (_, j) => j);
  const ranked = (of: readonly number[], n: number) => [...of].sort((a, b) => mean(score(b, n)) - mean(score(a, n)));
  const few = Math.min(first, most);
  const last = ranked(all, few)[keep - 1];
  const finalists = last === undefined ? all : all.filter((j) => !dropped(paired(score(last, few), score(j, few))));
  return { best: ranked(finalists, most).slice(0, keep), finalists };
}

/** A loadout's gain on the deciding seeds: over the starts' mean, and on the second start alone. */
export interface Verdict extends Gain {
  readonly loadout: number;
  readonly seeds: number;
  readonly also?: Gain;
}

export interface RaceResult {
  /** Each loadout against the current one on the choosing seeds it got. */
  readonly rows: readonly (Gain & { readonly seeds: number })[];
  readonly taken?: Verdict;
  readonly refused: readonly Verdict[];
}

/** Whether a change that looked better is taken, by the deciding seeds alone: a gain beyond the noise over the starts' mean, and no loss of more than one standard error on the second start. */
export const holdsAfresh = (gain: Gain, second?: Gain): boolean => gain.gain > 0 && beyondNoise(gain) && !(second && second.gain < -second.se);

export interface RaceOptions {
  /** Every loadout's first seeds, and the most one gets. */
  readonly seeds: number;
  readonly maxSeeds: number;
  /** Starts of the fight: the choosing seeds play the first, the deciding ones all. */
  readonly starts: number;
  /** Loadouts refused before on the same team: not asked again. */
  readonly refused?: ReadonlySet<number>;
  readonly progress?: (line: string) => void;
}

/**
 * Which of an operator's loadouts is taken over the current one (loadout 0), if any. While none is better beyond its
 * noise, those that may still be the best get twice the seeds. One that is gets the deciding seeds: of so many some
 * look better by luck, and one refused there is set aside, the race going on among the others.
 * `score`: a loadout's DPS on seeds first, first + 1, … from one of the starts.
 */
export function race(count: number, o: RaceOptions, score: (loadout: number, seeds: number, first: number, start: number) => readonly number[]): RaceResult {
  const on = (j: number, n: number) => ({ ...paired(score(0, n, 1, 0), score(j, n, 1, 0)), seeds: n });
  const rows = Array.from({ length: count }, (_, j) => on(j, o.seeds));
  const row = (j: number) => rows[j] as RaceResult["rows"][number];
  const aside = new Set(o.refused);
  const refused: Verdict[] = [];

  const decide = (j: number): Verdict => {
    const gains = (n: number) => {
      const per = Array.from({ length: o.starts }, (_, start) => [0, j].map((x) => score(x, n, TAKE_SEED, start)) as [readonly number[], readonly number[]]);
      const both = (side: 0 | 1) => Array.from({ length: n }, (_, s) => mean(per.map((start) => start[side][s] as number)));
      return [paired(both(0), both(1)), ...per.slice(1).map(([now, then]) => paired(now, then))] as const;
    };
    const n = freshSeeds(o.maxSeeds, gains);
    const [gain, also] = gains(n);
    return { loadout: j, seeds: n, ...gain, ...(also ? { also } : {}) };
  };
  /** The best of those beyond their noise that the deciding seeds hold up; those they don't are set aside. */
  const firstToHold = (of: readonly number[]): Verdict | undefined => {
    for (const j of of) {
      if (!(row(j).gain > 0 && beyondNoise(row(j)))) continue;
      const verdict = decide(j);
      if (holdsAfresh(verdict, verdict.also)) return verdict;
      aside.add(j);
      refused.push(verdict);
    }
    return undefined;
  };

  for (let n = o.seeds; ; ) {
    const left = rows.map((_, j) => j).filter((j) => !aside.has(j)).sort((a, b) => row(b).gain - row(a).gain);
    const best = left[0] as number;
    if (row(best).gain > 0 && beyondNoise(row(best))) {
      const taken = firstToHold([best]);
      if (taken) return { rows, taken, refused };
      continue;
    }
    // Asked anew every time: one that was behind a loadout since refused may be the best of those left.
    const open = left.filter((j) => {
      const both = Math.min(row(j).seeds, row(best).seeds);
      return row(j).se > MARGINAL_NOISY && row(j).seeds < o.maxSeeds && !dropped(row(j)) && !dropped(paired(score(best, both, 1, 0), score(j, both, 1, 0)));
    });
    if (open.length === 0) {
      // The best stayed within its noise: one behind it may still be better than the current gear beyond doubt.
      const taken = firstToHold(left);
      return { rows, ...(taken ? { taken } : {}), refused };
    }
    if (open.every((j) => row(j).seeds >= n)) n = Math.min(2 * n, o.maxSeeds);
    o.progress?.(`  ${open.length} may still be the best: ${n} seeds`);
    for (const j of open) if (row(j).seeds < n) rows[j] = on(j, n);
  }
}
