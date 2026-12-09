// The lock every worktree's long CPU jobs share: premerge's vitest steps, scripts/snapshots.ts, scripts/measure.ts and
// anything run through scripts/with-lock.ts (measurements, seed tables, long `gear --rules` runs). Jobs queue instead
// of slowing each other past the tests' timeouts or making timings incomparable.
//
// A queue, not a plain flock (round 3, after a premerge waited 40 min while measurement jobs took the lock back to
// back): each waiter writes a ticket (pid, boot, kind, worktree, command, arrival time) into a directory beside the
// lock file, and only the ticket at the head of the queue goes on to take the flock. The order:
//   - the ticket that claimed the lock (the holder) first;
//   - then by arrival time less a head start for merge-blocking and short kinds: "premerge", "tests" (test suites,
//     snapshots.ts) and "short" go ahead of "job"s (long runs: with-lock) that arrived up to PRIORITY_MS before them,
//     but a job that has waited longer than that goes first, so a stream of premerges can't starve it;
//   - a worktree's second, third, … waiting job (or short job) counts as arriving FAIR_MS later each (round 5), so one
//     agent's batch of jobs doesn't hold everyone else's;
//   - ties by arrival, then pid.
// Two lanes (round 4, after one-minute measures waited an hour behind long rule searches): a "short" job (measure, or
// with-lock --kind short: a few minutes at most) runs in a side lane beside a long "job", never beside a premerge, a
// test suite, another short job or an --exclusive job (a timing run). It has its own flock (<lock>.short), which
// premerge, test suites and exclusive jobs take too, so they wait for a running short job (minutes) and it for them.
// Single-threaded jobs side by side (round 26, the Kay-pickups report point 3: two 32-seed probe runs, a search and
// two rule comparisons of one agent queued one behind another, the waits behind them 100 of 422 min in the history): a
// "single" job (with-lock --kind single: one thread, a probe or a seed loop) holds the main lane's flock shared, so up
// to SINGLE_SLOTS of them run at once, in queue order; anything else in the main lane (a premerge, a test suite, a long
// job) takes it exclusively and waits for them, as for one long job. A short job joins a single job as it does a long
// one, while at most one single job runs; with a short job running, only one single job starts.
// Round 28 (the lock's history: 1117 min of waits in a day, half of them short jobs behind short jobs, and short jobs
// waiting out whole premerges): a short job queued ahead of a premerge step, a test suite or an exclusive job that
// hasn't started goes first (each premerge step took the lock again within a second of the last, so a short job
// queued meanwhile waited for every step of every premerge in the queue); a quick short job (expected QUICK_MS or less
// by the history: team-ab's identity check, smoke, a merge's related tests) counts as arriving QUICK_HEAD_START
// earlier; `--status` lists the tickets in the order the lanes are expected to start them (runSchedule).
// Round 33 (the round-35-several-targets report point 3: a probe queued as `short`, expected 2 min, held the side lane
// 15 min while three measures waited behind it; the history's 601 of 1754 min of waits were short jobs behind short
// jobs): a short job running past OVERRUN_FACTOR × its expected time (and OVERRUN_MIN_MS) lets the next short job start
// beside it in a second side-lane slot (its own flock, <lock>.short2, which premerge, test suites and exclusive jobs
// take too); never more than two short jobs at once. `--status` names the overrun.
// Round 42 (the round-41-si-record report point 2: three locked jobs of one worktree waited ~55 min each behind one
// `--workers 3` probe wrapped as a plain job, 20 min past its estimate, while `--status` said "starts in ~1 min"): a
// single-threaded job may declare its threads (Ticket.workers, with-lock --workers n) and takes that many of the
// SINGLE_SLOTS (weightOf), so other single-threaded jobs run beside it on the cores left; a running ticket past its
// expected time is "overdue by m min" in `--status` and in the heartbeat of each ticket waiting for it (overdueNote).
// A waiting ticket can be re-pointed at another command, its place kept (repointTicket: `npm run measure -- --repoint`
// re-points this worktree's queued measure at a new snapshot of the tree; the round-41-tangtang report point 1).
// Round 56 (three round-55 reports' point 1: premerge took the lock once per suite, went to the back of the queue each
// time, and the Bash tool's 2 h limit killed it in a later wait): holdLock takes ONE ticket for a stretch of commands,
// its flocks held by a holder process until the release; premerge's suites and their timeout re-run run inside it.
// Tickets of dead processes (or of an earlier boot: a container restart) are pruned by whoever reads the queue.
// While waiting, a heartbeat line on stderr every HEARTBEAT_MS says who holds the lock and for how long, how many are
// ahead and the estimated wait (from the durations of earlier runs of the same jobs: <lock>.history.jsonl).
//
// The command under the lock is spawned only when its turn comes (runLockedAsync, and holdLock's callers run theirs
// after it returns), so it loads its code then, not at queue time: a zmdlogs view's run under the lock is the CLI
// started again by this module (packages/cli/src/viewlock.ts lockedRerun), with-lock's command the same (its --at
// fixes the code at queue time instead). Round 68 (the round-66-lock report point 2: a lock point was checked at the
// base by a private queue found only by reading this file): EFSIM_TEST_LOCK_FILE=<absolute file> is a private lock and
// queue (its tickets, flocks and history beside that file), for trying the lock's behaviour without queueing behind
// every worktree's real jobs: `EFSIM_TEST_LOCK_FILE=<abs>/scratch/lk node scripts/with-lock.ts --status` prints "test
// lock: free; 0 ticket(s)", and the same variable on a with-lock, measure or view command queues it there
// (tests/testlock-hold.test.ts's own queue).
//
// A command run under the lock gets EFSIM_TEST_LOCK_HELD=1, so a nested one (with-lock around snapshots.ts) doesn't
// wait for itself. EFSIM_NO_TEST_LOCK=1 skips the lock; without flock there is none. The flock itself stays (taken by
// the head only), so a worktree on older scripts still excludes and is excluded. With a `done` name, a run killed by a
// signal (a `timeout`, Ctrl-C) prints `EFSIM-DONE <done> killed` before it exits, so a Monitor waiting on it ends.

