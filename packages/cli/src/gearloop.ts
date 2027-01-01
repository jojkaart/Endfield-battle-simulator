// efsim gear-loop: gear and rules optimised in turn under a player profile (docs/design/gear.md "The gear loop"; the
// owner, 2026-12-19: "iteratively optimizes the gear, does another rotation search with the new gear and repeats until
// it settles on either a clearly best set or a stable set of best gear", played as a casual player would). Each round:
// the gear on the current list (gearrules.ts gearOnRules: the candidates per operator and slot, coordinate ascent, a
// change kept only beyond the noise and not worse on the second start), then the list re-searched with that gear
// (guided.ts guidedSearch, kept only when confirmed on its own fresh seeds), both under the same profile; until a
// round's list search and its ascent's last pass change nothing (the next round would play them again), or a round's
// gear and list were seen before (a cycle). Then the final setup against the start
// on seeds no choice was made on (FINAL_SEED…, both starts' mean), for each operator the loadouts the last ascent
// couldn't tell from the chosen one, played against it there: one clear best, or the set statistically tied with it; and
// the new gear taken apart, each operator's change alone and each piece's (gearparts.ts).

import { resolveRuleList, type Build, type GameData, type PlayerProfile, type ResolvedRuleList, type RuleList, type TimelineScenario } from "@efsim/engine";
import { beyondNoise, mvText, paired, playOptionsOf, playSettings, type PlayOptions } from "./diagnose.ts";
import { describeGear, type GearCandidate } from "./gear.ts";
import { gearParts, partForms, partLines, withPart, type PlayedPart } from "./gearparts.ts";
import { formatShortlists, gearOnRules, unseenWords, type RuleGearOptions, type RuleGearResult, type RuleGearRow } from "./gearrules.ts";
import { creditWords, guidedOutList, guidedSearch, objectiveOf, ruleListDiff, type GuidedOptions, type GuidedResult } from "./guided.ts";
import { hardCueLines, playerWords } from "./player.ts";
import { codeProvenance } from "./provenance.ts";
import { foundText, writeRuleList, type TableRow } from "./rules.ts";
import { num } from "./format.ts";
import { SearchRuns, fightWords } from "./ruleruns.ts";

/** The first seed of the loop's final comparisons: past the ascent's (1…), the checks' (1001…) and the guided search's confirmation (2001…). */
export const FINAL_SEED = 3001;
/** Of the final seeds, those a runner-up is played on: enough to tell a loadout clearly worse. */
const TIE_SEEDS = 32;

/** The loop's options; its PlayOptions go to the gear ascent, the guided search and the final comparisons alike. */
export interface GearLoopOptions extends PlayOptions {
  /** Rounds of gear then list at most (default 3). */
  readonly rounds?: number;
  readonly keep?: ReadonlySet<string>;
  /** The team's second start (the zero-energy companion): the gear's veto, the list's objective, the final comparison's. */
  readonly also?: { readonly scenario: Omit<TimelineScenario, "rotation">; readonly label: string };
  /** The gear ascent's settings (gearOnRules; default 6 seeds, 2 passes; no diagnosis after, its gain not told apart). */
  readonly gear?: Pick<RuleGearOptions, "seeds" | "passes" | "generated" | "sets" | "screenSeeds" | "maxSeeds" | "marginalSeeds" | "slotTop">;
  /** The guided search's settings (guidedSearch; default 3 rounds, 24 confirm seeds, 32 verify seeds; 0 rounds: no list search). */
  readonly guided?: Pick<GuidedOptions, "rounds" | "screenSeeds" | "screenFirst" | "confirmSeeds" | "maxSeeds" | "extend" | "verifySeeds">;
  /** Seeds of the end against the start (default 128); the runner-ups play the first TIE_SEEDS of them. */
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
  /** The list the round ends with (the guided one when confirmed and no worse in the example checks, else the round's start). */
  readonly list: ResolvedRuleList;
  readonly team: readonly Build[];
  readonly gearChanged: boolean;
  readonly listChanged: boolean;
}

