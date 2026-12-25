// Applies a batch of exact text replacements from an edits file: the one-command form of an edit that would otherwise
// tempt a heredoc or a multi-line `python3 -c` (CLAUDE.md "Worktrees and sub-agents"; three rounds in four had one
// slip through, once writing a shell's command substitutions of Markdown backticks into docs/open-problems.md). The
// edits file is written with the Write tool, so its text never passes through a shell: backticks, `$`, quotes and
// newlines are taken as they are.
//
// Usage: node scripts/edit.ts <edits file> [--dry-run | --status | --reverse]
//
// The edits file: a `@@@ <path>` line names the file (relative to the repository root, or absolute) for the blocks
// after it; each block replaces one exact text with another:
//
//   @@@ docs/open-problems.md
//   <<<<<<<
//   the old text (exactly as in the file: one or more lines, or a part of one line)
//   =======
//   the new text (empty: the old text is deleted, whole lines with their line break; to leave a blank line there, take
//   a neighbouring line into the block)
//   >>>>>>>
//
// The old text is matched as an exact substring, so a part of a line works: a name inside a long one-line import, a
// cell of a table row (round 23, the team-SP report point 4: a 600-character import line was edited with sed, as
// the header said whole lines). It must still occur once; where it repeats, give more of the line around it.
//
// `<<<<<<< all` replaces every occurrence (at least one); `<<<<<<< end` takes no old text and appends the new lines at
// the end of the file (a new describe block, a journal paragraph; its `=======` may be left out, and so may its
// `>>>>>>>` where the next `@@@` line or the end of the edits file closes it, trailing blank lines dropped: round 21,
// one append per report written in one go); `@@@ new <path>`
// creates a file that mustn't exist yet, from its blocks' new text. Markers are whole lines; anything outside blocks is
// ignored (comments).
//
// Inside an `end` block, or a block of a `@@@ new` file, a Markdown ``` fence's lines are text: a `@@@`, `<<<<<<<`,
// `=======` or `>>>>>>>` line inside one closes nothing (round 66, the round-64-lint-premerge-friction report point 1:
// an append of for-the-lead prose, whose fenced edit.ts blocks name CLAUDE.md, was closed at its first fenced `@@@ CLAUDE.md`
// line and the rest applied to CLAUDE.md).
//
// The markers are git's conflict markers, so a block can't hold a conflict region (round 66, the
// round-64-measure-identity-friction report point 2: a merge's `<<<<<<< HEAD` … `>>>>>>> main` read as delimiters, one
// block half applied). A block under the default markers refuses an unfenced line shaped like git's (`<<<<<<< HEAD`,
// `>>>>>>> main`, `|||||||`, a second `=======`), naming its line. The other markers take any text:
//
//   @@@ scripts/tried.ts
//   @@<                      (or `@@< all`, `@@< end`)
//   the old text: git's markers, `@@@` lines and fences here are text
//   @@=
//   the new text
//   @@>
//
// Inside such a block only its first `@@=` and its `@@>` are markers, and its `@@>` is never left out.
//
// All or nothing: every old text must occur exactly once (`all`: at least once) in the file as the earlier blocks
// left it, or nothing is written and each miss is reported with the file's nearest line. After writing, each edited
// Markdown file is checked for shell-substitution damage (scripts/damaged-text.ts damagedText: an empty code span, a
// double space or "()" in prose, a space before a comma or full stop), which `npm test` checks over every doc too.
//
// An edits file never applied to the tree (round 35, the round-37-stage report point 2: a held-back change in another
// agent's files): every --patch, --variant-patch and --against-patch (at-commit, with-lock, measure, `zmdlogs unaided`)
// takes an edits file as it takes a diff, made one over the code it goes on (editsDiff; round 127: one file for all of
// them), and `node scripts/tried.ts new <slug> --edits <file>` keeps it as a diff over HEAD.
//
// After a restart or a summary-continued session (round 40, the round-36-friction-b report point 3: which edits files
// were applied took a diff read):
//   --status   per block whether the tree has it: `applied` (its new text there, its old text gone or inside the
//              new), `pending` (its old text there as it needs) or `neither`; nothing written (editStatus)
//
// Several points' edits in the same files, committed one point at a time (round 68, the round-66-engine report point
// 1: three points' edits shared five files, one import line holding two points' hunks, and taking them apart took a
// snapshot's stale files and a hand-written reversal):
//   --reverse  takes the edits file's changes out of the tree: every block applied new → old, the blocks and files
//              in reverse order, all or nothing as ever (reverseEdits); an `end` block's appended lines are taken off
//              the file's end, a `@@@ new` file is deleted where its text is still the blocks' own. A deletion (an
//              empty new text) or an `all` block whose new text is empty can't be reversed (nothing marks its place):
//              refused. `node scripts/edit.ts <file>` puts the changes back.
//   One point's edits alone into a commit: `node scripts/commit-hunks.ts --edits <file>… -F <message>` (its header).

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { damagedText } from "./damaged-text.ts";
import { printHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export interface EditBlock {
  readonly mode: "once" | "all" | "end";
  readonly old: string;
  readonly new: string;
  /** The block's first line in the edits file (1-based), for messages. */
  readonly line: number;
  /** A reversed `end` block (reverseEdits): its new text is taken off the file's end. */
  readonly unend?: boolean;
}

export interface FileEdits {
  readonly path: string;
  /** `@@@ new <path>`: the file is created (it mustn't exist). */
  readonly create: boolean;
  readonly blocks: readonly EditBlock[];
  /** A reversed `@@@ new` file (reverseEdits): the file is deleted, its text having to be the blocks' own. */
  readonly remove?: boolean;
}

/**
 * An edits file's reversal (edit.ts --reverse; round 68): the files and their blocks in reverse order, each block's
 * texts swapped; an `end` block is marked `unend` (applyEdits takes its new text off the file's end), a created file
 * `remove` (deleted). Throws on a block nothing marks the place of: a deletion (empty new text).
 */
export function reverseEdits(files: readonly FileEdits[]): FileEdits[] {
  return [...files].reverse().map((f) => {
    if (f.create) return { path: f.path, create: false, remove: true, blocks: f.blocks };
    const blocks = [...f.blocks].reverse().map((b): EditBlock => {
      if (b.mode !== "end" && b.new === "") throw new Error(`${f.path}: the block at line ${b.line} deletes its text: a deletion can't be reversed (nothing marks its place)`);
      return b.mode === "end" ? { ...b, unend: true } : { mode: b.mode, old: b.new, new: b.old, line: b.line };
    });
    return { path: f.path, create: false, blocks };
  });
}

const OPEN = /^<{7}(?: (all|end))?$/;
const MID = /^={7}$/;
const CLOSE = /^>{7}$/;
const FILE = /^@@@ (new )?(.+?)\s*$/;
/** The other markers (round 66): everything between them is text but the first `@@=` and the `@@>`. */
const ALT_OPEN = /^@@<(?: (all|end))?$/;
const ALT_MID = /^@@=$/;
const ALT_CLOSE = /^@@>$/;
/** A line git writes into a conflicted file: its markers with a label, or the diff3 base marker. */
const GIT_MARKER = /^(?:<{7} \S|>{7} \S|\|{7}(?: |$))/;
const FENCE = /^\s*```/;

/** The edits file's files and blocks, in order; throws on a malformed block. */
export function parseEdits(text: string): FileEdits[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const out: { path: string; create: boolean; blocks: EditBlock[] }[] = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i] as string;
    const f = FILE.exec(l);
    if (f) {
      out.push({ path: f[2] as string, create: f[1] !== undefined, blocks: [] });
      i++;
      continue;
    }
    const alt = ALT_OPEN.exec(l);
    const o = alt ?? OPEN.exec(l);
    if (!o) {
      i++;
      continue;
    }
    const start = i + 1;
    const file = out[out.length - 1];
    if (!file) throw new Error(`line ${start}: a block before any "@@@ <path>" line`);
    const mode = (o[1] ?? "once") as EditBlock["mode"];
    const old: string[] = [];
    const neu: string[] = [];
    let part: string[] = old;
    let mid = false;
    let unclosed = false;
    // A ``` fence's lines are text in an "end" block or a created file's (round 66): its start line, or 0.
    const fences = !alt && (mode === "end" || file.create);
    let fence = 0;
    i++;
    for (;;) {
      if (alt) {
        if (i >= lines.length) throw new Error(`line ${start}: the block isn't closed ("@@>")`);
        const x = lines[i] as string;
        i++;
        if (ALT_MID.test(x) && !mid) {
          mid = true;
          part = neu;
        } else if (ALT_CLOSE.test(x)) break;
        else part.push(x);
        continue;
      }
      if (fence && i >= lines.length) throw new Error(`line ${start}: the block isn't closed: the \`\`\` fence opened at line ${fence} is still open (a fence's lines are text)`);
      // An "end" block ends at the next "@@@" line or the file's end too (round 20's own report point 2).
      if (mode === "end" && !fence && (i >= lines.length || FILE.test(lines[i] as string))) {
        unclosed = true;
        break;
      }
      if (i >= lines.length) throw new Error(`line ${start}: the block isn't closed (">>>>>>>")`);
      const x = lines[i] as string;
      i++;
      if (fences && FENCE.test(x)) fence = fence ? 0 : i;
      else if (fence) {
        part.push(x);
        continue;
      }
      if (MID.test(x) && !mid) {
        mid = true;
        part = neu;
        continue;
      }
      if (CLOSE.test(x)) break;
      if (OPEN.test(x) || FILE.test(x)) throw new Error(`line ${i}: "${x}" inside the block opened at line ${start}`);
      if (GIT_MARKER.test(x) || MID.test(x)) throw new Error(`line ${i}: "${x}" inside the block opened at line ${start} is a git conflict marker's shape: a block holding one takes the "@@<" / "@@=" / "@@>" markers (this script's header)`);
      part.push(x);
    }
    // An "end" block replaces nothing, so its "=======" may be left out (round 12 friction point 6): the lines are the new text.
    if (!mid && mode === "end") {
      neu.push(...old.splice(0));
      mid = true;
    }
    // Closed by a "@@@" line or the file's end: the blank lines before it separate blocks, they aren't text.
    if (unclosed) while (neu.length && (neu.at(-1) as string).trim() === "") neu.pop();
    if (!mid) throw new Error(`line ${start}: the block has no "=======" line`);
    // The markers' one easy typo (round 10 friction point 4): the mode on a line of its own, read as the old text.
    if (mode === "once" && (old.join("\n").trim() === "end" || old.join("\n").trim() === "all")) throw new Error(`line ${start}: the old text is "${old.join("").trim()}": did you mean "<<<<<<< ${old.join("").trim()}" (the mode on the marker's own line)?`);
    if (mode === "end" && old.length) throw new Error(`line ${start}: an "end" block takes no old text (it appends)`);
    if (mode !== "end" && !file.create && !old.length) throw new Error(`line ${start}: no old text (use "<<<<<<< end" to append)`);
    file.blocks.push({ mode, old: old.join("\n"), new: neu.join("\n"), line: start });
  }
  return out;
}