import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { printHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * What a lock taker is: a premerge step, a test suite (snapshots.ts), a long job (with-lock: rule searches, seed
 * tables), a short one (measure: minutes; runs beside a long job, in the side lane) or a single-threaded one (runs beside
 * other single-threaded jobs, up to SINGLE_SLOTS).
 */
export type LockKind = "premerge" | "tests" | "job" | "short" | "single";
export const LOCK_KINDS: readonly LockKind[] = ["premerge", "tests", "job", "short", "single"];

/** How many single-threaded jobs run at once (the cores but one: 3 on this 4-core machine). */
export const SINGLE_SLOTS = Math.max(1, availableParallelism() - 1);

/** How far ahead of a job a premerge, test suite or short job goes: a job that arrived more than this earlier still goes first. */
export const PRIORITY_MS = 20 * 60_000;
const HEAD_START: Record<LockKind, number> = { premerge: PRIORITY_MS, tests: PRIORITY_MS, short: PRIORITY_MS, job: 0, single: 0 };
export const HEARTBEAT_MS = 60_000;
const POLL_MS = 1000;
/** A kind's expected run time when no earlier run of the job is recorded (ms). */
const DEFAULT_MS: Record<LockKind, number> = { premerge: 8 * 60_000, tests: 8 * 60_000, job: 15 * 60_000, short: 2 * 60_000, single: 15 * 60_000 };

export interface Ticket {
  readonly pid: number;
  readonly boot: string;
  readonly kind: LockKind;
  /** The worktree (its directory name) and the command, for the heartbeat lines of the others. */
  readonly worktree: string;
  readonly command: string;
  readonly arrival: number;
  /** When it became the head and went on to take the flock (the holder from then on). */
  readonly claimed?: number;
  /**
   * When its run started: a premerge, test suite or exclusive job claims the main lane and then waits for the side
   * lane's running short job (sideLaneHolders); absent before (round 66, the round-65-test-time report point 2: a
   * tests ticket read "holding for 16 min" while vitest hadn't started behind an overdue side-lane measure). A ticket
   * of older scripts never sets it: its claim stands for its start (startedAt).
   */
  readonly running?: number;
  /** A running job's progress as it says it (bench's `[A 1/2]`: LockHold.progress), for `--status`. */
  readonly progress?: string;
  /** The job's name for the duration history (jobLabel). */
  readonly label?: string;
  /** A long job that no short job may run beside (a timing run: with-lock --exclusive). */
  readonly exclusive?: true;
  /** Its expected run time when queued (expectedMs, ms): a quick short job goes ahead of longer ones (QUICK_MS). */
  readonly expected?: number;
  /**
   * `expected` is declared (with-lock --expect, bench's sum of its commands' runs): it is the estimate, not the
   * history's median of the label (round 66, the round-65-speed report point 1 and the round-65-test-time report point
   * 1: every bench shared the key `job:bench`, so a 74-minute bench of five suite runs was estimated at other benches'
   * 7 min, and everything queued behind it).
   */
  readonly declared?: true;
  /** A short job's side-lane slot once claimed: 2 beside an overrunning short job (shortLock2), else absent (the first). */
  readonly slot?: 2;
  /**
   * A single-threaded job's threads (with-lock --workers n, round 42: the round-41-si-record report point 2): it takes
   * n of the SINGLE_SLOTS (weightOf), so other single-threaded jobs fill the rest of the machine beside it; absent: one.
   */
  readonly workers?: number;
  /** The command as its words (the waiter's own; `command` is them joined): what a re-point (repointTicket) rewrites. */
  readonly argv?: readonly string[];
  /**
   * What the job computes, written by the job itself (round 66, the round-64-measure-identity report point 5: a peer
   * measure was found by parsing each ticket's command back into its code, base and readings): a measure's plain
   * entries of every log at `code` under `assume`, and at `base` under none, its commits full; null for a job that
   * computes no such whole set (a measure of some logs, a patched one). Absent on a ticket of older scripts: measure.ts
   * coveringPeers then reads its command.
   */
  readonly answers?: TicketAnswers | null;
}

/** A ticket's whole set of plain measure entries (Ticket.answers). */
export interface TicketAnswers {
  readonly code: string;
  readonly assume: Readonly<Record<string, string>>;
  readonly base?: string;
}

/** The SINGLE_SLOTS a single-threaded job takes: its workers, one at least, every slot at most. */
export const weightOf = (t: Pick<Ticket, "workers">): number => Math.min(SINGLE_SLOTS, Math.max(1, Math.floor(t.workers ?? 1)));

/** A short job past this many times its expected run time lets another start beside it (round 33). */
export const OVERRUN_FACTOR = 3;
/** …and past this long at least (ms): a two-minute measure that takes six is no overrun worth a second slot. */
export const OVERRUN_MIN_MS = 6 * 60_000;

/** Whether a running short job has run past its expected time enough to let another short job start beside it. */
export function overrunning(t: Ticket, now: number): boolean {
  if (t.kind !== "short" || t.claimed === undefined) return false;
  return now - t.claimed > Math.max(OVERRUN_FACTOR * (t.expected ?? DEFAULT_MS.short), OVERRUN_MIN_MS);
}

/**
 * A quick short job (round 28, the lock history: 559 of 1117 min of waits were short jobs behind short jobs, most of
 * them a one-minute team-ab or a two-minute smoke behind 5–8 min measures): one expected to run QUICK_MS or less goes
 * ahead of the other short jobs that arrived up to QUICK_HEAD_START before it (shortest first, with the same aging as
 * the kinds' head start: a measure that has waited longer goes first).
 */
export const QUICK_MS = 3 * 60_000;
export const QUICK_HEAD_START = 15 * 60_000;
const quick = (t: Ticket) => t.kind === "short" && t.expected !== undefined && t.expected <= QUICK_MS;

/**
 * Fair shares between worktrees (round 5, after one agent's chain of a dozen rule searches held every other agent's
 * jobs for an hour): a worktree's n-th waiting job (or short job) counts as arriving n × FAIR_MS later, so other
 * worktrees' jobs that arrived within that go between them. Premerges and test suites aren't spread (one at a time
 * per worktree anyway).
 */
export const FAIR_MS = PRIORITY_MS;

/** How many waiting tickets of the same worktree and kind arrived before this one (the fair-share rank). */
function fairRank(tickets: readonly Ticket[], t: Ticket): number {
  if (t.claimed !== undefined || (t.kind !== "job" && t.kind !== "short" && t.kind !== "single")) return 0;
  return tickets.filter((o) => o.claimed === undefined && o.kind === t.kind && o.worktree === t.worktree && (o.arrival < t.arrival || (o.arrival === t.arrival && o.pid < t.pid))).length;
}

/**
 * The queue in order: the holder (claimed) first, then by arrival less the kind's head start plus the worktree's fair
 * share (FAIR_MS per earlier waiting ticket of its own); ties by arrival, pid.
 */
export function queueOrder(tickets: readonly Ticket[]): Ticket[] {
  const key = new Map(tickets.map((t) => [t, t.arrival - HEAD_START[t.kind] - (quick(t) ? QUICK_HEAD_START : 0) + fairRank(tickets, t) * FAIR_MS]));
  return [...tickets].sort(
    (a, b) =>
      (a.claimed !== undefined ? 0 : 1) - (b.claimed !== undefined ? 0 : 1) ||
      (a.claimed ?? 0) - (b.claimed ?? 0) ||
      (key.get(a) as number) - (key.get(b) as number) ||
      a.arrival - b.arrival ||
      a.pid - b.pid,
  );
}

const same = (a: Ticket, b: Ticket) => a.pid === b.pid && a.arrival === b.arrival;
/** Whether a ticket runs in the main lane (everything but short jobs). */
const mainLane = (t: Ticket) => t.kind !== "short";
/** The single-threaded jobs running (claimed) in a queue. */
const singlesRunning = (order: readonly Ticket[]) => order.filter((t) => t.kind === "single" && t.claimed !== undefined).length;
/**
 * Whether a short job may run beside a ticket that holds (or is about to take) the main lane: beside a long,
 * non-exclusive job, or a single-threaded one while at most one runs.
 */
const shortMayJoin = (t: Ticket, order: readonly Ticket[] = []) => (t.kind === "job" && !t.exclusive) || (t.kind === "single" && singlesRunning(order) <= 1);

/** Whether a short job is running (claimed) in a queue: then only one single-threaded job runs, whatever its workers. */
const shortRunning = (order: readonly Ticket[]) => order.some((t) => !mainLane(t) && t.claimed !== undefined);

/**
 * How many of the single-threaded jobs `ahead` (in queue order, the running ones first) must end before `mine` fits:
 * beside a running short job only one runs (all of them); else the earliest until the rest's weight and its own fit
 * the SINGLE_SLOTS (weightOf: a --workers job takes its workers' slots).
 */
function singlesToEnd(order: readonly Ticket[], ahead: readonly Ticket[], mine: Ticket): number {
  if (shortRunning(order)) return ahead.length;
  let k = 0;
  let rest = ahead.reduce((s, t) => s + weightOf(t), 0);
  while (k < ahead.length && rest + weightOf(mine) > SINGLE_SLOTS) rest -= weightOf(ahead[k++] as Ticket);
  return k;
}

/**
 * Whether a ticket may go on to take its flock now, in a queue in order (queueOrder): a main-lane ticket when it heads
 * the main lane (short jobs left out: one running holds only the side lane, which premerge and test suites then wait
 * for); a single-threaded job when only single-threaded jobs are ahead of it in the main lane, fewer than its slots
 * (singleSlots); a short job when it is the first short job, none is running, and the main lane's head is a long job, a
 * single-threaded one with at most one running (or none). With `now` (the waiters and runSchedule pass it), a short job
 * may also start beside one running short job that is overrunning (round 33); without, never beside another.
 */
export function mayGo(order: readonly Ticket[], mine: Ticket, now?: number): boolean {
  if (mine.kind === "single") {
    const mains = order.filter(mainLane);
    const at = mains.findIndex((t) => same(t, mine));
    if (at < 0 || !mains.slice(0, at).every((t) => t.kind === "single")) return false;
    return singlesToEnd(order, mains.slice(0, at), mine) === 0;
  }
  if (mainLane(mine)) {
    const head = order.find(mainLane);
    if (head === undefined || !same(head, mine)) return false;
    // Round 28 (the hover report point 4): a short job queued ahead of a premerge step, a test suite or an exclusive
    // job goes first (they take the side lane's flock too, so they would only wait for it there).
    return !takesSideLane(mine) || !order.slice(0, order.findIndex((t) => same(t, mine))).some((t) => !mainLane(t) && t.claimed === undefined);
  }
  const shorts = order.filter((t) => !mainLane(t));
  const running = shorts.filter((t) => t.claimed !== undefined && !same(t, mine));
  if (running.length > 1 || (running.length === 1 && (now === undefined || !overrunning(running[0] as Ticket, now)))) return false;
  const first = shorts.find((t) => t.claimed === undefined) ?? shorts[0];
  if (!first || !same(first, mine)) return false;
  if (order.some((t) => mainLane(t) && t.claimed !== undefined && !shortMayJoin(t, order))) return false;
  const head = order.find(mainLane);
  if (head === undefined || shortMayJoin(head, order)) return true;
  // A main-lane head it can't run beside that hasn't started yet: the short job goes first when it is ahead of it in
  // the queue (round 28: each premerge step took the lock again within a second of the last, ahead of short jobs
  // queued since before it, so a two-minute smoke waited out every premerge in the queue).
  return head.claimed === undefined && order.findIndex((t) => same(t, mine)) < order.findIndex((t) => same(t, head));
}

/** A main-lane ticket no short job runs beside (it takes the side lane's flock too): a premerge, a test suite, an exclusive job. */
const takesSideLane = (t: Ticket) => t.kind === "premerge" || t.kind === "tests" || (t.kind === "job" && t.exclusive === true);

/**
 * The running short jobs a claimed ticket that takes the side lane too (a premerge, a test suite, an exclusive job)
 * waits for before its run starts (round 66, the round-65-test-time report point 2); none for another ticket.
 */
export function sideLaneHolders(order: readonly Ticket[], mine: Ticket): Ticket[] {
  if (!takesSideLane(mine)) return [];
  return order.filter((t) => t.kind === "short" && t.claimed !== undefined && !same(t, mine));
}

/**
 * When a ticket's run started (ms since the epoch): its `running`; a claimed ticket without one (older scripts, or the
 * moment between its claim and its mark) its claim, unless it still waits for the side lane (sideLaneHolders): then,
 * like a waiting ticket, undefined.
 */
export function startedAt(order: readonly Ticket[], t: Ticket): number | undefined {
  if (t.running !== undefined) return t.running;
  if (t.claimed === undefined) return undefined;
  return sideLaneHolders(order, t).length ? undefined : t.claimed;
}

/**
 * The tickets a ticket waits for (each until it ends): those ahead of it in its lane (a single-threaded job: the
 * others ahead, and the single-threaded ones ahead past its slots; a premerge, test suite or exclusive job: the short
 * jobs ahead too), and for a short job the main-lane tickets ahead of it it can't run beside.
 */
export function waitingFor(order: readonly Ticket[], mine: Ticket): Ticket[] {
  const at = order.findIndex((t) => same(t, mine));
  const ahead = at < 0 ? [...order] : order.slice(0, at);
  if (mine.kind === "single") {
    const singles = ahead.filter((t) => t.kind === "single");
    return [...ahead.filter((t) => mainLane(t) && t.kind !== "single"), ...singles.slice(0, singlesToEnd(order, singles, mine))];
  }
  if (mainLane(mine)) return takesSideLane(mine) ? ahead : ahead.filter(mainLane);
  const head = order.find(mainLane);
  if (head && shortMayJoin(head, order) && !order.some((t) => mainLane(t) && t.claimed !== undefined && !shortMayJoin(t, order))) return ahead.filter((t) => !mainLane(t));
  return [...ahead.filter((t) => !mainLane(t)), ...ahead.filter((t) => mainLane(t) && !shortMayJoin(t, order))];
}

/**
 * When each ticket of a queue is expected to start (ms from now), by playing the queue forward (round 28, the hover
 * report point 4: `--status` listed the queue's order, not the order the lanes run in): the tickets that may go
 * start, the earliest to end (expectedMs, less what a holder has run) ends, and so on. A ticket that never could go
 * (a stuck queue) is left out.
 */
export function runSchedule(order: readonly Ticket[], history: readonly Past[], now = Date.now()): Map<Ticket, number> {
  const starts = new Map<Ticket, number>();
  const original = new Map<Ticket, Ticket>();
  let tickets = order.map((t) => {
    const copy = { ...t };
    original.set(copy, t);
    return copy;
  });
  const ends = new Map<Ticket, number>();
  // A claimed ticket still waiting for the side lane (round 66) starts when the running short jobs are expected to end.
  const claimedWaiting = (t: Ticket) => t.claimed !== undefined && startedAt(tickets, t) === undefined;
  for (const t of tickets) {
    if (t.claimed === undefined || claimedWaiting(t)) continue;
    starts.set(original.get(t) as Ticket, 0);
    ends.set(t, Math.max(30_000, expectedMs(history, t) - (now - (startedAt(tickets, t) as number))));
  }
  for (const t of tickets.filter(claimedWaiting)) {
    const start = Math.max(0, ...sideLaneHolders(tickets, t).map((x) => ends.get(x) ?? 0));
    starts.set(original.get(t) as Ticket, start);
    ends.set(t, start + expectedMs(history, t));
  }
  let clock = 0;
  for (let guard = 0; guard < 4 * order.length + 4; guard++) {
    let started = true;
    while (started) {
      started = false;
      const q = queueOrder(tickets);
      for (const t of q) {
        if (t.claimed !== undefined || !mayGo(q, t, now + clock)) continue;
        const claimed = { ...t, claimed: now + clock };
        original.set(claimed, original.get(t) as Ticket);
        // A premerge, test suite or exclusive job that heads the main lane while a short job runs holds it, but its
        // flock chain waits for the side lane: it starts when the short job ends.
        const shortEnds = takesSideLane(t) ? tickets.filter((x) => x.kind === "short" && x.claimed !== undefined).map((x) => ends.get(x) as number) : [];
        const start = Math.max(clock, ...shortEnds);
        tickets = tickets.map((x) => (x === t ? claimed : x));
        starts.set(original.get(t) as Ticket, start);
        ends.set(claimed, start + expectedMs(history, t));
        started = true;
        break;
      }
    }
    const running = tickets.filter((t) => t.claimed !== undefined);
    if (!running.length) break;
    const next = running.reduce((a, b) => ((ends.get(a) as number) <= (ends.get(b) as number) ? a : b));
    clock = ends.get(next) as number;
    tickets = tickets.filter((t) => t !== next);
  }
  return starts;
}

/**
 * A command's job name for the duration history: `efsim <command>` for the CLI, else the script's or program's name;
 * vitest by what it runs (round 25: premerge's two steps, ~10 and ~5 min, shared one "vitest" median, so every
 * estimate behind a premerge was off by minutes): `vitest logs` (vitest.logs.config.ts), `vitest related`, `vitest
 * files` (named test files: a re-run, the knock-on tests), else `vitest`.
 */
export function jobLabel(command: readonly string[]): string {
  const words = command.filter((w) => !w.startsWith("-") && !["node", "npx", "npm", "run", "exec", "flock"].includes(basename(w)));
  const main = words.findIndex((w) => /packages\/cli\/src\/main\.ts$/.test(w) || w === "efsim");
  if (main >= 0) return `efsim ${words[main + 1] ?? ""}`.trim();
  if (basename(words[0] ?? "") === "vitest") {
    if (command.some((w) => /vitest\.logs\.config\.ts$/.test(w))) return "vitest logs";
    if (words[1] === "related") return "vitest related";
    if (words.slice(1).some((w) => /\.test\.ts$/.test(w))) return "vitest files";
    return "vitest";
  }
  return basename(words[0] ?? command[0] ?? "?");
}

/**
 * One finished run, as the history keeps it: its job key and run time; since round 25 also when it was claimed, how
 * long it waited, its worktree and the jobs that were ahead of it when it arrived (their keys), so `node
 * scripts/with-lock.ts --history` can say what the waits were for. Older lines carry only key and ms.
 */
export interface Past {
  readonly key: string;
  readonly ms: number;
  readonly waited?: number;
  /** When the run started (claimed), ms since the epoch. */
  readonly at?: number;
  readonly worktree?: string;
  /** The job keys of the tickets it waited for when it arrived (waitingFor). */
  readonly ahead?: readonly string[];
}

const historyFile = (lock: string) => `${lock}.history.jsonl`;
const keyOf = (t: Pick<Ticket, "kind" | "label" | "command">) => `${t.kind}:${t.label ?? jobLabel(t.command.split(" "))}`;

const median = (xs: readonly number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s[Math.floor((s.length - 1) / 2)] as number) : 0;
};

