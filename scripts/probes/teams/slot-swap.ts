// Probe (scripts/probes/README.md): round 80 (2026-12-21, the owner: "there's other operators Endmin can be swapped
// with who will give significant boosts for both Rossi and Si"). Rule lists on different teams paired against one
// reference team on common seeds: `efsim rules` with several lists plays them on one scenario, so a list naming another
// operator can't be paired there. Each case is a scenario and its list, played on both starts (the scenario and its
// `-zero` companion, when there is one) on seeds first…first + n − 1, as `efsim rules` with several lists plays them
// (rulesFight, its crit mode, the reaction delay), under a player profile (`--player`: `efsim rules` has no such option);
// per case each start's mean, the objective (the starts' mean per seed), its change against the reference ± se (the
// per-seed differences' sd / √n over the reference's mean), and the example checks on the first 3 seeds of each start.
// Round 80's ranking (docs/teams/si-mimino-rossi-endmin.md "Who could take the Endministrator's slot (round 80)").
//
// Usage: node scripts/probes/teams/slot-swap.ts <ref.scenario.json>:<ref.rules.json> <scenario.json>:<rules.json>… [--seeds n] [--first-seed n] [--player tight|casual|logs|<profile.json>] [--workers n] [--json <file>]
//   the first pair is the reference; each later pair a case paired against it (its label the scenario's file name)
//   --seeds       per start (default 32)
//   --first-seed  default 1001
//   --player      the player profile (default tight: the 0.3 s ± 50% delay every cue alike)
//   --workers     worker threads (default 3)
//   --json        a JSON line per case to this file (each start's per-seed sustained DPS, the objective's, the paired change)
//   Minutes of CPU (about 1.7 s a run, seeds × 2 starts a case): under `node scripts/with-lock.ts --workers 3`.

import { existsSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { checkProblems, checksPass, distributionCritMode, rulesFight, startsObjective, type GameData, type PlayerProfile, type RuleList, type RuleRunChecks, type TimelineScenario } from "@efsim/engine";
import { readRules, readScenario } from "@efsim/cli";
import { runRulesJobs, type RulesJob } from "../../../packages/cli/src/rulespool.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { printHelp } from "../../usage.ts";

/** The `-zero` companion of a scenario file, if there is one (assume.ts zeroCompanion's rule). */
export function zeroOf(file: string): string | undefined {
  if (!file.endsWith(".scenario.json") || file.endsWith("-zero.scenario.json")) return undefined;
  const z = file.replace(/\.scenario\.json$/, "-zero.scenario.json");
  return existsSync(z) ? z : undefined;
}

const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs: readonly number[]) => {
  const m = mean(xs);
  return xs.length < 2 ? 0 : Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1));
};

/** A paired change over common seeds: the mean relative change and its standard error (diagnose.ts paired's rule). */
export function pairedChange(base: readonly number[], other: readonly number[]): { gain: number; se: number } {
  const n = Math.min(base.length, other.length);
  const d = Array.from({ length: n }, (_, i) => (other[i] as number) - (base[i] as number));
  const b = mean(base.slice(0, n));
  return { gain: mean(d) / b, se: sd(d) / Math.sqrt(n) / b };
}

/** The runs of one list on one start (rules.ts seedRuns' shape: its crit mode, the seed for crits and delays). */
export function caseJobs(data: GameData, scenario: TimelineScenario, list: RuleList, seeds: number, first: number, player: PlayerProfile | undefined, check: number): RulesJob[] {
  const fight = rulesFight(scenario);
  const crit = distributionCritMode(data, fight);
  return Array.from({ length: seeds }, (_, i) => ({
    scenario: { ...fight, options: { ...fight.options, crit, seed: first + i } },
    list,
    options: { reactionSeconds: 0.3, seed: first + i, ...(player ? { player } : {}) },
    ...(i < check ? { check: true } : {}),
  }));
}

