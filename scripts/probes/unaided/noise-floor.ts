// Round 162: how much of the unaided simulation's shortfall does the test make itself? A log's presses are known to a
// few frames only, and a press a few frames early for a gate is held or dropped, which shuts later gates. So a fight
// the simulation finds legal is played again: the presses the unaided run made, at the frames it made them (its own
// rules, so no rule can be wrong), each moved by a few frames at random. What the total loses then is the test's, not a
// rule's. Per development fight against one target one log check replay, the plain run, its presses played again
// unmoved (`again`, the reference: near the plain run), and per spread (the standard deviation in frames) and seed one
// moved run. `--on-time` asks it of the run with every press made at its logged frame, whatever the gates say (unaidedRun
// `waive`): `again` is that run, and the logged frames are what is moved. `--refusals` counts refusals instead of
// damage: the logged presses, each made at its frame whatever the gates say, against the simulation's own legal presses
// moved a little and made so. Drops and long holds the logs have beyond the moved ones question a rule or a state.
// Usage: node scripts/probes/unaided/noise-floor.ts --out <absolute file.jsonl> [--spreads 1,2,4] [--seeds 2] [--every n] [--workers n] [--on-time | --refusals] [ids…]
//        node scripts/probes/unaided/noise-floor.ts --from <file.jsonl> [--operators]
// Under the lock with many fights (about 25 s a fight and thread at the defaults). --every n: each nth fight.
import { spawn } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { devFixtures, fightCategory, logBuffReplay, unaidedRun, type LogBuffReplay, type UnaidedRun } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

export interface NoiseRow {
  readonly log: string;
  readonly category: string;
  /** `plain`, `again`, or the spread in frames. */
  readonly run: string;
  readonly seed: number;
  readonly logged: number;
  readonly simulated: number;
  readonly perOperator: Readonly<Record<string, readonly [logged: number, simulated: number]>>;
  readonly presses: number;
  readonly dropped: number;
  /** `--refusals`: the presses a gate would have dropped (own null) or held over LONG_HOLD frames, every earlier one made. */
  readonly refused?: readonly { readonly operator: string; readonly skill: string; readonly kind: string | null; readonly gate: string; readonly own: number | null; readonly logged: number }[];
}

/** A hold longer than the presses' grain (frames). */
const LONG_HOLD = 8;

/** A small seeded generator (mulberry32): the same moves on every run. */
export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A normal draw of this standard deviation, in whole frames. */
export function move(next: () => number, spread: number): number {
  return Math.round(spread * Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next()));
}

/** The replay with other presses: `made` alone replaced, all else read through. */
export function withPresses(replay: LogBuffReplay, made: LogBuffReplay["replay"]["made"]): LogBuffReplay {
  return { ...replay, replay: Object.create(replay.replay, { made: { value: made, enumerable: true } }) as LogBuffReplay["replay"] };
}

/** The presses the run made, at the frames it made them. */
export function madePresses(replay: LogBuffReplay, run: UnaidedRun): LogBuffReplay["replay"]["made"] {
  const byKey = new Map(run.presses.map((p) => [`${p.operator}|${p.skillId}|${p.logged}`, p]));
  return replay.replay.made.flatMap((m) => {
    const p = byKey.get(`${m.cast.operator}|${m.skillId}|${Math.max(0, m.frame)}`);
    if (!p) return [m];
    return p.start === null ? [] : [{ ...m, frame: p.start }];
  });
}