/**
 * What the queue's waits were for over the last `hours` (round 25: the test lock's queue was the round's largest
 * cost, 20–66 min per locked job, and its history kept only run times): per job key, the runs, their median and
 * longest wait and median run; then the lock's busy time by job key (what the others waited behind), and which keys
 * the waits were spent behind (each waiting run's wait split evenly over the keys ahead of it when it arrived).
 * Lines written before round 25 have no wait and are counted in the busy time only.
 */
export function historyReport(history: readonly Past[], now = Date.now(), hours = 24, opts: { readonly byKind?: boolean } = {}): string[] {
  const since = now - hours * 3600_000;
  const recent = history.filter((p) => p.at === undefined || p.at >= since);
  const timed = recent.filter((p) => p.waited !== undefined && p.at !== undefined);
  const out = [`test lock history: ${recent.length} run(s) in the file's last ${history.length} line(s), ${timed.length} with their wait (the last ${hours} h; lines before round 25 have none)`];
  if (!recent.length) return out;
  const keys = [...new Set(recent.map((p) => p.key))];
  const rows = keys
    .map((k) => {
      const runs = recent.filter((p) => p.key === k);
      const waits = runs.flatMap((p) => (p.waited !== undefined ? [p.waited] : []));
      return { k, n: runs.length, busy: runs.reduce((s, p) => s + p.ms, 0), run: median(runs.map((p) => p.ms)), wait: waits.length ? median(waits) : undefined, maxWait: waits.length ? Math.max(...waits) : undefined };
    })
    .sort((a, b) => b.busy - a.busy);
  const w = Math.max(...rows.map((r) => r.k.length));
  out.push(`  ${"job".padEnd(w)}  runs  run (median)  wait (median, longest)  lock time`);
  for (const r of rows) out.push(`  ${r.k.padEnd(w)}  ${String(r.n).padStart(4)}  ${minutes(r.run).padStart(12)}  ${(r.wait === undefined ? "–" : `${minutes(r.wait)}, ${minutes(r.maxWait ?? 0)}`).padStart(22)}  ${minutes(r.busy).padStart(9)}`);
  const behind = new Map<string, number>();
  for (const p of timed) {
    const ahead = p.ahead ?? [];
    for (const a of ahead) behind.set(a, (behind.get(a) ?? 0) + (p.waited as number) / ahead.length);
  }
  const total = timed.reduce((s, p) => s + (p.waited as number), 0);
  if (total > 0) {
    out.push(`  the waits (${minutes(total)} in all) were spent behind: ${[...behind].sort((a, b) => b[1] - a[1]).map(([k, ms]) => `${k} ${minutes(ms)}`).join(", ") || "nothing recorded"}`);
    // What actually ran during each wait (round 29, round 28's own report point 1: `ahead` is what was queued at
    // arrival, so a short job held up by premerge steps that started after it showed as waiting behind other shorts).
    const ran = waitOverlaps(history, timed);
    const held = [...ran.byHolder].sort((a, b) => b[1] - a[1]);
    out.push(`  what ran during the waits (the history's run times; a stretch with several runs split among them): ${held.map(([k, ms]) => `${k} ${minutes(ms)}`).join(", ") || "nothing recorded"}${ran.idle > 0 ? `; nothing recorded running ${minutes(ran.idle)}` : ""}`);
    if (opts.byKind) {
      const kinds = [...new Set([...ran.byKind.keys()].flatMap((k) => k.split(" behind ")))].sort();
      const waiters = [...new Set([...ran.byKind.keys()].map((k) => k.split(" behind ")[0] as string))].sort();
      const holders = kinds.filter((k) => [...ran.byKind.keys()].some((x) => x.endsWith(` behind ${k}`)));
      const w0 = Math.max(6, ...waiters.map((k) => k.length));
      out.push(`  waits by waiter kind (rows) and the kind running meanwhile (columns), from the run times:`, `    ${"waiter".padEnd(w0)}  ${holders.map((h) => h.padStart(9)).join("  ")}`);
      for (const wk of waiters) out.push(`    ${wk.padEnd(w0)}  ${holders.map((h) => minutes(ran.byKind.get(`${wk} behind ${h}`) ?? 0).padStart(9)).join("  ")}`);
    }
  }
  return out;
}

