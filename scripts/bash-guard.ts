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
// The hook runs the main checkout's copy ("$CLAUDE_PROJECT_DIR/scripts/bash-guard.ts"), never a worktree's: a guard
// change made in a worktree reaches the hook only from its merge into main (round 62, the round-60-test-reach report
// point 4: a worktree's fix was still refused by the hook around its own `--check`). Try a form against the edited
// guard with `node scripts/bash-guard.ts --check-file <file>` from the worktree (and tests/edit-guard.test.ts): a
// `--check` or `--check-file` names on stderr which copy judged it, this worktree's or the main checkout's.
//
// It also refuses `git commit -F <file>` while the file still holds HEAD's own message (round 18, round 17's own report
// point 1: the file-based commit form committed a change under the previous commit's message, the next one written
// only in the agent's head). One `git log` per commit. Round 70 (the round-68-tests-reach report point 3, the
// round-68-unaided report point 4): compared after git's own cleanup of a message, and also refused while the file's
// subject is one of the branch's last ten commits' (a Write refused in the same batch left it as it was); `--amend`
// passes. Round 60 (the round-58-lock-and-test-tools report points 1 and 2): a commit naming a path neither the index
// nor HEAD has is refused with the `git add` it needs (git's own refusal came after the message file had been
// rewritten for the next commit), and one whose TypeScript files no passing `npm run lint:changed` checked as they
// stand (its record, scratch/lint-changed.json: each file's content hash) is refused with that command (vitest strips
// types: a commit passed its tests with three type errors); `--no-verify` lets such a commit through. Round 110: each
// commit commitParts reads in the call is judged, chained or not, with paths, --all or the index; one of TypeScript
// behind another command than git's is refused; and an `--amend` without a path while the index holds files the last
// commit didn't touch (amendRefusal). It splits a command line, it is no shell: a commit inside `$(…)`, an alias or a
// script goes unread. A few `git` calls per commit command. Round 71 (the
// round-70-tests-reach report point 1): one that drops an export (exportedNames) which a changed TypeScript file it
// leaves out still imports at HEAD by a relative specifier is refused too (droppedExportRefusal): lint:changed read the
// importer's new text, the commit's tree keeps its old one. A `git show` per committed file, more only on a drop.
//
// And a `git merge` that prints its diffstat (round 62, the round-61-teams report point 5): the stat lists every file
// the merge changed, hold-out fixtures among them when the other side touched them, though the command names none. A
// merge with --no-stat (-n) passes, as do --abort, --continue and --quit (mergeStatRefusal).
//
// And a foreground zmdlogs view that takes the test lock (round 48, the round-46-structure report point 4: `zmdlogs
// decisions --all` waited in the lock's queue behind an identity run until the Bash call timed out at 120 s): a
// replaying view given --all or more than ten fixtures (packages/cli viewlock.ts viewLockKind) outside the Bash
// tool's background mode (the hook's `run_in_background`) is refused with the background form. Only a command naming
// `efsim … zmdlogs <view>` (or the CLI's main.ts) with --all or many fixture ids loads the CLI's view list. Round 50
// (the round-49-mismatched-kits report point 4: a foreground `zmdlogs hits --all --json` ran past 600 s): a view that
// reads the hit-record cache (no lock) is refused too when the logs the cache lacks would take more than viewlock.ts
// CACHED_FOREGROUND_MINUTES to replay (cachedWork), the estimate in the message. Round 62 (the round-61-arcane report
// point 3): a view reading measure's kept records (resources, decisions, gates: its module's `replays`) is judged by
// the logs `replays` says it still replays, as zmdlogs.ts judges it (viewLogsLeft, viewLockKind's `left`), so
// `--all --kept-from <ref>` or records kept at this code run in the foreground. Round 64 (the round-63-laevatain-wulfgard
// report point 1): EFSIM_GUARD_KEPT_RECORDS=off leaves that question out (judged by --all alone), for a test's spawn.
// Round 71 (the round-70-unaided-views report point 3: a worktree's new records-only option was refused as locking by
// main's view): the view's options and lock rule are the CLI's of the checkout the command runs in (viewRoot, the
// hook's `cwd`), this guard's own where that checkout has none or its CLI doesn't load; the refusal names that root.
//
// And the history of tests/slow/pending-costs.json (round 52, the round-50-tools report point 1): the file keys a
// hold-out by a hash since 12a7f86, but that commit's removed lines and every earlier version name hold-outs beside
// their seconds. A `git diff` between commits, a `git show` or a `git log -p` whose pathspec reaches the file (none, a
// folder holding it, a glob) is refused when the patch it prints holds a version from before the rekeying (an endpoint
// or a commit that touched the file and isn't a strict descendant of 12a7f86, asked of git; `git show <rev>:<path>` too),
// unless an excluding pathspec leaves it out (`-- . ':!tests/slow/pending-costs.json'`); a stat, name or quiet form
// prints no line and passes.

import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, posix, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { commandWords, startsJob } from "./shell-words.ts";
import { printHelp } from "./usage.ts";
import type { Subcommand } from "../packages/cli/src/commands/zmdlogs/subcommand.ts";

const SAFE = "Write the text with the Write tool into scratch/ and run that file with one plain command (node scratch/x.ts, python3 -I scratch/x.py); text replacements: node scripts/edit.ts <edits file> (its header has the format). CLAUDE.md, \"Worktrees and sub-agents\".";

/** An inline interpreter script's flag: python -c, node -e / --eval / -p, perl / ruby -e, sh / bash -c. */
const INLINE = /(?:^|[\s;&|(])(?:python3?|node|perl|ruby|(?:ba|z)?sh)(?:\s+-[A-Za-z]+)*\s+(?:-c|-e|--eval|-p)(?=\s)/;
/** A heredoc (<<WORD, <<-WORD, <<'WORD', <<"WORD"), not a here-string (<<<); refusal asks for a line after it too. */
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
  // Its body starts on the next line: a command without one shifts bits (round 110, the round-87-lean-core report point
  // 7), an escaped line break ($'…\n…', printf) counted as one.
  const heredoc = HEREDOC.exec(command);
  if (heredoc && /\n|\\(?:n|[0xu]*(?:12|a))/i.test(command.slice(heredoc.index))) return `a heredoc (CLAUDE.md forbids it: the guard judges the whole text, and a shell expands $ and backticks in an unquoted one). ${SAFE}`;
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
  if (startsJob(command)) return "a job started with & (it can't be stopped by its id, and dies unseen with the container). A long run: this call alone in the Bash tool's background mode (run_in_background), a call for each; many short ones: node scripts/with-lock.ts --each <file>";
  return mergeStatRefusal(command) ?? holdoutRefusal(command);
}

/**
 * Why a `git merge` that prints its diffstat is refused, or undefined (round 62, the round-61-teams report point 5: a
 * plain `git merge main` names no hold-out path, yet its stat lists every file the merge changed, fixtures/holdout/
 * among them when the other side touched it). A merge with --no-stat (-n) passes, as do --abort, --continue and
 * --quit, which merge nothing new.
 */
