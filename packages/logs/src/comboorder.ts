// The player's combo priority setting, read from a log (round 124): icons that come up on one frame go by that setting,
// else by team slot (in-game test 126), and the export names no setting. In the logs the order of two operators' tied
// icons is one per fight (of the pairs a fight has twice or more, pressed 0.2 s apart or more, 163 of 178 go the
// fight's way, and 30 of 31 beyond 1 s), which is not the slots'. The unaided run plays a fight in the order found here.

import { windowOperator, type WindowStretchRecord } from "./windowhistory.ts";

/** Two operators' icons of one frame, both pressed: whose came first. */
export interface TiedPresses {
  readonly first: string;
  readonly second: string;
  /** The frame both icons came up. */
  readonly frame: number;
}

/** The presses of icons that came up on one frame, from a replay's window history (one the replay made for a press left out). */
export function tiedPresses(history: readonly WindowStretchRecord[]): TiedPresses[] {
  const presses = history.flatMap((s) => {
    const press = s.press;
    const opening = press && [s.first, ...s.refreshes].filter((e) => e.frame <= press.frame && e.kind !== "forced" && e.kind !== "ahead").at(-1);
    return press && opening ? [{ operator: windowOperator(s.key), up: opening.frame, frame: press.frame, cast: press.cast ?? -1 }] : [];
  });
  return presses.flatMap((a) =>
    presses
      .filter((b) => b.up === a.up && b.operator !== a.operator && (b.frame > a.frame || (b.frame === a.frame && b.cast > a.cast)))
      .map((b) => ({ first: a.operator, second: b.operator, frame: a.up })),
  );
}

/** Every order of a team. */
function orders(team: readonly string[]): string[][] {
  return team.length < 2 ? [[...team]] : team.flatMap((x) => orders(team.filter((y) => y !== x)).map((rest) => [x, ...rest]));
}

/** The order of the team the most tied presses follow, the nearest to the team's own among equals; undefined without a tie. */
export function loggedComboPriority(team: readonly string[], ties: readonly TiedPresses[]): string[] | undefined {
  if (!ties.length) return undefined;
  const kept = (order: readonly string[]) => ties.filter((t) => order.indexOf(t.first) < order.indexOf(t.second)).length;
  const swapped = (order: readonly string[]) => order.reduce((n, x, i) => n + order.slice(i + 1).filter((y) => team.indexOf(y) < team.indexOf(x)).length, 0);
  return orders(team).reduce((best, order) => {
    const more = kept(order) - kept(best);
    return more > 0 || (more === 0 && swapped(order) < swapped(best)) ? order : best;
  });
}