/** A job key's kind: its part before the colon (`short:measure.ts` → short); "idle" for a stretch with nothing running. */
const kindOfKey = (k: string) => k.split(":")[0] ?? k;

/**
 * Each waiting run's wait ([at − waited, at]) split over the runs whose run time ([at, at + ms]) overlaps it, a stretch
 * shared by several runs split evenly among them: per holder key, per "waiter kind behind holder kind", and the time
 * no recorded run covers (the lock free between a release and a claim, or a holder without a history line).
 */
export function waitOverlaps(history: readonly Past[], waits: readonly Past[]): { readonly byHolder: ReadonlyMap<string, number>; readonly byKind: ReadonlyMap<string, number>; readonly idle: number } {
  const runs = history.filter((p) => p.at !== undefined).map((p) => ({ p, from: p.at as number, to: (p.at as number) + p.ms }));
  const byHolder = new Map<string, number>();
  const byKind = new Map<string, number>();
  let idle = 0;
  for (const w of waits) {
    if (w.waited === undefined || w.at === undefined || w.waited <= 0) continue;
    const [s, e] = [w.at - w.waited, w.at];
    const over = runs.filter((r) => r.p !== w && r.from < e && r.to > s);
    const cuts = [...new Set([s, e, ...over.flatMap((r) => [r.from, r.to]).filter((t) => t > s && t < e)])].sort((a, b) => a - b);
    for (let i = 1; i < cuts.length; i++) {
      const [a, b] = [cuts[i - 1] as number, cuts[i] as number];
      const on = over.filter((r) => r.from <= a && r.to >= b);
      if (!on.length) {
        idle += b - a;
        continue;
      }
      for (const r of on) {
        const share = (b - a) / on.length;
        byHolder.set(r.p.key, (byHolder.get(r.p.key) ?? 0) + share);
        const k = `${kindOfKey(w.key)} behind ${kindOfKey(r.p.key)}`;
        byKind.set(k, (byKind.get(k) ?? 0) + share);
      }
    }
  }
  return { byHolder, byKind, idle };
}

function readHistory(lock: string): Past[] {
  try {
    return readFileSync(historyFile(lock), "utf8")
      .split("\n")
      .filter(Boolean)
      .flatMap((l) => {
        try {
          return [JSON.parse(l) as Past];
        } catch {
          return [];
        }
      })
      .slice(-500);
  } catch {
    return [];
  }
}

/**
 * A ticket's expected run time: the median of its job's last five recorded runs, else the expectation it was queued
 * with (Ticket.expected: a premerge hold's sum of its suites, LockOptions.expected), else its kind's default (ms).
 */
export function expectedMs(history: readonly Past[], t: Pick<Ticket, "kind" | "label" | "command" | "expected" | "declared">): number {
  if (t.declared && t.expected !== undefined) return t.expected;
  const key = keyOf(t);
  const runs = history.filter((p) => p.key === key).slice(-5).map((p) => p.ms).sort((a, b) => a - b);
  return runs.length ? (runs[Math.floor((runs.length - 1) / 2)] as number) : (t.expected ?? DEFAULT_MS[t.kind]);
}

/** The median of a job key's last five recorded runs (ms), or undefined when none is recorded (premerge's step estimates). */
export function recordedMs(history: readonly Past[], key: string): number | undefined {
  const runs = history.filter((p) => p.key === key).slice(-5).map((p) => p.ms).sort((a, b) => a - b);
  return runs.length ? (runs[Math.floor((runs.length - 1) / 2)] as number) : undefined;
}

/**
 * A shell command's job label (jobLabel) as the history keys it: its last `&&` / `;` part (after a `cd <copy> &&`),
 * without leading `NAME=value` environment words.
 */
export function shellLabel(command: string): string {
  const part = command.split(/&&|;/).at(-1) ?? command;
  const words = part.trim().split(/\s+/).filter(Boolean);
  while (words.length && /^[A-Za-z_]\w*=/.test(words[0] as string)) words.shift();
  return jobLabel(words);
}

/**
 * The median of a command's last five recorded runs under any lock kind (ms), by its shell label (shellLabel: the
 * history's `<kind>:<label>` keys, e.g. `npx vitest run` → tests:vitest and premerge:vitest), with the keys read; null
 * when none is recorded. bench.ts sums these for its ticket (round 66).
 */
export function commandMs(history: readonly Past[], command: string): { readonly ms: number; readonly keys: readonly string[]; readonly label: string } | null {
  const label = shellLabel(command);
  const keys = LOCK_KINDS.map((k) => `${k}:${label}`);
  const runs = history.filter((p) => keys.includes(p.key)).slice(-5);
  if (!runs.length) return null;
  return { ms: median(runs.map((p) => p.ms)), keys: [...new Set(runs.map((p) => p.key))], label };
}

/** A single-threaded job expected to run less than this goes in the side lane as a short job (singleLane). */
export const SIDE_SINGLE_MS = 10 * 60_000;

/**
 * The lane of a single-threaded job of one thread (with-lock `--kind single`; round 62, the backlog-after-round-60
 * point 3, the lead's decision: round 57's dozen scoring tickets of a few minutes each spent most of their time behind
 * premerges and half-hour suites, since single jobs share only the main lane): one whose estimate is under
 * SIDE_SINGLE_MS runs as a short job, in the side lane beside a long job. Its estimate: the minutes it declares
 * (with-lock --expect), else the median of its label's recorded runs as a single or a short job; none (a first run)
 * keeps it a single job. A job of several threads (--workers n > 1) stays one: beside a long job it would
 * oversubscribe the cores.
 */
