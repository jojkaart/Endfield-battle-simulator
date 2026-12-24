// How the gear ascent (gearrules.ts) chooses one of an operator's loadouts on few fights: which go on to the race
// (finalists), and which of those is taken (race). Both read scores alone, so what they choose can be tested on made-up
// numbers.

import { beyondNoise, dropped, MARGINAL_NOISY, paired } from "./diagnose.ts";

/** The first of the seeds that decide whether a loadout is taken; which one is asked is chosen on seeds 1, 2, … */
export const TAKE_SEED = 6001;
/** Seeds enough to settle a change without noise (one that moves no press). */
const TAKE_SEEDS = 16;

export interface Gain {
  readonly gain: number;
  readonly se: number;
}

/** A loadout's DPS seed by seed, the mean of the starts. */
export const perSeed = (starts: readonly (readonly number[])[]): number[] => (starts[0] ?? []).map((_, s) => starts.reduce((a, start) => a + (start[s] as number), 0) / starts.length);

/**
 * The seeds a comparison on fresh seeds takes: few, unless a gain there has a large noise (MARGINAL_NOISY).
 * `gains`: the comparison on that many seeds.
 */
export function freshSeeds(maxSeeds: number, gains: (seeds: number) => readonly Gain[]): number {
  const few = Math.min(TAKE_SEEDS, maxSeeds);
  return gains(few).some((g) => g.se > MARGINAL_NOISY) ? maxSeeds : few;
}


/**
 * The `keep` best loadouts by their DPS on the same few seeds, best first, but none that a better one kept is known to
 * beat: gear that moves no press differs from seed to seed by almost nothing, so a few seeds settle which of two is
 * better, and a dozen armours whose lines do little for an operator would else fill every place.
 */
export function finalists(dps: readonly (readonly number[])[], keep: number): number[] {
  const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const settled = (better: number, j: number) => paired(dps[better] as readonly number[], dps[j] as readonly number[]).se <= MARGINAL_NOISY;
  const best: number[] = [];
  for (const j of dps.map((_, i) => i).sort((a, b) => mean(dps[b] as readonly number[]) - mean(dps[a] as readonly number[]))) {
    if (best.length < keep && !best.some((k) => settled(k, j))) best.push(j);
  }
  return best;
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
  /** The fights every loadout plays first, and the most one gets, to choose among them: the starts share them. */
  readonly fights: number;
  readonly most: number;
  /** Starts of the fight. The deciding seeds play each as often as one alone would be chosen on (`most`), for the second has a say of its own there. */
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
  const [seeds, most] = [o.fights, o.most].map((n) => Math.ceil(n / o.starts)) as [number, number];
  const played = (j: number, n: number, first: number) => Array.from({ length: o.starts }, (_, start) => score(j, n, first, start));
  const chosen = (j: number, n: number) => perSeed(played(j, n, 1));
  const on = (j: number, n: number) => ({ ...paired(chosen(0, n), chosen(j, n)), seeds: n });
  const rows = Array.from({ length: count }, (_, j) => on(j, seeds));
  const row = (j: number) => rows[j] as RaceResult["rows"][number];
  const aside = new Set(o.refused);
  const refused: Verdict[] = [];

  const decide = (j: number): Verdict => {
    const gains = (n: number) => {
      const [now, then] = [played(0, n, TAKE_SEED), played(j, n, TAKE_SEED)];
      return [paired(perSeed(now), perSeed(then)), ...now.slice(1).map((x, k) => paired(x, then[k + 1] as readonly number[]))] as const;
    };
    const n = freshSeeds(o.most, gains);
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

  for (let n = seeds; ; ) {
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
      return row(j).se > MARGINAL_NOISY && row(j).seeds < most && !dropped(row(j)) && !dropped(paired(chosen(best, both), chosen(j, both)));
    });
    if (open.length === 0) {
      // The best stayed within its noise: one behind it may still be better than the current gear beyond doubt.
      const taken = firstToHold(left);
      return { rows, ...(taken ? { taken } : {}), refused };
    }
    if (open.every((j) => row(j).seeds >= n)) n = Math.min(2 * n, most);
    o.progress?.(`  ${open.length} may still be the best: ${n} seeds`);
    for (const j of open) if (row(j).seeds < n) rows[j] = on(j, n);
  }
}
