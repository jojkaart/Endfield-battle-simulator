// Round 69 (open-problems "The unaided simulation of the logs" point 5): the unaided simulation's cast-lock holds split
// into roots and drift, and the roots by kind. Since round 70 (the round-69-cast-locks report point 2) a thin caller of
// `zmdlogs unaided --locks` / `--chain-pairs` (packages/logs unaidedlocks.ts unaidedLockLines, chainPairLines), kept
// for its `--jsonl` input (a `zmdlogs unaided --all --json` file of another tree's runs) and for the citations of its
// round-69 numbers; the view is the place for a new question (`--kept-from <ref>`, `--against <ref>`, `--operator`).
// A lock hold is a press the previous cast's lock held (UnaidedPress gate `lock`, own > 0). A root: the operator's
// previous started press began within 2 frames of its logged frame and this press was judged from its own logged frame;
// drift: the rest. The kinds: the placement's (a shared key's choice, a cast opened beside its key's running one), a
// chain step reached through attack presses the log doesn't show ("fill"), a chain step before its window opens, a
// step held by a skill's lock, a skill held by a cast's lock.
// Reads the unaided runs measure kept (`npm run measure -- --at <ref> --unaided`; nothing replayed, no lock) or a
// `zmdlogs unaided --all --json` file; the development logs only (keptUnaided refuses a hold-out).
// Run: node scripts/probes/timing/lock-roots.ts (--from <ref> | --jsonl <file>) [--pairs n] [--chains]
//   --from      the measured commit whose kept unaided runs it reads (the view: zmdlogs unaided --all --kept-from <ref> --locks)
//   --jsonl     a file of `zmdlogs unaided --json` lines instead
//   --pairs     how many (operator, previous → held skill) root pairs to print (default 25; the view's --top)
//   --chains    the chain-pair table instead (the view's --chain-pairs)
// Round 69 at d099c54: 2807 lock holds (2098 s), 769 roots (565 s); by their runs' roots 1536 holds (1472 s) behind a
// fill, 1153 (535 s) behind another lock root; at e2d34a9 (a chain step's chain goes on through its action): 2002 lock
// holds (1105 s), 778 roots (327 s), 440 of them (75 s) a chain step before its window opens.
import { loadGameData } from "@efsim/data";
import { chainPairLines, chainPairs, devFixtures, keptUnaided, unaidedLockLines, type UnaidedRun } from "@efsim/logs";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { printHelp } from "../../usage.ts";

function main(): void {
  const args = process.argv.slice(2);
  const valueOf = (flag: string) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const from = valueOf("--from");
  const jsonl = valueOf("--jsonl");
  if (!from === !jsonl) {
    process.stderr.write("lock-roots: --from <ref> or --jsonl <file> (see --help)\n");
    process.exit(2);
  }
  const data = loadGameData();
  let runs: UnaidedRun[];
  if (jsonl) runs = readFileSync(jsonl, "utf8").trim().split("\n").map((l) => JSON.parse(l) as UnaidedRun);
  else {
    const files = devFixtures().map((d) => d.file);
    const { kept, missing } = keptUnaided(files, {}, { from: from as string });
    if (missing.length) process.stderr.write(`lock-roots: ${missing.length} of ${files.length} logs have no kept run at ${from} (\`npm run measure -- --at ${from} --unaided\`)\n`);
    runs = [...kept.values()];
  }
  const lines = args.includes("--chains") ? chainPairLines(data, chainPairs(data, runs)) : unaidedLockLines(data, runs, { top: Number(valueOf("--pairs") ?? 25) });
  process.stdout.write(`${lines.join("\n")}\n`);
}

// The entry guard: run as a script, it answers --help and runs main; imported, it runs nothing.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main();
}