/** One loadout against the chosen one on the final seeds: tied (within the noise), or by its gain worse or better. */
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
  /** Why it stopped: `settled` (another round would change nothing), `cycle` (back to an earlier round's setup), `rounds` (the limit). */
  readonly stop: "settled" | "cycle" | "rounds";
  readonly startTeam: readonly Build[];
  readonly startList: ResolvedRuleList;
  readonly team: readonly Build[];
  readonly list: ResolvedRuleList;
  /** Final against start on the final seeds: the starts' mean per seed, and each start's own. */
  readonly gain: { readonly gain: number; readonly se: number; readonly start: number; readonly final: number; readonly seeds: number; readonly perStart: readonly { readonly label: string; readonly gain: number; readonly se: number; readonly start: number; readonly final: number }[] };
  readonly alternatives: readonly LoopAlternative[];
  /** Seeds the runner-ups were played on. */
  readonly tieSeeds: number;
  /** Each operator's change of gear alone and each changed piece alone, against the given gear with the final list, on the final seeds; and all of them. */
  readonly parts: { readonly each: readonly PlayedPart[]; readonly all: { readonly gain: number; readonly se: number } };
  readonly starts: readonly string[];
  readonly player?: PlayerProfile;
  readonly reaction: number;
  /** What was played, in words. */
  readonly fight: string;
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
  // (its seeds), so a search on a setup seen before is that one's result.
  const searched = new Map<string, { round: number; guided: GuidedResult }>();
  let runs = 0;
  let stop: GearLoopResult["stop"] = "rounds";
  for (let round = 1; round <= (o.rounds ?? 3); round++) {
    o.progress?.(`gear-loop round ${round}: the gear on the current list`);
    const gear = await gearOnRules(data, withTeam(team), list, candidates, { seeds: 6, passes: 2, noAfter: true, noConfirm: true, ...o.gear, ...common, ...alsoWith(team), ...(o.keep ? { keep: o.keep } : {}), ...(o.progress ? { progress: (l: string) => o.progress?.(`  ${l}`) } : {}) });
    runs += gear.runs;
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
        guided = guidedSearch(data, withTeam(team), list, { rounds: 3, confirmSeeds: 24, verifySeeds: 32, checkSeeds: 0, ...o.guided, ...common, ...alsoWith(team), ...(o.progress ? { progress: (l: string) => o.progress?.(`  ${l}`) } : {}) });
        runs += guided.runs;
        searched.set(setup, { round, guided });
      }
      // As `rules --guided --out` takes one.
      if (guided.verify?.confirmed && guided.checks?.pass) next = guidedOutList(guided);
    }
    const listChanged = JSON.stringify(next) !== JSON.stringify(list);
    list = next;
    rounds.push({ round, gear, guided, ...(guidedFrom !== undefined ? { guidedFrom } : {}), list, team, gearChanged, listChanged });
    if (!listChanged && (gear.settled || !gearChanged)) {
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
  const n = o.finalSeeds ?? 128;
  const { settings } = playSettings(data, scenario, playOptionsOf(o));
  const starts = [{ label: "the given start", scenario: scenario as Omit<TimelineScenario, "rotation"> }, ...(o.also ? [{ label: o.also.label, scenario: o.also.scenario }] : [])];
  const core = new SearchRuns(data, settings);
  const play = (team: readonly Build[], list: ResolvedRuleList, seeds = n) => starts.map((st) => core.dps({ ...st.scenario, team }, list, seeds, FINAL_SEED));
  const objective = (per: readonly (readonly number[])[]) => (per[0] ?? []).map((_, s) => mean(per.map((p) => p[s] as number)));
  o.progress?.(`gear-loop: the final setup against the start on ${n} seeds from ${FINAL_SEED}`);
  // A loop that changed nothing plays the start once: the same setup's runs are the same (round 81 C).
  const same = teamKey(team) === teamKey(scenario.team) && JSON.stringify(list) === JSON.stringify(startList);
  const a = play(scenario.team, startList);
  const b = same ? a : play(team, list);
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
  const tieSeeds = Math.min(TIE_SEEDS, n);
  if (plan.length) {
    o.progress?.(`gear-loop: ${plan.length} runner-up loadout${plan.length === 1 ? "" : "s"} against the chosen gear on ${tieSeeds} seeds`);
    for (const { operator, row } of plan) {
      const swapped = team.map((x) => (x.operator === operator ? { ...x, gear: row.gear.map((id) => ({ id, artifice: [3, 3, 3] as const })) } : x));
      const g = paired(objective(b).slice(0, tieSeeds), objective(play(swapped, list, tieSeeds)));
      alternatives.push({ operator, gear: row.gear, sources: row.sources, ...g, tied: !beyondNoise(g) });
    }
  }
  const apart = gearParts(data, scenario.team, team);
  if (apart.length) o.progress?.(`gear-loop: the new gear taken apart, ${apart.length} case${apart.length === 1 ? "" : "s"} on ${n} seeds`);
  const worn = apart.length ? objective(JSON.stringify(list) === JSON.stringify(startList) ? a : play(scenario.team, list)) : [];
  const parts = { each: apart.map((part) => ({ ...part, ...paired(worn, objective(play(withPart(scenario.team, part), list))) })), all: apart.length ? paired(worn, objective(b)) : { gain: 0, se: 0 } };
  runs += core.count;
  return { rounds, stop, startTeam: scenario.team, startList, team, list, gain, alternatives, tieSeeds, parts, starts: starts.map((s) => s.label), ...(o.player ? { player: o.player } : {}), reaction: settings.reaction, fight: fightWords(settings), runs, secondsTaken: (performance.now() - t0) / 1000, code: codeProvenance() };
}

