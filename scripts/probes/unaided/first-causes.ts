// Round 124: which gates refuse presses real players made, with every earlier press where the log has it. The unaided
// simulation (zmdlogs unaided) counts a refusal and everything it then costs alike; here a refused press is made at its
// logged frame all the same (unaidedRun `waive`), so what is refused is a first cause, not a consequence. Per
// development fight against one target one log check replay and these runs:
//   plain       the unaided simulation as it is
//   all         every refused press made as logged: its refusals are the first causes, its damage what is left with no drift
//   only:<gate> the refusals of one gate obeyed, every other waived: what that gate alone costs from a run with no drift
//   but:<gate>  one gate's refusals waived in the plain run: what the gate costs there
//   upto:<n>    (--sizes, instead of the gates' runs) the holds of at most n frames waived: what presses a little early
//               for their gate cost, which the logged frames' grain explains (scripts/probes/unaided/noise-floor.ts)
//   over:<n>    (--sizes) the longer holds and the drops waived, the holds of at most n frames obeyed
//   drops       (--sizes) the dropped presses alone waived
//   keep        (--sizes) a dropped skill press stays wanted and is made when the simulation allows it (unaidedRun `keep`)
//   but:check   the refusals waived that the log check's own replay shows too (its window shut, an older icon up, its
//               cooldown not over, its lock not over): the ones that question a rule, not the simulation's timing
// Usage: node scripts/probes/unaided/first-causes.ts --out <absolute file.jsonl> [--sizes] [--workers n] [ids…]   collects (under the lock)
//        node scripts/probes/unaided/first-causes.ts --from <file.jsonl> [--stage] [--list <gate>] [--operator <id part>]
// --from's tables read the kit fights (fightcategory.ts), --stage the stage fights; --list prints a gate's first causes.
import { spawn } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { FPS } from "@efsim/engine";
import { devFixtures, fightCategory, gateRowKey, gateRows, logBuffReplay, unaidedRun, type GateRow, type UnaidedGate, type UnaidedPress, type UnaidedWaive } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

const ONE_GATE: readonly UnaidedGate[] = ["lock", "queue", "window", "cooldown", "energy"];
/** The hold lengths --sizes splits at, in frames. */
const SIZES = [2, 4, 8, 15, 30];
/** A slack below this many frames is early (gatesview.ts EARLY_FRAMES): the placement's grain above it. */
const EARLY = -1;

/** What the check's replay has at a refused press: the gate it shows too, where it does. */
interface CheckSide {
  readonly shut?: true;
  readonly older?: readonly string[];
  readonly why?: readonly string[];
  readonly cooldown?: number;
  readonly lock?: number;
}
export interface CauseRow {
  readonly log: string;
  readonly category: string;
  readonly variant: string;
  readonly logged: number;
  readonly simulated: number;
  readonly perOperator: Readonly<Record<string, readonly [logged: number, simulated: number]>>;
  /** The gates' refusals of the plain and `all` runs, each with the check's side. */
  readonly refused?: readonly (UnaidedPress & { readonly checkSide: CheckSide })[];
  readonly presses: number;
}

/** What the check's gate row of a press says of the same press. */
export function checkSide(row: GateRow | undefined): CheckSide {
  if (!row) return {};
  return {
    ...(row.window === false ? { shut: true as const } : {}),
    ...(row.icons?.older.length ? { older: row.icons.older, ...(row.icons.why ? { why: row.icons.why } : {}) } : {}),
    ...(row.cooldown && row.cooldown.slack < EARLY ? { cooldown: row.cooldown.slack } : {}),
    ...(row.lock && row.lock.slack < EARLY ? { lock: row.lock.slack } : {}),
  };
}

/** Whether the check's side shows the gate that refused the press in the simulation. */
export function checkRefuses(gate: UnaidedGate, c: CheckSide): boolean {
  return gate === "window" ? c.shut === true : gate === "queue" ? c.older !== undefined || c.shut === true : gate === "cooldown" ? c.cooldown !== undefined : gate === "lock" ? c.lock !== undefined : false;
}

function collect(out: string, ids: readonly string[], shard: number, shards: number, sizes: boolean): void {
  const data = loadGameData();
  const fights = devFixtures(ids.length ? { ids } : {}).filter(({ fx }) => !fx.severalTargets);
  for (const [i, { short, fx }] of fights.entries()) {
    if (i % shards !== shard) continue;
    const replay = logBuffReplay(data, fx);
    const rows = new Map(gateRows(data, short, fx, { replay: replay.replay }).rows.map((r) => [gateRowKey(r), r]));
    const side = (p: { readonly operator: string; readonly logged: number }) => checkSide(rows.get(`${p.operator}@${p.logged}`));
    const variants: [string, UnaidedWaive | undefined][] = [
      ["plain", undefined], ["all", () => true],
      ...(sizes ? [
        ...SIZES.map((n): [string, UnaidedWaive] => [`upto:${n}`, (p) => p.own !== null && p.own <= n]),
        ...SIZES.map((n): [string, UnaidedWaive] => [`over:${n}`, (p) => p.own === null || p.own > n]),
        ["drops", (p) => p.own === null] as [string, UnaidedWaive],
        ["keep", undefined] as [string, undefined],
      ] : [
        ...ONE_GATE.map((g): [string, UnaidedWaive] => [`only:${g}`, (p) => p.gate !== g]),
        ...ONE_GATE.map((g): [string, UnaidedWaive] => [`but:${g}`, (p) => p.gate === g]),
        ["but:check", (p) => checkRefuses(p.gate, side(p))] as [string, UnaidedWaive],
      ]),
    ];
    const { category } = fightCategory(data, fx);
    for (const [variant, waive] of variants) {
      const run = unaidedRun(data, short, fx, { replay, ...(waive ? { waive } : {}), ...(variant === "keep" ? { keep: true } : {}) });
      const detail = variant === "plain" || variant === "all" || variant === "keep";
      const row: CauseRow = {
        log: short, category, variant, logged: run.logged.total, simulated: run.simulated.total, presses: run.presses.length,
        perOperator: Object.fromEntries(run.team.map((op) => [op, [run.logged.perOperator[op] ?? 0, run.simulated.perOperator[op] ?? 0] as const])),
        ...(detail ? { refused: run.presses.filter((p) => p.gate).map((p) => ({ ...p, checkSide: side(p) })) } : {}),
      };
      appendFileSync(out, `${JSON.stringify(row)}\n`);
    }
    process.stderr.write(`first-causes ${shard + 1}/${shards}: ${short}\n`);
  }
}

