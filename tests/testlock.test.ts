import { describe, expect, it } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { claimPlace, claimSlot, historyStatus, keptArrival, keptPlaceLines, keptPlaces, limitAdvice, liveTickets, lockChain, lockHistory, PLACE_KEPT_MS, queueTotalLines, statusLines, ticketEndsIn } from "../scripts/testlock.ts";
import { describeTicket, estimateWait, expectedMs, FAIR_MS, historyReport, jobLabel, jobLane, mayGo, measuredCommits, OVERRUN_MIN_MS, overdueMs, overdueNote, overrunning, pastOf, PRIORITY_MS, QUICK_HEAD_START, QUICK_MS, queueOrder, runSchedule, SIDE_SINGLE_MS, sideLaneHolders, SINGLE_SLOTS, replayArrivals, singleLane, soonerLane, startedAt, waitingFor, waitOverlaps, weightOf, whatIfSideLane, type LockKind, type Ticket } from "../scripts/lockqueue.ts";
import { coveringPeers } from "../scripts/measure-queue.ts";
import { bringBack, bringBackLines, copyState, namedPaths } from "../scripts/copy-outputs.ts";
import { batchWarning, commandFiles, copyIntoCopy, type FileFacts, jsonPaths, optionProblem, parseOptions, plainJobHint, redundantLines, ticketJob, treeNote } from "../scripts/with-lock.ts";

import { testTimeout } from "./helpers/timeout.ts";

const MIN = 60_000;
const ticket = (pid: number, kind: LockKind, arrival: number, claimed?: number, more: Partial<Ticket> = {}): Ticket => ({ pid, boot: "b", kind, worktree: `w${pid}`, command: "x", arrival, ...(claimed !== undefined ? { claimed } : {}), ...more });
const order = (ts: Ticket[]) => queueOrder(ts).map((t) => t.pid);

describe("the test lock's queue", () => {
  it("serves jobs of one kind in arrival order, the holder first", () => {
    expect(order([ticket(3, "job", 30 * MIN), ticket(1, "job", 10 * MIN), ticket(2, "job", 20 * MIN)])).toEqual([1, 2, 3]);
    expect(order([ticket(1, "job", 10 * MIN), ticket(2, "job", 20 * MIN, 25 * MIN)])).toEqual([2, 1]);
  });

  it("puts a premerge or test suite ahead of jobs that arrived shortly before it, never ahead of the holder", () => {
    expect(order([ticket(1, "job", 0, 1), ticket(2, "job", 1 * MIN), ticket(3, "job", 2 * MIN), ticket(4, "premerge", 5 * MIN)])).toEqual([1, 4, 2, 3]);
    expect(order([ticket(2, "job", 1 * MIN), ticket(4, "tests", 5 * MIN)])).toEqual([4, 2]);
  });

  it("lets a job that has waited longer than the head start go first (no starvation)", () => {
    expect(order([ticket(1, "job", 0), ticket(2, "premerge", PRIORITY_MS + MIN)])).toEqual([1, 2]);
    // A stream of premerges: the job is passed by those arriving within the head start only.
    expect(order([ticket(1, "job", 0), ticket(2, "premerge", 5 * MIN), ticket(3, "premerge", PRIORITY_MS + 5 * MIN)])).toEqual([2, 1, 3]);
  });
});

describe("fair shares between worktrees", () => {
  const of = (pid: number, kind: LockKind, arrival: number, worktree: string, claimed?: number) => ticket(pid, kind, arrival, claimed, { worktree });

  it("puts other worktrees' jobs between one worktree's batch of jobs", () => {
    // w1 queued three rule searches at once; w2's job arrived a minute later and goes second, not fourth.
    expect(order([of(1, "job", 0, "w1"), of(2, "job", 0, "w1"), of(3, "job", 0, "w1"), of(4, "job", 1 * MIN, "w2")])).toEqual([1, 4, 2, 3]);
    // The same for short jobs (measures).
    expect(order([of(1, "short", 0, "w1"), of(2, "short", 1 * MIN, "w1"), of(3, "short", 5 * MIN, "w2")])).toEqual([1, 3, 2]);
  });

  it("doesn't count the worktree's running job, and leaves premerges and test suites alone", () => {
    expect(order([of(1, "job", 0, "w1", 1), of(2, "job", 1 * MIN, "w1"), of(3, "job", 2 * MIN, "w2")])).toEqual([1, 2, 3]);
    expect(order([of(1, "premerge", 0, "w1"), of(2, "premerge", 1 * MIN, "w1"), of(3, "premerge", 2 * MIN, "w2")])).toEqual([1, 2, 3]);
  });

  it("still serves a worktree's later job once others' have waited less than the share", () => {
    expect(order([of(1, "job", 0, "w1"), of(2, "job", 0, "w1"), of(3, "job", FAIR_MS + MIN, "w2")])).toEqual([1, 2, 3]);
  });
});

describe("the background-limit advice", () => {
  it("names a limit with a margin, and warns when the estimate is over the 2 h maximum", () => {
    expect(limitAdvice("measure", 30 * MIN, 2 * MIN)).toContain("at least ~48 min");
    expect(limitAdvice("measure", 0, 2 * MIN)).toContain("at least ~10 min");
    expect(limitAdvice("rules", 100 * MIN, 30 * MIN)).toContain("may be killed in the queue");
  });
});