export function mergeStatRefusal(command: string): string | undefined {
  // Quoted text (a commit message, a search pattern) is no merge: each quoted part becomes one placeholder word.
  const unquoted = command.replace(/'[^']*'|"(?:[^"\\]|\\.)*"/g, "''");
  // git's own options may stand before its command (`git -C . merge`; round 110).
  for (const m of unquoted.matchAll(/(?:^|[\s;&|(])git\s+(?:(?:-[Cc]\s+\S+|-(?![Cc]\s)\S+)\s+)*merge(?=\s|$)([^;&|\n]*)/g)) {
    const words = (m[1] ?? "").trim().split(/\s+/).filter(Boolean);
    // -n alone or among short flags (-qn).
    if (words.some((w) => w === "--no-stat" || w === "--abort" || w === "--continue" || w === "--quit" || /^-[a-zA-Z]*n[a-zA-Z]*$/.test(w))) continue;
    return `a git merge that prints its diffstat (every file the merge changed: fixtures/holdout/ paths too when the other side touched them; CLAUDE.md, the hold-out paragraph). Run it with --no-stat: git merge --no-stat <its other arguments> (git merge --no-stat --ff-only <base>, git merge --no-stat main; or the lead's npm run merge -- <branch>, which prints hold-out paths as a count).`;
  }
  return undefined;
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

/** A source file a search may read for the hold-out folder's name: a file with a source extension, outside the hold-outs, the snapshots and the raw cache. */
const SOURCE_FILE = /^(?!.*(?:fixtures\/holdout|tests\/snapshots|\.cache|pending-costs))[\w./@-]+\.(?:ts|mts|cts|js|mjs|cjs|md|sh|yml|yaml)$/;

/**
 * The spans of a grep or rg's search pattern when its every file operand is a source file (SOURCE_FILE), else
 * undefined: such a search reads the files named, never the hold-out folder, whatever its pattern says (round 54, the
 * round-52-tools report point 4: a grep of scripts/measure.ts for how it strips the folder's name was refused). Alone
 * in its call (no pipe or chain), no directory operand, no option that reads other files (-f, --file, a glob option).
 */
function sourceSearchPattern(command: string): readonly [number, number] | undefined {
  if (chained(command)) return undefined;
  const words = [...command.matchAll(/'([^']*)'|"((?:[^"\\]|\\.)*)"|(\S+)/g)].map((w) => ({ text: w[1] ?? w[2] ?? w[3] ?? "", start: w.index, end: w.index + w[0].length }));
  if (!/^(?:grep|rg|egrep)$/.test(words[0]?.text ?? "")) return undefined;
  let pattern: (typeof words)[number] | undefined;
  const files: string[] = [];
  for (let i = 1; i < words.length; i++) {
    const w = words[i] as (typeof words)[number];
    if (w.text === "-e" || w.text === "--regexp") {
      if (pattern) return undefined;
      pattern = words[++i];
    } else if (/^(?:-f|--file|-g|--glob|--iglob|--type-add|--pre)\b/.test(w.text)) return undefined;
    else if (/^(?:-[ABCm]|--max-count|--context|--before-context|--after-context)$/.test(w.text)) i++;
    else if (w.text.startsWith("-")) continue;
    else if (!pattern) pattern = w;
    else files.push(w.text);
  }
  if (!pattern || !files.length || !files.every((f) => SOURCE_FILE.test(f))) return undefined;
  return [pattern.start, pattern.end];
}

/** Why a command naming a hold-out path is refused, or undefined (an excluding pathspec, `git add`, a quiet commit, a source search's pattern). */
export function holdoutRefusal(command: string): string | undefined {
  if (RAW_CACHE.test(command) || CACHE_ANCESTOR.test(command)) return `a command naming the raw-detail cache (node_modules/.cache/efsim/zmdlogs/: every cached battle's raw detail, the hold-outs' too; listing it prints hold-out battle ids). One development log's raw detail: efsim zmdlogs raw <fixture> (--buffs, --events, --lanes), never the cache's files. CLAUDE.md, the hold-out paragraph.`;
  const quietGit = /^\s*git\s+(?:add\b|checkout\b|restore\b|commit\b(?=[^\n]*\s(?:-q|--quiet)\b))/.test(command) && !chained(command);
  const searched = sourceSearchPattern(command);
  for (const m of command.matchAll(HOLDOUT_PATHS)) {
    // An excluding pathspec (':!fixtures/holdout', ':(exclude)tests/snapshots/log-verdicts-holdout.json') or an exclude
    // option names it to leave it out: the whole shell word holding the name is one (round 60, the round-59-rule-driver
    // report point 4: ':!tests/snapshots/log-verdicts-holdout.json' was refused, its `:!` 18 characters before the name).
    if (excludingWord(command, m.index)) continue;
    if (quietGit) continue;
    // The pattern of a search over source files only: the name is searched for, the folder never read.
    if (searched && m.index >= searched[0] && m.index < searched[1]) continue;
    // Round 64 (the round-63-gilberta-camille report point 4): a lone commit naming it passes quiet; say that form.
    if (/^\s*git\s+commit\b/.test(command) && !chained(command))
      return `a git commit naming a hold-out path (${m[0]}) that prints its file list (CLAUDE.md, the hold-out paragraph). The same commit passes quiet, in a call of its own: ${command.trim().replace(/^git\s+commit\b/, "git commit -q")}`;
    return `a command naming a hold-out path (${m[0]}): hold-out logs are never opened, listed or grepped, nor their verdicts diffed or opened (CLAUDE.md, the hold-out paragraph). Leave it out with an excluding pathspec (-- . ':!fixtures/holdout' ':!tests/snapshots/log-verdicts-holdout.json'), read aggregates through scripts/accuracy.ts --compare, and stage or commit such a path only with git add or git commit -q (its own call). A search of source files for the name is allowed: grep or rg with only source files named (no folder, alone in its call), or the Grep tool on a file.`;
  }
  return undefined;
}

/** A shell word, its quoted parts joined (`':!a'`, `--exclude='*x*'`, `:!"a b"`). */
const SHELL_WORD = /(?:'[^']*'|"(?:[^"\\]|\\.)*"|[^\s'";&|<>])+/g;

/**
 * Whether the shell word holding `index` leaves a path out: an excluding pathspec (`:!x`, `:^x`, `:(exclude)x`, magic
 * words beside exclude) or an exclude option's value (`--exclude=x`, `--exclude-dir=x`), its quotes removed.
 */
export function excludingWord(command: string, index: number): boolean {
  for (const w of command.matchAll(SHELL_WORD)) {
    if (w.index > index) return false;
    if (index >= w.index + w[0].length) continue;
    const text = w[0].replace(/'([^']*)'|"((?:[^"\\]|\\.)*)"/g, (_, a: string | undefined, b: string | undefined) => a ?? b ?? "");
    return /^(?::(?:!|\^|\([^)]*\bexclude\b[^)]*\))|--exclude(?:-dir)?=)/.test(text);
  }
  return false;
}

/** The file whose history names hold-outs, and the commit from which its versions key them by hash (round 50, 12a7f86). */
export const PENDING_COSTS = "tests/slow/pending-costs.json";
const PENDING_COSTS_REKEY = "12a7f86";

