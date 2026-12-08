// Probe (scripts/probes/README.md): round 65 (2026-12-08, the simulation's speed): where a rule run allocates, and
// which lines of a function take its self time. A CPU profile shows GC as one line (about 11% of a run in round 65);
// this names the functions whose allocations feed it: the inspector's sampling heap profiler over playRules runs,
// objects a minor or major GC collected included, summed by the allocating function (round 65: landing.ts addHits'
// copy of TimelineState.hits 16%, runTriggers 7%, situationAt 6%). `--lines` reads profiles made earlier (`node
// scripts/profile.ts`'s scratch/profile/<time>/tree, or any .cpuprofile folder) and sums one function's self ticks by
// source line (the profile's positionTicks; round 65: runTriggers' triggerState spread, a third of its self time).
//
// Usage: node scripts/probes/planning/allocations.ts <scenario.json> <rules.json> [--seeds n] [--top n]   (writes nothing)
//        node scripts/probes/planning/allocations.ts --lines <profile dir> <function> [--top n]
//   --seeds  playRules runs sampled, seeds from 1001 (default 2; one warm-up run at seed 999 first, unsampled)
//   --top    rows printed (default 30)
//   Heavy (a run per seed, slower under the sampler): under `node scripts/with-lock.ts --kind single`.
import { readdirSync, readFileSync } from "node:fs";
import { Session } from "node:inspector/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { playRules, rulesFight } from "@efsim/engine";
import { readRules, readScenario } from "@efsim/cli";
import { printHelp } from "../../usage.ts";

interface SampleNode {
  readonly callFrame: { readonly functionName: string; readonly url: string; readonly lineNumber: number };
  readonly selfSize: number;
  readonly children: readonly SampleNode[];
}

interface ProfileNode {
  readonly callFrame: { readonly functionName: string; readonly url: string };
  readonly positionTicks?: readonly { readonly line: number; readonly ticks: number }[];
}

/** A sampled heap profile's self bytes by allocating function (`name file:line`), largest first, and the total. */
export function allocationsByFunction(head: SampleNode): { readonly total: number; readonly rows: readonly (readonly [string, number])[] } {
  const self = new Map<string, number>();
  let total = 0;
  const walk = (n: SampleNode): void => {
    const f = n.callFrame;
    const k = `${f.functionName || "(anonymous)"} ${f.url.split("/").slice(-1)[0]}:${f.lineNumber + 1}`;
    self.set(k, (self.get(k) ?? 0) + n.selfSize);
    total += n.selfSize;
    for (const c of n.children) walk(c);
  };
  walk(head);
  return { total, rows: [...self].sort((a, b) => b[1] - a[1]) };
}

/** One function's self ticks by `file:line` over the .cpuprofile files of a folder, largest first, and the total. */
export function lineTicks(dir: string, fn: string): { readonly total: number; readonly rows: readonly (readonly [string, number])[] } {
  const byLine = new Map<string, number>();
  let total = 0;
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".cpuprofile"))) {
    const p = JSON.parse(readFileSync(join(dir, f), "utf8")) as { readonly nodes: readonly ProfileNode[] };
    for (const n of p.nodes) {
      if (n.callFrame.functionName !== fn) continue;
      for (const t of n.positionTicks ?? []) {
        const k = `${n.callFrame.url.split("/").slice(-1)[0]}:${t.line}`;
        byLine.set(k, (byLine.get(k) ?? 0) + t.ticks);
        total += t.ticks;
      }
    }
  }
  return { total, rows: [...byLine].sort((a, b) => b[1] - a[1]) };
}

async function main(argv: readonly string[]): Promise<number> {
  const { values, positionals } = parseArgs({ args: [...argv], allowPositionals: true, options: { seeds: { type: "string" }, top: { type: "string" }, lines: { type: "boolean" } } });
  const top = Number(values.top ?? 30);
  if (values.lines) {
    const [dir, fn] = positionals;
    if (!dir || !fn) throw new Error("--lines takes a profile folder and a function name (--help)");
    const { total, rows } = lineTicks(dir, fn);
    process.stdout.write(`${fn}: ${total} self ticks\n`);
    for (const [k, v] of rows.slice(0, top)) process.stdout.write(`${String(v).padStart(7)}  ${k}\n`);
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
  const { profile } = (await session.post("HeapProfiler.stopSampling")) as unknown as { readonly profile: { readonly head: SampleNode } };
  session.disconnect();
  const { total, rows } = allocationsByFunction(profile.head);
  process.stdout.write(`sampled ${(total / 1e6).toFixed(1)} MB allocated over ${seeds} run(s)\n`);
  for (const [k, v] of rows.slice(0, top)) process.stdout.write(`${(v / 1e6).toFixed(1).padStart(8)} MB  ${((100 * v) / total).toFixed(1).padStart(5)}%  ${k}\n`);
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
