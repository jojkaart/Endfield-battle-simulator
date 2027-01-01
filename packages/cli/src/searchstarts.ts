// Where a search for a team's rotation begins (docs/design/rules.md "Where a search begins"). A guided search (guided.ts)
// ends at the best list near its first one, so which list that is decides as much as the search does: the lists there are,
// played, and the simple ones any team has.
import { resolveRuleList, visibleBuffs, type GameData, type PolicyCue, type PolicyRule, type PolicyStep, type ResolvedRuleList, type RuleList, type TimelineScenario } from "@efsim/engine";
import { compareGuided, guidedSearch, keptList, luckSeeds, objectiveOf, refuseSearch, type GuidedComparison, type GuidedOptions, type GuidedResult } from "./guided.ts";
import type { SearchRuns } from "./ruleruns.ts";

/** Seeds a start is chosen on: the search's own, which plays its start again. */
const START_SEEDS = 16;
/** Of many starts, the best few after the first seeds are played on them all. */
const [GLANCE_SEEDS, FEW] = [3, 8];

/** A list to begin with. */
export interface Start {
  readonly list: ResolvedRuleList;
  /** The fight it is for, and that from its other start where there is one. */
  readonly fights: readonly TimelineScenario[];
  /** Whose list, in words. */
  readonly words: string;
}

/** One with what it deals, seed by seed. */
export interface PlayedStart extends Start {
  readonly dps: readonly number[];
}

/** What a list deals, seed by seed, on the seeds a start is chosen on: one that deals the same is the same list in other words. */
export const startDps = (runs: SearchRuns, fights: readonly TimelineScenario[], list: ResolvedRuleList, luck?: number, seeds = START_SEEDS): number[] =>
  objectiveOf(fights.map((fight) => runs.play(fight, list, seeds, 1 + luckSeeds(luck))));

const mean = (xs: readonly number[]) => xs.reduce((sum, x) => sum + x, 0) / xs.length;

/** The start that deals most of those the core can play; none of those in `searched` (startDps, joined), which a search has begun or ended with. */
export const bestStart = (runs: SearchRuns, starts: readonly Start[], searched?: ReadonlySet<string>, luck?: number): PlayedStart | null => bestStarts(runs, starts, 1, searched, luck)[0] ?? null;

/** So many of them, the best first, no two of which deal the same; `luck`: the search's (GuidedOptions.luck). */
export function bestStarts(runs: SearchRuns, starts: readonly Start[], count: number, searched: ReadonlySet<string> = new Set(), luck?: number): PlayedStart[] {
  const named = new Set<string>();
  const playable = starts.filter(({ fights: [fight], list }) => {
    const one = JSON.stringify([list.opener, list.rules, list.sets, fight?.controlled]);
    // The same list under several names goes by its first.
    if (named.has(one)) return false;
    named.add(one);
    return runs.lacks(fight as TimelineScenario, list).length === 0;
  });
  const played = (few: readonly Start[], seeds: number): PlayedStart[] => {
    const all = runs.each(few.flatMap(({ fights, list }) => fights.map((scenario) => ({ scenario, list, seeds, first: 1 + luckSeeds(luck) }))));
    return few.map((start) => ({ ...start, dps: objectiveOf(all.splice(0, start.fights.length)) })).sort((a, b) => mean(b.dps) - mean(a.dps));
  };
  const best: PlayedStart[] = [];
  const seen = new Set(searched);
  for (let left: readonly Start[] = playable.length > FEW ? played(playable, GLANCE_SEEDS) : playable; left.length > 0 && best.length < count; left = left.slice(FEW))
    for (const start of played(left.slice(0, FEW), START_SEEDS)) {
      if (!seen.has(start.dps.join())) best.push(start);
      seen.add(start.dps.join());
    }
  return best.slice(0, count);
}

/** Seconds between two presses of a teammate's battle skill that sets something up. */
const SETUP_EVERY = [15, 30] as const;
/**
 * The simple lists of a team, by the habits hand-built rotations share (docs/design/rules.md "What hand-built rotations
 * share"): one operator's battle skill gets the SP, after those of none, one or two others, each again every 15 or 30 s (for
 * 15: as a state its operator shows ends, Si's Artful Intent); every combo as it lights; every ultimate as it is ready, that
 * operator's last.
 */