export function singleLane(history: readonly Past[], label: string, workers: number | undefined, declared?: number): { readonly kind: "short" | "single"; readonly expected?: number; readonly why: string } {
  if ((workers ?? 1) > 1) return { kind: "single", why: `${workers} threads: the main lane's single slots` };
  const recorded = recordedMs(history, `single:${label}`) ?? recordedMs(history, `short:${label}`);
  const expected = declared ?? recorded;
  const min = (ms: number) => `${Math.max(1, Math.round(ms / 60_000))} min`;
  if (expected === undefined) return { kind: "single", why: `no recorded run of ${label} and no --expect: a single job in the main lane` };
  const from = declared !== undefined ? "declared (--expect)" : `the median of ${label}'s recorded runs`;
  return expected < SIDE_SINGLE_MS ? { kind: "short", expected, why: `expected ~${min(expected)} (${from}), under ${min(SIDE_SINGLE_MS)}: a short job in the side lane, beside a long job` } : { kind: "single", expected, why: `expected ~${min(expected)} (${from}): a single job in the main lane` };
}

/** This repository's lock history (the last 500 runs), [] without a lock file. */
export function lockHistory(): Past[] {
  if (process.env.EFSIM_TEST_LOCK_FILE) return readHistory(process.env.EFSIM_TEST_LOCK_FILE);
  const dir = gitCommonDir();
  return dir ? readHistory(join(dir, "efsim-tests.lock")) : [];
}

/**
 * The estimated wait of a ticket (ms): when it starts as the queue plays forward (runSchedule); for a queue that
 * never lets it go, what is left of each ticket it waits for (waitingFor), by expectedMs.
 */
export function estimateWait(order: readonly Ticket[], mine: Ticket, history: readonly Past[], now = Date.now()): number {
  const starts = runSchedule(order, history, now);
  for (const [t, ms] of starts) if (same(t, mine)) return ms;
  return waitingFor(order, mine).reduce((s, t) => s + Math.max(t.claimed !== undefined ? 30_000 : 0, expectedMs(history, t) - (t.claimed !== undefined ? now - t.claimed : 0)), 0);
}

function gitCommonDir(): string | undefined {
  const r = spawnSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: ROOT, encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : undefined;
}

/** The lock file, or undefined when there is no lock to take (off, already held by a parent, no git or flock). */
export function testLockFile(): string | undefined {
  if (process.env.EFSIM_NO_TEST_LOCK === "1" || process.env.EFSIM_TEST_LOCK_HELD === "1") return undefined;
  // A test's own lock file (tests/testlock-hold.test.ts), never the repository's queue.
  if (process.env.EFSIM_TEST_LOCK_FILE) return spawnSync("flock", ["--version"]).status === 0 ? process.env.EFSIM_TEST_LOCK_FILE : undefined;
  const dir = gitCommonDir();
  if (!dir || spawnSync("flock", ["--version"]).status !== 0) return undefined;
  return join(dir, "efsim-tests.lock");
}

/** The ticket directory beside a lock file. */
export const queueDir = (lock: string) => `${lock}.queue`;
/** The side lane's flock beside a lock file (short jobs; premerge, test suites and exclusive jobs take it too). */
export const shortLock = (lock: string) => `${lock}.short`;
/** The side lane's second slot (a short job beside an overrunning one, round 33; premerge, test suites and exclusive jobs take it too). */
export const shortLock2 = (lock: string) => `${lock}.short2`;

/**
 * A waiting ticket's re-point file (round 42, the round-41-tangtang report point 1: a fix found while a measure waited
 * cost its place in the queue): a JSON array, the command the waiter runs instead when its turn comes, written by
 * repointTicket and taken (read and removed) by the waiter at its next poll. Not a `.json` file: liveTickets skips it.
 */
export const repointFile = (ticketFile: string) => `${ticketFile}.repoint`;

/** The re-pointed command waiting for a ticket, removed as it is read; null when there is none (or it is unreadable). */
export function takeRepoint(ticketFile: string): string[] | null {
  const f = repointFile(ticketFile);
  if (!existsSync(f)) return null;
  try {
    const argv = JSON.parse(readFileSync(f, "utf8")) as unknown;
    rmSync(f, { force: true });
    return Array.isArray(argv) && argv.length > 0 && argv.every((a) => typeof a === "string") ? (argv as string[]) : null;
  } catch {
    return null; // being written: the next poll
  }
}

/**
 * Re-points a waiting ticket at another command (its place kept): written beside the ticket (a temporary file renamed,
 * so the waiter never reads half of it). The waiter takes it at its next poll (POLL_MS), before it checks its turn; a
 * ticket that has claimed the lock is refused (its run started on the old command).
 */
export function repointTicket(ticketFile: string, argv: readonly string[]): void {
  const ticket = JSON.parse(readFileSync(ticketFile, "utf8")) as Ticket;
  if (ticket.claimed !== undefined) throw new Error(`pid ${ticket.pid}'s run has started: nothing to re-point (queue again)`);
  const tmp = `${repointFile(ticketFile)}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(argv));
  renameSync(tmp, repointFile(ticketFile));
}

/** The side-lane slot a short job claims now: the second while another short job runs (it is overrunning: mayGo), else the first. */
export function claimSlot(order: readonly Ticket[], mine: Ticket): 2 | undefined {
  const other = order.find((t) => t.kind === "short" && t.claimed !== undefined && !same(t, mine));
  return other === undefined ? undefined : other.slot === 2 ? undefined : 2;
}

const bootId = (() => {
  let id: string | undefined;
  return () => (id ??= existsSync("/proc/sys/kernel/random/boot_id") ? readFileSync("/proc/sys/kernel/random/boot_id", "utf8").trim() : "");
})();

function alive(t: Ticket): boolean {
  if (t.boot !== bootId()) return false;
  try {
    process.kill(t.pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === "EPERM";
  }
}

/** The live tickets of a queue directory (the files of dead or earlier-boot processes removed on the way). */
export function liveTickets(dir: string): { file: string; ticket: Ticket }[] {
  if (!existsSync(dir)) return [];
  const out: { file: string; ticket: Ticket }[] = [];
  for (const f of readdirSync(dir)) {
    if (!f.endsWith(".json")) continue;
    const file = join(dir, f);
    let t: Ticket;
    try {
      t = JSON.parse(readFileSync(file, "utf8")) as Ticket;
    } catch {
      continue; // being written
    }
    if (alive(t)) out.push({ file, ticket: t });
    else {
      rmSync(file, { force: true });
      rmSync(repointFile(file), { force: true });
    }
  }
  return out;
}

const minutes = (ms: number) => `${Math.max(0, Math.round(ms / 60_000))} min`;

/** The Bash tool's longest background limit (ms): a queued job's wait counts against it. */
export const BACKGROUND_LIMIT_MS = 120 * 60_000;

/**
 * The line a waiter prints once, when it starts waiting: the estimated wait plus its own run against the Bash tool's
 * background limit, which starts when the command does, not when the lock is taken (round 5: runs killed in the queue
 * before doing any work).
 */
export function limitAdvice(who: string, waitMs: number, runMs: number): string {
  const total = waitMs + runMs;
  const base = `${who}: wait plus run estimated at ~${minutes(total)}; the Bash tool's background limit counts the wait`;
  if (total > BACKGROUND_LIMIT_MS) return `${base}, and this is over its 2 h maximum: the job may be killed in the queue (EFSIM-DONE … killed); try later, or narrow it (measure --logs / --with)`;
  return `${base}: give it a limit of at least ~${minutes(Math.max(total * 1.5, 10 * 60_000))} (the maximum, 2 h, is always safe)`;
}

/** One line on a ticket for the others: "<worktree> (<kind>: <command>)". */
export function describeTicket(t: Ticket): string {
  const cmd = t.command.length > 70 ? `${t.command.slice(0, 67)}…` : t.command;
  const commits = measuredCommits(t.command);
  return `${t.worktree} (${t.kind}${t.kind === "single" && weightOf(t) > 1 ? ` ×${weightOf(t)} workers` : ""}${t.exclusive ? ", exclusive" : ""}: ${cmd}${commits ? `; ${commits}` : ""})`;
}

/** How long a running ticket has run past its expected time (ms; 0 while within it or not running), from its start (Ticket.running, else its claim). */
export function overdueMs(t: Ticket, history: readonly Past[], now: number): number {
  const start = t.running ?? t.claimed;
  return start === undefined ? 0 : Math.max(0, now - start - expectedMs(history, t));
}

/**
 * A waiting ticket's note on the running tickets it waits for that are past their expected time (round 42, the
 * round-41-si-record report point 2: `--status` said "starts in ~1 min" for over 20 minutes behind a probe 20 min past
 * its estimate): "", or "; behind <job> overdue by m min (the estimate is a floor: stop and requeue narrower, or wait)".
 */
export function overdueNote(order: readonly Ticket[], mine: Ticket, history: readonly Past[], now: number): string {
  const late = waitingFor(order, mine).filter((t) => overdueMs(t, history, now) >= 60_000);
  if (!late.length) return "";
  return `; behind ${late.map((t) => `${t.label ?? jobLabel(t.command.split(" "))} (${t.worktree}) overdue by ${minutes(overdueMs(t, history, now))}`).join(", ")}: the estimate is a floor`;
}