/** What the pending-costs rule asks of git (the hook's cwd; tests give their own). */
export interface HistoryOracle {
  /** The commit a revision names, or undefined (a path, an option's value). */
  readonly commit: (rev: string) => string | undefined;
  /** Whether a commit's version of the file keys hold-outs by name: neither the rekeying commit nor a descendant of it. */
  readonly beforeRekey: (commit: string) => boolean;
  /** The commits of a log (its revs and its limiting options as given: -n 3, --since=…) that touched the file. */
  readonly touching: (revs: readonly string[], limits: readonly string[]) => readonly string[];
  /** Whether a commit's own diff touches the file. */
  readonly touches: (commit: string) => boolean;
  /** The merge base of two commits (for `a...b`). */
  readonly mergeBase: (a: string, b: string) => string | undefined;
}

/** Options of git diff, show and log that take their value as the next word. */
const VALUE_OPTIONS = new Set(["-n", "--max-count", "--skip", "--author", "--committer", "--grep", "--since", "--after", "--until", "--before", "--format", "--pretty", "-S", "-G", "-O", "--diff-filter", "--relative"]);
/** A log's options that limit its commits (passed on to the oracle's own log). */
const LIMITS = /^(?:-n|-\d+|--max-count(?:=.*)?|--skip(?:=.*)?|--author(?:=.*)?|--committer(?:=.*)?|--grep(?:=.*)?|--since(?:=.*)?|--after(?:=.*)?|--until(?:=.*)?|--before(?:=.*)?|--first-parent|--no-merges|--merges|--all|--branches(?:=.*)?|--reverse)$/;
/** Options under which a diff, show or log prints no patch line. */
const NO_PATCH = /^(?:--stat\b.*|--shortstat|--numstat|--name-only|--name-status|--summary|--dirstat\b.*|--quiet|--no-patch|-s|--raw|--check)$/;