export function plainLists(data: GameData, team: readonly string[]): ResolvedRuleList[] {
  const press = (operator: string, cast: PolicyStep["cast"], when: PolicyCue): PolicyRule => ({ when, do: { operator, cast } });
  const battle = (operator: string, ...when: readonly PolicyCue[]) => press(operator, "battle", { all: [...when, { sp: { atLeast: 100 } }] });
  const combos = team.map((id) => press(id, "combo", { combo: id }));
  const again = (operator: string, every: number): PolicyRule => {
    const [buff] = every === SETUP_EVERY[0] ? visibleBuffs(data, operator) : [];
    return battle(operator, buff === undefined ? { since: { operator, cast: "battle", atLeast: every } } : { not: { buff: { operator, buff } } });
  };
  return team.flatMap((sink) => {
    const others = team.filter((id) => id !== sink);
    const ultimates = [...others, sink].map((id) => press(id, "ultimate", { ultimate: id }));
    const setups = [...others.map((id) => [id]), ...others.flatMap((one, i) => others.slice(i + 1).map((other) => [one, other]))];
    const before = [[], ...setups.flatMap((some) => SETUP_EVERY.map((every) => some.map((id) => again(id, every))))];
    return before.map((some) => resolveRuleList(data, team, { opener: [], rules: [...ultimates, ...combos, ...some, press(sink, "battle", { sp: { atLeast: 100 } })] }));
  });
}

/** A list to search from under its name; `luck`: the search's (GuidedOptions.luck), where it isn't the options'. */
interface From {
  readonly file: string;
  readonly list: RuleList;
  readonly luck?: number;
}

/**
 * Of the simple lists of a team, how many a search without a list of its own begins with, and how often, each time with
 * other luck: twice from three ends 1.5% higher than once from six (docs/design/rules.md "How much of it is luck").
 */
const [SIMPLE_STARTS, TIMES] = [3, 2];
/** The best of a team's simple lists, for searchFromEach; what the core can't play of the team is refused. `luck`: another whole number, other searches. */
export function simpleStarts(data: GameData, runs: SearchRuns, fights: readonly TimelineScenario[], luck = 0): From[] {
  const lists = plainLists(data, (fights[0] as TimelineScenario).team.map(({ operator }) => operator));
  // Before they are ranked, which leaves out those it can't play.
  runs.refuse(fights, lists[0] as ResolvedRuleList);
  const starts = lists.map((list) => ({ list, fights, words: "" }));
  return Array.from({ length: TIMES }, (_, i) => TIMES * luck + i)
    .flatMap((its) => bestStarts(runs, starts, SIMPLE_STARTS, undefined, its).map(({ list }) => ({ list, luck: its })))
    .map((start, i) => ({ file: `simple list ${i + 1}`, ...start }));
}

/** A guided search on the fight's one or two starts. */
export function searchFrom(data: GameData, [scenario, second]: readonly TimelineScenario[], list: RuleList, options: GuidedOptions): GuidedResult {
  return guidedSearch(data, scenario as TimelineScenario, list, { ...options, ...(second && { also: { scenario: second, label: SECOND_START } }) });
}

export const SECOND_START = "from zero energy";

/**
 * A quick guided search from each of some lists; the one that found most goes on, walking where the options say so (GuidedOptions.walk).
 * From one list, the search the options say; with `whole`, that from each: a finished list's better one is a walk away.
 */
export function searchFromEach(data: GameData, scenario: TimelineScenario, lists: readonly From[], options: GuidedOptions, whole = false): { readonly file: string; readonly g: GuidedResult; readonly compared: GuidedComparison | null } {
  // All of them before the first search, whose result a later refusal would lose.
  for (const { list } of lists) refuseSearch(data, scenario, list, options);
  const { out: _out, ladder: _ladder, assumptions: _assumptions, delays: _delays, ...quick } = options;
  const found = lists.length === 1 ? [] : lists.map(({ file, list, luck = options.luck }, i) => {
    options.progress?.(`search ${i + 1} of ${lists.length + (whole ? 0 : 1)}: ${whole ? "" : "a quick one "}from ${file}`);
    return { file, g: guidedSearch(data, scenario, list, { ...quick, ...(!whole && { walk: false }), ...(luck !== undefined && { luck }) }) };
  });
  const compared = found.length > 0 ? compareGuided(data, scenario, found.map(({ file, g }) => ({ file, list: keptList(g) })), { ...options, ...(options.verifySeeds && { seeds: options.verifySeeds }) }) : null;
  const at = compared?.best ?? 0;
  const { file, list, luck = options.luck } = lists[at] as From;
  if (compared) options.progress?.(whole ? `the best: ${file}'s` : `search ${lists.length + 1} of ${lists.length + 1}: on from ${file}'s`);
  return { file, g: guidedSearch(data, scenario, list, { ...options, ...(whole && compared && { walk: false }), ...(luck !== undefined && { luck }), ...(found[at] && { from: found[at].g }) }), compared };
}
