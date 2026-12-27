// Runs an earlier commit's code beside the current one, for before/after measurements and for attributing a change
// to one fix: a detached git worktree of <ref> (under scratch/at/, git-ignored), its own @efsim packages linked
// (scripts/setup-worktree.ts's setupWorktree, so it runs its own code, not this checkout's), dependencies and the
// game data from the main checkout. Optionally a patch on top ("the old code with only this fix").
//
// Usage:
//   node scripts/at-commit.ts <ref> [--dir <dir>] [--patch <file>]   make (or reuse) it; prints the directory and how
//                                                                    to run its CLI; --patch is repeatable (round 25,
//                                                                    round 24's own report point 2: a tried diff and
//                                                                    a view's diff on one base), applied in order, a
//                                                                    conflict naming the diff
//   node scripts/at-commit.ts <ref> --set <file>:<CONST>=<value>     a constant's one-line declaration set to a value
//                                                                    (repeatable; with --patch too, on other files):
//                                                                    measure's --set rewrite (set-constants.ts) as a
//                                                                    patch made now, scratch/at-sets/<hash>.diff,
//                                                                    applied after the --patch diffs (round 64, the
//                                                                    round-62-measure-reach report point 3: a copy with
//                                                                    a constant set took a hand-made diff)
//   node scripts/at-commit.ts <ref> --run <script> [-- args…]        run a script of this checkout (a probe being
//                                                                    edited, a scratch script) against that commit's
//                                                                    code: copied to the same path in the tree, run
//                                                                    there (cwd the tree), then put back; only that
//                                                                    file is copied, its imports are the tree's
//                                                                    (misprediction-stats report point 3). Its exit
//                                                                    code is the script's
//   node scripts/at-commit.ts --remove <dir>                         remove it again (git worktree remove)
//
// The default directory is scratch/at/<the commit's short hash>; with --patch, scratch/at/<short hash>-p<the patches'
// hash> (round 56, the round-55-rule-driver report point 3: a patched copy took the commit's own directory, and smoke
// (a --set's patch counts as one of its patches, so its sets are in that hash)
// and verify-at, which run there at that commit, threw on its local changes after a queue wait). A patched copy keeps
// its patches' hash in its git directory (efsim-patches), so making it again with the same patches reuses it, and says so
// where its files were edited since (round 136). Then, e.g.:
//   npm run bench -- "node scratch/at/<hash>/packages/cli/src/main.ts simulate x.json" \
//                               "node packages/cli/src/main.ts simulate x.json"
// Its tests: run vitest from inside that directory (its own configs).
// Reading a file in a copy, by any tool, gives an agent the copy's whole CLAUDE.md again (143 KB; round 137): read the
// tree's own file and the patch, or `git show <ref>:<path>`. A change made in a copy: tried.ts new --from-copy.
//
// The game data each tree reads is its own commit's (docs/design/data.md#game-versions; the Kay report point 1: every
// tree read the main checkout's data, so a pin bump measured as "nothing moved"): the tree's data/ submodule folders
// are linked to a checkout at the pins its commit's gitlinks name (the main checkout's data/ when it is at them, else
// node_modules/.cache/efsim/pins/<rmxlinux 12>-<555me 12>/, fetched once by scripts/fetch-data.ts), and every version
// its packages/data/versions.json names is fetched there too, which the tree's code finds by its pins. dataLine()
// says which versions a tree reads; measure, identity, team-ab, cli-ab and verify-at print it for each side.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { parseRegistry, type Pins } from "../packages/data/src/versions.ts";
import { listedNotFetched, readAtCommit, readOnDisk } from "../packages/logs/src/answercache.ts";
import { editsDiff, isEditsText } from "./edit.ts";
import { ensurePins, gitlinkPins, SUBMODULES } from "./fetch-data.ts";
import { setsPatchFile } from "./set-constants.ts";
import { HOLDOUT_PATHSPECS } from "./holdout-paths.ts";
import { setupWorktree } from "./worktree-links.ts";
import { printHelp } from "./usage.ts";
import { runRecordFile } from "./runstate.ts";
import { youngGenerationEnv } from "./young-generation.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function git(args: readonly string[], cwd = ROOT): string {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${(r.stderr || r.stdout).trim()}`);
  return r.stdout.trim();
}

