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
// Round 70 (the round-68-engine report point 1: a premerge 35 min into the queue, one place from the front, lost its
// place to a restart and queued again from the back): a ticket of an earlier boot leaves its place behind
// (keepPlace: `<queue>.pruned/`), and the first new ticket of the same worktree, kind and label queued within
// PLACE_KEPT_MS of the new boot takes its arrival, and so its place, saying so (claimPlace); `--status` lists the
// places not yet taken (keptPlaceLines), and `node scripts/runstate.ts --rerun` names them beside its lines.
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
//
// The queue's rules above, as pure functions of tickets and history (the order, the lanes, the play-forward, the
// estimates), are scripts/lockqueue.ts since round 68 (the round-66-lock report point 4: this file was 1050 lines);
// this file keeps the tickets on disk, the flocks, the waiting processes and the CLI, and re-exports lockqueue.ts's
// names for its importers.

import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { printHelp } from "./usage.ts";
import { LOCK_KINDS, type LockKind, OVERRUN_FACTOR, type Past, type Ticket, type TicketAnswers, describeTicket, estimateWait, expectedMs, historyReport, jobLabel, keyOf, mayGo, minutes, overdueMs, overdueNote, overrunning, queueOrder, runSchedule, same, sideLaneHolders, startedAt, waitingFor } from "./lockqueue.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const HEARTBEAT_MS = 60_000;
const POLL_MS = 1000;

const historyFile = (lock: string) => `${lock}.history.jsonl`;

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

/** This repository's lock history (the last 500 runs), [] without a lock file. */
export function lockHistory(): Past[] {
  if (process.env.EFSIM_TEST_LOCK_FILE) return readHistory(process.env.EFSIM_TEST_LOCK_FILE);
  const dir = gitCommonDir();
  return dir ? readHistory(join(dir, "efsim-tests.lock")) : [];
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
      // A restart's ticket (another boot) keeps its place for the run started again (round 70).
      if (t.boot !== bootId() && bootId()) keepPlace(dir, f, t);
      rmSync(file, { force: true });
      rmSync(repointFile(file), { force: true });
    }
  }
  return out;
}

/** The places a restart's tickets left (round 70, the round-68-engine report point 1): a directory beside the queue's. */
export const placesDir = (dir: string) => `${dir}.pruned`;
/** How long after the boot a pruned ticket's place can be taken (ms): a rerun merges main first, then queues. */
export const PLACE_KEPT_MS = 30 * 60_000;

/** A place a restart's ticket left: the ticket, and when it was pruned. */
export interface KeptPlace {
  readonly ticket: Ticket;
  readonly pruned: number;
}

/** When this boot began (ms since the epoch), from /proc/uptime; now where it can't be read. */
function bootStartMs(now = Date.now()): number {
  try {
    return now - 1000 * Number(readFileSync("/proc/uptime", "utf8").split(" ")[0]);
  } catch {
    return now;
  }
}

/** Keeps the place of a ticket an earlier boot left (its file's name, its ticket), for its run started again. */
export function keepPlace(dir: string, name: string, ticket: Ticket, now = Date.now()): void {
  try {
    mkdirSync(placesDir(dir), { recursive: true });
    writeFileSync(join(placesDir(dir), name), JSON.stringify({ ticket, pruned: now } satisfies KeptPlace));
  } catch {
    // a place lost: the run queues from the back, as before
  }
}

/** The places still to take (`bootStart`: this boot's start; past PLACE_KEPT_MS after it every place goes, removed). */
export function keptPlaces(dir: string, now = Date.now(), bootStart = bootStartMs(now)): { readonly file: string; readonly place: KeptPlace }[] {
  const pd = placesDir(dir);
  if (!existsSync(pd)) return [];
  const out: { file: string; place: KeptPlace }[] = [];
  for (const f of readdirSync(pd).filter((x) => x.endsWith(".json"))) {
    const file = join(pd, f);
    if (now - bootStart > PLACE_KEPT_MS) {
      rmSync(file, { force: true });
      continue;
    }
    try {
      out.push({ file, place: JSON.parse(readFileSync(file, "utf8")) as KeptPlace });
    } catch {
      // being written, or taken meanwhile
    }
  }
  return out.sort((a, b) => a.place.ticket.arrival - b.place.ticket.arrival);
}

/**
 * The arrival a new ticket takes over from a restart's ticket of the same worktree, kind and label (a premerge's of any
 * label: holdLabel names the suites it still runs), the earliest such
 * place), the place removed; undefined when there is none. Two claimants race by a rename: only the first takes it.
 */
