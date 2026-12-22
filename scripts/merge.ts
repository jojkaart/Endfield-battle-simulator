// Merging a branch (the lead merging a sub-agent's work): `git merge`, then the generated files are regenerated
// instead of merged by hand (CLAUDE.md "Journal and roadmap", "Correctness").
//
// - docs/journal.md and docs/journal/README.md (built from the entry files): rebuilt with scripts/journal.ts, after
//   adopting entries the branch wrote the old way (at the top of docs/journal.md).
// - tests/snapshots/*.json and docs/accuracy.md: one side is taken (ours); they must be regenerated from the merged
//   code with `npm run snapshots:update` (minutes), which this runs with --snapshots, and otherwise says.
// - scripts/measure-format.ts, where every conflicting line is a WORKER_FILES blob line naming the same scripts on
//   both sides (round 71, the round-70-guard-registries report point 2: two branches that each changed a worker file
//   and ran `answer-cache.ts --worker-blob --write` conflicted there, and the lead resolved it by hand): our side is
//   taken and each blob set from the merged script's text (git hash-object), as `--worker-blob --write` would; the
//   formats (ANSWER_FORMAT, JOB_FORMATS) stay the branches' decisions, said in a line. With other conflicts left, it is
//   left too, with that line.
// - a Markdown file (CLAUDE.md aside) where both sides only added lines at one place (round 84, the
//   round-81-b-compiled-kits report point 3: parallel agents each append a row to scripts/probes/README.md's table and
//   a section to docs/design/timeline.md, and every merge of main conflicted there): both are kept, ours first, and the
//   file named to read. A region where either side changed or removed a line is a person's, and so is the file.
// - Any other conflict is left for you; the merge is then not committed.
// A plain `git merge --no-stat main` that stopped at conflicts (an agent's merge of main) gets the same with
// `--resolve`: whatever the rules above resolve, committed when nothing is left.
// A clean merge whose built journal is stale gets the rebuild as its own commit.
//
// Branches that each pass premerge can still break each other (round 5: one branch's 30-frame tick hold reached the
// other's newly hit-shown bleed ticks; only a hand-run `vitest related` caught it). So after the merges, the tests
// related to the code both sides changed are due (`npx vitest related --run`, under the test lock): the source files
// either side changed inside a package (packages/<name>/) both sides changed, and any file both changed. They are a
// job of their own (round 25: run in the foreground behind the lock's queue, a merge outran the Bash tool's 30-min
// background limit and was killed with nothing tested): the merge saves the list (scratch/merge/saved-tests.json),
// prints the queue's estimated wait and run, and `npm run merge -- --tests` runs them, in the Bash tool's background
// mode with the 2 h limit, ending with `EFSIM-DONE merge-tests pass|fail|killed`. --no-test only prints the command.
//
// A branch's proposed CLAUDE.md edits (docs/for-the-lead/<slug>.md, round 58, the round-56-engine-records report point
// 2: CLAUDE.md is the lead's): after each merge the files it added or changed there are named with the command that
// applies them; the lead applies them and `git rm`s each file (docs/for-the-lead/README.md).
//
// Several branches in one go (a batch: `npm run merge -- a b c`): merged in order, stopping at the first that needs a
// hand resolution; snapshot conflicts take our side and are committed, to be regenerated once at the end
// (--snapshots runs `npm run snapshots:update` then and commits it; otherwise the last line says to), and the related
// tests run once over every pair's shared code. No running snapshots job has to be stopped to add a branch.
//
// Usage: node scripts/merge.ts <branch>… [--snapshots] [--no-test]     (from the checkout that merges)
//        node scripts/merge.ts --resolve [--snapshots]   the conflicts of the merge in progress, by the rules above
//        node scripts/merge.ts --tests [<file>…]   the related tests the last merge saved (or these files'), under the
//                                                   test lock: run in the background, wait for EFSIM-DONE merge-tests

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { cleanTree, type VitestReport } from "./premerge.ts";
import { inputKeys, recordFilePasses, testFilePassesFile, treeAt } from "./test-inputs.ts";
import { fileURLToPath } from "node:url";
import { doneJob } from "./done-line.ts";
import { queueEstimate, runLockedAsync } from "./testlock.ts";
import { printHelp } from "./usage.ts";