/** The patches' hash (their texts in order, 8 hex digits): a patched copy's directory suffix and its kept marker. */
export function patchesHash(patches: readonly string[]): string {
  const h = createHash("sha256");
  for (const p of patches) h.update(readFileSync(resolve(p))).update("\0");
  return h.digest("hex").slice(0, 8);
}

/** A copy's code in a word: <short hash>, or <short hash>-p<patchesHash> with patches. */
export const copyCode = (short: string, patches: readonly string[]): string => (patches.length ? `${short}-p${patchesHash(patches)}` : short);

/** A copy's default directory: scratch/at/<copyCode>. */
export const atDir = (short: string, patches: readonly string[] = [], root = ROOT): string => join(root, "scratch", "at", copyCode(short, patches));

/** The file in a copy's git directory that keeps its patches' hash and, from round 140, the copy as the patches left it (snapshotCommit; outside the work tree: no local change). */
const patchMarker = (dir: string) => resolve(dir, git(["rev-parse", "--git-dir"], dir), "efsim-patches");

/** What stands otherwise in a patched copy than its patches left it (`made`: patchMarker's snapshot), in a line; null: nothing. */
export function editedSince(dir: string, made: string): string | null {
  const files = git(["diff", "--name-only", made, snapshotCommit(dir, { quiet: true }).commit, "--", ".", ...HOLDOUT_PATHSPECS], dir).split("\n").filter(Boolean);
  return files.length ? `at-commit: ${dir} isn't the commit with its patches any more, edited since: ${files.join(", ")}; --remove it first for a fresh one` : null;
}

/**
 * Makes (or reuses, when it is already at that commit) a worktree of `ref` in `dir`; returns the commit. With patches,
 * a copy already made with the same patches (its efsim-patches marker) is reused as it is; one with other local changes
 * is refused, as is a plain request on a patched copy.
 */
export function atCommit(ref: string, dir: string, patch?: string | readonly string[]): string {
  const commit = git(["rev-parse", "--verify", `${ref}^{commit}`]);
  const patches = patch === undefined ? [] : typeof patch === "string" ? [patch] : [...patch];
  const want = patches.length ? patchesHash(patches) : "";
  let apply = true;
  if (existsSync(join(dir, ".git"))) {
    const head = git(["rev-parse", "HEAD"], dir);
    if (head !== commit) throw new Error(`${dir} exists at ${head.slice(0, 9)}, not ${commit.slice(0, 9)}: --remove it first or pass another --dir`);
    // The data links (linkTreeData) replace the submodule folders: not a local change.
    const dirty = git(["status", "--porcelain", "--ignore-submodules=all"], dir) !== "";
    const [marker = "", made] = existsSync(patchMarker(dir)) ? readFileSync(patchMarker(dir), "utf8").trim().split("\n") : [];
    if (dirty && marker && marker === want) {
      apply = false;
      const edited = made === undefined ? null : editedSince(dir, made);
      if (edited !== null) process.stderr.write(`${edited}\n`);
    }
    else if (dirty && !patches.length) throw new Error(`${dir} has local changes (${marker ? `a --patch copy, patches ${marker}` : "an earlier --patch?"}): --remove it first (since round 56 a patched copy's default directory is scratch/at/<hash>-p<patches' hash>)`);
    else if (dirty) throw new Error(`${dir} has local changes${marker ? ` (patches ${marker}, not these: ${want})` : ""}: --remove it first or pass another --dir`);
  } else {
    mkdirSync(dirname(dir), { recursive: true });
    git(["worktree", "add", "--detach", dir, commit]);
  }
  if (apply) {
    for (const p of patches) applyPatch(p, dir, ref, commit);
    if (patches.length) writeFileSync(patchMarker(dir), `${want}\n${snapshotCommit(dir, { quiet: true }).commit}\n`);
  }
  setupWorktree(dir);
  linkTreeData(dir, commit);
  return commit;
}

