// The gear loop from several lists (docs/design/gear.md "Ultimates ready together", round 104): the given list and the
// best of its waiting lists (waitinglists.ts), a loop from each, the best end kept. The loop takes the gear on the
// list and the list on the gear in turn, so it can't reach a gear and a list that pay only together.
//
// Each choice has seeds of its own: the waiting lists' screen from SCREEN_SEED, the loops' ends from CHOICE_SEED; the
// result is told on the loop's own final seeds (gearloop.ts FINAL_SEED), where no choice was made.

import { Attr, resolveRuleList, type Build, type GameData, type ResolvedRuleList, type RuleList, type TimelineScenario } from "@efsim/engine";
import { beyondNoise, gearProbes, mvText, paired, playOptionsOf, playSettings, probePiece, wearing, type Probe } from "./diagnose.ts";
import type { GearCandidate } from "./gear.ts";
import { FINAL_SEED, gearLoop, type GearLoopOptions, type GearLoopResult } from "./gearloop.ts";
import { exampleChecks, SearchRuns, type ListRun } from "./ruleruns.ts";
import { waitingLists, type WaitingList, type WaitingLists } from "./waitinglists.ts";

export const CHOICE_SEED = 4001;
export const SCREEN_SEED = 5001;

type Fight = Omit<TimelineScenario, "rotation">;

export interface GearStartsOptions extends GearLoopOptions {
  /** Waiting lists the loop starts from besides the given one (default 0: none, for the time each takes). */
  readonly waiting?: number;
  /** Seeds of the waiting lists' screen (default 128) and of the choice between the loops' ends (default 256). */
  readonly startSeeds?: number;
  readonly choiceSeeds?: number;
}

/** A waiting list as screened: its gain over the given list, both with one line of efficiency more on every giver. */
export interface ScreenedList extends WaitingList {
  readonly gain: number;
  readonly se: number;
  /** Whether the loop starts from it. */
  readonly start: boolean;
}

/** One loop's end; `gain`: against the given list's own end, on the choice's seeds (that end itself: 0). */
export interface LoopEnd {
  readonly text: string;
  readonly result: GearLoopResult;
  readonly gain: number;
  readonly se: number;
}

export interface GearStartsResult {
  /** The operator with the most damage when the given list is played. */
  readonly main: string;
  readonly givers: WaitingLists["givers"];
  readonly screened: readonly ScreenedList[];
  readonly left: WaitingLists["left"];
  readonly ends: readonly LoopEnd[];
  /** The end kept (an index of `ends`), with its gain told against the given gear and list. */
  readonly kept: number;
  readonly result: GearLoopResult;
  /** Of everything: the lists' screen, every loop and the choice (the result's own are its loop's alone). */
  readonly runs: number;
  readonly secondsTaken: number;
}

const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;


/**
 * The end to keep: the given list's (the first) unless another beats it by more than twice the error; of those, the
 * largest gain. A better end within the error is told, not taken.
 */
export function keptEnd(ends: readonly { readonly gain: number; readonly se: number }[]): number {
  let best = 0;
  ends.forEach((e, i) => {
    if (i > 0 && e.gain > 0 && beyondNoise(e) && (best === 0 || e.gain > (ends[best] as { gain: number }).gain)) best = i;
  });
  return best;
}

