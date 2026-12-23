// Where a gear loop's time goes, phase by phase (round 108, docs/design/gear.md "A gear search that plays less"): the loop
// run as `efsim gear-loop` does, with the wall time and the CPU (its workers' too) between its progress lines.
//
//   node scripts/probes/gear/loop-phases.ts <scenario.json> <zero.json> <rules.json> <player> [--workers 2]
//
// As long as the loop: under scripts/with-lock.ts --workers <n>. Ends with `EFSIM-DONE loop-phases pass`.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { readRules } from "@efsim/cli";
import { logFixtureFiles } from "@efsim/logs";
import { gearCandidates } from "../../../packages/cli/src/gear.ts";
import { gearLoop } from "../../../packages/cli/src/gearloop.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { readScenario } from "../../../packages/cli/src/simulate.ts";
import { printHelp } from "../../usage.ts";

/** What the loop does after a progress line. */
const PHASES: readonly (readonly [RegExp, string])[] = [
  [/diagnosis: /, "gear: diagnosis (old engine)"],
  [/marginal values|noisy steps/, "gear: marginal values"],
  [/screening/, "gear: set screen"],
  [/pass \d|may still be|fresh seeds|→|✗/, "gear: ascent"],
  [/round \d+: \d+ candidates/, "list: candidates"],
  [/close call/, "list: candidates"],
  [/start: |estimate|nothing clears|kept /, "list: analysis (old engine)"],
  [/verify|checks:|final: /, "list: confirmation"],
  [/final setup|runner-up/, "end: final comparisons"],
];

async function main([file, zero, rules, playerName]: readonly [string, string, string, string], workers: number): Promise<void> {
  const data = loadGameData();
  const scenario = readScenario(file);
  const player = readPlayer(playerName);
  const candidates = gearCandidates(data, scenario, { files: logFixtureFiles(resolve(import.meta.dirname, "../../..")) });
  const spent = new Map<string, { wall: number; cpu: number }>();
  const cpu = () => { const { user, system } = process.cpuUsage(); return (user + system) / 1e6; };
  let phase = "start";
  let last = { wall: performance.now() / 1000, cpu: cpu() };
  const mark = (next: string) => {
    const now = { wall: performance.now() / 1000, cpu: cpu() };
    const so = spent.get(phase) ?? { wall: 0, cpu: 0 };
    spent.set(phase, { wall: so.wall + now.wall - last.wall, cpu: so.cpu + now.cpu - last.cpu });
    [phase, last] = [next, now];
  };
  const progress = (line: string) => {
    // The rollouts are told once they are over: what came before them was theirs.
    if (/rollouts at/.test(line)) phase = "list: rollouts (old engine)";
    mark(PHASES.find(([is]) => is.test(line))?.[1] ?? phase);
    process.stderr.write(`${(performance.now() / 1000).toFixed(0).padStart(5)} s ${line}\n`);
  };
  const result = await gearLoop(data, scenario, readRules(rules, data, scenario.team), candidates, { ...(player ? { player } : {}), workers, also: { scenario: readScenario(zero), label: zero }, progress });
  mark("over");
  const all = [...spent.values()].reduce((a, x) => ({ wall: a.wall + x.wall, cpu: a.cpu + x.cpu }));
  process.stdout.write(`${file} by ${rules}, ${playerName}, ${workers} workers: ${result.runs} runs, ${result.rounds.length} rounds (${result.stop}), ${all.wall.toFixed(0)} s, ${all.cpu.toFixed(0)} s of CPU; gain ${(100 * result.gain.gain).toFixed(2)}% ± ${(100 * result.gain.se).toFixed(2)}\n`);
  for (const [what, { wall, cpu: used }] of [...spent].sort((a, b) => b[1].cpu - a[1].cpu)) process.stdout.write(`  ${what.padEnd(42)} ${wall.toFixed(0).padStart(5)} s ${used.toFixed(0).padStart(5)} s of CPU ${((100 * used) / all.cpu).toFixed(0).padStart(4)}%\n`);
  for (const build of result.team) process.stdout.write(`  ${build.operator}: ${build.gear.map((g) => g.id).join(" ")}\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { workers: { type: "string", default: "2" } } });
  await main(positionals as unknown as [string, string, string, string], Number(values.workers));
  process.stdout.write("EFSIM-DONE loop-phases pass\n");
}
