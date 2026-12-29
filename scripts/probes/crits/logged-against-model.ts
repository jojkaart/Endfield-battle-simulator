// Round 162: do the logs' hits crit as often as the model's Crit Rate says? Over the development fights against one
// target, each landing of the log check's replay whose logged hit gives its crit: the logged crits against the sum of
// the landing's own Crit Rate (its modifiers', capped at 1), by operator and by hit, with the excess in standard
// deviations, and the damage the excess is worth. A shortfall of the model in one operator is a Crit Rate it lacks; a
// small excess in everyone is what players upload: their luckier runs. A hit whose crits the log leaves out somewhere in
// a fight is left out there: the replay infers the crits (replaycrits.ts) and not the others, so what is known is no
// fair sample (Rossi's ultimate stabs: 465 of 585 known, nearly all crits).
// Usage: node scripts/probes/crits/logged-against-model.ts --out <absolute file.jsonl> [--workers n] [ids…]   (under the lock)
//        node scripts/probes/crits/logged-against-model.ts --from <file.jsonl> [--operator <id part>] [--min n]
import { spawn } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { devFixtures, logBuffReplay } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

/** A hit's landings of one fight: how many, the logged crits, the model's expected ones and their variance, and the damage at the logged crits and at the expected. */
interface CritRow {
  readonly log: string;
  readonly operator: string;
  readonly hit: string;
  readonly n: number;
  /** Its landings whose crit the log doesn't say. */
  readonly unknown: number;
  readonly crits: number;
  readonly expected: number;
  readonly variance: number;
  readonly damage: number;
  readonly atExpected: number;
}

function collect(out: string, ids: readonly string[], shard: number, shards: number): void {
  const data = loadGameData();
  const fights = devFixtures(ids.length ? { ids } : {}).filter(({ fx }) => !fx.severalTargets);
  for (const [i, { short, fx }] of fights.entries()) {
    if (i % shards !== shard) continue;
    const by = new Map<string, { n: number; unknown: number; crits: number; expected: number; variance: number; damage: number; atExpected: number }>();
    for (const h of logBuffReplay(data, fx).replay.hits) {
      if (h.loggedCrit === undefined || !h.zones || !h.modifiers) continue;
      const sum = (zone: string) => (h.modifiers ?? []).reduce((s, m) => s + (m.zone === zone ? m.value : 0), 0);
      const rate = Math.min(1, Math.max(0, sum("critRate")));
      const k = `${h.operator}|${h.hitId}`;
      const at = by.get(k) ?? { n: 0, unknown: 0, crits: 0, expected: 0, variance: 0, damage: 0, atExpected: 0 };
      by.set(k, at);
      if (h.loggedCrit === null) {
        at.unknown += 1;
        continue;
      }
      at.n += 1;
      at.crits += h.loggedCrit ? 1 : 0;
      at.expected += rate;
      at.variance += rate * (1 - rate);
      const bonus = sum("critDamage");
      const base = h.damage / (h.zones.crit || 1);
      at.damage += base * (h.loggedCrit ? 1 + bonus : 1);
      at.atExpected += base * (1 + rate * bonus);
    }
    for (const [k, v] of by) appendFileSync(out, `${JSON.stringify({ log: short, operator: k.split("|")[0], hit: k.split("|")[1], ...v })}\n`);
    process.stderr.write(`logged-against-model ${shard + 1}/${shards}: ${short}\n`);
  }
}

const print = (s: string) => process.stdout.write(`${s}\n`);

function report(all: readonly CritRow[], operator: string | undefined, min: number): void {
  const data = loadGameData();
  const rows = all.filter((r) => !r.unknown);
  print(`${all.length - rows.length} of ${all.length} hits of a fight left out: the log leaves out some of their crits`);
  const table = (title: string, key: (r: CritRow) => string, least: number, most: number): void => {
    const by = new Map<string, CritRow[]>();
    for (const r of rows) if (!operator || r.operator.includes(operator)) by.set(key(r), [...(by.get(key(r)) ?? []), r]);
    print(title);
    const lines = [...by].map(([k, xs]) => {
      const s = (f: (r: CritRow) => number) => xs.reduce((a, r) => a + f(r), 0);
      const [n, crits, expected, variance] = [s((r) => r.n), s((r) => r.crits), s((r) => r.expected), s((r) => r.variance)];
      const fights = new Map<string, number>();
      for (const r of xs) fights.set(r.log, (fights.get(r.log) ?? 0) + r.crits - r.expected);
      return { k, n, crits, expected, z: variance ? (crits - expected) / Math.sqrt(variance) : 0, worth: s((r) => r.damage) / s((r) => r.atExpected) - 1, over: [...fights.values()].filter((d) => d > 0).length, fights: fights.size };
    });
    for (const l of lines.filter((x) => x.n >= least).sort((a, b) => Math.abs(b.z) - Math.abs(a.z)).slice(0, most)) print(`  ${l.k.padEnd(52)} ${String(l.n).padStart(6)} hits: ${(100 * l.crits / l.n).toFixed(1).padStart(5)}% crit, model ${(100 * l.expected / l.n).toFixed(1).padStart(5)}%, ${l.z >= 0 ? "+" : ""}${l.z.toFixed(1)} sd; damage ${(100 * l.worth).toFixed(1).padStart(5)}%; over in ${l.over} of ${l.fights}`);
  };
  const name = (op: string) => data.operators[op]?.name ?? op;
  table("All", () => "every operator", 0, 1);
  table("By operator", (r) => name(r.operator), min, 40);
  table("By hit", (r) => `${name(r.operator)} ${r.hit}`, min, 25);
}

function main(): void {
  const args = process.argv.slice(2);
  const at = (o: string) => (args.includes(o) ? args[args.indexOf(o) + 1] : undefined);
  const valued = new Set(["--out", "--from", "--workers", "--shard", "--operator", "--min"]);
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
  if (from) report(readFileSync(resolve(from), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as CritRow), at("--operator"), Number(at("--min") ?? 30));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!printHelp(process.argv.slice(2), import.meta.url)) main();
}
