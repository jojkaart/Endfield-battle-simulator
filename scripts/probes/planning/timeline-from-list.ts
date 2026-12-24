// An example's fixed timeline written down from runs of a rule list (round 106: a changed rule left four timelines not
// playing, and `efsim repair` dropped a third of one's steps). Plays the list on the scenario's own fight (its length,
// start and crit mode) at several seeds and reactions, simulates each run's presses as the scenario's rotation, and
// keeps the best total; the presses of a run play to its hits (PolicyRun.rotation).
// Run: node scripts/probes/planning/timeline-from-list.ts <x.scenario.json> <x.rules.json>… [--seeds n] [--write]
//   --seeds n  seeds from 1001 for each list and reaction of 0, 0.1 and 0.3 s (default 16)
//   --write    the scenario file with the best rotation in place of its own, if that beats it (or its own doesn't play)
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { EngineError, playRules, simulate, type RotationAction, type TimelineScenario } from "@efsim/engine";
import { readRules, readScenario } from "@efsim/cli";
import { withRotation } from "../../../packages/cli/src/commands/repair.ts";
import { printHelp } from "../../usage.ts";

const REACTIONS = [0, 0.1, 0.3];

function main(args: readonly string[]): void {
  const seedsAt = args.indexOf("--seeds");
  const seeds = seedsAt >= 0 ? Number(args[seedsAt + 1]) : 16;
  const [file, ...lists] = args.filter((a) => a.endsWith(".json"));
  if (!file || !lists.length) throw new Error("needs a scenario and at least one rule list");
  const data = loadGameData();
  const scenario = readScenario(file) as TimelineScenario;
  const totalOf = (rotation: readonly RotationAction[]): number | null => {
    try {
      return simulate(data, { ...scenario, rotation }).total;
    } catch (e) {
      if (e instanceof EngineError) return null;
      throw e;
    }
  };
  const words = (n: number | null) => (n === null ? "doesn't play" : Math.round(n).toLocaleString("en-US"));
  const own = totalOf(scenario.rotation);
  let best: { readonly total: number; readonly rotation: readonly RotationAction[]; readonly from: string } | undefined;
  for (const path of lists) {
    const list = readRules(path, data, scenario.team);
    for (const reactionSeconds of REACTIONS)
      for (let seed = 1001; seed < 1001 + seeds; seed++) {
        const { rotation } = playRules(data, scenario, list, { seed, reactionSeconds });
        const total = totalOf(rotation);
        if (total !== null && total > (best?.total ?? 0)) best = { total, rotation, from: `${path}, seed ${seed}, reaction ${reactionSeconds} s` };
      }
  }
  console.log(`${file}: its own rotation ${words(own)}; the best of the runs ${words(best?.total ?? null)}${best ? ` (${best.from})` : ""}`);
  if (!best || !args.includes("--write") || best.total <= (own ?? 0)) return;
  writeFileSync(file, withRotation(readFileSync(file, "utf8"), scenario, { rotation: [...best.rotation], moved: [], dropped: [], over: false }));
  console.log(`wrote ${file}: total ${words(simulate(data, readScenario(file) as TimelineScenario).total)}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main(process.argv.slice(2));
}