/**
 * A measure ticket's commits, which its command line names past describeTicket's cut (round 36, the round-38-stages
 * report point 2: two stacked measures of one worktree waited 26 and 71 minutes, and --status didn't say which commits
 * each would measure): "measures <code> against <base>", or null for another job.
 */
export function measuredCommits(command: string): string | null {
  if (!/\bmeasure\.ts\b/.test(command)) return null;
  const words = command.split(/\s+/);
  const arg = (name: string) => {
    const i = words.indexOf(`--${name}`);
    return i < 0 ? undefined : words[i + 1];
  };
  const code = arg("at") ?? arg("snapshot");
  if (!code) return null;
  const base = arg("base");
  return `measures ${code.slice(0, 9)}${base ? ` against ${base.slice(0, 9)}` : ""}${words.includes("--split") ? ` (--split ${arg("split") ?? ""})` : ""}`;
}

/**
 * What a job queued now would wait and run (ms), by the queue's tickets and the history (round 25: `npm run merge`
 * ran its tests without saying the wait, and the Bash tool's limit killed it in the queue); null without a lock.
 */
export function queueEstimate(kind: LockKind, label: string, now = Date.now(), expected?: number): { readonly waitMs: number; readonly runMs: number } | null {
  const lock = testLockFile();
  if (!lock) return null;
  const history = readHistory(lock);
  const base: Ticket = { pid: -1, boot: bootId(), kind, worktree: basename(ROOT), command: label, arrival: now, label, ...(expected !== undefined ? { expected } : {}) };
  const mine: Ticket = { ...base, expected: expectedMs(history, base) };
  const order = queueOrder([...liveTickets(queueDir(lock)).map((x) => x.ticket), mine]);
  return { waitMs: estimateWait(order, mine, history, now), runMs: expectedMs(history, mine) };
}

/**
 * When a live ticket is expected to end (ms from now): a running one its expected time less what it has run (30 s at
 * least), a waiting one its start as the queue plays forward (runSchedule) plus its expected time (round 64, the
 * round-63-estella-akekuri report point 4: a measure waits for a peer ticket computing its answers, and says how long).
 */
export function ticketEndsIn(order: readonly Ticket[], t: Ticket, history: readonly Past[], now = Date.now()): number {
  const began = startedAt(order, t);
  if (began !== undefined) return Math.max(30_000, expectedMs(history, t) - (now - began));
  const start = runSchedule(order, history, now).get(t);
  return (start ?? estimateWait(order, t, history, now)) + expectedMs(history, t);
}

/** This repository's live tickets in queue order, with the lock's history; empty without a lock. */
export function liveQueue(): { readonly order: readonly Ticket[]; readonly history: readonly Past[] } {
  const lock = testLockFile();
  if (!lock) return { order: [], history: [] };
  return { order: queueOrder(liveTickets(queueDir(lock)).map((x) => x.ticket)), history: readHistory(lock) };
}

/**
 * Waits until none of the tickets `pids` names is live any more (a dead process's ticket counts as gone: liveTickets),
 * polling every `everyMs`, `beat` called with the ones left after each poll; resolves with the waited ms.
 */
export async function waitForTickets(pids: readonly number[], beat: (left: readonly Ticket[]) => void = () => {}, everyMs = CHECK_MS): Promise<number> {
  const start = Date.now();
  for (;;) {
    const left = liveQueue().order.filter((t) => pids.includes(t.pid));
    if (!left.length) return Date.now() - start;
    beat(left);
    await new Promise((r) => setTimeout(r, everyMs));
  }
}

/** The history report (historyReport) of this repository's lock, for `node scripts/with-lock.ts --history [hours]`. */
export function historyStatus(hours = 24, now = Date.now(), opts: { readonly byKind?: boolean } = {}): string {
  const lock = testLockFile() ?? join(gitCommonDir() ?? "", "efsim-tests.lock");
  return historyReport(readHistory(lock), now, hours, opts).join("\n");
}

/** The queue now, a line per ticket in order (for `node scripts/with-lock.ts --status`). */
export function queueStatus(now = Date.now()): string {
  const lock = testLockFile();
  if (!lock) return "test lock: none to take here (EFSIM_NO_TEST_LOCK, already held by a parent, or no git / flock)";
  const order = queueOrder(liveTickets(queueDir(lock)).map((x) => x.ticket));
  const history = readHistory(lock);
  const free = spawnSync("flock", ["-n", lock, "true"]).status === 0;
  const head = free ? "test lock: free" : order[0]?.claimed !== undefined ? "test lock: held" : "test lock: held by a process without a ticket (older scripts in another worktree)";
  return [`${head}; ${order.length} ticket(s), in the order they are expected to start`, ...statusLines(order, history, now), ...queueTotalLines(order, queueEstimate("short", "measure.ts", now), basename(ROOT))].join("\n");
}

/**
 * The queue as a whole (round 31, the round-32-kay report point 4: four measures queued in parallel each waited for all
 * the others, 7 to 25 min): what a measure queued now would wait and run, and this worktree's own tickets, which a
 * later run of its waits behind too (one `--split commits`, or one `--variant` run of several variants, in their place).
 */
