// The test lock's queue as a model (round 68, the round-66-lock report point 4: scripts/testlock.ts was 1050 lines, the
// Read tool cut it, and three points needed both its halves): the tickets and their kinds, the order (queueOrder,
// fairRank, the head starts), who may go now and who waits for whom (mayGo, waitingFor, the side lane's holders),
// the play-forward of the queue (runSchedule, estimateWait), the history's job keys and estimates (jobLabel, keyOf,
// expectedMs, recordedMs, commandMs, singleLane, soonerLane, jobLane), the history report and the overlaps of waits, and the words a
// ticket is described in. Pure functions of tickets, history and the clock: no file, flock or process is touched here
// (tests/testlock.test.ts calls them directly). scripts/testlock.ts keeps the side effects: the ticket files and their
// liveness, the flocks, the waiting process (Waiter), runLockedAsync and holdLock, and the CLI; it re-exports these
// names for its importers (split-module.ts --reexport, so another agent's importers stayed as they were: after the
// round's merge a plain split of the same names rewrites them to import from here).
//
// Usage: a module (scripts/testlock.ts); no entry point.

import { availableParallelism } from "node:os";
import { basename } from "node:path";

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

/**
 * The SINGLE_SLOTS a single-threaded job takes: its workers, one at least, every slot at most; a short job of several
 * workers (singleLane, round 72) weighs its workers the same way beside a running single-threaded job (coresCover).
 */
export const weightOf = (t: Pick<Ticket, "workers">): number => Math.min(SINGLE_SLOTS, Math.max(1, Math.floor(t.workers ?? 1)));

/** A short job past its expected time lets another start beside it, but not before this (ms): a two-minute measure may take six. */
export const OVERRUN_MIN_MS = 6 * 60_000;

/**
 * Whether a running short job has run past its expected time, so nobody knows when it ends and another short job may
 * start beside it. Replayed on 72 h of the history, that is 1520 min of waits less than at 3 times the expected time,
 * for 130 min more with two short jobs at once (round 110).
 */