function collect(out: string, ids: readonly string[], shard: number, shards: number, spreads: readonly number[], seeds: number, every: number, mode: "legal" | "on-time" | "refusals"): void {
  const data = loadGameData();
  const fights = devFixtures(ids.length ? { ids } : {}).filter(({ fx }) => !fx.severalTargets).filter((_, i) => i % every === 0);
  for (const [i, { short, fx }] of fights.entries()) {
    if (i % shards !== shard) continue;
    const { category } = fightCategory(data, fx);
    const replay = logBuffReplay(data, fx);
    const write = (run: string, seed: number, r: UnaidedRun): void => {
      const row: NoiseRow = {
        log: short, category, run, seed, logged: r.logged.total, simulated: r.simulated.total, presses: r.presses.length, dropped: r.presses.filter((p) => p.start === null).length,
        perOperator: Object.fromEntries(r.team.map((op) => [op, [r.logged.perOperator[op] ?? 0, r.simulated.perOperator[op] ?? 0] as const])),
        ...(mode === "refusals" ? { refused: r.presses.flatMap((p) => (p.waived && (p.waived.own === null || p.waived.own > LONG_HOLD) ? [{ operator: p.operator, skill: p.skillId, kind: p.kind, gate: p.gate ?? "other", own: p.waived.own, logged: p.logged }] : [])) } : {}),
      };
      appendFileSync(out, `${JSON.stringify(row)}\n`);
    };
    const waive = mode === "legal" ? {} : { waive: () => true };
    const plain = unaidedRun(data, short, fx, { replay });
    write("plain", 0, plain);
    const made = mode === "on-time" ? replay.replay.made : madePresses(replay, plain);
    if (mode === "refusals") write("log", 0, unaidedRun(data, short, fx, { replay, ...waive }));
    write("again", 0, unaidedRun(data, short, fx, { replay: withPresses(replay, made), ...waive }));
    for (const spread of spreads) {
      for (let seed = 1; seed <= seeds; seed++) {
        const next = random(1000 * i + 10 * spread + seed);
        const moved = made.map((m) => ({ ...m, frame: Math.max(0, m.frame + move(next, spread)) }));
        write(String(spread), seed, unaidedRun(data, short, fx, { replay: withPresses(replay, moved), ...waive }));
      }
    }
    process.stderr.write(`noise-floor ${shard + 1}/${shards}: ${short}\n`);
  }
}

const print = (s: string) => process.stdout.write(`${s}\n`);
const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
const se = (xs: readonly number[]) => (xs.length < 2 ? NaN : Math.sqrt(mean(xs.map((x) => (x - mean(xs)) ** 2)) / (xs.length - 1)));
const pct = (x: number) => `${x >= 0 ? "+" : "−"}${Math.abs(100 * x).toFixed(1)}%`;

/** The refusals a run (its seeds averaged) by a key, against the moved runs'. */
function reportRefusals(rows: readonly NoiseRow[], name: (op: string) => string): void {
  const runs = ["log", ...new Set(rows.map((r) => r.run).filter((r) => r !== "log" && r !== "plain"))];
  const seeds = new Map(runs.map((r) => [r, new Set(rows.filter((x) => x.run === r).map((x) => x.seed)).size]));
  const table = (title: string, key: (p: NonNullable<NoiseRow["refused"]>[number]) => string, least: number): void => {
    const counts = new Map<string, Map<string, number>>();
    for (const r of rows) for (const p of runs.includes(r.run) ? (r.refused ?? []) : []) {
      const k = key(p);
      const at = counts.get(k) ?? new Map<string, number>();
      counts.set(k, at.set(r.run, (at.get(r.run) ?? 0) + 1 / (seeds.get(r.run) ?? 1)));
    }
    print(`${title} (${runs.join(" / ")}; the moved runs by spread)`);
    for (const [k, at] of [...counts].filter(([, c]) => (c.get("log") ?? 0) >= least).sort((a, b) => (b[1].get("log") ?? 0) - (a[1].get("log") ?? 0))) {
      print(`  ${k.padEnd(48)} ${runs.map((r) => (at.get(r) ?? 0).toFixed(r === "log" ? 0 : 1).padStart(7)).join("")}`);
    }
  };
  const fate = (p: { own: number | null }) => (p.own === null ? "dropped" : "held long");
  table("Refused presses by kind, gate and fate", (p) => `${p.kind} ${p.gate} ${fate(p)}`, 1);
  table("By skill, at least 4", (p) => `${name(p.operator)} ${p.skill.replace(/^chr_\d+_[a-z]+_/, "")} ${p.gate} ${fate(p)}`, 4);
}

