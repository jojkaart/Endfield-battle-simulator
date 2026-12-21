// Timing under other agents' load: runs shell commands alternately (A B A B …), so load drifts hit each the same, and
// prints each one's median wall time and median CPU time (user + system of the command and its children, which load
// hardly changes), with the load average at the start and the end. Quote CPU seconds, or a paired run like this, in
// timing claims (CLAUDE.md "Correctness").
//
// Usage: node scripts/bench.ts [-n runs] [--names a,b] [--keep-output <dir>] [--lock [--expect <min>]] [--keep]
//                              [--at <ref>|worktree [--patch <diff>]…] "<command A>" [[--at …] "<command B>" …]   (npm run bench -- …)
//   e.g. node scripts/bench.ts -n 3 --names cached,fresh "node packages/cli/src/main.ts find si" \
//          "EFSIM_NO_CACHE=1 node packages/cli/src/main.ts find si"
//        node scripts/bench.ts -n 2 --lock --names base,tree --at 37962eb "npx vitest run" --at worktree "npx vitest run"
//   --at <ref>          the next command runs in an at-commit copy of <ref> made when bench starts (scripts/at-commit.ts
//                       pinCopy; `worktree`: the tree as it is now, uncommitted changes included), its cwd that copy,
//                       removed at the end (--keep keeps it), a file the command writes under a relative path with it;
//                       --patch <diff> (repeatable) applies a diff on it. A paired A/B of two commits' code in one run
//                       (round 58, the round-57-test-time report point 1). The command's own files are checked before
//                       any run, as with-lock --at does (with-lock.ts commandFiles): a git-ignored one (a scratch/ probe
//                       or list, the paths a scratch JSON names) is copied into the copy, one the commit lacks refused
//                       (round 84, the round-78-b-rule-run-speed report point 2: every run failed, Node's version line
//                       the only word of it)
//   --lock              take the test lock as one exclusive ticket (scripts/testlock.ts holdLock: no short job beside a
//                       timing run) after the copies are made, so the code is the code of the moment it was queued; a
//                       bench wrapped in `with-lock --exclusive` makes its copies when its turn comes instead. Its
//                       ticket's estimate (round 66, the round-65-speed report point 1 and the round-65-test-time report
//                       point 1: a bench of five suite runs, 74 min, was estimated at other benches' 7 min, and every
//                       worktree waited behind it): runs × the sum of its commands' recorded runs (testlock.ts
//                       commandMs: `npx vitest run` the suites' medians, `efsim rules` with-lock's runs of it), a
//                       command never recorded counted UNKNOWN_COMMAND_MIN minutes, said at queue time; its label
//                       `bench <names>`; `--status` shows which run it is at (`at [tree-test 1/2]`). An exclusive
//                       ticket stops the side lane too: a bench of whole suites is better one ticket per pair
//   --expect <min>      (with --lock) the bench's expected minutes, declared: the estimate instead of the sum
//                       Each command runs with the CLI's young generation (young-generation.ts youngGenerationEnv: in
//                       NODE_OPTIONS, a copy's too), as `npm run efsim` does: two sides differ by their code alone
//   --keep-output <dir> each run's stdout and stderr in <dir>/<name>-<k>.log (k from 1), to follow a long run (a
//                       vitest-progress reporter inside the command); otherwise a command's output is discarded, a
//                       failing run's last stderr lines printed
// On stderr: a line as each run starts and ends (`bench: [A 1/2] 812.3 s, CPU 2504.1 s, load 3.8, exit 0`). On stdout:
// the table (two commands, or of more each later one that repeats an earlier one's command at another --at: the ratio of
// the medians, then the CPU's pair by pair with its 95% interval and whether that decides the change, bench-noise.ts,
// round 84; a line naming what else used the CPU meanwhile, a locked bench's too), its last line the bench's whole command to quote beside its numbers (quoteLine; round 68, the
// round-66-engine report point 2: a speed section quoted its CPU seconds and a short form, and the next round's bench
// measured `efsim rules`' defaults instead of 32 seeds), then `EFSIM-DONE bench pass|fail|killed` (scripts/done-line.ts; fail when a run failed): a long pair is
// waited on like every other long job (round 58, the round-57-test-time report point 3).

import { closeSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync } from "node:fs";
import { loadavg, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { pinCopy, removeAtCommit } from "./at-commit.ts";
import { cpuTimes, otherCpu, othersLine, pairedRatio, pairWords, verdictWords, type OtherCpu } from "./bench-noise.ts";
import { doneJob } from "./done-line.ts";
import { commandMs, type Past } from "./lockqueue.ts";
import { holdLock, lockHistory } from "./testlock.ts";
import { printHelp } from "./usage.ts";
import { commandFiles, copyIntoCopy, gitFileFacts } from "./with-lock.ts";
import { youngGenerationEnv } from "./young-generation.ts";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));

