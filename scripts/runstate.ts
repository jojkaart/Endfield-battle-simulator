// State files of long runs (scripts/snapshots.ts, premerge, scripts/measure.ts), so that after a container restart
// (which kills background jobs and their monitors without a word) an agent sees at once which run was in flight, for
// which code, and whether it finished: scratch/runs/<job>.json, one per job, rewritten by each run.
//
// The code is named by the commit and a hash of the uncommitted changes (tracked diff and untracked files' names), so
// a result can be matched to the code now on disk. Commit work in progress before a long run, and the commit alone
// names it.
//
// Usage: node scripts/runstate.ts                       every job's last run: started, code, finished / interrupted
//        node scripts/runstate.ts start <job> [note…]   (the scripts call these)
//        node scripts/runstate.ts end <job> <result>
//        node scripts/runstate.ts --where [base]      where this worktree stands, in one call (round 24, round 23's own
//                                                report point 2: a status check was a tail per log, a git call each):
//                                                its branch and HEAD, the commits beyond base (main by default), the
//                                                uncommitted files (hold-outs as a count), each job's last run with
//                                                the last lines of the file its output went to (recorded at its start
//                                                where stdout was a file) and its EFSIM-DONE line (STOPPED where its
//                                                process is gone without one: a Monitor on it waits forever, round
//                                                64), and how many other worktrees have work (--touching names their
//                                                files)
//        node scripts/runstate.ts --touching [base]   per other worktree (agents' .claude/worktrees/…, not scratch/at/),
//                                                the files its branch changed since its merge base with base (main
//                                                by default) and its uncommitted ones: what a parallel agent is in
//                                                (read-only; round 8: a refactor shrunk on a guess). Hold-out
//                                                fixtures only as a count.
//        node scripts/runstate.ts --rerun             the command line of each run a restart interrupted, one per line,
//                                                with a new output file each: start each in the Bash tool's background
//                                                mode with the 2 h limit and Monitor its EFSIM-DONE line (round 30, the
//                                                round-31 Liino report point 3: re-queuing two measures, team-ab and
//                                                smoke after a restart meant finding each one's options again)
//        node scripts/runstate.ts --holdout-reach <ref> [base]   a branch's reach into the hold-outs as counts: the
//                                                hold-out fixtures it changed since its merge base with base, and
//                                                whether it changed their verdict file (round 26: the documented
//                                                way to ask before a merge, never a path or a diff)
//        node scripts/runstate.ts --wait-ref <ref> [--from <commit>] [--limit <minutes>]   waits until <ref> (main by
//                                                default) moves off <commit> (its commit at the start by default), or
//                                                the limit (30 min) passes; checked every 15 s; last line `EFSIM-DONE
//                                                wait-ref moved|limit`. Start it in the Bash tool's background mode:
//                                                its end wakes the agent (round 52, the round-50-tools report point 4:
//                                                the paperwork agent's wait for the lead's merge of the other agent's
//                                                branch was a scratch polling script each round)
//        node scripts/runstate.ts wait <output file> [job] [--limit <minutes>]   blocks until the file holds
//                                                `EFSIM-DONE <job> ` (any EFSIM-DONE line without a job), the run
//                                                that writes it is STOPPED (its recorded process gone, the file quiet
//                                                a minute), or the limit (115 min) passes; checked every 15 s. It
//                                                prints the done line, then `EFSIM-DONE wait done|stopped|limit|
//                                                missing`; exit 0 a done line saying pass (or `exit 0`), 1 another
//                                                done line, 75 the limit (still running: call it again), 3 stopped or
//                                                no such file after 2 min. Start it in the Bash tool's background mode
//                                                with the 2 h limit: its own completion notice is the wake-up, past
//                                                Monitor's 30 min (round 66, the round-64-lint-premerge report point
//                                                3: a premerge 50 min in the queue outlived its Monitor). A sub-agent,
//                                                whose turn ends with its last reply, never gets that notice: it calls
//                                                `wait <file> <job> --limit 9.5` in the foreground, again on each exit
//                                                75, whose line says how far the run has got: the lock queue's
//                                                estimate or the tests' count (waitProgress; round 68, the
//                                                round-66-lock report point 1)
//        Every subcommand answers `<sub> --help` with its lines here and runs nothing (round 66, the
//        backlog-after-round-64 point 3: `start --help` recorded a run named --help).

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, readlinkSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { headerUsage, printSubcommandHelp, wantsHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const RUNS_DIR = join(ROOT, "scratch", "runs");

export interface RunState {
  readonly job: string;
  readonly started: string;
  /** The commit, and "+<hash>" of the uncommitted changes when there are any. */
  readonly code: string;
  readonly pid: number;
  readonly boot: string;
  readonly note?: string;
  readonly finished?: string;
  readonly result?: string;
  /** The file its stdout went to, where that was a regular file (a background run's redirect): `--where` tails it. */
  readonly out?: string;
  /** Its command line (`node <script> <args…>`, the script relative to the checkout), for `--rerun`. */
  readonly argv?: readonly string[];
}

/** This process's command line as `--rerun` prints it: node, the script relative to the checkout, its arguments. */
function commandLine(): string[] {
  const [script, ...args] = process.argv.slice(1);
  if (!script) return [];
  const rel = script.startsWith(`${ROOT}/`) ? script.slice(ROOT.length + 1) : script;
  return ["node", rel, ...args];
}

/** A shell word, quoted where it needs it (a regex, a space). */
const shellWord = (w: string) => (/^[\w@%+=:,./-]+$/.test(w) ? w : `'${w.replace(/'/g, "'\\''")}'`);

/** The regular file a file descriptor of this process writes to (Linux /proc), else undefined (a pipe, a terminal). */
function fdFile(fd: number): string | undefined {
  try {
    const target = readlinkSync(`/proc/self/fd/${fd}`);
    return target.startsWith("/") && existsSync(target) && statSync(target).isFile() ? target : undefined;
  } catch {
    return undefined;
  }
}

const git = (args: readonly string[]) => spawnSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 256 << 20 }).stdout ?? "";
const boot = () => (existsSync("/proc/sys/kernel/random/boot_id") ? readFileSync("/proc/sys/kernel/random/boot_id", "utf8").trim() : "");

