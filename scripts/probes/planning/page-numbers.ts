// The team pages' headline numbers (docs/teams/): what each example list deals, for the players it is made for, as the
// mean of a full and an empty start, DPS over the whole fight. After a change that moves the teams, run it here and
// at the commit before and put what moved on the pages.
//
// Usage: node scripts/probes/planning/page-numbers.ts [--seeds 128] [--first 70001] [--cases <name part>,…] [--against <file>] > <file>
//   --against   an earlier run's output: each number's paired change
// One thread, a few seconds a list. The other commit's code: node scripts/at-commit.ts <base> --run scripts/probes/planning/page-numbers.ts
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { readRules, readScenario } from "@efsim/cli";
import { pairedGain, resolveRuleList, startsObjective } from "@efsim/engine";
import { playSettings } from "../../../packages/cli/src/diagnose.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { SearchRuns } from "../../../packages/cli/src/ruleruns.ts";
import { printHelp } from "../../usage.ts";
import { allCases } from "./guided-ab.ts";

interface Row {
  readonly name: string;
  readonly player: string;
  /** By start (full, empty), each seed's DPS. */
  readonly dps: readonly (readonly number[])[];
}

const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** The lists a player isn't said to be made for are for both. */
const playersOf = (name: string) => (name.endsWith("-precise") ? ["tight"] : /-casual(-stronger)?$/.test(name) ? ["casual"] : ["tight", "casual"]);

function main(): void {
  const { values } = parseArgs({ options: { seeds: { type: "string", default: "128" }, first: { type: "string", default: "70001" }, cases: { type: "string", default: "" }, against: { type: "string" } } });
  const data = loadGameData();
  const before = values.against === undefined ? [] : readFileSync(values.against, "utf8").split("\n").flatMap((line) => (line.startsWith("{") ? [JSON.parse(line) as Row] : []));
  const print = (line: string) => process.stdout.write(`${line}\n`);
  const named = allCases().filter(({ name }) => !/ (weak|bare)$/.test(name) && values.cases.split(",").some((part) => name.includes(part)));
  for (const one of named)
    for (const player of playersOf(one.name)) {
      const profile = readPlayer(player);
      const perStart = [one.scenario, `${one.scenario}-zero`].map((file) => {
        const scenario = readScenario(`${file}.scenario.json`);
        const { settings } = playSettings(data, scenario, profile ? { player: profile } : {});
        const list = resolveRuleList(data, scenario.team.map(({ operator }) => operator), readRules(one.rules, data, scenario.team));
        // A commit before round 123 counts its `dps` from the opener's end, so the damage it is.
        return new SearchRuns(data, settings).play(scenario, list, Number(values.seeds), Number(values.first)).map(({ total }) => total / settings.seconds);
      });
      const row: Row = { name: one.name, player, dps: perStart };
      const both = startsObjective(perStart);
      const was = before.find((x) => x.name === row.name && x.player === player);
      const changed = (a: readonly number[], b: readonly number[]) => {
        const { gain, se } = pairedGain(a, b);
        return `${(100 * gain).toFixed(1)}% ± ${(100 * se).toFixed(1)}`;
      };
      const [full, empty] = perStart as [number[], number[]];
      const change = was ? `; against before: ${changed(startsObjective(was.dps), both)} (full ${changed(was.dps[0] ?? [], full)}, empty ${changed(was.dps[1] ?? [], empty)})` : "";
      print(`${row.name}, ${player}: ${Math.round(mean(both))} (full ${Math.round(mean(full))}, empty ${Math.round(mean(empty))})${change}`);
      print(JSON.stringify(row));
    }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main();
}
