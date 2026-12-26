// The ladder of plainer lists under a guided search's final list (docs/design/rules.md "What a point is worth, and the
// ladder"): from the list down, each rung the thing it can do without at the least loss a point of complexity, until the
// rungs asked for are there or the next would cost too much. The search takes what is worth it at one price; how much DPS
// an easier list is worth is the player's to say, so all are kept, with what each step buys and which one to play.
//
// Where a rung's edit is chosen its loss looks smaller than it is, and the more so the longer the ladder, so what is told
// of a rung comes of seeds that choose only this: one that costs over MOST_LOST there is passed over for the next cheapest.

import { learnability, pairedGain, plainerEdits, resolveRuleList, type GameData, type ResolvedRuleList } from "@efsim/engine";

/** The seeds each rung is told on, which no search or comparison of lists plays. */
export const LADDER_SEED = 7001;
/** 96 gave a step ± 0.4%, and one of them for 0.8% that is worth nothing (0.02 ± 0.24% on 384). */
const FRESH_SEEDS = 384;
/** The first of them, enough to pass over what clearly costs too much. */
const GLANCE = 96;
/** What the plainer lists are chosen on: all on the first of the search's seeds, the few cheapest on more. */
const CHOICE = { all: 6, few: 6, seeds: 32 };
/** The least a rung may keep of the top list's DPS. */
export const MOST_LOST = 0.03;

/**
 * What a point of complexity costs the player whose version is named: 2.0% for 5 points was a "probably" of the
 * owner's (2026-12-25). The search goes by COMPLEXITY_PRICE, half of it, so that the stronger versions are there too.
 */
export const PLAY_PRICE = 0.004;

export interface Rung {
  /** What it does without that the rung above has. */
  readonly text: string;
  readonly list: ResolvedRuleList;
  readonly complexity: number;
  /** Against the top list, on the seeds from LADDER_SEED. */
  readonly gain: number;
  readonly se: number;
  readonly dps: number;
  /** What the version above gains on this one, on the same seeds. */
  readonly step: { readonly gain: number; readonly se: number };
}

export interface Ladder {
  readonly seeds: number;
  readonly top: { readonly complexity: number; readonly dps: number };
  readonly rungs: readonly Rung[];
  /** The version worth most at PLAY_PRICE: a rung from 1, 0 the top list. */
  readonly play: number;
  /** Why there is no further one; null: as many as asked for. */
  readonly ends: string | null;
}

export interface LadderFights {
  /** A list's DPS by seed, the starts' mean. */
  readonly dps: (list: ResolvedRuleList, seeds: number, first: number) => readonly number[];
  /** The runs of the example checks it fails. */
  readonly failing: (list: ResolvedRuleList) => number;
  readonly playable: (list: ResolvedRuleList) => boolean;
}

const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

export function ladderFrom(data: GameData, team: readonly string[], top: ResolvedRuleList, most: number, { dps, failing, playable }: LadderFights): Ladder {
  const fresh = dps(top, FRESH_SEEDS, LADDER_SEED);
  const mayFail = failing(top);
  const rungs: Rung[] = [];
  const said = (ends: string | null): Ladder => {
    const { complexity } = learnability(top);
    const worth = [0, ...rungs.map((rung) => rung.gain + PLAY_PRICE * (complexity - rung.complexity))];
    return { seeds: FRESH_SEEDS, top: { complexity, dps: mean(fresh) }, rungs, play: worth.indexOf(Math.max(...worth)), ends };
  };
  let told = fresh;
  while (rungs.length < most) {
    const above = rungs.at(-1)?.list ?? top;
    const { complexity } = learnability(above);
    const base = dps(above, CHOICE.seeds, 1);
    const plainer = plainerEdits(data, above).map(({ list, text }) => ({ list: resolveRuleList(data, team, list), text }));
    /** The cheapest first: what each loses for a point of complexity. */
    const byPrice = (edits: readonly { readonly list: ResolvedRuleList; readonly text: string }[], seeds: number) => {
      const lost = new Map(edits.map((edit) => [edit, -pairedGain(base.slice(0, seeds), dps(edit.list, seeds, 1)).gain / (complexity - learnability(edit.list).complexity)]));
      return [...edits].sort((a, b) => (lost.get(a) as number) - (lost.get(b) as number));
    };
    const few = byPrice(plainer.filter(({ list }) => playable(list)), CHOICE.all).slice(0, CHOICE.few);
    let dear: Rung | null = null;
    const before = rungs.length;
    for (const { list, text } of byPrice(few, CHOICE.seeds)) {
      if (failing(list) > mayFail) continue;
      const glance = dps(list, GLANCE, LADDER_SEED);
      const first = pairedGain(fresh.slice(0, GLANCE), glance);
      const played = first.gain + 2 * first.se < -MOST_LOST ? glance : [...glance, ...dps(list, FRESH_SEEDS - GLANCE, LADDER_SEED + GLANCE)];
      const rung = { text, list, complexity: learnability(list).complexity, ...pairedGain(fresh.slice(0, played.length), played), dps: mean(played), step: pairedGain(played, told.slice(0, played.length)) };
      if (rung.gain >= -MOST_LOST) {
        rungs.push(rung);
        told = played;
        break;
      }
      dear ??= rung;
    }
    if (rungs.length > before) continue;
    if (dear !== null) return said(`the next, "${dear.text}", would cost ${(-100 * dear.gain).toFixed(1)}%`);
    return said(few.length === 0 ? "there is nothing left to take away" : "whatever goes next, an ultimate is cut short");
  }
  return said(null);
}