/** What a tree's game data is: the pins its gitlinks name, and the versions its registry keeps (none before it). */
export interface TreeData {
  readonly gitlinks: Pins;
  readonly versions: readonly { readonly id: string; readonly pins: Pins; readonly newest: boolean }[];
}

/** A commit's data as git has it: its gitlinks and its registry (packages/data/versions.json), without a checkout. */
export function commitData(commit: string, root = ROOT): TreeData {
  const gitlinks = gitlinkPins(root, commit);
  const shown = spawnSync("git", ["show", `${commit}:packages/data/versions.json`], { cwd: root, encoding: "utf8" });
  if (shown.status !== 0) return { gitlinks, versions: [] };
  const r = parseRegistry(shown.stdout, `${commit.slice(0, 9)}:packages/data/versions.json`);
  return { gitlinks, versions: r.versions.map((v) => ({ id: v.id, pins: v.pins, newest: v.id === r.newest })) };
}

/**
 * Links a tree's data/ submodule folders to a checkout at its commit's gitlinks, and fetches every version its registry
 * names (scripts/fetch-data.ts ensurePins: a checkout that holds the pins, else the pins cache, fetched once). The
 * tree's code then reads its own commit's data whatever the main checkout's data/ is at.
 */
export function linkTreeData(dir: string, commit: string, root = ROOT): TreeData {
  const d = commitData(commit, root);
  const own = ensurePins(d.gitlinks, root);
  for (const l of own.lines) process.stderr.write(`at-commit: ${l}\n`);
  for (const sub of SUBMODULES) {
    const at = join(dir, sub.path);
    const target = join(own.dir, sub.path.slice("data/".length));
    let st: ReturnType<typeof lstatSync> | undefined;
    try {
      st = lstatSync(at);
    } catch {
      st = undefined;
    }
    if (st?.isSymbolicLink()) rmSync(at);
    else if (st?.isDirectory()) {
      // A checkout of its own (a full submodule) is left alone; the empty folder a worktree has is replaced.
      if (readdirSync(at).length) continue;
      rmSync(at, { recursive: true });
    }
    if (resolve(target) !== resolve(at)) symlinkSync(target, at);
  }
  for (const v of d.versions) for (const l of ensurePins(v.pins, root).lines) process.stderr.write(`at-commit: game ${v.id}: ${l}\n`);
  return d;
}

const short = (p: Pins) => `rmxlinux ${p.rmxlinux.slice(0, 7)}, 555me ${p["555me"].slice(0, 7)}`;

/** One line naming the game data a commit's code reads: its registry's versions, or its gitlinks before the registry. */
export function dataLine(label: string, commit: string, root = ROOT): string {
  return dataWords(label, commitData(commit, root), listedNotFetched(readAtCommit(commit, root), root));
}

/** dataLine for a checkout as it is on disk (its registry file, its HEAD's gitlinks): team-ab's own tree. */
export function treeDataLine(label: string, dir: string): string {
  const file = join(dir, "packages", "data", "versions.json");
  const gitlinks = gitlinkPins(dir);
  if (!existsSync(file)) return dataWords(label, { gitlinks, versions: [] }, []);
  const r = parseRegistry(readFileSync(file, "utf8"));
  return dataWords(label, { gitlinks, versions: r.versions.map((v) => ({ id: v.id, pins: v.pins, newest: v.id === r.newest })) }, listedNotFetched(readOnDisk(dir), dir));
}

function dataWords(label: string, d: TreeData, notFetched: readonly string[]): string {
  if (!d.versions.length) return `data ${label}: one version, its gitlinks' (${short(d.gitlinks)}; no version registry)`;
  return `data ${label}: ${d.versions.map((v) => `game ${v.id}${v.newest ? " (newest)" : ""} (${short(v.pins)})`).join(", ")}${notFetched.length ? `; NOT FETCHED, so read as absent: ${notFetched.join(", ")} (node scripts/fetch-data.ts, in a worktree with --union)` : ""}`;
}