export function claimPlace(dir: string, want: Pick<Ticket, "worktree" | "kind" | "label">, now = Date.now(), bootStart = bootStartMs(now)): number | undefined {
  for (const { file, place } of keptPlaces(dir, now, bootStart)) {
    const t = place.ticket;
    // A premerge by its kind alone: its label names the suites it still runs (premerge.ts holdLabel), one at a time per worktree.
    if (t.worktree !== want.worktree || t.kind !== want.kind || (want.kind !== "premerge" && t.label !== want.label)) continue;
    const mine = `${file}.taken-${process.pid}`;
    try {
      renameSync(file, mine);
    } catch {
      continue; // another claimant took it
    }
    rmSync(mine, { force: true });
    return t.arrival;
  }
  return undefined;
}

/** `--status`'s lines for the places a restart left, not yet taken; none when there are none. */
export function keptPlaceLines(places: readonly KeptPlace[], now = Date.now(), bootStart = bootStartMs(now)): string[] {
  if (!places.length) return [];
  const left = minutes(Math.max(0, PLACE_KEPT_MS - (now - bootStart)));
  return [`Places a restart's tickets left (the first new ticket of the same worktree, kind and label takes its place, for ${left} more):`, ...places.map((p) => `  ${p.ticket.worktree}: ${p.ticket.kind} ${p.ticket.label ?? p.ticket.command}, queued ${minutes(now - p.ticket.arrival)} ago`)];
}

/** The places this worktree's restarted tickets left (runstate.ts --rerun names them), as keptPlaceLines' lines. */
export function ownKeptPlaces(now = Date.now()): string[] {
  const lock = testLockFile();
  if (!lock) return [];
  const mine = keptPlaces(queueDir(lock), now).map((x) => x.place).filter((p) => p.ticket.worktree === basename(ROOT));
  return keptPlaceLines(mine, now);
}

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
  const places = keptPlaceLines(keptPlaces(queueDir(lock), now).map((x) => x.place), now);
  return [`${head}; ${order.length} ticket(s), in the order they are expected to start`, ...statusLines(order, history, now), ...places, ...queueTotalLines(order, queueEstimate("short", "measure.ts", now), basename(ROOT))].join("\n");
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
    const now = Date.now();
    const label = opts.label ?? jobLabel(command);
    // The place a restart's ticket of this worktree's same job left (round 70): its arrival taken over.
    const kept = claimPlace(this.dir, { worktree: basename(ROOT), kind: opts.kind, label }, now);
    const arrival = kept ?? now;
    if (kept !== undefined) (opts.say ?? ((l: string) => process.stderr.write(l + "\n")))(`${opts.who}: takes the place of the ticket a restart pruned, queued ${minutes(now - kept)} ago`);
    this.history = readHistory(lock);
    const workers = opts.kind === "single" && opts.workers !== undefined && opts.workers > 1 ? { workers: Math.floor(opts.workers) } : {};
    const base = { pid: process.pid, boot: bootId(), kind: opts.kind, worktree: basename(ROOT), command: command.join(" "), argv: [...command], arrival, label, ...(opts.exclusive ? { exclusive: true as const } : {}), ...workers, ...(opts.expected !== undefined ? { expected: opts.expected, ...(opts.declared ? { declared: true as const } : {}) } : {}), ...(opts.answers !== undefined ? { answers: opts.answers } : {}) };
    this.mine = { ...base, expected: expectedMs(this.history, base) };
    this.file = join(this.dir, `${arrival}-${process.pid}.json`);
    writeFileSync(this.file, JSON.stringify(this.mine));
    this.lastBeat = now;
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

// Moved by scripts/split-module.ts --reexport: importers still import these from here (drop after the merge).
export { LOCK_KINDS, SINGLE_SLOTS, PRIORITY_MS, weightOf, OVERRUN_FACTOR, OVERRUN_MIN_MS, overrunning, QUICK_MS, QUICK_HEAD_START, FAIR_MS, queueOrder, mayGo, sideLaneHolders, startedAt, waitingFor, runSchedule, jobLabel, historyReport, waitOverlaps, expectedMs, recordedMs, shellLabel, commandMs, SIDE_SINGLE_MS, singleLane, estimateWait, describeTicket, overdueMs, overdueNote, measuredCommits } from "./lockqueue.ts";
export type { LockKind, Ticket, TicketAnswers, Past } from "./lockqueue.ts";
