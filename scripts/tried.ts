// The tried-and-dropped diffs of docs/tried/ by what they touch (round 20, the Liino report point 2: a tail-cut diff
// tried hours earlier by another round was derived again, measured twice, and its file overwritten by name, because
// docs/tried/ could be searched only by file name or prose).
//
// Usage:
//   node scripts/tried.ts --touching <file>[:<function>] | <function> | <word>  (repeatable)
//     the diffs whose hunks touch that file (a path's tail is enough: replayrun.ts), that function (the hunk's
//     `@@ … function` context or a function its lines declare), or whose header names that word (a reading id, a
//     fixture, a rule's constant); each with its header's first line. Run it before measuring a rule change.
//   node scripts/tried.ts index
//     every diff, the files and functions its hunks touch, and its header's first line.
//   node scripts/tried.ts new <slug> -- <path…>
//     writes docs/tried/<today>-<slug>.diff from the working tree against HEAD there, staged and new files too, under a
//     header skeleton to fill in (what it does, the measure's lines, why it was dropped, what would make it work)
//     with a `Base: <commit>` line (HEAD: the commit it applies to; round 25, round 24's own report point 2);
//     refuses a name that exists (the overwrite of round 19's tail-own-landing.diff) and an empty diff.
//   node scripts/tried.ts new <slug> --commits <base>..<ref> -- <path…>
//     the same from `git diff <base> <ref> -- <path…>` (a change already in a WIP commit, as the rules ask before a
//     long measure), with `Base: <base>` (round 33, the round-35-freezes report point 3: the prototype was committed,
//     so `new` found nothing, and its Base line would have named the commit holding the change). <base> needn't be an
//     ancestor of <ref> (`git diff <a> <b>` reads two trees, no history): a held-back change, committed in <x> and
//     reverted since, is `--commits HEAD..<x>`, the diff that puts it back on HEAD, `Base: HEAD` (round 56, the
//     round-55-laevatain report point 5: a reset and a temporary commit for what this one command writes). Mind
//     the paths' later commits: the diff also undoes what HEAD changed there after <x> (comments naming the diff).
//   node scripts/tried.ts new <slug> --from-copy <dir> [-- <path…>]
//     the change made in an at-commit copy, its patches included and new files too, `Base:` the copy's commit (round
//     136: a prototype in files another agent held, its diff made by three scratch scripts).
//   node scripts/tried.ts new <slug> --set <file>:<CONST>=<value>… [--at <ref>]
//     the diff of a constant's value, made as measure's --set makes it (each one-line declaration `[export] const
//     CONST = …;` set on <ref>'s file, default HEAD), `Base: <ref>`: a dropped value kept without editing the tree
//     (round 34, the round-36-error-kinds report point 2: TAIL_END_MS 0 was kept by edit, `new`, revert, while
//     background jobs read the tree).
//   node scripts/tried.ts new <slug> --edits <scratch/edits-n.txt>… [--at <ref>]
//     the diff a scripts/edit.ts edits file makes on <ref>'s files (default HEAD), `Base: <ref>`, the tree untouched:
//     a held-back change in another agent's files, as `measure --variant-patch` measured it (round 35, the
//     round-37-stage report point 2).
//   node scripts/tried.ts new <slug> --kit-edit '<kit.json> <path> (--set <json> | --delete | --insert <json>)'… [--at <ref>]
//     the diff scripts/kit-edit.ts's edit makes on <ref>'s kit file (default HEAD), `Base: <ref>`, the tree untouched
//     (a path pattern, `[*]` and `[?field=value]`, edits every node it names): a kit reading's strict or loose form
//     kept and measured (`measure --variant-patch`) without a stray edit to restore (round 56, the
//     round-55-typhoeus-team report point 5: a scratch regex, `new`, and a hand restore of the kit).
//   node scripts/tried.ts run <docs/tried/x.diff> [--with <view.diff>]… [--set <file>:<CONST>=<value>]… [--at <ref>] -- <efsim args…>
//     the diff on its own base (its Base line; --at for another, HEAD for a diff without one), then each --with diff
//     (a view built after it was dropped), in a worktree of their own: `efsim <args>` there, its output printed. The
//     check that a tool built for a dropped rule's failure catches the episode that motivated it.
//   node scripts/tried.ts run --set <file>:<CONST>=<value>… [--with <view.diff>]… [--at <ref>] -- <efsim args…>
//     no diff: any view at <ref>'s code (default HEAD) with the constants set, in a worktree of its own (round 34,
//     the round-36-error-kinds report point 2: whether 32 tail-cut rounds leave a tail kept by `rounds` took an edit
//     of replayrun.ts and `zmdlogs decisions --all` under with-lock, reading the tree when its turn came). The
//     views run in-process, so `efsim` itself takes no --set; `node scripts/cli-ab.ts <ref> --patch <diff>` compares
//     the two sides (`tried.ts new … --set` writes the diff).
//   node scripts/tried.ts refresh <docs/tried/x.diff> [--at <ref>]
//     the diff made again on <ref>'s code (default HEAD): applied with `git apply -3` in a scratch worktree, the
//     result written back under the same header, or the files whose hunks conflict named and nothing written (round
//     21, the tail-cut report point 2: a tried diff's context goes stale as its function changes, and `measure
//     --patch` or `cli-ab --patch` then refuse it).
//   node scripts/tried.ts refresh <docs/tried/x.diff> --commits <base>..<ref>
//     the diff's body replaced by `git diff <base> <ref> -- <the paths the diff touches>`, its header kept and its
//     Base line set to <base> (one added under the first line where it has none): a diff whose hunks conflict,
//     re-applied by hand and committed, written back under its name (round 40, the round-39-combo-hold report point
//     2: a scratch script joined the old header to `git diff`, since `new` refuses an existing name and `git diff >`
//     over one loses the header). Refuses an empty diff. As for `new`, <base> needn't be an ancestor: a held-back
//     diff whose hunks no longer merge on HEAD is `refresh <diff> --commits HEAD..<the commit that had it>`.
//   node scripts/tried.ts adopt <docs/tried/x.diff> [--dry-run]
//     the diff's end of life once its change is in the tree (round 52, the round-49-held-back report point 2: adopting
//     two held-back diffs touched five places by hand): refuses unless its hunks are in the working tree (`git apply
//     --reverse --check`: a partial adoption shows), then `git rm` the diff, drops its entry from docs/tried/README.md
//     (its bullet and the bullet's indented lines), and prints every other tracked mention of its file name
//     (path:line; docs/journal/, the journal page and the hold-outs left out) for the agent to rewrite. --dry-run
//     checks and prints without changing anything. The commit stays the agent's.
//
// tests/tried.test.ts checks that every diff there has a header before its first `diff --git` line (a `git diff >`
// over an existing file loses it) and a line in docs/tried/README.md.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { atCommit, removeAtCommit, snapshotCommit } from "./at-commit.ts";
import { editsDiff } from "./edit.ts";
import { HOLDOUT_PATHSPECS } from "./holdout-paths.ts";
import { editAll, parseEditSpec, textDiff } from "./kit-edit.ts";
import { combinedPatch, parseSet } from "./set-constants.ts";
import { headerUsage, printSubcommandHelp } from "./usage.ts";
import { youngGenerationEnv } from "./young-generation.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const TRIED_DIR = join(ROOT, "docs/tried");