/** Another team, with a list of its own. */
export type OtherTeam = Pick<TableRow, "label" | "list" | "scenario" | "alsoScenario">;
const fightsOf = ({ scenario, alsoScenario }: OtherTeam) => [scenario, ...(alsoScenario ? [alsoScenario] : [])] as TimelineScenario[];

/** Before the loop, whose result a later refusal would lose. */
export function refuseTeams(data: GameData, teams: readonly OtherTeam[], o: PlayOptions): void {
  for (const other of teams) {
    const [fight] = fightsOf(other) as [TimelineScenario];
    new SearchRuns(data, playSettings(data, fight, playOptionsOf(o)).settings).refuse(fightsOf(other), resolveRuleList(data, fight.team.map(({ operator }) => operator), other.list));
  }
}

/** The loop's new gear taken apart once more in another team, for whoever of it is there: a piece's worth is a team's (docs/design/gear.md "Which piece to farm"). */
export function partsInTeam(data: GameData, { parts: { each }, team, gain: { seeds } }: Pick<GearLoopResult, "parts" | "team" | "gain">, other: OtherTeam, o: PlayOptions): string[] {
  const fights = fightsOf(other);
  const [fight] = fights as [TimelineScenario];
  const newGear = new Map(team.filter(({ operator }) => each.some((part) => part.operator === operator)).map(({ operator, gear }) => [operator, gear]));
  const after = fight.team.map((build) => ({ ...build, gear: newGear.get(build.operator) ?? build.gear }));
  const apart = gearParts(data, fight.team, after);
  if (apart.length === 0) return [`In ${other.label} it changes nothing: nobody there would wear a new piece.`];
  const list = resolveRuleList(data, fight.team.map(({ operator }) => operator), other.list);
  const core = new SearchRuns(data, playSettings(data, fight, playOptionsOf(o)).settings);
  const deals = (builds: readonly Build[]) => objectiveOf(fights.map((one) => core.play({ ...one, team: [...builds] }, list, seeds, FINAL_SEED)));
  const worn = deals(fight.team);
  return partLines(data, apart.map((part) => ({ ...part, ...paired(worn, deals(withPart(fight.team, part))) })), paired(worn, deals(after)), seeds, FINAL_SEED, other.label);
}

const pm = (m: { readonly gain: number; readonly se: number }) => mvText(m);

/**
 * The result as text: the rounds, why it stopped, the gain, per operator the chosen gear with its runner-ups, the new gear
 * taken apart, the list's hard cues. `files`: of the given gear and the final list, for the parts as cases of a forms file.
 */