/** Whether a positive pathspec reaches the file: the root, a folder holding it, the file, or any glob. */
function pathReaches(p: string): boolean {
  const clean = p.replace(/^\.\//, "").replace(/\/+$/, "");
  if (clean === "." || clean === "" || /[*?[]/.test(clean)) return true;
  return PENDING_COSTS === clean || PENDING_COSTS.startsWith(`${clean}/`);
}

/** Whether an excluding pathspec (`:!x`, `:^x`, `:(exclude)x`) leaves the file out. */
function excludes(p: string): boolean {
  const m = /^:(?:!|\^|\(exclude\))(.*)$/.exec(p);
  return m !== null && m[1] !== undefined && pathReaches(m[1]) && !/[*?[]/.test(m[1]) && m[1].replace(/^\.\//, "") !== ".";
}

/**
 * Why a git command would print a version of tests/slow/pending-costs.json from before its rekeying, or undefined
 * (round 52, the round-50-tools report point 1). Only `git diff` with a commit, `git show` and `git log -p` are judged.
 */
export function pendingCostsRefusal(command: string, git: HistoryOracle): string | undefined {
  const m = /^\s*git\s+(diff|show|log)\b([^;&|<>]*)/.exec(command);
  if (!m) return undefined;
  const sub = m[1] as "diff" | "show" | "log";
  const words = [...(m[2] ?? "").matchAll(/'([^']*)'|"([^"]*)"|(\S+)/g)].map((w) => w[1] ?? w[2] ?? w[3] ?? "");
  const dash = words.indexOf("--");
  const head = dash >= 0 ? words.slice(0, dash) : words;
  const options: string[] = [];
  const operands: string[] = [];
  for (let i = 0; i < head.length; i++) {
    const w = head[i] as string;
    if (w.startsWith("-")) {
      options.push(w);
      if (VALUE_OPTIONS.has(w)) options.push(head[++i] ?? "");
    } else operands.push(w);
  }
  if (options.some((o) => NO_PATCH.test(o))) return undefined;
  if (sub === "log" && !options.some((o) => /^(?:-p|-u|--patch|-U\d*|--unified=.*|--word-diff.*|-L.*|--cc|-c|-m)$/.test(o))) return undefined;
  const why = `a git ${sub} that would print tests/slow/pending-costs.json from before its rekeying (12a7f86): those versions name hold-outs beside their seconds (CLAUDE.md, the hold-out paragraph). Leave it out with an excluding pathspec (-- . ':!${PENDING_COSTS}'), or use --stat / --name-only.`;
  // `git show <rev>:<path>`: a blob, printed whole.
  for (const o of operands) {
    const blob = /^([^:]+):(?:\.\/)?(.+)$/.exec(o);
    if (sub === "show" && blob && blob[2] === PENDING_COSTS) {
      const c = git.commit(blob[1] as string);
      if (c === undefined || git.beforeRekey(c)) return why;
    }
  }
  const revs: string[] = [];
  const paths: string[] = dash >= 0 ? words.slice(dash + 1) : [];
  for (const o of operands) {
    if (/^[^:]+:/.test(o) && !o.startsWith(":")) continue;
    const ends = o.includes("...") ? o.split("...") : o.includes("..") ? o.split("..") : [o];
    if (ends.every((e) => e === "" || git.commit(e) !== undefined) && !(ends.length === 1 && o.startsWith(":"))) revs.push(o);
    else paths.push(o);
  }
  if (paths.some(excludes)) return undefined;
  const positive = paths.filter((p) => !p.startsWith(":"));
  if (positive.length && !positive.some(pathReaches)) return undefined;
  if (sub === "diff") {
    // The endpoints: each rev, both sides of a..b, a...b's merge base and b; the working tree and index are rekeyed.
    const ends: string[] = [];
    for (const r of revs) {
      if (r.includes("...")) {
        const [a, b] = r.split("...").map((e) => git.commit(e || "HEAD"));
        const mb = a && b ? git.mergeBase(a, b) : undefined;
        if (mb) ends.push(mb);
        if (b) ends.push(b);
      } else for (const e of r.split("..")) {
        const c = git.commit(e || "HEAD");
        if (c) ends.push(c);
      }
    }
    return ends.some((c) => git.beforeRekey(c)) ? why : undefined;
  }
  if (sub === "show") {
    const shown = revs.length ? revs.map((r) => git.commit(r)).filter((c): c is string => c !== undefined) : [git.commit("HEAD")].filter((c): c is string => c !== undefined);
    return shown.some((c) => git.touches(c) && git.beforeRekey(c)) ? why : undefined;
  }
  const limits: string[] = [];
  for (let i = 0; i < options.length; i++) {
    const o = options[i] as string;
    if (VALUE_OPTIONS.has(o)) {
      if (LIMITS.test(o)) limits.push(o, options[i + 1] ?? "");
      i++;
    } else if (LIMITS.test(o)) limits.push(o);
  }
  return git.touching(revs, limits).some((c) => git.beforeRekey(c)) ? why : undefined;
}

/** The pending-costs oracle over the repository at `cwd`. */
export function gitHistory(cwd: string): HistoryOracle {
  const run = (args: readonly string[]) => spawnSync("git", args, { cwd, encoding: "utf8" });
  let rekeyed: string | undefined;
  const rekey = () => (rekeyed ??= run(["rev-parse", "--verify", "--quiet", `${PENDING_COSTS_REKEY}^{commit}`]).stdout?.trim() ?? "");
  return {
    commit: (rev) => {
      const r = run(["rev-parse", "--verify", "--quiet", `${rev}^{commit}`]);
      return r.status === 0 ? r.stdout.trim() : undefined;
    },
    // Without the rekeying commit in this clone every version is judged as before it.
    beforeRekey: (c) => !rekey() || c === rekey() || run(["merge-base", "--is-ancestor", rekey(), c]).status !== 0,
    // The log's own commits (its limits as given) that are among the file's: two cheap lists of hashes.
    touching: (revs, limits) => {
      const lines = (args: readonly string[]) => (run(["log", "--format=%H", ...args]).stdout ?? "").split("\n").filter(Boolean);
      const file = new Set(lines([...revs, "--", PENDING_COSTS]));
      return limits.length ? lines([...limits, ...revs]).filter((c) => file.has(c)) : [...file];
    },
    touches: (c) => (run(["show", "--format=", "--name-only", c, "--", PENDING_COSTS]).stdout ?? "").trim() !== "",
    mergeBase: (a, b) => run(["merge-base", a, b]).stdout?.trim() || undefined,
  };
}

/** A shell redirection (`> f`, `2>/dev/null`, `2>&1`, `&> f`, `< f`), its target included: no argument of the command. */
const REDIRECTION = /(?:(?<=\s)\d+|&)?(?:>>?|<)\s*(?:&\d+|&-|[^\s;&|<>]+)/g;
/** The same, a quoted part (its first group) passed over. */
const UNQUOTED_REDIRECTION = new RegExp(`('[^']*'|"(?:[^"\\\\]|\\\\.)*")|${REDIRECTION.source}`, "g");

/**
 * A zmdlogs view run through the CLI (efsim, `npm run efsim --`, or its main.ts): the view and its arguments, its
 * redirections left out wherever they stand (round 84, the round-74-a-teammates report point 3: `2>/dev/null` left a
 * `2` among the arguments, no fixture's id, and a view reading kept records was refused by its --all), or undefined.
 */
export function zmdlogsView(command: string): { readonly sub: string; readonly args: readonly string[]; readonly env: Readonly<Record<string, string>> } | undefined {
  const m = /^((?:\s*[A-Z_][A-Z0-9_]*=\S*)*)\s*(?:npm\s+run\s+(?:-s\s+)?efsim\s+--|(?:npx\s+)?efsim|node\s+\S*packages\/cli\/src\/main\.ts)\s+zmdlogs\s+([a-z][a-z-]*)(?![\w-])(.*)/s.exec(command);
  if (!m) return undefined;
  const env = Object.fromEntries((m[1] ?? "").trim().split(/\s+/).filter(Boolean).map((a) => [a.slice(0, a.indexOf("=")), a.slice(a.indexOf("=") + 1)]));
  const own = /^[^;&|]*/.exec((m[3] ?? "").replace(REDIRECTION, " "))?.[0] ?? "";
  return { sub: m[2] as string, args: own.trim().split(/\s+/).filter(Boolean), env };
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

/** The environment switch that turns viewLogsLeft's kept-records question off (`off`): a test's guard spawn sets it. */
export const KEPT_RECORDS_ENV = "EFSIM_GUARD_KEPT_RECORDS";

/** viewlock.ts CACHED_FOREGROUND_MINUTES (not imported: the guard loads the CLI only for a view with --all or many fixtures). */
const CACHED_MINUTES = 2;

/**
 * The logs a view reading measure's kept records would still replay, asked of its module's `replays` as zmdlogs.ts
 * asks it (round 62, the round-61-arcane report point 3: `resources --all --kept-from <ref>` replays nothing and takes
 * no lock, yet the guard refused it by --all); undefined for a view without `replays` or arguments the CLI's parse
 * refuses (the CLI then fails on its own, and the guard judges by --all).
 */
export async function viewLogsLeft(sub: string, args: readonly string[], subcommands?: readonly Pick<Subcommand, "name" | "replays">[], root: string = GUARD_ROOT): Promise<number | undefined> {
  // Round 64 (the round-63-laevatain-wulfgard report point 1): EFSIM_GUARD_KEPT_RECORDS=off leaves the question out,
  // the view judged by --all alone, so a test spawning the guard doesn't read the machine's kept records (a round's
  // base measure kept them and the test failed at the base). A test of the question stubs `subcommands`' replays.
  if (process.env[KEPT_RECORDS_ENV] === "off") return undefined;
  const [{ default: zmdlogs }, { SUBCOMMANDS }, { commandOptions, withDeclaredNegatives }, { GLOBAL_OPTIONS }] = (await Promise.all([cliModule(root, "commands/zmdlogs.ts"), cliModule(root, "commands/zmdlogs/index.ts"), cliModule(root, "command.ts"), cliModule(root, "commands/shared.ts")])) as [typeof import("../packages/cli/src/commands/zmdlogs.ts"), typeof import("../packages/cli/src/commands/zmdlogs/index.ts"), typeof import("../packages/cli/src/command.ts"), typeof import("../packages/cli/src/commands/shared.ts")];
  const own = (subcommands ?? SUBCOMMANDS).find((s) => s.name === sub);
  if (!own?.replays) return undefined;
  try {
    const options = commandOptions(zmdlogs, GLOBAL_OPTIONS, sub);
    const parsed = parseArgs({ args: ["zmdlogs", sub, ...args], allowPositionals: true, allowNegative: true, options, tokens: true });
    const values = withDeclaredNegatives(parsed.values as Record<string, unknown>, parsed.tokens, options);
    const named = parsed.positionals.slice(2);
    // --assume as given (any reading makes these views replay every selected log; its id isn't checked here).
    const assume = Object.fromEntries(((values["assume"] as string[] | undefined) ?? []).map((a) => [a.slice(0, a.indexOf("=")), a.slice(a.indexOf("=") + 1)]));
    const given = (values["operator"] as string[] | undefined) ?? [];
    let operators: string[] = [];
    if (given.length) {
      const [{ loadGameData }, { operatorNamed }] = (await Promise.all([import(pathToFileURL(join(root, "packages/data/src/index.ts")).href), import(pathToFileURL(join(root, "packages/logs/src/index.ts")).href)])) as [typeof import("@efsim/data"), typeof import("@efsim/logs")];
      const data = loadGameData();
      operators = given.map((o) => operatorNamed(data, o));
    }
    const fixturesFrom = values["fixtures-from"] as string | undefined;
    return await own.replays({ values, args: named, assume, operators, selection: { named, all: values["all"] === true, ...(fixturesFrom !== undefined ? { fixturesFrom } : {}) } });
  } catch {
    return undefined;
  }
}

/** The lock a view's run would take, by the CLI's own rule (viewlock.ts viewLockKind with the logs `left` to replay, zmdlogs.ts REPLAYING), and a cached view's work: loaded on demand from `root`'s CLI. */
async function cliLockKind(left: number | undefined, root: string = GUARD_ROOT): Promise<[Parameters<typeof lockedViewRefusal>[2], NonNullable<Parameters<typeof lockedViewRefusal>[3]>]> {
  const [{ viewLockKind, cachedWork }, { REPLAYING }] = (await Promise.all([cliModule(root, "viewlock.ts"), cliModule(root, "commands/zmdlogs.ts")])) as [typeof import("../packages/cli/src/viewlock.ts"), typeof import("../packages/cli/src/commands/zmdlogs.ts")];
  return [(o) => viewLockKind({ ...o, replaying: REPLAYING.has(o.sub), left }), (o) => cachedWork(o)];
}

/** The checkout this guard file belongs to (the main checkout's, for the hook). */
const GUARD_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** A module of `root`'s CLI (packages/cli/src/<path>), imported by its file. */
const cliModule = (root: string, path: string): Promise<unknown> => import(pathToFileURL(join(root, "packages/cli/src", path)).href);

/**
 * Whose CLI judges a view (round 71, the round-70-unaided-views report point 3: the hook, the main checkout's guard,
 * judged a worktree's new `unaided --locks` option with main's view, which didn't know it, and refused a records-only
 * `--all` run as a locking one): the checkout `cwd` is in (git's top level) where it has the CLI's view modules, else
 * this guard's own. The guard's rules stay its own copy's; only the view's options and lock rule are the checkout's.
 */
export function viewRoot(cwd: string, exists: (p: string) => boolean = existsSync): string {
  const top = spawnSync("git", ["rev-parse", "--show-toplevel"], { cwd, encoding: "utf8" });
  const root = top.status === 0 ? top.stdout.trim() : "";
  return root && ["packages/cli/src/viewlock.ts", "packages/cli/src/commands/zmdlogs.ts"].every((p) => exists(join(root, p))) ? root : GUARD_ROOT;
}

/** The locked-view refusal of a command run in `cwd` (none when it names no zmdlogs view with --all or many fixtures: the CLI isn't loaded), judged by that checkout's CLI (viewRoot). */
async function lockedView(command: string, background: boolean, cwd: string = process.cwd()): Promise<string | undefined> {
  const v = background ? undefined : zmdlogsView(command);
  if (!v || !(v.args.includes("--all") || namedFixtures(v.args) > 10)) return undefined;
  const judge = async (root: string) => {
    const left = v.args.includes("--help") || v.args.includes("-h") ? undefined : await viewLogsLeft(v.sub, v.args, undefined, root);
    return lockedViewRefusal(command, background, ...(await cliLockKind(left, root)));
  };
  const root = viewRoot(cwd);
  if (root === GUARD_ROOT) return judge(root);
  try {
    const why = await judge(root);
    return why && `${why} (Judged with ${root}'s view options.)`;
  } catch {
    // A checkout whose CLI doesn't load or answer (mid-edit): this guard's own.
    return judge(GUARD_ROOT);
  }
}


/**
 * A commit message as git keeps it (its default cleanup, `strip`): CRs and `#` lines dropped, each line's trailing
 * blanks cut, runs of blank lines made one, the whole trimmed. A file whose text differs from the commit's only so is
 * the same message (round 70: the guard compared the two raw, and a stale file got through).
 */
export function cleanMessage(text: string): string {
  const lines = text.replace(/\r/g, "").split("\n").filter((l) => !l.startsWith("#")).map((l) => l.trimEnd());
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** One of the branch's last commits as the stale-message check reads it (`git log --first-parent`, HEAD first). */
export interface RecentCommit {
  readonly hash: string;
  /** Its whole message. */
  readonly message: string;
  /** Whether it has more than one parent (a merge's message is git's). */
  readonly merge: boolean;
}

/** How many of the branch's last commits a message file's subject is compared with (staleMessage). */
export const RECENT_SUBJECTS = 10;

/**
 * Why a commit's message file is refused, or undefined: its text is the last commit's message (after git's cleanup,
 * cleanMessage), or its subject is the subject of one of the branch's last commits (`recent`, HEAD first, up to
 * RECENT_SUBJECTS; round 70, the round-68-tests-reach report point 3 and the round-68-unaided report point 4: a Write
 * refused in the same batch left the file as it was, and three commits went in under an earlier commit's message). Not
 * by the file's time: a message written before the previous commit went in, several commits' at once, is a new one
 * (round 110, the round-84-a-lint-guard-records report point 3). `--amend` (amend) is exempt: its message may well be
 * the one it replaces. `fresh`: the new message file the advice names (freshMessageFile), `<file>-2` by default.
 */
export function staleMessage(file: string, text: string, recent: readonly RecentCommit[], opts: { readonly amend?: boolean; readonly fresh?: string } = {}): string | undefined {
  if (opts.amend) return undefined;
  const msg = cleanMessage(text);
  if (!msg) return undefined;
  // Round 64 (the round-63-estella-akekuri report point 6): the Write tool refuses a file changed on disk since this
  // context last read it (the last commit's own Write), so the advice names the Read first, or a new file. Round 71
  // (the round-70-measure-records report point 7: a Read, a Write and the commit per commit): a new file first, one
  // the Write tool takes without a Read.
  const fix = `write this commit's message into a new file, ${opts.fresh ?? file.replace(/(\.[^./]+)?$/, "-2$1")} (the Write tool takes a new file without a Read), and commit with -F that; or Read ${file}, then Write into it (the Write tool refuses a file changed since it was last read: was this commit's Write refused?); then commit again.`;
  const head = recent[0];
  if (head && msg === cleanMessage(head.message)) return `git commit -F ${file}: ${file} still holds the last commit's message (git log -1, ${head.hash}): ${fix}`;
  const subject = (msg.split("\n")[0] as string).trim();
  const same = recent.slice(0, RECENT_SUBJECTS).find((c) => !c.merge && cleanMessage(c.message).split("\n")[0]?.trim() === subject);
  if (same) return `git commit -F ${file}: ${file} still holds ${same.hash}'s subject ("${subject.slice(0, 80)}"), one of the branch's last ${RECENT_SUBJECTS} commits: ${fix}`;
  return undefined;
}

/** The branch's last commits for staleMessage, from one `git log` in `cwd` (none: an empty list). */
export function recentCommits(cwd: string, n = RECENT_SUBJECTS): RecentCommit[] {
  const r = spawnSync("git", ["log", `-${n}`, "--first-parent", "--format=%h%x1f%p%x1f%B%x1e"], { cwd, encoding: "utf8" });
  if (r.status !== 0) return [];
  return r.stdout
    .split("\x1e")
    .map((x) => x.replace(/^\n/, ""))
    .filter((x) => x.includes("\x1f"))
    .map((x) => {
      const [hash, parents, ...rest] = x.split("\x1f");
      return { hash: hash as string, merge: (parents ?? "").trim().split(/\s+/).length > 1, message: rest.join("\x1f") };
    });
}

/** The stale-message refusal of a commit run in `cwd`: reads its message file and the branch's last commits there (none: undefined). */
function staleCommit({ messageFile: file, amend }: CommitPart, cwd: string): string | undefined {
  if (file === undefined || file === "-" || !existsSync(resolve(cwd, file))) return undefined;
  return staleMessage(file, readFileSync(resolve(cwd, file), "utf8"), recentCommits(cwd), { amend, fresh: freshMessageFile(file, (f) => existsSync(resolve(cwd, f))) });
}

/**
 * A message file no commit has used yet, beside `file` (round 71, the round-70-measure-records report point 7): its
 * stem without a `-<n>` suffix, then `-<n>` for the least n from 2 that `exists` says is free (`scratch/msg.txt`,
 * `scratch/msg-3.txt` → `scratch/msg-2.txt` while that is free).
 */
export function freshMessageFile(file: string, exists: (f: string) => boolean): string {
  const m = /^(.*?)(?:-\d+)?(\.[^./]+)?$/.exec(file) as RegExpExecArray;
  for (let n = 2; ; n++) {
    const f = `${m[1]}-${n}${m[2] ?? ""}`;
    if (!exists(f)) return f;
  }
}

/** A `git commit` in a command (commitParts). */
export interface CommitPart {
  /** Its pathspecs, after `--` or not; empty: it commits the index. */
  readonly paths: readonly string[];
  readonly noVerify: boolean;
  readonly amend: boolean;
  /** `--only`: with --amend and no path, the index stays out. */
  readonly only: boolean;
  /** `--all`: every tracked file's change. */
  readonly all: boolean;
  /** `--include`: the index beside its paths. */
  readonly include: boolean;
  /** Its `-F <file>`. */
  readonly messageFile?: string;
  /** What the call's `git add`s and `git mv`s before it stage, and what its `git reset`s take out of the index. */
  readonly added: readonly string[];
  readonly unstaged: readonly string[];
  /** The folder a `cd` before it goes to, or its own `git -C`. */
  readonly cd?: string;
  /** The first command before it that is neither git's nor a `cd`. */
  readonly after?: string;
}

/** A commit's options whose value is the next word, short ones at the end of a cluster (`-qF`). */
const COMMIT_VALUE = /^(?:-[abeinopqsvz]*[FmCct]|--(?:file|message|author|date|template|trailer|cleanup|fixup|squash|reuse-message|reedit-message))$/;

/** What a command line holds beside its commands' words, a quoted part (the first group) passed over: redirections, a comment, a single `&`. */
const NOISE = new RegExp(`${UNQUOTED_REDIRECTION.source}|(?<=^|\\s)#[^\\n]*|(?<!&)&(?!&)`, "g");

/** The words that may stand before a command's name. */
const PREFIX = /^(?:\w+=.*|env|time|command|if|then|else|do|!|\{)$/;

/**
 * Every `git commit` of a command, a chained one's too (round 110, the round-84-b-speed-tools-lock-copies report point
 * 2 and the round-87-lean-core report point 6: a commit beside any other command, or without `--`, skipped the checks,
 * and two went in after a lint:changed that had failed).
 */
export function commitParts(command: string): CommitPart[] {
  const out: CommitPart[] = [];
  const added: string[] = [];
  const unstaged: string[] = [];
  let cd: string | undefined;
  let after: string | undefined;
  for (const part of commandParts(command.replace(/\\\n/g, " ").replace(NOISE, (m, quoted: string | undefined) => quoted ?? (m === "&" ? ";" : " ")))) {
    const words = commandWords(part);
    while (words.length && PREFIX.test(words[0] as string)) words.shift();
    const name = words.shift();
    if (name === undefined) continue;
    if (name !== "git") {
      if (name === "cd") cd = words[0];
      else after ??= part.trim();
      continue;
    }
    // git's own options before its command, `-C <folder>` and `-c <setting>` with a value.
    let at = cd;
    while (words[0]?.startsWith("-")) {
      const option = words.shift();
      if (option === "-C" && words[0]) at = isAbsolute(words[0]) ? words[0] : join(at ?? "", words[0]);
      if (option === "-C" || option === "-c") words.shift();
    }
    const [sub, ...args] = words;
    const named = args.filter((a) => !a.startsWith("-"));
    if (sub === "add") added.push(...named, ...(args.some((a) => /^(?:-A|--all|-u|--update)$/.test(a)) ? ["."] : []));
    else if (sub === "mv") added.push(...named);
    else if (sub === "reset" && !args.includes("--soft")) unstaged.push(...(named.length ? named : ["."]));
    else if (sub === "commit") {
      const options: string[] = [];
      const paths: string[] = [];
      let messageFile: string | undefined;
      for (let i = 0; i < args.length; i++) {
        const a = args[i] as string;
        if (a === "--") {
          paths.push(...args.slice(i + 1));
          break;
        }
        (a.startsWith("-") ? options : paths).push(a);
        messageFile = /^(?:--file=|-[abeinopqsvz]*F)(.+)$/.exec(a)?.[1] ?? messageFile;
        if (COMMIT_VALUE.test(a)) i++;
        if (/^(?:--file|-\w*F)$/.test(a)) messageFile = args[i];
      }
      const has = (long: string, short: string) => options.some((o) => o === long || (/^-[abeinopqsvz]*/.exec(o)?.[0] ?? "").includes(short));
      out.push({ paths, noVerify: has("--no-verify", "n"), amend: options.includes("--amend"), only: has("--only", "o"), all: has("--all", "a"), include: has("--include", "i"), added: [...added], unstaged: [...unstaged], ...(messageFile !== undefined ? { messageFile } : {}), ...(at !== undefined ? { cd: at } : {}), ...(after !== undefined ? { after } : {}) });
    }
  }
  return out;
}

/**
 * Why an amend that names no path is refused: it takes the whole index, and the index holds files HEAD's own commit
 * didn't touch (`others`), another point's (round 110, the round-84-c-rules report point 4: a reworded commit took six
 * files staged for a later one). A hold-out path is only counted.
 */
export function amendRefusal(others: readonly string[]): string | undefined {
  if (!others.length) return undefined;
  const named = others.filter((p) => holdoutRefusal(p) === undefined);
  const said = [...named.slice(0, 4), ...(others.length > Math.min(4, named.length) ? [`${others.length - Math.min(4, named.length)} more`] : [])].join(", ");
  return `git commit --amend without a path takes everything staged, and files the last commit didn't touch are staged (${said}). To reword it alone: git commit --amend --only -F <file> (the index stays as it is); to add files to it: git commit --amend … -- <the files>.`;
}

/**
 * Why a commit names a path git doesn't know (round 60, the round-58-lock-and-test-tools report point 2: `git commit
 * -- <paths>` of a new file failed "did not match any file(s) known to git", and the message file had been rewritten
 * by the retry). `unknown`: the pathspecs neither the index nor HEAD has.
 */
export function unknownPathRefusal(unknown: readonly string[], messageFile: string | undefined): string | undefined {
  if (!unknown.length) return undefined;
  return `git commit -- <paths> naming ${unknown.length === 1 ? "a path" : "paths"} git doesn't know (${unknown.join(", ")}): a commit by pathspec takes tracked files only. Stage ${unknown.length === 1 ? "it" : "them"} first, in a call of its own: git add ${unknown.join(" ")}; then run the same commit again${messageFile ? ` (${messageFile} is as you left it: keep it until the commit has gone in)` : ""}.`;
}

/** Where lint:changed keeps the files it passed on (scripts/lint-changed.ts writes it): repository-relative path → content hash. */
export const LINT_PASS_FILE = "scratch/lint-changed.json";

/** A file's content hash as the lint pass records it. */
export const contentHash = (text: string | Buffer) => createHash("sha1").update(text).digest("hex");

/**
 * The pass record lint:changed writes (LINT_PASS_FILE) and the guard reads: `files`, each checked file's content hash
 * as it was read.
 */
export interface LintPassRecord {
  readonly files: Record<string, string>;
}

/** The pass record of `files` (LintPassRecord's `files`). */
export function passRecord(files: readonly string[], read: (file: string) => Buffer | undefined): LintPassRecord {
  const out: Record<string, string> = {};
  for (const f of files) {
    const text = read(f);
    if (text !== undefined) out[f] = contentHash(text);
  }
  return { files: out };
}

/** Whether a committed file is one lint:changed typechecks (a TypeScript source outside scratch/). */
export const typedSource = (path: string) => /\.(?:ts|mts|cts)$/.test(path) && !path.startsWith("scratch/");

/**
 * Why a commit's TypeScript files go in unchecked (round 60, the round-58-lock-and-test-tools report point 1: vitest
 * strips types, eslint here doesn't typecheck, and a commit passed both with three type errors that a later
 * `lint:changed` found): `files`, the TypeScript files the commit changes with their hashes as they stand; `passed`,
 * the last passing lint:changed's record (LINT_PASS_FILE), or undefined. It names `lint:changed -- --paths` with the
 * stale files (round 73, the round-72-rules-tools report point 1: another point's failing test blocked every commit).
 */
export function uncheckedCommitRefusal(files: readonly { readonly path: string; readonly hash: string }[], passed: Readonly<Record<string, string>> | undefined): string | undefined {
  const stale = files.filter((f) => passed?.[f.path] !== f.hash).map((f) => f.path);
  if (!stale.length) return undefined;
  return `git commit of TypeScript ${stale.length === 1 ? "a file" : "files"} no passing lint:changed checked as ${stale.length === 1 ? "it stands" : "they stand"} (${stale.slice(0, 4).join(", ")}${stale.length > 4 ? `, ${stale.length - 4} more` : ""}): vitest strips types, so a test run passes a type error. Run npm run -s lint:changed first (ESLint and the typecheck of the changed files, seconds; a pass records them in ${LINT_PASS_FILE}), then the same commit again; while another change in the tree fails it (a test waiting on a measurement), npm run -s lint:changed -- --paths ${stale.length <= 4 ? stale.join(" ") : "<the commit's files>"} checks the commit's files alone. A commit that must go in as it is: add --no-verify.`;
}

/**
 * The names a module's text exports by its own statements (round 71, the round-70-tests-reach report point 1): an
 * exported declaration (`export const|function|class|interface|type|enum …`, `export default function x`) and the
 * names of an `export { a, b as c }` list (with or without `from`); an `export *`'s names aren't read.
 */
export function exportedNames(text: string): Set<string> {
  const out = new Set<string>();
  for (const m of text.matchAll(/^export\s+(?:declare\s+)?(?:default\s+)?(?:async\s+)?(?:abstract\s+)?(?:function\*?|const|let|var|class|interface|type|enum|namespace)\s+([A-Za-z_$][\w$]*)/gm)) out.add(m[1] as string);
  for (const m of text.matchAll(/^export\s+(?:type\s+)?\{([^}]*)\}/gm))
    for (const part of (m[1] as string).split(",")) {
      const words = part.replace(/^\s*type\s+/, "").trim().split(/\s+as\s+/);
      const name = (words[1] ?? words[0] ?? "").trim();
      if (/^[A-Za-z_$][\w$]*$/.test(name)) out.add(name);
    }
  return out;
}

/**
 * The names `importer` (a repository path, its text `text`) imports or re-exports from the module at `target` by a
 * relative specifier (`./x.ts`, `../a/x.js`): `import { a, b as c } from …`, `export { a } from …`, type-only ones
 * included (tsc fails on those too). A package specifier (`@efsim/logs`) isn't followed.
 */
export function importedNamesFrom(importer: string, text: string, target: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/(?:^|[\n;])\s*(?:import|export)\s+(?:type\s+)?(?:[\w$]+\s*,\s*)?\{([^}]*)\}\s*from\s*["']([^"']+)["']/g)) {
    const spec = m[2] as string;
    if (!spec.startsWith(".")) continue;
    const at = posix.normalize(posix.join(posix.dirname(importer), spec)).replace(/\.js$/, ".ts");
    if (at !== target && `${at}.ts` !== target && `${at}/index.ts` !== target) continue;
    for (const part of (m[1] as string).split(",")) {
      const name = (part.replace(/^\s*type\s+/, "").trim().split(/\s+as\s+/)[0] ?? "").trim();
      if (/^[A-Za-z_$][\w$]*$/.test(name)) out.push(name);
    }
  }
  return out;
}

/**
 * Why a commit by pathspec would not typecheck alone (round 71, the round-70-tests-reach report point 1: 31d1a93
 * dropped testlock.ts's re-exports while measure.ts, changed beside it and left for the next commit, still imported
 * them at HEAD's text; lint:changed had passed over the whole tree): `dropped`, each committed file with the exports
 * its HEAD text has and the commit's text lacks; `importers`, the changed TypeScript files the commit leaves out, each
 * with the names its HEAD text (what the commit's tree keeps) imports from a dropped file.
 */
export function droppedExportRefusal(hits: readonly { readonly importer: string; readonly file: string; readonly names: readonly string[] }[]): string | undefined {
  if (!hits.length) return undefined;
  const said = hits.slice(0, 3).map((h) => `${h.importer} imports ${h.names.slice(0, 4).join(", ")}${h.names.length > 4 ? ", …" : ""} from ${h.file}`).join("; ");
  return `git commit by pathspec that drops exports a file it leaves out still imports at HEAD (${said}${hits.length > 3 ? `; ${hits.length - 3} more` : ""}): that file's change sits beside this commit in the working tree, so lint:changed passed, but this commit's tree keeps its HEAD text and wouldn't typecheck (a bisect or verify-at at it fails). Commit the importer's change first (the edit that stays valid alone: an importer repointed to where the names already live), then this one; or both in one commit; or the hunks alone with node scripts/commit-hunks.ts (it typechecks the index). A commit that must go in as it is: add --no-verify.`;
}

/** The refusals of a command's commits run in `cwd` (a stale message, untracked pathspecs, an amend of others' files, unchecked TypeScript), or undefined. */
function commitRefusal(command: string, cwd: string): string | undefined {
  for (const part of commitParts(command)) {
    const at = resolve(cwd, part.cd ?? "");
    const why = staleCommit(part, at) ?? commitPartRefusal(part, at);
    if (why) return why;
  }
  return undefined;
}

function commitPartRefusal(part: CommitPart, cwd: string): string | undefined {
  const run = (args: readonly string[]) => spawnSync("git", args, { cwd, encoding: "utf8", maxBuffer: 64 << 20 });
  const files = (...args: string[]) => (run(args).stdout ?? "").split("\n").filter(Boolean);
  const root = run(["rev-parse", "--show-toplevel"]).stdout?.trim();
  if (!root) return undefined;
  const { paths, added } = part;
  const under = (folders: readonly string[], p: string) => folders.some((a) => a === "." || p === a || p.startsWith(a.replace(/\/?$/, "/")));
  const plain = paths.filter((p) => !p.startsWith(":") && !/[*?[]/.test(p) && !under(added, p));
  if (plain.length && run(["ls-files", "--error-unmatch", "--with-tree=HEAD", "--", ...plain]).status !== 0)
    return unknownPathRefusal(plain.filter((p) => run(["ls-files", "--error-unmatch", "--with-tree=HEAD", "--", p]).status !== 0), part.messageFile);
  // Without a path a commit takes the index; --all, every tracked change; --amend --only, nothing.
  const index = (paths.length && !part.include) || part.all || (part.amend && part.only) ? [] : files("diff", "--cached", "--name-only", "HEAD").filter((p) => !under(part.unstaged, p));
  if (part.amend && !paths.length) {
    const own = new Set(files("show", "-m", "--first-parent", "--format=", "--name-only", "HEAD"));
    const why = amendRefusal((part.all ? files("diff", "--name-only", "HEAD") : index).filter((p) => !own.has(p)));
    if (why) return why;
  }
  // A merge's own commit takes the other side's files, which no lint:changed here read.
  if (part.noVerify || (!paths.length && run(["rev-parse", "-q", "--verify", "MERGE_HEAD"]).status === 0)) return undefined;
  const scope = part.include ? [...paths, ...added] : paths.length ? paths : added;
  const fromDisk = [
    ...(part.all ? files("diff", "--name-only", "HEAD") : scope.length ? files("diff", "--name-only", "HEAD", "--", ...scope) : []),
    ...(added.length ? files("ls-files", "--others", "--exclude-standard", "--full-name", "--", ...scope) : []),
  ];
  const touched = [...new Set([...fromDisk, ...index])].filter(typedSource);
  if (!touched.length) return undefined;
  if (part.after !== undefined) return `a git commit of TypeScript chained after another command (${part.after.slice(0, 80)}): a check that fails doesn't stop it, and an edit there comes after this guard has read the files. Commit in a call of its own (a git add may go before it).`;
  const changed = touched.flatMap((path) => {
    if (fromDisk.includes(path)) return existsSync(join(root, path)) ? [{ path, hash: contentHash(readFileSync(join(root, path))) }] : [];
    const staged = run(["show", `:${path}`]);
    return staged.status === 0 ? [{ path, hash: contentHash(staged.stdout) }] : [];
  });
  let passed: Record<string, string> | undefined;
  try {
    passed = (JSON.parse(readFileSync(join(root, LINT_PASS_FILE), "utf8")) as Partial<LintPassRecord>).files;
  } catch {
    passed = undefined;
  }
  return uncheckedCommitRefusal(changed, passed) ?? droppedExports(touched, root, run);
}

/**
 * The dropped-export refusal (droppedExportRefusal) of a commit of `committed` (TypeScript paths, a deleted one too):
 * one `git diff` for the changed TypeScript files it leaves out, and a `git show` per file read at HEAD.
 */
function droppedExports(committed: readonly string[], root: string, run: (args: readonly string[]) => SpawnSyncReturns<string>): string | undefined {
  const atHead = (p: string) => {
    const r = run(["show", `HEAD:${p}`]);
    return r.status === 0 ? String(r.stdout) : undefined;
  };
  const dropped = committed.flatMap((file) => {
    const before = atHead(file);
    if (before === undefined) return [];
    const now = existsSync(join(root, file)) ? exportedNames(readFileSync(join(root, file), "utf8")) : new Set<string>();
    const gone = [...exportedNames(before)].filter((n) => !now.has(n));
    return gone.length ? [{ file, gone: new Set(gone) }] : [];
  });
  if (!dropped.length) return undefined;
  const leftOut = String(run(["diff", "--name-only", "HEAD"]).stdout ?? "").split("\n").filter((p) => typedSource(p) && !committed.includes(p));
  const hits = leftOut.flatMap((importer) => {
    const text = atHead(importer);
    if (text === undefined) return [];
    return dropped.flatMap((d) => {
      const names = [...new Set(importedNamesFrom(importer, text, d.file).filter((n) => d.gone.has(n)))];
      return names.length ? [{ importer, file: d.file, names }] : [];
    });
  });
  return droppedExportRefusal(hits);
}

/** The commands of a call: its parts between `&&`, `||`, `;`, pipes and newlines outside quotes, roughly. */
function commandParts(command: string): string[] {
  const parts: string[] = [];
  let from = 0;
  for (const m of command.matchAll(/'[^']*'|"(?:[^"\\]|\\.)*"|(&&|\|\|?|;|\n)/g)) {
    if (m[1] === undefined) continue;
    parts.push(command.slice(from, m.index));
    from = m.index + m[0].length;
  }
  return [...parts, command.slice(from)].filter((p) => p.trim());
}

/** A command of several: its refusal says none of them ran. */
export const chained = (command: string): boolean => commandParts(command).length > 1;

/** The refusal's text as the hook prints it: the reason, and for a chained call that nothing in it ran. */
export function refusalText(command: string, why: string): string {
  return `bash-guard: refused ${why}${chained(command) ? " Nothing in this call ran, its other commands included: run them again, each in a call of its own." : ""}\n`;
}

/**
 * Which copy of the guard judged a `--check` (round 62, the round-60-test-reach report point 4): `self`, this file;
 * `mainRoot`, the main checkout's root (the git common dir's parent), whose copy the hook runs.
 */
export function guardCopy(self: string, mainRoot: string | undefined): string {
  const root = resolve(dirname(self), "..");
  if (mainRoot === undefined) return `bash-guard: judged by ${self}`;
  if (resolve(mainRoot) === root) return `bash-guard: judged by the main checkout's copy (${self}), the one the hook runs`;
  return `bash-guard: judged by this worktree's copy (${self}); the hook runs the main checkout's (${join(mainRoot, "scripts", "bash-guard.ts")}), so a guard edit here reaches the hook only from its merge into main`;
}

async function main(argv: readonly string[]): Promise<number> {
  if (argv[0] === "--check" || argv[0] === "--check-file") {
    const command = argv[0] === "--check-file" ? readFileSync(argv[1] ?? "", "utf8").replace(/\n$/, "") : argv.slice(1).join(" ");
    // A command checked by hand is judged as a foreground call.
    const why = refusal(command) ?? commitRefusal(command, process.cwd()) ?? pendingCostsRefusal(command, gitHistory(process.cwd())) ?? (await lockedView(command, false));
    process.stdout.write(why ? `refused: ${why}\n` : "ok\n");
    const self = fileURLToPath(import.meta.url);
    const common = spawnSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: dirname(self), encoding: "utf8" });
    process.stderr.write(`${guardCopy(self, common.status === 0 ? dirname(common.stdout.trim()) : undefined)}\n`);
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
    why ??= commitRefusal(command, typeof input.cwd === "string" ? input.cwd : process.cwd());
  } catch {
    // never block on the guard's own failure
  }
  try {
    why ??= pendingCostsRefusal(command, gitHistory(typeof input.cwd === "string" ? input.cwd : process.cwd()));
  } catch {
    // never block on the guard's own failure
  }
  try {
    why ??= await lockedView(command, input.tool_input?.run_in_background === true, typeof input.cwd === "string" ? input.cwd : process.cwd());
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