describe("the short lane", () => {
  const goes = (ts: Ticket[], pid: number) => mayGo(queueOrder(ts), ts.find((t) => t.pid === pid) as Ticket);

  it("runs a short job beside a long job, but not beside a premerge, a test suite, an exclusive job or another short job", () => {
    expect(goes([ticket(1, "job", 0, 1), ticket(2, "short", 5 * MIN)], 2)).toBe(true);
    expect(goes([ticket(1, "premerge", 0, 1), ticket(2, "short", 5 * MIN)], 2)).toBe(false);
    expect(goes([ticket(1, "tests", 0, 1), ticket(2, "short", 5 * MIN)], 2)).toBe(false);
    expect(goes([ticket(1, "job", 0, 1, { exclusive: true }), ticket(2, "short", 5 * MIN)], 2)).toBe(false);
    expect(goes([ticket(1, "job", 0, 1), ticket(3, "short", 1 * MIN, 2 * MIN), ticket(2, "short", 5 * MIN)], 2)).toBe(false);
    expect(goes([ticket(2, "short", 5 * MIN)], 2)).toBe(true);
  });

  // Round 33 (the round-35-several-targets report point 3): a short job past its expected time opens a second slot.
  it("lets a short job start beside an overrunning short job (with the time), never beside two", () => {
    const at = (ts: Ticket[], pid: number, now: number) => mayGo(queueOrder(ts), ts.find((t) => t.pid === pid) as Ticket, now);
    const probe = ticket(3, "short", 1 * MIN, 2 * MIN, { expected: 2 * MIN });
    expect(overrunning(probe, 7 * MIN)).toBe(false); // 5 min: under OVERRUN_MIN_MS
    expect(overrunning(probe, 2 * MIN + OVERRUN_MIN_MS + 1)).toBe(true);
    expect([12, 13].map((min) => overrunning({ ...probe, expected: 10 * MIN }, min * MIN))).toEqual([false, true]);
    const ts = [ticket(1, "job", 0, 1), probe, ticket(2, "short", 5 * MIN)];
    expect(at(ts, 2, 6 * MIN)).toBe(false);
    expect(at(ts, 2, 9 * MIN)).toBe(true);
    // Without the time (a caller that doesn't pass it): never beside another short job.
    expect(goes(ts, 2)).toBe(false);
    // The second slot: its own flock, and the slot of the one beside it decides.
    expect(claimSlot(queueOrder(ts), ts[2] as Ticket)).toBe(2);
    expect(claimSlot(queueOrder([{ ...probe, slot: 2 }, ts[2] as Ticket]), ts[2] as Ticket)).toBeUndefined();
    expect(lockChain("L", "short", false, 2, ["x"])).toEqual(["flock", "L.short2", "x"]);
    expect(lockChain("L", "premerge", false, undefined, ["x"])).toEqual(["flock", "L.short", "flock", "L.short2", "flock", "L", "x"]);
    // Two short jobs running: a third waits, overrun or not.
    const two = [ticket(1, "job", 0, 1), probe, ticket(4, "short", 3 * MIN, 9 * MIN, { slot: 2, expected: 1 }), ticket(2, "short", 5 * MIN)];
    expect(at(two, 2, 60 * MIN)).toBe(false);
    // Beside a premerge never.
    expect(at([ticket(1, "premerge", 0, 1), probe, ticket(2, "short", 5 * MIN)], 2, 60 * MIN)).toBe(false);
    // --status names it.
    expect(statusLines(queueOrder(ts), [], 9 * MIN).join("\n")).toContain("the next short job may start beside it");
  });

  it("keeps short jobs in their order, and the main lane ignores a running short job", () => {
    expect(goes([ticket(1, "job", 0, 1), ticket(2, "short", 5 * MIN), ticket(3, "short", 6 * MIN)], 3)).toBe(false);
    // A premerge heads the main lane while a short job runs: it goes on (and its flock chain waits for the short lane).
    expect(goes([ticket(3, "short", 1 * MIN, 2 * MIN), ticket(4, "premerge", 5 * MIN)], 4)).toBe(true);
    // A waiting premerge that heads the main lane (nothing holds it) keeps a short job out.
    expect(goes([ticket(4, "premerge", 5 * MIN), ticket(2, "short", 6 * MIN)], 2)).toBe(false);
  });

  it("estimates the wait from the job's earlier runs, else its kind's default", () => {
    const history = [1, 2, 3].map((m) => ({ key: "job:efsim rules", ms: m * 10 * MIN }));
    const long = ticket(1, "job", 0, 0, { label: "efsim rules" });
    expect(expectedMs(history, long)).toBe(20 * MIN);
    const order = queueOrder([long, ticket(2, "job", 1 * MIN, undefined, { label: "efsim gear" }), ticket(3, "job", 2 * MIN)]);
    const mine = order[2] as Ticket;
    expect(waitingFor(order, mine).map((t) => t.pid)).toEqual([1, 2]);
    expect(estimateWait(order, mine, history, 5 * MIN)).toBe(15 * MIN + 15 * MIN);
    expect(jobLabel(["node", "packages/cli/src/main.ts", "rules", "x.json"])).toBe("efsim rules");
    const slot = ["npm", "run", "-s", "efsim", "--", "slot", "x.json", "y.json", "--slot", "Si"];
    expect([slot, [...slot, "--with", "Liino"]].map(jobLabel)).toEqual(["efsim slot", "efsim slot --with"]);
    // Round 25: premerge's two steps apart, so each has its own estimate.
    expect(jobLabel(["npx", "vitest", "run", "--config", "vitest.logs.config.ts"])).toBe("vitest logs");
    expect(jobLabel(["npx", "vitest", "run", "--reporter=default"])).toBe("vitest");
    expect(jobLabel(["npx", "vitest", "related", "--run", "packages/logs/src/x.ts"])).toBe("vitest related");
    expect(jobLabel(["npx", "vitest", "run", "tests/a.test.ts"])).toBe("vitest files");
    expect(jobLabel(["/usr/bin/node", "/x/scripts/measure.ts", "--with", "a"])).toBe("measure.ts");
  });
});

// Round 28 (the hover report point 4; the history: half the day's waits short jobs behind short jobs).
describe("short jobs between premerge steps, quick jobs first", () => {
  const goes = (ts: Ticket[], pid: number) => mayGo(queueOrder(ts), ts.find((t) => t.pid === pid) as Ticket);

  it("lets a short job queued before a premerge's next step go first, and the step wait for it", () => {
    // The short job waited through step 1 (the premerge held then); step 2 arrives after it.
    const ts = [ticket(2, "short", 5 * MIN), ticket(4, "premerge", 12 * MIN)];
    expect(goes(ts, 2)).toBe(true);
    expect(goes(ts, 4)).toBe(false);
    expect(waitingFor(queueOrder(ts), ts[1] as Ticket).map((t) => t.pid)).toEqual([2]);
    // The same before a test suite (snapshots) and an exclusive job; never beside one that holds the lock.
    expect(goes([ticket(2, "short", 5 * MIN), ticket(4, "tests", 12 * MIN)], 2)).toBe(true);
    expect(goes([ticket(2, "short", 5 * MIN), ticket(4, "job", 6 * MIN, undefined, { exclusive: true })], 2)).toBe(true);
    expect(goes([ticket(4, "premerge", 12 * MIN, 13 * MIN), ticket(2, "short", 5 * MIN)], 2)).toBe(false);
    // A long job queued after it doesn't wait for it (it may run beside a short job anyway).
    expect(goes([ticket(2, "short", 5 * MIN), ticket(4, "job", 3 * MIN)], 4)).toBe(true);
  });

  it("puts a quick short job (by its expected time) ahead of longer short jobs, with aging", () => {
    const measure = (pid: number, arrival: number) => ticket(pid, "short", arrival, undefined, { expected: 8 * MIN });
    const teamAb = (pid: number, arrival: number) => ticket(pid, "short", arrival, undefined, { expected: 1 * MIN });
    expect(order([measure(1, 0), measure(2, 1 * MIN), teamAb(3, 5 * MIN)])).toEqual([3, 1, 2]);
    expect(order([measure(1, 0), teamAb(3, QUICK_HEAD_START + MIN)])).toEqual([1, 3]);
    expect(QUICK_MS).toBeLessThan(5 * MIN);
  });

  it("plays the queue forward: the side lane's jobs start between the main lane's", () => {
    const history = [
      { key: "premerge:vitest", ms: 7 * MIN },
      { key: "short:measure.ts", ms: 5 * MIN },
    ];
    const ts = [ticket(1, "premerge", 0, 0, { label: "vitest" }), ticket(2, "short", 1 * MIN, undefined, { label: "measure.ts" }), ticket(3, "premerge", 2 * MIN, undefined, { label: "vitest" })];
    const starts = runSchedule(queueOrder(ts), history, 0);
    expect([1, 2, 3].map((pid) => (starts.get(ts.find((t) => t.pid === pid) as Ticket) as number) / MIN)).toEqual([0, 7, 12]);
    expect(statusLines(queueOrder(ts), history, 0).map((l) => / pid (\d+)$/.exec(l)?.[1])).toEqual(["1", "2", "3"]);
  });
});