/** The code on disk: the commit's short hash, plus a hash of the uncommitted changes when there are any. */
export function codeId(): string {
  const head = git(["rev-parse", "--short=9", "HEAD"]).trim();
  const diff = git(["diff", "HEAD", "--binary"]) + git(["ls-files", "--others", "--exclude-standard"]);
  return diff ? `${head}+${createHash("sha1").update(diff).digest("hex").slice(0, 8)}` : head;
}

const fileOf = (job: string) => join(RUNS_DIR, `${job.replace(/[^\w.-]/g, "_")}.json`);

export function startRun(job: string, note?: string, pid = process.pid): RunState {
  mkdirSync(RUNS_DIR, { recursive: true });
  const out = fdFile(1);
  const argv = pid === process.pid ? commandLine() : [];
  const s: RunState = { job, started: new Date().toISOString(), code: codeId(), pid, boot: boot(), ...(note ? { note } : {}), ...(out ? { out } : {}), ...(argv.length ? { argv } : {}) };
  writeFileSync(fileOf(job), JSON.stringify(s, null, 1) + "\n");
  return s;
}

export function endRun(job: string, result: string): void {
  const file = fileOf(job);
  const s = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as RunState) : { job, started: "?", code: "?", pid: 0, boot: "" };
  writeFileSync(file, JSON.stringify({ ...s, finished: new Date().toISOString(), result }, null, 1) + "\n");
}

