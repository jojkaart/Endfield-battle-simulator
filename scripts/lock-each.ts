// `with-lock --each <file>`: a file of commands, one ticket each, from one call.
//
// Round 84 (the round-80-slot-swap report point 5): 27 one-minute searches needed 27 background calls of the same
// 400-character line, since one job per wrap keeps the queue fair (a batch script holds the lock for all of it), and
// were paced by hand so that another agent's premerge wouldn't wait behind them. Here each line is a with-lock of its
// own, and the next one queues only once the one before has its turn: a worktree never has more than one of them
// waiting, others' jobs go between them, and single-threaded ones still run side by side.
//
// Usage: a library (scripts/with-lock.ts --each); no command of its own.

import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { closeSync, mkdirSync, openSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { snapshotCommit } from "./at-commit.ts";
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

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export interface EachOptions {
  readonly commands: readonly (readonly string[])[];
  /** Each line's ticket and log are `<name>-<n>`, n from 1. */
  readonly name: string;
  /** with-lock's own options, the same for every line (no --name). */
  readonly options: readonly string[];
  readonly outDir: string;
  /** How often a queued line's ticket is looked at (ms). */
  readonly pollMs?: number;
}

/** Runs the lines (the header's pacing) and returns how many failed; its lines on stderr, each command's output in its log. */
export async function runEach(o: EachOptions): Promise<number> {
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
  for (const [i, words] of o.commands.entries()) {
    if (stopped) break;
    const name = `${o.name}-${i + 1}`;
    const log = join(o.outDir, `${name}.log`);
    const fd = openSync(log, "w");
    const child = spawn(process.execPath, [WITH_LOCK, "--name", name, ...o.options, ...words], { cwd: process.cwd(), stdio: ["ignore", fd, fd] });
    closeSync(fd);
    running.add(child);
    say(`[${i + 1}/${o.commands.length}] queued: ${words.join(" ")} (${relative(process.cwd(), log)})`);
    let over = false;
    ends.push(
      new Promise<void>((done) => {
        const end = (code: number | null) => {
          if (over) return;
          over = true;
          running.delete(child);
          if (code !== 0) failed.push(name);
          say(`[${i + 1}/${o.commands.length}] ${name}: exit ${code ?? "?"}`);
          done();
        };
        child.on("exit", end).on("error", () => end(127));
      }),
    );
    // The next line queues once this one has its turn (its ticket claimed), or ended. Without a lock, one after another.
    while (!over && !(lock && liveTickets(queueDir(lock)).some((t) => t.ticket.pid === child.pid && t.ticket.claimed !== undefined))) await wait(o.pollMs ?? 1000);
  }
  await Promise.all(ends);
  process.off("SIGTERM", onSignal).off("SIGINT", onSignal);
  if (stopped) await new Promise(() => {});
  say(`${o.commands.length - failed.length} of ${o.commands.length} passed in ${((performance.now() - started) / 60_000).toFixed(1)} min${failed.length ? `; failed: ${failed.join(", ")}` : ""}; logs in ${relative(process.cwd(), o.outDir) || "."}`);
  return failed.length;
}