// Round 26 (the Kay-pickups report point 3): single-threaded jobs side by side, up to SINGLE_SLOTS.
describe("the single-threaded jobs", () => {
  const goes = (ts: Ticket[], pid: number) => mayGo(queueOrder(ts), ts.find((t) => t.pid === pid) as Ticket);

  it("run beside each other up to the slots, never beside a premerge, a test suite or a long job", () => {
    const running = Array.from({ length: SINGLE_SLOTS - 1 }, (_, i) => ticket(10 + i, "single", i * MIN, 30 * MIN));
    expect(goes([...running, ticket(2, "single", 40 * MIN)], 2)).toBe(true);
    expect(goes([...running, ticket(1, "single", 35 * MIN, 36 * MIN), ticket(2, "single", 40 * MIN)], 2)).toBe(false);
    expect(goes([ticket(1, "job", 0, 1), ticket(2, "single", 5 * MIN)], 2)).toBe(false);
    expect(goes([ticket(1, "premerge", 0, 1), ticket(2, "single", 5 * MIN)], 2)).toBe(false);
    // A premerge queued ahead (its head start) keeps them out; one behind a running single job waits for it.
    expect(goes([ticket(1, "single", 0, 1), ticket(3, "premerge", 2 * MIN), ticket(2, "single", 5 * MIN)], 2)).toBe(false);
    expect(goes([ticket(1, "single", 0, 1), ticket(3, "premerge", 2 * MIN)], 3)).toBe(false);
    expect(goes([ticket(1, "single", 0, 1), ticket(3, "job", 2 * MIN)], 3)).toBe(false);
  });

  it("let a short job join one of them, and only one start beside a running short job", () => {
    expect(goes([ticket(1, "single", 0, 1), ticket(2, "short", 5 * MIN)], 2)).toBe(true);
    if (SINGLE_SLOTS > 1) expect(goes([ticket(1, "single", 0, 1), ticket(3, "single", 1 * MIN, 2), ticket(2, "short", 5 * MIN)], 2)).toBe(false);
    expect(goes([ticket(2, "short", 0, 1), ticket(1, "single", 5 * MIN)], 1)).toBe(true);
    if (SINGLE_SLOTS > 1) expect(goes([ticket(2, "short", 0, 1), ticket(1, "single", 5 * MIN, 6 * MIN), ticket(3, "single", 7 * MIN)], 3)).toBe(false);
  });

  it("wait only for those ahead past their slots", () => {
    const ts = Array.from({ length: SINGLE_SLOTS + 1 }, (_, i) => ticket(i + 1, "single", i * MIN, i < SINGLE_SLOTS ? 30 * MIN + i : undefined));
    const order = queueOrder(ts);
    expect(waitingFor(order, order[SINGLE_SLOTS] as Ticket).map((t) => t.pid)).toEqual([1]);
  });

  // Round 62 (the backlog-after-round-60 point 3, the lead's decision): one of a few minutes goes in the side lane.
  it("run as a short job in the side lane when expected under 10 min (declared, else their recorded runs)", () => {
    const history = [{ key: "single:efsim rules", ms: 4 * MIN }, { key: "single:efsim rules", ms: 6 * MIN }, { key: "single:efsim rules", ms: 5 * MIN }, { key: "short:grid.ts", ms: 3 * MIN }, { key: "single:search.ts", ms: 30 * MIN }];
    expect(singleLane(history, "efsim rules", undefined)).toMatchObject({ kind: "short", expected: 5 * MIN });
    expect(singleLane(history, "grid.ts", 1).kind).toBe("short");
    expect(singleLane(history, "search.ts", undefined)).toMatchObject({ kind: "single", expected: 30 * MIN });
    expect(singleLane(history, "new.ts", undefined)).toMatchObject({ kind: "single", why: expect.stringMatching(/no recorded run/) });
    expect(singleLane(history, "new.ts", undefined, 2 * MIN).kind).toBe("short");
    expect(singleLane(history, "efsim rules", undefined, 15 * MIN).kind).toBe("single");
    expect(SIDE_SINGLE_MS).toBe(10 * MIN);
    expect(parseOptions(["--expect", "4", "node", "x.ts"]).expect).toBe(4 * MIN);
    expect(() => parseOptions(["--expect", "x", "node"])).toThrow(/--expect takes/);
  });
});

// Round 72 (the round-71-player-model report point 2 and the round-71-rossi-combo-ultimate report point 1): a job of
// several threads under 10 min goes in the side lane too, as a measure always has.
describe("a short job of several workers", () => {
  it("goes in the side lane when expected under 10 min, by --expect or its recorded runs as any kind", () => {
    const history = [{ key: "job:efsim rules", ms: 2 * MIN }, { key: "single:efsim gear-loop", ms: 19 * MIN }];
    expect(singleLane(history, "efsim rules", 3)).toMatchObject({ kind: "short", expected: 2 * MIN, why: expect.stringMatching(/short job of 3 threads in the side lane/) });
    expect(singleLane(history, "efsim gear", 3, 6 * MIN).kind).toBe("short");
    expect(singleLane(history, "efsim gear-loop", 3).kind).toBe("single");
    expect(singleLane(history, "new.ts", 3)).toMatchObject({ kind: "single", why: expect.stringMatching(/single job of 3 threads/) });
    expect(plainJobHint(history, "efsim rules")).toMatch(/--workers <n>/);
    expect(plainJobHint(history, "efsim gear-loop")).toBeNull();
  });

  it("joins a running single-threaded job only while the cores cover both, and says its workers", () => {
    const three = ticket(2, "short", 1 * MIN, undefined, { workers: 3 });
    const goes = (ts: Ticket[]) => mayGo(queueOrder(ts), ts.find((t) => t.pid === 2) as Ticket, 2 * MIN);
    expect(goes([ticket(1, "job", 0, 0), three])).toBe(true);
    expect(goes([ticket(1, "single", 0, 0), three])).toBe(weightOf(three) + 1 <= SINGLE_SLOTS + 1);
    if (SINGLE_SLOTS >= 3) expect(goes([ticket(1, "single", 0, 0, { workers: 3 }), three])).toBe(false);
    expect(goes([ticket(1, "single", 0, 0, { workers: 3 }), ticket(2, "short", 1 * MIN)])).toBe(true);
    expect(goes([ticket(1, "premerge", 0, 0), three])).toBe(false);
    if (SINGLE_SLOTS > 1) expect(describeTicket(three)).toMatch(/short ×\d workers/);
  });

  it("is measured on the history's arrivals: the replay plays both lanes and says what a rule would have changed", () => {
    // A premerge holds the main lane for 20 min; a 2-min rules job arrives a minute after it, then a test suite.
    const runs = [
      { key: "premerge:suites", ms: 20 * MIN, waited: 0, at: 0, worktree: "a" },
      { key: "job:efsim rules", ms: 2 * MIN, waited: 30 * MIN, at: 31 * MIN, worktree: "b" },
      { key: "tests:snapshots", ms: 5 * MIN, waited: 15 * MIN, at: 20 * MIN, worktree: "c" },
    ];
    const asQueued = replayArrivals(runs, (p) => p.key.split(":")[0] as LockKind);
    const waited = (rs: readonly { past: { key: string }; waited: number }[], key: string) => rs.find((r) => r.past.key === key)?.waited;
    expect(waited(asQueued, "premerge:suites")).toBe(0);
    // As a plain job it waits behind the premerge and the test suite that came after it (their head start).
    expect(waited(asQueued, "job:efsim rules")).toBe(24 * MIN);
    const moved = replayArrivals(runs, (p) => (p.key.startsWith("job:") ? "short" : (p.key.split(":")[0] as LockKind)));
    // As a short job it goes ahead of the later test suite, which waits its two minutes more.
    expect(waited(moved, "job:efsim rules")).toBe(19 * MIN);
    expect(waited(moved, "tests:snapshots")).toBe(17 * MIN);
  });

  // Round 73 (the round-72-lock-queue report point 1): the history keeps what the queue knew, so the replay estimates a
  // run as it was estimated.
  it("keeps each run's estimate, declaration and threads, which the replay reads", () => {
    const t = ticket(1, "short", 0, 2 * MIN, { expected: 5.4 * MIN + 0.4, declared: true, workers: 3, label: "efsim rules" });
    expect(pastOf(t, 2 * MIN, 7 * MIN, ["job:x"])).toEqual({ key: "short:efsim rules", ms: 5 * MIN, waited: 2 * MIN, at: 2 * MIN, worktree: "w1", ahead: ["job:x"], expected: 5.4 * MIN, declared: true, workers: 3 });
    expect(pastOf(ticket(2, "job", 0, 0, { expected: MIN }), 0, MIN, [])).toEqual({ key: "job:x", ms: MIN, waited: 0, at: 0, worktree: "w2", ahead: [], expected: MIN });
    // A short job runs 0–10 min; A (estimated 8 min) arrives at 1 min, B (5 min, run 1 min) at 2: by arrival, A first.
    const c = { key: "short:c", ms: 10 * MIN, waited: 0, at: 0, worktree: "c", expected: 10 * MIN };
    const a = { key: "short:a", ms: 5 * MIN, waited: 9 * MIN, at: 10 * MIN, worktree: "a", expected: 8 * MIN };
    const b = { key: "short:b", ms: MIN, waited: 13 * MIN, at: 15 * MIN, worktree: "b", expected: 5 * MIN };
    const waits = (rs: ReturnType<typeof replayArrivals>) => Object.fromEntries(rs.map((r) => [r.past.key, r.waited / MIN]));
    const kind = (p: { key: string }) => p.key.split(":")[0] as LockKind;
    expect(waits(replayArrivals([c, a, b], kind))).toEqual({ "short:c": 0, "short:a": 9, "short:b": 13 });
    // Without B's recorded estimate, its kind's default (2 min) makes it a quick short job, ahead of A.
    const { expected: _, ...guessedB } = b;
    expect(waits(replayArrivals([c, a, guessedB], kind))).toEqual({ "short:c": 0, "short:a": 10, "short:b": 8 });
  });
});

