// Probe (scripts/probes/README.md): round 81 C (2026-12-21, the lead's suspicion 4: "whole fights are played more than
// once: the example checks' counterfactual re-plays, and every search candidate played in full on every seed"). Runs
// `efsim rules --guided` and/or `efsim gear-loop` on an example team (the commands' own defaults unless --guided /
// --loop give other options) with a census of every batch of runs they play (rulespool.ts observeBatches: what the
// batch is for, its runs, those with checkRuleRun, its CPU seconds over every thread), then answers:
//
//   1. Where the CPU goes: per batch kind (start, screen, confirm, close calls, checks, guards, guides, unfired,
//      verify, example checks; gear-loop's gear ascent and final), runs, CPU seconds and share.
//   2. Candidates a few seeds would already have ruled out (guided.ts GuidedOptions.census: each round's candidates'
//      objective per seed against the current list's): per k < the screening seeds, how many candidates' paired gain
//      after k seeds is below zero by z standard errors (z 1 and 2), the screening runs that dropping them at k would
//      save, and how many of them the full screen sent on (extended) or kept: a drop that changes the search.
//   3. The checks' share: checkRuleRun's own cost per run (a plain run against a checked one, here in-process on
//      `--ratio-seeds` seeds), so the checks batches' re-plays (a candidate's screening runs played again with the
//      checks) split into the play that was already done and the check itself.
//   4. How much of a candidate's fight is the current list's (`--divergence-seeds`, in-process): each round's
//      candidates played beside the current list on the same seeds and starts, the frame of the first press that
//      differs; the share of the fight before it is a candidate run's work a fork from the current list's run would
//      not redo (an upper bound on forking: the cues are still read).
//
// Heavy (the guided search's defaults are minutes of CPU, gear-loop's tens): under the lock, e.g. `node
// scripts/with-lock.ts --workers 3 --at worktree --name census node scripts/probes/speed/search-census.ts --workers
// 3 --search guided`. Its last line `EFSIM-DONE search-census pass`.
//
// Usage: node scripts/probes/speed/search-census.ts [--team <name>] [--search guided|loop|both] [--guided <json>]
//          [--loop <json>] [--rules <file>] [--workers n] [--ratio-seeds n] [--divergence-seeds n] [--out <file>]
//   --team               an examples/ team with a rules list (default si-mimino-rossi-akekuri)
//   --rules              another start list for the team (default its example list)
//   --search             which search (default both)
//   --guided             GuidedOptions numbers over the command's defaults (e.g. {"rounds":2}); repeatable: a
//                        search and its census per setting, the divergence census on the first's
//   --loop               GearLoopOptions over gear-loop's defaults (e.g. {"rounds":1,"guided":{"rounds":2}}); the
//                        player is gear-loop's default, casual
//   --workers            worker threads (default: cores less one)
//   --ratio-seeds        seeds of the plain-against-checked timing (default 4; 0: none)
//   --divergence-seeds   seeds of the divergence census per candidate and start (default 2; 0: none)
//   --out                the census as JSON
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { checkRuleRun, pairedGain, playRules, resolveRuleList, type GameData, type RuleList, type TimelineScenario } from "@efsim/engine";
import { logFixtureFiles } from "@efsim/logs";
import { readScenario } from "@efsim/cli";
import { guidedSearch, type GuidedOptions, type GuidedRoundCensus } from "../../../packages/cli/src/guided.ts";
import { gearLoop, type GearLoopOptions, type GearLoopResult } from "../../../packages/cli/src/gearloop.ts";
import { gearCandidates } from "../../../packages/cli/src/gear.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { playSettings, seedJobs } from "../../../packages/cli/src/diagnose.ts";
import { readRuleList } from "../../../packages/cli/src/rules.ts";
import { observeBatches, type RulesBatch } from "../../../packages/cli/src/rulespool.ts";
import { printHelp } from "../../usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

/** One search's census: its batches and (the guided search's) rounds. */
export interface SearchCensus {
  readonly search: string;
  readonly batches: RulesBatch[];
  readonly rounds: GuidedRoundCensus[];
  readonly cpuSeconds: number;
  readonly wallSeconds: number;
}

/** CPU seconds now, every thread of the process. */
function cpuNow(): number {
  const c = process.cpuUsage();
  return (c.user + c.system) / 1e6;
}

