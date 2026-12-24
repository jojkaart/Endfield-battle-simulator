// Do the examples written as rotations give the same fight on the lean core? Where `node scripts/lean.ts match` plays rule
// lists, this plays each example's rotation on the engine, takes the frame every press starts at, and plays those presses
// on both. Round 96 (lean core, stage 2, set B); it found that the core dropped the oldest of Mi Fu's Amaranthine Cleaves.
//
// Left out, on both sides: dives and swaps, which the core doesn't play, and an example's own enemy attacks and enemy HP.
// An example that can't be played without those says so ("not played").
//
// Usage: node scripts/probes/timing/lean-rotations.ts [<a part of the example's name>…]
import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readScenario } from "@efsim/cli";
import { loadGameData } from "@efsim/data";
import { createContext, replayStates, type GameData, type TimelineScenario } from "@efsim/engine";
import { LeanCore, compareFight, compileFight, energyAtStart, engineReplay, pressesOf } from "@efsim/lean";
import { printHelp } from "../../usage.ts";

const NOT_PLAYED_BY_THE_CORE = /plunging|^swap$/;

/** What differs between the two engines, as compareFight words it, and how many presses were played. */
function compareRotation(data: GameData, example: TimelineScenario): { problems: readonly string[]; presses: number } {
  const { enemyActions: _attacks, enemyHp: _hp, ...rest } = example as TimelineScenario & { enemyActions?: unknown; enemyHp?: unknown };
  const scenario = { ...rest, options: { ...example.options, crit: "distribution", seed: 1 } } as TimelineScenario;
  const { presses } = replayStates(data, scenario);
  const rotation = presses
    .filter(({ action }) => !NOT_PLAYED_BY_THE_CORE.test(action.skill))
    .map(({ action, after }) => {
      const at = after.casts.findLast((cast) => cast.operator === action.operator)?.frame;
      if (at === undefined) throw new Error(`${action.operator}'s ${action.skill} has no cast`);
      return { ...action, at };
    });
  const bare = { ...scenario, rotation: [] };
  const { model, names } = compileFight(data, bare);
  const report = new LeanCore(model).playOne(1, { presses: pressesOf(names, rotation) }, { energy: energyAtStart(names, scenario), record: true, endState: true });
  return { problems: compareFight(engineReplay(createContext(data, bare), rotation), report, names).problems, presses: rotation.length };
}

function main(wanted: readonly string[]): void {
  const data = loadGameData();
  const files = readdirSync("examples").filter((file) => file.endsWith(".scenario.json"));
  for (const file of files.filter((name) => wanted.length === 0 || wanted.some((part) => name.includes(part)))) {
    const example = readScenario(`examples/${file}`);
    if (example.rotation.length === 0) continue;
    let told: string;
    try {
      const { problems, presses } = compareRotation(data, example);
      told = `${presses} presses, ${problems.length === 0 ? "equal" : problems.slice(0, 2).join(" | ")}`;
    } catch (error) {
      told = `not played: ${(error as Error).message}`;
    }
    process.stdout.write(`${file.replace(".scenario.json", "")}: ${told.slice(0, 500)}\n`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main(process.argv.slice(2));
}
