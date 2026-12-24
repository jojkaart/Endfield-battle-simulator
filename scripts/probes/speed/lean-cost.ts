// What a fight of the lean core costs at several commits or in copies of it: CPU of a rule run and of the same fight by its
// presses alone (no player), as ms a run and µs a landing. A cost of each frame shows in the first number, whatever the
// fights' landings; a commit whose rules give fewer landings looks dearer in the second. All cores load in one process and
// play the same seeds in turn, so that a busy machine slows them alike.
//
// Usage: node scripts/probes/speed/lean-cost.ts [--team <scenario>] [--rounds n] [<ref or folder>…]
//   <ref or folder>   a commit, or the folder of a copy (node scripts/at-commit.ts <ref> --patch <diff> prints it); this
//            tree comes last; each is compared with all before it, a run and a landing, each with its 95% interval
//   --team   a scenario without .scenario.json, its rules beside it (default examples/si-mimino-rossi-akekuri)
//   --rounds how often each plays its eight seeds (default 30)
// Under the lock: node scripts/with-lock.ts --kind single --expect 3 node scripts/probes/speed/lean-cost.ts …
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import type { Presses, Report, Run, Statistics } from "@efsim/lean";
import { atCommit, atDir } from "../../at-commit.ts";
import { pairedRatio } from "../../bench-noise.ts";
import { TEAM, readFight, type Fight } from "../../lean.ts";
import { printHelp } from "../../usage.ts";

type Lean = typeof import("@efsim/lean");
const SEEDS = Array.from({ length: 8 }, (_, i) => 1001 + i);

export const landingsOf = ({ hits, statuses }: Statistics) => [...hits, ...statuses].reduce((sum, x) => sum + x.landings, 0);

/** The folder of a commit's copy, or the folder itself. */
export function treeOf(name: string): string {
  if (existsSync(join(name, "packages/lean"))) return resolve(name);
  const tree = atDir(name.slice(0, 9));
  atCommit(name, tree);
  return tree;
}

interface Played {
  readonly ms: number;
  readonly landings: number;
}

/** One way to play the seeds: CPU and landings of a call. */
type Play = () => Played;

function cpu(play: () => number): Played {
  const before = process.cpuUsage();
  const landings = play();
  const { user, system } = process.cpuUsage(before);
  return { ms: (user + system) / 1000, landings };
}

/** By the rules, and by the presses this tree's player made of them: the same for every core. One whose compiled fight still has the energy takes no notice of `energy`. */
async function waysToPlay({ data, scenario, list }: Fight, tree: string, presses: readonly Presses[], energy: readonly number[]): Promise<Play[]> {
  const { LeanCore, USUAL_PLAYER, compileFight, compileRules } = (await import(join(tree, "packages/lean/src/index.ts"))) as Lean;
  const { model, names } = compileFight(data, scenario);
  const [core, rules] = [new LeanCore(model), compileRules(names, list, USUAL_PLAYER)];
  // Before round 103 a core answered with all its fights together.
  const landings = (reports: Report | readonly Report[]) => [reports].flat().reduce((sum, { statistics }) => sum + landingsOf(statistics), 0);
  const byRules = () => cpu(() => landings(core.play(SEEDS, { rules }, { energy })));
  const byPresses = () => cpu(() => SEEDS.reduce((sum, seed, i) => sum + landings(core.play([seed], { presses: presses[i] as Presses }, { energy })), 0));
  return [byRules, byPresses];
}

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { team: { type: "string", default: TEAM }, rounds: { type: "string", default: "30" } } });
  const fight = readFight(values.team);
  const { LeanCore, USUAL_PLAYER, compileFight, compileRules, energyAtStart } = await import("@efsim/lean");
  const { model, names } = compileFight(fight.data, fight.scenario);
  const energy = energyAtStart(names, fight.scenario);
  const presses = new LeanCore(model).play(SEEDS, { rules: compileRules(names, fight.list, USUAL_PLAYER) }, { energy }).map(({ run }) => (run as Run).presses.map(([frame, skill]) => [frame, skill] as const));
  const named = [...positionals, "this tree"];
  const ways = await Promise.all(named.map((name) => waysToPlay(fight, name === "this tree" ? resolve(".") : treeOf(name), presses, energy)));
  const middle = (numbers: readonly number[]) => [...numbers].sort((a, b) => a - b)[numbers.length >> 1] as number;
  for (const [way, what] of ["a rule run", "its presses alone"].entries()) {
    ways.forEach((plays) => plays[way]?.());
    const rounds = Array.from({ length: Number(values.rounds) }, () => ways.map((plays) => (plays[way] as Play)()));
    process.stdout.write(`${what} (CPU, median of ${values.rounds}, ${SEEDS.length} fights each):\n`);
    named.forEach((name, side) => {
      const ms = (of: number) => rounds.map((round) => (round[of] as Played).ms / SEEDS.length);
      const landings = (of: number) => (rounds[0]?.[of] as Played).landings / SEEDS.length;
      process.stdout.write(`  ${middle(ms(side)).toFixed(2).padStart(6)} ms a run, ${((middle(ms(side)) * 1000) / landings(side)).toFixed(2)} µs a landing of ${landings(side).toFixed(0)}  ${name}\n`);
      named.slice(0, side).forEach((before, of) => {
        const { mean, interval = [] } = pairedRatio(ms(of), ms(side));
        const ratio = (by: number) => `×${(mean * by).toFixed(3)} (${interval.map((x) => (x * by).toFixed(3)).join(" to ")})`;
        process.stdout.write(`         ${ratio(1)} a run, ${ratio(landings(of) / landings(side))} a landing against ${before}\n`);
      });
    });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  await main();
}