/** The loop from the given list and its best waiting lists (see the file's comment). */
export async function gearLoopFromStarts(data: GameData, scenario: Fight, rawList: RuleList, candidates: ReadonlyMap<string, readonly GearCandidate[]>, o: GearStartsOptions = {}): Promise<GearStartsResult> {
  const t0 = performance.now();
  const list = resolveRuleList(data, scenario.team.map((b) => b.operator), rawList);
  const { settings } = playSettings(data, scenario, playOptionsOf(o));
  const fights: readonly Fight[] = [scenario, ...(o.also ? [o.also.scenario] : [])];
  const line = probePiece(gearProbes(data).find((x) => x.attr === Attr.UltimateSpGainScalar) as Probe);
  const core = new SearchRuns({ ...data, gear: { ...data.gear, [line.id]: line } }, settings);
  core.refuse(fights, list);
  let looped = 0;
  const spent = () => ({ runs: looped + core.count, secondsTaken: (performance.now() - t0) / 1000 });
  /** A setup's runs per start, on n seeds from `first`; `lines`: operators with one line of efficiency more. */
  const play = (team: readonly Build[], played: ResolvedRuleList, n: number, first: number, lines: readonly string[] = []): ListRun[][] =>
    fights.map((f) => core.play(lines.reduce<Fight>((s, op) => wearing(s, op, [line.id]), { ...f, team: [...team] }), played, n, first));
  const objective = (per: readonly (readonly ListRun[])[]) => (per[0] ?? []).map((_, s) => mean(per.map((r) => (r[s] as ListRun).dps)));

  // The waiting lists, in the order they pay once each giver's gear has one efficiency line more: on the gear as it is
  // they mostly lose, and which loses least isn't which wins on the gear the loop ends with (round 104).
  const seeds = o.startSeeds ?? 128;
  const most = o.waiting ?? 0;
  let made: WaitingLists = { givers: [], lists: [], left: [] };
  let main = "";
  let screened: ScreenedList[] = [];
  if (most > 0) {
    const first = play(scenario.team, list, seeds, SCREEN_SEED);
    const dealt = (op: string) => first.flat().reduce((a, r) => a + (r.perOperator[op] ?? 0), 0);
    main = scenario.team.map((b) => b.operator).reduce((a, b) => (dealt(b) > dealt(a) ? b : a));
    const all = waitingLists(data, scenario, list, main);
    // The list search keeps no edit that fails the example checks more often than the list it is given: nor may that one.
    const failing = (l: ResolvedRuleList) => exampleChecks(data, scenario, o.also?.scenario, l, { fight: settings }).filter((cuts) => cuts.length > 0).length;
    const given = all.lists.length ? failing(list) : 0;
    const sound = all.lists.filter((l) => failing(l.list) <= given);
    made = { ...all, lists: sound, left: [...all.left, ...all.lists.filter((l) => !sound.includes(l)).map((l) => `${l.text}: it cuts an operator's own ultimate short more often than the given list`)] };
    if (made.lists.length) {
      o.progress?.(`gear-loop: ${made.lists.length} waiting lists screened on ${seeds} seeds`);
      const lined = (x: ResolvedRuleList) => objective(play(scenario.team, x, seeds, SCREEN_SEED, made.givers.map((g) => g.operator)));
      const base = lined(list);
      screened = made.lists
        .map((l) => ({ ...l, ...paired(base, lined(l.list)) }))
        .sort((a, b) => b.gain - a.gain)
        .map((l, i) => ({ ...l, start: i < most }));
    }
  }

  const { waiting: _w, startSeeds: _s, choiceSeeds: _c, ...loop } = o;
  const loops: { text: string; result: GearLoopResult }[] = [];
  const starts = [{ text: "the given list", list }, ...screened.filter((x) => x.start)];
  for (const [i, s] of starts.entries()) {
    const took = loops[i - 1]?.result.secondsTaken;
    o.progress?.(`gear-loop ${i + 1} of ${starts.length}, from ${s.text}${took === undefined ? "" : ` (the one before took ${(took / 60).toFixed(0)} min)`}`);
    const result = await gearLoop(data, scenario, s.list, candidates, loop);
    looped += result.runs;
    loops.push({ text: s.text, result });
  }
  if (loops.length === 1) {
    const only = loops[0] as (typeof loops)[number];
    return { main, givers: made.givers, screened, left: made.left, ends: [{ ...only, gain: 0, se: 0 }], kept: 0, result: only.result, ...spent() };
  }

  const n = o.choiceSeeds ?? 256;
  o.progress?.(`gear-loop: the ${loops.length} ends against each other on ${n} seeds from ${CHOICE_SEED}`);
  const at = loops.map((l) => objective(play(l.result.team, l.result.list, n, CHOICE_SEED)));
  const ends = loops.map((l, i): LoopEnd => ({ ...l, ...(i === 0 ? { gain: 0, se: 0 } : paired(at[0] as number[], at[i] as number[])) }));
  const kept = keptEnd(ends);
  const end = (ends[kept] as LoopEnd).result;
  if (kept === 0) return { main, givers: made.givers, screened, left: made.left, ends, kept, result: end, ...spent() };

  // A loop from a waiting list tells its gain over that list: here it is told over the given one.
  const was = play(scenario.team, list, end.gain.seeds, FINAL_SEED);
  const is = play(end.team, end.list, end.gain.seeds, FINAL_SEED);
  const gain = {
    ...paired(objective(was), objective(is)),
    start: mean(objective(was)),
    final: mean(objective(is)),
    seeds: end.gain.seeds,
    perStart: end.gain.perStart.map((p, j) => {
      const [a, b] = [was, is].map((x) => (x[j] as ListRun[]).map((r) => r.dps)) as [number[], number[]];
      return { label: p.label, ...paired(a, b), start: mean(a), final: mean(b) };
    }),
  };
  return { main, givers: made.givers, screened, left: made.left, ends, kept, result: { ...end, startList: list, gain }, ...spent() };
}

/** What the loop started from and which end it kept, before the kept loop's own report (gearloop.ts formatGearLoop). */
export function formatStarts(data: GameData, r: GearStartsResult): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  if (!r.main) return [];
  if (r.givers.length === 0) return [`No teammate's ultimate buffs ${name(r.main)}'s (the most damage), so no list that waits for it was tried.`, ""];
  const lines = [`Lists that wait for ${name(r.main)}'s ultimate (the most damage; its teammates' that buff it: ${r.givers.map((g) => `${name(g.operator)}'s`).join(", ")}), each against the given list with one line of Ultimate Gain Efficiency more on each of those teammates:`];
  for (const s of r.screened) lines.push(`- ${s.text}: ${mvText(s)}${s.start ? ", a loop started from it" : ""}`);
  for (const l of r.left) lines.push(`- not tried: ${l}`);
  if (r.ends.length > 1) {
    lines.push("", `The loops' ends against the given list's own end, seeds from ${CHOICE_SEED}:`);
    r.ends.forEach((e, i) => {
      const verdict = i === r.kept ? "kept" : i === 0 ? "not kept" : e.gain > 0 && !beyondNoise(e) ? "better, but within twice the error: not taken" : e.gain > 0 ? "better, but less than the one kept" : "not better";
      lines.push(`- from ${e.text}: ${i === 0 ? "" : `${mvText(e)}, `}${verdict}`);
    });
    lines.push("", `The whole command: ${r.runs} runs in ${(r.secondsTaken / 60).toFixed(0)} min, the ${r.ends.length} loops, the lists' screen and the choice between the ends. The kept end's loop alone, from ${(r.ends[r.kept] as LoopEnd).text}:`);
  }
  lines.push("");
  return lines;
}