function running(s: RunState): boolean {
  if (s.boot !== boot()) return false;
  try {
    process.kill(s.pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === "EPERM";
  }
}

/** A line per job's last run. */
export function describeRuns(now = codeId()): string[] {
  if (!existsSync(RUNS_DIR)) return ["no run recorded (scratch/runs/ is empty)"];
  return readdirSync(RUNS_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => {
      const s = JSON.parse(readFileSync(join(RUNS_DIR, f), "utf8")) as RunState;
      const state = s.finished ? `finished ${s.finished} (${s.result})` : running(s) ? "still running" : "interrupted: its process is gone (a container restart?); run it again";
      return `${s.job}: started ${s.started} at code ${s.code}${s.code === now ? " (the code now)" : `; the code now is ${now}`}${s.note ? `, ${s.note}` : ""}: ${state}`;
    });
}

/**
 * The runs a restart interrupted (their process gone, unfinished), each with its command line and a new output file
 * beside the old one, ready to start again; a run recorded without its command line says so.
 */
export function rerunLines(now = codeId(), dir = RUNS_DIR): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
    const s = JSON.parse(readFileSync(join(dir, f), "utf8")) as RunState;
    if (s.finished || running(s)) continue;
    const code = s.code === now ? "" : `  # it ran at code ${s.code}; the code now is ${now}`;
    if (!s.argv?.length) {
      out.push(`# ${s.job}: interrupted, recorded before runs kept their command line${s.note ? ` (${s.note})` : ""}`);
      continue;
    }
    const file = s.out ? s.out.replace(/(\.[a-z]+)?$/, (ext) => `-rerun${ext || ".log"}`) : `scratch/${s.job.replace(/[^\w.-]/g, "_")}-rerun.log`;
    out.push(`${s.argv.map(shellWord).join(" ")} > ${shellWord(file)} 2>&1${code}`);
  }
  return out;
}

/** A run's output file's last lines that aren't progress (`[n/m] …`), and its EFSIM-DONE line where it has one. */
export function tailOf(text: string, n = 3): { readonly last: readonly string[]; readonly done: string | null } {
  const lines = text.split("\n").filter((l) => l.trim() && !/^\[\d+\/\d+\]/.test(l));
  const done = lines.findLast((l) => /^EFSIM-DONE /.test(l)) ?? null;
  return { last: lines.filter((l) => !/^EFSIM-DONE /.test(l)).slice(-n), done };
}

/**
 * A run's output state for `--where`: its EFSIM-DONE line where it has one; else "STOPPED" when its process is gone
 * and it never finished (round 64, the round-63-gilberta-camille report point 2: Monitors were started again after a
 * summary on the files of runs already stopped), so a wait on it is plainly pointless.
 */
export function outputState(done: string | null, finished: string | undefined, live: boolean): string {
  if (done) return done;
  if (finished) return `no EFSIM-DONE line, finished (${finished})`;
  if (live) return "no EFSIM-DONE line yet (still running)";
  return "STOPPED: its process is gone and its output has no EFSIM-DONE line: a wait on this file never ends; stop its Monitor and start the run again (--rerun)";
}

/** `--where`: branch, HEAD, commits beyond `base`, uncommitted files, each run's state and tail, other worktrees with work. */
export function where(base = "main"): string[] {
  const branch = git(["rev-parse", "--abbrev-ref", "HEAD"]).trim();
  const head = git(["rev-parse", "--short=9", "HEAD"]).trim();
  const mb = git(["merge-base", base, "HEAD"]).trim();
  const ahead = mb ? git(["log", "--oneline", "--no-decorate", `${mb}..HEAD`]).split("\n").filter(Boolean) : [];
  const dirty = git(["status", "--porcelain", "--untracked-files=normal"]).split("\n").filter(Boolean).map((l) => l.slice(3));
  const out = [`${branch} at ${head}: ${ahead.length} commit(s) beyond ${base}${mb ? ` (merge base ${mb.slice(0, 9)})` : ""}`, ...ahead.slice(0, 8).map((l) => `  ${l}`), ...(ahead.length > 8 ? [`  … ${ahead.length - 8} more`] : [])];
  out.push(dirty.length ? `uncommitted: ${dirty.length} path(s)` : "uncommitted: none", ...shown(dirty).slice(0, 12).map((p) => `  ${p}`));
  out.push("runs (scratch/runs/):", ...describeRuns().map((l) => `  ${l}`));
  if (existsSync(RUNS_DIR)) {
    for (const f of readdirSync(RUNS_DIR).filter((x) => x.endsWith(".json")).sort()) {
      const s = JSON.parse(readFileSync(join(RUNS_DIR, f), "utf8")) as RunState;
      if (!s.out || !existsSync(s.out)) continue;
      const t = tailOf(readFileSync(s.out, "utf8"));
      out.push(`  ${s.job}'s output ${s.out}: ${outputState(t.done, s.result, !s.finished && running(s))}`, ...t.last.map((l) => `    ${l.slice(0, 200)}`));
    }
  }
  const again = rerunLines();
  if (again.length) out.push("interrupted runs to start again (each in the Bash tool's background mode, 2 h limit; Monitor its EFSIM-DONE line; --rerun prints these alone):", ...again.map((l) => `  ${l}`));
  const others = touching(base).filter((l) => !l.startsWith(" "));
  out.push(`other worktrees: ${others.join("; ")} (--touching names their files)`);
  return out;
}

