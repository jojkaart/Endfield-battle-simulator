// Ends everything this process started, for a stopped job (testlock.ts runLockedAsync, done-line.ts doneJob).
//
// Round 145 (the round-141 report point 1): a signal went to the direct child alone. That was `flock`, or npx, and what it
// had started went on without a ticket, writing its output, while `with-lock --status` said the lock was free.
//
// Usage: a library; no command of its own.

import { spawnSync } from "node:child_process";

/** How long a stopped process may take to end (its own cleanup) before it is killed. */
const GRACE_MS = 5000;

/** The live processes under `roots`, themselves included, a parent before its children. */
function treeOf(roots: readonly number[]): number[] {
  const ps = spawnSync("ps", ["-A", "-o", "pid=,ppid=,stat="], { encoding: "utf8" });
  const live = ps.stdout.trim().split("\n").map((line) => line.trim().split(/\s+/)).filter(([pid, , stat]) => Number(pid) !== ps.pid && !stat?.startsWith("Z"));
  const found = new Set(live.map(([pid]) => Number(pid)).filter((pid) => roots.includes(pid)));
  for (const at of found) for (const [pid, parent] of live) if (Number(parent) === at) found.add(Number(pid)); // a Set's loop reaches what it adds
  return [...found];
}

const signal = (pids: readonly number[], name: NodeJS.Signals) => {
  for (const pid of pids)
    try {
      process.kill(pid, name);
    } catch {
      // ended meanwhile
    }
};

/**
 * Sends SIGTERM to every process under this one, and to no other, and returns once all have ended; what has not after
 * `graceMs` is killed. It blocks, so that nothing here goes on with the next step meanwhile.
 */
export function stopStarted(graceMs = GRACE_MS): void {
  let left: number[] = [];
  // Held still until no other is found: a child started after the list was read would lose its parent and never be found.
  for (let more; (more = treeOf([process.pid]).filter((pid) => pid !== process.pid && !left.includes(pid))).length > 0; ) {
    signal(more, "SIGSTOP");
    left.push(...more);
  }
  signal(left, "SIGTERM");
  signal(left, "SIGCONT");
  const since = performance.now();
  while ((left = treeOf(left)).length > 0) {
    const late = performance.now() - since - graceMs;
    if (late > 1000) return; // not even SIGKILL ends it: it waits in the kernel
    if (late > 0) signal(left, "SIGKILL");
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
  }
}
