// Round 162: which hits land more or less often, or for more or less, in the simulation of a logged fight than in the log
// check's replay of it, every logged press made at its logged frame (unaidedRun `waive`; `--plain`: its own gates
// obeyed)? Chance goes both ways over the fights; a rule the simulation has wrong leans one way in most of them, and so
// does a state at its cap, which a disturbance can only lower. The check's side is the replay's own landings, those the
// log shows missed included, and hits the simulation weighs by their chance to land (Liino's beats) count whole there:
// how far an operator is from the log is noise-floor.ts `--on-time`'s `again` run.
// Usage: node scripts/probes/unaided/landing-balance.ts --out <absolute file.jsonl> [--plain] [--workers n] [ids…]   (under the lock)
//        node scripts/probes/unaided/landing-balance.ts --from <file.jsonl> [--operator <id part>] [--rows n]
import { spawn } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import type { LandedHit } from "@efsim/engine";
import { devFixtures, fightCategory, logBuffReplay, unaidedRun } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

export interface BalanceRow {
  readonly log: string;
  readonly category: string;
  /** The check's damage of the whole fight. */
  readonly whole: number;
  /** By operator and hit: the check's landings and damage, then the simulation's. */
  readonly hits: Readonly<Record<string, readonly [number, number, number, number]>>;
}

function collect(out: string, ids: readonly string[], shard: number, shards: number, plain: boolean): void {
  const data = loadGameData();
  const fights = devFixtures(ids.length ? { ids } : {}).filter(({ fx }) => !fx.severalTargets);
  for (const [i, { short, fx }] of fights.entries()) {
    if (i % shards !== shard) continue;
    const replay = logBuffReplay(data, fx);
    const run = unaidedRun(data, short, fx, { replay, landings: true, ...(plain ? {} : { waive: () => true }) });
    const hits: Record<string, [number, number, number, number]> = {};
    const put = (h: LandedHit, side: 0 | 2) => {
      const at = (hits[`${h.operator}|${h.hitId}`] ??= [0, 0, 0, 0]);
      at[side] += 1;
      at[side + 1] = (at[side + 1] ?? 0) + h.damage;
    };
    for (const h of replay.replay.hits) put(h, 0);
    for (const h of run.landings ?? []) put(h, 2);
    const row: BalanceRow = { log: short, category: fightCategory(data, fx).category, whole: Object.values(hits).reduce((s, h) => s + h[1], 0), hits };
    appendFileSync(out, `${JSON.stringify(row)}\n`);
    process.stderr.write(`landing-balance ${shard + 1}/${shards}: ${short}\n`);
  }
}

const print = (s: string) => process.stdout.write(`${s}\n`);