/** Runs `f` with the census observing its batches. */
export async function withCensus(search: string, f: (rounds: GuidedRoundCensus[]) => Promise<unknown>): Promise<SearchCensus> {
  const batches: RulesBatch[] = [];
  const rounds: GuidedRoundCensus[] = [];
  observeBatches((b) => batches.push(b));
  const c0 = cpuNow();
  const t0 = performance.now();
  try {
    await f(rounds);
  } finally {
    observeBatches(null);
  }
  return { search, batches, rounds, cpuSeconds: cpuNow() - c0, wallSeconds: (performance.now() - t0) / 1000 };
}

/** Lines of part 1: per batch kind, runs, checked runs, CPU and share. */
export function kindLines(c: SearchCensus): string[] {
  const by = new Map<string, { batches: number; jobs: number; checks: number; cpu: number; wall: number }>();
  for (const b of c.batches) {
    const x = by.get(b.what) ?? { batches: 0, jobs: 0, checks: 0, cpu: 0, wall: 0 };
    x.batches++;
    x.jobs += b.jobs;
    x.checks += b.checks;
    x.cpu += b.cpuMs / 1000;
    x.wall += b.wallMs / 1000;
    by.set(b.what, x);
  }
  const rows = [...by].sort((a, b) => b[1].cpu - a[1].cpu);
  const total = c.cpuSeconds;
  const runs = rows.reduce((a, [, x]) => a + x.jobs, 0);
  return [
    `${c.search}: ${runs} runs, CPU ${total.toFixed(1)} s, wall ${c.wallSeconds.toFixed(1)} s (outside the batches: ${(total - rows.reduce((a, [, x]) => a + x.cpu, 0)).toFixed(1)} s CPU)`,
    `  ${"kind".padEnd(16)} ${"batches".padStart(7)} ${"runs".padStart(6)} ${"checked".padStart(7)} ${"CPU s".padStart(8)} ${"share".padStart(6)} ${"CPU/run".padStart(8)}`,
    ...rows.map(([k, x]) => `  ${k.padEnd(16)} ${String(x.batches).padStart(7)} ${String(x.jobs).padStart(6)} ${String(x.checks).padStart(7)} ${x.cpu.toFixed(1).padStart(8)} ${((100 * x.cpu) / total).toFixed(1).padStart(5)}% ${(x.cpu / Math.max(1, x.jobs)).toFixed(3).padStart(8)}`),
  ];
}

/** Part 2: candidates a k-seed screen would drop (gain + z·se < 0 after k seeds), per k and z, and the runs saved. */
export function pruneLines(c: SearchCensus): { lines: string[]; savedRuns: Map<string, number> } {
  const lines: string[] = [];
  const savedRuns = new Map<string, number>();
  if (!c.rounds.length) return { lines, savedRuns };
  const S = (c.rounds[0] as GuidedRoundCensus).screenSeeds;
  const C = (c.rounds[0] as GuidedRoundCensus).confirmSeeds;
  const starts = (c.rounds[0] as GuidedRoundCensus).starts;
  const every = c.rounds.flatMap((r) => r.candidates.map((x) => ({ ...x, base: r.base })));
  // A candidate the staged screen dropped (guided.ts GuidedOptions.screenFirst) has fewer seeds: counted apart.
  const all = every.filter((x) => x.obj.length >= S);
  lines.push(`${c.search}: ${every.length} candidates over ${c.rounds.length} rounds, screened on ${S} seeds × ${starts} starts (${every.length - all.length} dropped on fewer by the staged screen); ${every.filter((x) => x.extended).length} sent on to the confirm seeds, ${every.filter((x) => x.passed).length} passed, ${every.filter((x) => x.kept).length} kept`);
  for (let k = 2; k < S; k++)
    for (const z of [1, 2]) {
      const dropped = all.filter((x) => {
        const g = pairedGain(x.base.slice(0, k), x.obj.slice(0, k));
        return g.gain + z * g.se < 0;
      });
      const saved = dropped.length * (S - k) * starts;
      savedRuns.set(`${k}:${z}`, saved);
      lines.push(`  after ${k} seeds, gain + ${z}·se < 0: ${dropped.length} dropped (${((100 * dropped.length) / all.length).toFixed(0)}%), ${saved} screening runs saved; of them ${dropped.filter((x) => x.extended).length} the full screen sent on, ${dropped.filter((x) => x.passed).length} passed, ${dropped.filter((x) => x.kept).length} kept`);
    }
  // The confirm seeds: a candidate sent on, below the bar after k seeds (z 2), and what it would have saved.
  const sent = every.filter((x) => x.extended && x.obj.length >= C);
  for (const k of [2 * S, Math.round((S + C) / 2)])
    if (k > S && k < C) {
      const out = sent.filter((x) => {
        const g = pairedGain(x.base.slice(0, k), x.obj.slice(0, k));
        return g.gain + 2 * g.se < 0;
      });
      lines.push(`  confirm seeds (${sent.length} sent on to all ${C}): after ${k}, gain + 2·se < 0: ${out.length} dropped, ${out.length * (C - k) * starts} runs saved; of them ${out.filter((x) => x.passed).length} passed, ${out.filter((x) => x.kept).length} kept`);
    }
  return { lines, savedRuns };
}