/** One diff's index entry: its file name, the header's text, and per touched file the functions its hunks touch. */
export interface TriedDiff {
  readonly name: string;
  readonly header: string;
  readonly files: ReadonlyMap<string, readonly string[]>;
}

/** A function name in a line: `function x(`, `const x = (` / `= async (`, a method `x(…) {`. */
function declared(line: string): string | null {
  const m = /\bfunction\s+([A-Za-z_$][\w$]*)/.exec(line) ?? /\b(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*(?::[^=]+)?=>/.exec(line) ?? /^\s*(?:export\s+)?(?:interface|type|class)\s+([A-Za-z_$][\w$]*)/.exec(line);
  return m ? (m[1] as string) : null;
}

/** Parses a diff file: the text before its first `diff --git` line is the header. */
export function parseTried(name: string, text: string): TriedDiff {
  const lines = text.split("\n");
  const first = lines.findIndex((l) => l.startsWith("diff --git "));
  const header = (first < 0 ? lines : lines.slice(0, first)).join("\n").trim();
  const files = new Map<string, string[]>();
  let file: string | null = null;
  for (const l of first < 0 ? [] : lines.slice(first)) {
    const d = /^diff --git [ab]\/(\S+) [ab]\/(\S+)/.exec(l);
    if (d) {
      file = d[2] as string;
      if (!files.has(file)) files.set(file, []);
      continue;
    }
    if (file === null) continue;
    const fns = files.get(file) as string[];
    const add = (f: string | null) => {
      if (f && !fns.includes(f)) fns.push(f);
    };
    const h = /^@@ [^@]+ @@ ?(.*)$/.exec(l);
    if (h) add(declared(h[1] as string));
    else if (/^[ +-]/.test(l) && !/^(\+\+\+|---) /.test(l)) add(declared(l.slice(1)));
  }
  return { name, header, files };
}

export function triedDiffs(dir = TRIED_DIR): TriedDiff[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith(".diff"))
    .sort()
    .map((f) => parseTried(f, readFileSync(join(dir, f), "utf8")));
}