function report(rows: readonly BalanceRow[], operator: string | undefined, most: number): void {
  const data = loadGameData();
  const whole = rows.reduce((s, r) => s + r.whole, 0);
  const groups = new Map<string, (readonly [number, number, number, number])[]>();
  for (const r of rows) for (const [k, h] of Object.entries(r.hits)) if (!operator || k.includes(operator)) groups.set(k, [...(groups.get(k) ?? []), h]);
  const table = [...groups].map(([k, hs]) => {
    const [n, d, m, e] = hs.reduce<[number, number, number, number]>((s, h) => [s[0] + h[0], s[1] + h[1], s[2] + h[2], s[3] + h[3]], [0, 0, 0, 0]);
    // What the count costs at the check's mean hit, and what the weaker or stronger hit does.
    const mean = n ? d / n : 0;
    return { k, n, m, d, e, count: n ? (m - n) * mean : e, value: n ? e - m * mean : 0, fewer: hs.filter((h) => h[2] < h[0]).length, more: hs.filter((h) => h[2] > h[0]).length, fights: hs.length };
  });
  const sum = (f: (t: (typeof table)[number]) => number) => (100 * table.reduce((s, t) => s + f(t), 0)) / whole;
  print(`${rows.length} fights; simulated against the check: ${sum((t) => t.e - t.d).toFixed(1)}% of its damage: hits landing more or less often ${sum((t) => t.count).toFixed(1)}%, for more or less ${sum((t) => t.value).toFixed(1)}%`);
  const line = (t: (typeof table)[number]) => {
    const [op, hit] = t.k.split("|") as [string, string];
    print(`  ${(data.operators[op]?.name ?? op).padEnd(14)} ${hit.replace(/^chr_\d+_[a-z]+_/, "").padEnd(46)} ${String(t.n).padStart(5)} → ${String(t.m).padStart(5)}; fewer in ${String(t.fewer).padStart(2)}, more in ${String(t.more).padStart(2)} of ${String(t.fights).padStart(2)}; count ${((100 * t.count) / whole).toFixed(2)}%, value ${((100 * t.value) / whole).toFixed(2)}% (each ${t.m && t.n ? (100 * (t.e / t.m / (t.d / t.n) - 1)).toFixed(0) : "-"}%)`);
  };
  print("By what their count costs or gives:");
  for (const t of [...table].sort((a, b) => Math.abs(b.count) - Math.abs(a.count)).slice(0, most)) line(t);
  print("Leaning one way (a sign test under 0.02), by count, not above:");
  const shown = new Set([...table].sort((a, b) => Math.abs(b.count) - Math.abs(a.count)).slice(0, most).map((t) => t.k));
  for (const t of table.filter((x) => !shown.has(x.k) && lean(x.fewer, x.more) < 0.02).sort((a, b) => Math.abs(b.m - b.n) - Math.abs(a.m - a.n)).slice(0, most)) line(t);
  print("By operator: its damage in the check, then count and value of its hits against its own damage");
  const ops = new Map<string, { d: number; count: number; value: number }>();
  for (const t of table) {
    const o = t.k.split("|")[0] as string;
    const at = ops.get(o) ?? { d: 0, count: 0, value: 0 };
    ops.set(o, { d: at.d + t.d, count: at.count + t.count, value: at.value + t.value });
  }
  for (const [o, t] of [...ops].sort((a, b) => a[1].count + a[1].value - b[1].count - b[1].value)) print(`  ${(data.operators[o]?.name ?? o).padEnd(14)} ${((100 * t.d) / whole).toFixed(1).padStart(5)}%  count ${((100 * t.count) / t.d).toFixed(1).padStart(6)}%  value ${((100 * t.value) / t.d).toFixed(1).padStart(6)}%`);
}

/** The two-sided sign test of `a` against `b`. */
function lean(a: number, b: number): number {
  const n = a + b;
  let p = 0.5 ** n;
  let s = 0;
  for (let k = 0; k <= Math.min(a, b); k++) {
    s += p;
    p = (p * (n - k)) / (k + 1);
  }
  return Math.min(1, 2 * s);
}

function main(): void {
  const args = process.argv.slice(2);
  const at = (o: string) => (args.includes(o) ? args[args.indexOf(o) + 1] : undefined);
  const valued = new Set(["--out", "--from", "--workers", "--shard", "--operator", "--rows"]);
  const ids = args.filter((a, i) => !a.startsWith("--") && !valued.has(args[i - 1] ?? ""));
  const [out, from, shard] = [at("--out"), at("--from"), at("--shard")];
  const plain = args.includes("--plain");
  if (out && shard) {
    const [i, n] = shard.split("/").map(Number) as [number, number];
    collect(resolve(out), ids, i, n, plain);
  } else if (out) {
    writeFileSync(resolve(out), "");
    const n = Number(at("--workers") ?? 1);
    for (let i = 0; i < n; i++) {
      spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), "--out", resolve(out), "--shard", `${i}/${n}`, ...(plain ? ["--plain"] : []), ...ids], { stdio: "inherit" })
        .on("exit", (code) => { if (code) process.exitCode = 1; });
    }
  }
  if (from) report(readFileSync(resolve(from), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as BalanceRow), at("--operator"), Number(at("--rows") ?? 40));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!printHelp(process.argv.slice(2), import.meta.url)) main();
}