// Round 133 (the round-125-slot report point 3): --expect 9 sent two jobs one after the other through the side lane
// where --expect 15 had started them side by side in the main one.
describe("a one-thread job of a few minutes", () => {
  const quarter = { expected: 15 * MIN, declared: true as const };
  const five = { expected: 5 * MIN, declared: true as const };
  const mine = ticket(9, "short", 10 * MIN, undefined, five);
  const lane = (ts: Ticket[]) => soonerLane(ts, mine, [], 10 * MIN);

  it("takes the main lane's free slot when short jobs are ahead of it, the side lane otherwise", () => {
    const single = ticket(1, "single", 0, 0, quarter);
    const shorts = [ticket(2, "short", 6 * MIN, 9 * MIN, five), ticket(3, "short", 7 * MIN, undefined, five), ticket(4, "short", 8 * MIN, undefined, five)];
    // A single job runs 5 min more, a short one beside it, two more short ones wait: 14 min in the side lane, and the
    // main lane is free when the single job ends.
    expect(lane([single, ...shorts])).toEqual({ kind: "single", short: 14 * MIN, single: 5 * MIN });
    // Nothing in the side lane, or an empty queue: a tie, and the main lane's slots stay free.
    expect(lane([single])).toMatchObject({ kind: "short", short: 0 });
    expect(lane([])).toEqual({ kind: "short", short: 0, single: 0 });
    // Behind a plain job only the side lane goes on.
    expect(lane([ticket(1, "job", 0, 0, quarter), ticket(2, "job", 1 * MIN, undefined, quarter)]).kind).toBe("short");
  });

  it("is queued so by with-lock's rule: of one thread, at the place it takes", () => {
    const now = 40 * MIN;
    const declared = (n: number) => ({ expected: n * MIN, declared: true as const });
    const job = { label: "probe.ts", worktree: "w9", declared: 5 * MIN };
    const single = ticket(1, "single", 25 * MIN, 25 * MIN, declared(20));
    const waiting = [20, 21, 22].map((at, i) => ticket(3 + i, "short", at * MIN, undefined, declared(5)));
    // The main lane is free in 5 min; the side lane after the running short job (4 min) and the three waiting (15).
    const queue = queueOrder([single, ticket(2, "short", 19 * MIN, 35 * MIN, declared(9)), ...waiting]);
    const lane = jobLane(job, queue, [], now);
    expect(lane).toMatchObject({ kind: "single", expected: 5 * MIN });
    expect(lane.why).toMatch(/single job in the main lane, which starts it sooner \(in ~5 min, the side lane in ~19 min\)/);
    // Of three threads it stays in the side lane, and one of ten minutes in the main one.
    expect(jobLane({ ...job, workers: 3 }, queue, [], now)).toMatchObject({ kind: "short", why: expect.stringMatching(/short job of 3 threads in the side lane/) });
    expect(jobLane({ ...job, declared: 10 * MIN }, [], [], now).kind).toBe("single");
    expect(jobLane(job, [], [], now)).toMatchObject({ kind: "short", why: expect.not.stringMatching(/main lane/) });
    // Queued again at the place it left, ahead of the three: the side lane has it in 4 min.
    expect(jobLane({ ...job, arrival: 18 * MIN }, queue, [], now).kind).toBe("short");
  });

  it("is played both ways on the history: all in the side lane, and each in the lane that starts it sooner", () => {
    const run = (key: string, at: number, ms: number, more: object = {}) => ({ key, ms, waited: 0, at, worktree: key, expected: ms, ...more });
    // A single job until 11 min, a measure until 10, a smoke behind it until 18: a probe arriving at 3 min starts at 18
    // in the side lane, at 11 in the main one. The job of three threads and the lock's own short jobs aren't asked.
    const runs = [
      run("single:search.ts", 0, 11 * MIN),
      run("short:measure.ts", MIN, 9 * MIN),
      run("short:smoke", 2 * MIN, 8 * MIN),
      run("short:probe.ts", 3 * MIN, 6 * MIN),
      run("short:three.ts", 4 * MIN, 6 * MIN, { workers: 3 }),
    ];
    const played = replayArrivals(runs, (p, sooner) => (p.key === "short:probe.ts" ? sooner() : (p.key.split(":")[0] as LockKind)));
    expect(played.find((r) => r.past.key === "short:probe.ts")).toMatchObject({ kind: "single", waited: 8 * MIN });
    const lines = whatIfSideLane(runs, 60 * MIN, 1);
    expect(lines[0]).toMatch(/each one-thread job under 10 min \(1 run\(s\)\) .* \(1 in the main lane\)$/);
    expect(lines.find((l) => l.includes("of either lane"))).toMatch(/15 min → 8 min/);
  });
});

// Round 25: the history keeps each run's wait and what was ahead of it, so the queue's cost can be read back.
describe("the lock's history report", () => {
  it("lists each job's runs, waits and lock time, and what the waits were spent behind", () => {
    const now = 100 * 60 * MIN;
    const at = now - 60 * MIN;
    const history = [
      { key: "premerge:vitest", ms: 10 * MIN },
      { key: "premerge:vitest", ms: 10 * MIN, waited: 0, at, worktree: "a", ahead: [] },
      { key: "short:measure.ts", ms: 4 * MIN, waited: 30 * MIN, at, worktree: "b", ahead: ["premerge:vitest", "tests:snapshots"] },
      { key: "tests:snapshots", ms: 6 * MIN, waited: 10 * MIN, at, worktree: "c", ahead: ["premerge:vitest"] },
    ];
    const lines = historyReport(history, now, 24).join("\n");
    expect(lines).toMatch(/4 run\(s\).*3 with their wait/);
    expect(lines).toMatch(/premerge:vitest\s+2\s+10 min\s+0 min, 0 min\s+20 min/);
    expect(lines).toMatch(/short:measure\.ts\s+1\s+4 min\s+30 min, 30 min/);
    expect(lines).toContain("the waits (40 min in all) were spent behind: premerge:vitest 25 min, tests:snapshots 15 min");
    // Runs older than the window are left out.
    expect(historyReport(history, now + 48 * 60 * MIN, 24).join("\n")).toMatch(/1 run\(s\)/);
  });

  // Round 133: 72 h asked for were the 43 h of the 500 lines an estimate reads.
  it("reads every run of the hours asked for, more than an estimate's 500", () => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-history-"));
    const before = process.env.EFSIM_TEST_LOCK_FILE;
    process.env.EFSIM_TEST_LOCK_FILE = join(dir, "lock");
    try {
      const run = JSON.stringify({ key: "short:x.ts", ms: MIN, waited: 0, at: Date.now() - MIN, worktree: "a", ahead: [] });
      writeFileSync(join(dir, "lock.history.jsonl"), `${run}\n`.repeat(501));
      expect(historyStatus(1)).toMatch(/: 501 run\(s\)/);
      expect(lockHistory()).toHaveLength(500);
    } finally {
      if (before === undefined) delete process.env.EFSIM_TEST_LOCK_FILE;
      else process.env.EFSIM_TEST_LOCK_FILE = before;
      rmSync(dir, { recursive: true });
    }
  });

  // Round 29 (round 28's own report point 1): what ran while a job waited, from the run times, not the queue at arrival.
  it("splits each wait over the runs that held the lock meanwhile, by key and by kind", () => {
    const t0 = 1000 * MIN;
    const history = [
      // A short job waits 0–30: a premerge step runs 0–10, another 12–30 (it started after the short job arrived).
      { key: "short:measure.ts", ms: 5 * MIN, waited: 30 * MIN, at: t0 + 30 * MIN, ahead: ["short:team-ab.ts"] },
      { key: "premerge:vitest", ms: 10 * MIN, waited: 0, at: t0 },
      { key: "premerge:vitest logs", ms: 18 * MIN, waited: 0, at: t0 + 12 * MIN },
      // Beside the first step, 5–10, a single job.
      { key: "single:probe.ts", ms: 5 * MIN, waited: 0, at: t0 + 5 * MIN },
    ];
    const r = waitOverlaps(history, history);
    expect(r.byHolder.get("premerge:vitest")).toBe(7.5 * MIN);
    expect(r.byHolder.get("single:probe.ts")).toBe(2.5 * MIN);
    expect(r.byHolder.get("premerge:vitest logs")).toBe(18 * MIN);
    expect(r.byKind.get("short behind premerge")).toBe(25.5 * MIN);
    expect(r.idle).toBe(2 * MIN);
    const lines = historyReport(history, t0 + 60 * MIN, 24, { byKind: true }).join("\n");
    expect(lines).toContain("the waits (30 min in all) were spent behind: short:team-ab.ts 30 min");
    expect(lines).toMatch(/what ran during the waits[^\n]*: premerge:vitest logs 18 min, premerge:vitest 8 min, single:probe\.ts 3 min; nothing recorded running 2 min/);
    expect(lines).toMatch(/\n {4}short +26 min +3 min/);
  });
});