/** Whether a diff touches `<file>[:<function>]`, a function, or names a word in its header. */
export function touches(d: TriedDiff, query: string): string | null {
  const [file, fn] = query.includes(":") ? (query.split(":", 2) as [string, string]) : [query, undefined];
  const pathLike = /[/.]/.test(file);
  for (const [f, fns] of d.files) {
    if (pathLike && (f === file || f.endsWith(`/${file}`))) {
      if (fn === undefined) return f;
      if (fns.includes(fn)) return `${f}:${fn}`;
    }
    if (!pathLike && fns.includes(query)) return `${f}:${query}`;
  }
  if (fn === undefined && d.header.includes(query)) return "its header";
  return null;
}

const firstLine = (d: TriedDiff) => d.header.split("\n")[0] ?? "";

export function touchingText(diffs: readonly TriedDiff[], queries: readonly string[]): string {
  const out: string[] = [];
  for (const q of queries) {
    const hits = diffs.flatMap((d) => {
      const why = touches(d, q);
      return why ? [`  docs/tried/${d.name} (${why}): ${firstLine(d)}`] : [];
    });
    out.push(`${q}: ${hits.length ? `${hits.length} tried diff(s)` : "no tried diff touches it"}`, ...hits);
  }
  return out.join("\n");
}

export function indexText(diffs: readonly TriedDiff[]): string {
  return diffs.flatMap((d) => [`docs/tried/${d.name}: ${firstLine(d)}`, ...[...d.files].map(([f, fns]) => `  ${f}${fns.length ? `: ${fns.join(", ")}` : ""}`)]).join("\n");
}

/** The header skeleton `new` writes above the diff. */
export function headerSkeleton(slug: string, date: string, base?: string): string {
  return [
    `${slug.replace(/-/g, " ")} (${date}): <one line: what it does>.`,
    "",
    ...(base !== undefined ? [`Base: ${base}`, ""] : []),
    "What it does: <the rule, the function, the reading>.",
    "",
    "Measured: <the summary's lines, development and hold-out>.",
    "",
    "Why dropped: <…>. What would make it work: <…>.",
    "",
    "",
  ].join("\n");
}

/**
 * The git command of a `<base>..<ref>`'s diff, `git diff <base> <ref>`, Base the base commit (its full id from `resolve`).
 * Two trees, no history: `HEAD..<x>` with <x> an older commit holding a change HEAD reverted is the held-back change,
 * Base HEAD.
 */
export function newSource(commits: string, resolveRef: (ref: string) => string): { readonly diffArgs: readonly string[]; readonly base: string } {
  const m = /^([^.\s]+)\.\.([^.\s]*)$/.exec(commits);
  if (!m) throw new Error(`--commits takes <base>..<ref> (got ${commits})`);
  const [base, ref] = [m[1] as string, m[2] || "HEAD"];
  return { diffArgs: ["diff", resolveRef(base), resolveRef(ref)], base: resolveRef(base) };
}

const commitIn = (root: string) => (ref: string): string => {
  const x = spawnSync("git", ["rev-parse", "--verify", `${ref}^{commit}`], { cwd: root, encoding: "utf8" });
  if (x.status !== 0) throw new Error(`no commit ${ref}`);
  return x.stdout.trim();
};

/**
 * What `tried.ts new` keeps of some paths: the commits' change, or that of a tree against its HEAD (`copy`'s, else `root`'s
 * own), as a snapshot of it has it: a file git doesn't know yet, and one only staged, is part of the change.
 */
