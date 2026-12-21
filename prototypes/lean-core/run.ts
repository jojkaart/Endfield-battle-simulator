// The lean core's command (README.md): a measurement, not the engine.
//
// Usage: node prototypes/lean-core/run.ts match [--seeds n] [--seconds s] [--team <scenario>…]
//   match   the engine's rule run gives the press schedule; both cores play it; every landing and the end state compared
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { playRules, rulesScenario, type RuleList, type TimelineScenario } from "@efsim/engine";
import { readRules, readScenario } from "@efsim/cli";
import { attacksOf, compileFight } from "./compile.ts";
import { createCore } from "./core.ts";
import { compare, engineReplay, leanReplay, pressesOf } from "./match.ts";
import { createContext } from "@efsim/engine";

export const TEAM = "examples/variants/si-mimino-rossi-akekuri";

export interface Fight {
  readonly data: ReturnType<typeof loadGameData>;
  readonly scenario: TimelineScenario;
  readonly list: RuleList;
}

export function readFight(team = TEAM, seconds = 300): Fight {
  const data = loadGameData();
  const scenario = rulesScenario(data, readScenario(`${team}.scenario.json`), seconds);
  return { data, scenario, list: readRules(`${team.replace(/-zero$/, "")}.rules.json`, data, scenario.team) };
}

/** A fight's scenario at a seed, as `efsim rules` plays it: the battle's rolls and the player's delays both from it. */
export function seeded(scenario: TimelineScenario, seed: number): TimelineScenario {
  return { ...scenario, options: { ...scenario.options, seed } };
}

function match(f: Fight, seeds: number): boolean {
  const { model, ctx } = compileFight(f.data, f.scenario);
  const core = createCore(model);
  let ok = true;
  for (let seed = 1001; seed < 1001 + seeds; seed++) {
    const scenario = seeded(f.scenario, seed);
    const run = playRules(f.data, scenario, f.list, { seed });
    const st = engineReplay(createContext(f.data, { ...scenario, rotation: [] }), run.rotation);
    leanReplay(core, seed, pressesOf(model, run.rotation), scenario.durationFrames, attacksOf(ctx, seed));
    const r = compare(st, core);
    ok &&= r.problems.length === 0;
    process.stdout.write(`seed ${seed}: ${run.rotation.length} presses, ${r.landings} landings, worst relative difference ${r.worst.toExponential(1)}: ${r.problems.length ? "DIFFERS" : "every landing and the end state match"}\n`);
    for (const p of r.problems) process.stdout.write(`  ${p}\n`);
    if (r.problems.length) break;
  }
  return ok;
}

function main(argv: readonly string[]): number {
  const { values, positionals } = parseArgs({ args: [...argv], allowPositionals: true, options: { seeds: { type: "string", default: "4" }, seconds: { type: "string", default: "300" }, team: { type: "string", default: TEAM } } });
  const f = readFight(values.team, Number(values.seconds));
  switch (positionals[0]) {
    case "match":
      return match(f, Number(values.seeds)) ? 0 : 1;
    default:
      process.stderr.write("run.ts match [--seeds n]\n");
      return 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
