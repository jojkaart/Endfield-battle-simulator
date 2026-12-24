// The ladder of plainer lists under a guided search's final list (docs/design/rules.md "What a point is worth, and the
// ladder"): from the list down, each rung the thing it can do without at the least loss a point of complexity, until the
// rungs asked for are there or the next would cost too much. The search takes what is worth it at one price; how much DPS
// an easier list is worth is the player's to say, so each rung is told beside the top one.
//
// Where a rung's edit is chosen its loss looks smaller than it is, and the more so the longer the ladder, so what is told
// of a rung, and whether it is one, comes of seeds no choice was made on.

import { learnability, pairedGain, plainerEdits, resolveRuleList, type GameData, type RuleList } from "@efsim/engine";

/** The seeds each rung is told on, which no search or comparison of lists plays. */
export const LADDER_SEED = 7001;
const FRESH_SEEDS = 96;
/** What the plainer lists are chosen on: all on the first of the search's seeds, the few cheapest on more. */
const CHOICE = { all: 6, few: 6, seeds: 32 };
/** The least a rung may keep of the top list's DPS. */
const MOST_LOST = 0.03;

export interface Rung {
  /** What it does without that the rung above has. */
  readonly text: string;
  readonly list: RuleList;
  readonly complexity: number;
  /** Against the top list, on the seeds from LADDER_SEED. */
  readonly gain: number;
  readonly se: number;
  readonly dps: number;
}

export interface Ladder {
  readonly seeds: number;
  readonly top: { readonly complexity: number; readonly dps: number };
  readonly rungs: readonly Rung[];
  /** Why there is no further one; null: as many as asked for. */
  readonly ends: string | null;
}

export interface LadderFights {
  /** A list's DPS by seed, the starts' mean. */
  readonly dps: (list: RuleList, seeds: number, first: number) => readonly number[];
  /** The runs of the example checks it fails. */
  readonly failing: (list: RuleList) => number;
  readonly playable: (list: RuleList) => boolean;
}

const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

export function ladderFrom(data: GameData, team: readonly string[], top: RuleList, most: number, { dps, failing, playable }: LadderFights): Ladder {
  const fresh = dps(top, FRESH_SEEDS, LADDER_SEED);
  const mayFail = failing(top);
  const rungs: Rung[] = [];
  const said = (ends: string | null): Ladder => ({ seeds: FRESH_SEEDS, top: { complexity: learnability(top).complexity, dps: mean(fresh) }, rungs, ends });
  while (rungs.length < most) {
    const above = rungs.at(-1)?.list ?? top;
    const { complexity } = learnability(above);
    const base = dps(above, CHOICE.seeds, 1);
    const plainer = plainerEdits(data, above).map(({ list, text }) => ({ list: resolveRuleList(data, team, list), text }));
    /** The cheapest first: what each loses for a point of complexity. */
    const byPrice = (edits: readonly { readonly list: RuleList; readonly text: string }[], seeds: number) => {
      const lost = new Map(edits.map((edit) => [edit, -pairedGain(base.slice(0, seeds), dps(edit.list, seeds, 1)).gain / (complexity - learnability(edit.list).complexity)]));
      return [...edits].sort((a, b) => (lost.get(a) as number) - (lost.get(b) as number));
    };
    const few = byPrice(plainer.filter(({ list }) => playable(list)), CHOICE.all).slice(0, CHOICE.few);
    let next: Rung | null = null;
    let tooMuch: Rung | null = null;
    for (const { list, text } of byPrice(few, CHOICE.seeds)) {
      if (failing(list) > mayFail) continue;
      const played = dps(list, FRESH_SEEDS, LADDER_SEED);
      const rung = { text, list, complexity: learnability(list).complexity, ...pairedGain(fresh, played), dps: mean(played) };
      if (rung.gain >= -MOST_LOST) {
        next = rung;
        break;
      }
      tooMuch ??= rung;
    }
    if (next === null) {
      const why = few.length === 0 ? "there is nothing left to take away" : tooMuch === null ? "whatever goes next, an ultimate is cut short" : `the next, "${tooMuch.text}", would cost ${(-100 * tooMuch.gain).toFixed(1)}%`;
      return said(why);
    }
    rungs.push(next);
  }
  return said(null);
}
