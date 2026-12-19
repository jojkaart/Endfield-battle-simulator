// Probe (round 69, agent C; scripts/probes/README.md): a kit stack's value at each of its owner's presses in the
// unaided simulation against the log check's replay. Since round 71 (the round-70-unaided-views report point 6) every
// question it answers is a `zmdlogs unaided` option, and this probe is a thin caller of their functions (packages/logs
// unaidedstate.ts), kept for the docs that cite it:
// - the stack per press: `zmdlogs unaided <fixture…> --stack <owner:stack> [--diff]` (unaidedStateRows; `--kit-buff
//   <owner:id>` the same for a kit buff);
// - `--watch`: `zmdlogs unaided <fixture…> --trigger <owner:trigger> --list` (triggerPairs);
// - `--at-hits <regex>` (round 69's `--consumer <skill> --hit <hit>`): `zmdlogs unaided <fixture…> --stack
//   <owner:stack> --at-hits <regex>`, the value the frame before each landing whose skillId:hitId matches, both sides
//   (unaidedHitStateRows);
// - `--element <element>`: `zmdlogs unaided <fixture…> --element <element>`, both sides' status events of that element
//   in time order (unaidedElementRows).
//
// Usage: node scripts/probes/kits/unaided-stack.ts <owner:stack> <fixture…> [--watch <owner:trigger>]… [--at-hits <regex>] [--element <element>] [--diff]
//   e.g. node scripts/probes/kits/unaided-stack.ts chr_0016_laevat:melting_flame 012a --watch chr_0016_laevat:final_strike_absorb --at-hits 'normal_skill.*:.*extra'
//   --diff: only the presses whose values differ. `--consumer` and `--hit` are refused, naming `--at-hits`.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { devFixtures, logBuffReplay, triggerPairLines, unaidedElementLines, unaidedElementRows, unaidedHitStateLines, unaidedHitStateRows, unaidedStateLines, unaidedStateRows, unaidedTriggerPairs } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

function main(argv: readonly string[]): number {
  const args = [...argv];
  const take = (flag: string): string[] => {
    const out: string[] = [];
    for (let i = args.indexOf(flag); i >= 0; i = args.indexOf(flag)) {
      out.push(args[i + 1] as string);
      args.splice(i, 2);
    }
    return out;
  };
  if (args.includes("--consumer") || args.includes("--hit")) {
    process.stderr.write("unaided-stack.ts: --consumer and --hit are --at-hits <regex> since round 71 (a landing's skillId:hitId, e.g. 'normal_skill.*:.*extra'), or `zmdlogs unaided <fixture> --stack <owner:stack> --at-hits <regex>`\n");
    return 2;
  }
  const watch = take("--watch");
  const atHits = take("--at-hits")[0];
  const element = take("--element")[0];
  const diffOnly = args.includes("--diff");
  const [spec, ...ids] = args.filter((a) => a !== "--diff");
  if (!spec || !ids.length) {
    process.stderr.write("usage: unaided-stack.ts <owner:stack> <fixture…>\n");
    return 2;
  }
  const data = loadGameData();
  for (const { short, fx } of devFixtures({ ids })) {
    const replay = logBuffReplay(data, fx);
    process.stdout.write(`${unaidedStateLines(data, unaidedStateRows(data, short, fx, { stack: spec }, { replay }), { diff: diffOnly }).join("\n")}\n`);
    for (const w of watch) process.stdout.write(`${triggerPairLines(unaidedTriggerPairs(data, short, fx, w), w, { list: true }).join("\n")}\n`);
    if (atHits) process.stdout.write(`${unaidedHitStateLines(data, unaidedHitStateRows(data, short, fx, { stack: spec }, new RegExp(atHits), { replay })).join("\n")}\n`);
    if (element) process.stdout.write(`${unaidedElementLines(data, unaidedElementRows(data, short, fx, element, { replay }), element).join("\n")}\n`);
  }
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
