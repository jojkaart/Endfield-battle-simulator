// Runs a long CPU job under the lock premerge's test suites take (scripts/testlock.ts: a queue in arrival order, test
// suites and premerge ahead of jobs that arrived up to 20 min before them), so it queues behind other worktrees'
// suites and heavy jobs instead of running beside them: measurements stay comparable, and nobody's tests time out
// because someone is benchmarking. On stderr: the estimated wait at the start, a heartbeat line every minute while it
// waits, then the elapsed time (wait included) and the load average before and after, and a last line
// `EFSIM-DONE <name> exit <n>` to wait for (`EFSIM-DONE <name> killed` when a signal stopped it; name: --name, default
// with-lock). On stdout: only the command's own output, so a JSON export redirected to a file stays clean (fight
// totals 2 report point 5: the done line went into the JSONL while the wait read the stderr log). Wait for your own
// job's name: a script running several jobs prints several such lines.
//
// Wrap each job on its own: a shell script running several jobs holds the lock for the whole batch, so others wait
// for all of it (a warning says so; --batch silences it when that is really meant). Never wrap it in `timeout`: the
// queue's wait counts against the limit; run it in the Bash tool's background mode with its own limit.
//
// Usage: node scripts/with-lock.ts [--kind job|short|single|tests|premerge] [--workers <n>] [--exclusive] [--name <job>] [--batch] <command> [args…]
//          e.g. node scripts/with-lock.ts --name rules-a node packages/cli/src/main.ts rules examples/x.scenario.json x.rules.json
//        --kind short    a job of a few minutes at most: runs in the side lane, beside a long job (not beside a premerge,
//                        a test suite or another short job, unless that one runs past 3× its expected time: round 33,
//                        a second side-lane slot); a probe of unknown length is --kind single or a plain job
//        --kind single   a single-threaded job (a probe, a seed loop, `efsim rules`/`search` without workers): runs
//                        beside other single-threaded jobs, up to the cores but one at once (round 26: one agent's
//                        independent probes queued one behind another); not beside a premerge, a test suite or a long job
//        --workers <n>   a job of n threads (a probe's --workers n, a search with workers): a single-threaded job that
//                        takes n of the single slots, so other single-threaded jobs fill the cores left beside it (round
//                        42, the round-41-si-record report point 2: a `--workers 3` probe wrapped as a plain job held
//                        the main lane alone, and three single jobs waited ~55 min behind it); implies --kind single
//                        (n at most the slots: then it runs alone in the main lane, a short job beside it as beside a
//                        long job). Declare the real count: a wrong one oversubscribes the CPU
//        --exclusive     a timing run (npm run bench): no short job runs beside it
//        node scripts/with-lock.ts --status        the queue now: who holds the lock, who waits, for how long, estimates;
//                                                  a holder past its expected time "overdue by m min", and each ticket
//                                                  waiting for it says so (its estimate is then a floor: stop and
//                                                  requeue narrower, or wait; round 42)
//                                                  and then, for each of this worktree's waiting measure and team-ab
//                                                  tickets, a later ticket of its own that makes it redundant (the
//                                                  same job and options at a code that contains its code: stop the
//                                                  earlier one), and a measure --with-smoke / --with-team-ab that
//                                                  covers a waiting smoke or team-ab (round 50, the round-49-combo-
//                                                  gates report point 1)
//        node scripts/with-lock.ts --history [h]   the last h hours (24) of the lock's runs: per job its runs, median
//                                                  run, median and longest wait, its lock time, and what the waits
//                                                  were spent behind (round 25; runs before round 25 have no wait),
//                                                  and what ran during the waits (round 29: from the run times)
//        node scripts/with-lock.ts --history [h] --by-kind   also a table: each waiter kind's wait by the kind
//                                                  running meanwhile (short behind premerge, …)
// Exit code: the command's.

