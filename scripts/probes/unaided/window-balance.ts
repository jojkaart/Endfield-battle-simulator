// Round 162: do combos light as often in the simulation of a logged fight as in the log check's replay of it, every
// logged press made at its logged frame (unaidedRun `waive`)? Per fight and operator the combo windows an event opened
// (a new window, no refresh, none a press forced) on each side. Chance goes both ways; a simulation whose combos lit
// less often would press fewer of them in any fight it plays.
// Usage: node scripts/probes/unaided/window-balance.ts --out <absolute file.jsonl> [--workers n] [ids…]   (under the lock)
//        node scripts/probes/unaided/window-balance.ts --from <file.jsonl>
import { spawn } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { devFixtures, logBuffReplay, unaidedRun } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

interface WindowRow {
  readonly log: string;
  readonly operator: string;
  readonly check: number;
  readonly simulated: number;
  /** The check's windows a logged press found shut: an opener neither side has. */
  readonly forced: number;
}

function collect(out: string, ids: readonly string[], shard: number, shards: number): void {
  const data = loadGameData();
  const fights = devFixtures(ids.length ? { ids } : {}).filter(({ fx }) => !fx.severalTargets);
  for (const [i, { short, fx }] of fights.entries()) {
    if (i % shards !== shard) continue;
    const replay = logBuffReplay(data, fx);
    for (const { operator } of fx.team) {
      const stretches = (replay.replay.windowHistory ?? []).filter((w) => w.operator === operator);
      const run = unaidedRun(data, short, fx, { replay, waive: () => true, watch: operator });
      const row: WindowRow = {
        log: short,
        operator,
        check: stretches.filter((w) => w.first.kind === "opened").length,
        simulated: (run.windows?.openings ?? []).filter((o) => o.kind === "opened").length,
        forced: stretches.filter((w) => w.first.kind === "forced").length,
      };
      appendFileSync(out, `${JSON.stringify(row)}\n`);
    }
    process.stderr.write(`window-balance ${shard + 1}/${shards}: ${short}\n`);
  }
}

const print = (s: string) => process.stdout.write(`${s}\n`);

function report(rows: readonly WindowRow[]): void {
  const data = loadGameData();
  const line = (title: string, xs: readonly WindowRow[]) => {
    const sum = (f: (r: WindowRow) => number) => xs.reduce((s, r) => s + f(r), 0);
    const [check, sim] = [sum((r) => r.check), sum((r) => r.simulated)];
    print(`  ${title.padEnd(16)} ${String(check).padStart(5)} → ${String(sim).padStart(5)} (${check ? `${(100 * (sim / check - 1)).toFixed(1).padStart(5)}%` : "-"}); fewer in ${String(xs.filter((r) => r.simulated < r.check).length).padStart(3)}, more in ${String(xs.filter((r) => r.simulated > r.check).length).padStart(3)} of ${xs.length}; forced in the check ${sum((r) => r.forced)}`);
  };
  print("Combo windows an event opened, the log check → the simulation with every press on time");
  line("every operator", rows);
  const by = new Map<string, WindowRow[]>();
  for (const r of rows) by.set(r.operator, [...(by.get(r.operator) ?? []), r]);
  for (const [op, xs] of [...by].sort((a, b) => b[1].length - a[1].length)) line(data.operators[op]?.name ?? op, xs);
}

function main(): void {
  const args = process.argv.slice(2);
  const at = (o: string) => (args.includes(o) ? args[args.indexOf(o) + 1] : undefined);
  const valued = new Set(["--out", "--from", "--workers", "--shard"]);
  const ids = args.filter((a, i) => !a.startsWith("--") && !valued.has(args[i - 1] ?? ""));
  const [out, from, shard] = [at("--out"), at("--from"), at("--shard")];
  if (out && shard) {
    const [i, n] = shard.split("/").map(Number) as [number, number];
    collect(resolve(out), ids, i, n);
  } else if (out) {
    writeFileSync(resolve(out), "");
    const n = Number(at("--workers") ?? 1);
    for (let i = 0; i < n; i++) {
      spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), "--out", resolve(out), "--shard", `${i}/${n}`, ...ids], { stdio: "inherit" })
        .on("exit", (code) => { if (code) process.exitCode = 1; });
    }
  }
  if (from) report(readFileSync(resolve(from), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as WindowRow));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!printHelp(process.argv.slice(2), import.meta.url)) main();
}