/**
 * `git apply` of a patch in a commit's worktree, with a message that names the hunks that failed and the files the diff
 * touches (round 12 friction point 1: a view's diff on an old commit fails where the view moved since; the old side only
 * needs the view's own files). git apply is all or nothing, so a failure leaves the tree as the commit has it. A
 * scripts/edit.ts edits file goes on as the diff it makes of the worktree's files (round 127, backlog theme 22).
 */
export function applyPatch(patch: string, dir: string, ref: string, commit: string): void {
  let input = readFileSync(resolve(patch), "utf8");
  if (isEditsText(input)) {
    const made = editsDiff(input, (f) => (existsSync(join(dir, f)) ? readFileSync(join(dir, f), "utf8") : undefined));
    if (made.errors.length) throw new Error(`--patch ${patch} doesn't apply on ${ref} (${commit.slice(0, 9)}): ${made.errors.join("; ")}`);
    if (!made.diff) throw new Error(`--patch ${patch}: its edits change nothing on ${ref} (${commit.slice(0, 9)})`);
    input = made.diff;
  }
  const r = spawnSync("git", ["apply", "--whitespace=nowarn", "-"], { cwd: dir, encoding: "utf8", input });
  if (r.status === 0) return;
  const err = (r.stderr || r.stdout).trim();
  const hunks = [...err.matchAll(/patch failed: (\S+?):(\d+)/g)].map((m) => `${m[1]} at line ${m[2]}`);
  const missing = [...err.matchAll(/(\S+): No such file or directory|(\S+): does not exist in index/g)].map((m) => m[1] ?? m[2]);
  const files = [...new Set([...input.matchAll(/^\+\+\+ b\/(\S+)/gm)].map((m) => m[1] as string))];
  throw new Error(
    [
      `--patch ${patch} doesn't apply on ${ref} (${commit.slice(0, 9)})${hunks.length ? `: the hunk(s) at ${hunks.join(", ")} failed (that code changed since the diff's base)` : ""}${missing.length ? `; not in that commit: ${missing.join(", ")}` : ""}.`,
      `The diff touches ${files.join(", ") || "no file"}. A new view on old code needs only the view's files: git diff <its base> -- <the view files> > scratch/view.diff (where the view itself moved since, port it by hand); git's own words: ${err.split("\n").slice(0, 4).join(" / ")}`,
    ].join(" "),
  );
}

/**
 * A commit of the working tree as it is now (tracked changes and untracked files that aren't git-ignored), made with
 * a temporary index, so the real index, the files and the branch stay untouched; HEAD itself when nothing differs.
 * For a job that waits in the test lock's queue and should run the code of the moment it was queued (measure,
 * team-ab: round 5), not whatever is on disk when its turn comes.
 *
 * A dirty tree's snapshot says on stderr when it was taken and how many paths it took (those under tests/snapshots/
 * apart), and warns when tests/snapshots/ is dirty while this worktree's snapshots run is in flight (round 29, round
 * 28's own report point 2: a smoke failure's timing beside snapshots:update couldn't be reconstructed). `quiet`: no line.
 */
export function snapshotCommit(root = ROOT, opts: { readonly quiet?: boolean } = {}): { readonly commit: string; readonly head: string; readonly dirty: boolean; readonly taken: string; readonly paths: number; readonly snapshotPaths: number } {
  const head = git(["rev-parse", "HEAD"], root);
  const taken = new Date().toISOString();
  const dir = mkdtempSync(join(tmpdir(), "efsim-snapshot-"));
  try {
    const env = { ...process.env, GIT_INDEX_FILE: join(dir, "index") };
    const run = (args: readonly string[]) => {
      const r = spawnSync("git", args, { cwd: root, encoding: "utf8", env, maxBuffer: 64 << 20 });
      if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${(r.stderr || r.stdout).trim()}`);
      return r.stdout.trim();
    };
    run(["read-tree", "HEAD"]);
    // A copy of a commit has links in place of its data submodules (linkTreeData): its pins stay HEAD's.
    const linked = SUBMODULES.filter(({ path }) => lstatSync(join(root, path), { throwIfNoEntry: false })?.isSymbolicLink());
    run(["add", "-A", "--", ".", ...linked.map(({ path }) => `:!${path}`)]);
    const tree = run(["write-tree"]);
    if (tree === git(["rev-parse", "HEAD^{tree}"], root)) return { commit: head, head, dirty: false, taken, paths: 0, snapshotPaths: 0 };
    const changed = run(["diff", "--cached", "--name-only", "HEAD"]).split("\n").filter(Boolean);
    const snapshotPaths = changed.filter((p) => p.startsWith("tests/snapshots/")).length;
    const commit = run(["commit-tree", tree, "-p", head, "-m", "a snapshot of the working tree (scripts/at-commit.ts snapshotCommit)"]);
    if (!opts.quiet) for (const l of snapshotLines(commit, taken, changed.length, snapshotPaths, snapshotsInFlight(root))) process.stderr.write(l + "\n");
    return { commit, head, dirty: true, taken, paths: changed.length, snapshotPaths };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** snapshotCommit's stderr lines: when and how much it took, and the concurrent-writer warning. Counts only (no path: a hold-out's could be among them). */
export function snapshotLines(commit: string, taken: string, paths: number, snapshotPaths: number, inFlight: string | null): string[] {
  return [
    `at-commit: snapshot ${commit.slice(0, 9)} of the working tree taken ${taken}: ${paths} path(s) differ from HEAD${snapshotPaths ? `, ${snapshotPaths} under tests/snapshots/` : ""}`,
    ...(snapshotPaths && inFlight ? [`at-commit: warning: tests/snapshots/ is dirty while a snapshots run is in flight (${inFlight}): this snapshot holds whatever that run had written by ${taken}`] : []),
  ];
}

/** This worktree's snapshots run when one is in flight (scratch/runs/snapshots.json unfinished, its process alive this boot): its start and pid. */
function snapshotsInFlight(root: string): string | null {
  try {
    const s = JSON.parse(readFileSync(runRecordFile("snapshots", root), "utf8")) as { started?: string; finished?: string; pid?: number; boot?: string };
    if (s.finished !== undefined || typeof s.pid !== "number") return null;
    const boot = existsSync("/proc/sys/kernel/random/boot_id") ? readFileSync("/proc/sys/kernel/random/boot_id", "utf8").trim() : "";
    if (s.boot && boot && s.boot !== boot) return null;
    process.kill(s.pid, 0);
    return `started ${s.started ?? "?"}, pid ${s.pid}`;
  } catch {
    return null;
  }
}

/**
 * Runs a script of this checkout in an atCommit tree: copied to the same relative path there (so its relative imports
 * reach the tree's packages), run with the tree as cwd, then the tree's own file put back (or removed). The exit code.
 */
export function runInTree(dir: string, script: string, args: readonly string[], root = ROOT): number {
  return withScriptInTree(dir, script, root, (target) => spawnSync(process.execPath, [target, ...args], { cwd: dir, env: youngGenerationEnv(process.env), stdio: "inherit" }).status ?? 1);
}

/**
 * runInTree with the script's stdout returned (throws on a non-zero exit, with its stderr's last lines): scripts/cli-ab.ts
 * --placement. The script links against the tree's packages, not this checkout's: it imports by namespace (`import * as
 * logs`) and checks for a name newer than the ref before calling it (a named import of one fails to link there; round
 * 18's own report point 3, scripts/placement-lines.ts).
 */
export function outputInTree(dir: string, script: string, args: readonly string[], root = ROOT): string {
  return withScriptInTree(dir, script, root, (target) => {
    const r = spawnSync(process.execPath, [target, ...args], { cwd: dir, env: youngGenerationEnv(process.env), encoding: "utf8", maxBuffer: 256 << 20 });
    if (r.status !== 0) throw new Error(`${script} failed in ${dir}: ${(r.stderr || r.stdout).trim().split("\n").slice(-5).join("\n")}`);
    return r.stdout;
  });
}

function withScriptInTree<T>(dir: string, script: string, root: string, run: (target: string) => T): T {
  const rel = relative(root, resolve(script));
  if (rel.startsWith("..")) throw new Error(`--run ${script}: not a file of this checkout`);
  const target = join(dir, rel);
  const before = existsSync(target) ? readFileSync(target) : undefined;
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(resolve(script), target);
  try {
    return run(target);
  } finally {
    if (before !== undefined) writeFileSync(target, before);
    else rmSync(target, { force: true });
  }
}

/** A copy pinned at queue time for one locked job (pinCopy): with-lock --at and bench --at (round 58). */
export interface PinnedCopy {
  readonly dir: string;
  readonly commit: string;
  /** What was asked: a ref, or `worktree` (the tree as it is now, as a snapshot commit). */
  readonly ref: string;
  readonly patches: readonly string[];
  /** What to say on stderr: the code pinned, a dirty tree a ref leaves out. */
  readonly lines: readonly string[];
}


/** A pinned copy's directory: its own per job (`<tag>-<copyCode>-<pid>[-<n>]`), so removing it after the job never pulls a copy from under another job (smoke's, verify-at's, another ticket's). */
export function pinnedDir(tag: string, short: string, patches: readonly string[], pid: number, n = 0, root = ROOT): string {
  return join(root, "scratch", "at", `${tag}-${copyCode(short, patches)}-${pid}${n ? `-${n}` : ""}`);
}

/**
 * The code of a locked job, fixed when it is queued (round 58, the round-57-test-time report point 1 and the
 * round-57-speed report point 1: a with-lock command read the working tree when its turn came, 40 and 90 minutes of
 * queue lost to edits made meanwhile): an atCommit copy of `ref` (`worktree`: snapshotCommit of the tree now, its
 * uncommitted changes included) with `patches` applied, then `sets` (`<file>:<CONST>=<value>`, set-constants.ts
 * setsPatchFile: a patch made at that commit), in a directory of its own (pinnedDir). A ref naming HEAD's commit
 * while the tree has uncommitted changes says the copy leaves them out. The caller removes it (removeAtCommit) after.
 */
export function pinCopy(ref: string, given: readonly string[], tag: string, n = 0, root = ROOT, sets: readonly string[] = []): PinnedCopy {
  const lines: string[] = [];
  let commit: string;
  if (ref === "worktree") {
    const snap = snapshotCommit(root, { quiet: true });
    commit = snap.commit;
    lines.push(snap.dirty ? `the working tree as it is now: a snapshot commit ${commit.slice(0, 9)} (${snap.paths} path(s) differ from HEAD ${snap.head.slice(0, 9)})` : `the working tree, clean: HEAD ${commit.slice(0, 9)}`);
  } else {
    commit = git(["rev-parse", "--verify", `${ref}^{commit}`], root);
    if (commit === git(["rev-parse", "HEAD"], root)) {
      const dirty = git(["status", "--porcelain", "--ignore-submodules=all"], root).split("\n").filter(Boolean).length;
      if (dirty) lines.push(`${ref === "HEAD" ? "HEAD" : `${ref} is HEAD`} (${commit.slice(0, 9)}): the copy leaves out the tree's ${dirty} uncommitted path(s): --at worktree takes them`);
    }
  }
  const patches = sets.length ? [...given, setsPatchFile(commit, sets, given, undefined, root)] : [...given];
  const dir = pinnedDir(tag, commit.slice(0, 9), patches, process.pid, n, root);
  atCommit(commit, dir, patches);
  const what = [...given, ...sets.map((s) => `--set ${s}`)];
  lines.unshift(`the code is fixed now: ${ref === "worktree" ? "the tree" : ref} (${commit.slice(0, 9)})${what.length ? ` with ${what.join(", then ")}` : ""}, in ${relative(root, dir)}`);
  return { dir, commit, ref, patches, lines };
}

/** Removes a worktree made by atCommit (git worktree remove --force). */
export function removeAtCommit(dir: string): void {
  git(["worktree", "remove", "--force", resolve(dir)]);
}

const OPTIONS = { dir: { type: "string" }, patch: { type: "string", multiple: true, default: [] as string[] }, set: { type: "string", multiple: true, default: [] as string[] }, run: { type: "string" }, remove: { type: "string" } } as const;

/** The command line; what it has no use for, such as a command given as with-lock takes one, is refused before a copy is made. */
export function commandLine(argv: readonly string[]) {
  const sep = argv.indexOf("--");
  const args = argv.slice(0, sep < 0 ? undefined : sep);
  const usage = "node scripts/at-commit.ts <ref> [--dir <dir>] [--patch <file>]… [--set <file>:<CONST>=<value>]… [--run <script> [-- args…]] | --remove <dir>";
  const all = parseArgs({ args, options: OPTIONS, allowPositionals: true, strict: false });
  const strange = [...all.positionals.slice(1), ...Object.keys(all.values).flatMap((name) => (name in OPTIONS ? [] : [`--${name}`]))];
  if (strange.length > 0) throw new Error(`nothing was run: ${strange.join(" ")} is no part of its own; a script is run at the commit by --run <script> -- <its args>\nusage: ${usage}`);
  const { values, positionals } = parseArgs({ args, options: OPTIONS, allowPositionals: true });
  const [ref] = positionals;
  if ((ref === undefined) === (values.remove === undefined)) throw new Error(`usage: ${usage}`);
  return { ref: ref ?? "", values, scriptArgs: sep < 0 ? [] : argv.slice(sep + 1) };
}

function main(argv: readonly string[]): number {
  let given: ReturnType<typeof commandLine>;
  try {
    given = commandLine(argv);
  } catch (error) {
    process.stderr.write(`at-commit: ${(error as Error).message}\n`);
    return 2;
  }
  const { ref, scriptArgs, values: { patch, set: sets, run: script, remove, dir: into } } = given;
  if (remove !== undefined) {
    removeAtCommit(remove);
    process.stdout.write(`at-commit: removed ${remove}\n`);
    return 0;
  }
  // --set: the constants' patch at the commit, after the given diffs (set-constants.ts setsPatchFile).
  const patches = sets.length ? [...patch, setsPatchFile(git(["rev-parse", "--verify", `${ref}^{commit}`]), sets, patch)] : patch;
  const short = git(["rev-parse", "--short=9", "--verify", `${ref}^{commit}`]);
  const dir = resolve(into ?? atDir(short, patches));
  const commit = atCommit(ref, dir, patches);
  if (script !== undefined) {
    process.stderr.write(`at-commit: ${script} at ${ref} (${commit.slice(0, 9)}), in ${dir}\n`);
    return runInTree(dir, script, scriptArgs);
  }
  const rel = relative(process.cwd(), dir) || ".";
  process.stdout.write(
    [
      `at-commit: ${ref} (${commit.slice(0, 9)}) in ${dir}${patches.length ? `, with ${patches.join(", then ")} applied` : ""}${sets.length ? ` (the last: --set ${sets.join(", --set ")})` : ""}`,
      `  ${dataLine("it reads", commit)}`,
      // One text, not a path of its own: this file runs no CLI, and test-inputs.ts takes a path for one it reads.
      `  its CLI:   node ${rel}/packages/cli/src/main.ts <command> …`,
      `  its tests: run npx vitest from ${dir}`,
      `  its files: read the tree's own and the patch, or git show ${commit.slice(0, 9)}:<path>; opening one here loads its whole CLAUDE.md again`,
      `  remove:    node scripts/at-commit.ts --remove ${rel}`,
    ].join("\n") + "\n",
  );
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url, { command: true })) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