/** Part 3: a checked run's CPU against a plain one's, in-process, on the team's given start. */
export function checkRatio(data: GameData, scenario: Omit<TimelineScenario, "rotation">, list: RuleList, seeds: number): { plain: number; checked: number } {
  const { settings } = playSettings(data, scenario, {});
  const jobs = seedJobs(scenario, list, settings, seeds);
  playRules(data, jobs[0]!.scenario, list, jobs[0]!.options);
  const c0 = cpuNow();
  const runs = jobs.map((j) => playRules(data, j.scenario, list, j.options));
  const c1 = cpuNow();
  runs.forEach((r, i) => checkRuleRun(data, jobs[i]!.scenario, r));
  const c2 = cpuNow();
  return { plain: (c1 - c0) / seeds, checked: (c2 - c0) / seeds };
}

/**
 * Part 4: per round, its candidates against the current list on `seeds` seeds of each start: the frame of the first
 * press that differs (the shorter rotation's end where one is a prefix of the other), as a share of the fight.
 */
export function divergence(data: GameData, starts: readonly Omit<TimelineScenario, "rotation">[], rounds: readonly GuidedRoundCensus[], seeds: number): number[] {
  const shares: number[] = [];
  for (const r of rounds)
    for (const st of starts) {
      const { settings } = playSettings(data, st, {});
      const jobs = seedJobs(st, r.list, settings, seeds);
      const base = jobs.map((j) => playRules(data, j.scenario, r.list, j.options).rotation);
      for (const cand of r.candidates)
        jobs.forEach((j, i) => {
          const a = base[i]!;
          const b = playRules(data, j.scenario, cand.list, j.options).rotation;
          let n = 0;
          while (n < a.length && n < b.length && a[n]!.at === b[n]!.at && a[n]!.operator === b[n]!.operator && a[n]!.skill === b[n]!.skill) n++;
          const frame = n < a.length && n < b.length ? Math.min(a[n]!.at as number, b[n]!.at as number) : n < a.length ? (a[n]!.at as number) : n < b.length ? (b[n]!.at as number) : j.scenario.durationFrames;
          shares.push(frame / j.scenario.durationFrames);
        });
    }
  return shares;
}

/**
 * The gear ascent's last pass per operator and round (RuleGearResult.tables): its loadouts, and those below zero by
 * more than twice their standard error on the seeds they were scored on: what a staged ascent could have stopped
 * early (an upper bound: on its first seeds fewer are so).
 */
export function gearLines(r: GearLoopResult): string[] {
  return r.rounds.flatMap((rd) => [
    `gear-loop round ${rd.round}'s ascent: ${rd.gear.runs} runs; its last pass's loadouts per operator, those below zero by 2 se, and their seeds:`,
    ...[...rd.gear.tables].map(([op, rows]) => {
      const out = rows.filter((x) => x.gain + 2 * x.se < 0);
      return `  ${op}: ${rows.length} loadouts, ${out.length} below (${out.reduce((a, x) => a + x.seeds, 0)} seeds of a start's runs between them)`;
    }),
  ]);
}

const quantile = (xs: readonly number[], q: number) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s[Math.min(s.length - 1, Math.floor(q * s.length))] as number) : 0;
};