const count = (s: string, sub: string) => {
  let n = 0;
  for (let at = s.indexOf(sub); at >= 0; at = s.indexOf(sub, at + sub.length)) n++;
  return n;
};

/** `text` with every `old` replaced; whole lines replaced by nothing go with their line break. */
function replaced(text: string, old: string, by: string): string {
  let out = "";
  let from = 0;
  for (let at = text.indexOf(old); at >= 0; at = text.indexOf(old, from)) {
    out += text.slice(from, at) + by;
    from = at + old.length;
    if (by === "" && (at === 0 || text[at - 1] === "\n") && text[from] === "\n") from++;
  }
  return out + text.slice(from);
}

/** The line of `text` most like `old`'s first non-blank line (for a miss's message), or "". */
function nearest(text: string, old: string): string {
  const want = (old.split("\n").find((l) => l.trim()) ?? "").trim();
  if (!want) return "";
  const words = new Set(want.split(/\s+/));
  let best = { score: 0, line: 0, text: "" };
  text.split("\n").forEach((l, i) => {
    const score = l.split(/\s+/).filter((w) => words.has(w)).length;
    if (score > best.score) best = { score, line: i + 1, text: l.trim() };
  });
  return best.score ? ` (nearest: line ${best.line}: ${best.text.slice(0, 120)})` : "";
}