/** CPU seconds this process's waited-for children have used (/proc/self/stat cutime + cstime; Linux). */
function childCpu(): number {
  const stat = readFileSync("/proc/self/stat", "utf8");
  const fields = stat.slice(stat.lastIndexOf(")") + 2).split(" ");
  // After the ")": state is field 3, so cutime (16) and cstime (17) are at 13 and 14.
  return (Number(fields[13]) + Number(fields[14])) / 100;
}

export function median(xs: readonly number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? (s[m] as number) : ((s[m - 1] as number) + (s[m] as number)) / 2;
}

export interface Variant {
  readonly name: string;
  readonly command: string;
  readonly wall: number[];
  readonly cpu: number[];
  /** What other processes used beside each run (bench-noise.ts otherCpu; none where /proc can't say). */
  readonly others?: OtherCpu[];
  failed: number;
  /** --at's ref and --patch's diffs for this command (a pinned copy, pinCopy). */
  readonly at?: string;
  readonly patches?: readonly string[];
  /** The pinned copy's directory and commit, once made. */
  dir?: string;
  commit?: string;
}

export interface BenchArgs {
  readonly runs: number;
  readonly variants: Variant[];
  readonly keepOutput: string | undefined;
  readonly lock: boolean;
  readonly keep: boolean;
  /** `--expect <min>`: the bench's declared expected time (ms). */
  readonly expect?: number;
}

const shortCommand = (c: string) => (c.length > 40 ? `${c.slice(0, 37)}…` : c);