async function main(argv: readonly string[]): Promise<number> {
  const { values } = parseArgs({
    args: [...argv],
    options: {
      team: { type: "string", default: "si-mimino-rossi-akekuri" },
      search: { type: "string", default: "both" },
      guided: { type: "string", multiple: true },
      loop: { type: "string", default: "{}" },
      workers: { type: "string" },
      "ratio-seeds": { type: "string", default: "4" },
      "divergence-seeds": { type: "string", default: "2" },
      rules: { type: "string" },
      out: { type: "string" },
    },
  });
  const data = loadGameData();
  const team = values.team;
  const scenario = readScenario(join(ROOT, "examples", `${team}.scenario.json`));
  const zero = readScenario(join(ROOT, "examples", `${team}-zero.scenario.json`));
  const input = readRuleList(values.rules ?? join(ROOT, "examples", `${team}.rules.json`));
  const also = { scenario: zero as Omit<TimelineScenario, "rotation">, label: `${team}-zero` };
  const workers = values.workers ? { workers: Number(values.workers) } : {};
  const progress = (l: string) => process.stderr.write(`${l}\n`);
  const out: SearchCensus[] = [];
  const say = (ls: readonly string[]) => process.stdout.write(`${ls.join("\n")}\n`);
  if (values.search === "guided" || values.search === "both")
    for (const json of values.guided ?? ["{}"]) {
      const g = JSON.parse(json) as GuidedOptions;
      const c = await withCensus(`rules --guided ${json}`, (rounds) => guidedSearch(data, scenario, input, { ...g, ...workers, also, census: (r) => rounds.push(r), progress: (l) => progress(`  ${l}`) }));
      out.push(c);
      say(["", ...kindLines(c), "", ...pruneLines(c).lines]);
      const d = Number(values["divergence-seeds"]);
      if (d > 0 && json === (values.guided ?? ["{}"])[0]) {
        progress(`divergence: ${c.rounds.reduce((a, r) => a + r.candidates.length, 0)} candidates × ${d} seeds × 2 starts, in-process`);
        const shares = divergence(data, [scenario, zero], c.rounds, d);
        say(["", `Divergence (${shares.length} candidate runs against the current list's, same seed and start): the share of the fight before the first differing press: mean ${(100 * shares.reduce((a, b) => a + b, 0) / Math.max(1, shares.length)).toFixed(1)}%, median ${(100 * quantile(shares, 0.5)).toFixed(1)}%, p10 ${(100 * quantile(shares, 0.1)).toFixed(1)}%, p90 ${(100 * quantile(shares, 0.9)).toFixed(1)}%; the same whole fight ${shares.filter((x) => x >= 1).length}`]);
      }
    }
  if (values.search === "loop" || values.search === "both") {
    const l = JSON.parse(values.loop) as GearLoopOptions;
    const candidates = gearCandidates(data, scenario, { files: logFixtureFiles(ROOT) });
    const player = readPlayer("casual");
    let result: GearLoopResult | undefined;
    const c = await withCensus("gear-loop", async (rounds) => {
      result = await gearLoop(data, scenario, input, candidates, { ...(player ? { player } : {}), ...l, ...workers, also, guided: { ...l.guided, census: (r: GuidedRoundCensus) => rounds.push(r) }, progress: (x) => progress(`  ${x}`) });
    });
    out.push(c);
    say(["", ...kindLines(c), "", ...pruneLines(c).lines, "", ...gearLines(result as GearLoopResult)]);
  }
  const rs = Number(values["ratio-seeds"]);
  if (rs > 0) {
    const r = checkRatio(data, scenario, resolveRuleList(data, scenario.team.map((b) => b.operator), input), rs);
    say(["", `A run in-process on ${rs} seeds of the given start: plain ${r.plain.toFixed(3)} s CPU, with checkRuleRun ${r.checked.toFixed(3)} s (the check ${((100 * (r.checked - r.plain)) / r.plain).toFixed(0)}% of a plain run)`]);
  }
  if (values.out) {
    mkdirSync(dirname(values.out), { recursive: true });
    writeFileSync(values.out, JSON.stringify(out) + "\n");
  }
  process.stdout.write("EFSIM-DONE search-census pass\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main(process.argv.slice(2)).then(
    (code) => (process.exitCode = code),
    (e: unknown) => {
      process.stderr.write(`${e instanceof Error ? (e.stack ?? e.message) : String(e)}\n`);
      process.stdout.write("EFSIM-DONE search-census fail\n");
      process.exitCode = 1;
    },
  );
}
