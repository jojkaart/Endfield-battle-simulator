// Made-up kits (scripts/lean-kits.ts) for a rule's test (tests/lean-rules.test.ts, tests/lean-player.test.ts), played by
// the lean core and by the engine: both must come to the same landings and state.
import { FPS, PLAYER_PROFILES, playRules, type CueClass, type CueDelay, type PlayerProfile, type PolicyRule, type PolicyStep, type RuleList } from "@efsim/engine";
import { ComparedFight, compileRules, energyAtStart, type Player } from "@efsim/lean";
import { expect } from "vitest";
import { IDS, fightOf, playBoth, type Kit, type More, type Name, type Presses } from "../../scripts/lean-kits.ts";

export { IDS, gives, hitOf, inflict, onCast, raises, strike, when, type Act, type Kit } from "../../scripts/lean-kits.ts";

/** Its frame; the hit by its skill or trigger and its place ("a.strike 1"), or the status whose damage it is; what it does against a hit of 100% ATK without a modifier. */
export type Landed = readonly [frame: number, what: string, damage: number];

/** The parts of the core's state a rule's test looks at. */
export interface EndState {
  readonly buffs: { readonly active: readonly { readonly ends: number }[] };
  readonly sp: { readonly amount: number; readonly returned: number };
  readonly energy: readonly number[];
  readonly stacks: { readonly counts: readonly number[] };
  readonly windows: { readonly open: readonly ({ readonly until: number } | null)[] };
  readonly stagger: { readonly bar: number; readonly staggered_until: number | null };
  readonly statuses: {
    readonly infliction: { readonly element: string; readonly stacks: number; readonly ends: number } | null;
    readonly vulnerable: { readonly stacks: number; readonly ends: number } | null;
    readonly reactions: readonly ({ readonly level: number; readonly ends: number } | null)[];
    readonly breach: { readonly level: number; readonly ends: number } | null;
  };
}

/** Every fight played here so far with the test it is of, for whoever changes them (tests/slow/lean-mutations.test.ts). */
export const madeUpFights: { readonly test: string; readonly model: object; readonly by: Player; readonly energy: readonly number[] }[] = [];
const testNow = () => expect.getState().currentTestName ?? "outside a test";

/** Both engines play the presses, whatever a press would wait for; they must agree on every landing and the end state. */
export function play(kits: Partial<Record<Name, Kit>>, presses: Presses, more: More = {}): { readonly landed: Landed[]; readonly state: EndState } {
  const { model, by, energy, names, report, problems } = playBoth(kits, presses, more);
  madeUpFights.push({ test: testNow(), model, by, energy });
  expect(problems).toEqual([]);
  const landed = (report.statistics.record?.landings ?? []).map(({ frame, source, damage }): Landed => {
    const what = "hit" in source ? hitName(names.hits[source.hit]) : statusName(names.classes[source.status]);
    return [frame, what, Number((damage / UNIT).toFixed(4))];
  });
  return { landed, state: report.endState as EndState };
}

/**
 * Both engines press each step as soon as it can start; the frames it did, which they must agree on. `frames`: the old
 * engine's player looks on every frame (ComparedFight).
 */
export function press(kits: Partial<Record<Name, Kit>>, steps: readonly (readonly [Name, PolicyStep["cast"]])[], more: More = {}, stepping: "events" | "frames" = "events"): string[] {
  return follow(kits, { opener: steps.map(([operator, cast]) => ({ operator, cast })) }, more, STEADY, stepping).presses;
}

/**
 * Plays a cell for every choice of these numbers, and names the first in which the engines part. A rule of frames goes
 * wrong where two of its numbers meet, which chance seldom draws: give each before, at, inside and after the others.
 */
export function grid<Axis extends string>(axes: Readonly<Record<Axis, readonly number[]>>, plays: (cell: Readonly<Record<Axis, number>>) => unknown): void {
  let cells = [{}] as Readonly<Record<Axis, number>>[];
  for (const [axis, values] of Object.entries<readonly number[]>(axes)) cells = cells.flatMap((cell) => values.map((value) => ({ ...cell, [axis]: value })));
  for (const cell of cells) {
    try {
      plays(cell);
    } catch (error) {
      throw new Error(`in the cell ${JSON.stringify(cell)}: ${(error as Error).message}`, { cause: error });
    }
  }
}

/** A rule list for made-up kits: its operators are "a" and "b", a skill's label is its id. */
export interface Rules {
  readonly opener?: readonly PolicyStep[];
  readonly rules?: readonly PolicyRule[];
}

/** With the operators' ids. */
export function listOf({ opener = [], rules = [] }: Rules): RuleList {
  // They are the only values of a list that are a name alone.
  const named = (key: string, value: unknown) => (key !== "shows" && (value === "a" || value === "b") ? IDS[value] : value);
  return JSON.parse(JSON.stringify({ opener, rules }), named) as RuleList;
}

/** The frames STEADY takes to notice something. */
const FRAMES: Record<CueClass, number> = { icon: 10, ultimate: 20, gauge: 30, corner: 60, stagger: 15, status: 25, mental: 50, timer: 10, windup: 10 };
const delays = Object.entries(FRAMES).map(([cls, frames]): [string, CueDelay] => [cls, { median: frames / FPS, sigma: 0, miss: 0, missMedian: 0, missSigma: 0 }]);

/** A player who always takes as long over a kind of thing, and counts right. */
export const STEADY: PlayerProfile = { name: "steady", delays: Object.fromEntries(delays) as PlayerProfile["delays"], timerError: 0, maxSeconds: 15 };
/** One who doesn't. */
export const CASUAL = PLAYER_PROFILES["casual"] as PlayerProfile;

/** Both engines follow a rule list; what was pressed and when ("15 a.strike"), and how often the player gave up. */
export function follow(kits: Partial<Record<Name, Kit>>, { opener = [], rules = [] }: Rules, more: More = {}, player: PlayerProfile | null = STEADY, stepping: "events" | "frames" = "events"): { readonly presses: string[]; readonly givenUp: number } {
  const { data, scenario } = fightOf(kits, more);
  const list = listOf({ opener, rules });
  const fight = new ComparedFight(data, scenario, list, player, stepping);
  const { model, names } = fight.compiled;
  madeUpFights.push({ test: testNow(), model, by: { rules: compileRules(names, list, player) }, energy: energyAtStart(names, scenario) });
  expect(fight.compare(1).problems).toEqual([]);
  const run = playRules(data, scenario, list, { seed: 1, stepping, ...(player && { player }) });
  return { presses: run.rotation.map(({ at, skill }) => `${at} ${skill}`), givenUp: run.givenUp.length };
}

/** What a hit of 100% ATK does without a modifier. */
export const UNIT = 312.58810258171377;

function hitName(hit: { readonly operator: string; readonly skillId: string; readonly hitId: string } | undefined): string {
  if (!hit) return "nothing";
  return `${hit.skillId.replace(IDS.a, "a").replace(IDS.b, "b")} ${hit.hitId}`;
}

function statusName(status: { readonly operator: number; readonly kind: string; readonly element: string } | undefined): string {
  return status ? `${"ab"[status.operator]} ${status.kind} ${status.element}` : "nothing";
}
