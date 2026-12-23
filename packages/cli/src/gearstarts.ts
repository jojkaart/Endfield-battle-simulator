// The gear loop from several lists (docs/design/gear.md "Ultimates ready together", round 104): the given list and the
// best of its waiting lists (waitinglists.ts), a loop from each, the best end kept. The loop takes the gear on the
// list and the list on the gear in turn, so it can't reach a gear and a list that pay only together.
//
// Each choice has seeds of its own: the waiting lists' screen from SCREEN_SEED, the loops' ends from CHOICE_SEED; the
// result is told on the loop's own final seeds (gearloop.ts FINAL_SEED), where no choice was made.

import { Attr, resolveRuleList, type Build, type GameData, type RuleList, type TimelineScenario } from "@efsim/engine";
import { beyondNoise, gearProbes, mvText, paired, playOptionsOf, playSettings, probePiece, seedJobs, wearing } from "./diagnose.ts";
import type { GearCandidate } from "./gear.ts";
import { FINAL_SEED, gearLoop, type GearLoopOptions, type GearLoopResult } from "./gearloop.ts";
import { runRulesJobs, type RulesResult } from "./rulespool.ts";
import { waitingLists, type WaitingList, type WaitingLists } from "./waitinglists.ts";

export const CHOICE_SEED = 4001;
export const SCREEN_SEED = 5001;

type Fight = Omit<TimelineScenario, "rotation">;

export interface GearStartsOptions extends GearLoopOptions {
  /** Waiting lists the loop starts from besides the given one (default 2; 0: none). */
  readonly waiting?: number;
  /** Seeds of the waiting lists' screen (default 32) and of the choice between the loops' ends (default 64). */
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
  readonly runs: number;
}

const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** The fights of one loop: the measured ones took 4,410 and 5,068 (docs/design/gear.md "The gear loop"). */
const LOOP_RUNS = 5000;

