// efsim gear-loop: gear and rules optimised in turn under a player profile (docs/design/gear.md "The gear loop"; the
// owner, 2026-12-19: "iteratively optimizes the gear, does another rotation search with the new gear and repeats until
// it settles on either a clearly best set or a stable set of best gear", played as a casual player would). Each round:
// the gear on the current list (gearrules.ts gearOnRules: the candidates per operator and slot, coordinate ascent, a
// change kept only beyond the noise and not worse on the second start), then the list re-searched with that gear
// (guided.ts guidedSearch, kept only when confirmed on its own fresh seeds), both under the same profile; until a
// round changes neither, or a round's gear and list were seen before (a cycle). Then the final setup against the start
// on seeds no choice was made on (FINAL_SEED…, both starts' mean), and for each operator the loadouts the last ascent
// couldn't tell from the chosen one, played against it there: one clear best, or the set statistically tied with it.

import { writeFileSync } from "node:fs";
import { resolveRuleList, type Build, type GameData, type PlayerProfile, type RuleList, type TimelineScenario } from "@efsim/engine";
import { beyondNoise, mvText, paired, playOptionsOf, playSettings, seedJobs, type PlayOptions } from "./diagnose.ts";
import { describeGear, type GearCandidate } from "./gear.ts";
import { formatShortlists, gearOnRules, type RuleGearOptions, type RuleGearResult, type RuleGearRow } from "./gearrules.ts";
import { guidedOutList, guidedSearch, ruleListDiff, type GuidedOptions, type GuidedResult } from "./guided.ts";
import { hardCueLines, playerWords } from "./player.ts";
import { codeProvenance } from "./provenance.ts";
import { ruleListText } from "./rules.ts";
import { num } from "./format.ts";
import { censusPhase, runRulesJobs } from "./rulespool.ts";

/** The first seed of the loop's final comparisons: past the ascent's (1…), the checks' (1001…) and the guided search's confirmation (2001…). */
export const FINAL_SEED = 3001;

/** The loop's options; its PlayOptions go to the gear ascent, the guided search and the final comparisons alike. */
export interface GearLoopOptions extends PlayOptions {
  /** Rounds of gear then list at most (default 3). */
  readonly rounds?: number;
  readonly keep?: ReadonlySet<string>;
  /** The team's second start (the zero-energy companion): the gear's veto, the list's objective, the final comparison's. */
  readonly also?: { readonly scenario: Omit<TimelineScenario, "rotation">; readonly label: string };
  /** The gear ascent's settings (gearOnRules; default 6 seeds, 2 passes, no diagnosis after). */
  readonly gear?: Pick<RuleGearOptions, "seeds" | "passes" | "generated" | "sets" | "screenSeeds" | "maxSeeds" | "marginalSeeds" | "slotTop">;
  /** The guided search's settings (guidedSearch; default 3 rounds, 16 candidates, 24 confirm seeds, 32 verify seeds; 0 rounds: no list search). */
  readonly guided?: Pick<GuidedOptions, "census" | "rounds" | "screenSeeds" | "screenFirst" | "confirmFirst" | "confirmSeeds" | "maxSeeds" | "candidates" | "random" | "extend" | "verifySeeds">;
  /** Seeds of the final comparisons (default 32). */
  readonly finalSeeds?: number;
  /** Runner-up loadouts per operator played against the chosen one at the end (default 2). */
  readonly ties?: number;
  readonly progress?: (line: string) => void;
}

export interface GearLoopRound {
  readonly round: number;
  readonly gear: RuleGearResult;
  /** The guided search on the round's gear; null when it didn't run. */
  readonly guided: GuidedResult | null;
  /** The earlier round whose search had the same gear and list (guidedSearch is deterministic): its result, not played again. */
  readonly guidedFrom?: number;
  /** The list the round ends with (the guided one when confirmed, else the round's start). */
  readonly list: RuleList;
  readonly team: readonly Build[];
  readonly gearChanged: boolean;
  readonly listChanged: boolean;
}

/** One loadout against the chosen one on the final seeds: tied (within the noise) or worse. */
export interface LoopAlternative {
  readonly operator: string;
  readonly gear: readonly string[];
  readonly sources: readonly string[];
  readonly gain: number;
  readonly se: number;
  readonly tied: boolean;
}