export function newDiff({ commits, copy }: { readonly commits?: string | undefined; readonly copy?: string | undefined }, paths: readonly string[], root = ROOT): { readonly diff: string; readonly base: string } {
  if (copy !== undefined && commits !== undefined) throw new Error("tried new --from-copy takes the diff from the copy: not with --commits");
  const made = commits === undefined ? snapshotCommit(copy === undefined ? root : resolve(copy), { quiet: true }) : undefined;
  const { diffArgs, base } = newSource(made ? `${made.head}..${made.commit}` : (commits as string), commitIn(root));
  const r = spawnSync("git", [...diffArgs, "--", ...paths], { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`git diff failed: ${r.stderr}`);
  if (r.stdout.trim()) return { diff: r.stdout, base };
  if (commits !== undefined || copy !== undefined) throw new Error(`git ${diffArgs.join(" ")} -- ${paths.join(" ")} is empty: nothing to keep`);
  throw new Error(`the working tree is as HEAD at ${paths.join(", ")} (or git ignores it): nothing to keep (a change already committed is kept with --commits <base>..<ref>, its Base the base; one committed and reverted since, with --commits HEAD..<the commit that had it>)`);
}

/** A tried diff's base commit (its header's `Base: <commit>` line), or undefined (a diff kept before round 25). */
export function triedBase(text: string): string | undefined {
  return /^Base: ([0-9a-f]{7,40})\s*$/m.exec(splitTried(text).header)?.[1];
}

/**
 * The diff of --set entries (`<file>:<CONST>=<value>`) on `ref`'s files, as measure's --set makes it (measure.ts
 * combinedPatch: each one-line declaration set to the value, exactly one per name).
 */
export function setsDiff(sets: readonly string[], ref: string, root = ROOT): string {
  return combinedPatch("", sets.map(parseSet), (f) => {
    const r = spawnSync("git", ["show", `${ref}:${f}`], { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 });
    if (r.status !== 0) throw new Error(`--set: no ${f} at ${ref}`);
    return r.stdout;
  });
}

/**
 * The diff of scripts/edit.ts edits files on `ref`'s files (edit.ts editsDiff, as `measure --variant-patch` makes it),
 * the files applied one after another (round 35, the round-37-stage report point 2).
 */
export function editsAt(files: readonly string[], ref: string, root = ROOT): string {
  const show = (f: string) => {
    const r = spawnSync("git", ["show", `${ref}:${f}`], { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 });
    return r.status === 0 ? r.stdout : undefined;
  };
  const text = files.map((f) => readFileSync(resolve(f), "utf8")).join("\n");
  const r = editsDiff(text, show, root);
  if (r.errors.length) throw new Error(`--edits on ${ref}: ${r.errors.join("; ")}`);
  if (!r.diff) throw new Error(`--edits ${files.join(", ")}: no change on ${ref}`);
  return r.diff;
}

/**
 * The diff of scripts/kit-edit.ts edits (`<kit.json> <path> --set <json>`, kit-edit.ts parseEditSpec) on `ref`'s files,
 * each file's edits applied in order (a pattern on every node it names: editAll), the tree untouched.
 */
export function kitEditsAt(specs: readonly string[], ref: string, root = ROOT): string {
  const texts = new Map<string, { was: string; now: string }>();
  for (const spec of specs) {
    const { file, edit } = parseEditSpec(spec);
    const path = isAbsolute(file) ? relative(root, file) : file;
    let t = texts.get(path);
    if (!t) {
      const r = spawnSync("git", ["show", `${ref}:${path}`], { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 });
      if (r.status !== 0) throw new Error(`--kit-edit: no ${path} at ${ref}`);
      t = { was: r.stdout, now: r.stdout };
      texts.set(path, t);
    }
    t.now = editAll(t.now, edit).text;
  }
  const diff = [...texts].map(([path, t]) => textDiff(path, t.was, t.now)).join("");
  if (!diff) throw new Error(`--kit-edit ${specs.join("; ")}: no change on ${ref}`);
  return diff;
}

/** The values of a repeatable option before the `--` separator. */
const optionValues = (before: readonly string[], name: string) => before.flatMap((a, i) => (a === name && before[i + 1] !== undefined ? [before[i + 1] as string] : []));

/** `tried.ts run`: the diff (if any), the --set diff and the --with diffs on `base` in a worktree of their own, `efsim <args>` there; its exit status. */
function runTried(file: string | undefined, withs: readonly string[], base: string, args: readonly string[], sets: readonly string[] = []): number {
  const dir = join(ROOT, "scratch", "at", `tried-${process.pid}`);
  const setFile = join(ROOT, "scratch", `tried-sets-${process.pid}.diff`);
  try {
    if (sets.length) writeFileSync(setFile, setsDiff(sets, base));
    atCommit(base, dir, [...(file !== undefined ? [file] : []), ...(sets.length ? [setFile] : []), ...withs]);
    process.stderr.write(`tried run: ${[...(file !== undefined ? [file] : []), ...sets.map((s) => `--set ${s}`)].join(" and ")}${withs.length ? ` with ${withs.join(", ")}` : ""} on ${base}, in ${dir}: efsim ${args.join(" ")}\n`);
    const r = spawnSync(process.execPath, [join(dir, "packages/cli/src/main.ts"), ...args], { cwd: dir, env: youngGenerationEnv(process.env), stdio: "inherit" });
    return r.status ?? 1;
  } finally {
    if (existsSync(dir)) removeAtCommit(dir);
    if (existsSync(setFile)) rmSync(setFile);
  }
}

/** A tried diff's header (the text before its first `diff --git` line) and its diff. */
export function splitTried(text: string): { readonly header: string; readonly diff: string } {
  const i = text.search(/^diff --git /m);
  return i < 0 ? { header: text, diff: "" } : { header: text.slice(0, i), diff: text.slice(i) };
}

/**
 * A tried diff made again on a ref's code (tried.ts refresh): `git apply -3` in a detached worktree of the ref under
 * scratch/, then `git diff` there; the worktree removed after. `conflicts`: the files whose hunks don't merge (none
 * written then).
 */
export function refreshTried(file: string, ref = "HEAD", root = ROOT): { readonly text: string | null; readonly conflicts: readonly string[]; readonly note: string } {
  const { header, diff } = splitTried(readFileSync(file, "utf8"));
  if (!diff) throw new Error(`${file}: no diff after its header`);
  const dir = join(root, "scratch", `tried-refresh-${process.pid}`);
  const git = (args: readonly string[], cwd = root) => spawnSync("git", args, { cwd, encoding: "utf8", input: undefined });
  const add = git(["worktree", "add", "--detach", "--quiet", dir, ref]);
  if (add.status !== 0) throw new Error(`git worktree add ${ref}: ${add.stderr.trim()}`);
  try {
    const patch = join(dir, ".tried-refresh.diff");
    writeFileSync(patch, diff);
    let apply = git(["apply", "-3", "--whitespace=nowarn", patch], dir);
    const unmerged = git(["diff", "--name-only", "--diff-filter=U"], dir).stdout.split("\n").filter(Boolean);
    // Without the preimage's blobs (a diff of a working tree never committed), the hunks by one line of context.
    if (apply.status !== 0 && !unmerged.length) apply = git(["apply", "--index", "--recount", "-C1", "--whitespace=nowarn", patch], dir);
    if (apply.status !== 0 && !unmerged.length) return { text: null, conflicts: [], note: apply.stderr.trim().split("\n").slice(0, 2).join("; ") || "git apply failed" };
    if (unmerged.length) return { text: null, conflicts: unmerged, note: "hunks that don't merge: refresh them by hand" };
    // The applied change against the ref (git apply -3 stages what it merged), the patch file itself left out.
    const out = git(["diff", "HEAD", "--", ".", ":!.tried-refresh.diff", ...HOLDOUT_PATHSPECS], dir).stdout;
    // Its Base line names the ref it now applies to (round 25); a header without one keeps its text.
    const commit = git(["rev-parse", "HEAD"], dir).stdout.trim();
    const based = triedBase(`${header}\ndiff --git a/x b/x\n`) !== undefined ? header.replace(/^Base: [0-9a-f]{7,40}[ \t]*$/m, `Base: ${commit}`) : header;
    return { text: based + out, conflicts: [], note: out === diff ? "unchanged: it applies as it is" : "refreshed" };
  } finally {
    git(["worktree", "remove", "--force", dir]);
  }
}

/** A tried diff's header with its Base line set to `base` (a line added under the header's first line where it has none). */
export function rebasedHeader(header: string, base: string): string {
  if (/^Base: [0-9a-f]{7,40}[ \t]*$/m.test(header)) return header.replace(/^Base: [0-9a-f]{7,40}[ \t]*$/m, `Base: ${base}`);
  const nl = header.indexOf("\n");
  return nl < 0 ? `${header}\n\nBase: ${base}\n\n` : `${header.slice(0, nl + 1)}\nBase: ${base}\n${header.slice(nl + 1)}`;
}

/**
 * `tried.ts refresh <diff> --commits <base>..<ref>`: the diff's text with its body from `git diff <base> <ref> -- <its
 * paths>` (its own files: parseTried), its header kept, Base the base commit. Throws on an empty diff.
 */
export function refreshFromCommits(file: string, commits: string, root = ROOT): { readonly text: string; readonly note: string } {
  const text = readFileSync(file, "utf8");
  const { header, diff } = splitTried(text);
  if (!diff) throw new Error(`${file}: no diff after its header`);
  const paths = [...parseTried(file, text).files.keys()];
  const src = newSource(commits, commitIn(root));
  const r = spawnSync("git", [...src.diffArgs, "--", ...paths], { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`git diff failed: ${r.stderr}`);
  if (!r.stdout.trim()) throw new Error(`git ${src.diffArgs.join(" ")} -- ${paths.join(" ")} is empty: the commits don't hold the diff's change (its paths: ${paths.join(", ")})`);
  const head = rebasedHeader(header, src.base);
  return { text: (head.endsWith("\n") ? head : `${head}\n`) + r.stdout, note: r.stdout === diff ? "unchanged: the commits hold the same diff" : `rewritten from ${commits}` };
}

/**
 * docs/tried/README.md without a diff's entry: the bullet linking `(<name>)` and the indented lines continuing it.
 * `removed`: the entry's lines (empty when the README has none).
 */
export function withoutEntry(readme: string, name: string): { readonly text: string; readonly removed: readonly string[] } {
  const lines = readme.split("\n");
  const start = lines.findIndex((l) => /^- /.test(l) && l.includes(`](${name})`));
  if (start < 0) return { text: readme, removed: [] };
  let end = start + 1;
  while (end < lines.length && /^ {2}\S/.test(lines[end] as string)) end++;
  return { text: [...lines.slice(0, start), ...lines.slice(end)].join("\n"), removed: lines.slice(start, end) };
}

/** The pathspecs `adopt` searches for a diff's other mentions: everything tracked but history and the hold-outs. */
export const ADOPT_MENTION_PATHS = [".", ":!docs/journal", ":!docs/journal.md", ":!docs/tried/README.md", ...HOLDOUT_PATHSPECS] as const;

/**
 * `tried.ts adopt`: whether the diff's hunks are in the working tree (git apply --reverse --check), then (unless
 * `dryRun`) the diff removed with `git rm`, its README entry dropped; and its other tracked mentions (path:line).
 */
export function adoptTried(file: string, o: { readonly dryRun?: boolean } = {}, root = ROOT): { readonly applied: boolean; readonly why: string; readonly removed: readonly string[]; readonly mentions: readonly string[] } {
  const rel = relative(root, file);
  const name = basename(file);
  const { diff } = splitTried(readFileSync(file, "utf8"));
  if (!diff) throw new Error(`${rel}: no diff after its header`);
  const patch = join(root, "scratch", `tried-adopt-${process.pid}.diff`);
  mkdirSync(dirname(patch), { recursive: true });
  writeFileSync(patch, diff);
  let check;
  try {
    check = spawnSync("git", ["apply", "--reverse", "--check", "--whitespace=nowarn", patch], { cwd: root, encoding: "utf8" });
  } finally {
    rmSync(patch, { force: true });
  }
  const grep = () => (spawnSync("git", ["grep", "-n", "-F", name, "--", ...ADOPT_MENTION_PATHS], { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 }).stdout ?? "").split("\n").filter((l) => l && !l.startsWith(`${rel}:`));
  if (check.status !== 0) return { applied: false, why: (check.stderr || "git apply --reverse --check failed").trim().split("\n").slice(0, 4).join("; "), removed: [], mentions: grep() };
  const readmeFile = join(dirname(file), "README.md");
  const readme = existsSync(readmeFile) ? withoutEntry(readFileSync(readmeFile, "utf8"), name) : { text: "", removed: [] };
  if (!o.dryRun) {
    // -f: `refresh` has often just rewritten the diff.
    const rm = spawnSync("git", ["rm", "-q", "-f", "--", rel], { cwd: root, encoding: "utf8" });
    if (rm.status !== 0) throw new Error(`git rm ${rel}: ${rm.stderr.trim()}`);
    if (readme.removed.length) writeFileSync(readmeFile, readme.text);
  }
  return { applied: true, why: "its hunks are in the working tree", removed: readme.removed, mentions: grep() };
}

function main(argv: readonly string[]): number {
  if (argv.includes("--help") || argv.includes("-h") || !argv.length) {
    process.stdout.write(`${headerUsage(import.meta.url)}\n`);
    return argv.length ? 0 : 2;
  }
  if (argv[0] === "index") {
    process.stdout.write(`${indexText(triedDiffs())}\n`);
    return 0;
  }
  if (argv[0] === "new") {
    const slug = argv[1];
    const sep = argv.indexOf("--");
    const before = sep >= 0 ? argv.slice(2, sep) : argv.slice(2);
    const copy = optionValues(before, "--from-copy")[0];
    const paths = sep >= 0 ? argv.slice(sep + 1) : copy !== undefined ? [".", ...HOLDOUT_PATHSPECS] : [];
    const ci = before.indexOf("--commits");
    const sets = optionValues(before, "--set");
    const edits = optionValues(before, "--edits");
    const kitEdits = optionValues(before, "--kit-edit");
    if (!slug || slug.startsWith("-") || !/^[a-z0-9-]+$/.test(slug) || (!paths.length && !sets.length && !edits.length && !kitEdits.length) || (ci >= 0 && before[ci + 1] === undefined))
      throw new Error("usage: node scripts/tried.ts new <slug> [--commits <base>..<ref>] -- <path…> | new <slug> --from-copy <dir> [-- <path…>] | new <slug> --set <file>:<CONST>=<value>… [--at <ref>] | new <slug> --edits <file>… [--at <ref>] | new <slug> --kit-edit '<kit.json> <path> --set <json>'… [--at <ref>] (a slug of a-z, 0-9 and -)");
    if (sets.length && (paths.length || ci >= 0 || edits.length || kitEdits.length)) throw new Error("tried new --set writes the constants' diff on its own: not with --commits, --edits, --kit-edit or paths");
    if (edits.length && (paths.length || ci >= 0 || kitEdits.length)) throw new Error("tried new --edits writes the edits file's diff on its own: not with --commits, --kit-edit or paths");
    if (kitEdits.length && (paths.length || ci >= 0)) throw new Error("tried new --kit-edit writes the kit edits' diff on its own: not with --commits or paths");
    const date = new Date().toISOString().slice(0, 10);
    const file = join(TRIED_DIR, `${date}-${slug}.diff`);
    if (existsSync(file)) throw new Error(`docs/tried/${date}-${slug}.diff exists (another round's?): pick another slug; never overwrite a tried diff`);
    const resolveRef = commitIn(ROOT);
    if (kitEdits.length) {
      const base = resolveRef(optionValues(before, "--at")[0] ?? "HEAD");
      writeFileSync(file, headerSkeleton(slug, date, base) + kitEditsAt(kitEdits, base), { flag: "wx" });
      process.stdout.write(`wrote docs/tried/${date}-${slug}.diff (${kitEdits.length} kit edit(s) on ${base.slice(0, 7)}): fill in its header, add its line to docs/tried/README.md, name it in its open-problems.md paragraph\n`);
      return 0;
    }
    if (edits.length) {
      const base = resolveRef(optionValues(before, "--at")[0] ?? "HEAD");
      writeFileSync(file, headerSkeleton(slug, date, base) + editsAt(edits, base), { flag: "wx" });
      process.stdout.write(`wrote docs/tried/${date}-${slug}.diff (${edits.join(", ")} on ${base.slice(0, 7)}): fill in its header, add its line to docs/tried/README.md, name it in its open-problems.md paragraph\n`);
      return 0;
    }
    if (sets.length) {
      const base = resolveRef(optionValues(before, "--at")[0] ?? "HEAD");
      writeFileSync(file, headerSkeleton(slug, date, base) + setsDiff(sets, base), { flag: "wx" });
      process.stdout.write(`wrote docs/tried/${date}-${slug}.diff (${sets.join(", ")} on ${base.slice(0, 7)}): fill in its header, add its line to docs/tried/README.md, name it in its open-problems.md paragraph\n`);
      return 0;
    }
    const { diff, base } = newDiff({ commits: ci >= 0 ? before[ci + 1] : undefined, copy }, paths);
    writeFileSync(file, headerSkeleton(slug, date, base) + diff, { flag: "wx" });
    process.stdout.write(`wrote docs/tried/${date}-${slug}.diff: fill in its header, add its line to docs/tried/README.md, name it in its open-problems.md paragraph\n`);
    return 0;
  }
  if (argv[0] === "run") {
    const sep = argv.indexOf("--");
    const before = sep >= 0 ? argv.slice(0, sep) : argv;
    const sets = optionValues(before, "--set");
    const file = argv[1] !== undefined && !argv[1].startsWith("-") ? argv[1] : undefined;
    if ((file === undefined && !sets.length) || sep < 0 || sep === argv.length - 1) throw new Error("usage: node scripts/tried.ts run <docs/tried/x.diff> [--with <view.diff>]… [--set <file>:<CONST>=<value>]… [--at <ref>] -- <efsim args…> (or --set alone, no diff)");
    const withs = optionValues(before, "--with").map((w) => resolve(w));
    const at = optionValues(before, "--at")[0];
    const base = at ?? (file !== undefined ? triedBase(readFileSync(resolve(file), "utf8")) : undefined) ?? "HEAD";
    return runTried(file !== undefined ? resolve(file) : undefined, withs, base, argv.slice(sep + 1), sets);
  }
  if (argv[0] === "adopt") {
    const file = argv[1];
    if (!file || file.startsWith("-")) throw new Error("usage: node scripts/tried.ts adopt <docs/tried/x.diff> [--dry-run]");
    const dryRun = argv.includes("--dry-run");
    const r = adoptTried(resolve(file), { dryRun });
    if (!r.applied) {
      process.stdout.write(`tried adopt: ${file} refused: its hunks are not (all) in the working tree (${r.why}); adopt the change first, or refresh the diff (node scripts/tried.ts refresh ${file}) if its context moved\n`);
      return 1;
    }
    process.stdout.write(`tried adopt: ${file}: ${r.why}; ${dryRun ? "would remove it (git rm)" : "removed (git rm)"} and ${r.removed.length ? `${dryRun ? "would drop" : "dropped"} its docs/tried/README.md entry (${r.removed.length} line(s))` : "docs/tried/README.md had no entry for it"}\n`);
    process.stdout.write(r.mentions.length ? `its other mentions (rewrite each: the change is adopted; docs/journal/ is history and left out):\n${r.mentions.map((l) => `  ${l}`).join("\n")}\n` : "no other tracked file mentions it (docs/journal/ left out)\n");
    if (!dryRun) process.stdout.write(`then commit: git commit -F scratch/msg.txt -- ${file} docs/tried/README.md <the rewritten files>\n`);
    return 0;
  }
  if (argv[0] === "refresh") {
    const file = argv[1];
    const at = argv.indexOf("--at");
    const ci = argv.indexOf("--commits");
    if (!file || file.startsWith("-") || (ci >= 0 && argv[ci + 1] === undefined)) throw new Error("usage: node scripts/tried.ts refresh <docs/tried/x.diff> [--at <ref> | --commits <base>..<ref>]");
    if (ci >= 0 && at >= 0) throw new Error("tried refresh: --commits takes the diff from the commits, --at re-applies it on a ref: one of them");
    if (ci >= 0) {
      const r = refreshFromCommits(resolve(file), argv[ci + 1] as string);
      writeFileSync(resolve(file), r.text);
      process.stdout.write(`tried refresh: ${file} ${r.note} (its header kept, Base the base)\n`);
      return 0;
    }
    const ref = at >= 0 ? (argv[at + 1] ?? "HEAD") : "HEAD";
    const r = refreshTried(resolve(file), ref);
    if (r.text === null) {
      process.stdout.write(`tried refresh: ${file} not written: ${r.note}${r.conflicts.length ? ` (${r.conflicts.join(", ")})` : ""}\n`);
      process.stdout.write(`  the way out: re-apply it by hand (node scripts/edit.ts, an edits file), commit that alone, then node scripts/tried.ts refresh ${file} --commits <that commit>~1..<that commit> (the header kept, Base the commit before)\n`);
      return 1;
    }
    writeFileSync(resolve(file), r.text);
    process.stdout.write(`tried refresh: ${file} ${r.note} on ${ref}\n`);
    return 0;
  }
  const queries: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--touching" && argv[i + 1] !== undefined) queries.push(argv[++i] as string);
    else throw new Error(`unknown argument ${argv[i]} (node scripts/tried.ts --help)`);
  }
  process.stdout.write(`${touchingText(triedDiffs(), queries)}\n`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printSubcommandHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`tried: ${e instanceof Error ? e.message : String(e)}\n`);
    process.exitCode = 1;
  }
}
