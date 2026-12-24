// Where a guided search's CPU goes, by part (round 113, docs/design/rules.md "The search without the old engine"): one search
// from both starts in this process alone, its parts timed from outside; what one part calls of another is the other's.
//
// Usage: node scripts/probes/planning/search-parts.ts --cases =<name> [--player tight|casual] [--rounds 2]
//   --cases   as edit-sources.ts's (its --cases-only prints them; `=<name>`: that one alone)
// One to four minutes a list. Under node scripts/with-lock.ts --kind single --at worktree.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { readScenario } from "@efsim/cli";
import { RuleFight } from "@efsim/lean";
import { Rollouts } from "../../../packages/lean/src/rollouts.ts";
import { guidedSearch } from "../../../packages/cli/src/guided.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { SearchRuns } from "../../../packages/cli/src/ruleruns.ts";
import { commandPool } from "../../../packages/cli/src/rulespool.ts";
import { printHelp } from "../../usage.ts";
import { casesNamed, listOf } from "./edit-sources.ts";

const REST = "edits, tables, the rest";
const ANALYSIS = "the analysis (old engine)";

/** CPU by part: what passes goes to the innermost one entered. */
class Parts {
  private readonly all = new Map<string, { seconds: number; times: number }>();
  private readonly entered: string[] = [];
  private last = process.cpuUsage();

  private passes(): void {
    const { user, system } = process.cpuUsage(this.last);
    this.last = process.cpuUsage();
    this.of(this.entered.at(-1) ?? REST).seconds += (user + system) / 1e6;
  }

  private of(name: string): { seconds: number; times: number } {
    const part = this.all.get(name) ?? { seconds: 0, times: 0 };
    this.all.set(name, part);
    return part;
  }

  enter(name: string, times = 1): void {
    this.passes();
    this.entered.push(name);
    this.of(name).times += times;
  }

  leave(): void {
    this.passes();
    this.entered.pop();
  }

  /** Every call of a class's method counts as the part. */
  watch(prototype: object, method: string, name: string): void {
    const methods = prototype as Record<string, (...args: unknown[]) => unknown>;
    const plain = methods[method] as (...args: unknown[]) => unknown;
    const enter = () => this.enter(name);
    const leave = () => this.leave();
    methods[method] = function (this: unknown, ...args: unknown[]) {
      enter();
      try {
        return plain.apply(this, args);
      } finally {
        leave();
      }
    };
  }

  lines(): string[] {
    this.passes();
    const total = [...this.all.values()].reduce((sum, { seconds }) => sum + seconds, 0);
    const line = (name: string, seconds: number, times: number) => `  ${name.padEnd(34)}${seconds.toFixed(1).padStart(7)} s ${((100 * seconds) / total).toFixed(0).padStart(4)}% ${times ? `${times} of ${((1000 * seconds) / times).toFixed(1)} ms` : ""}`;
    return [...[...this.all].sort((a, b) => b[1].seconds - a[1].seconds).map(([name, { seconds, times }]) => line(name, seconds, times)), line("together", total, 0)];
  }
}

async function main(): Promise<void> {
  const text = (value: string) => ({ type: "string", default: value }) as const;
  const { values } = parseArgs({ options: { cases: text(""), player: text("casual"), rounds: text("2") } });
  const [one, ...others] = casesNamed(values.cases);
  if (!one || others.length > 0) throw new Error("search-parts: --cases names one list: --cases =<name>");
  const data = loadGameData();
  const [scenario, zero] = [readScenario(`${one.scenario}.scenario.json`), readScenario(`${one.scenario}-zero.scenario.json`)];
  const list = listOf(data, one, scenario.team);
  const player = readPlayer(values.player);

  const parts = new Parts();
  const pool = commandPool(data, 1) as { run: (jobs: readonly unknown[]) => Promise<unknown[]> };
  const analysis = pool.run;
  pool.run = async (jobs) => {
    parts.enter(ANALYSIS, jobs.length);
    try {
      return await analysis(jobs);
    } finally {
      parts.leave();
    }
  };
  parts.watch(RuleFight.prototype, "play", "whole fights by lists");
  parts.watch(RuleFight.prototype, "cutsOwnUltimate", "the example checks");
  parts.watch(RuleFight.prototype, "list", "lists compiled");
  parts.watch(Rollouts.prototype, "sample", "rollouts");
  for (const method of ["lacks", "play", "rollouts"]) parts.watch(SearchRuns.prototype, method, "teams compiled and handed over");

  const { runs, analysed, rounds } = await guidedSearch(data, scenario, list, { workers: 1, rounds: Number(values.rounds), also: { scenario: zero, label: "zero" }, ...(player && { player }) });
  const lines = parts.lines();
  process.stdout.write(`${one.name}, ${values.player}: ${runs} fights, ${analysed} analysed, ${rounds.filter(({ kept }) => kept).length} edits kept\n${lines.join("\n")}\nEFSIM-DONE search-parts pass\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  await main();
}