/** A shell command's words, quotes and operators off: what commandFiles reads its files from. */
export function commandWords(command: string): string[] {
  return [...command.matchAll(/(?:"(?:\\.|[^"\\])*"|'[^']*'|\\.|[^\s"'\\;&|<>()])+/g)].map((m) => m[0].replace(/"((?:\\.|[^"\\])*)"|'([^']*)'|\\(.)/g, (_, d?: string, s?: string, c?: string) => (d !== undefined ? d.replace(/\\(["\\$`])/g, "$1") : (s ?? c ?? ""))));
}

/** A command bench has no recorded run of counts this many minutes a run in its ticket's estimate (round 66). */
export const UNKNOWN_COMMAND_MIN = 10;

/**
 * A locked bench's expected time (round 66): runs × the sum over its commands of each one's recorded median
 * (lockqueue.ts commandMs), UNKNOWN_COMMAND_MIN for a command never recorded, and a line per command saying which.
 */
export function benchExpected(variants: readonly Pick<Variant, "name" | "command">[], runs: number, history: readonly Past[]): { readonly ms: number; readonly lines: readonly string[] } {
  let sum = 0;
  const lines: string[] = [];
  for (const v of variants) {
    const r = commandMs(history, v.command);
    const ms = r?.ms ?? UNKNOWN_COMMAND_MIN * 60_000;
    sum += ms;
    lines.push(`${v.name} ~${Math.max(1, Math.round(ms / 60_000))} min (${r ? `the median of ${r.keys.join(", ")}` : `${shortCommand(v.command)} never recorded under the lock: counted ${UNKNOWN_COMMAND_MIN} min`})`);
  }
  return { ms: sum * runs, lines };
}

const USAGE = 'usage: node scripts/bench.ts [-n runs] [--names a,b] [--keep-output <dir>] [--lock [--expect <min>]] [--keep] [--at <ref>|worktree [--patch <diff>]…] "<command A>" [[--at …] "<command B>" …]';

export function parseArgs(argv: readonly string[]): BenchArgs {
  let runs = 3;
  let names: string[] = [];
  let keepOutput: string | undefined;
  let lock = false;
  let keep = false;
  let expect: number | undefined;
  let at: string | undefined;
  let patches: string[] = [];
  const commands: { command: string; at?: string; patches: string[] }[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] as string;
    if (a === "-n") runs = Number(argv[++i]);
    else if (a === "--names") names = (argv[++i] ?? "").split(",");
    else if (a === "--keep-output") keepOutput = argv[++i];
    else if (a === "--lock") lock = true;
    else if (a === "--keep") keep = true;
    else if (a === "--expect") {
      expect = Number(argv[++i]) * 60_000;
      if (!(expect > 0)) throw new Error("bench: --expect takes the bench's expected minutes, a number > 0");
    }
    else if (a === "--at") at = argv[++i];
    else if (a === "--patch") patches.push(argv[++i] ?? "");
    else {
      commands.push({ command: a, ...(at !== undefined ? { at } : {}), patches });
      at = undefined;
      patches = [];
    }
  }
  if (!commands.length || !(Number.isInteger(runs) && runs >= 1) || keepOutput === "") throw new Error(USAGE);
  if (at !== undefined || patches.length) throw new Error(`bench: --at and --patch go before the command they pin. ${USAGE}`);
  if (commands.some((c) => c.patches.length && c.at === undefined)) throw new Error("bench: --patch goes with --at <ref> before the same command");
  if (expect !== undefined && !lock) throw new Error("bench: --expect sizes the lock's ticket: it goes with --lock");
  const variants = commands.map((c, i): Variant => ({ name: names[i] ?? String.fromCharCode(65 + i), command: c.command, wall: [], cpu: [], others: [], failed: 0, ...(c.at !== undefined ? { at: c.at, patches: c.patches } : {}) }));
  return { runs, variants, keepOutput, lock, keep, ...(expect !== undefined ? { expect } : {}) };
}

/** One argument as a shell reads it back: bare where it is plain, else in single quotes. */
const shellWord = (a: string) => (/^[\w@%+=:,./-]+$/.test(a) ? a : `'${a.replace(/'/g, `'\\''`)}'`);

/**
 * The line a speed claim quotes beside its numbers: the bench's whole command, every argument as given (round 68, the
 * round-66-engine report point 2), and each `--at worktree` copy's commit, which that word doesn't name again.
 */
export function quoteLine(argv: readonly string[], variants: readonly Pick<Variant, "name" | "at" | "commit">[] = []): string {
  const trees = variants.filter((v) => v.at === "worktree" && v.commit !== undefined).map((v) => `${v.name}: the tree at ${(v.commit as string).slice(0, 9)} and its edits then`);
  return `to quote: npm run bench -- ${argv.map(shellWord).join(" ")}${trees.length ? ` (${trees.join("; ")})` : ""}`;
}

/**
 * The pairs a table compares: two commands against each other; of more, each later one against the first earlier one
 * running the same command (at another commit's code), so a bench of two commands at two commits compares each.
 */
export function comparisons<T extends Pick<Variant, "command">>(variants: readonly T[]): (readonly [T, T])[] {
  if (variants.length === 2) return [[variants[0] as T, variants[1] as T]];
  return variants.flatMap((b, i): (readonly [T, T])[] => {
    const a = variants.slice(0, i).find((v) => v.command === b.command);
    return a ? [[a, b]] : [];
  });
}

export function report(variants: readonly Variant[], loadStart: string, loadEnd: string, argv?: readonly string[], locked = false): string {
  const lines = variants.map((v) => {
    const w = median(v.wall);
    const pinned = v.commit !== undefined ? ` [at ${v.at === "worktree" ? "the tree" : v.at} ${v.commit.slice(0, 9)}${v.patches?.length ? ` + ${v.patches.join(", ")}` : ""}]` : "";
    return `  ${v.name}: wall ${w.toFixed(2)} s (min ${Math.min(...v.wall).toFixed(2)}, max ${Math.max(...v.wall).toFixed(2)}), CPU ${median(v.cpu).toFixed(2)} s (${Math.min(...v.cpu).toFixed(2)}–${Math.max(...v.cpu).toFixed(2)}), ${v.wall.length} run(s)${v.failed ? `, ${v.failed} FAILED` : ""}  ${v.command}${pinned}`;
  });
  for (const [a, b] of comparisons(variants)) {
    const cpu = pairedRatio(a.cpu, b.cpu);
    lines.push(`  ${b.name} / ${a.name}: wall ×${(median(b.wall) / median(a.wall)).toFixed(2)}, CPU ×${(median(b.cpu) / median(a.cpu)).toFixed(2)} (CPU ${pairWords(cpu)})`, `    ${verdictWords(cpu)}`);
  }
  const others = othersLine(variants.flatMap((v) => v.others ?? []), locked);
  if (others !== undefined) lines.push(others);
  return [`bench (medians; load ${loadStart} → ${loadEnd}):`, ...lines, ...(argv ? [quoteLine(argv, variants)] : [])].join("\n");
}

/** A run's stderr line as it ends. */
export function runLine(v: Pick<Variant, "name">, run: number, runs: number, wall: number, cpu: number, load: string, exit: number): string {
  return `bench: [${v.name} ${run}/${runs}] ${wall.toFixed(1)} s, CPU ${cpu.toFixed(1)} s, load ${load}, exit ${exit}`;
}

/** The last lines of a run's output file, for a failing run's message. */
function tail(file: string, n = 3): string {
  try {
    return readFileSync(file, "utf8").trim().split("\n").slice(-n).join(" | ");
  } catch {
    return "";
  }
}

async function main(argv: readonly string[]): Promise<number> {
  const { runs, variants, keepOutput, lock, keep, expect } = parseArgs(argv);
  return doneJob("bench", undefined, async (run, onKill) => {
    // The copies first, so a locked bench's code is the code of the moment it was queued.
    const copies: string[] = [];
    const cleanup = () => {
      if (keep) return;
      for (const d of copies.splice(0)) {
        try {
          removeAtCommit(d);
        } catch (e) {
          process.stderr.write(`bench: ${e instanceof Error ? e.message : String(e)}\n`);
        }
      }
    };
    onKill(cleanup);
    for (const [i, v] of variants.entries()) {
      if (v.at === undefined) continue;
      const c = pinCopy(v.at, v.patches ?? [], "bench", i);
      copies.push(c.dir);
      v.dir = c.dir;
      v.commit = c.commit;
      for (const l of c.lines) process.stderr.write(`bench: ${v.name}: ${l}\n`);
      const files = commandFiles(commandWords(v.command), c.commit, gitFileFacts(ROOT, c.dir));
      if (files.refuse.length) {
        cleanup();
        for (const l of files.refuse) process.stderr.write(`bench: ${v.name}: refused, nothing run: ${l}${/isn't in the copy's commit/.test(l) ? "; for a base older than the script: its diff as this side's --patch, or a copy of it under scratch/ (git-ignored, copied in)" : ""}\n`);
        return 1;
      }
      for (const l of files.warn) process.stderr.write(`bench: ${v.name}: ${l}\n`);
      copyIntoCopy(files.copy, c.dir);
      if (files.copy.length) process.stderr.write(`bench: ${v.name}: git-ignored, copied into the copy now: ${files.copy.join(", ")}\n`);
    }
    const outDir = keepOutput !== undefined ? resolve(keepOutput) : mkdtempSync(join(tmpdir(), "efsim-bench-"));
    mkdirSync(outDir, { recursive: true });
    let release: (() => Promise<void>) | undefined;
    let progress: ((text: string) => void) | undefined;
    try {
      if (lock) {
        let stop: (() => void) | undefined;
        onKill(() => stop?.());
        const est = benchExpected(variants, runs, lockHistory());
        const expected = expect ?? est.ms;
        process.stderr.write(`bench: its ticket expects ~${Math.max(1, Math.round(expected / 60_000))} min${expect !== undefined ? " (--expect)" : `: ${runs} run(s) × (${est.lines.join(" + ")}); --expect <min> declares another`}\n`);
        const held = await holdLock(["bench", ...variants.map((v) => v.name)], { kind: "job", exclusive: true, who: "bench", label: `bench ${variants.map((v) => v.name).join(",")}`, expected, declared: true, register: (s) => (stop = s) });
        if (held && "gaveUp" in held) return 1;
        if (held) {
          release = held.release;
          progress = held.progress;
        }
      }
      const loadNow = () => loadavg().map((x) => x.toFixed(1)).join(" ");
      const start = loadNow();
      for (let r = 0; r < runs; r++) {
        for (const v of variants) {
          const file = join(outDir, `${v.name}-${r + 1}.log`);
          process.stderr.write(`bench: [${v.name} ${r + 1}/${runs}] start${keepOutput !== undefined ? `, output in ${file}` : ""}\n`);
          progress?.(`[${v.name} ${r + 1}/${runs}]`);
          const fd = openSync(file, "w");
          const before = cpuTimes();
          const cpu0 = childCpu();
          const t0 = performance.now();
          let status: number;
          try {
            status = await run(["bash", "-c", v.command], { cwd: v.dir ?? process.cwd(), stdio: ["ignore", fd, fd], env: youngGenerationEnv(process.env) });
          } finally {
            closeSync(fd);
          }
          v.wall.push((performance.now() - t0) / 1000);
          v.cpu.push(childCpu() - cpu0);
          const after = cpuTimes();
          if (before && after) v.others?.push(otherCpu(before, after, v.cpu.at(-1) as number, v.wall.at(-1) as number, process.pid));
          if (status !== 0) {
            v.failed++;
            process.stderr.write(`bench: ${v.name} failed (exit ${status}): ${tail(file)}\n`);
          }
          process.stderr.write(runLine(v, r + 1, runs, v.wall.at(-1) as number, v.cpu.at(-1) as number, loadNow(), status) + "\n");
        }
      }
      process.stdout.write(report(variants, start, loadNow(), argv, lock) + "\n");
      return variants.some((v) => v.failed) ? 1 : 0;
    } finally {
      await release?.();
      if (keepOutput === undefined) rmSync(outDir, { recursive: true, force: true });
      if (keep && copies.length) process.stderr.write(`bench: kept ${copies.join(", ")} (node scripts/at-commit.ts --remove <dir>)\n`);
      cleanup();
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  void main(process.argv.slice(2)).then((c) => (process.exitCode = c));
}