/** How long the loops take, from the screen's own pace (`ms` a fight, as many at once as the command has threads). */
export const loopsWords = (loops: number, ms: number): string => `${loops} loop${loops === 1 ? "" : "s"} to run, about ${Math.max(1, Math.round((loops * LOOP_RUNS * ms) / 60_000))} min in all`;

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
  const list = resolveRuleList(data, scenario.team.map((b) => b.operator), rawList);
  const { settings } = playSettings(data, scenario, playOptionsOf(o));
  const fights: readonly Fight[] = [scenario, ...(o.also ? [o.also.scenario] : [])];
  let runs = 0;
  /** Each setup's runs per start, on n seeds from `first`; `lines`: operators with one line of efficiency more. */
  const play = async (setups: readonly { readonly team: readonly Build[]; readonly list: RuleList }[], n: number, first: number, what: string, lines: readonly string[] = []): Promise<RulesResult[][][]> => {
    const p = lines.length ? gearProbes(data).find((x) => x.attr === Attr.UltimateSpGainScalar) : undefined;
    const piece = p ? probePiece(p) : undefined;
    const fightOf = (f: Fight, team: readonly Build[]) => (piece ? lines : []).reduce<Fight>((s, op) => wearing(s, op, [(piece as { id: string }).id]), { ...f, team: [...team] });
    const jobs = setups.flatMap((x) => fights.flatMap((f) => seedJobs(fightOf(f, x.team), x.list, settings, n, piece ? { probes: { [piece.id]: piece } } : {}, first)));
    const res = await runRulesJobs(data, jobs, settings.workers, undefined, what);
    runs += res.length;
    return setups.map((_, i) => fights.map((_f, j) => res.slice((i * fights.length + j) * n, (i * fights.length + j + 1) * n)));
  };
  const objective = (per: readonly (readonly RulesResult[])[]) => (per[0] ?? []).map((_, s) => mean(per.map((r) => (r[s] as RulesResult).sustainedDps)));

  // The waiting lists, in the order they pay once each giver's gear has one efficiency line more: on the gear as it is
  // they mostly lose, and which loses least isn't which wins on the gear the loop ends with (round 104).
  const seeds = o.startSeeds ?? 32;
  const most = o.waiting ?? 2;
  let made: WaitingLists = { givers: [], lists: [], left: [] };
  let main = "";
  let screened: ScreenedList[] = [];
  const t0 = performance.now();
  if (most > 0) {
    const first = (await play([{ team: scenario.team, list }], seeds, SCREEN_SEED, "loop starts"))[0] as RulesResult[][];
    const dealt = (op: string) => first.flat().reduce((a, r) => a + (r.perOperator[op] ?? 0), 0);
    main = scenario.team.map((b) => b.operator).reduce((a, b) => (dealt(b) > dealt(a) ? b : a));
    made = waitingLists(data, scenario, list, main);
    if (made.lists.length) {
      o.progress?.(`gear-loop: ${made.lists.length} waiting lists screened on ${seeds} seeds`);
      const got = await play([{ list }, ...made.lists].map((x) => ({ team: scenario.team, list: x.list })), seeds, SCREEN_SEED, "loop starts", made.givers.map((g) => g.operator));
      const base = objective(got[0] as RulesResult[][]);
      screened = made.lists
        .map((l, i) => ({ ...l, ...paired(base, objective(got[i + 1] as RulesResult[][])) }))
        .sort((a, b) => b.gain - a.gain)
        .map((l, i) => ({ ...l, start: i < most }));
    }
  }

  const { waiting: _w, startSeeds: _s, choiceSeeds: _c, ...loop } = o;
  const loops: { text: string; result: GearLoopResult }[] = [];
  const starts = [{ text: "the given list", list }, ...screened.filter((x) => x.start)];
  if (runs > 0) o.progress?.(`gear-loop: ${loopsWords(starts.length, (performance.now() - t0) / runs)}`);
  for (const s of starts) {
    o.progress?.(`gear-loop from ${s.text}`);
    const result = await gearLoop(data, scenario, s.list, candidates, loop);
    runs += result.runs;
    loops.push({ text: s.text, result });
  }
  if (loops.length === 1) {
    const only = loops[0] as (typeof loops)[number];
    return { main, givers: made.givers, screened, left: made.left, ends: [{ ...only, gain: 0, se: 0 }], kept: 0, result: only.result, runs };
  }

  const n = o.choiceSeeds ?? 64;
  o.progress?.(`gear-loop: the ${loops.length} ends against each other on ${n} seeds from ${CHOICE_SEED}`);
  const at = (await play(loops.map((l) => l.result), n, CHOICE_SEED, "loop choice")).map(objective);
  const ends = loops.map((l, i): LoopEnd => ({ ...l, ...(i === 0 ? { gain: 0, se: 0 } : paired(at[0] as number[], at[i] as number[])) }));
  const kept = keptEnd(ends);
  const end = (ends[kept] as LoopEnd).result;
  if (kept === 0) return { main, givers: made.givers, screened, left: made.left, ends, kept, result: end, runs };

  // A loop from a waiting list tells its gain over that list: here it is told over the given one.
  const [was, is] = (await play([{ team: scenario.team, list }, end], end.gain.seeds, FINAL_SEED, "loop final")) as [RulesResult[][], RulesResult[][]];
  const gain = {
    ...paired(objective(was), objective(is)),
    start: mean(objective(was)),
    final: mean(objective(is)),
    seeds: end.gain.seeds,
    perStart: end.gain.perStart.map((p, j) => {
      const [a, b] = [was, is].map((x) => (x[j] as RulesResult[]).map((r) => r.sustainedDps)) as [number[], number[]];
      return { label: p.label, ...paired(a, b), start: mean(a), final: mean(b) };
    }),
  };
  return { main, givers: made.givers, screened, left: made.left, ends, kept, result: { ...end, startList: list, gain }, runs };
}

/** What the loop started from and which end it kept, before the kept loop's own report (gearloop.ts formatGearLoop). */
export function formatStarts(data: GameData, r: GearStartsResult): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  if (!r.main) return [];
  if (r.givers.length === 0) return [`No teammate's ultimate buffs ${name(r.main)}'s (the most damage), so no list that waits for it was tried.`, ""];
  const lines = [`Lists that wait for ${name(r.main)}'s ultimate (the most damage; its teammates' that buff it: ${r.givers.map((g) => `${name(g.operator)}'s`).join(", ")}), each against the given list with one line of Ultimate Gain Efficiency more on each of those teammates:`];
  for (const s of r.screened) lines.push(`- ${s.text}: ${mvText(s)}${s.start ? ", a loop started from it" : ""}`);
  for (const l of r.left) lines.push(`- no list for ${l}`);
  if (r.ends.length > 1) {
    lines.push("", `The loops' ends against the given list's own end, seeds from ${CHOICE_SEED}:`);
    r.ends.forEach((e, i) => {
      const verdict = i === r.kept ? "kept" : i === 0 ? "not kept" : e.gain > 0 && !beyondNoise(e) ? "better, but within twice the error: not taken" : e.gain > 0 ? "better, but less than the one kept" : "not better";
      lines.push(`- from ${e.text}: ${i === 0 ? "" : `${mvText(e)}, `}${verdict}`);
    });
    lines.push("", `The kept end's loop, from ${(r.ends[r.kept] as LoopEnd).text}:`);
  }
  lines.push("");
  return lines;
}
