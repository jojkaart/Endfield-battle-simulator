// `with-lock --each <file>`: a file of commands, one ticket each, from one call.
//
// Round 84 (the round-80-slot-swap report point 5): 27 one-minute searches needed 27 background calls of the same
// 400-character line, since one job per wrap keeps the queue fair (a batch script holds the lock for all of it), and
// were paced by hand so that another agent's premerge wouldn't wait behind them. Here each line is a with-lock of its
// own, and the next one queues only once the one before has its turn: a worktree never has more than one of them
// waiting, others' jobs go between them, and single-threaded ones still run side by side.
//
// Round 110 (the round-88-casual-lists report point 4, the round-93-player-delays report point 2, the
// round-98-searches report point 4: chains killed at the Bash tool's 2 h limit, a running half hour with them): it
// stops queueing once another line no longer fits its budget, ends "partial" and names the first line left, where
// `--from <n>` goes on.
//
// Round 145 (the round-141 report point 2): `--lanes <n>` holds a sweep of long jobs to its share of the lock's three lanes.
//
// Usage: a library (scripts/with-lock.ts --each); no command of its own.

import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { closeSync, mkdirSync, openSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { snapshotCommit } from "./at-commit.ts";
import { jobLabel, minutes, singleLane } from "./lockqueue.ts";
import { commandWords, shellOperator } from "./shell-words.ts";
import { liveTickets, lockHistory, queueDir, testLockFile } from "./testlock.ts";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const WITH_LOCK = join(ROOT, "scripts", "with-lock.ts");

/** A file's commands: a line each, blank lines and `#` lines left out. Throws on a line that needs a shell. */
export function eachCommands(text: string): string[][] {
  const out: string[][] = [];
  text.split("\n").forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;
    const op = shellOperator(line);
    if (op !== undefined) throw new Error(`--each line ${i + 1}: \`${op}\` needs a shell, and each line is one command run without one (its output is in its own log): ${line}`);
    const words = commandWords(line);
    if (/^[A-Za-z_]\w*=/.test(words[0] as string)) throw new Error(`--each line ${i + 1}: a variable before the command needs a shell: \`env ${line}\``);
    out.push(words);
  });
  if (!out.length) throw new Error("--each: the file holds no command");
  return out;
}

