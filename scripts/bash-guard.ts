// A guard for the shell commands agents run: refuses the forms CLAUDE.md forbids because they damage text silently, a
// heredoc and an inline interpreter script over several lines or with backticks (`python3 -c "…"`, `node -e`, `perl
// -e`, `bash -c`). In a double-quoted argument the shell runs every `code span` of a Markdown text as a command and
// puts its output in its place: round 8's fight totals wrote "the  assumption ()" into docs/open-problems.md that way,
// and three agent rounds in four had one such command slip through, the rule notwithstanding. The safe forms: a file
// written with the Write tool, then one plain command (`node scratch/x.ts`, `python3 -I scratch/x.py`), and for text
// edits `node scripts/edit.ts <edits file>`.
//
// As a Claude Code PreToolUse hook on Bash (the owner wires it in .claude/settings.json; agents don't edit those):
//   { "hooks": { "PreToolUse": [ { "matcher": "Bash", "hooks": [ { "type": "command", "command": "node scripts/bash-guard.ts" } ] } ] } }
// it reads the tool call's JSON on stdin and exits 2 with the reason on stderr (the call is refused, the agent reads
// why), else 0. By hand: node scripts/bash-guard.ts --check '<command>' (prints the reason, exit 1; "ok", exit 0), or
// --check-file <file> for a command written to a file with the Write tool (round 16, round 15's own report point 1: a
// forbidden form passed to --check as an argument gets the whole call refused by the harness before the guard runs).
// A refused call runs nothing, its other commands included: the refusal says so for a chained one.
//
// It also refuses `git commit -F <file>` while the file still holds HEAD's own message (round 18, round 17's own report
// point 1: the file-based commit form committed a change under the previous commit's message, the next one written
// only in the agent's head). One `git log -1` per commit; nothing else runs git.
//
// And a foreground zmdlogs view that takes the test lock (round 48, the round-46-structure report point 4: `zmdlogs
// decisions --all` waited in the lock's queue behind an identity run until the Bash call timed out at 120 s): a
// replaying view given --all or more than ten fixtures (packages/cli viewlock.ts viewLockKind) outside the Bash
// tool's background mode (the hook's `run_in_background`) is refused with the background form. Only a command naming
// `efsim … zmdlogs <view>` (or the CLI's main.ts) with --all or many fixture ids loads the CLI's view list. Round 50
// (the round-49-mismatched-kits report point 4: a foreground `zmdlogs hits --all --json` ran past 600 s): a view that
// reads the hit-record cache (no lock) is refused too when the logs the cache lacks would take more than viewlock.ts
// CACHED_FOREGROUND_MINUTES to replay (cachedWork), the estimate in the message.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { printHelp } from "./usage.ts";

const SAFE = "Write the text with the Write tool into scratch/ and run that file with one plain command (node scratch/x.ts, python3 -I scratch/x.py); text replacements: node scripts/edit.ts <edits file> (its header has the format). CLAUDE.md, \"Worktrees and sub-agents\".";