function report(rows: readonly NoiseRow[], operators: boolean): void {
  if (rows.some((r) => r.refused)) {
    const data = loadGameData();
    return reportRefusals(rows, (op) => data.operators[op]?.name ?? op);
  }
  const logs = [...new Set(rows.map((r) => r.log))];
  const of = (log: string, run: string) => rows.filter((r) => r.log === log && r.run === run);
  const runs = [...new Set(rows.map((r) => r.run))];
  print(`${logs.length} fights against one target; each run's total against \`again\` (the presses the simulation made, or with --on-time the logged ones, played unmoved)`);
  for (const run of runs) {
    // A fight's seeds are averaged first: the fights are what varies.
    const against = logs.map((l) => mean(of(l, run).map((r) => r.simulated)) / (of(l, "again")[0]?.simulated ?? NaN) - 1);
    const log = logs.map((l) => mean(of(l, run).map((r) => r.simulated / r.logged - 1)));
    const mine = rows.filter((r) => r.run === run);
    print(`  ${run.padEnd(6)} ${pct(mean(against))} ± ${(100 * se(against)).toFixed(1)} against \`again\`, ${pct(mean(log))} against the log; ${mean(mine.map((r) => r.dropped / Math.max(1, r.presses))).toLocaleString("en", { style: "percent", minimumFractionDigits: 1 })} of the presses dropped`);
  }
  if (!operators) return;
  const ops = [...new Set(rows.flatMap((r) => Object.keys(r.perOperator)))].sort();
  print(`Per operator in at least 4 fights: the plain run against the log, then each spread against \`again\`, its own damage (means over fights)`);
  for (const op of ops) {
    const mine = logs.filter((l) => of(l, "again")[0]?.perOperator[op]?.[1]);
    if (mine.length < 4) continue;
    const plain = mine.map((l) => { const [a, b] = of(l, "plain")[0]?.perOperator[op] ?? [NaN, NaN]; return b / a - 1; });
    const cells = runs.filter((r) => r !== "plain" && r !== "again").map((run) => {
      const x = mine.map((l) => mean(of(l, run).map((r) => r.perOperator[op]?.[1] ?? 0)) / (of(l, "again")[0]?.perOperator[op]?.[1] ?? NaN) - 1);
      return `${run}: ${pct(mean(x))} ± ${(100 * se(x)).toFixed(1)}`;
    });
    print(`  ${op.padEnd(22)} ${String(mine.length).padStart(3)} fights, log ${pct(mean(plain))}; ${cells.join(", ")}`);
  }
}

function main(): void {
  const args = process.argv.slice(2);
  const at = (o: string) => (args.includes(o) ? args[args.indexOf(o) + 1] : undefined);
  const valued = new Set(["--out", "--from", "--workers", "--shard", "--spreads", "--seeds", "--every"]);
  const ids = args.filter((a, i) => !a.startsWith("--") && !valued.has(args[i - 1] ?? ""));
  const [out, from, shard] = [at("--out"), at("--from"), at("--shard")];
  const [spreads, seeds, every] = [at("--spreads") ?? "1,2,4", at("--seeds") ?? "2", at("--every") ?? "1"];
  if (out && shard) {
    const [i, n] = shard.split("/").map(Number) as [number, number];
    collect(resolve(out), ids, i, n, spreads.split(",").map(Number), Number(seeds), Number(every), args.includes("--on-time") ? "on-time" : args.includes("--refusals") ? "refusals" : "legal");
  } else if (out) {
    writeFileSync(resolve(out), "");
    const n = Number(at("--workers") ?? 1);
    for (let i = 0; i < n; i++) {
      spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), "--out", resolve(out), "--shard", `${i}/${n}`, "--spreads", spreads, "--seeds", seeds, "--every", every, ...["--on-time", "--refusals"].filter((o) => args.includes(o)), ...ids], { stdio: "inherit" })
        .on("exit", (code) => { if (code) process.exitCode = 1; });
    }
  } else if (from) {
    report(readFileSync(resolve(from), "utf8").trim().split("\n").map((l) => JSON.parse(l) as NoiseRow), args.includes("--operators"));
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!printHelp(process.argv.slice(2), import.meta.url)) main();
}