export function formatGearLoop(data: GameData, r: GearLoopResult, title: string, files?: { readonly scenario: string; readonly rules: string }): string {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const lines = [title, `${r.code}; ${r.fight}; ${playerWords(r.player, r.reaction)}; ${r.runs} runs in ${(r.secondsTaken / 60).toFixed(0)} min.`, ""];
  for (const rd of r.rounds) {
    const changes = rd.gear.changes.map((c) => `${name(c.operator)} ${describeGear(data, c.from)} → ${describeGear(data, c.to)} (${pm(c)})`);
    lines.push(`Round ${rd.round}: gear ${changes.length ? changes.join("; ") : "unchanged"}. ${unseenWords(data, rd.gear)}`);
    if (rd.guided) {
      const v = rd.guided.verify;
      const kept = rd.guided.rounds.filter((x) => x.kept).map((x) => x.kept?.text ?? "");
      if (rd.guidedFrom !== undefined) lines.push(`  list: the same gear and list as round ${rd.guidedFrom}, so its search's result (not played again):`);
      lines.push(`  list: ${kept.length ? `${kept.length} edit${kept.length === 1 ? "" : "s"} kept (${kept.join("; ")})` : "no edit kept"}${v ? `, ${v.confirmed ? "confirmed" : "not confirmed, so not taken"} on ${v.seeds} seeds from ${v.first} (${pm(v)}${creditWords(v.credit)})` : ""}${v?.confirmed && !rd.guided.checks?.pass ? ", but failing the example checks more often than the list before, so not taken" : ""}.`);
    }
  }
  lines.push("", { settled: "Settled: the last list search changed nothing, nor did the last pass over the gear before it.", cycle: "Stopped on a cycle: the last round came back to an earlier round's gear and list.", rounds: "Stopped at the round limit: the last round still changed something (more rounds may move it further)." }[r.stop]);
  const g = r.gain;
  lines.push("", `Against the start (the scenario's gear and the given list), ${g.seeds} seeds from ${FINAL_SEED} (no choice was made on them)${r.starts.length > 1 ? ", the mean of both starts per seed" : ""}: ${num(Math.round(g.start), 0)} → ${num(Math.round(g.final), 0)} DPS, ${pm(g)}${beyondNoise(g) ? "" : " (within the noise)"}.`);
  for (const p of g.perStart) lines.push(`  ${p.label}: ${num(Math.round(p.start), 0)} → ${num(Math.round(p.final), 0)}, ${pm(p)}`);
  lines.push("", "The gear per operator (the chosen loadout, then each runner-up of the last ascent against it" + (r.alternatives.length ? ` on the first ${r.tieSeeds} of those seeds` : "") + "):");
  for (const b of r.team) {
    const was = r.startTeam.find((x) => x.operator === b.operator);
    const changed = key(was?.gear.map((x) => x.id) ?? []) !== key(b.gear.map((x) => x.id));
    lines.push(`- ${name(b.operator)}: ${describeGear(data, b.gear.map((x) => x.id))}${changed ? ` (was ${describeGear(data, was?.gear.map((x) => x.id) ?? [])})` : " (the scenario's)"}`);
    for (const a of r.alternatives.filter((x) => x.operator === b.operator)) lines.push(`    ${a.tied ? "tied" : a.gain > 0 ? "better" : "worse"}: ${describeGear(data, a.gear)}, ${pm(a)} (${a.sources.join("; ")})`);
  }
  const tied = r.alternatives.filter((a) => a.tied);
  const better = r.alternatives.filter((a) => !a.tied && a.gain > 0);
  if (better.length) lines.push("", `The chosen gear isn't the best on these seeds: ${better.map((a) => `${name(a.operator)}'s ${describeGear(data, a.gear)}`).join(", ")} did better beyond the noise. The ascent chooses on fewer seeds (more --seeds may take it)${r.starts.length > 1 ? ", and leaves a loadout that is worse from the second start" : ""}.`);
  else lines.push("", tied.length ? `Not one clear best: ${tied.length} loadout${tied.length === 1 ? "" : "s"} tied with the chosen one (within twice the standard error): the chosen gear and ${tied.map((a) => `${name(a.operator)}'s ${describeGear(data, a.gear)}`).join(", ")} are the set of best gear.` : "One clear best: every runner-up played is worse beyond the noise (or none was close).");
  const parts = partLines(data, r.parts.each, r.parts.all, g.seeds, FINAL_SEED);
  if (parts.length) lines.push("", ...parts);
  if (parts.length && files) lines.push("", "The same as cases of a .forms file, for a team page or efsim rules --forms (which play the 300 s fight where nobody says otherwise):", ...partForms(data, r.parts.each, files.scenario, files.rules).map((line) => `  ${line}`));
  const lastGear = r.rounds[r.rounds.length - 1]?.gear;
  if (lastGear) lines.push("", "The last round's shortlists:", ...formatShortlists(data, lastGear));
  const diff = ruleListDiff(data, r.startList, r.list);
  lines.push("", "The final list against the given one:", ...(diff.length ? diff.map((l) => `  ${l}`) : ["  the same"]));
  if (r.player) {
    const hard = hardCueLines(r.list);
    lines.push("", hard.length ? `Cues this player watches badly: ${hard.join("; ")} (a dodge missed while looking isn't modelled: prefer a list without them at the same damage).` : "Cues: none of the hard classes (no corner bar, no timer).");
  }
  return lines.join("\n");
}

/** Writes the final list in the examples' form (never over an example: the caller checks the path). */
export function writeLoopList(data: GameData, r: GearLoopResult, out: string, from: string): void {
  const how = `Found by efsim gear-loop from ${from} (${r.fight}; ${r.player ? `player ${r.player.name}` : "player tight"}; ${r.rounds.length} round${r.rounds.length === 1 ? "" : "s"}, ${r.stop}; with the gear the loop chose: ${r.team.map((b) => `${data.operators[b.operator]?.name ?? b.operator} ${describeGear(data, b.gear.map((g) => g.id))}`).join("; ")}): ${mvText(r.gain)} over the start on ${r.gain.seeds} seeds from ${FINAL_SEED}.`;
  writeRuleList(data, out, r.list, foundText(r.startList.description, how));
}