export function queueTotalLines(order: readonly Ticket[], measure: { readonly waitMs: number; readonly runMs: number } | null, worktree: string): string[] {
  if (!measure) return [];
  const own = order.filter((t) => t.worktree === worktree).length;
  return [
    `A measure queued now: waits ~${minutes(measure.waitMs)}, then runs ~${minutes(measure.runMs)}.${own > 1 ? ` This worktree has ${own} tickets queued, each one behind the others: one \`measure --split commits\` (or one --variant run of every variant) in place of several measures waits once.` : ""}`,
  ];
}

/** queueStatus's ticket lines: in the order the lanes are expected to start them (runSchedule), each with its state. */
export function statusLines(order: readonly Ticket[], history: readonly Past[], now = Date.now()): string[] {
  const starts = runSchedule(order, history, now);
  const at = (t: Ticket) => starts.get(t) ?? Infinity;
  return [...order]
    .sort((a, b) => at(a) - at(b))
    .map((t, i) => {
      const lane = t.kind === "short" ? "side lane" : "main lane";
      const start = at(t);
      const began = startedAt(order, t);
      const side = sideLaneHolders(order, t);
      const state =
        t.claimed !== undefined && began === undefined
          ? `claimed ${minutes(now - t.claimed)} ago, not running yet: waiting for the side lane: ${side.map((x) => `${describeTicket(x)}${overdueMs(x, history, now) >= 60_000 ? ` overdue by ${minutes(overdueMs(x, history, now))}` : ""}`).join(", ")}, starts in ~${minutes(start === Infinity ? 0 : start)}`
          : t.claimed !== undefined
            ? `holding for ${minutes(now - (began as number))} (expected ~${minutes(expectedMs(history, t))})${t.progress ? `, at ${t.progress}` : ""}${overdueMs(t, history, now) >= 60_000 ? `, overdue by ${minutes(overdueMs(t, history, now))}` : ""}${t.slot === 2 ? ", in the second side-lane slot" : ""}${overrunning(t, now) ? `; overrunning (past ${OVERRUN_FACTOR}× its expected time): the next short job may start beside it` : ""}`
            : `waiting for ${minutes(now - t.arrival)}, ${start === Infinity ? "start not foreseen" : `starts in ~${minutes(start)}`}${overdueNote(order, t, history, now)}`;
      return `  ${i + 1}. ${describeTicket(t)}, ${lane}, ${state}, pid ${t.pid}`;
    });
}


const sleepAsync = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export interface LockOptions {
  readonly kind: LockKind;
  readonly who: string;
  readonly cwd?: string;
  readonly env?: NodeJS.ProcessEnv;
  /** Where waiting lines go (default stderr: stdout stays the command's own, e.g. JSON). */
  readonly say?: (line: string) => void;
  /** A long job no short job may run beside (a timing run). */
  readonly exclusive?: boolean;
  /** The job name for the history (default jobLabel of the command). */
  readonly label?: string;
  /** A single-threaded job's threads (Ticket.workers: with-lock --workers). */
  readonly workers?: number;
  /**
   * Checked every CHECK_MS while waiting (round 25: snapshots:update waited 21 min, then refused for a change made in
   * the first minute): a reason (a line) gives up the wait at once, the ticket released, nothing run, exit status 3;
   * null waits on.
   */
  readonly check?: () => string | null;
  /** The run's expected time when the history has none of this job (ms; Ticket.expected), e.g. a premerge hold's suites. */
  readonly expected?: number;
  /** `expected` is the estimate whatever the history says (Ticket.declared: with-lock --expect, bench's sum). */
  readonly declared?: boolean;
  /** What the job computes (Ticket.answers: a measure's whole plain entries, or null). */
  readonly answers?: TicketAnswers | null;
  /** How often holdLock runs `check` (ms; CHECK_MS by default; a test's shorter one). */
  readonly checkEveryMs?: number;
}

/** How often a waiter runs its LockOptions.check (ms). */
export const CHECK_MS = 20_000;
/** The exit status of a run whose LockOptions.check gave up the wait. */
export const GAVE_UP = 3;

/** A waiter's state between polls (shared by the synchronous and asynchronous waits). */
class Waiter {
  readonly dir: string;
  readonly file: string;
  mine: Ticket;
  /** The command it runs when its turn comes: the one queued, or a re-point's (repointTicket). */
  command: readonly string[];
  readonly history: readonly Past[];
  readonly lock: string;
  readonly opts: LockOptions;
  private lastBeat: number;
  private announced = false;
  private finished = false;
  /** The job keys it waited for when it arrived (Past.ahead). */
  private aheadAtArrival: string[] | undefined;
  constructor(lock: string, command: readonly string[], opts: LockOptions) {
    this.lock = lock;
    this.opts = opts;
    this.command = command;
    this.dir = queueDir(lock);
    mkdirSync(this.dir, { recursive: true });
    const arrival = Date.now();
    this.history = readHistory(lock);
    const workers = opts.kind === "single" && opts.workers !== undefined && opts.workers > 1 ? { workers: Math.floor(opts.workers) } : {};
    const base = { pid: process.pid, boot: bootId(), kind: opts.kind, worktree: basename(ROOT), command: command.join(" "), argv: [...command], arrival, label: opts.label ?? jobLabel(command), ...(opts.exclusive ? { exclusive: true as const } : {}), ...workers, ...(opts.expected !== undefined ? { expected: opts.expected, ...(opts.declared ? { declared: true as const } : {}) } : {}), ...(opts.answers !== undefined ? { answers: opts.answers } : {}) };
    this.mine = { ...base, expected: expectedMs(this.history, base) };
    this.file = join(this.dir, `${arrival}-${process.pid}.json`);
    writeFileSync(this.file, JSON.stringify(this.mine));
    this.lastBeat = arrival;
  }

  /** One poll: true when it's this ticket's turn (marked the holder), else a heartbeat line when one is due. */
  poll(): boolean {
    const say = this.opts.say ?? ((l: string) => process.stderr.write(l + "\n"));
    // A re-point (repointTicket, round 42): the command it will run replaced, its arrival (its place) kept. Read
    // before the turn is checked, so the run takes either the old command or the new one whole.
    const repoint = takeRepoint(this.file);
    if (repoint) {
      this.command = repoint;
      this.mine = { ...this.mine, command: repoint.join(" "), argv: [...repoint] };
      writeFileSync(this.file, JSON.stringify(this.mine));
      say(`${this.opts.who}: re-pointed while waiting, its place in the queue kept: ${repoint.join(" ")}`);
    }
    const order = queueOrder(liveTickets(this.dir).map((x) => x.ticket));
    if (!order.some((t) => same(t, this.mine))) writeFileSync(this.file, JSON.stringify(this.mine)); // pruned by mistake (a clock or boot oddity): back in
    const now = Date.now();
    this.aheadAtArrival ??= waitingFor(order, this.mine).map(keyOf);
    if (mayGo(order, this.mine, now)) {
      const slot = this.opts.kind === "short" ? claimSlot(order, this.mine) : undefined;
      this.slot = slot;
      this.held = { ...this.mine, claimed: now, ...(slot !== undefined ? { slot } : {}) };
      writeFileSync(this.file, JSON.stringify(this.held));
      if (this.announced) say(`${this.opts.who}: the test lock's turn came after ${minutes(now - this.mine.arrival)}`);
      return true;
    }
    if (!this.announced || now - this.lastBeat >= HEARTBEAT_MS) {
      const ahead = waitingFor(order, this.mine);
      const holder = order[0];
      const held = holder?.claimed !== undefined ? `held by ${describeTicket(holder)} for ${minutes(now - holder.claimed)}` : holder ? `next: ${describeTicket(holder)}` : "held";
      const list = ahead.map((t) => `${t.label ?? jobLabel(t.command.split(" "))} ~${minutes(expectedMs(this.history, t))}`).join(", ");
      const wait = estimateWait(order, this.mine, this.history, now);
      say(
        `${this.opts.who}: waiting ${minutes(now - this.mine.arrival)} for the test lock (${this.opts.kind}); ${held}; ${ahead.length} ahead of this one${list ? ` (${list})` : ""}, ` +
          `estimated ~${minutes(wait)} more${overdueNote(order, this.mine, this.history, now)} (node scripts/with-lock.ts --status; EFSIM_NO_TEST_LOCK=1 skips the lock)`,
      );
      if (!this.announced) say(limitAdvice(this.opts.who, wait, expectedMs(this.history, this.mine)));
      this.announced = true;
      this.lastBeat = now;
    }
    return false;
  }

  /** The side-lane slot it claimed (claimSlot): 2 beside an overrunning short job. */
  slot: 2 | undefined;
  /** The ticket as written once claimed (its claim, slot, start and progress), rewritten by markRunning and setProgress. */
  private held: Ticket | undefined;

  /**
   * After the claim, for a premerge, test suite or exclusive job: waits until no short job runs in the side lane
   * (sideLaneHolders), a line when it must and once a minute naming the holder (round 66, the round-65-test-time report
   * point 2); the flock chain then takes the side lane at once.
   */
  async awaitSideLane(): Promise<void> {
    const say = this.opts.say ?? ((l: string) => process.stderr.write(l + "\n"));
    let last = 0;
    for (;;) {
      const order = queueOrder(liveTickets(this.dir).map((x) => x.ticket));
      const holders = sideLaneHolders(order, this.held ?? this.mine);
      if (!holders.length) return;
      const now = Date.now();
      if (now - last >= HEARTBEAT_MS) {
        last = now;
        say(`${this.opts.who}: claimed the main lane; not running yet: waiting for the side lane: ${holders.map((h) => `${describeTicket(h)} running ${minutes(now - (h.claimed as number))}${overdueMs(h, this.history, now) >= 60_000 ? `, overdue by ${minutes(overdueMs(h, this.history, now))}` : ""}`).join("; ")}`);
      }
      await sleepAsync(POLL_MS);
    }
  }

  /** Marks the run started (Ticket.running) and returns when: the history's run time counts from it. */
  markRunning(): number {
    const running = Date.now();
    this.held = { ...(this.held ?? this.mine), running };
    writeFileSync(this.file, JSON.stringify(this.held));
    return running;
  }

  /** A running job's progress for `--status` (Ticket.progress). */
  setProgress(progress: string): void {
    if (!this.held || this.finished) return;
    this.held = { ...this.held, progress };
    writeFileSync(this.file, JSON.stringify(this.held));
  }

  /** The flock chain for this ticket's lane: short jobs their side-lane slot's; single-threaded jobs the main lane's, shared; premerge, test suites and exclusive jobs all three. */
  chain(command: readonly string[]): string[] {
    return lockChain(this.lock, this.opts.kind, this.opts.exclusive === true, this.slot, command);
  }

  /** Records the run's duration (from its start: markRunning's time) and removes the ticket. */
  finish(claimed: number | undefined): void {
    if (this.finished) return; // a signal's cleanup after a release, or the other way round: one history line
    this.finished = true;
    rmSync(this.file, { force: true });
    rmSync(repointFile(this.file), { force: true });
    if (claimed === undefined) return;
    try {
      const past: Past = { key: keyOf(this.mine), ms: Date.now() - claimed, waited: claimed - this.mine.arrival, at: claimed, worktree: this.mine.worktree, ahead: this.aheadAtArrival ?? [] };
      appendFileSync(historyFile(this.lock), JSON.stringify(past) + "\n");
    } catch {
      // the history is only for estimates
    }
  }
}

/** A ticket's flock chain (Waiter.chain): a short job its slot's side-lane flock; a premerge, test suite or exclusive job both slots' and the main lane's. */
export function lockChain(lock: string, kind: LockKind, exclusive: boolean, slot: 2 | undefined, command: readonly string[]): string[] {
  if (kind === "short") return ["flock", slot === 2 ? shortLock2(lock) : shortLock(lock), ...command];
  if (kind === "single") return ["flock", "--shared", lock, ...command];
  if (kind === "job" && !exclusive) return ["flock", lock, ...command];
  return ["flock", shortLock(lock), "flock", shortLock2(lock), "flock", lock, ...command];
}

const SIGNALS = { SIGINT: 2, SIGTERM: 15, SIGHUP: 1 } as const;

/**
 * Runs a command under the lock: waits for its turn in the queue (with heartbeat lines through `say`, stderr by
 * default), then runs it under its lane's flock(s) with EFSIM_TEST_LOCK_HELD=1; without a lock to take, just the
 * command. Returns the exit status (1 when it failed to start). Asynchronous, so a signal (a `timeout`, Ctrl-C, the
 * Bash tool stopping a background job) is handled: the ticket is released, the command (if running) gets the same signal, `EFSIM-DONE <done> killed` is
 * printed on stdout (`doneTo` "stderr": there) when `done` names the job, and the process exits with 128 + the
 * signal's number.
 */