describe("with-lock's batch warning", () => {
  it("warns about shell scripts and self-locking scripts, not about plain commands", () => {
    expect(batchWarning(["bash", "scratch/runs.sh"])).toMatch(/shell script/);
    expect(batchWarning(["scratch/runs.sh"])).toMatch(/shell script/);
    expect(batchWarning(["node", "scripts/snapshots.ts"])).toMatch(/takes the test lock itself/);
    expect(batchWarning(["node", "scripts/premerge.ts"])).toMatch(/takes the test lock itself/);
    expect(batchWarning(["node", "packages/cli/src/main.ts", "rules", "x.json"])).toBe("");
    expect(batchWarning(["bash", "-c", "sleep 1"])).toBe("");
    expect(batchWarning(["bash", "-c", "a; b"])).toMatch(/inline batch/);
    expect(batchWarning(["node", "scripts/measure.ts"])).toMatch(/takes the test lock itself/);
  });
});

// Round 31 (the round-32-kay report point 4): --status ends with what a measure queued now waits, and this worktree's tickets.
describe("the queue as a whole", () => {
  it("says a measure's wait and run, and when this worktree queued several", () => {
    const ts = [ticket(1, "short", 0, 0, { worktree: "me" }), ticket(2, "short", 1, undefined, { worktree: "me" }), ticket(3, "premerge", 2, undefined, { worktree: "other" })];
    const [line] = queueTotalLines(ts, { waitMs: 12 * 60_000, runMs: 5 * 60_000 }, "me");
    expect(line).toContain("A measure queued now: waits ~12 min, then runs ~5 min.");
    expect(line).toContain("This worktree has 2 tickets queued");
    expect(queueTotalLines(ts, { waitMs: 0, runMs: 60_000 }, "other")[0]).not.toContain("This worktree");
    expect(queueTotalLines(ts, null, "me")).toEqual([]);
  });
});

// Round 36 (the round-38-stages report point 2): a measure ticket names its commits past the command's cut.
describe("a measure ticket's commits in --status", () => {
  it("names the measured code and its base, and nothing for another job", () => {
    const command = "node scripts/measure.ts --workers 3 --hits --several-targets --snapshot 09b52f9aa11 --base aedadec0123";
    expect(measuredCommits(command)).toBe("measures 09b52f9aa against aedadec01");
    expect(measuredCommits("node scripts/measure.ts --at 778220abcd --split commits")).toBe("measures 778220abc (--split commits)");
    expect(measuredCommits("npx vitest run")).toBeNull();
    const t: Ticket = { pid: 1, boot: "b", kind: "job", worktree: "agent-x", command, arrival: 0 };
    expect(describeTicket(t)).toMatch(/…; measures 09b52f9aa against aedadec01\)$/);
  });
});

// Round 42 (the round-41-si-record report point 2): a job of n threads takes n single slots, and an overdue holder says so.
describe("a single-threaded job of several workers", () => {
  const goes = (ts: Ticket[], pid: number) => mayGo(queueOrder(ts), ts.find((t) => t.pid === pid) as Ticket);

  it("takes its workers' slots, so single jobs fill the rest beside it, and waits for room itself", () => {
    expect(weightOf({})).toBe(1);
    expect(weightOf({ workers: 99 })).toBe(SINGLE_SLOTS);
    expect(weightOf({ workers: 0 })).toBe(1);
    if (SINGLE_SLOTS < 3) return;
    const big = ticket(1, "single", 0, 1, { workers: SINGLE_SLOTS - 1 });
    // One slot left beside it: one single job starts, a second doesn't.
    expect(goes([big, ticket(2, "single", 5 * MIN)], 2)).toBe(true);
    expect(goes([big, ticket(2, "single", 5 * MIN, 6 * MIN), ticket(3, "single", 7 * MIN)], 3)).toBe(false);
    // A job of every slot waits for the running single jobs; the single job behind it waits for it (no overtaking).
    const all = ticket(4, "single", 10 * MIN, undefined, { workers: SINGLE_SLOTS });
    expect(goes([ticket(2, "single", 5 * MIN, 6 * MIN), all], 4)).toBe(false);
    expect(goes([ticket(2, "single", 5 * MIN, 6 * MIN), all, ticket(5, "single", 11 * MIN)], 5)).toBe(false);
    expect(goes([all], 4)).toBe(true);
    const order = queueOrder([ticket(2, "single", 5 * MIN, 6 * MIN), all]);
    expect(waitingFor(order, all).map((t) => t.pid)).toEqual([2]);
    // A short job joins it as it joins a long job (one single-threaded ticket running).
    expect(goes([{ ...all, claimed: 11 * MIN }, ticket(6, "short", 12 * MIN)], 6)).toBe(true);
    expect(describeTicket(all)).toContain(`single ×${SINGLE_SLOTS} workers`);
  });

  it("says a holder past its expected time is overdue, in its own line and in each waiter's", () => {
    const now = 100 * MIN;
    const probe = ticket(1, "job", 0, now - 45 * MIN, { label: "flip-batches.ts" });
    const history = [{ key: "job:flip-batches.ts", ms: 25 * MIN }];
    const waiter = ticket(2, "single", now - 30 * MIN, undefined, { label: "x.ts" });
    expect(overdueMs(probe, history, now)).toBe(20 * MIN);
    expect(overdueMs(waiter, history, now)).toBe(0);
    const order = queueOrder([probe, waiter]);
    expect(overdueNote(order, waiter, history, now)).toBe("; behind flip-batches.ts (w1) overdue by 20 min: the estimate is a floor");
    const lines = statusLines(order, history, now);
    expect(lines[0]).toContain("expected ~25 min), overdue by 20 min");
    expect(lines[1]).toMatch(/starts in ~1 min; behind flip-batches\.ts \(w1\) overdue by 20 min/);
    // Within its time: nothing said.
    expect(overdueNote(order, waiter, [{ key: "job:flip-batches.ts", ms: 60 * MIN }], now)).toBe("");
  });
});