const print = (s: string) => process.stdout.write(`${s}\n`);
const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
const pct = (x: number) => `${x >= 0 ? "+" : ""}${(100 * x).toFixed(1)}%`;

function report(rows: readonly CauseRow[], category: string, list: string | undefined, operator: string | undefined): void {
  const mine = rows.filter((r) => r.category === category);
  const logs = [...new Set(mine.map((r) => r.log))];
  print(`${logs.length} ${category} fights against one target`);
  const err = (v: string) => logs.map((l) => mine.find((r) => r.log === l && r.variant === v)).map((r) => (r ? r.simulated / r.logged - 1 : NaN));
  for (const v of new Set(mine.map((r) => r.variant))) {
    const e = err(v);
    const total = mine.filter((r) => r.variant === v).reduce<readonly [number, number]>((a, r) => [a[0] + r.logged, a[1] + r.simulated], [0, 0]);
    print(`  ${v.padEnd(14)} mean ${pct(mean(e))}, |·| ${(100 * mean(e.map(Math.abs))).toFixed(1)}%, of the summed damage ${pct(total[1] / total[0] - 1)}`);
  }
  for (const variant of ["plain", "all"]) {
    const runs = mine.filter((r) => r.variant === variant);
    print(`${variant}: ${runs.reduce((a, r) => a + r.presses, 0)} presses; refused, over 3 frames or dropped (of these the check shows the gate too), fights`);
    const all = runs.flatMap((r) => (r.refused ?? []).map((p) => ({ ...p, log: r.log })));
    const own = (p: UnaidedPress) => (p.waived ? p.waived.own : p.start === null ? null : p.own);
    const big = all.filter((p) => own(p) === null || (own(p) as number) > 3);
    for (const gate of new Set(all.map((p) => p.gate as UnaidedGate))) {
      const g = big.filter((p) => p.gate === gate);
      const by = new Map<string, number>();
      for (const p of g) by.set(p.operator, (by.get(p.operator) ?? 0) + 1);
      print(`  ${gate.padEnd(9)} ${String(all.filter((p) => p.gate === gate).length).padStart(5)} ${String(g.length).padStart(5)} (${g.filter((p) => checkRefuses(gate, p.checkSide)).length}) in ${new Set(g.map((p) => p.log)).size} fights; dropped ${g.filter((p) => own(p) === null).length}; ${[...by].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([op, n]) => `${op.replace(/^chr_\d+_/, "")} ${n}`).join(", ")}`);
      if (variant === "all" && gate === list) {
        for (const p of g.filter((x) => !operator || x.operator.includes(operator)).sort((a, b) => a.log.localeCompare(b.log) || a.logged - b.logged)) {
          print(`    ${p.log} ${(p.logged / FPS).toFixed(2)} ${p.skillId.replace(/^chr_\d+_/, "")} ${own(p) === null ? "dropped" : `held ${own(p)}`}: ${p.words ?? ""}${p.opener ? `; check opener ${p.opener}` : ""}${p.simOpener ? `; sim ${p.simOpener.cls} ${p.simOpener.after ?? ""} ${p.simOpener.event ?? ""}` : ""}${p.ahead ? `; check's icon ${p.ahead.map((a) => `${a.operator.replace(/^chr_\d+_/, "")} ${a.check}`).join(", ")}` : ""}; check ${JSON.stringify(p.checkSide)}`);
        }
      }
    }
  }
}

function main(): void {
  const args = process.argv.slice(2);
  const at = (o: string) => (args.includes(o) ? args[args.indexOf(o) + 1] : undefined);
  const valued = new Set(["--out", "--from", "--workers", "--shard", "--list", "--operator"]);
  const ids = args.filter((a, i) => !a.startsWith("--") && !valued.has(args[i - 1] ?? ""));
  const [out, from, shard] = [at("--out"), at("--from"), at("--shard")];
  if (out && shard) {
    const [i, n] = shard.split("/").map(Number) as [number, number];
    collect(resolve(out), ids, i, n, args.includes("--sizes"));
  } else if (out) {
    writeFileSync(resolve(out), "");
    const n = Number(at("--workers") ?? 1);
    for (let i = 0; i < n; i++) {
      spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), "--out", resolve(out), "--shard", `${i}/${n}`, ...(args.includes("--sizes") ? ["--sizes"] : []), ...ids], { stdio: "inherit" })
        .on("exit", (code) => { if (code) process.exitCode = 1; });
    }
  }
  if (from) report(readFileSync(resolve(from), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as CauseRow), args.includes("--stage") ? "stage" : "kit", at("--list"), at("--operator"));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!printHelp(process.argv.slice(2), import.meta.url)) main();
}