/**
 * The files' new texts, or the misses: every block applied in order to the text the earlier ones left. `read` gives a
 * file's current text (undefined: it doesn't exist).
 */
export function applyEdits(files: readonly FileEdits[], read: (path: string) => string | undefined): { texts: Map<string, string>; errors: string[]; removed: string[] } {
  const texts = new Map<string, string>();
  const errors: string[] = [];
  const removed: string[] = [];
  for (const f of files) {
    const had = texts.get(f.path) ?? read(f.path);
    if (f.remove) {
      const own = f.blocks.map((b) => `${b.new}\n`).join("");
      if (had !== own) errors.push(`${f.path}: ${had === undefined ? "no such file to delete" : "its text is no longer the created file's own (edited since): not deleted"}`);
      else {
        texts.delete(f.path);
        removed.push(f.path);
      }
      continue;
    }
    if (f.create && had !== undefined) {
      errors.push(`${f.path}: "@@@ new" but the file exists`);
      continue;
    }
    if (!f.create && had === undefined) {
      errors.push(`${f.path}: no such file ("@@@ new ${f.path}" creates one)`);
      continue;
    }
    let s = had ?? "";
    for (const b of f.blocks) {
      if (b.unend) {
        const tail = `${b.new}\n`;
        if (s.endsWith(tail)) s = s.slice(0, s.length - tail.length);
        else errors.push(`${f.path}: the block at line ${b.line} appended text the file no longer ends with`);
        continue;
      }
      if (f.create || b.mode === "end") {
        s = s === "" ? `${b.new}\n` : `${s}${s.endsWith("\n") ? "" : "\n"}${b.new}\n`;
        continue;
      }
      const n = count(s, b.old);
      if (b.mode === "all" ? n === 0 : n !== 1) {
        errors.push(`${f.path}: the block at line ${b.line} ${n === 0 ? "doesn't match" : `matches ${n} times (give more context, or "<<<<<<< all")`}${n === 0 ? nearest(s, b.old) : ""}`);
        continue;
      }
      s = replaced(s, b.old, b.new);
    }
    texts.set(f.path, s);
  }
  return { texts, errors, removed };
}

