// What a search for a fight with one Stagger finds against the searches for other fights (docs/design/rules.md "A fight
// with one Stagger"): a quick guided search from the team's two best simple lists by each goal, and what its best list
// deals in each fight, on 32 fresh seeds. From empty ultimate bars.
//
//   node scripts/probes/planning/short-fight.ts <scenario.json>… [--goals stagger,s65,s300] [--luck 0,1]
//        [--player <name>] [--rows <file>]
//
// --rows <file>: a JSON line per search, with its list. Searches use one thread each, so start several beside each other.
import { appendFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import type { TimelineScenario } from "@efsim/engine";
import { playOptionsOf, playSettings, type PlayOptions } from "../../../packages/cli/src/diagnose.ts";
import { guidedSearch, keptList } from "../../../packages/cli/src/guided.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { SearchRuns } from "../../../packages/cli/src/ruleruns.ts";
import { bestStarts, plainLists } from "../../../packages/cli/src/searchstarts.ts";
import { readScenario } from "../../../packages/cli/src/simulate.ts";
import { printHelp } from "../../usage.ts";

const GOALS = { stagger: { toStagger: true }, s65: { seconds: 65 }, s300: { seconds: 300 } } satisfies Record<string, PlayOptions>;
type Goal = keyof typeof GOALS;
/** How many simple lists a search begins with, one by one. */
const STARTS = 2;
const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

function main(): void {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { goals: { type: "string", default: "stagger,s65,s300" }, luck: { type: "string", default: "0" }, player: { type: "string" }, rows: { type: "string" } },
  });
  const data = loadGameData();
  const player = readPlayer(values.player);
  for (const file of positionals) {
    const scenario: TimelineScenario = { ...readScenario(file), startEnergy: {} };
    const goals = values.goals.split(",") as Goal[];
    const unknown = goals.filter((goal) => !(goal in GOALS));
    if (unknown.length > 0) throw new Error(`--goals ${unknown.join(",")}: ${Object.keys(GOALS).join(", ")}`);
    const optionsOf = (goal: Goal): PlayOptions => ({ ...GOALS[goal], ...(player && { player }) });
    const runsBy = (goal: Goal) => new SearchRuns(data, playSettings(data, scenario, playOptionsOf(optionsOf(goal))).settings);
    for (const goal of goals) for (const luck of values.luck.split(",").map(Number)) {
      const begun = process.cpuUsage();
      const runs = runsBy(goal);
      const simple = plainLists(data, scenario.team.map(({ operator }) => operator)).map((list) => ({ list, fights: [scenario], words: "" }));
      const found = bestStarts(runs, simple, STARTS, undefined, luck).map(({ list }) => keptList(guidedSearch(data, scenario, list, { ...optionsOf(goal), verifySeeds: 0, checkSeeds: 0, luck })));
      const { user, system } = process.cpuUsage(begun);
      const told = found.map((list) => ({ list, dps: Object.fromEntries((Object.keys(GOALS) as Goal[]).map((by) => [by, Math.round(mean(runsBy(by).dps(scenario, list, 32, 3001)))])) as Record<Goal, number> }));
      const [top] = told.sort((a, b) => b.dps[goal] - a.dps[goal]);
      const row = { file, goal, luck, cpu: Math.round((user + system) / 1e6), ...top };
      if (values.rows) appendFileSync(values.rows, `${JSON.stringify(row)}\n`);
      process.stdout.write(`${file} by ${goal}, luck ${luck} (${row.cpu} s CPU): ${Object.entries(top?.dps ?? {}).map(([by, dps]) => `${by} ${dps}`).join(", ")}\n`);
    }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main();
}