/** Paths to print, a hold-out fixture's only as a count (CLAUDE.md, hold-out logs). */
function shown(paths: readonly string[]): string[] {
  const hidden = paths.filter((p) => p.startsWith("fixtures/holdout/")).length;
  return [...paths.filter((p) => !p.startsWith("fixtures/holdout/")), ...(hidden ? [`(${hidden} file(s) under fixtures/holdout/, not named)`] : [])];
}

/**
 * A branch's reach into the hold-outs, as counts only (round 26, the per-version data report point 4: a `git diff
 * --shortstat` over fixtures/holdout was refused as access to the hold-outs, and a merge brief had no documented way
 * to ask): the hold-out fixtures `ref` changed since its merge base with `base`, and whether it changed the hold-outs'
 * verdict file. Never a path or a diff.
 */
export function holdoutReach(ref: string, base = "main"): string {
  const mb = git(["merge-base", base, ref]).trim();
  if (!mb) return `holdout reach: no merge base of ${ref} and ${base}`;
  const n = git(["diff", "--name-only", mb, ref, "--", "fixtures/holdout"]).split("\n").filter(Boolean).length;
  const verdicts = git(["diff", "--name-only", mb, ref, "--", "tests/snapshots/log-verdicts-holdout.json"]).trim() !== "";
  return `holdout reach of ${ref} since its merge base with ${base} (${mb.slice(0, 9)}): ${n} file(s) under fixtures/holdout/ changed; the hold-outs' verdict file ${verdicts ? "changed" : "unchanged"} (counts only)`;
}

/** Per other worktree: its branch, the files it changed since its merge base with `base`, and its uncommitted ones. */
export function touching(base = "main", here = ROOT): string[] {
  const list = git(["worktree", "list", "--porcelain"]).split("\n\n").filter(Boolean);
  const out: string[] = [];
  let idle = 0;
  for (const block of list) {
    const dir = /^worktree (.+)$/m.exec(block)?.[1];
    const head = /^HEAD (\w+)$/m.exec(block)?.[1];
    const branch = /^branch refs\/heads\/(.+)$/m.exec(block)?.[1] ?? "(detached)";
    if (!dir || !head || resolve(dir) === resolve(here) || dir.includes("/scratch/at/")) continue;
    const mb = git(["merge-base", base, head]).trim();
    const committed = mb ? git(["diff", "--name-only", mb, head]).split("\n").filter(Boolean) : [];
    const dirty = spawnSync("git", ["status", "--porcelain"], { cwd: dir, encoding: "utf8" }).stdout?.split("\n").filter(Boolean).map((l) => l.slice(3)) ?? [];
    if (!committed.length && !dirty.length) {
      idle++;
      continue;
    }
    out.push(`${dir} (${branch} at ${head.slice(0, 9)}): ${committed.length} file(s) changed since ${base}${dirty.length ? `, ${dirty.length} uncommitted` : ""}`);
    for (const f of shown(committed)) out.push(`  ${f}`);
    for (const f of shown(dirty)) out.push(`  ${f} (uncommitted)`);
  }
  return [...out, `${out.length ? "and " : ""}${idle} other worktree(s) with nothing beyond ${base}`];
}

