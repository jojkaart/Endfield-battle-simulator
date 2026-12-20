// measure's queue-time side end to end (round 71, the round-70-measure-records report point 3: a change to the queue's
// rules could be tried only by queueing a real measure): `measure --dry-queue` runs every queue-time step on a
// throwaway lock (EFSIM_TEST_LOCK_FILE) and prints what it would do, with no ticket left in that queue.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { testTimeout } from "./helpers/timeout.ts";

const ROOT = join(import.meta.dirname, "..");

function dryQueue(args: readonly string[], lock: string) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("VITEST") && k !== "EFSIM_NO_TEST_LOCK" && k !== "EFSIM_TEST_LOCK_HELD"));
  return spawnSync(process.execPath, ["scripts/measure.ts", "--dry-queue", ...args], { cwd: ROOT, encoding: "utf8", env: { ...env, EFSIM_TEST_LOCK_FILE: lock } });
}

describe("measure --dry-queue", () => {
  it("says a few named logs run outside the lock, and a whole run's ticket, and queues nothing", () => {
    const dir = mkdtempSync(join(tmpdir(), "efsim-dry-queue-"));
    try {
      const lock = join(dir, "lock");
      const small = dryQueue(["--logs", "0eef"], lock);
      expect(small.stdout, small.stderr).toMatch(/^measure --dry-queue: 1 log\(s\) named with --logs .*: would run at once, outside the test lock$/m);
      expect(small.stdout).toMatch(/^EFSIM-DONE measure-dry-queue pass$/m);
      expect(small.stderr).toMatch(/measure: the code is fixed at queue time/);
      // --fresh: nothing read from the answer cache, so a ticket; the smoke-first step said, never played.
      const whole = dryQueue(["--fresh", "--base", "HEAD", "--with-smoke"], lock);
      expect(whole.stdout, whole.stderr).toMatch(/^measure --dry-queue: would queue a long job \(the main lane\) labelled "measure\.ts with smoke".*; nothing queued$/m);
      expect(whole.stderr).toMatch(/--with-smoke run in this measure's ticket/);
      expect(whole.status).toBe(0);
      const queue = `${lock}.queue`;
      expect(existsSync(queue) ? readdirSync(queue) : [], "no ticket in the throwaway queue (testlock.ts queueDir)").toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, testTimeout(180_000));
});