/** An inline interpreter script's flag: python -c, node -e / --eval / -p, perl / ruby -e, sh / bash -c. */
const INLINE = /(?:^|[\s;&|(])(?:python3?|node|perl|ruby|(?:ba|z)?sh)(?:\s+-[A-Za-z]+)*\s+(?:-c|-e|--eval|-p)(?=\s)/;
/** A heredoc (<<WORD, <<-WORD, <<'WORD', <<"WORD"), not a here-string (<<<). */
const HEREDOC = /(?:^|[^<])<<-?\s*(?:'[^']+'|"[^"]+"|\\?[A-Za-z_][\w.-]*)/;

/** Whether the command has a backtick the shell would run: outside single quotes and not escaped. */
export function liveBacktick(command: string): boolean {
  let single = false;
  for (let i = 0; i < command.length; i++) {
    const c = command[i];
    if (c === "\\" && !single) i++;
    else if (c === "'") single = !single;
    else if (c === "`" && !single) return true;
  }
  return false;
}

/**
 * Whether the command is a `sed -i` whose script (any quoted argument: `-e '108a\…'` beside `-e '8s|a|b|'`, round 35,
 * the round-34-friction report point 3: a `|` in the other expression hid it from the one-expression test) holds an
 * insert, append or change command with a backslash, at a line, `$`, a /regex/ address or none.
 */
export function sedInsertion(command: string): boolean {
  if (!/(?:^|[\s;&|(])sed\b[^\n]*\s-i/.test(command)) return false;
  return [...command.matchAll(/'([^']*)'|"([^"]*)"/g)].some((m) => /(?:^|[;\s{}])(?:\d+(?:,\d+)?|\$|\/(?:\\.|[^/])*\/)?\s*[aic]\\/.test(m[1] ?? m[2] ?? ""));
}

/** Why the command is refused, or undefined. */
export function refusal(command: string): string | undefined {
  // Text inside single quotes can hold "<<" harmlessly only as data; a heredoc there is rare enough to refuse too.
  if (HEREDOC.test(command)) return `a heredoc (CLAUDE.md forbids it: the guard judges the whole text, and a shell expands $ and backticks in an unquoted one). ${SAFE}`;
  if (INLINE.test(command)) {
    if (command.includes("\n")) return `an inline script over several lines (python3 -c / node -e / bash -c with a newline: CLAUDE.md forbids it). ${SAFE}`;
    if (command.includes("`")) return `an inline script with a backtick (in double quotes the shell runs it as a command and puts its output in the text: how docs/open-problems.md got "the  assumption ()"). ${SAFE}`;
  }
  // A commit message typed into the command (round 9's own slip: a multi-line `git commit -m "…"` with code spans).
  if (/(?:^|[\s;&|])git\s+commit\b[^\n]*\s-[a-zA-Z]*m\b/.test(command) && command.includes("\n")) return `a multi-line commit message in the command (CLAUDE.md: write scratch/msg.txt with the Write tool, then git commit -F scratch/msg.txt -- <paths>)`;
  // sed's insert, append or change commands (`sed -i '288a\ …'`): the harness's worktree check refuses them as "too
  // complex to verify" (alesh-rare-fin report point 4), so say the way that works before that refusal does.
  if (sedInsertion(command)) return `a sed insertion (a, i or c with a backslash: the harness refuses it as too complex to verify). A line inserted or changed in a file: the Edit tool, or several at once: node scripts/edit.ts <edits file> (its header has the format)`;
  // Backtick substitution anywhere outside single quotes: in a message or a doc's text it runs the span as a command.
  if (liveBacktick(command)) return `a backtick the shell would run as a command (outside single quotes): Markdown code spans in an argument become their command's output. ${SAFE}`;
  return holdoutRefusal(command);
}

/**
 * The paths that hold the hold-outs or their raw details (round 32, the round-33-stages report point 1: `ls … | head`
 * on node_modules/.cache/efsim/zmdlogs/ printed hold-out battle ids, and no guard knew the path): the raw-detail cache
 * (every cached battle's detail, the hold-outs' too: btl_upload_<id>.json), the hold-out fixtures and their verdicts.
 */
const RAW_CACHE = /\.cache\/efsim\/zmdlogs|btl_upload/;
const HOLDOUT_PATHS = /fixtures\/holdout|log-verdicts-holdout\.json/g;
/** A recursive listing or search rooted at an ancestor of the raw cache (node_modules/.cache, node_modules/.cache/efsim). */
const CACHE_ANCESTOR = /(?:^|[\s;&|(])(?:find|tree|ls\s+(?:-\w+\s+)*-\w*R\w*|grep\s+-\w*r\w*|rg)\b[^\n;&|]*\s['"]?(?:\S*\/)?(?:node_modules\/)?\.cache(?:\/efsim)?\/?['"]?(?=[\s;&|)]|$)/;

/** Why a command naming a hold-out path is refused, or undefined (an excluding pathspec, `git add`, a quiet commit). */
export function holdoutRefusal(command: string): string | undefined {
  if (RAW_CACHE.test(command) || CACHE_ANCESTOR.test(command)) return `a command naming the raw-detail cache (node_modules/.cache/efsim/zmdlogs/: every cached battle's raw detail, the hold-outs' too; listing it prints hold-out battle ids). One development log's raw detail: efsim zmdlogs raw <fixture> (--buffs, --events, --lanes), never the cache's files. CLAUDE.md, the hold-out paragraph.`;
  const quietGit = /^\s*git\s+(?:add\b|checkout\b|restore\b|commit\b(?=[^\n]*\s(?:-q|--quiet)\b))/.test(command) && !chained(command);
  for (const m of command.matchAll(HOLDOUT_PATHS)) {
    const before = command.slice(Math.max(0, m.index - 12), m.index);
    // An excluding pathspec (':!fixtures/holdout', ':(exclude)fixtures/holdout') or an exclude option names it to leave it out.
    if (/(?::!|:\(exclude\)|--exclude(?:-dir)?=)['"]?$/.test(before)) continue;
    if (quietGit) continue;
    return `a command naming a hold-out path (${m[0]}): hold-out logs are never opened, listed or grepped, nor their verdicts diffed or opened (CLAUDE.md, the hold-out paragraph). Leave it out with an excluding pathspec (-- . ':!fixtures/holdout'), read aggregates through scripts/accuracy.ts --compare, and stage or commit such a path only with git add or git commit -q (its own call).`;
  }
  return undefined;
}

/** A zmdlogs view run through the CLI (efsim, `npm run efsim --`, or its main.ts): the view and its arguments, or undefined. */
export function zmdlogsView(command: string): { readonly sub: string; readonly args: readonly string[]; readonly env: Readonly<Record<string, string>> } | undefined {
  const m = /^((?:\s*[A-Z_][A-Z0-9_]*=\S*)*)\s*(?:npm\s+run\s+(?:-s\s+)?efsim\s+--|(?:npx\s+)?efsim|node\s+\S*packages\/cli\/src\/main\.ts)\s+zmdlogs\s+([a-z][a-z-]*)((?:\s+[^\s;&|>]+)*)/.exec(command);
  if (!m) return undefined;
  const env = Object.fromEntries((m[1] ?? "").trim().split(/\s+/).filter(Boolean).map((a) => [a.slice(0, a.indexOf("=")), a.slice(a.indexOf("=") + 1)]));
  return { sub: m[2] as string, args: (m[3] ?? "").trim().split(/\s+/).filter(Boolean), env };
}

/** How many fixtures a view's arguments name (an id of 4–12 hex digits, a zmdlogs- name or a .json path; options aside). */
export function namedFixtures(args: readonly string[]): number {
  return args.filter((a) => !a.startsWith("-") && (/^[0-9a-f]{4,12}$/.test(a) || /zmdlogs-[0-9a-f]+/.test(a) || a.endsWith(".json"))).length;
}

/**
 * Why a foreground command running a zmdlogs view that takes the test lock is refused, or undefined: `background`, the
 * Bash call's run_in_background; `lockKind`, viewlock.ts viewLockKind with the CLI's REPLAYING set (passed in: the
 * guard loads the CLI only for a command that names such a view).
 */
export function lockedViewRefusal(command: string, background: boolean, lockKind: (o: { readonly sub: string; readonly all: boolean; readonly named: number; readonly cache: boolean; readonly workers: string | undefined; readonly env: NodeJS.ProcessEnv }) => string | null, cached?: (o: { readonly sub: string; readonly all: boolean; readonly named: readonly string[]; readonly cache: boolean; readonly workers: string | undefined }) => { readonly total: number; readonly cached: number; readonly minutes: number } | null): string | undefined {
  if (background) return undefined;
  const v = zmdlogsView(command);
  if (!v || v.args.includes("--help") || v.args.includes("-h")) return undefined;
  const w = v.args.indexOf("--workers");
  const kind = lockKind({ sub: v.sub, all: v.args.includes("--all"), named: namedFixtures(v.args), cache: !v.args.includes("--no-cache"), workers: w >= 0 ? v.args[w + 1] : undefined, env: { ...process.env, ...v.env } });
  if (!kind) {
    const work = cached?.({ sub: v.sub, all: v.args.includes("--all"), named: v.args.filter((a, i) => !a.startsWith("-") && !(v.args[i - 1] ?? "").startsWith("--") && (/^[0-9a-f]{4,12}$/.test(a) || /zmdlogs-[0-9a-f]+/.test(a) || a.endsWith(".json"))), cache: !v.args.includes("--no-cache"), workers: w >= 0 ? v.args[w + 1] : undefined });
    if (!work || work.minutes <= CACHED_MINUTES) return undefined;
    return `a foreground zmdlogs ${v.sub} whose replays would take about ${work.minutes} min (${work.total - work.cached} of ${work.total} logs not in the hit-record cache, ~8 s each on one worker: packages/cli viewlock.ts cachedWork), past the Bash call's limit. Run the same command with the Bash tool's run_in_background, its output to a new file under scratch/ (CLAUDE.md, "Long runs"); --workers n shares it out.`;
  }
  return `a foreground zmdlogs ${v.sub} that takes the test lock (a replay per log over --all or more than ten fixtures: packages/cli viewlock.ts): it waits in the lock's queue, and the Bash call times out at 2 min. Run the same command with the Bash tool's run_in_background, its output to a new file under scratch/ (CLAUDE.md, "Long runs"), or name at most ten fixtures.`;
}

/** viewlock.ts CACHED_FOREGROUND_MINUTES (not imported: the guard loads the CLI only for a view with --all or many fixtures). */
const CACHED_MINUTES = 2;

/** The lock a view's run would take, by the CLI's own rule (viewlock.ts viewLockKind, zmdlogs.ts REPLAYING), and a cached view's work: loaded on demand. */
async function cliLockKind(): Promise<[Parameters<typeof lockedViewRefusal>[2], NonNullable<Parameters<typeof lockedViewRefusal>[3]>]> {
  const [{ viewLockKind, cachedWork }, { REPLAYING }] = await Promise.all([import("../packages/cli/src/viewlock.ts"), import("../packages/cli/src/commands/zmdlogs.ts")]);
  return [(o) => viewLockKind({ ...o, replaying: REPLAYING.has(o.sub) }), (o) => cachedWork(o)];
}

/** The locked-view refusal of a command (none when it names no zmdlogs view with --all or many fixtures: the CLI isn't loaded). */
async function lockedView(command: string, background: boolean): Promise<string | undefined> {
  const v = background ? undefined : zmdlogsView(command);
  if (!v || !(v.args.includes("--all") || namedFixtures(v.args) > 10)) return undefined;
  const [kind, cached] = await cliLockKind();
  return lockedViewRefusal(command, background, kind, cached);
}

/** The message file of a `git commit -F <file>` (or `--file <file>`, `--file=<file>`) in the command, or undefined. */
export function commitMessageFile(command: string): string | undefined {
  if (!/(?:^|[\s;&|])git\s+commit\b/.test(command)) return undefined;
  const m = /\s(?:-[a-zA-Z]*F|--file)(?:=|\s+)('[^']+'|"[^"]+"|[^\s;&|]+)/.exec(command);
  return m ? (m[1] as string).replace(/^['"]|['"]$/g, "") : undefined;
}

/** Why a commit's message file is refused: its text is the last commit's message (both trimmed), or undefined. */
export function staleMessage(file: string, text: string, head: string): string | undefined {
  const norm = (x: string) => x.replace(/\r/g, "").trim();
  return norm(text) && norm(text) === norm(head) ? `git commit -F ${file}: ${file} still holds the last commit's message (git log -1): write this commit's message into it first (the Write tool), then commit again.` : undefined;
}

/** The stale-message refusal of a command run in `cwd`: reads the message file and HEAD's message there (none: undefined). */
function staleCommit(command: string, cwd: string): string | undefined {
  const file = commitMessageFile(command);
  if (file === undefined || file === "-") return undefined;
  const path = isAbsolute(file) ? file : join(cwd, file);
  if (!existsSync(path)) return undefined;
  const head = spawnSync("git", ["log", "-1", "--format=%B"], { cwd, encoding: "utf8" });
  return head.status === 0 ? staleMessage(file, readFileSync(path, "utf8"), head.stdout) : undefined;
}

/** A command of several (`&&`, `||`, `;`, a pipe or a newline outside quotes, roughly): its refusal says none of them ran. */
export function chained(command: string): boolean {
  return /&&|\|\||;|\n|(?:^|[^|])\|(?!\|)/.test(command.replace(/'[^']*'|"(?:[^"\\]|\\.)*"/g, "''"));
}

/** The refusal's text as the hook prints it: the reason, and for a chained call that nothing in it ran. */
export function refusalText(command: string, why: string): string {
  return `bash-guard: refused ${why}${chained(command) ? " Nothing in this call ran, its other commands included: run them again, each in a call of its own." : ""}\n`;
}

async function main(argv: readonly string[]): Promise<number> {
  if (argv[0] === "--check" || argv[0] === "--check-file") {
    const command = argv[0] === "--check-file" ? readFileSync(argv[1] ?? "", "utf8").replace(/\n$/, "") : argv.slice(1).join(" ");
    // A command checked by hand is judged as a foreground call.
    const why = refusal(command) ?? staleCommit(command, process.cwd()) ?? (await lockedView(command, false));
    process.stdout.write(why ? `refused: ${why}\n` : "ok\n");
    return why ? 1 : 0;
  }
  let input: { tool_name?: string; cwd?: string; tool_input?: { command?: unknown; run_in_background?: unknown } };
  try {
    input = JSON.parse(readFileSync(0, "utf8")) as typeof input;
  } catch {
    return 0; // not a hook call we understand: never block on the guard's own failure
  }
  const command = input.tool_input?.command;
  if ((input.tool_name !== undefined && input.tool_name !== "Bash") || typeof command !== "string") return 0;
  let why = refusal(command);
  try {
    why ??= staleCommit(command, typeof input.cwd === "string" ? input.cwd : process.cwd());
  } catch {
    // never block on the guard's own failure
  }
  try {
    why ??= await lockedView(command, input.tool_input?.run_in_background === true);
  } catch {
    // never block on the guard's own failure (a CLI that doesn't load)
  }
  if (!why) return 0;
  process.stderr.write(refusalText(command, why));
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  void main(process.argv.slice(2)).then((code) => (process.exitCode = code));
}