/** What `--wait-ref` needs from the world: the ref's commit, a pause, the clock (tests give their own). */
export interface WaitWorld {
  readonly rev: (ref: string) => string;
  readonly sleep: (ms: number) => Promise<void>;
  readonly now: () => number;
}

const realWorld: WaitWorld = {
  rev: (ref) => git(["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]).trim(),
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
  now: () => Date.now(),
};

/**
 * Waits until `ref` names another commit than `from` (its commit at the call by default) or `limitMs` passes, checking
 * every `everyMs`: "moved" with the new commit, or "limit". A ref that doesn't resolve is an error at once.
 */
export async function waitRef(ref: string, o: { readonly from?: string; readonly limitMs?: number; readonly everyMs?: number } = {}, world: WaitWorld = realWorld): Promise<{ readonly result: "moved" | "limit"; readonly from: string; readonly to: string }> {
  const start = world.rev(ref);
  if (!start) throw new Error(`--wait-ref ${ref}: not a commit`);
  const from = o.from ? world.rev(o.from) || o.from : start;
  const limit = o.limitMs ?? 30 * 60_000;
  const every = o.everyMs ?? 15_000;
  const t0 = world.now();
  for (;;) {
    const at = world.rev(ref);
    if (at && at !== from) return { result: "moved", from, to: at };
    const left = limit - (world.now() - t0);
    if (left <= 0) return { result: "limit", from, to: at };
    await world.sleep(Math.min(every, left));
  }
}

/** `--wait-ref`'s options: the ref (main by default), --from and --limit (minutes). */
export function waitOptions(args: readonly string[]): { readonly ref: string; readonly from?: string; readonly limitMs: number } {
  const value = (flag: string) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const flagged = new Set(["--from", "--limit"].flatMap((f) => {
    const i = args.indexOf(f);
    return i >= 0 ? [i, i + 1] : [];
  }));
  const ref = args.find((a, i) => !flagged.has(i) && !a.startsWith("--")) ?? "main";
  const limit = value("--limit");
  const minutes = limit === undefined ? 30 : Number(limit);
  if (!(minutes > 0)) throw new Error(`--limit ${limit}: minutes, a positive number`);
  const from = value("--from");
  return { ref, ...(from ? { from } : {}), limitMs: minutes * 60_000 };
}

/** What `wait` needs from the world: the file's text and age, the run recorded as writing it, a pause, the clock. */
export interface DoneWorld {
  readonly read: (file: string) => string | null;
  /** Milliseconds since the file last changed, null when it doesn't exist. */
  readonly age: (file: string) => number | null;
  /** The newest run recorded as writing its stdout to the file: whether its process lives, and its result. */
  readonly runOf: (file: string) => { readonly live: boolean; readonly finished?: string; readonly job: string } | undefined;
  readonly sleep: (ms: number) => Promise<void>;
  readonly now: () => number;
}

const doneWorld: DoneWorld = {
  read: (file) => (existsSync(file) ? readFileSync(file, "utf8") : null),
  age: (file) => (existsSync(file) ? Date.now() - statSync(file).mtimeMs : null),
  runOf: (file) => {
    if (!existsSync(RUNS_DIR)) return undefined;
    const want = resolve(file);
    const runs = readdirSync(RUNS_DIR)
      .filter((f) => f.endsWith(".json"))
      .map((f) => JSON.parse(readFileSync(join(RUNS_DIR, f), "utf8")) as RunState)
      .filter((s) => s.out && resolve(s.out) === want)
      .sort((a, b) => a.started.localeCompare(b.started));
    const s = runs.at(-1);
    return s ? { job: s.job, live: !s.finished && running(s), ...(s.finished ? { finished: s.result ?? "?" } : {}) } : undefined;
  },
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
  now: () => Date.now(),
};

/** The last `EFSIM-DONE <job> …` line of a text (any EFSIM-DONE line without a job), else null. */
export function doneLineOf(text: string, job?: string): string | null {
  const re = job ? new RegExp(`^EFSIM-DONE ${job.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\s|$)`) : /^EFSIM-DONE \S/;
  return text.split("\n").findLast((l) => re.test(l)) ?? null;
}

/** A done line's verdict as an exit code: 0 for `pass` or with-lock's `exit 0`, 1 for anything else. */
export function doneExit(line: string): number {
  const words = line.trim().split(/\s+/).slice(2);
  return words[0] === "pass" || (words[0] === "exit" && words[1] === "0") ? 0 : 1;
}

export interface WaitDone {
  readonly result: "done" | "stopped" | "limit" | "missing";
  /** The done line (done), why it stopped, or the file's last line (limit). */
  readonly line: string;
}

/**
 * `wait`: blocks until `file` holds `EFSIM-DONE <job> ` (round 66, the round-64-lint-premerge report point 3: a run
 * waiting 50 min in the lock's queue outlived Monitor's 30 min), the run recorded as writing it is gone without one
 * (its process dead, or finished, and the file quiet `quietMs`: a run that just started may not have recorded itself
 * yet), the file is still missing after `missingMs`, or `limitMs` passes.
 */
export async function waitDone(file: string, job: string | undefined, o: { readonly limitMs?: number; readonly everyMs?: number; readonly quietMs?: number; readonly missingMs?: number } = {}, world: DoneWorld = doneWorld): Promise<WaitDone> {
  const limit = o.limitMs ?? 115 * 60_000;
  const every = o.everyMs ?? 15_000;
  const quiet = o.quietMs ?? 60_000;
  const missing = o.missingMs ?? 2 * 60_000;
  const t0 = world.now();
  for (;;) {
    const text = world.read(file);
    const waited = world.now() - t0;
    if (text !== null) {
      const done = doneLineOf(text, job);
      if (done) return { result: "done", line: done };
      const run = world.runOf(file);
      const age = world.age(file) ?? 0;
      if (run && !run.live && age >= quiet)
        return { result: "stopped", line: run.finished ? `its run ${run.job} finished (${run.finished}) without an EFSIM-DONE ${job ?? ""} line` : `STOPPED: its run ${run.job}'s process is gone and the file has no EFSIM-DONE ${job ?? ""} line: start the run again (node scripts/runstate.ts --rerun)` };
    } else if (waited >= missing) return { result: "missing", line: `no file ${file} after ${Math.round(waited / 1000)} s` };
    const left = limit - waited;
    if (left <= 0) {
      const last = (text ?? "").split("\n").filter((l) => l.trim()).at(-1) ?? "";
      return { result: "limit", line: last };
    }
    await world.sleep(Math.min(every, left));
  }
}

/** `wait`'s arguments: the file, the job (optional), --limit (minutes). */
export function waitDoneOptions(args: readonly string[]): { readonly file: string; readonly job?: string; readonly limitMs: number } {
  const i = args.indexOf("--limit");
  const limit = i >= 0 ? args[i + 1] : undefined;
  const plain = args.filter((a, k) => !(i >= 0 && (k === i || k === i + 1)));
  const unknown = plain.find((a) => a.startsWith("--"));
  if (unknown) throw new Error(`wait: unknown option ${unknown}`);
  const [file, job, extra] = plain;
  if (!file || extra !== undefined) throw new Error("usage: node scripts/runstate.ts wait <output file> [job] [--limit <minutes>]");
  const minutes = limit === undefined ? 115 : Number(limit);
  if (!(minutes > 0)) throw new Error(`--limit ${limit}: minutes, a positive number`);
  return { file, ...(job ? { job } : {}), limitMs: minutes * 60_000 };
}

const WAIT_EXIT = { stopped: 3, missing: 3, limit: 75 } as const;

/**
 * How far a waited run has got, from its output (round 68, the round-66-lock report point 1: a sub-agent called
 * `wait --limit 9.5` seven times in the foreground, each exit-75 line a queue heartbeat or a vitest line, never how
 * many calls were left): the newer of the lock queue's last heartbeat ("in the lock's queue, estimated ~n min more")
 * and the progress reporter's last count ("tests: 295 of 348 files"), or undefined when the output has neither.
 */
export function waitProgress(text: string): string | undefined {
  const lines = text.split("\n");
  for (let i = lines.length - 1; i >= 0; i--) {
    const l = lines[i] as string;
    const queue = /waiting (\S+(?: \S+)?) for the test lock.*?estimated (~\S+(?: min)?) more/.exec(l);
    if (queue) return `in the lock's queue for ${queue[1]}, estimated ${queue[2]} more`;
    const count = /^\[(\d+)\/(\d+|\?)\] /.exec(l);
    if (count) return `tests: ${count[1]} of ${count[2]} files done`;
  }
  return undefined;
}

async function main(argv: string[]): Promise<number> {
  const [cmd, job, ...rest] = argv;
  if (wantsHelp(argv)) {
    // printSubcommandHelp answered every subcommand the header names; anything else with --help acts on nothing.
    process.stdout.write(headerUsage(import.meta.url) + "\n");
    return 0;
  }
  if (cmd === "wait") {
    let o: ReturnType<typeof waitDoneOptions>;
    try {
      o = waitDoneOptions(argv.slice(1));
    } catch (e) {
      process.stderr.write(`runstate: ${(e as Error).message}\n`);
      return 2;
    }
    process.stdout.write(`runstate: waiting for EFSIM-DONE ${o.job ?? "<any job>"} in ${o.file} (at most ${o.limitMs / 60_000} min, checked every 15 s)\n`);
    const r = await waitDone(o.file, o.job, o);
    const progress = r.result === "limit" ? waitProgress(readFileSync(o.file, "utf8")) : undefined;
    process.stdout.write(`${r.result === "limit" ? `runstate: no done line after ${o.limitMs / 60_000} min; still running${progress ? ` (${progress})` : ""}: call it again${r.line ? `; its last line: ${r.line.slice(0, 200)}` : ""}` : r.line}\n`);
    process.stdout.write(`EFSIM-DONE wait ${r.result}\n`);
    return r.result === "done" ? doneExit(r.line) : WAIT_EXIT[r.result];
  }
  if (cmd === "--wait-ref") {
    const o = waitOptions(argv.slice(1));
    process.stdout.write(`runstate: waiting for ${o.ref} to move${o.from ? ` off ${o.from}` : ""} (at most ${o.limitMs / 60_000} min, checked every 15 s)\n`);
    const r = await waitRef(o.ref, o);
    process.stdout.write(r.result === "moved" ? `runstate: ${o.ref} moved ${r.from.slice(0, 9)} → ${r.to.slice(0, 9)}\n` : `runstate: ${o.ref} still at ${r.from.slice(0, 9)} after ${o.limitMs / 60_000} min; run it again to go on waiting\n`);
    process.stdout.write(`EFSIM-DONE wait-ref ${r.result}\n`);
    return 0;
  }
  if (cmd === "--where") {
    process.stdout.write(where(job).join("\n") + "\n");
    return 0;
  }
  if (cmd === "--touching") {
    process.stdout.write(touching(job).join("\n") + "\n");
    return 0;
  }
  if (cmd === "--rerun") {
    const lines = rerunLines();
    process.stdout.write(lines.length ? `${lines.join("\n")}\n` : "no interrupted run (scratch/runs/): nothing to start again\n");
    return 0;
  }
  if (cmd === "--holdout-reach" && job) {
    process.stdout.write(holdoutReach(job, rest[0]) + "\n");
    return 0;
  }
  if (cmd === "start" && job) startRun(job, rest.join(" ") || undefined, process.ppid);
  else if (cmd === "end" && job && rest[0]) endRun(job, rest[0]);
  else if (cmd === undefined) process.stdout.write(describeRuns().join("\n") + "\n");
  else {
    process.stderr.write("usage: node scripts/runstate.ts [start <job> [note…] | end <job> <result> | wait <output file> [job] [--limit <minutes>] | --where [base] | --rerun | --touching [base] | --holdout-reach <ref> [base] | --wait-ref [ref] [--from <commit>] [--limit <minutes>]]\n");
    return 2;
  }
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printSubcommandHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  void main(process.argv.slice(2)).then((c) => (process.exitCode = c));
}
