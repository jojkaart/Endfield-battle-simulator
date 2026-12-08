// packages/cli/src/viewlock.ts: a locked zmdlogs view (round 66, the round-65-unaided report point 1: an agent stopped
// and queued a view again three times, believing it kept the code it loaded at queue time).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { lockedRerunLine, viewLockKind } from "../packages/cli/src/viewlock.ts";

describe("a locked zmdlogs view", () => {
  it("says it reads the tree when its turn comes, as the new process testlock.ts starts then", () => {
    expect(lockedRerunLine("single", "unaided")).toMatch(/new process when its turn comes, reading the working tree then: a fix made while it waits reaches it, no requeue/);
    // The run under the lock is this CLI again (process.argv[1]) as testlock.ts's command, spawned only after the wait
    // (testlock.ts runLockedAsync), never the queue-time process going on.
    const src = readFileSync(join(import.meta.dirname, "../packages/cli/src/viewlock.ts"), "utf8");
    expect(src).toMatch(/spawn\(process\.execPath, \[script, "--kind", kind, [^\n]*"--", process\.execPath, process\.argv\[1\], \.\.\.argv\]/);
  });

  it("takes no second ticket under with-lock (EFSIM_TEST_LOCK_HELD)", () => {
    const o = { sub: "unaided", replaying: true, all: true, named: 0, cache: true, workers: undefined };
    expect(viewLockKind({ ...o, env: {} })).toBe("single");
    expect(viewLockKind({ ...o, env: { EFSIM_TEST_LOCK_HELD: "1" } })).toBeNull();
  });
});
