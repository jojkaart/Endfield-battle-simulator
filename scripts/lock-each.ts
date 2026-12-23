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
// stops queueing once another line no longer fits its budget and ends "partial"; the same call again leaves out the
// lines whose log says they passed at this code (passedLine).
//
// Usage: a library (scripts/with-lock.ts --each); no command of its own.

import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { closeSync, mkdirSync, openSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { snapshotCommit } from "./at-commit.ts";
import { pathWords } from "./copy-outputs.ts";
import { commandWords, shellOperator } from "./shell-words.ts";
import { liveTickets, queueDir, testLockFile } from "./testlock.ts";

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

/** The code a line's log says it passed at (with-lock's own line for these words); undefined when it didn't pass. */
export function passedAt(log: string, words: readonly string[]): string | undefined {
  const start = `with-lock: ${words.join(" ")}: exit 0 at `;
  return log.split("\n").findLast((l) => l.startsWith(start))?.slice(start.length).split(" ")[0];
}

/**
 * Whether a line passed before at this code: its log says so, at a commit of the same tree (a snapshot commit of an
 * unchanged tree is another commit) and the same patches or uncommitted changes, and no file it names is newer.
 */
function passedLine(log: string, words: readonly string[], code: string): boolean {
  const mtime = (f: string) => statSync(f, { throwIfNoEntry: false })?.mtimeMs ?? 0;
  const ran = mtime(log) ? passedAt(readFileSync(log, "utf8"), words) : undefined;
  if (ran === undefined) return false;
  const byTree = (c: string) => c.replace(/^[0-9a-f]+/, (commit) => spawnSync("git", ["rev-parse", `${commit}^{tree}`], { cwd: ROOT, encoding: "utf8" }).stdout.trim());
  return byTree(ran) === byTree(code) && pathWords(words, process.cwd()).every((w) => mtime(resolve(w)) <= mtime(log));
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
  /** The code the lines run (with-lock's word for it, `exit 0 at <code>`). */
  readonly code: string;
  /** A line's expected run (--expect), until a longer one has ended (ms). */
  readonly expected?: number;
  /** EACH_BUDGET_MS by default. */
  readonly budgetMs?: number;
  /** How often a queued line's ticket is looked at (ms). */
  readonly pollMs?: number;
}

/** Runs the lines (the header's pacing) and returns how many failed and how many the budget left; its lines on stderr, each command's output in its log. */
export async function runEach(o: EachOptions): Promise<{ readonly failed: number; readonly left: number }> {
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
  let longest = o.expected ?? 0;
  const fits = () => performance.now() - started + longest <= (o.budgetMs ?? EACH_BUDGET_MS);
  let left = 0;
  for (const [i, words] of o.commands.entries()) {
    if (stopped) break;
    const name = `${o.name}-${i + 1}`;
    const log = join(o.outDir, `${name}.log`);
    if (passedLine(log, words, o.code)) {
      say(`[${i + 1}/${o.commands.length}] passed before at this code, not run again (${relative(process.cwd(), log)}: remove it to run it)`);
      continue;
    }
    if (left || !fits()) {
      left++;
      continue;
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
        left++;
        child.kill("SIGTERM");
      } else await wait(o.pollMs ?? 1000);
    }
  }
  if (left) say(`${left} line(s) no longer fit in ${Math.round((o.budgetMs ?? EACH_BUDGET_MS) / 60_000)} min: the same call again runs them`);
  await Promise.all(ends);
  process.off("SIGTERM", onSignal).off("SIGINT", onSignal);
  if (stopped) await new Promise(() => {});
  say(`${o.commands.length - failed.length - left} of ${o.commands.length} passed in ${((performance.now() - started) / 60_000).toFixed(1)} min${failed.length ? `; failed: ${failed.join(", ")}` : ""}; logs in ${relative(process.cwd(), o.outDir) || "."}`);
  return { failed: failed.length, left };
}