async function main(argv: readonly string[]) {
  const { values, positionals } = parseArgs({
    args: [...argv],
    allowPositionals: true,
    options: { seeds: { type: "string" }, "first-seed": { type: "string" }, player: { type: "string" }, workers: { type: "string" }, json: { type: "string" } },
  });
  if (positionals.length < 2) throw new Error("give the reference pair and at least one case: <scenario.json>:<rules.json>");
  const seeds = Number(values.seeds ?? 32);
  const first = Number(values["first-seed"] ?? 1001);
  const workers = Number(values.workers ?? 3);
  const player = readPlayer(values.player);
  const data = await loadGameData();
  const CHECK = 3;
  const cases = positionals.map((p) => {
    const [sc, list] = p.split(":");
    if (!sc || !list) throw new Error(`${p}: <scenario.json>:<rules.json>`);
    const scenario = readScenario(sc);
    const z = zeroOf(sc);
    const starts = [scenario, ...(z ? [readScenario(z)] : [])];
    const team = basename(sc).replace(/\.scenario\.json$/, "");
    const own = basename(list).replace(/\.rules\.json$/, "");
    return { label: own === team ? team : `${team} (${own})`, starts, list: readRules(list, data, scenario.team) };
  });
  const nStarts = cases[0]?.starts.length ?? 1;
  for (const c of cases) if (c.starts.length !== nStarts) throw new Error(`${c.label}: ${c.starts.length} starts, the reference ${nStarts}`);
  const jobs = cases.flatMap((c) => c.starts.flatMap((st) => caseJobs(data, st, c.list, seeds, first, player, CHECK)));
  process.stderr.write(`slot-swap: ${cases.length} cases × ${nStarts} starts × ${seeds} seeds = ${jobs.length} runs on ${workers} workers; player ${player?.name ?? "tight"}\n`);
  const res = await runRulesJobs(data, jobs, workers, (done, of) => {
    if (done % 64 === 0 || done === of) process.stderr.write(`  ${done} / ${of}\n`);
  });
  const per = cases.map((_, i) => Array.from({ length: nStarts }, (_s, s) => res.slice((i * nStarts + s) * seeds, (i * nStarts + s + 1) * seeds)));
  const dps = per.map((c) => c.map((runs) => runs.map((r) => r.sustainedDps)));
  const obj = dps.map((c) => (nStarts > 1 ? startsObjective(c) : (c[0] as number[])));
  const lines: string[] = [];
  const json: string[] = [];
  const problemLines: string[] = [];
  lines.push(`seeds ${first}–${first + seeds - 1}, ${nStarts} start(s), player ${player?.name ?? "tight"}; change against ${cases[0]?.label}`);
  lines.push(["case", ...Array.from({ length: nStarts }, (_, s) => `start ${s + 1} mean`), "objective", "change ± se", ...(nStarts > 1 ? Array.from({ length: nStarts }, (_, s) => `start ${s + 1} change`) : []), "checks failing"].join("\t"));
  cases.forEach((c, i) => {
    const o = obj[i] as number[];
    const ch = pairedChange(obj[0] as number[], o);
    const byStart = Array.from({ length: nStarts }, (_, s) => pairedChange(dps[0]?.[s] as number[], dps[i]?.[s] as number[]));
    const checks = (per[i] ?? []).flatMap((runs) => runs.slice(0, CHECK)).map((r) => r.checks);
    const failed = checks.filter((x): x is RuleRunChecks => x !== undefined && !checksPass(x));
    const failing = failed.length;
    const problems = checkProblems(data, failed).map((p) => `${p.text} (${p.runs})`);
    const pc = (m: { gain: number; se: number }) => `${(m.gain * 100).toFixed(2)}% ± ${(m.se * 100).toFixed(2)}`;
    lines.push([c.label, ...(dps[i] ?? []).map((x) => mean(x).toFixed(0)), mean(o).toFixed(0), i === 0 ? "" : pc(ch), ...(nStarts > 1 ? byStart.map((m) => (i === 0 ? "" : pc(m))) : []), `${failing}/${checks.length}`].join("\t"));
    json.push(JSON.stringify({ label: c.label, perSeed: dps[i], objective: o, mean: mean(o), change: i === 0 ? null : ch, byStart: i === 0 ? null : byStart, checksFailing: failing, checksRuns: checks.length, problems }));
    problemLines.push(...problems.map((p) => `${c.label}: ${p}`));
  });
  if (problemLines.length) lines.push("", "Example checks failing (engine checkRuleRun on each start's first 3 seeds):", ...problemLines.map((p) => `  ${p}`));
  process.stdout.write(lines.join("\n") + "\n");
  if (values.json) writeFileSync(values.json, json.join("\n") + "\n");
  process.stdout.write("EFSIM-DONE slot-swap pass\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  await main(process.argv.slice(2));
}