/**
 * Where a merge saves the related tests' files for `--tests`: never under scratch/runs/, whose files are the jobs' run
 * records (runstate.ts runRecordFile; round 73, the backlog-after-round-72 point 1: as scratch/runs/merge-tests.json it
 * was the merge-tests job's own record, which overwrote it, and `--tests` crashed on the record's missing `head`).
 */
export const SAVED_TESTS = "scratch/merge/saved-tests.json";

/** A saved list's text read back for `--tests`: its `head` and `files`, or an error naming what the file held instead. */
export function readSavedTests(text: string, file = SAVED_TESTS): { readonly head: string; readonly files: readonly string[] } {
  let s: unknown;
  try {
    s = JSON.parse(text);
  } catch {
    throw new Error(`merge --tests: ${file} is no JSON: name the files, or merge again`);
  }
  const o = (s ?? {}) as { head?: unknown; files?: unknown };
  if (typeof o.head !== "string" || !Array.isArray(o.files) || !o.files.every((f) => typeof f === "string")) {
    const keys = s && typeof s === "object" ? Object.keys(s).join(", ") || "none" : typeof s;
    throw new Error(`merge --tests: ${file} holds no saved list (a \`head\` string and a \`files\` list; its fields: ${keys}): name the files, or merge again`);
  }
  return { head: o.head, files: o.files as string[] };
}

const JOURNAL = ["docs/journal.md", "docs/journal/README.md"];
const isSnapshot = (f: string) => /^tests\/snapshots\/[^/]+\.json$/.test(f) || f === "docs/accuracy.md";

export interface MergeResult {
  readonly merged: boolean;
  readonly committed: boolean;
  readonly rebuiltJournal: boolean;
  /** Snapshot files taken from our side, to regenerate. */
  readonly snapshots: readonly string[];
  /** Conflicts left to resolve by hand. */
  readonly left: readonly string[];
}

/** The files a journal rebuild rewrote outside docs/journal/ (its `journal: rewrote <path>` lines: a renumbered entry's citations). */
export function journalTouched(output: string): string[] {
  return output.split("\n").flatMap((l) => {
    const m = /^journal: rewrote (.+)$/.exec(l);
    return m ? [m[1] as string] : [];
  });
}

/** The file whose WORKER_FILES blob lines a merge sets itself (workerBlobConflict). */
export const WORKER_FORMAT = "scripts/measure-format.ts";

/** A WORKER_FILES line of measure-format.ts (answer-cache.ts withWorkerBlobs' shape): the script and its blob id. */
const WORKER_LINE = /^ {2}"([^"]+)": \{ blob: "([0-9a-f]*)", kinds: .*\},$/;

/**
 * Whether a conflicted measure-format.ts's text (with git's markers) conflicts in WORKER_FILES blob lines alone, the
 * same scripts on both sides of each conflict: true only then (a region with any other line, or a script one side
 * adds, is a person's).
 */
export function workerBlobConflict(text: string): boolean {
  const lines = text.split("\n");
  let regions = 0;
  for (let i = 0; i < lines.length; i++) {
    if (!(lines[i] as string).startsWith("<<<<<<< ")) continue;
    const ours: string[] = [];
    const theirs: string[] = [];
    let side: string[] | null = ours;
    let j = i + 1;
    for (; j < lines.length && !(lines[j] as string).startsWith(">>>>>>> "); j++) {
      const l = lines[j] as string;
      if (l.startsWith("||||||| ")) side = null;
      else if (l === "=======") side = theirs;
      else side?.push(l);
    }
    if (j >= lines.length) return false;
    const scripts = (ls: readonly string[]) => ls.map((l) => WORKER_LINE.exec(l)?.[1] ?? null);
    const [a, b] = [scripts(ours), scripts(theirs)];
    if (a.includes(null) || b.includes(null) || [...a].sort().join("\n") !== [...b].sort().join("\n")) return false;
    regions++;
    i = j;
  }
  return regions > 0;
}