import { loadavg } from "node:os";
import { basename, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { historyStatus, liveTickets, LOCK_KINDS, queueDir, queueStatus, runLockedAsync, testLockFile, type LockKind } from "./testlock.ts";
import { printHelp } from "./usage.ts";

const load = () => loadavg().map((x) => x.toFixed(1)).join(" ");

/** Scripts that take the lock themselves (wrapping them adds nothing), and the batch-script warning for the rest. */
const SELF_LOCKING = new Set(["snapshots.ts", "premerge.ts", "premerge.sh", "measure.ts"]);

/** A warning when the command is a shell script (a batch of jobs holding the lock throughout), else "". */
export function batchWarning(argv: readonly string[]): string {
  const shell = /^(ba|z)?sh$/.test(basename(argv[0] ?? ""));
  if (shell && argv[1] === "-c") return /;|&&|\|\||\n/.test(argv[2] ?? "") ? `with-lock: an inline batch (${argv[2]}): it holds the lock for all its commands. Wrap each job on its own; --batch if a batch is really meant` : "";
  const runner = shell || basename(argv[0] ?? "") === "node";
  const script = runner ? argv.find((a, i) => i > 0 && !a.startsWith("-")) : argv[0];
  if (!script) return "";
  if (SELF_LOCKING.has(basename(script))) return `with-lock: ${basename(script)} takes the test lock itself; wrapping it adds nothing`;
  if (!/\.(sh|bash)$/.test(script) && !/^(ba|z)?sh$/.test(basename(argv[0] ?? ""))) return "";
  return `with-lock: ${script} is a shell script: it holds the lock for all its jobs, and others wait for the whole batch. Wrap each job on its own (CLAUDE.md "Long runs"); --batch if a batch is really meant`;
}

/** The options that only fix a job's code or its run (a measure's queue-time pins): left out when two tickets are compared. */
const CODE_OPTIONS = new Set(["--snapshot", "--snapshot-head", "--queued", "--at", "--now", "--moved"]);

/** A measure or team-ab ticket's job (its script), code and other words; null for another job. */
export function ticketJob(command: string): { readonly job: "measure" | "team-ab"; readonly code: string | undefined; readonly rest: string; readonly smoke: boolean; readonly teamAb: boolean } | null {
  const words = command.split(/\s+/);
  const script = words.findIndex((w) => /(?:^|\/)(measure|team-ab)\.ts$/.test(w));
  if (script < 0) return null;
  const job = /measure\.ts$/.test(words[script] as string) ? "measure" : "team-ab";
  const after = words.slice(script + 1);
  let code: string | undefined;
  const rest: string[] = [];
  for (let i = 0; i < after.length; i++) {
    const w = after[i] as string;
    if (CODE_OPTIONS.has(w)) {
      if (w === "--at" || w === "--snapshot" || w === "--now") code ??= after[i + 1];
      i++;
    } else if (w === "--with-team-ab" || w === "--phase") i++;
    else if (w !== "--with-smoke") rest.push(w);
  }
  return { job, code, rest: rest.join(" "), smoke: after.includes("--with-smoke"), teamAb: after.includes("--with-team-ab") };
}

/**
 * For each of `worktree`'s waiting tickets, the later ticket of its own that makes it redundant (round 50): the same
 * job with the same options at a code containing its code (`isAncestor`), or for a smoke or team-ab, a later measure
 * that runs it (--with-smoke, --with-team-ab). The holder (claimed) is never redundant.
 */
export function redundantLines(tickets: readonly { readonly worktree: string; readonly command: string; readonly label?: string; readonly arrival: number; readonly claimed?: number }[], worktree: string, isAncestor: (a: string, b: string) => boolean): string[] {
  const mine = tickets.filter((t) => t.worktree === worktree).sort((a, b) => a.arrival - b.arrival);
  const out: string[] = [];
  const name = (t: (typeof mine)[number]) => t.label ?? t.command.split(/\s+/).slice(0, 3).join(" ");
  for (const [i, t] of mine.entries()) {
    if (t.claimed !== undefined) continue;
    const a = ticketJob(t.command);
    const isSmoke = !a && /^smoke\b|\bsmoke\.ts\b/.test(`${t.label ?? ""} ${t.command}`);
    for (const later of mine.slice(i + 1)) {
      const b = ticketJob(later.command);
      if (!b) continue;
      const contains = a?.code !== undefined && b.code !== undefined && (a.code === b.code || b.code.startsWith(a.code) || a.code.startsWith(b.code) || isAncestor(a.code, b.code));
      const why =
        a && a.job === b.job && a.rest === b.rest && contains
          ? `the later ${b.job} with the same options at ${b.code?.slice(0, 9)} contains this one's code (${a.code?.slice(0, 9)})`
          : isSmoke && b.job === "measure" && b.smoke
            ? "the later measure --with-smoke runs smoke at its code"
            : a?.job === "team-ab" && b.job === "measure" && b.teamAb
              ? "the later measure --with-team-ab runs team-ab at its code"
              : null;
      if (why) {
        out.push(`redundant: this worktree's ${name(t)} (queued ${new Date(t.arrival).toISOString().slice(11, 16)}): ${why}; stop it (its own shell) unless its code is wanted alone`);
        break;
      }
    }
  }
  return out;
}

async function main(argv: string[]): Promise<number> {
  if (argv[0] === "--status") {
    process.stdout.write(queueStatus() + "\n");
    const lock = testLockFile();
    if (lock) {
      const isAncestor = (a: string, b: string) => spawnSync("git", ["merge-base", "--is-ancestor", a, b], { cwd: process.cwd() }).status === 0;
      for (const l of redundantLines(liveTickets(queueDir(lock)).map((x) => x.ticket), basename(resolve(fileURLToPath(import.meta.url), "../..")), isAncestor)) process.stdout.write(l + "\n");
    }
    return 0;
  }
  if (argv[0] === "--history") {
    const rest = argv.slice(1).filter((a) => a !== "--by-kind");
    const hours = rest[0] === undefined ? 24 : Number(rest[0]);
    if (!(hours > 0)) throw new Error("--history takes a number of hours");
    process.stdout.write(historyStatus(hours, Date.now(), { byKind: argv.includes("--by-kind") }) + "\n");
    return 0;
  }
  let kind: LockKind | undefined;
  let workers: number | undefined;
  let batch = false;
  let exclusive = false;
  let name = "with-lock";
  while (argv[0]?.startsWith("--")) {
    const flag = argv.shift() as string;
    if (flag === "--kind") {
      const k = argv.shift() as LockKind;
      if (!LOCK_KINDS.includes(k)) throw new Error(`--kind takes ${LOCK_KINDS.join(", ")}`);
      kind = k;
    } else if (flag === "--workers") {
      workers = Number(argv.shift());
      if (!Number.isInteger(workers) || workers < 1) throw new Error("--workers takes a whole number of threads, 1 or more");
    } else if (flag === "--batch") batch = true;
    else if (flag === "--exclusive") exclusive = true;
    else if (flag === "--name") name = argv.shift() ?? name;
    else if (flag === "--") break;
    else throw new Error(`with-lock: unknown option ${flag}`);
  }
  if (!argv.length) {
    process.stderr.write("usage: node scripts/with-lock.ts [--kind job|short|single|tests|premerge] [--workers <n>] [--exclusive] [--name <job>] [--batch] <command> [args…] | --status | --history [hours]\n");
    return 2;
  }
  if (workers !== undefined && kind !== undefined && kind !== "single") throw new Error(`--workers declares a single-threaded job's threads: not with --kind ${kind}`);
  if (workers !== undefined && exclusive) throw new Error("--workers runs beside other single-threaded jobs: not with --exclusive");
  const lockKind: LockKind = kind ?? (workers !== undefined ? "single" : "job");
  const warning = batch ? "" : batchWarning(argv);
  if (warning) process.stderr.write(warning + "\n");
  const start = performance.now();
  const before = load();
  const status = await runLockedAsync(argv, { kind: lockKind, who: `with-lock ${name}`, cwd: process.cwd(), exclusive, done: name, doneTo: "stderr", ...(workers !== undefined ? { workers } : {}) });
  process.stderr.write(`with-lock: ${argv.join(" ")}: exit ${status} after ${((performance.now() - start) / 1000).toFixed(0)} s (load ${before} → ${load()})\n`);
  process.stderr.write(`EFSIM-DONE ${name} exit ${status}\n`);
  return status;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  void main(process.argv.slice(2)).then((c) => (process.exitCode = c));
}