export interface GearLoopResult {
  readonly rounds: readonly GearLoopRound[];
  /** Why it stopped: `settled` (a round changed nothing), `cycle` (back to an earlier round's setup), `rounds` (the limit). */
  readonly stop: "settled" | "cycle" | "rounds";
  readonly startTeam: readonly Build[];
  readonly startList: RuleList;
  readonly team: readonly Build[];
  readonly list: RuleList;
  /** Final against start on the final seeds: the starts' mean per seed, and each start's own. */
  readonly gain: { readonly gain: number; readonly se: number; readonly start: number; readonly final: number; readonly seeds: number; readonly perStart: readonly { readonly label: string; readonly gain: number; readonly se: number; readonly start: number; readonly final: number }[] };
  readonly alternatives: readonly LoopAlternative[];
  readonly starts: readonly string[];
  readonly player?: PlayerProfile;
  readonly reaction: number;
  readonly runs: number;
  readonly secondsTaken: number;
  readonly code: string;
}

const key = (gear: readonly string[]) => [...gear].sort().join("+");
const teamKey = (team: readonly Build[]) => team.map((b) => key(b.gear.map((g) => `${g.id}:${g.artifice.join("")}`))).join("|");
const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** The loop (see the file's comment). `candidates`: the logs' and a file's loadouts (gear.ts gearCandidates). */
export async function gearLoop(data: GameData, scenario: Omit<TimelineScenario, "rotation">, rawList: RuleList, candidates: ReadonlyMap<string, readonly GearCandidate[]>, o: GearLoopOptions = {}): Promise<GearLoopResult> {
  const t0 = performance.now();
  const ops = scenario.team.map((b) => b.operator);
  const startList = resolveRuleList(data, ops, rawList);
  const common = playOptionsOf(o);
  const withTeam = (team: readonly Build[]) => ({ ...scenario, team: [...team] });
  const alsoWith = (team: readonly Build[]) => (o.also ? { also: { scenario: { ...o.also.scenario, team: [...team] }, label: o.also.label } } : {});
  let team: readonly Build[] = scenario.team;
  let list = startList;
  const seen = new Set([`${teamKey(team)}#${JSON.stringify(list)}`]);
  const rounds: GearLoopRound[] = [];
  // The guided searches by their gear and list (round 81 C: a loop whose first round's list isn't confirmed and whose
  // second round's ascent keeps the gear searched the same list on the same gear twice). guidedSearch is deterministic
  // (its seeds, its random edits' stream), so a search on a setup seen before is that one's result.
  const searched = new Map<string, { round: number; guided: GuidedResult }>();
  let runs = 0;
  let stop: GearLoopResult["stop"] = "rounds";
  for (let round = 1; round <= (o.rounds ?? 3); round++) {
    o.progress?.(`gear-loop round ${round}: the gear on the current list`);
    // The ascent's batches name nothing (gearrules.ts): the census reports them under this phase (rulespool.ts observeBatches).
    censusPhase("gear ascent");
    const gear = await gearOnRules(data, withTeam(team), list, candidates, { seeds: 6, passes: 2, noAfter: true, ...o.gear, ...common, ...alsoWith(team), ...(o.keep ? { keep: o.keep } : {}), ...(o.progress ? { progress: (l: string) => o.progress?.(`  ${l}`) } : {}) });
    runs += gear.runs;
    censusPhase("other");
    const gearChanged = teamKey(gear.team) !== teamKey(team);
    team = gear.team;
    let guided: GuidedResult | null = null;
    let next = list;
    let guidedFrom: number | undefined;
    if ((o.guided?.rounds ?? 3) > 0) {
      const setup = `${teamKey(team)}#${JSON.stringify(list)}`;
      const seenSearch = searched.get(setup);
      if (seenSearch) {
        o.progress?.(`gear-loop round ${round}: the same gear and list as round ${seenSearch.round}: its search's result`);
        guided = seenSearch.guided;
        guidedFrom = seenSearch.round;
      } else {
        o.progress?.(`gear-loop round ${round}: the list re-searched with that gear`);
        guided = await guidedSearch(data, withTeam(team), list, { rounds: 3, candidates: 16, confirmSeeds: 24, verifySeeds: 32, checkSeeds: 0, ...o.guided, ...common, ...alsoWith(team), ...(o.progress ? { progress: (l: string) => o.progress?.(`  ${l}`) } : {}) });
        runs += guided.runs;
        searched.set(setup, { round, guided });
      }
      if (guided.verify?.confirmed) next = resolveRuleList(data, ops, guidedOutList(guided));
    }
    const listChanged = JSON.stringify(next) !== JSON.stringify(list);
    list = next;
    rounds.push({ round, gear, guided, ...(guidedFrom !== undefined ? { guidedFrom } : {}), list, team, gearChanged, listChanged });
    if (!gearChanged && !listChanged) {
      stop = "settled";
      break;
    }
    const k = `${teamKey(team)}#${JSON.stringify(list)}`;
    if (seen.has(k)) {
      stop = "cycle";
      break;
    }
    seen.add(k);
  }
  // The final comparisons, on seeds no choice was made on: each setup on every start, scored per seed by the starts' mean.
  const n = o.finalSeeds ?? 32;
  const { settings } = playSettings(data, scenario, playOptionsOf(o));
  const starts = [{ label: "the given start", scenario: scenario as Omit<TimelineScenario, "rotation"> }, ...(o.also ? [{ label: o.also.label, scenario: o.also.scenario }] : [])];
  const play = async (setups: readonly { team: readonly Build[]; list: RuleList }[]) => {
    const jobs = setups.flatMap((x) => starts.flatMap((st) => seedJobs({ ...st.scenario, team: [...x.team] }, x.list, settings, n, {}, FINAL_SEED)));
    const res = await runRulesJobs(data, jobs, settings.workers, undefined, "loop final");
    runs += res.length;
    return setups.map((_, i) => starts.map((_s, j) => res.slice((i * starts.length + j) * n, (i * starts.length + j + 1) * n).map((r) => r.sustainedDps)));
  };
  const objective = (per: readonly (readonly number[])[]) => Array.from({ length: n }, (_, s) => mean(per.map((p) => p[s] as number)));
  o.progress?.(`gear-loop: the final setup against the start on ${n} seeds from ${FINAL_SEED}`);
  // A loop that changed nothing plays the start once: the same setup's runs are the same (round 81 C).
  const same = teamKey(team) === teamKey(scenario.team) && JSON.stringify(list) === JSON.stringify(startList);
  const setups = await play(same ? [{ team: scenario.team, list: startList }] : [{ team: scenario.team, list: startList }, { team, list }]);
  const a = setups[0] as number[][];
  const b = setups[same ? 0 : 1] as number[][];
  const gain = {
    ...paired(objective(a), objective(b)),
    start: mean(objective(a)),
    final: mean(objective(b)),
    seeds: n,
    perStart: starts.map((st, j) => ({ label: st.label, ...paired(a[j] as number[], b[j] as number[]), start: mean(a[j] as number[]), final: mean(b[j] as number[]) })),
  };
  // Each operator's runner-ups from the last ascent (not worse beyond its noise there) against the chosen loadout.
  const last = rounds[rounds.length - 1]?.gear;
  const plan: { operator: string; row: RuleGearRow }[] = [];
  for (const [op, rows] of last?.tables ?? []) {
    const chosen = key(team.find((x) => x.operator === op)?.gear.map((g) => g.id) ?? []);
    for (const row of rows.filter((r) => key(r.gear) !== chosen && r.gain > -2 * r.se).slice(0, o.ties ?? 2)) plan.push({ operator: op, row });
  }
  const alternatives: LoopAlternative[] = [];
  if (plan.length) {
    o.progress?.(`gear-loop: ${plan.length} runner-up loadout${plan.length === 1 ? "" : "s"} against the chosen gear on ${n} seeds`);
    const swapped = plan.map(({ operator, row }) => team.map((x) => (x.operator === operator ? { ...x, gear: row.gear.map((id) => ({ id, artifice: [3, 3, 3] as const })) } : x)));
    const got = await play(swapped.map((t) => ({ team: t, list })));
    plan.forEach(({ operator, row }, i) => {
      const g = paired(objective(b), objective(got[i] as number[][]));
      alternatives.push({ operator, gear: row.gear, sources: row.sources, ...g, tied: !beyondNoise(g) });
    });
  }
  return { rounds, stop, startTeam: scenario.team, startList, team, list, gain, alternatives, starts: starts.map((s) => s.label), ...(o.player ? { player: o.player } : {}), reaction: settings.reaction, runs, secondsTaken: (performance.now() - t0) / 1000, code: codeProvenance() };
}

const pm = (m: { readonly gain: number; readonly se: number }) => mvText(m);

/** The result as text: the rounds, why it stopped, the gain, per operator the chosen gear with its runner-ups, the list's hard cues. */
export function formatGearLoop(data: GameData, r: GearLoopResult, title: string): string {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const lines = [title, `${r.code}; ${playerWords(r.player, r.reaction)}; ${r.runs} runs in ${(r.secondsTaken / 60).toFixed(0)} min.`, ""];
  for (const rd of r.rounds) {
    const changes = rd.gear.changes.map((c) => `${name(c.operator)} ${describeGear(data, c.from)} → ${describeGear(data, c.to)} (${pm(c)})`);
    lines.push(`Round ${rd.round}: gear ${changes.length ? changes.join("; ") : "unchanged"}${rd.gear.confirm ? ` (on fresh seeds ${pm(rd.gear.confirm)})` : ""}.`);
    if (rd.guided) {
      const v = rd.guided.verify;
      const kept = rd.guided.rounds.filter((x) => x.kept).map((x) => x.kept?.text ?? "");
      if (rd.guidedFrom !== undefined) lines.push(`  list: the same gear and list as round ${rd.guidedFrom}, so its search's result (not played again):`);
      lines.push(`  list: ${kept.length ? `${kept.length} edit${kept.length === 1 ? "" : "s"} kept (${kept.join("; ")})` : "no edit kept"}${v ? `, ${v.confirmed ? "confirmed" : "not confirmed, so not taken"} on ${v.seeds} seeds from ${v.first} (${pm(v)})` : ""}.`);
    }
  }
  lines.push("", { settled: "Settled: the last round changed neither the gear nor the list.", cycle: "Stopped on a cycle: the last round came back to an earlier round's gear and list.", rounds: "Stopped at the round limit: the last round still changed something (more rounds may move it further)." }[r.stop]);
  const g = r.gain;
  lines.push("", `Against the start (the scenario's gear and the given list), ${g.seeds} seeds from ${FINAL_SEED} (no choice was made on them)${r.starts.length > 1 ? ", the mean of both starts per seed" : ""}: ${num(Math.round(g.start), 0)} → ${num(Math.round(g.final), 0)} sustained DPS, ${pm(g)}${beyondNoise(g) ? "" : " (within the noise)"}.`);
  for (const p of g.perStart) lines.push(`  ${p.label}: ${num(Math.round(p.start), 0)} → ${num(Math.round(p.final), 0)}, ${pm(p)}`);
  lines.push("", "The gear per operator (the chosen loadout, then each runner-up of the last ascent against it on the same seeds):");
  for (const b of r.team) {
    const was = r.startTeam.find((x) => x.operator === b.operator);
    const changed = key(was?.gear.map((x) => x.id) ?? []) !== key(b.gear.map((x) => x.id));
    lines.push(`- ${name(b.operator)}: ${describeGear(data, b.gear.map((x) => x.id))}${changed ? ` (was ${describeGear(data, was?.gear.map((x) => x.id) ?? [])})` : " (the scenario's)"}`);
    for (const a of r.alternatives.filter((x) => x.operator === b.operator)) lines.push(`    ${a.tied ? "tied" : "worse"}: ${describeGear(data, a.gear)}, ${pm(a)} (${a.sources.join("; ")})`);
  }
  const tied = r.alternatives.filter((a) => a.tied);
  lines.push("", tied.length ? `Not one clear best: ${tied.length} loadout${tied.length === 1 ? "" : "s"} tied with the chosen one (within twice the standard error): the chosen gear and ${tied.map((a) => `${name(a.operator)}'s ${describeGear(data, a.gear)}`).join(", ")} are the set of best gear.` : "One clear best: every runner-up played is worse beyond the noise (or none was close).");
  const lastGear = r.rounds[r.rounds.length - 1]?.gear;
  if (lastGear) lines.push("", "The last round's shortlists:", ...formatShortlists(data, lastGear));
  const diff = ruleListDiff(data, r.startList, r.list);
  lines.push("", "The final list against the given one:", ...(diff.length ? diff.map((l) => `  ${l}`) : ["  the same"]));
  if (r.player) {
    const hard = hardCueLines(r.player, r.list);
    lines.push("", hard.length ? `Cues this player watches badly: ${hard.join("; ")} (a dodge missed while looking isn't modelled: prefer a list without them at the same damage).` : "Cues: none of the hard classes (no corner bar, no timer).");
  }
  return lines.join("\n");
}

/** Writes the final list in the examples' form (never over an example: the caller checks the path). */
export function writeLoopList(data: GameData, r: GearLoopResult, out: string, from: string): void {
  const how = `Found by efsim gear-loop from ${from} (${r.player ? `player ${r.player.name}` : "player tight"}; ${r.rounds.length} round${r.rounds.length === 1 ? "" : "s"}, ${r.stop}; with the gear the loop chose: ${r.team.map((b) => `${data.operators[b.operator]?.name ?? b.operator} ${describeGear(data, b.gear.map((g) => g.id))}`).join("; ")}): ${mvText(r.gain)} over the start on ${r.gain.seeds} seeds from ${FINAL_SEED}.`;
  writeFileSync(out, ruleListText(data, r.list, [r.startList.description, how].filter(Boolean).join(" ")));
}