/**
 * Whether a patch file's text is an edits file (a line names a file, `@@@ <path>`, words may stand above it) rather
 * than a diff (its lines start with a space, + or - or name a hunk or a file; a diff of an edits file too).
 */
export const isEditsText = (text: string): boolean => /^@@@ /m.test(text);

/**
 * An edits file as a unified diff over some code, nothing written to the tree (round 35, the round-37-stage report
 * point 2: a variant in another agent's files was built from hand copies and `diff -u`): what a patch option makes of
 * one (at-commit.ts applyPatch, measure.ts editsArgs) and `tried.ts new --edits`. `read(path)` gives a file's text in the code the diff goes on (a
 * path relative to the repository root; undefined: no such file); an absolute path in the edits file is taken relative
 * to `root`. The diff is git's (`git diff --no-index` per file, its headers rewritten to `a/<path>` / `b/<path>`), so
 * `git apply` takes it. `errors`: applyEdits' misses (no diff then).
 */
export function editsDiff(text: string, read: (path: string) => string | undefined, root = ROOT): { readonly diff: string; readonly files: readonly string[]; readonly errors: readonly string[] } {
  const files = parseEdits(text).map((f) => ({ ...f, path: isAbsolute(f.path) ? relative(root, f.path) : f.path }));
  if (!files.length) return { diff: "", files: [], errors: ['no file named ("@@@ <path>" lines)'] };
  const outside = files.filter((f) => f.path.startsWith("..")).map((f) => `${f.path}: outside the repository`);
  if (outside.length) return { diff: "", files: [], errors: outside };
  const { texts, errors } = applyEdits(files, read);
  if (errors.length) return { diff: "", files: [], errors };
  const dir = mkdtempSync(join(tmpdir(), "efsim-edits-diff-"));
  try {
    let diff = "";
    for (const [path, now] of texts) {
      const was = read(path);
      if (was === now) continue;
      const [a, b] = [join(dir, "a"), join(dir, "b")];
      writeFileSync(b, now);
      if (was !== undefined) writeFileSync(a, was);
      const r = spawnSync("git", ["diff", "--no-index", "--no-color", "--no-ext-diff", "--", was === undefined ? "/dev/null" : a, b], { cwd: dir, encoding: "utf8", maxBuffer: 256 << 20 });
      if (r.status !== 1) throw new Error(`git diff --no-index for ${path}: ${r.stderr.trim() || `exit ${r.status}`}`);
      const at = r.stdout.search(/^@@ /m);
      const head = [`diff --git a/${path} b/${path}`, ...(was === undefined ? ["new file mode 100644", "--- /dev/null"] : [`--- a/${path}`]), `+++ b/${path}`];
      diff += `${head.join("\n")}\n${r.stdout.slice(at)}`;
    }
    return { diff, files: [...texts.keys()], errors: [] };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** What the tree holds of one block (editStatus). */
export type BlockStatus = "applied" | "pending" | "neither";

/**
 * Each block's status against the files as they are (no block applied first): `applied` where its new text is there
 * and its old one gone (or inside the new: an insertion after it), `pending` where its old text is there as the block
 * needs (once; `all`: at least once), else `neither`. An `end` block or a created file: `applied` where the new text
 * is there, else `pending` (a created file: where it doesn't exist yet). A deletion (empty new text) reads `applied`
 * where the old text is gone.
 */
export function editStatus(files: readonly FileEdits[], read: (path: string) => string | undefined): { readonly path: string; readonly line: number; readonly status: BlockStatus }[] {
  const out: { path: string; line: number; status: BlockStatus }[] = [];
  for (const f of files) {
    const s = read(f.path);
    for (const b of f.blocks) {
      let status: BlockStatus;
      if (f.create || b.mode === "end") status = s !== undefined && s.includes(b.new) ? "applied" : f.create && s !== undefined ? "neither" : "pending";
      else if (s === undefined) status = "neither";
      else {
        const [o, n] = [count(s, b.old), b.new === "" ? 0 : count(s, b.new)];
        const hasNew = b.new === "" ? o === 0 : n > 0;
        if (hasNew && (o === 0 || b.new.includes(b.old))) status = "applied";
        else if (b.mode === "all" ? o > 0 : o === 1) status = "pending";
        else status = "neither";
      }
      out.push({ path: f.path, line: b.line, status });
    }
  }
  return out;
}

function main(argv: readonly string[]): number {
  const dry = argv.includes("--dry-run");
  const file = argv.find((a) => !a.startsWith("--"));
  if (!file) {
    process.stderr.write("usage: node scripts/edit.ts <edits file> [--dry-run | --status]   (the format: this script's header)\n");
    return 2;
  }
  const parsed = parseEdits(readFileSync(file, "utf8")).map((f) => ({ ...f, path: isAbsolute(f.path) ? f.path : join(ROOT, f.path) }));
  let files: FileEdits[] = parsed;
  if (argv.includes("--reverse")) {
    try {
      files = reverseEdits(parsed);
    } catch (e) {
      process.stderr.write(`edit: ${(e as Error).message.replace(ROOT + "/", "")}\nedit: nothing written\n`);
      return 1;
    }
  }
  if (!files.length) {
    process.stderr.write(`edit: ${file} names no file ("@@@ <path>" lines)\n`);
    return 2;
  }
  const rel = (p: string) => relative(ROOT, p) || p;
  if (argv.includes("--status")) {
    const st = editStatus(files, (p) => (existsSync(p) ? readFileSync(p, "utf8") : undefined));
    for (const s of st) process.stdout.write(`edit: ${rel(s.path)}: the block at line ${s.line}: ${s.status}\n`);
    const n = (k: BlockStatus) => st.filter((s) => s.status === k).length;
    process.stdout.write(`edit: ${file}: ${n("applied")} applied, ${n("pending")} pending, ${n("neither")} neither (nothing written)\n`);
    return 0;
  }
  const { texts, errors, removed } = applyEdits(files, (p) => (existsSync(p) ? readFileSync(p, "utf8") : undefined));
  if (errors.length) {
    for (const e of errors) process.stderr.write(`edit: ${e.replace(ROOT + "/", "")}\n`);
    process.stderr.write("edit: nothing written\n");
    return 1;
  }
  const verb = argv.includes("--reverse") ? (dry ? "would reverse" : "reversed") : dry ? "would apply" : "applied";
  for (const p of removed) {
    if (!dry) rmSync(p);
    process.stdout.write(`edit: ${rel(p)}: ${dry ? "would delete" : "deleted"} (a created file, reversed)\n`);
  }
  for (const [p, s] of texts) {
    const blocks = files.filter((f) => f.path === p).reduce((n, f) => n + f.blocks.length, 0);
    if (!dry) writeFileSync(p, s);
    process.stdout.write(`edit: ${rel(p)}: ${blocks} block(s) ${verb}\n`);
    if (p.endsWith(".md")) for (const d of damagedText(s)) process.stderr.write(`edit: ${rel(p)}:${d.line}: ${d.why}: ${d.text}\n`);
  }
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