/** The ref every line's `--at` copy is made of: `worktree` and a branch name read once, so a later line runs the first one's code. */
export function pinnedRef(at: string, root = ROOT): string {
  if (at === "worktree") return snapshotCommit(root).commit;
  const r = spawnSync("git", ["rev-parse", "--verify", `${at}^{commit}`], { cwd: root, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`--each --at ${at}: not a commit`);
  return r.stdout.trim();
}


const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Under the Bash tool's 2 h limit, as premerge's budget. */
export const EACH_BUDGET_MS = 110 * 60_000;

export interface EachOptions {
  readonly commands: readonly (readonly string[])[];
  /** Each line's ticket and log are `<name>-<n>`, n from 1. */
  readonly name: string;
  /** with-lock's own options, the same for every line (no --name). */
  readonly options: readonly string[];
  readonly outDir: string;
  /** How many lines may be queued or running at once (--lanes); as many as get a turn by default. */
  readonly lanes?: number;
  /** The first line to run (--from), 1 by default. */
  readonly from?: number;
  /** Each line's expected run (--expect, ms), else its label's recorded runs. */
  readonly expected?: number;
  /** EACH_BUDGET_MS by default. */
  readonly budgetMs?: number;
  /** How often a queued line's ticket is looked at (ms). */
  readonly pollMs?: number;
}

/** Runs the lines (the header's pacing) and returns how many failed and how many the budget left; its lines on stderr, each command's output in its log. */
export async function runEach(o: EachOptions): Promise<{ readonly failed: number; readonly left: number }> {
  const [from, total, budget, history] = [o.from ?? 1, o.commands.length, o.budgetMs ?? EACH_BUDGET_MS, lockHistory()];
  if (from > total) throw new Error(`--from ${from}: the file holds ${total} command(s)`);
  const say = (l: string) => process.stderr.write(`with-lock --each ${o.name}: ${l}\n`);
  mkdirSync(o.outDir, { recursive: true });
  const running = new Set<ChildProcess>();
  const failed: string[] = [];
  const lock = testLockFile();
  let stopped = false;
  const onSignal = (sig: NodeJS.Signals) => {
    stopped = true;
    // Each line's with-lock releases its ticket, stops its command and says `killed` in its log.
    for (const c of running) c.kill("SIGTERM");
    void Promise.race([Promise.all([...running].map((c) => new Promise<void>((r) => c.once("exit", () => r())))), wait(5000)]).then(() => {
      process.stderr.write(`EFSIM-DONE ${o.name} killed\n`);
      process.exit(sig === "SIGINT" ? 130 : 143);
    });
  };
  process.on("SIGTERM", onSignal).on("SIGINT", onSignal);
  const ends: Promise<void>[] = [];
  const started = performance.now();
  let longest = 0;
  let left = 0;
  const expectedOf = (words: readonly string[]) => singleLane(history, jobLabel(words), undefined, o.expected).expected ?? 0;
  const mine = o.commands.slice(from - 1).map(expectedOf);
  let sum = 0;
  const fitting = mine.filter((ms) => (sum += ms) <= budget).length;
  if (fitting < mine.length) say(`by earlier runs or --expect, one lane has time for ${fitting} of the ${mine.length} line(s) in ${minutes(budget)}`);
  for (const [i, words] of o.commands.entries()) {
    while (running.size >= (o.lanes ?? Infinity)) await wait(o.pollMs ?? 1000);
    if (stopped || left) break;
    if (i + 1 < from) continue;
    const name = `${o.name}-${i + 1}`;
    const log = join(o.outDir, `${name}.log`);
    // Expected as long as its label's runs (with-lock's own estimate), and as this file's longest line so far.
    const expected = expectedOf(words);
    const fits = () => performance.now() - started + Math.max(longest, expected) <= budget;
    const leave = () => {
      left = total - i;
      const why = longest > expected ? ` (a line of this file took ${minutes(longest)})` : expected ? ` (line ${i + 1} expected ~${minutes(expected)})` : "";
      say(`${left > 1 ? `lines ${i + 1}-${total} no longer fit` : `line ${total} no longer fits`} in ${minutes(budget)}${why}: the same call with \`--from ${i + 1}\` runs them`);
    };
    if (!fits()) {
      leave();
      break;
    }
    const fd = openSync(log, "w");
    const child = spawn(process.execPath, [WITH_LOCK, "--name", name, ...o.options, ...words], { cwd: process.cwd(), stdio: ["ignore", fd, fd] });
    closeSync(fd);
    running.add(child);
    say(`[${i + 1}/${o.commands.length}] queued: ${words.join(" ")} (${relative(process.cwd(), log)})`);
    let over = false;
    let claimed: number | undefined;
    ends.push(
      new Promise<void>((done) => {
        const end = (code: number | null) => {
          if (over) return;
          over = true;
          running.delete(child);
          if (claimed !== undefined) longest = Math.max(longest, performance.now() - claimed);
          else if (left) return done();
          if (code !== 0) failed.push(name);
          say(`[${i + 1}/${o.commands.length}] ${name}: exit ${code ?? "?"}`);
          done();
        };
        child.on("exit", end).on("error", () => end(127));
      }),
    );
    // The next line queues once this one has its turn (its ticket claimed), or ended. Without a lock, one after another.
    while (!over && claimed === undefined && !left) {
      if (lock && liveTickets(queueDir(lock)).some((t) => t.ticket.pid === child.pid && t.ticket.claimed !== undefined)) claimed = performance.now();
      else if (lock && !fits()) {
        leave();
        child.kill("SIGTERM");
      } else await wait(o.pollMs ?? 1000);
    }
  }

  await Promise.all(ends);
  process.off("SIGTERM", onSignal).off("SIGINT", onSignal);
  if (stopped) await new Promise(() => {});
  const ran = total - (from - 1) - left;
  say(`${ran - failed.length} of ${ran} passed in ${((performance.now() - started) / 60_000).toFixed(1)} min${failed.length ? `; failed: ${failed.join(", ")}` : ""}; logs in ${relative(process.cwd(), o.outDir) || "."}`);
  return { failed: failed.length, left };
}