export function overrunning(t: Ticket, now: number): boolean {
  if (t.kind !== "short" || t.claimed === undefined) return false;
  return now - t.claimed > Math.max(t.expected ?? DEFAULT_MS.short, OVERRUN_MIN_MS);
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

export const same = (a: Ticket, b: Ticket) => a.pid === b.pid && a.arrival === b.arrival;
/** Whether a ticket runs in the main lane (everything but short jobs). */
const mainLane = (t: Ticket) => t.kind !== "short";
/** The single-threaded jobs running (claimed) in a queue. */
const singlesRunning = (order: readonly Ticket[]) => order.filter((t) => t.kind === "single" && t.claimed !== undefined).length;
/**
 * Whether a short job may run beside a ticket that holds (or is about to take) the main lane: beside a long,
 * non-exclusive job, or a single-threaded one while at most one runs.
 */
const shortMayJoin = (t: Ticket, order: readonly Ticket[] = [], short?: Ticket) => (t.kind === "job" && !t.exclusive) || (t.kind === "single" && singlesRunning(order) <= 1 && coresCover(order, short));

/**
 * Whether the cores (SINGLE_SLOTS + 1) cover a short job of several workers beside the running single-threaded jobs
 * (round 72, the round-71-player-model report point 2 and the round-71-rossi-combo-ultimate report point 1: a short job
 * may now have several workers, singleLane); a one-thread short job always fits, as before.
 */
function coresCover(order: readonly Ticket[], short: Ticket | undefined): boolean {
  if (short === undefined || weightOf(short) <= 1) return true;
  const running = order.filter((t) => t.kind === "single" && t.claimed !== undefined).reduce((s, t) => s + weightOf(t), 0);
  return running + weightOf(short) <= SINGLE_SLOTS + 1;
}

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
  if (order.some((t) => mainLane(t) && t.claimed !== undefined && !shortMayJoin(t, order, mine))) return false;
  const head = order.find(mainLane);
  if (head === undefined || shortMayJoin(head, order, mine)) return true;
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
  if (head && shortMayJoin(head, order, mine) && !order.some((t) => mainLane(t) && t.claimed !== undefined && !shortMayJoin(t, order, mine))) return ahead.filter((t) => !mainLane(t));
  return [...ahead.filter((t) => !mainLane(t)), ...ahead.filter((t) => mainLane(t) && !shortMayJoin(t, order, mine))];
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
 * A command's job name for the duration history: `efsim <command>` for the CLI (`efsim slot --with` apart), else the script's or program's name;
 * vitest by what it runs (round 25: premerge's two steps, ~10 and ~5 min, shared one "vitest" median, so every
 * estimate behind a premerge was off by minutes): `vitest logs` (vitest.logs.config.ts), `vitest related`, `vitest
 * files` (named test files: a re-run, the knock-on tests), else `vitest`.
 */
export function jobLabel(command: readonly string[]): string {
  const words = command.filter((w) => !w.startsWith("-") && !["node", "npx", "npm", "run", "exec", "flock"].includes(basename(w)));
  const cli = words.findIndex((w) => /packages\/cli\/src\/main\.ts$/.test(w) || w === "efsim");
  // A slot asked of the few a --with names takes minutes, of the whole roster over an hour.
  if (cli >= 0) return `efsim ${words[cli + 1] ?? ""}${words[cli + 1] === "slot" && command.some((w) => /^--with(=|$)/.test(w)) ? " --with" : ""}`.trim();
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
  /**
   * What the queue knew of it when it was queued (round 73, the round-72-lock-queue report point 1: replayArrivals had
   * to guess both): its estimate (Ticket.expected, ms; every line written since), whether that was declared
   * (Ticket.declared: --expect), and its threads where declared (Ticket.workers, more than one).
   */
  readonly expected?: number;
  readonly declared?: true;
  readonly workers?: number;
}

/** A ticket's history line: its key, run, wait and what the queue knew of it when queued (Past). */
export function pastOf(t: Ticket, claimed: number, now: number, ahead: readonly string[]): Past {
  return { key: keyOf(t), ms: now - claimed, waited: claimed - t.arrival, at: claimed, worktree: t.worktree, ahead, ...(t.expected !== undefined ? { expected: Math.round(t.expected) } : {}), ...(t.declared ? { declared: true as const } : {}), ...(t.workers !== undefined && t.workers > 1 ? { workers: t.workers } : {}) };
}
export const keyOf = (t: Pick<Ticket, "kind" | "label" | "command">) => `${t.kind}:${t.label ?? jobLabel(t.command.split(" "))}`;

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

/** One run of the history as replayArrivals played it: its kind there and the wait the queue's rules give it (ms). */
export interface ReplayedRun {
  readonly past: Past;
  readonly kind: LockKind;
  readonly waited: number;
}

/**
 * The history's runs played again through the queue's rules (queueOrder, mayGo; round 72, the round-71-player-model
 * report point 2: a lane rule's effect on the waits, measured before it is lived with): each timed run arrives when
 * it did (at − waited), as `kindOf` says at its arrival (`sooner`: the lane soonerLane gives it in the queue as it then
 * stands), runs its recorded time, and is estimated as the queue estimated it (Past.expected;
 * a line before round 73 keeps none: the median of its key's last five runs in `history` before it, else its kind's
 * default: the overrun rule and the quick short jobs read it); a premerge, test suite or exclusive job claimed while a
 * short job runs starts at that job's end. A ticket takes its recorded threads (Past.workers; one where none is
 * recorded, every line before round 73). A run the queue never lets go is left out. It is no
 * faithful copy of the waits (the tickets of older scripts, a run started outside the lock): played the same way on
 * both sides of a what-if, the difference is the rule's.
 */
export function replayArrivals(runs: readonly Past[], kindOf: (p: Past, sooner: () => LockKind) => LockKind, history: readonly Past[] = runs): ReplayedRun[] {
  const timed = runs.filter((p) => p.at !== undefined && p.waited !== undefined);
  const pastOf = new Map<number, Past>();
  const waiting = timed
    .map((p, i): Ticket => {
      pastOf.set(i + 1, p);
      const label = p.key.slice(p.key.indexOf(":") + 1);
      const arrival = (p.at as number) - (p.waited as number);
      const kind = kindOfKey(p.key) as LockKind;
      const expected = p.expected ?? (median(history.filter((o) => o.key === p.key && o.at !== undefined && o.at < arrival).slice(-5).map((o) => o.ms)) || DEFAULT_MS[kind]);
      return { pid: i + 1, boot: "replay", kind, worktree: p.worktree ?? "?", command: label, label, arrival, expected, declared: true, ...(p.workers !== undefined && p.workers > 1 ? { workers: p.workers } : {}) };
    })
    .sort((a, b) => a.arrival - b.arrival || a.pid - b.pid);
  const out: ReplayedRun[] = [];
  const ends = new Map<number, number>();
  let present: Ticket[] = [];
  let clock = waiting[0]?.arrival ?? 0;
  for (let guard = 0; guard < 10 * timed.length + 10 && (waiting.length || present.length); guard++) {
    present = present.filter((t) => t.claimed === undefined || (ends.get(t.pid) as number) > clock);
    while (waiting.length && (waiting[0] as Ticket).arrival <= clock) {
      const t = waiting.shift() as Ticket;
      const queue = present;
      present = [...queue, { ...t, kind: kindOf(pastOf.get(t.pid) as Past, () => soonerLane(queue, t, [], clock).kind) }];
    }
    for (let started = true; started; ) {
      started = false;
      const q = queueOrder(present);
      for (const t of q) {
        if (t.claimed !== undefined || !mayGo(q, t, clock)) continue;
        const shortEnds = takesSideLane(t) ? present.filter((x) => x.kind === "short" && x.claimed !== undefined).map((x) => ends.get(x.pid) as number) : [];
        const start = Math.max(clock, ...shortEnds);
        present = present.map((x) => (x === t ? { ...t, claimed: clock, running: start } : x));
        ends.set(t.pid, start + (pastOf.get(t.pid) as Past).ms);
        out.push({ past: pastOf.get(t.pid) as Past, kind: t.kind, waited: start - t.arrival });
        started = true;
        break;
      }
    }
    const next = Math.min(waiting[0]?.arrival ?? Infinity, ...present.filter((t) => t.claimed !== undefined).map((t) => ends.get(t.pid) as number));
    if (next === Infinity) break;
    clock = Math.max(clock, next);
  }
  return out;
}

/** The short jobs the lock's own scripts queue, by their labels (measure, identity, smoke, team-ab, premerge, the suites): they stay in the side lane. */
const OWN_SHORT = /^(measure\.ts|identity|smoke|team-ab|suites|vitest)/;

/**
 * A what-if over the lock's history (with-lock `--history [h] --what-if`; round 72): the last `hours`' runs played by
 * replayArrivals twice, with each one-thread job under SIDE_SINGLE_MS in the side lane, and in the lane that starts it
 * sooner (soonerLane, the rule since round 133); every other run as it was queued. Per waiter kind: the runs, and the
 * waits' sum, median and longest on each side (the longest shows a job a rule would starve).
 */
export function whatIfSideLane(history: readonly Past[], now = Date.now(), hours = 24): string[] {
  const since = now - hours * 3600_000;
  const recent = history.filter((p) => p.at !== undefined && p.waited !== undefined && (p.at as number) - (p.waited as number) >= since);
  const queued = (p: Past) => kindOfKey(p.key) as LockKind;
  const either = (p: Past) => (queued(p) === "single" || (queued(p) === "short" && !OWN_SHORT.test(p.key.slice("short:".length)))) && (p.workers ?? 1) === 1 && (p.expected ?? p.ms) < SIDE_SINGLE_MS;
  const before = replayArrivals(recent, (p) => (either(p) ? "short" : queued(p)), history);
  const after = replayArrivals(recent, (p, sooner) => (either(p) ? sooner() : queued(p)), history);
  const moved = after.filter((r) => either(r.past) && r.kind === "single").length;
  const out = [`what-if over the last ${hours} h (${recent.length} timed run(s)): the queue's rules played on the history's arrivals and run times, each one-thread job under ${minutes(SIDE_SINGLE_MS)} (${recent.filter(either).length} run(s)) in the side lane → in the lane that starts it sooner (${moved} in the main lane)`];
  const groups: [string, (p: Past) => boolean][] = [...LOCK_KINDS.map((k): [string, (p: Past) => boolean] => [k, (p) => queued(p) === k && !either(p)]), ["of either lane", either], ["all", () => true]];
  out.push(`  ${"waiter".padEnd(16)}  runs  ${"waits' sum".padStart(20)}  ${"median".padStart(16)}  longest`);
  for (const [name, of] of groups) {
    const a = before.filter((r) => of(r.past)).map((r) => r.waited);
    const b = after.filter((r) => of(r.past)).map((r) => r.waited);
    if (!a.length && !b.length) continue;
    const both = (f: (xs: readonly number[]) => number) => `${minutes(f(a))} → ${minutes(f(b))}`;
    out.push(`  ${name.padEnd(16)}  ${String(Math.max(a.length, b.length)).padStart(4)}  ${both((xs) => xs.reduce((s, x) => s + x, 0)).padStart(20)}  ${both(median).padStart(16)}  ${both((xs) => Math.max(0, ...xs))}`);
  }
  const left = recent.length - after.length;
  if (left > 0) out.push(`  ${left} run(s) the replay never let go are left out`);
  return out;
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
 * The lane of a single-threaded job (with-lock `--kind single` or `--workers n`; round 62, the backlog-after-round-60
 * point 3, the lead's decision: round 57's dozen scoring tickets of a few minutes each spent most of their time behind
 * premerges and half-hour suites, since single jobs share only the main lane): one whose estimate is under
 * SIDE_SINGLE_MS runs as a short job, in the side lane beside a long job. Its estimate: the minutes it declares
 * (with-lock --expect), else the median of its label's recorded runs as a single, short or plain job; none (a first
 * run) keeps it a single job. Round 72 (the round-71-player-model report point 2 and the round-71-rossi-combo-ultimate
 * report point 1: a 6-min `gear --rules` on 3 workers waited 63 min and 2-min `efsim rules` runs 67 min, in the main
 * lane behind premerges): a job of several threads (--workers n > 1) goes there too, as a measure (a short job of
 * several workers) always has; beside a running single-threaded job only while the cores cover both (coresCover).
 */
export function singleLane(history: readonly Past[], label: string, workers: number | undefined, declared?: number): { readonly kind: "short" | "single"; readonly expected?: number; readonly why: string } {
  const recorded = recordedMs(history, `single:${label}`) ?? recordedMs(history, `short:${label}`) ?? recordedMs(history, `job:${label}`);
  const expected = declared ?? recorded;
  const min = (ms: number) => `${Math.max(1, Math.round(ms / 60_000))} min`;
  const threads = (workers ?? 1) > 1 ? ` of ${workers} threads` : "";
  if (expected === undefined) return { kind: "single", why: `no recorded run of ${label} and no --expect: a single job${threads} in the main lane` };
  const from = declared !== undefined ? "declared (--expect)" : `the median of ${label}'s recorded runs`;
  return expected < SIDE_SINGLE_MS ? { kind: "short", expected, why: `expected ~${min(expected)} (${from}), under ${min(SIDE_SINGLE_MS)}: a short job${threads} in the side lane, beside a long job` } : { kind: "single", expected, why: `expected ~${min(expected)} (${from}): a single job${threads} in the main lane` };
}

/**
 * The lane that starts a one-thread job of a few minutes sooner, in a queue as it stands: `short`, or `single` where the
 * main lane has a slot before the side lane's turn comes, with the wait in each (round 133, the round-125-slot report
 * point 3: two jobs waited 4 min with `--expect 15`, beside a running single job, and 13 and 21 min in the side lane
 * with `--expect 9`). A tie stays in the side lane, which leaves the main lane's slots to the longer ones. A job of several
 * threads isn't asked: in the main lane it takes the single jobs' slots, and the 804 runs of the 72 h to 2026-12-25 22:00
 * waited 7136 min with neither asked, 6053 with the
 * one-thread jobs, 6736 with both.
 */
export function soonerLane(order: readonly Ticket[], mine: Ticket, history: readonly Past[], now = Date.now()): { readonly kind: "short" | "single"; readonly short: number; readonly single: number } {
  const wait = (kind: LockKind) => {
    const t = { ...mine, kind };
    return estimateWait(queueOrder([...order, t]), t, history, now);
  };
  const [short, single] = [wait("short"), wait("single")];
  return { kind: single < short ? "single" : "short", short, single };
}

/**
 * The kind a job of n threads is queued as (with-lock `--kind single` or `--workers n`): singleLane's, and for a one-thread
 * job it would put in the side lane the lane that starts it sooner in the queue `order` (soonerLane), arriving at `arrival`
 * (a stopped ticket's place it will take, testlock.ts keptArrival, else now); `why` names the one lane it goes in.
 */
export function jobLane(
  job: { readonly label: string; readonly worktree: string; readonly workers?: number; readonly declared?: number; readonly arrival?: number },
  order: readonly Ticket[],
  history: readonly Past[],
  now = Date.now(),
): ReturnType<typeof singleLane> {
  const lane = singleLane(history, job.label, job.workers, job.declared);
  if (lane.kind === "single" || lane.expected === undefined || (job.workers ?? 1) > 1) return lane;
  const mine: Ticket = { pid: -1, boot: "", kind: "short", worktree: job.worktree, command: job.label, label: job.label, arrival: job.arrival ?? now, expected: lane.expected, declared: true };
  const sooner = soonerLane(order, mine, history, now);
  if (sooner.kind === "short") return lane;
  return { kind: "single", expected: lane.expected, why: `expected ~${minutes(lane.expected)}: a single job in the main lane, which starts it sooner (in ~${minutes(sooner.single)}, the side lane in ~${minutes(sooner.short)})` };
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

export const minutes = (ms: number) => `${Math.max(0, Math.round(ms / 60_000))} min`;

/** One line on a ticket for the others: "<worktree> (<kind>: <command>)". */
export function describeTicket(t: Ticket): string {
  const cmd = t.command.length > 70 ? `${t.command.slice(0, 67)}…` : t.command;
  const commits = measuredCommits(t.command);
  return `${t.worktree} (${t.kind}${(t.kind === "single" || t.kind === "short") && weightOf(t) > 1 ? ` ×${weightOf(t)} workers` : ""}${t.exclusive ? ", exclusive" : ""}: ${cmd}${commits ? `; ${commits}` : ""})`;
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