/** measure-format.ts's text with each WORKER_FILES line's blob id set by `blobOf(script)` (undefined: left as it is), and the scripts it moved. */
export function setWorkerBlobs(text: string, blobOf: (script: string) => string | undefined): { readonly text: string; readonly moved: readonly string[] } {
  const moved: string[] = [];
  const out = text.split("\n").map((l) => {
    const m = WORKER_LINE.exec(l);
    const blob = m ? blobOf(m[1] as string) : undefined;
    if (!m || blob === undefined || blob === m[2]) return l;
    moved.push(m[1] as string);
    return l.replace(`blob: "${m[2]}"`, `blob: "${blob}"`);
  });
  return { text: out.join("\n"), moved };
}

/** The line a merge prints for the WORKER_FILES blobs it set (or leaves): the formats stay the branches' decisions. */
export function workerBlobLine(moved: readonly string[] | null): string {
  if (moved === null) return `merge: ${WORKER_FORMAT}'s conflict is WORKER_FILES blob lines alone: once the rest is resolved, take either side and run node scripts/answer-cache.ts --worker-blob --write (the formats stay the change's decision)`;
  return `merge: took our side of ${WORKER_FORMAT}'s WORKER_FILES blob conflict and set ${moved.length ? `the blob ids of ${moved.join(", ")}` : "no blob id (the merged scripts match ours)"} from the merged scripts (answer-cache.ts --worker-blob --write's rule); the formats stay the change's decision: ANSWER_FORMAT and JOB_FORMATS (packages/logs/src/answercache.ts) as each branch bumped them`;
}

/** Whether a line continues a table or a list, so the next addition follows it with no blank line. */
const TIGHT = /^(\||\s|[-*] |\d+\. )/;

/**
 * A three-way merge's text (`git merge-file --zdiff3`: each region with its base) with both sides of every region kept,
 * ours first, where both only added lines (an empty base) in all of them; undefined otherwise, or with no region.
 */
export function keepBoth(text: string): string | undefined {
  const out: string[] = [];
  const lines = text.split("\n");
  let regions = 0;
  for (let i = 0; i < lines.length; i++) {
    if (!(lines[i] as string).startsWith("<<<<<<< ")) {
      out.push(lines[i] as string);
      continue;
    }
    const [ours, base, theirs]: [string[], string[], string[]] = [[], [], []];
    let side = ours;
    let j = i + 1;
    for (; j < lines.length && !(lines[j] as string).startsWith(">>>>>>> "); j++) {
      const l = lines[j] as string;
      if (l.startsWith("||||||| ")) side = base;
      else if (l === "=======" && side === base) side = theirs;
      else side.push(l);
    }
    if (j >= lines.length || side !== theirs || base.length || !ours.length || !theirs.length) return undefined;
    const blank = ours.at(-1) !== "" && theirs[0] !== "" && !TIGHT.test(theirs[0] as string);
    out.push(...ours, ...(blank ? [""] : []), ...theirs);
    regions++;
    i = j;
  }
  return regions ? out.join("\n") : undefined;
}

