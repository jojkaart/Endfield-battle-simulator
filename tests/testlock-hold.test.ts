// Round 56 (the round-55-laevatain, round-55-rule-driver and round-55-typhoeus-team reports' point 1): premerge queued
// for the test lock before each suite and the Bash tool's 2 h limit killed it in a later wait. It now queues once
// (testlock.ts holdLock, one ticket held across its suites) and keeps a budget (premerge.ts Budget), ending "partial"
// rather than killed.

import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pastBudget, stepExpectedMs, table, verdictOf, holdLabel, type Outcome, type StepPlan, STEPS } from "../scripts/premerge.ts";
import { PARTIAL } from "../scripts/done-line.ts";
import { eachCommands, runEach } from "../scripts/lock-each.ts";
import { expectedMs, type Past } from "../scripts/lockqueue.ts";
import { holdLock, keptPlaces, queueDir } from "../scripts/testlock.ts";
import { optionWords, parseOptions, threadsOf } from "../scripts/with-lock.ts";
import { testTimeout } from "./helpers/timeout.ts";

const MIN = 60_000;
const hasFlock = spawnSync("flock", ["--version"]).status === 0;

describe("premerge's budget", () => {
  it("lets a stretch run while its estimate fits what is left, and says why not when it doesn't", () => {
    const budget = { start: 0, ms: 110 * MIN };
    expect(pastBudget(budget, 20 * MIN, "the logs suite", 80 * MIN)).toBeNull();
    expect(pastBudget(budget, 20 * MIN, "the logs suite", 95 * MIN)).toBe("not run: the logs suite expected ~20 min, 15 min left of premerge's 110-min budget (--budget)");
  });

  it("ends partial when the only steps not passed were stopped by the budget, fail when any failed", () => {
    const pass: Outcome = { step: "test", ok: true, seconds: 1, note: "" };
    const stop: Outcome = { step: "logs", ok: false, seconds: 0, note: "not run: …", partial: true };
    const fail: Outcome = { step: "lint", ok: false, seconds: 1, note: "" };
    expect(verdictOf([pass])).toBe(0);
    expect(verdictOf([pass, stop])).toBe(PARTIAL);
    expect(verdictOf([fail, stop])).toBe(1);
    expect(table([pass, stop])).toMatch(/logs\s+stop\s+0 s\s+not run/);
    expect(table([pass, stop]).split("\n").at(-1)).toMatch(/all\s+stop/);
  });

  it("estimates a suite from its own runs of the same shape, else the lock history's keys from before the hold, else a default", () => {
    const runs = [
      { step: "test", files: "all" as const, ms: 18 * MIN, at: 1 },
      { step: "test", files: 12, ms: 3 * MIN, at: 2 },
    ];
    const history: Past[] = [{ key: "premerge:vitest logs", ms: 11 * MIN }];
    expect(stepExpectedMs("test", false, runs, history)).toBe(18 * MIN);
    expect(stepExpectedMs("test", true, runs, history)).toBe(3 * MIN);
    expect(stepExpectedMs("logs", false, runs, history)).toBe(11 * MIN);
    expect(stepExpectedMs("logs", true, [], [])).toBe(12 * MIN);
    // Round 58: a run that failed for another reason than timeouts (a crash, short) is no estimate.
    const crashed = [...runs, { step: "test", files: "all" as const, ms: 1 * MIN, at: 3, ok: false }, { step: "test", files: "all" as const, ms: 1 * MIN, at: 4, ok: false }];
    expect(stepExpectedMs("test", false, crashed, history)).toBe(18 * MIN);
    expect(stepExpectedMs("test", false, [...runs, { step: "test", files: "all" as const, ms: 20 * MIN, at: 3, ok: false, timeouts: 1 }], history)).toBe(18 * MIN);
  });

  it("names its hold by the suites it runs", () => {
    const [test, logs] = [STEPS.find((s) => s.name === "test"), STEPS.find((s) => s.name === "logs")] as [StepPlan["step"], StepPlan["step"]];
    const plans: StepPlan[] = [
      { step: test, tree: undefined, files: undefined, named: [] },
      { step: logs, done: { step: "logs", ok: true, seconds: 0, note: "passed already" } },
    ];
    expect(holdLabel(plans)).toBe("suites test");
  });
});

