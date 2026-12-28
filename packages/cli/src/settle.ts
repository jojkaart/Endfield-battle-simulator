// efsim rules --guided --settle: who of a team is controlled and who is in slot 1, before the search that takes both as given
// (docs/design/rules.md "Who is controlled, and who is in slot 1"). A finished list can't be asked: it was made for the operator it
// was searched with.
import { writeFileSync } from "node:fs";
import type { GameData, ResolvedRuleList, TimelineScenario } from "@efsim/engine";
import { playOptionsOf, playSettings } from "./diagnose.ts";
import { num } from "./format.ts";
import { compareGuided, formatComparison, keptList, type GuidedComparison, type GuidedOptions } from "./guided.ts";
import { SearchRuns } from "./ruleruns.ts";
import { SECOND_START, plainLists, searchFromEach, simpleStarts } from "./searchstarts.ts";
import { scenarioDoc } from "./simulate.ts";

/** Rounds of the search each case gets: one from the simple lists showed more of a gap than four from a list made for one of the cases. */
const ROUNDS = 1;
/** Seeds a simple list is played on to see whether slot 1 matters at all. */
const SLOT_SEEDS = 2;

/** The fights (from each start) with these two of the team where they are asked. */
interface Case {
  readonly controlled: string;
  readonly slot1: string;
  readonly fights: readonly TimelineScenario[];
}

export interface Settled {
  /** The case to go on with, in words, and its fights in the order of the given ones. */
  readonly words: string;
  readonly fights: readonly TimelineScenario[];
  readonly report: string;
}

/** The settled fights beside the list a search writes to `<name>.rules.json`: `<name>.scenario.json`, and `<name>-zero.scenario.json` for the other start. The first one's path. */
export function writeSettled({ words, fights }: Settled, out: string): string {
  const [given, zero] = ["", "-zero"].map((start) => out.replace(/\.rules\.json$/, `${start}.scenario.json`)) as [string, string];
  fights.forEach((fight, i) => {
    const doc = scenarioDoc(fight, [], fight.options.crit, fight.durationFrames, `efsim rules --guided --settle: ${words}${i === 0 ? "" : `; ${SECOND_START}`}.`);
    writeFileSync(i === 0 ? given : zero, JSON.stringify(doc, null, 2) + "\n");
  });
  return given;
}

const firstOf = ({ team }: TimelineScenario) => (team[0] as TimelineScenario["team"][number]).operator;

function caseOf(fights: readonly TimelineScenario[], controlled: string, slot1: string): Case {
  const ordered = ({ team }: TimelineScenario) => [...team.filter(({ operator }) => operator === slot1), ...team.filter(({ operator }) => operator !== slot1)];
  return { controlled, slot1, fights: fights.map((fight) => ({ ...fight, controlled, team: ordered(fight) })) };
}

/**
 * Whether these two differ in more than which of two combos lit at once goes first, by the simple lists, which between them press
 * everything: where no kit of the team reads who is in slot 1, a search for another there finds nothing.
 */
function differ(data: GameData, runs: SearchRuns, [a, b]: readonly [Case, Case]): boolean {
  const [one, other] = [a.fights[0], b.fights[0]] as [TimelineScenario, TimelineScenario];
  const team = one.team.map(({ operator }) => operator);
  const comboPriority = one.comboPriority ?? team;
  const plays = (fight: TimelineScenario, list: ResolvedRuleList) => runs.dps({ ...fight, comboPriority }, list, SLOT_SEEDS).join();
  return plainLists(data, team).some((list) => plays(one, list) !== plays(other, list));
}

/**
 * A quick search from the simple lists for each operator controlled, then for each other in slot 1 with the best of those, or the
 * best two where they are within the margin; the lists found paired on seeds none of them played. `fights`: the given one, and
 * from its other start where there is one, which is then `options.also`'s. At most ten searches for a team of four.
 */
export function settle(data: GameData, fights: readonly TimelineScenario[], options: GuidedOptions, margin: number): Settled {
  const [given] = fights as readonly [TimelineScenario];
  const team = given.team.map(({ operator }) => operator);
  const nameOf = (id: string) => data.operators[id]?.name ?? id;
  const wordsOf = ({ controlled, slot1 }: Case) => `${nameOf(controlled)} controlled, ${nameOf(slot1)} in slot 1`;
  const { out: _out, ladder: _ladder, assumptions: _assumptions, delays: _delays, ...rest } = options;
  const quick: GuidedOptions = { ...rest, rounds: ROUNDS, walk: false, checkSeeds: 0 };
  const runs = new SearchRuns(data, playSettings(data, given, playOptionsOf(options)).settings);
  const byOperator = team.map((operator) => caseOf(fights, operator, firstOf(given)));
  // All of them before the first search, whose result a later refusal would lose.
  runs.refuse(byOperator.flatMap((one) => one.fights), plainLists(data, team)[0] as ResolvedRuleList);

  const searched: (Case & { readonly file: string; readonly list: ResolvedRuleList })[] = [];
  const search = (cases: readonly Case[]): GuidedComparison => {
    for (const [i, one] of cases.entries()) {
      options.progress?.(`settle: ${wordsOf(one)} (${i + 1} of ${cases.length})`);
      const [first, second] = one.fights as readonly [TimelineScenario, TimelineScenario?];
      const from = simpleStarts(data, runs, one.fights, options.luck);
      const { g } = searchFromEach(data, first, from, { ...quick, ...(options.also && second && { also: { ...options.also, scenario: second } }) });
      searched.push({ ...one, file: wordsOf(one), list: keptList(g) });
    }
    return compareGuided(data, given, searched, { ...quick, ...(options.verifySeeds && { seeds: options.verifySeeds }) });
  };

  const byControlled = search(byOperator);
  const near = byControlled.rows.map(({ gain }, i) => ({ gain: i === byControlled.best ? Infinity : gain, controlled: (searched[i] as Case).controlled })).filter(({ gain }) => gain >= -margin);
  const best = near.sort((a, b) => b.gain - a.gain).slice(0, 2);
  const others = team.slice(1);
  const inSlot1 = best.flatMap(({ controlled }) => {
    const there = caseOf(fights, controlled, firstOf(given));
    return others.map((operator) => caseOf(fights, controlled, operator)).filter((one) => differ(data, runs, [there, one]));
  });
  const compared = inSlot1.length > 0 ? search(inSlot1) : byControlled;

  const chosen = searched[compared.best] as (typeof searched)[number];
  const open = compared.rows.filter(({ gain }, i) => i !== compared.best && gain >= -margin);
  const idle = others.filter((operator) => !inSlot1.some(({ slot1 }) => slot1 === operator));
  return {
    words: chosen.file,
    fights: chosen.fights,
    report: [
      "Who is controlled, and who is in slot 1, by a quick search from the simple lists each.",
      ...formatComparison(compared),
      `Goes on with: ${chosen.file}.`,
      ...(open.length > 0 ? [`Can't be told from it (${100 * margin}% or less, by lists this quickly found): ${open.map(({ file, gain }) => `${file} (${num(100 * gain, 1)}%)`).join("; ")}.`] : []),
      ...(idle.length > 0 ? [`In slot 1 nothing changes with ${idle.map(nameOf).join(", ")}, but which of two combos lit at once goes first: not searched.`] : []),
    ].join("\n"),
  };
}