/** keepBoth over a conflicted Markdown file's three index stages; undefined where it isn't one, or either side changed a line. */
function bothSides(root: string, file: string): string | undefined {
  if (!file.endsWith(".md") || file === "CLAUDE.md") return undefined;
  const dir = mkdtempSync(join(tmpdir(), "efsim-merge-both-"));
  try {
    const stages = (["ours", "base", "theirs"] as const).map((name, i) => {
      const r = spawnSync("git", ["show", `:${[2, 1, 3][i]}:${file}`], { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 });
      writeFileSync(join(dir, name), r.stdout ?? "");
      return r.status === 0;
    });
    if (stages.includes(false)) return undefined;
    const r = spawnSync("git", ["merge-file", "-p", "--zdiff3", "ours", "base", "theirs"], { cwd: dir, encoding: "utf8", maxBuffer: 1 << 26 });
    return r.status === null || r.status > 127 ? undefined : keepBoth(r.stdout);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * What to do with the conflicted files: rebuild the journal, take our snapshots, set the WORKER_FILES blobs (a
 * measure-format.ts conflict in those lines alone, workerBlobConflict over `read`'s text), leave the rest.
 */
export function classify(conflicted: readonly string[], read: (file: string) => string | undefined = () => undefined): { journal: string[]; snapshots: string[]; workerBlobs: string[]; left: string[] } {
  const blobs = conflicted.filter((f) => f === WORKER_FORMAT && workerBlobConflict(read(f) ?? ""));
  return {
    journal: conflicted.filter((f) => JOURNAL.includes(f)),
    snapshots: conflicted.filter(isSnapshot),
    workerBlobs: blobs,
    left: conflicted.filter((f) => !JOURNAL.includes(f) && !isSnapshot(f) && !blobs.includes(f)),
  };
}

/** The package directory of a path (packages/<name>/), or undefined. */
const packageOf = (f: string) => /^packages\/[^/]+\//.exec(f)?.[0];

/**
 * The files whose related tests a merge must run: the source files (.ts) either side changed inside a package both
 * sides changed, and every .ts file both sides changed (scripts, tests). Sorted, without duplicates.
 */
export function sharedCode(ours: readonly string[], theirs: readonly string[]): string[] {
  const pkgs = (fs: readonly string[]) => new Set(fs.map(packageOf).filter((p): p is string => p !== undefined));
  const [a, b] = [pkgs(ours), pkgs(theirs)];
  const both = new Set([...a].filter((p) => b.has(p)));
  const theirSet = new Set(theirs);
  const out = new Set<string>();
  for (const f of [...ours, ...theirs]) {
    if (!f.endsWith(".ts")) continue;
    const p = packageOf(f);
    if ((p !== undefined && both.has(p)) || (ours.includes(f) && theirSet.has(f))) out.add(f);
  }
  return [...out].sort();
}

/** Paths to print: a hold-out fixture's never by name (CLAUDE.md, hold-out logs), only as a count. */
export function shownPaths(paths: readonly string[]): string[] {
  const hidden = paths.filter((p) => p.startsWith("fixtures/holdout/"));
  return [...paths.filter((p) => !p.startsWith("fixtures/holdout/")), ...(hidden.length ? [`${hidden.length} file(s) under fixtures/holdout/ (not named)`] : [])];
}

/** The proposal files (docs/for-the-lead/<slug>.md, README.md aside) among a branch's changed files that exist now. */
export function proposalFiles(root: string, theirs: readonly string[]): string[] {
  return theirs.filter((f) => /^docs\/for-the-lead\/[^/]+\.md$/.test(f) && !f.endsWith("/README.md") && existsSync(join(root, f)));
}

/** The lines naming a merged branch's proposals for the lead, with the commands that check and apply them. */
export function proposalLines(branch: string, files: readonly string[]): string[] {
  return files.map((f) => `merge: ${branch} proposes CLAUDE.md edits in ${f}: check with \`node scripts/edit.ts ${f} --dry-run\`, apply without --dry-run, then \`git rm ${f}\` and commit both (docs/for-the-lead/README.md)`);
}

/** The files each side changed since the merge base of HEAD and the branch (before merging it). */
export function sides(root: string, branch: string): { ours: string[]; theirs: string[] } {
  const git = (...args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  const base = git("merge-base", "HEAD", branch);
  const files = (to: string) => git("diff", "--name-only", base, to).split("\n").filter(Boolean);
  return { ours: files("HEAD"), theirs: files(branch) };
}

export function mergeBranch(root: string, branch: string, opts: { readonly snapshots?: boolean; readonly log?: (line: string) => void; readonly snapshotsLater?: boolean } = {}): MergeResult {
  const log = opts.log ?? ((l: string) => process.stdout.write(l + "\n"));
  const git = (...args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const journal = (...args: string[]) => execFileSync("node", ["scripts/journal.ts", ...args], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const journalStale = (...args: string[]) => spawnSync("node", ["scripts/journal.ts", "--check", ...args], { cwd: root }).status !== 0;

  // --no-stat: a merge's diffstat names every file, hold-out fixtures included (round 8; CLAUDE.md, hold-out logs).
  const m = spawnSync("git", ["merge", "--no-ff", "--no-edit", "--no-stat", branch], { cwd: root, encoding: "utf8" });
  if (m.status === 0) {
    log(`merge: merged ${branch} cleanly`);
    // After the merge commit the merged-into side is HEAD^1: its entries keep their numbers (round 28).
    if (!journalStale("--keep-from", "HEAD^1")) return { merged: true, committed: true, rebuiltJournal: false, snapshots: [], left: [] };
    const out = journal("--keep-from", "HEAD^1");
    git("add", ...JOURNAL, "docs/journal", ...journalTouched(out));
    for (const l of out.split("\n").filter((x) => x.startsWith("journal: renumbered"))) log(`merge: ${l.slice("journal: ".length)}`);
    git("commit", "-q", "-m", `Merge ${branch}: rebuild the journal (npm run journal)`);
    log("merge: the built journal was stale; rebuilt and committed");
    return { merged: true, committed: true, rebuiltJournal: true, snapshots: [], left: [] };
  }
  if (!git("diff", "--name-only", "--diff-filter=U").trim()) throw new Error(`git merge ${branch} failed without conflicts:\n${m.stderr || m.stdout}`);
  return resolveConflicts(root, `the merge of ${branch}`, opts);
}

/** Resolves the conflicts of the merge in progress that the header's rules decide, and commits it when none is left. */
export function resolveConflicts(root: string, what: string, opts: { readonly snapshots?: boolean; readonly log?: (line: string) => void; readonly snapshotsLater?: boolean } = {}): MergeResult {
  const log = opts.log ?? ((l: string) => process.stdout.write(l + "\n"));
  const git = (...args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const journal = (...args: string[]) => execFileSync("node", ["scripts/journal.ts", ...args], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const conflicted = git("diff", "--name-only", "--diff-filter=U").split("\n").filter(Boolean);
  const c = classify(conflicted, (f) => (existsSync(join(root, f)) ? readFileSync(join(root, f), "utf8") : undefined));
  const both = c.left.filter((f) => {
    const text = bothSides(root, f);
    if (text === undefined) return false;
    writeFileSync(join(root, f), text);
    git("add", "--", f);
    return true;
  });
  if (both.length) log(`merge: kept both sides' added lines, ours first, in ${both.join(", ")}: read them there (git show, or git diff HEAD before the commit)`);
  c.left = c.left.filter((f) => !both.includes(f));
  let rebuiltJournal = false;
  if (c.workerBlobs.length && c.left.length) {
    log(workerBlobLine(null));
    c.left.push(...c.workerBlobs);
  } else if (c.workerBlobs.length) {
    git("checkout", "--ours", "--", WORKER_FORMAT);
    const file = join(root, WORKER_FORMAT);
    const set = setWorkerBlobs(readFileSync(file, "utf8"), (script) => (existsSync(join(root, script)) ? git("hash-object", "--", script).trim() : undefined));
    writeFileSync(file, set.text);
    git("add", WORKER_FORMAT);
    log(workerBlobLine(set.moved));
  }
  if (c.journal.length) {
    git("checkout", "--ours", "--", ...c.journal);
    // Entries the branch wrote the old way (a top entry in its docs/journal.md) become entry files first.
    const out = journal("adopt", "--from", "MERGE_HEAD");
    git("add", ...JOURNAL, "docs/journal", ...journalTouched(out));
    for (const l of out.split("\n").filter((x) => x.startsWith("journal: renumbered"))) log(`merge: ${l.slice("journal: ".length)}`);
    rebuiltJournal = true;
    log("merge: rebuilt the journal from the entry files of both sides");
  }
  if (c.snapshots.length) {
    git("checkout", "--ours", "--", ...c.snapshots);
    if (opts.snapshots) {
      log("merge: regenerating the snapshots from the merged code (npm run snapshots:update, minutes)");
      const s = spawnSync("npm", ["run", "snapshots:update"], { cwd: root, stdio: "inherit" });
      if (s.status !== 0) throw new Error("npm run snapshots:update failed: the merge is left uncommitted");
    }
    git("add", ...c.snapshots);
  }
  if (c.left.length) {
    log(`merge: resolve by hand, then commit: ${shownPaths(c.left).join(", ")}`);
    return { merged: false, committed: false, rebuiltJournal, snapshots: c.snapshots, left: c.left };
  }
  if (c.snapshots.length && !opts.snapshots && !opts.snapshotsLater) {
    log(`merge: took our side of ${c.snapshots.join(", ")}: run npm run snapshots:update, git add them, then commit (or rerun with --snapshots)`);
    return { merged: false, committed: false, rebuiltJournal, snapshots: c.snapshots, left: [] };
  }
  if (c.snapshots.length && opts.snapshotsLater) log(`merge: took our side of ${c.snapshots.join(", ")} (stale until the batch's snapshots:update)`);
  git("commit", "-q", "--no-edit");
  log(`merge: committed ${what}`);
  return { merged: true, committed: true, rebuiltJournal, snapshots: c.snapshots, left: [] };
}

const minutes = (ms: number) => `${Math.max(0, Math.round(ms / 60_000))} min`;

/**
 * The related tests of the shared code: saved for `merge --tests` (SAVED_TESTS) with the lock's estimate, or only the
 * command, with `save` false. Never run here: a merge stays seconds, its tests a job of their own.
 */
function relatedTests(root: string, files: readonly string[], save: boolean, log: (l: string) => void): void {
  const present = files.filter((f) => existsSync(join(root, f)));
  if (!present.length) {
    log("merge: no source file in code both sides changed: no related tests to run");
    return;
  }
  const command = ["npx", "vitest", "related", "--run", ...present];
  log(`merge: code both sides changed (${present.length} file(s): ${present.join(", ")}); its related tests: ${command.join(" ")}`);
  if (!save) {
    log("merge: --no-test: run that before pushing");
    return;
  }
  mkdirSync(dirname(join(root, SAVED_TESTS)), { recursive: true });
  const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  writeFileSync(join(root, SAVED_TESTS), JSON.stringify({ head, files: present }, null, 1) + "\n");
  const est = queueEstimate("tests", "vitest related");
  const when = est ? `the test lock's queue now: ~${minutes(est.waitMs)} wait, ~${minutes(est.runMs)} run` : "no test lock here";
  log(`merge: before pushing, run the related tests as a job of their own: \`npm run merge -- --tests\` in the Bash tool's background mode with the 2 h limit, then wait for \`EFSIM-DONE merge-tests pass\` (${when})`);
}

/** `merge --tests`: the saved (or named) files' related tests under the test lock, with a done line and run state. */
async function runSavedTests(root: string, named: readonly string[]): Promise<number> {
  let files = [...named];
  if (!files.length) {
    const saved = join(root, SAVED_TESTS);
    if (!existsSync(saved)) throw new Error(`merge --tests: nothing saved (${SAVED_TESTS}): name the files, or merge first`);
    const s = readSavedTests(readFileSync(saved, "utf8"));
    const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
    if (s.head !== head) process.stdout.write(`merge --tests: saved at ${s.head.slice(0, 9)}, HEAD is ${head.slice(0, 9)} now: testing the tree as it is\n`);
    files = s.files.filter((f) => existsSync(join(root, f)));
  }
  if (!files.length) {
    process.stdout.write("merge --tests: no file to test\n");
    return 0;
  }
  return doneJob("merge-tests", files.join(" "), async () => {
    // Round 36 (the lead's lock theme): each passed file is kept at its inputs (scripts/test-inputs.ts), so an agent's
    // premerge after merging this main runs only the files its own change reaches.
    const tree = cleanTree(root);
    const report = join(mkdtempSync(join(tmpdir(), "efsim-merge-tests-")), "report.json");
    const status = await runLockedAsync(["npx", "vitest", "related", "--run", "--reporter=default", "--reporter=json", `--outputFile.json=${report}`, ...files], { kind: "tests", who: "merge-tests", label: "vitest related", cwd: root });
    process.stdout.write(status === 0 ? "merge: the related tests passed\n" : "merge: the related tests FAILED on the merged code: the branches break each other; fix before pushing\n");
    if (tree && cleanTree(root) === tree && existsSync(report)) keepPassedFiles(root, JSON.parse(readFileSync(report, "utf8")) as VitestReport);
    rmSync(dirname(report), { recursive: true, force: true });
    return status;
  });
}

/** Keeps every passed file of a vitest report at its inputs at HEAD (scripts/test-inputs.ts), for premerge's reuse. */
export function keepPassedFiles(root: string, report: VitestReport): void {
  const passed = report.testResults.filter((f) => f.status === "passed").map((f) => relative(root, f.name));
  if (!passed.length) return;
  try {
    const t = treeAt("HEAD", root);
    recordFilePasses(testFilePassesFile(root), inputKeys(t, passed.filter((f) => t.blobs.has(f))).map((k) => ({ file: k.file, key: k.key, at: Date.now(), worktree: basename(root) })));
  } catch {
    // only a shortcut for later runs
  }
}

async function main(argv: readonly string[]): Promise<number> {
  const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
  if (argv[0] === "--tests") return runSavedTests(root, argv.slice(1));
  if (argv[0] === "--resolve") {
    if (argv.slice(1).some((a) => a !== "--snapshots")) throw new Error("usage: node scripts/merge.ts --resolve [--snapshots]");
    const head = spawnSync("git", ["rev-parse", "--verify", "--quiet", "MERGE_HEAD"], { cwd: root, encoding: "utf8" });
    if (head.status !== 0) throw new Error("--resolve: no merge in progress");
    return resolveConflicts(root, `the merge of ${head.stdout.trim().slice(0, 9)}`, { snapshots: argv.includes("--snapshots") }).committed ? 0 : 1;
  }
  const branches = argv.filter((a) => !a.startsWith("--"));
  const unknown = argv.filter((a) => a.startsWith("--") && !["--snapshots", "--no-test"].includes(a));
  if (!branches.length || unknown.length) throw new Error("usage: node scripts/merge.ts <branch>… [--snapshots] [--no-test] | --resolve [--snapshots] | --tests [<file>…]");
  const log = (l: string) => process.stdout.write(l + "\n");
  const regenerate = argv.includes("--snapshots");
  const batch = branches.length > 1;
  const shared = new Set<string>();
  const stale = new Set<string>();
  for (const branch of branches) {
    const { ours, theirs } = sides(root, branch);
    for (const f of sharedCode(ours, theirs)) shared.add(f);
    const r = mergeBranch(root, branch, batch ? { snapshotsLater: true, log } : { snapshots: regenerate, log });
    for (const f of r.snapshots) stale.add(f);
    for (const l of proposalLines(branch, proposalFiles(root, theirs))) log(l);
    if (!r.committed) {
      if (batch) log(`merge: stopped at ${branch}; not merged yet: ${branches.slice(branches.indexOf(branch) + 1).join(", ") || "none"}`);
      return 1;
    }
  }
  if (batch && stale.size) {
    if (regenerate) {
      log("merge: regenerating the snapshots once for the batch (npm run snapshots:update, minutes)");
      const s = spawnSync("npm", ["run", "snapshots:update"], { cwd: root, stdio: "inherit" });
      if (s.status !== 0) throw new Error("npm run snapshots:update failed: the merges are committed, the snapshots stale");
      execFileSync("git", ["add", "tests/snapshots", "docs/accuracy.md"], { cwd: root });
      execFileSync("git", ["commit", "-q", "-m", `Snapshots and scoreboard for the merged batch (${branches.join(", ")})`], { cwd: root });
      log("merge: committed the batch's snapshots");
    } else log(`merge: the batch's snapshots are stale (${[...stale].join(", ")}): npm run snapshots:update once, then commit them`);
  }
  relatedTests(root, [...shared].sort(), !argv.includes("--no-test"), log);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  main(process.argv.slice(2)).then(
    (c) => (process.exitCode = c),
    (e: unknown) => {
      process.stderr.write(`merge: ${e instanceof Error ? e.message : String(e)}\n`);
      process.exitCode = 1;
    },
  );
}