describe("the threads a locked search plays on", () => {
  it("are the job's own in a lane it shares, and all there are for one that has the machine", () => {
    expect([threadsOf("single", undefined), threadsOf("short", undefined), threadsOf("short", 2)]).toEqual([{ EFSIM_THREADS: "1" }, { EFSIM_THREADS: "1" }, { EFSIM_THREADS: "2" }]);
    expect(threadsOf("job", undefined)).toEqual({});
  });
});

describe("a ticket's expectation without history", () => {
  it("is the one it was queued with (a premerge hold's sum of its suites), before its kind's default", () => {
    const t = { kind: "premerge" as const, label: "suites test+logs", command: "premerge suites test+logs" };
    expect(expectedMs([], { ...t, expected: 31 * MIN })).toBe(31 * MIN);
    expect(expectedMs([{ key: "premerge:suites test+logs", ms: 25 * MIN }], { ...t, expected: 31 * MIN })).toBe(25 * MIN);
    expect(expectedMs([], t)).toBe(8 * MIN);
  });
});

describe.skipIf(!hasFlock)("holdLock: one ticket across several commands", () => {
  let dir: string;
  let lock: string;
  const saved = { ...process.env };
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "efsim-hold-"));
    lock = join(dir, "efsim-tests.lock");
    // Run under premerge, the suite itself sits inside a hold (EFSIM_TEST_LOCK_HELD=1): this test takes its own lock.
    delete process.env.EFSIM_TEST_LOCK_HELD;
    delete process.env.EFSIM_NO_TEST_LOCK;
    process.env.EFSIM_TEST_LOCK_FILE = lock;
  });
  afterEach(() => {
    delete process.env.EFSIM_TEST_LOCK_HELD;
    delete process.env.EFSIM_TEST_LOCK_FILE;
    delete process.env.EFSIM_NO_TEST_LOCK;
    Object.assign(process.env, saved);
    rmSync(dir, { recursive: true, force: true });
  });

  const lockedNow = () => spawnSync("flock", ["-n", lock, "true"]).status !== 0;

  it("holds the flock until released, marks commands inside it as held, and keeps one history line", async () => {
    const lines: string[] = [];
    const hold = await holdLock(["premerge", "suites test+logs"], { kind: "premerge", who: "test", label: "suites test+logs", expected: 30 * MIN, say: (l) => lines.push(l) });
    if (!hold || "gaveUp" in hold) throw new Error("no hold");
    expect(lockedNow()).toBe(true);
    expect(process.env.EFSIM_TEST_LOCK_HELD).toBe("1");
    // A nested lock taker (premerge's locked steps) runs at once: testlock.ts sees the lock as held by its parent.
    const nested = spawnSync(process.execPath, [join(import.meta.dirname, "../scripts/testlock.ts"), "--kind", "premerge", "--who", "nested", "--", "true"], { encoding: "utf8", env: process.env, timeout: 30_000 });
    expect(nested.status).toBe(0);
    expect(readdirSync(queueDir(lock)).filter((f) => f.endsWith(".json"))).toHaveLength(1);
    await hold.release();
    expect(lockedNow()).toBe(false);
    expect(process.env.EFSIM_TEST_LOCK_HELD).toBeUndefined();
    expect(readdirSync(queueDir(lock)).filter((f) => f.endsWith(".json"))).toHaveLength(0);
    expect(keptPlaces(queueDir(lock))).toEqual([]); // it ran: no place for another
    const history = readFileSync(`${lock}.history.jsonl`, "utf8").trim().split("\n").map((l) => JSON.parse(l) as Past);
    expect(history.map((p) => p.key)).toEqual(["premerge:suites test+logs"]);
    await hold.release(); // a second release (a signal's cleanup after the end) adds nothing
    expect(readFileSync(`${lock}.history.jsonl`, "utf8").trim().split("\n")).toHaveLength(1);
  }, testTimeout(30_000));

  // Round 145: a stopped search went on without a ticket. The job here is a process that starts another and passes no
  // signal on (npm, npx); that one takes 0.6 s to end, and says so.
  const inner = (said: string) => `const f = require("node:fs"); process.on("SIGTERM", () => setTimeout(() => { f.appendFileSync(${JSON.stringify(said)}, " ended"); process.exit(); }, 600)); setInterval(() => {}, 1000); f.writeFileSync(${JSON.stringify(said)}, String(process.pid))`;
  const job = (said: string) => ["-e", `require("node:child_process").spawn(process.execPath, ["-e", ${JSON.stringify(inner(said))}], { stdio: "inherit" })`];
  it.each([
    ["with-lock", (said: string) => [join(import.meta.dirname, "../scripts/with-lock.ts"), "--name", "stopped", "--kind", "single", process.execPath, ...job(said)]],
    ["a job that holds the lock over its steps", (said: string) => {
      const file = join(dir, "job.mjs");
      writeFileSync(file, `import { doneJob } from ${JSON.stringify(join(import.meta.dirname, "../scripts/done-line.ts"))}; import { holdLock } from ${JSON.stringify(join(import.meta.dirname, "../scripts/testlock.ts"))};
await doneJob("test-hold", undefined, async (run, register) => { await holdLock(["steps"], { kind: "premerge", who: "test", register }); return run([process.execPath, ...${JSON.stringify(job(said))}]); });`);
      return [file];
    }],
  ])("%s, stopped: all it started ends before its ticket goes, and nothing else does", async (_name, args) => {
    const said = join(dir, "said");
    const beside = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"]);
    const stopped = spawn(process.execPath, args(said), { env: process.env, stdio: "ignore" });
    const exit = new Promise((done) => stopped.once("exit", done));
    const tickets = () => readdirSync(queueDir(lock)).filter((f) => f.endsWith(".json")).length;
    try {
      while (!existsSync(said) || readFileSync(said, "utf8") === "") await new Promise((r) => setTimeout(r, 50));
      expect([lockedNow(), tickets()]).toEqual([true, 1]);
      stopped.kill("SIGTERM");
      while (tickets() > 0) await new Promise((r) => setTimeout(r, 10));
      expect(readFileSync(said, "utf8")).toMatch(/^\d+ ended$/);
      expect(await exit).toBe(143);
      expect(lockedNow()).toBe(false);
      expect([beside.exitCode, beside.signalCode]).toEqual([null, null]);
    } finally {
      beside.kill();
      stopped.kill();
      spawnSync("kill", ["-9", readFileSync(said, "utf8").split(" ")[0] as string]); // it, where the test failed
    }
  }, testTimeout(30_000));

  // Round 84 (the round-80-slot-swap report point 5): 27 one-minute searches took 27 calls of the same line.
  it("with-lock --each runs a file's commands, a ticket and a log each, and ends with one done line", () => {
    const file = join(dir, "sweep.txt");
    writeFileSync(file, `# a sweep\n${process.execPath} -p "'one ' + 1"\n\n${process.execPath} -e "process.exit(4)"\n${process.execPath} -p 3\n`);
    const args = [join(import.meta.dirname, "../scripts/with-lock.ts"), "--name", "sweep", "--kind", "single", "--each", file, "--out-dir", join(dir, "logs")];
    const r = spawnSync(process.execPath, args, { encoding: "utf8", env: process.env, timeout: 60_000 });
    expect(r.status).toBe(1);
    expect(r.stderr.trim().split("\n").at(-1)).toBe("EFSIM-DONE sweep exit 1");
    expect(r.stderr).toMatch(/2 of 3 passed in [\d.]+ min; failed: sweep-2; logs in/);
    const log = (n: number) => readFileSync(join(dir, `logs/sweep-${n}.log`), "utf8");
    expect(log(1)).toMatch(/^one 1$/m);
    expect(log(1)).toMatch(/^with-lock: .* -p 'one ' \+ 1: exit 0 at [0-9a-f]{9}/m);
    expect(log(2)).toMatch(/^EFSIM-DONE sweep-2 exit 4 after \d+ s, \d+ s of CPU$/m);
    expect(log(3)).toMatch(/^3$/m);
    expect(readFileSync(`${lock}.history.jsonl`, "utf8").trim().split("\n")).toHaveLength(3);
    // From a line on (round 110): the lines before it aren't run.
    const again = spawnSync(process.execPath, [args[0] as string, "--from", "3", ...args.slice(1)], { encoding: "utf8", env: process.env, timeout: 60_000 });
    expect(again.status).toBe(0);
    expect(again.stderr.match(/\[\d\/3\] queued/g)).toEqual(["[3/3] queued"]);
    expect(again.stderr).toMatch(/1 of 1 passed/);
  }, testTimeout(60_000));

  // Round 110 (the round-88-casual-lists report point 4): the 2 h limit killed the chain, a running search with it.
  it("with-lock --each stops queueing when a line no longer fits its budget, lets the running one end, and goes on when called again", async () => {
    const other = await holdLock(["other"], { kind: "premerge", who: "other", say: () => {} });
    if (!other || "gaveUp" in other) throw new Error("no first hold");
    delete process.env.EFSIM_TEST_LOCK_HELD;
    const commands = [1, 2].map((n) => [process.execPath, "-p", `${n}`]);
    const each = { commands, name: "chain", options: [], outDir: join(dir, "logs"), pollMs: 100 };
    // Its first line waits behind the holder until nothing fits: taken back, its ticket out of the queue. (Time enough to queue on a busy machine.)
    expect(await runEach({ ...each, budgetMs: 6000 })).toEqual({ failed: 0, left: 2 });
    expect(readdirSync(queueDir(lock)).filter((f) => f.endsWith(".json"))).toHaveLength(1);
    await other.release();
    expect(await runEach(each)).toEqual({ failed: 0, left: 0 });
    expect(readFileSync(join(dir, "logs/chain-1.log"), "utf8")).toMatch(/takes the place its stopped ticket left/);
    // A line expected longer than the budget left isn't queued: by --expect, else by its label's recorded runs.
    expect(await runEach({ ...each, name: "long", expected: 5000, budgetMs: 4000 })).toEqual({ failed: 0, left: 2 });
    writeFileSync(`${lock}.history.jsonl`, JSON.stringify({ key: "job:slow.ts", ms: 30 * MIN }) + "\n");
    expect(await runEach({ ...each, commands: [commands[0] as string[], ["node", "slow.ts"]], from: 2, name: "recorded", budgetMs: 20 * MIN })).toEqual({ failed: 0, left: 1 });
    expect(existsSync(join(dir, "logs/recorded-2.log"))).toBe(false);
    await expect(runEach({ ...each, from: 3 })).rejects.toThrow(/--from 3: the file holds 2/);
  }, testTimeout(60_000));

  // Round 154: "line 2 expected ~13 min", after line 1 had taken 70.
  it("with-lock --each says how many lines have time, and stops by the longer of what was expected and what a line took, naming that one", async () => {
    const said: string[] = [];
    vi.spyOn(process.stderr, "write").mockImplementation((text) => said.push(String(text)) > 0);
    const slow = [process.execPath, "-e", "setTimeout(() => {}, 4000)"];
    await runEach({ commands: [slow, slow], name: "slow", options: ["--kind", "single"], outDir: join(dir, "logs"), pollMs: 100, lanes: 1, expected: 1, budgetMs: 6500 });
    expect(said.join("")).toMatch(/line 2 no longer fits in .* \(a line of this file took .*\): the same call/);
    expect(said.join("")).not.toContain("has time for");
    said.length = 0;
    await runEach({ commands: [slow, slow, slow], from: 2, name: "early", options: [], outDir: join(dir, "logs"), pollMs: 100, expected: 40 * MIN, budgetMs: 30 * MIN });
    vi.restoreAllMocks();
    expect(said.join("")).toMatch(/one lane has time for 0 of the 2 line\(s\) in 30 min\n.*lines 2-3 no longer fit in 30 min \(line 2 expected ~40 min\)/);
  }, testTimeout(60_000));

  it("with-lock --each runs no more lines at once than --lanes allows, where more would get a turn", async () => {
    const times = join(dir, "times");
    const say = `const f = require("node:fs"), add = (w) => f.appendFileSync(${JSON.stringify(times)}, w); add("<"); setTimeout(() => add(">"), 1500)`;
    const each = { commands: [1, 2, 3].map(() => [process.execPath, "-e", say]), name: "lanes", options: ["--kind", "single", "--expect", "20"], outDir: join(dir, "logs"), pollMs: 50 };
    expect(await runEach({ ...each, lanes: 1 })).toEqual({ failed: 0, left: 0 });
    expect(readFileSync(times, "utf8")).toBe("<><><>");
    rmSync(times);
    // Each ends once two have run side by side, however long a busy machine takes to start the second; else after 20 s.
    const meet = `const f = require("node:fs"), t = ${JSON.stringify(times)}, end = Date.now() + 20000; f.appendFileSync(t, "<"); const wait = () => (f.readFileSync(t, "utf8").includes("<<") || Date.now() > end ? f.appendFileSync(t, ">") : setTimeout(wait, 50)); wait()`;
    await runEach({ ...each, commands: [1, 2, 3].map(() => [process.execPath, "-e", meet]) });
    expect(readFileSync(times, "utf8")).toContain("<<");
  }, testTimeout(60_000));

  it("with-lock --each refuses a line that needs a shell, and gives each line the options but the name", () => {
    expect(eachCommands(`# x\n\nnode a.ts --rows "scratch/a b.json"\n  npm run -s efsim -- search x\n`)).toEqual([["node", "a.ts", "--rows", "scratch/a b.json"], ["npm", "run", "-s", "efsim", "--", "search", "x"]]);
    expect(() => eachCommands("node a.ts > scratch/x")).toThrow(/line 1: `>` needs a shell/);
    expect(() => eachCommands("node a.ts\nFOO=1 node b.ts")).toThrow(/line 2: .*`env FOO=1 node b\.ts`/);
    expect(() => eachCommands("# nothing\n")).toThrow(/no command/);
    const words = ["--kind", "single", "--expect", "2", "--at", "HEAD", "--patch", "a.diff", "--set", "a.ts:X=1", "--keep"];
    const o = parseOptions([...words, "--name", "sweep", "--each", "f.txt"]);
    expect([o.each, optionWords(o), optionWords(o, "abc").slice(4, 6)]).toEqual(["f.txt", words, ["--at", "abc"]]);
    expect(() => parseOptions(["--each", "f.txt", "node", "x.ts"])).toThrow(/not with a command/);
    expect(() => parseOptions(["--out-dir", "d", "node", "x.ts"])).toThrow(/goes with --each/);
    expect(() => parseOptions(["--from", "2", "node", "x.ts"])).toThrow(/--from goes with --each/);
    expect(() => parseOptions(["--from", "0", "--each", "f.txt"])).toThrow(/1 or more/);
    expect(parseOptions(["--each", "f.txt", "--lanes", "2"]).lanes).toBe(2);
    expect(() => parseOptions(["--lanes", "2", "node", "x.ts"])).toThrow(/--lanes goes with --each/);
  });

  it("gives up the wait when its check says so, nothing held and its ticket gone", async () => {
    // Another holder: a flock on the main lane, with a live ticket ahead (this process's pid, claimed).
    const other = await holdLock(["other"], { kind: "premerge", who: "other", say: () => {} });
    if (!other || "gaveUp" in other) throw new Error("no first hold");
    delete process.env.EFSIM_TEST_LOCK_HELD; // the second taker is another premerge, not a nested command
    const second = await holdLock(["premerge", "suites logs"], { kind: "premerge", who: "test", say: () => {}, check: () => "the budget", checkEveryMs: 1500 }).catch((e: unknown) => e);
    expect(second).toEqual({ gaveUp: "the budget" });
    expect(existsSync(`${lock}.history.jsonl`)).toBe(false);
    await other.release();
    expect(readdirSync(queueDir(lock)).filter((f) => f.endsWith(".json"))).toHaveLength(0);
  }, testTimeout(30_000));
});
