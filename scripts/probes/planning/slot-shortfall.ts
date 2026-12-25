// How far efsim slot's lists fall short of the best ones known: the evidence for its margin (packages/cli/src/slot.ts
// MARGIN; docs/design/rules.md "Who fits this slot"). Each row's list, and every other list there is for the same
// operator in the slot, are played on that row's fight, on the same seeds, from both starts.
//
// Usage: node scripts/probes/planning/slot-shortfall.ts <efsim slot's --out folder> <folder of other lists> [--player <as efsim slot's>]
//   The other lists are named as slot names its own, `<who>.<anything>.rules.json` (`empty-slot.hand.rules.json`).
//   One thread, about a second a list.

import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { objectiveOf } from "../../../packages/cli/src/guided.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { SearchRuns } from "../../../packages/cli/src/ruleruns.ts";
import { readRules } from "../../../packages/cli/src/rules.ts";
import { readScenario } from "../../../packages/cli/src/simulate.ts";
import { headerUsage, printHelp } from "../../usage.ts";

/** Seeds of the table, as slot's. */
const [SEEDS, FIRST] = [64, 9001];

const mean = (xs: readonly number[]) => xs.reduce((sum, x) => sum + x, 0) / xs.length;

function main(): void {
  const { positionals, values } = parseArgs({ allowPositionals: true, options: { player: { type: "string" } } });
  const [out, others] = positionals;
  if (out === undefined || others === undefined) throw new Error(headerUsage(import.meta.url));
  const data = loadGameData();
  const runs = new SearchRuns(data, { seconds: 300, reaction: 0.3, player: readPlayer(values.player) });
  const shortfalls: number[] = [];
  for (const file of readdirSync(out).filter((name) => /^[^.]*(?<!-zero)\.scenario\.json$/.test(name))) {
    const who = file.replace(".scenario.json", "");
    const fights = [join(out, file), join(out, `${who}-zero.scenario.json`)].filter((path) => existsSync(path)).map(readScenario);
    const play = (path: string): number | null => {
      const list = readRules(path, data, fights[0]?.team ?? []);
      return runs.lacks(fights[0] as (typeof fights)[number], list).length > 0 ? null : mean(objectiveOf(fights.map((fight) => runs.play(fight, list, SEEDS, FIRST))));
    };
    const known = readdirSync(others)
      .filter((name) => name.startsWith(`${who}.`) && name.endsWith(".rules.json"))
      .flatMap((name) => {
        const dps = play(join(others, name));
        return dps === null ? [] : [{ name, dps }];
      });
    if (known.length === 0) continue;
    const its = play(join(out, `${who}.rules.json`)) as number;
    const best = known.reduce((a, b) => (b.dps > a.dps ? b : a));
    const short = 1 - its / best.dps;
    shortfalls.push(Math.max(0, short));
    console.log(`${who}: ${Math.round(its)}, the best of ${known.length} known ${Math.round(best.dps)} (${best.name}): ${short > 0 ? `${(100 * short).toFixed(1)}% short` : `${(-100 * short).toFixed(1)}% ahead`}`);
  }
  console.log(`At most ${(100 * Math.max(...shortfalls)).toFixed(1)}% short, ${(100 * mean(shortfalls)).toFixed(1)}% in the mean of ${shortfalls.length}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url) && !printHelp(process.argv.slice(2), import.meta.url)) main();
