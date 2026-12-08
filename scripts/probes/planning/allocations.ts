// Probe (scripts/probes/README.md): round 65 (2026-12-08, the simulation's speed): where a rule run allocates, and
// which lines of a function take its self time. Since round 66 (the round-65-speed-friction report point 2) both are
// scripts/profile.ts's, for any command: `node scripts/profile.ts --alloc [--lines <function>] [--base <ref>] -- rules
// <scenario> <rules> --seeds 2` (the allocation table beside the CPU ones, both trees side by side with --base), and
// `node scripts/profile.ts --read scratch/profile/<time>/tree --lines <function>`. This probe keeps the in-process form,
// playRules alone without the CLI's start-up (the game data, the modules), through profile.ts's readers: the
// inspector's sampling heap profiler over playRules runs, objects a minor or major GC collected included, summed by the
// allocating function (round 65: landing.ts addHits' copy of TimelineState.hits 16%, runTriggers 7%, situationAt 6%).
//
// Usage: node scripts/probes/planning/allocations.ts <scenario.json> <rules.json> [--seeds n] [--top n]   (writes nothing)
//        node scripts/probes/planning/allocations.ts --lines <profile dir> <function> [--top n]   (profile.ts --read … --lines)
//   --seeds  playRules runs sampled, seeds from 1001 (default 2; one warm-up run at seed 999 first, unsampled)
//   --top    rows printed (default 30)
//   Heavy (a run per seed, slower under the sampler): under `node scripts/with-lock.ts --kind single`.
import { Session } from "node:inspector/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { playRules, rulesFight } from "@efsim/engine";
import { readRules, readScenario } from "@efsim/cli";
import { allocations, allocLines, lineTickLines, profileFiles, readProfile, type HeapNode } from "../../profile.ts";
import { printHelp } from "../../usage.ts";

async function main(argv: readonly string[]): Promise<number> {
  const { values, positionals } = parseArgs({ args: [...argv], allowPositionals: true, options: { seeds: { type: "string" }, top: { type: "string" }, lines: { type: "boolean" } } });
  const top = Number(values.top ?? 30);
  if (values.lines) {
    const [dir, fn] = positionals;
    if (!dir || !fn) throw new Error("--lines takes a profile folder and a function name (--help)");
    process.stdout.write(lineTickLines(profileFiles(dir).map(readProfile), fn, top).join("\n") + "\n");
    return 0;
  }
  const [scenarioFile, rulesFile] = positionals;
  if (!scenarioFile || !rulesFile) throw new Error("takes a scenario and a rules list (--help)");
  const data = loadGameData();
  const scenario = rulesFight(readScenario(scenarioFile));
  const list = readRules(rulesFile, data, scenario.team);
  const seeds = Number(values.seeds ?? 2);
  playRules(data, scenario, list, { seed: 999 });
  const session = new Session();
  session.connect();
  await session.post("HeapProfiler.enable");
  await session.post("HeapProfiler.startSampling", { samplingInterval: 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  for (let s = 0; s < seeds; s++) playRules(data, scenario, list, { seed: 1001 + s });
  const { profile } = (await session.post("HeapProfiler.stopSampling")) as unknown as { readonly profile: { readonly head: HeapNode } };
  session.disconnect();
  process.stdout.write(allocLines(allocations([profile]), top, `${seeds} playRules run(s)`).join("\n") + "\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main(process.argv.slice(2)).then(
    (c) => (process.exitCode = c),
    (e: unknown) => {
      process.stderr.write(`${e instanceof Error ? e.message : String(e)}\n`);
      process.exitCode = 1;
    },
  );
}