export async function runLockedAsync(command: readonly string[], opts: LockOptions & { readonly done?: string; readonly doneTo?: "stdout" | "stderr" }): Promise<number> {
  const lock = testLockFile();
  const env = { ...(opts.env ?? process.env), EFSIM_TEST_LOCK_HELD: "1" };
  const w = lock ? new Waiter(lock, command, opts) : undefined;
  let child: ChildProcess | undefined;
  let claimed: number | undefined;
  const onSignal = (sig: keyof typeof SIGNALS) => {
    w?.finish(claimed);
    if (child && child.exitCode === null) child.kill(sig);
    const queued = claimed === undefined && w !== undefined;
    const where = queued ? ` (in the queue after ${minutes(Date.now() - w.mine.arrival)}: nothing ran; the background limit counts the wait)` : "";
    if (opts.done) (opts.doneTo === "stderr" ? process.stderr : process.stdout).write(`EFSIM-DONE ${opts.done} killed${where}\n`);
    process.stderr.write(`${opts.who}: killed by ${sig}${queued ? " while waiting for the test lock" : ""}\n`);
    process.exit(128 + SIGNALS[sig]);
  };
  for (const sig of Object.keys(SIGNALS) as (keyof typeof SIGNALS)[]) process.on(sig, onSignal);
  try {
    let lastCheck = Date.now();
    if (w)
      while (!w.poll()) {
        if (opts.check && Date.now() - lastCheck >= (opts.checkEveryMs ?? CHECK_MS)) {
          lastCheck = Date.now();
          const why = opts.check();
          if (why !== null) {
            w.finish(undefined);
            process.stderr.write(`${opts.who}: gave up the wait after ${minutes(Date.now() - w.mine.arrival)}, nothing ran: ${why}\n`);
            return GAVE_UP;
          }
        }
        await sleepAsync(POLL_MS);
      }
    // A premerge, test suite or exclusive job waits for the side lane's running short job before it counts as running.
    if (w) await w.awaitSideLane();
    claimed = w ? w.markRunning() : Date.now();
    const [cmd, ...args] = (w ? w.chain(w.command) : [...command]) as [string, ...string[]];
    return await new Promise<number>((done) => {
      child = spawn(cmd, args, { cwd: opts.cwd ?? ROOT, stdio: "inherit", env });
      child.on("error", () => done(1));
      child.on("exit", (code) => done(code ?? 1));
    });
  } finally {
    for (const sig of Object.keys(SIGNALS) as (keyof typeof SIGNALS)[]) process.off(sig, onSignal);
    w?.finish(claimed);
  }
}

/**
 * A lock held across several commands (holdLock): commands started while it is held see EFSIM_TEST_LOCK_HELD=1 (set on
 * process.env until the release), so their own lock takers (premerge's `locked` steps) run at once.
 */
export interface LockHold {
  /** When the turn came (ms since the epoch), and how long the wait was. */
  readonly claimed: number;
  readonly waitedMs: number;
  /** Ends the hold: the flock holder stops, the ticket goes, the run (from its start) joins the history. */
  release(): Promise<void>;
  /** The job's progress for `--status` (Ticket.progress: bench's `[A 1/2]`). */
  progress(text: string): void;
}

/** The process that holds a lane's flocks for a LockHold: says "held" once it runs (the flocks taken), ends when its stdin closes (the release, or its parent's death). */
const HOLDER = "process.stdout.write('held\\n');process.stdin.on('data',()=>{});process.stdin.on('end',()=>process.exit(0));process.stdin.on('error',()=>process.exit(0));";

/**
 * Takes the lock for a stretch of several commands as ONE ticket (round 56, the round-55-laevatain, round-55-rule-driver
 * and round-55-typhoeus-team reports' point 1: premerge queued again before each suite, the default one, the timeout
 * re-run and the slow one, went to the back of the queue each time, and the Bash tool's 2 h limit, which counts every
 * wait, killed it in its second or third wait). Waits for the turn as runLockedAsync does (heartbeat, LockOptions.check:
 * a reason gives up the wait, `{ gaveUp }`), then holds the lane's flocks through a holder process (HOLDER) until
 * `release()`. `register` receives the cleanup a signal must run (doneJob's onKill): the ticket released, the holder
 * stopped. null when there is no lock to take (off, already held, no git or flock): run the commands as they are.
 */
export async function holdLock(description: readonly string[], opts: LockOptions & { readonly register?: (cleanup: () => void) => void }): Promise<LockHold | { readonly gaveUp: string } | null> {
  const lock = testLockFile();
  if (!lock) return null;
  const w = new Waiter(lock, description, opts);
  /** The holder process and the claim, once the turn came (the signal cleanup reads them). */
  const state: { holder?: ChildProcess; claimed?: number } = {};
  const say = opts.say ?? ((l: string) => process.stderr.write(l + "\n"));
  const stop = () => {
    if (state.holder && state.holder.exitCode === null) state.holder.kill("SIGTERM");
    if (state.claimed !== undefined) delete process.env.EFSIM_TEST_LOCK_HELD;
    else say(`${opts.who}: stopped while waiting for the test lock after ${minutes(Date.now() - w.mine.arrival)}: nothing ran under it (the background limit counts the wait)`);
    w.finish(state.claimed);
  };
  opts.register?.(stop);
  let lastCheck = Date.now();
  while (!w.poll()) {
    if (opts.check && Date.now() - lastCheck >= (opts.checkEveryMs ?? CHECK_MS)) {
      lastCheck = Date.now();
      const why = opts.check();
      if (why !== null) {
        w.finish(undefined);
        say(`${opts.who}: gave up the wait after ${minutes(Date.now() - w.mine.arrival)}, nothing ran: ${why}`);
        return { gaveUp: why };
      }
    }
    await sleepAsync(POLL_MS);
  }
  await w.awaitSideLane();
  const [cmd, ...args] = w.chain([process.execPath, "-e", HOLDER]) as [string, ...string[]];
  const child = spawn(cmd, args, { cwd: ROOT, stdio: ["pipe", "pipe", "inherit"] });
  state.holder = child;
  const held = await new Promise<boolean>((done) => {
    let out = "";
    child.stdout?.on("data", (d: Buffer) => {
      out += d.toString();
      if (out.includes("held")) done(true);
    });
    child.on("error", () => done(false));
    child.on("exit", () => done(false));
  });
  if (!held) {
    w.finish(undefined);
    throw new Error(`${opts.who}: the lock's holder process ended before it held the lock (${[cmd, ...args].slice(0, 6).join(" ")} …)`);
  }
  const claimed = w.markRunning();
  state.claimed = claimed;
  process.env.EFSIM_TEST_LOCK_HELD = "1";
  const waitedMs = claimed - w.mine.arrival;
  return {
    claimed,
    waitedMs,
    release: async () => {
      if (child.exitCode === null) {
        const ended = new Promise<void>((r) => child.once("exit", () => r()));
        child.stdin?.end();
        await Promise.race([ended, sleepAsync(5000)]);
        if (child.exitCode === null) child.kill("SIGTERM");
      }
      delete process.env.EFSIM_TEST_LOCK_HELD;
      w.finish(claimed);
    },
    progress: (text) => w.setProgress(text),
  };
}

/** The environment for a command run under the lock: nested lock takers inside it don't wait for it. */
export function heldEnv(): NodeJS.ProcessEnv {
  return { ...process.env, EFSIM_TEST_LOCK_HELD: "1" };
}

// Usage: node scripts/testlock.ts --kind <kind> --who <name> [--done <job>] [--label <job name>] -- <command> [args…]
//   runs the command under the lock, printing nothing but the heartbeat (stderr) and, when killed with --done, the
//   killed marker (premerge runs its vitest steps so); --label names the job in the history (its estimates); by hand,
//   use scripts/with-lock.ts.
async function main(argv: string[]): Promise<number> {
  const sep = argv.indexOf("--");
  const opt = (name: string) => {
    const i = argv.indexOf(name);
    return i >= 0 && (sep < 0 || i < sep) ? argv[i + 1] : undefined;
  };
  const kind = (opt("--kind") ?? "job") as LockKind;
  const command = sep >= 0 ? argv.slice(sep + 1) : [];
  if (!LOCK_KINDS.includes(kind) || !command.length) {
    process.stderr.write("usage: node scripts/testlock.ts --kind premerge|tests|job|short|single --who <name> [--done <job>] -- <command> [args…]\n");
    return 2;
  }
  const done = opt("--done");
  const label = opt("--label");
  return runLockedAsync(command, { kind, who: opt("--who") ?? "testlock", cwd: process.cwd(), ...(done ? { done } : {}), ...(label ? { label } : {}) });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  void main(process.argv.slice(2)).then((c) => (process.exitCode = c));
}