// Round 70 (the round-68-engine report point 1): a premerge 35 min into the queue lost its place to a restart.
describe("the place a stopped ticket leaves", () => {
  it("is kept for the first new ticket of its worktree, kind and label", () => {
    const dir = mkdtempSync(join(tmpdir(), "testlock-places-"));
    try {
      const old = (pid: number, kind: LockKind, label: string, arrival: number) => ({ ...ticket(pid, kind, arrival, undefined, { worktree: "wt", label }), boot: "an earlier boot" });
      writeFileSync(join(dir, "1000-1.json"), JSON.stringify(old(1, "premerge", "premerge", 1000)));
      writeFileSync(join(dir, "2000-2.json"), JSON.stringify(old(2, "short", "measure.ts", 2000)));
      // A dead process of this boot: a waiting ticket leaves its place, one that ran none (round 110).
      const dead = { ...ticket(2 ** 22 + 7, "job", 3000, undefined, { worktree: "wt", label: "efsim rules" }), boot: readFileSync("/proc/sys/kernel/random/boot_id", "utf8").trim() };
      writeFileSync(join(dir, "3000-3.json"), JSON.stringify(dead));
      writeFileSync(join(dir, "4000-4.json"), JSON.stringify({ ...dead, arrival: 4000, claimed: 5000 }));
      const pruned = Date.now();
      expect(liveTickets(dir)).toEqual([]);
      const now = pruned + 60_000;
      expect(keptPlaces(dir, now).map((p) => p.place.ticket.arrival)).toEqual([1000, 2000, 3000]);
      const lines = keptPlaceLines(keptPlaces(dir, now).map((p) => p.place), now);
      expect(lines).toHaveLength(4);
      expect(lines[1]).toMatch(/^ {2}wt: premerge premerge, queued \d+ min ago, kept for 29 min more$/);
      expect(claimPlace(dir, { worktree: "wt", kind: "job", label: "efsim rules" }, now)).toBe(3000);
      // A one-thread job stopped in one lane and queued again in the other keeps its place (soonerLane picks anew).
      writeFileSync(join(dir, "3500-4.json"), JSON.stringify(old(4, "single", "probe.ts", 3500)));
      expect(liveTickets(dir)).toEqual([]);
      const probe = { worktree: "wt", kind: "short" as const, label: "probe.ts" };
      expect([keptArrival(dir, probe), keptArrival(dir, probe)]).toEqual([3500, 3500]); // read, not taken
      expect(claimPlace(dir, probe, Date.now())).toBe(3500);
      expect(keptArrival(dir, probe)).toBeUndefined();
      // Another worktree's, another kind's or another label's ticket takes nothing; the first claimant takes it once.
      expect(claimPlace(dir, { worktree: "other", kind: "premerge", label: "premerge" }, now)).toBeUndefined();
      expect(claimPlace(dir, { worktree: "wt", kind: "tests", label: "premerge" }, now)).toBeUndefined();
      expect(claimPlace(dir, { worktree: "wt", kind: "short", label: "smoke.ts" }, now)).toBeUndefined();
      // A premerge whatever its label (the suites it still runs).
      expect(claimPlace(dir, { worktree: "wt", kind: "premerge", label: "suites logs" }, now)).toBe(1000);
      expect(claimPlace(dir, { worktree: "wt", kind: "premerge", label: "premerge" }, now)).toBeUndefined();
      // Past PLACE_KEPT_MS the places go.
      expect(keptPlaces(dir, now + PLACE_KEPT_MS)).toEqual([]);
      expect(claimPlace(dir, { worktree: "wt", kind: "short", label: "measure.ts" }, now)).toBeUndefined();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// Round 50 (the round-49-combo-gates report point 1): with-lock --status names a worktree's ticket a later one covers.
describe("with-lock --status: a ticket a later one makes redundant", () => {
  const t = (command: string, arrival: number, label?: string) => ({ worktree: "w", command, arrival, ...(label ? { label } : {}) });
  const ancestor = (a: string, b: string) => a === "c1" && b === "c2";
  it("reads a measure's and a team-ab's code and options", () => {
    expect(ticketJob("/n /r/scripts/measure.ts --variant x=y --snapshot c1 --snapshot-head h --queued q")).toEqual({ job: "measure", code: "c1", rest: "--variant x=y", smoke: false, teamAb: false });
    expect(ticketJob("/n /r/scripts/team-ab.ts --base b --now c2")?.rest).toBe("--base b");
    expect(ticketJob("npx vitest run")).toBeNull();
  });
  it("names the earlier of two same measures, and a smoke or team-ab a later measure runs", () => {
    const lines = redundantLines([t("/n scripts/measure.ts --variant x=y --snapshot c1", 1), t("npx vitest run tests/kit-", 2, "smoke"), t("/n scripts/team-ab.ts --base b --now c1", 3), t("/n scripts/measure.ts --variant x=y --snapshot c2 --with-smoke --with-team-ab b", 4)], "w", ancestor);
    expect(lines).toEqual([expect.stringMatching(/the later measure with the same options at c2 contains this one's code \(c1\)/), expect.stringMatching(/later measure --with-smoke runs smoke/), expect.stringMatching(/later measure --with-team-ab runs team-ab/)]);
    expect(redundantLines([t("/n scripts/measure.ts --variant x=y --snapshot c1", 1), t("/n scripts/measure.ts --variant x=z --snapshot c2", 2)], "w", ancestor)).toEqual([]);
    expect(redundantLines([{ ...t("/n scripts/measure.ts --snapshot c1", 1), claimed: 5 }, t("/n scripts/measure.ts --snapshot c2", 2)], "w", ancestor)).toEqual([]);
  });
});

// Round 58 (the round-57-test-time report point 1, the round-57-speed report point 1): a with-lock command read the
// tree when its turn came; --at fixes the code at queue time, and a plain command's wait says it doesn't.
describe("with-lock --at and the tree note", () => {
  it("takes --at, its --patch diffs and --keep before the command, and refuses --patch without --at", () => {
    const argv = ["--kind", "tests", "--name", "suite", "--at", "37962eb", "--patch", "a.diff", "--patch", "b.diff", "--keep", "npx", "vitest", "run", "--reporter=x"];
    const o = parseOptions(argv);
    expect([o.kind, o.name, o.at, o.patches, o.keep]).toEqual(["tests", "suite", "37962eb", ["a.diff", "b.diff"], true]);
    expect(argv).toEqual(["npx", "vitest", "run", "--reporter=x"]);
    expect(() => parseOptions(["--patch", "a.diff", "node", "x.ts"])).toThrow(/goes with --at/);
    // --set (round 64, the round-62-measure-reach report point 3): a constant on the copy, with --at only.
    expect(parseOptions(["--at", "HEAD", "--set", "packages/logs/src/onesided.ts:END_MS=800", "node", "x.ts"]).sets).toEqual(["packages/logs/src/onesided.ts:END_MS=800"]);
    expect(() => parseOptions(["--set", "a.ts:X=1", "node", "x.ts"])).toThrow(/--set goes with --at/);
    expect(() => parseOptions(["--at", "HEAD", "--set", "a.ts", "node"])).toThrow(/--set takes <file>:<CONST>=<value>/);
    expect(() => parseOptions(["--at", "--keep", "node"])).toThrow(/--at takes a ref/);
  });
  it("says a plain command reads the tree at its turn when a wait is expected, not for a job that fixes its own code", () => {
    expect(treeNote(["npx", "vitest", "run"], 5 * MIN)).toMatch(/reads this working tree when its turn comes \(in ~5 min\).*--at HEAD/);
    expect(treeNote(["npx", "vitest", "run"], 30_000)).toBe("");
    expect(treeNote(["npx", "vitest", "run"], undefined)).toBe("");
    expect(treeNote(["node", "scripts/identity.ts", "--base", "x"], 5 * MIN)).toBe("");
    expect(treeNote(["node", "scripts/bench.ts", "--at", "x", "a"], 5 * MIN)).toBe("");
    expect(treeNote(["node", "scripts/bench.ts", "a"], 5 * MIN)).not.toBe("");
  });

  // Round 60 (the round-59-rule-driver report point 2, the round-59-cooldowns report point 5): a scratch script wasn't
  // in the copy, and a probe not yet committed wasn't in --at HEAD's; both failed only after the queue's wait.
  it("copies a git-ignored file of the command into the copy, refuses one the commit lacks, says one that differs", () => {
    const root = mkdtempSync(join(tmpdir(), "efsim-with-lock-"));
    try {
      for (const f of ["scratch-x.ts", "new-probe.ts", "edited.ts", "same.ts", "in.json"]) writeFileSync(join(root, f), f);
      const facts: FileFacts = {
        ignored: (rel) => rel === "scratch-x.ts" || rel === "in.json",
        blobAt: (_c, rel) => ({ "edited.ts": "old", "same.ts": "same" })[rel] ?? null,
        blobNow: (rel) => (rel === "same.ts" ? "same" : "new"),
      };
      const r = commandFiles(["node", "scratch-x.ts", "--in=in.json", "same.ts", "edited.ts", "out.json"], "abcdef1234", facts, root, root);
      expect(r.copy).toEqual(["scratch-x.ts", "in.json"]);
      expect(r.refuse).toEqual([]);
      expect(r.warn).toEqual(["edited.ts differs from the copy's commit (abcdef123): the copy runs the commit's version (--at worktree takes this one)"]);
      expect(commandFiles(["node", "new-probe.ts"], "abcdef1234", facts, root, root).refuse).toEqual(["new-probe.ts isn't in the copy's commit (abcdef123): commit it, or --at worktree (the tree as it is now)"]);
      expect(commandFiles(["node", join(root, "same.ts")], "abcdef1234", facts, root, root).refuse[0]).toMatch(/absolute path into this checkout.*relative \(same\.ts\)/);
      // `efsim rules <scenario>:<rules>` is two files, `<ref>:<path>` none.
      expect(commandFiles(["same.ts:in.json", "main:scratch-x.ts"], "abcdef1234", facts, root, root)).toEqual({ copy: ["in.json"], refuse: [], warn: [] });
      // A file outside the checkout, a word that isn't a file: nothing to say.
      expect(commandFiles(["node", "/etc/hostname", "rules", "--seeds", "32"], "abcdef1234", facts, root, root)).toEqual({ copy: [], refuse: [], warn: [] });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  // Round 135: a command finds a scenario's zero-energy companion by its name, so `rules` in a copy played one start of two.
  it("copies the zero-energy companion of a git-ignored scenario along, once, also of one a spec names", () => {
    const root = mkdtempSync(join(tmpdir(), "efsim-with-lock-zero-"));
    try {
      mkdirSync(join(root, "scratch"));
      for (const f of ["a", "a-zero", "b"]) writeFileSync(join(root, `scratch/${f}.scenario.json`), "{}");
      writeFileSync(join(root, "scratch/x.rules.json"), "{}");
      writeFileSync(join(root, "scratch/spec.json"), JSON.stringify({ scenario: "scratch/a.scenario.json" }));
      const facts: FileFacts = { ignored: (rel) => rel.startsWith("scratch"), blobAt: () => "same", blobNow: () => "same" };
      const copied = (...words: string[]) => commandFiles(["efsim", "rules", ...words], "abcdef1234", facts, root, root).copy;
      expect(copied("scratch/a.scenario.json", "scratch/x.rules.json")).toEqual(["scratch/a.scenario.json", "scratch/a-zero.scenario.json", "scratch/x.rules.json"]);
      expect(copied("scratch/a.scenario.json:scratch/x.rules.json", "--also", "scratch/a-zero.scenario.json")).toEqual(["scratch/a.scenario.json", "scratch/a-zero.scenario.json", "scratch/x.rules.json"]);
      expect(copied("--also", "scratch/a-zero.scenario.json", "scratch/a.scenario.json")).toEqual(["scratch/a-zero.scenario.json", "scratch/a.scenario.json"]);
      expect(copied("scratch/b.scenario.json")).toEqual(["scratch/b.scenario.json"]);
      expect(copied("scratch/spec.json")).toEqual(["scratch/spec.json", "scratch/a.scenario.json", "scratch/a-zero.scenario.json"]);
      // A tracked scenario's: one not committed yet, or changed since, is refused or said as if it had been named.
      const tracked = (zeroAt: string | null) => commandFiles(["efsim", "rules", "scratch/a.scenario.json"], "abcdef1234", { ignored: () => false, blobAt: (_commit, rel) => (rel.includes("-zero") ? zeroAt : "same"), blobNow: () => "same" }, root, root);
      expect(tracked("same")).toEqual({ copy: [], refuse: [], warn: [] });
      expect(tracked(null)).toEqual({ copy: [], refuse: [expect.stringMatching(/^scratch\/a-zero\.scenario\.json isn't in the copy's commit/)], warn: [] });
      expect(tracked("other")).toEqual({ copy: [], refuse: [], warn: [expect.stringMatching(/^scratch\/a-zero\.scenario\.json differs from the copy's commit/)] });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  // Round 62 (the round-61-teams report point 4): a scratch spec named lists in its folder, which the copy hadn't.
  it("copies a git-ignored folder the command names, and the git-ignored paths a git-ignored JSON file of it names", () => {
    const root = mkdtempSync(join(tmpdir(), "efsim-with-lock-dirs-"));
    try {
      mkdirSync(join(root, "scratch/r61/lists"), { recursive: true });
      mkdirSync(join(root, "examples"), { recursive: true });
      writeFileSync(join(root, "scratch/r61/teamgrid.ts"), "x");
      writeFileSync(join(root, "scratch/r61/lists/a.rules.json"), "{}");
      writeFileSync(join(root, "scratch/r61/b.rules.json"), "{}");
      writeFileSync(join(root, "examples/x.scenario.json"), "{}");
      writeFileSync(join(root, "scratch/r61/spec.json"), JSON.stringify({ lists: ["scratch/r61/lists", "scratch/r61/b.rules.json"], scenario: "examples/x.scenario.json", team: "Si", out: "/abs/out.json" }));
      const facts: FileFacts = { ignored: (rel) => rel.startsWith("scratch"), blobAt: () => "same", blobNow: () => "same" };
      const spec = commandFiles(["node", "scratch/r61/teamgrid.ts", "scratch/r61/spec.json"], "abcdef1234", facts, root, root);
      expect(spec).toEqual({ copy: ["scratch/r61/teamgrid.ts", "scratch/r61/spec.json", "scratch/r61/lists", "scratch/r61/b.rules.json"], refuse: [], warn: [] });
      expect(commandFiles(["node", "scratch/r61/teamgrid.ts", "scratch/r61/"], "abcdef1234", facts, root, root).copy).toEqual(["scratch/r61/teamgrid.ts", "scratch/r61"]);
      // A tracked folder is in the commit: nothing to copy.
      expect(commandFiles(["node", "examples"], "abcdef1234", facts, root, root).copy).toEqual([]);
      expect(jsonPaths(join(root, "scratch/r61/spec.json"))).toEqual(["scratch/r61/lists", "scratch/r61/b.rules.json", "examples/x.scenario.json", "Si"]);
      const copy = mkdtempSync(join(tmpdir(), "efsim-with-lock-copy-"));
      try {
        copyIntoCopy(spec.copy, copy, root);
        expect(existsSync(join(copy, "scratch/r61/lists/a.rules.json"))).toBe(true);
        expect(existsSync(join(copy, "scratch/r61/b.rules.json"))).toBe(true);
      } finally {
        rmSync(copy, { recursive: true, force: true });
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

// Round 110 (the round-102-log-account report point 4): the refusal came after the wait.
describe("an efsim command's arguments before it queues", () => {
  const problem = (args: string) => optionProblem(["npm", "run", "-s", "efsim", "--", ...args.split(" ")], join(import.meta.dirname, ".."));
  it("are refused as the command itself refuses them, a file that isn't there yet left alone", () => {
    expect(problem("rules examples/ink-melt.scenario.json examples/ink-melt.rules.json --by-kind --variant combo-queue=free")).toMatch(/--by-kind plays one list/);
    expect(problem("rules examples/ink-melt.scenario.json examples/ink-melt.rules.json")).toBeNull();
    expect(problem("diagnose scratch/written-by-the-job-ahead.scenario.json examples/ink-melt.rules.json")).toBeNull();
    // Another command is never run early, and a CLI without the check neither.
    expect(optionProblem(["node", "-e", "process.exit(3)", "efsim"], process.cwd())).toBeNull();
    expect(optionProblem(["npm", "run", "-s", "efsim", "--", "rules", "--bogus"], tmpdir())).toBeNull();
  }, testTimeout(60_000));
});

// Round 84 (the round-81-c-search-speed report point 4, the round-74-d-si-rossi report point 3): `--out scratch/x.json`
// under --at went with the copy.
describe("what a command writes in its at-commit copy", () => {
  it("comes back to the same scratch/ path, or apart where that would overwrite something else", () => {
    const [root, base] = [mkdtempSync(join(tmpdir(), "efsim-outputs-root-")), mkdtempSync(join(tmpdir(), "efsim-outputs-copy-"))];
    const dir = join(base, "lock-abc-1");
    const put = (d: string, path: string, text: string) => {
      mkdirSync(join(d, path, ".."), { recursive: true });
      writeFileSync(join(d, path), text);
    };
    try {
      expect(namedPaths(["node", "x.ts", "--out", "scratch/o.json", "--rows=scratch/r84/rows.jsonl", "/abs/x", "../y", "-n"], dir)).toEqual(["node", "x.ts", "scratch/o.json", "scratch/r84/rows.jsonl"]);
      // Here: an input copied in and rewritten, one edited here meanwhile, a file of the command's default name, a folder.
      for (const f of ["in.json", "edited.json"]) for (const d of [root, dir]) put(d, `scratch/${f}`, "input");
      put(root, "scratch/default.json", "mine");
      put(root, "scratch/r84/old.txt", "old");
      put(root, "examples/a.json", "tracked");
      put(dir, "examples/a.json", "tracked");
      put(dir, "scratch/README.md", "readme");
      const argv = ["node", "x.ts", "scratch/in.json", "scratch/edited.json", "examples/a.json", "--rows=scratch/r84/rows.jsonl"];
      const state = copyState(argv, dir, root);
      expect(existsSync(join(dir, "scratch/r84"))).toBe(true);
      for (const f of ["scratch/in.json", "scratch/edited.json", "scratch/default.json", "scratch/r84/rows.jsonl", "scratch/new/deep.txt", "scratch/runs/x.json", "examples/a.json"]) put(dir, f, "written by the command");
      put(root, "scratch/edited.json", "edited here while it ran");
      const back = bringBack(state, dir, root);
      expect(Object.fromEntries(back.map((b) => [b.path, b.to]))).toEqual({
        "scratch/in.json": "scratch/in.json",
        "scratch/edited.json": "scratch/from-copy/lock-abc-1/scratch/edited.json",
        "scratch/default.json": "scratch/from-copy/lock-abc-1/scratch/default.json",
        "scratch/r84/rows.jsonl": "scratch/r84/rows.jsonl",
        "scratch/new/deep.txt": "scratch/new/deep.txt",
        "examples/a.json": "scratch/from-copy/lock-abc-1/examples/a.json",
      });
      expect(readFileSync(join(root, "scratch/in.json"), "utf8")).toBe("written by the command");
      expect(readFileSync(join(root, "scratch/edited.json"), "utf8")).toBe("edited here while it ran");
      expect(readFileSync(join(root, "examples/a.json"), "utf8")).toBe("tracked");
      expect(bringBackLines(back, 1)).toEqual([expect.stringMatching(/^the command's output, brought back from the copy: scratch\/\S+ and 2 more$/), expect.stringMatching(/kept apart .*: scratch\/from-copy\/\S+ and 2 more$/)]);
      expect(bringBack(state, dir, root)).toEqual([]);
      expect(bringBackLines([])).toEqual([]);
    } finally {
      for (const d of [root, base]) rmSync(d, { recursive: true, force: true });
    }
  });
});

// Round 66 (the round-65-test-time report point 2): a tests ticket read "holding" while it waited for an overdue
// side-lane measure.
describe("a claimed ticket waiting for the side lane", () => {
  it("isn't running until the side lane's short job ends: --status names the job, the schedule starts it after", () => {
    const now = 100 * MIN;
    const measure = ticket(1, "short", 0, now - 21 * MIN, { label: "measure.ts", expected: 8 * MIN });
    const suite = ticket(2, "tests", now - 30 * MIN, now - 16 * MIN, { label: "vitest", expected: 20 * MIN });
    const history = [{ key: "short:measure.ts", ms: 8 * MIN }, { key: "tests:vitest", ms: 20 * MIN }];
    const order = queueOrder([measure, suite]);
    expect(sideLaneHolders(order, suite).map((t) => t.pid)).toEqual([1]);
    expect(sideLaneHolders(order, measure)).toEqual([]);
    expect(startedAt(order, suite)).toBeUndefined();
    expect(startedAt(order, measure)).toBe(now - 21 * MIN);
    // Running from its mark, or from its claim once the side lane is free (a ticket of older scripts).
    expect(startedAt(order, { ...suite, running: now - MIN })).toBe(now - MIN);
    expect(startedAt(queueOrder([suite]), suite)).toBe(now - 16 * MIN);
    const lines = statusLines(order, history, now);
    const line = lines.find((l) => l.includes("pid 2")) as string;
    expect(line).toMatch(/claimed 16 min ago, not running yet: waiting for the side lane: w1 \(short: x\) overdue by 13 min, starts in ~1 min/);
    expect(line).not.toContain("holding");
    // The overdue measure is expected to end in 30 s at least: the suite starts then and runs its whole estimate.
    expect(runSchedule(order, history, now).get(suite)).toBe(30_000);
    expect(ticketEndsIn(order, suite, history, now)).toBe(30_000 + 20 * MIN);
    // Running: holding from its start, with its progress.
    const started = { ...suite, running: now - 4 * MIN, progress: "[tree-test 1/2]" };
    expect(statusLines(queueOrder([started]), history, now)[0]).toMatch(/holding for 4 min \(expected ~20 min\), at \[tree-test 1\/2\]/);
    expect(overdueMs({ ...started, running: now - 25 * MIN }, history, now)).toBe(5 * MIN);
  });
});

// Round 64 (the round-63-estella-akekuri report point 4): a measure waiting for a peer ticket says when it ends.
describe("a ticket's expected end", () => {
  it("is a running ticket's expected time less what it has run, a waiting one's start plus its expected time", () => {
    const now = 100 * MIN;
    const running = { pid: 1, boot: "b", kind: "short" as const, worktree: "w", command: "/n scripts/measure.ts --at x", arrival: 0, claimed: now - 2 * MIN, expected: 10 * MIN };
    const waiting = { pid: 2, boot: "b", kind: "short" as const, worktree: "v", command: "/n scripts/measure.ts --at y", arrival: 1, expected: 10 * MIN };
    expect(ticketEndsIn([running], running, [], now)).toBe(8 * MIN);
    expect(ticketEndsIn([running], { ...running, claimed: now - 20 * MIN }, [], now)).toBe(30_000);
    expect(ticketEndsIn([running, waiting], waiting, [], now)).toBe(18 * MIN);
  });
});

// Round 66 (the round-64-measure-identity report point 5): a measure's ticket says what it computes, and the peer wait
// reads that instead of parsing its command (measure-queue.ts coveringPeers; a ticket of older scripts by its command still).
describe("a ticket's answers", () => {
  it("is what coveringPeers reads, its command only for a ticket without the field", () => {
    const C = "C".repeat(40);
    const D = "D".repeat(40);
    const sha = (ref: string) => ({ c1: C, d1: D })[ref] ?? (ref.length === 40 ? ref : null);
    const sides = [{ sha: C, assume: { a: "x" }, lacking: 10 }, { sha: D, assume: {}, lacking: 5 }];
    const t = (command: string, answers?: Ticket["answers"]): Ticket => ({ pid: 7, boot: "b", kind: "short", worktree: "lead", command, arrival: 1, ...(answers !== undefined ? { answers } : {}) });
    // A measure queued under an alias (its command words unknown to the parser): its own answers say it all.
    expect(coveringPeers([t("/n scripts/measure-alias.ts --whatever", { code: C, assume: { a: "x" }, base: D })], sides, sha)[0]?.covers).toBe(15);
    // null: a measure that computes no whole set, whatever its command reads as.
    expect(coveringPeers([t("/n scripts/measure.ts --at c1 --assume a=x", null)], sides, sha)).toEqual([]);
    // An older ticket: its command.
    expect(coveringPeers([t("/n scripts/measure.ts --at c1 --assume a=x")], sides, sha)[0]?.covers).toBe(10);
  });
});
