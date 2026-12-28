// What each test file reads, at a commit: its import closure resolved name by name through the barrels, the inputs
// every test shares and the folders its code names in path literals, hashed into one key per test file (round 36, the
// lead's lock theme: round 38's agents ran premerge's suites 34 times in a day, most again after a merge of main that
// changed nothing a file reads, and `npx vitest related` over a packages/logs change picked most of the suite: every
// test reaches every logs module through @efsim/logs' index.ts).
//
// - The closure: a file's static imports, re-exports, `import("…")` and "./x.ts" literals (a worker), relative or
//   @efsim/* (the packages' exports). A named import is followed to the file that declares the name (through `export
//   *` and `export { a } from` chains), so a test importing `hitsReport` from @efsim/logs reaches reports.ts and what
//   it imports, not the other forty modules index.ts re-exports; `import * as`, a default or a side-effect import
//   reaches the whole file. Type-only imports are left out (vitest strips them). Every test file's closure starts with
//   the suites' setup file (tests/setup-shared-data.ts) and the vitest configs.
// - Shared inputs (every key): package-lock.json, package.json, tsconfig.json, the data gitlinks (data/: the game data
//   every load reads) with what tables.json lists and no fetch has brought yet, and every file under packages/, tests/ and scripts/ that isn't TypeScript or Markdown (tables,
//   configs, tests/slow/pending-costs.json), tests/snapshots/ and scripts/probes/ aside.
// - A probe's data (a study's lists and tables under scripts/probes/<topic>/): an input of the tests whose closure has a
//   module of that topic, or names or imports its place, from the top, from scripts/ or from the module's own (round 133:
//   a study's 13 files ran all 448 test files again). A test or a script that finds such data by a glob over the tree
//   or by `git ls-files` names "scripts" as a literal too: nothing else tells its key (ImportGraph.probeData).
// - Folders a file reads at run time: a path-like string literal of the closure (no spaces: "docs", "docs/x.md",
//   `${ROOT}/fixtures/…`, join(ROOT, "tests", "snapshots")) naming a top-level folder (docs, fixtures, examples,
//   schemas, scripts, tools, reference, .github) or tests/snapshots adds that folder's git tree id; "docs" also adds
//   the top-level *.md files. One file named whole adds that file alone, a doc also from the module's own place
//   ("../../docs/x.md"). An example, or the start of its name, adds the files so named and what a run reads from there
//   (ImportGraph.examplesNamed; round 158); what doesn't say which adds the folder. A prose
//   message citing "docs/x.md" has spaces and adds nothing. fixtures/ enters as one
//   tree id: nothing under it is listed or read here. tests/snapshots is read file by file where the closure names its
//   files (snapshotReads: "examples.json", a piece a name is joined from), the folder whole where a closure file lists
//   it, builds a path under it or hands a snapshot reader a name that isn't a literal (round 62, the round-60-test-reach
//   report point 2: an example's total moved the key of every test reading log-verdicts.json alone).
// - Trees a source-scan test reads as text (SOURCE_SCANS: registry-checks.ts REGISTRY_CHECKS' whole-file entries and those
//   marked `scan`, round 60; tests/test-inputs.test.ts fails for a test listing a packages/ folder unregistered; such as
//   tests/fixture-data.test.ts over packages/logs/src/): each prefix's git id joins that test's key, and a file under
//   one relates it in --related (round 40, the round-36-friction-b report point 2: four new functions failed
//   fixture-data's rule only at lint:changed, three commits on, since no import of the test reaches a new module).
//   A test may register itself instead, by a `// scans: <prefix>, …` line among its header's comment lines (scansAt,
//   registry-checks.ts headerScans; round 68, the backlog-after-round-66 point 4).
//
// A key the same at two commits means the file's inputs are the same as far as these rules see: premerge and
// verify-at keep each passed file's key (testFilePassesFile) and run only the files whose key has no pass
// (premerge.ts runStep), so after a merge of main the files that reach neither side's change, or one side's only
// (that side's premerge passed them), aren't run again. What the rules can't see (a path built at run time from
// pieces, git history, the environment) is why --no-reuse exists; the default suite's isolate: false shares only the
// frozen game data between files.
//
// Usage: node scripts/test-inputs.ts --related <file…> [--at <ref>] [--since <ref>] [--named] [--files-only]
//          the test files (both suites) whose closure reaches one of the files (name by name: a narrower `vitest
//          related`), with the count `vitest related` would take (barrels as whole files); then the command to run them.
//          Those that name a changed declaration of the files come first, "named" (round 48, the
//          round-47-stage-resources report point 4: --related over twelve engine files printed about 300 test files,
//          every one through the barrels, and the agent ran the eleven that named the changed functions by hand): the
//          top-level declarations whose text differs from --since's (default: the merge base with main), an unexported
//          one through the exported declarations of its file that mention it, and the ids of an array of records
//          whose element changed (an assumption's entry in assumptions.ts), each searched as a word in the test
//          files; the rest "imports only". --named prints the named ones alone (`npm run smoke` prints them too;
//          lint:changed runs them within a budget, namedTestsOf: round 64). A name more than TOO_COMMON_TESTS test
//          files use without importing it names only its importers, in both ("too common: …", round 68). "by callers"
//          adds the tests naming an exported function that calls a changed one, one hop (callersOf; round 84, the
//          round-73-a-lint-guard report point 1), a function with more than HUB_CALLERS callers left out.
//          A changed file every test file of the suites reaches gets a line with the import path from one of them
//          (round 66, the round-64-check-links-friction report point 1: two helpers added to scripts/usage.ts reran
//          both suites in full, every test reaching it through vitest.shared.ts → scripts/setup-worktree.ts).
//        node scripts/test-inputs.ts --chain <test file> <source file> [--at <ref>]
//          the shortest import path from the test file, or from the files every test loads (the setup file, the
//          vitest configs), to the source, one file per line (ImportGraph.chain, name by name; "unreached").
//          A changed example, schema or doc (a file under examples/, schemas/, docs/, …) adds "by path" the tests
//          whose text names its base name or that list its folder (round 56, the round-55-combo-order report point
//          4: tests/team-order.test.ts lists examples/, tests/repair.test.ts names one example; pathReaders), run
//          with the named.
//          --covered (round 50, the round-48-tools report point 2: the tests a rule moves name neither the rule nor
//          its reading) adds the test files whose run executed a function the files changed since --since, from the
//          newest scripts/test-coverage.ts record (`node scripts/test-coverage.ts record`, background mode), with the
//          record's commit and the command to run them
//        node scripts/test-inputs.ts --fixtures <id…> [--suite test|logs]
//          the test files that replay those development logs: their text names the full id or quotes a prefix of it
//          (`devFixture("9c6e")`), and the tests over every development log (snapshots.ts testsOverEveryLog), with the
//          commands (round 56, the round-55-typhoeus-team report point 3: a replay rule that moved no verdict broke
//          tests/replay-only.test.ts, 9c6e's, found only in premerge; measure prints the same for the logs it moved)
//        node scripts/test-inputs.ts --changed <refA> <refB> [--suite test|logs] [--list | --why]
//          the test files whose key differs between two commits (what premerge at refB runs again after a pass at
//          refA), with the reasons by kind (closure, shared, folder, snapshot, scan); --list the files, --why each
//          file's own reasons (keyReach, which --log-reach prints for the pending logs' files; round 62, the
//          round-60-test-reach report point 1)
//        node scripts/test-inputs.ts --merge <merge commit> [--suite test|logs] [--list]
//          the test files a premerge at a merge commit runs again after both parents' passes (its key unlike either
//          parent's), with the reasons by kind: through the setup file's closure (tests/setup-shared-data.ts reaches
//          the data package, so a change to it on both sides runs every file), a closure file changed on both
//          sides, or one side's change each (round 40, the round-36-agent-a report point 3: the per-file reuse
//          can't help a merge where both sides changed engine or data code; the lever is the lead's merges)
//        node scripts/test-inputs.ts --merges <base>..<ref> [--suite test|logs]
//          the same, one line per merge commit in the range (git rev-list --merges)
//        node scripts/test-inputs.ts --log-reach [--since <ref>] [--at <ref>]
//          whether a change reaches the pending logs' check (logCheckKey: tests/slow/logs-pending-*'s input keys,
//          snapshots' outputs left out, the same at --since, default the merge base with main, and --at, default HEAD:
//          commit first), and if so why (round 60, the round-59-rule-driver report point 3: a planning/ change paid
//          snapshots' pending step); snapshots:update reads the same key to copy that step's files from a kept run,
//          and where the inputs are the same it says whether such a run exists (snapshots.ts keptPending: its time
//          and worktree, or "no kept run": the step runs). Round 68 (the round-66-friction-tools report points 1 and
//          2): a .ts file of the closures enters by its code without comments (codeIds), so a comment-only change
//          reaches nothing; lint:changed prints the reach of the branch, its uncommitted changes included
//        node scripts/test-inputs.ts --keys [--at <ref>] [--suite test|logs]   each test file's key (JSON lines)

import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { dirname, join, posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { listedNotFetched, readAtCommit } from "../packages/logs/src/answercache.ts";
import { headerScans, REGISTRY_CHECKS } from "./registry-checks.ts";
import { printHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * --covered's lines (round 50): the functions `files` changed since `since` (at `at`, else the working tree), and the
 * test files the newest coverage record has running one of them, with the command; a line saying how to record one
 * when there is none.
 */
async function coveredLines(files: readonly string[], since: string, at: string | undefined): Promise<string[]> {
  const [{ changedFunctions }, { coveredTests, latestRecord, readRecords }] = await Promise.all([import("./lead-files.ts"), import("./test-coverage.ts")]);
  const latest = latestRecord();
  if (!latest) return ["covered: no coverage record yet: node scripts/test-coverage.ts record (background mode, a test suite's time under the lock), then --covered again"];
  const diff = spawnSync("git", ["diff", "-U0", since, ...(at !== undefined ? [at] : []), "--", ...files], { cwd: ROOT, encoding: "utf8", maxBuffer: 256 << 20 }).stdout ?? "";
  const changed = changedFunctions(diff).filter((f) => /^packages\/[^/]+\/src\//.test(f));
  if (!changed.length) return [`covered: no function of a package's source changed since ${since.slice(0, 9)} in ${files.join(", ")}`];
  const r = coveredTests(readRecords(latest.dir), changed);
  return [
    `covered: ${r.tests.length} test file(s) ran a function changed since ${since.slice(0, 9)} (${changed.slice(0, 10).join(", ")}${changed.length > 10 ? `, … ${changed.length - 10} more` : ""}), by the coverage record at ${latest.commit.slice(0, 9)}${r.unrun.length ? `; no recorded test ran ${r.unrun.slice(0, 6).join(", ")}${r.unrun.length > 6 ? ", …" : ""} (new since the record, or untested)` : ""}:`,
    ...r.tests.map((t) => `  ${t}`),
    ...runCommands(r.tests, "run the covered"),
  ];
}

/**
 * The tests that read source text under some trees, test → the prefixes (registry-checks.ts REGISTRY_CHECKS' entries
 * that run a whole test file for any change under them): their key and --related read the trees, not only imports.
 */
export const SOURCE_SCANS: ReadonlyMap<string, readonly string[]> = sourceScans(REGISTRY_CHECKS);

const SCANS_AT = new WeakMap<Tree, ReadonlyMap<string, readonly string[]>>();
/**
 * SOURCE_SCANS and the tests of `tree` that register themselves (registry-checks.ts headerScans: a `// scans:` line in
 * the test's header, round 68, the backlog-after-round-66 point 4), the keys' and --related's scans by default.
 */
export function scansAt(tree: Tree): ReadonlyMap<string, readonly string[]> {
  let m = SCANS_AT.get(tree);
  if (!m) {
    const out = new Map(SOURCE_SCANS);
    for (const p of tree.blobs.keys()) {
      if (!/^tests\/.*\.test\.ts$/.test(p)) continue;
      const own = headerScans(tree.text(p));
      if (own?.length) out.set(p, [...new Set([...(out.get(p) ?? []), ...own])]);
    }
    m = out;
    SCANS_AT.set(tree, m);
  }
  return m;
}

/** A test that lists a folder: readdirSync or globSync (the registry's text match, with SCAN_FOLDER_LITERALS). */
export const SCAN_LISTS = /\b(?:readdirSync|globSync)\(/;
/** A string literal naming packages/ or a folder under it (no file extension): what a scan lists. */
export const SCAN_PACKAGES_FOLDER = /["'`](?:\.\.\/|\.\/)*packages(?:\/[\w-]+)*\/?["'`]/;
/** The same for scripts/ (round 66, the round-64-measure-identity-friction report point 3: tests/measure-importers.test.ts read scripts/ unregistered). */
export const SCAN_SCRIPTS_FOLDER = /["'`](?:\.\.\/|\.\/)*scripts(?:\/[\w-]+)*\/?["'`]/;
/** The source trees a scan must register for, each with its literal's match. */
export const SCAN_FOLDER_LITERALS: readonly { readonly top: "packages" | "scripts"; readonly re: RegExp }[] = [
  { top: "packages", re: SCAN_PACKAGES_FOLDER },
  { top: "scripts", re: SCAN_SCRIPTS_FOLDER },
];
/**
 * A string literal compared with, not listed (round 71, the round-70-tests-reach report point 3: an import closure
 * filtered with `!p.startsWith("packages/")` in tests/snapshot-file.test.ts, which lists tests/snapshots, read as a
 * scan of packages/): the argument of a string method that tests or cuts a path (`startsWith`, `includes`, `replace`,
 * …) or a side of `===` / `!==`.
 */
export const COMPARED_LITERAL = /\.(?:startsWith|endsWith|includes|indexOf|lastIndexOf|replace|replaceAll|split|slice|test|match)\(\s*(?:"[^"\n]*"|'[^'\n]*'|`[^`\n]*`)|[!=]==?\s*(?:"[^"\n]*"|'[^'\n]*'|`[^`\n]*`)|(?:"[^"\n]*"|'[^'\n]*'|`[^`\n]*`)\s*[!=]==?/g;

/** A test's text as the source-scan match reads it: each line with its compared literals (COMPARED_LITERAL) taken out. */
export const scanLiteralLines = (text: string): string[] => text.split("\n").map((l) => l.replace(COMPARED_LITERAL, ""));

/** Tests that list a packages/ or scripts/ folder without reading the repository's own sources, each with why. */
export const NOT_SCANS: Readonly<Record<string, string>> = {
  "tests/test-inputs.test.ts": "the registry's own check: its packages/ paths are synthetic trees' and REGISTRY_CHECKS' (this test)",
  "tests/premerge.test.ts": "a fake checkout's scripts/probes/ in a temporary folder (the journal check's paths), not the repository's",
};

/**
 * Whether a test registers as a source scan of a packages/ tree (`top`: of a scripts/ one): a whole-file or `scan`
 * entry (SOURCE_SCANS), or one run for a file added there.
 */
export function registeredScan(test: string, checks: typeof REGISTRY_CHECKS = REGISTRY_CHECKS, scans: ReadonlyMap<string, readonly string[]> = SOURCE_SCANS, top: "packages" | "scripts" = "packages"): boolean {
  return checks.some((c) => c.test === test && (c.added || scans.has(test)) && c.files.some((p) => p.startsWith(`${top}/`)));
}

/**
 * The registry's text match on one test file (round 60's check in tests/test-inputs.test.ts; round 64, the
 * round-62-guards-paperwork report point 2: a test's fake checkout matched it and only smoke ran the check, so
 * lint:changed runs this on each changed test file): undefined when the text lists no packages/ or scripts/ folder
 * (round 66: scripts/ too), the test is registered for each tree it names or NOT_SCANS has it; else the message with
 * the line of the literal and of the listing. A literal compared with (COMPARED_LITERAL: `p.startsWith("packages/")`)
 * names no folder (round 71).
 */
export function unregisteredScan(test: string, text: string, checks: typeof REGISTRY_CHECKS = REGISTRY_CHECKS, scans: ReadonlyMap<string, readonly string[]> = SOURCE_SCANS): string | undefined {
  if (NOT_SCANS[test] !== undefined || !SCAN_LISTS.test(text)) return undefined;
  // Its own `// scans:` line registers it (round 68), and a file that has one is judged by it alone, `// scans: none`
  // included (round 70, the round-68-tests-reach report point 4: a header's test data named "packages" and was flagged).
  if (headerScans(text) !== undefined) return undefined;
  const read = scanLiteralLines(text);
  const missed = SCAN_FOLDER_LITERALS.find((s) => read.some((l) => s.re.test(l)) && !registeredScan(test, checks, scans, s.top));
  if (!missed) return undefined;
  const lines = text.split("\n");
  const at = (re: RegExp, among: readonly string[]) => {
    const i = among.findIndex((l) => re.test(l));
    return i < 0 ? "" : `${test}:${i + 1}: ${(lines[i] as string).trim().slice(0, 160)}`;
  };
  return `${test} lists a folder (${at(SCAN_LISTS, lines)}) and names a ${missed.top}/ folder (${at(missed.re, read)}): tests/test-inputs.test.ts reads it as a source scan. Register the trees it reads with a line \`// scans: ${missed.top}/…\` among its header's comment lines, or in scripts/registry-checks.ts REGISTRY_CHECKS (names ".", or \`scan: true\` beside a test name); a file whose folder literals read no source tree (a fake checkout, test data): \`// scans: none\` among its header's comment lines, or scripts/test-inputs.ts NOT_SCANS with why (or name files, "${missed.top}/x/y.ts", not folders)`;
}

/**
 * The trees each source-scan test reads (registry-checks.ts REGISTRY_CHECKS: an entry of the whole file, or one marked
 * `scan`, round 60), a test of several entries their prefixes joined.
 */
export function sourceScans(checks: typeof REGISTRY_CHECKS): ReadonlyMap<string, readonly string[]> {
  const out = new Map<string, string[]>();
  for (const c of checks) if ((c.names === "." || c.scan) && !c.added) out.set(c.test, [...new Set([...(out.get(c.test) ?? []), ...c.files])]);
  return out;
}

/** Whether a file is under one of a scan's prefixes (a prefix ending in "/" is a folder, else one file). */
const underScan = (file: string, prefixes: readonly string[]) => prefixes.some((p) => (p.endsWith("/") ? file.startsWith(p) : file === p));

/** The two vitest suites' files (vitest.config.ts, vitest.logs.config.ts: tests/test-inputs.test.ts checks the patterns). */
export const SUITES = {
  test: { include: [/^packages\/[^/]+\/test\/.*\.test\.ts$/, /^tests\/.*\.test\.ts$/], exclude: [/^tests\/slow\//] },
  logs: { include: [/^tests\/slow\/.*\.test\.ts$/], exclude: [] },
} as const;
export type SuiteName = keyof typeof SUITES;

/** Files in every test file's closure: the setup file and what configures vitest. */
const ALWAYS = ["tests/setup-shared-data.ts", "vitest.config.ts", "vitest.logs.config.ts", "vitest.shared.ts"];
/** Shared inputs read by every test (blobs at the top). */
const SHARED_TOP = ["package-lock.json", "package.json", "tsconfig.json"];
/** The lean core's crate: read by what builds it (packages/lean/src/build.ts names it) and no other test. */
const CRATE = "packages/lean/core";
/** The folders a path literal may name, beside tests/snapshots. */
const FOLDERS = [CRATE, "docs", "fixtures", "examples", "schemas", "scripts", "tools", "reference", ".github", "tests/snapshots"];

export interface Tree {
  readonly commit: string;
  /**
   * Path → blob id of every file under packages/, tests/, scripts/, examples/ and the top-level files. A blob id names one text
   * (a made-up tree in a test too): ImportGraph's parses are shared by it (PARSED).
   */
  readonly blobs: ReadonlyMap<string, string>;
  /** Top-level folder (and tests/snapshots) → tree id. */
  readonly folders: ReadonlyMap<string, string>;
  /** The texts by path of the .ts files and those under examples/. */
  readonly text: (path: string) => string;
  /** A file's blob id anywhere in the commit (git rev-parse <commit>:<path>), or "none". */
  readonly blobOf: (path: string) => string;
}

const git = (args: readonly string[], cwd = ROOT) => execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 256 << 20 });

/** A commit's files as test-inputs reads them (never a listing of fixtures/: one tree id). */
export function treeAt(ref: string, cwd = ROOT): Tree {
  const commit = git(["rev-parse", "--verify", `${ref}^{commit}`], cwd).trim();
  const blobs = new Map<string, string>();
  const folders = new Map<string, string>();
  for (const line of git(["ls-tree", "-z", commit], cwd).split("\0")) {
    const m = /^\d+ (\w+) (\w+)\t(.+)$/.exec(line);
    if (!m) continue;
    const [, type, id, path] = m as unknown as [string, string, string, string];
    if (type === "blob") blobs.set(path, id);
    else folders.set(path, id);
  }
  for (const line of git(["ls-tree", "-r", "-z", commit, "--", "packages", "tests", "scripts", "data", "examples"], cwd).split("\0")) {
    const m = /^\d+ (\w+) (\w+)\t(.+)$/.exec(line);
    if (m) blobs.set(m[3] as string, m[2] as string);
  }
  // A pass or a kept step from before a listed data file was fetched isn't one after (round 127; answercache.ts).
  const missing = listedNotFetched(readAtCommit(commit, cwd), cwd);
  if (missing.length) blobs.set("data/ not fetched", createHash("sha1").update(missing.join("\n")).digest("hex"));
  const snap = spawnSync("git", ["rev-parse", `${commit}:tests/snapshots`], { cwd, encoding: "utf8" });
  if (snap.status === 0) folders.set("tests/snapshots", snap.stdout.trim());
  const ids = [...blobs].filter(([p]) => p.endsWith(".ts") || p.startsWith("examples/")).map(([, id]) => id);
  const texts = new Map<string, string>();
  if (ids.length) {
    const out = execFileSync("git", ["cat-file", "--batch"], { cwd, input: ids.join("\n") + "\n", maxBuffer: 512 << 20 });
    let at = 0;
    while (at < out.length) {
      const nl = out.indexOf(10, at);
      const [id, , size] = out.subarray(at, nl).toString("utf8").split(" ");
      const n = Number(size);
      texts.set(id as string, out.subarray(nl + 1, nl + 1 + n).toString("utf8"));
      at = nl + 1 + n + 1;
    }
  }
  const looked = new Map<string, string>();
  const blobOf = (p: string) => {
    const known = blobs.get(p) ?? looked.get(p);
    if (known) return known;
    const r = spawnSync("git", ["rev-parse", "--verify", "--quiet", `${commit}:${p}`], { cwd, encoding: "utf8" });
    const id = r.status === 0 ? r.stdout.trim() : "none";
    looked.set(p, id);
    return id;
  };
  return { commit, blobs, folders, text: (p) => texts.get(blobs.get(p) ?? "") ?? "", blobOf };
}

interface ModuleInfo {
  /** Names declared here (exported or not). */
  readonly declared: Set<string>;
  /** The declared names an `export` keyword exports (`export const x`, `export default function f`: f and default). */
  readonly exportedDecl: Set<string>;
  /** Exported name → local name (export { a as b }, export default x). */
  readonly exportedLocal: Map<string, string>;
  /** Local import binding → the module it comes from and the name there ("*": the whole module). */
  readonly bindings: Map<string, { readonly from: string; readonly name: string }>;
  /** export { a as b } from "x": b → [x, a]. */
  readonly reexports: Map<string, { readonly from: string; readonly name: string }>;
  /** export * from "x". */
  readonly stars: string[];
  /** What this file needs at run time: [module, name | "*"]. */
  readonly needs: { readonly from: string; readonly name: string }[];
  /** Path-like string literals, and the examples a longer one names: `HEAD:examples/x.rules.json`, a command line. */
  readonly literals: string[];
  /** Path-like template literals whole, each substitution as `${}` (`tests/snapshots/${}`): a path built from parts. */
  readonly templates: string[];
}

/** Neither code nor prose: a file some code may read, with no import to say which. */
const isData = (path: string) => !/\.(?:ts|md)$/.test(path);

const pathLike = (s: string) => s.length > 0 && s.length < 200 && /^[\w.\-/${}@]+$/.test(s);
/** The paths a literal's text names. */
const pathsIn = (s: string): readonly string[] => (pathLike(s) ? [s] : (s.match(/(?<![\w.-])examples\/[\w./-]+\.json\b/g) ?? []));

/**
 * A module's parse by path and blob id, shared by every ImportGraph of the process (round 72, the
 * round-71-guard-registries report point 2: logReach builds a graph per tree, and tests/test-inputs.test.ts's reach
 * test parsed the whole closure twelve times, ~24 s alone and past its 60 s limit under load). A Tree's blob id names
 * one text (Tree.blobs), so a parse is the same in every tree holding that blob; never mutated after parseModule.
 */
const PARSED = new Map<string, ModuleInfo>();

function parseModule(path: string, text: string): ModuleInfo {
  const sf = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const info: ModuleInfo = { declared: new Set(), exportedDecl: new Set(), exportedLocal: new Map(), bindings: new Map(), reexports: new Map(), stars: [], needs: [], literals: [], templates: [] };
  const exported = (n: ts.Node) => ts.canHaveModifiers(n) && (ts.getModifiers(n) ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
  const isDefault = (n: ts.Node) => ts.canHaveModifiers(n) && (ts.getModifiers(n) ?? []).some((m) => m.kind === ts.SyntaxKind.DefaultKeyword);
  for (const s of sf.statements) {
    if (ts.isImportDeclaration(s) && ts.isStringLiteral(s.moduleSpecifier)) {
      const from = s.moduleSpecifier.text;
      const c = s.importClause;
      if (!c) {
        info.needs.push({ from, name: "*" });
        continue;
      }
      if (c.isTypeOnly) continue;
      if (c.name) {
        info.bindings.set(c.name.text, { from, name: "default" });
        info.needs.push({ from, name: "default" });
      }
      const nb = c.namedBindings;
      if (nb && ts.isNamespaceImport(nb)) {
        info.bindings.set(nb.name.text, { from, name: "*" });
        info.needs.push({ from, name: "*" });
      } else if (nb) {
        for (const e of nb.elements) {
          if (e.isTypeOnly) continue;
          const name = (e.propertyName ?? e.name).text;
          info.bindings.set(e.name.text, { from, name });
          info.needs.push({ from, name });
        }
      }
    } else if (ts.isExportDeclaration(s)) {
      if (s.isTypeOnly) continue;
      const from = s.moduleSpecifier && ts.isStringLiteral(s.moduleSpecifier) ? s.moduleSpecifier.text : undefined;
      if (!s.exportClause) {
        if (from) info.stars.push(from);
      } else if (ts.isNamespaceExport(s.exportClause)) {
        if (from) info.reexports.set(s.exportClause.name.text, { from, name: "*" });
      } else {
        for (const e of s.exportClause.elements) {
          if (e.isTypeOnly) continue;
          const local = (e.propertyName ?? e.name).text;
          if (from) info.reexports.set(e.name.text, { from, name: local });
          else info.exportedLocal.set(e.name.text, local);
        }
      }
    } else if (ts.isExportAssignment(s)) {
      if (ts.isIdentifier(s.expression)) info.exportedLocal.set("default", s.expression.text);
      else {
        info.declared.add("default");
        info.exportedDecl.add("default");
      }
    } else {
      const names: string[] = [];
      if ((ts.isFunctionDeclaration(s) || ts.isClassDeclaration(s) || ts.isEnumDeclaration(s)) && s.name) names.push(s.name.text);
      else if (ts.isVariableStatement(s)) {
        const walk = (b: ts.BindingName) => {
          if (ts.isIdentifier(b)) names.push(b.text);
          else for (const el of b.elements) if (!ts.isOmittedExpression(el)) walk(el.name);
        };
        for (const d of s.declarationList.declarations) walk(d.name);
      } else if (ts.isModuleDeclaration(s) && ts.isIdentifier(s.name)) names.push(s.name.text);
      for (const n of names) info.declared.add(n);
      if (exported(s)) for (const n of names) info.exportedDecl.add(n);
      if (isDefault(s)) {
        info.declared.add("default");
        info.exportedDecl.add("default");
      }
    }
  }
  const visit = (n: ts.Node): void => {
    if (n.parent && (ts.isImportDeclaration(n.parent) || ts.isExportDeclaration(n.parent)) && n.parent.moduleSpecifier === n) {
      // a module specifier: read as an import above
    } else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) {
      info.literals.push(...pathsIn(n.text));
      if (ts.isCallExpression(n.parent) && n.parent.expression.kind === ts.SyntaxKind.ImportKeyword) info.needs.push({ from: n.text, name: "*" });
      else if (/^\.\.?\/.*\.ts$/.test(n.text)) info.needs.push({ from: n.text, name: "*" });
      // A repository path of a module (`node packages/cli/src/main.ts`, `["scripts/x.ts"]`): the CLI or script it runs.
      else if (/^(packages|scripts|tests)\/[\w./-]*\.ts$/.test(n.text)) info.needs.push({ from: `@root/${n.text}`, name: "*" });
    } else if (ts.isTemplateExpression(n)) {
      const parts = [n.head.text, ...n.templateSpans.map((x) => x.literal.text)];
      info.literals.push(...parts.flatMap(pathsIn));
      const whole = parts.join("${}");
      if (pathLike(whole)) info.templates.push(whole);
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return info;
}

/** The packages' import names → files (packages/<p>/package.json exports). */
function packageEntries(tree: Tree): Map<string, string> {
  const out = new Map<string, string>();
  for (const [p] of tree.blobs) {
    const m = /^packages\/([^/]+)\/package\.json$/.exec(p);
    if (!m) continue;
    let pkg: { name?: string; exports?: string | Record<string, string> };
    try {
      pkg = JSON.parse(git(["cat-file", "blob", tree.blobs.get(p) as string])) as typeof pkg;
    } catch {
      continue;
    }
    const exp = typeof pkg.exports === "string" ? { ".": pkg.exports } : (pkg.exports ?? {});
    for (const [sub, file] of Object.entries(exp)) out.set(posix.join(pkg.name ?? `@efsim/${m[1]}`, sub), posix.join(`packages/${m[1]}`, file));
  }
  return out;
}

/** The import graph of a tree, name by name through re-exports. */
export class ImportGraph {
  private readonly mods = new Map<string, ModuleInfo>();
  /** What the tree's files gave, by file (the tree never changes): their imports by both readings, the folders and the snapshot files they name. */
  private readonly kept = { named: new Map<string, readonly string[]>(), barrels: new Map<string, readonly string[]>(), folders: new Map<string, ReadonlySet<string>>(), snapshots: new Map<string, ReadonlySet<string> | "folder">() };
  private readonly entries: Map<string, string>;
  readonly tree: Tree;
  constructor(tree: Tree) {
    this.tree = tree;
    this.entries = packageEntries(tree);
  }
  has(path: string): boolean {
    return this.tree.blobs.has(path) || ALWAYS.includes(path);
  }
  info(path: string): ModuleInfo {
    let m = this.mods.get(path);
    if (!m) {
      // Shared by every graph whose tree has this file at this blob (PARSED, round 72).
      const blob = this.tree.blobs.get(path);
      const key = blob === undefined ? undefined : `${path}\0${blob}`;
      m = (key === undefined ? undefined : PARSED.get(key)) ?? parseModule(path, this.tree.text(path));
      if (key !== undefined) PARSED.set(key, m);
      this.mods.set(path, m);
    }
    return m;
  }
  /** A specifier from a file → a file of the tree, or undefined (outside: node_modules, node:). */
  resolve(from: string, spec: string): string | undefined {
    if (spec.startsWith("@root/")) return this.tree.blobs.has(spec.slice(6)) ? spec.slice(6) : undefined;
    if (spec.startsWith(".")) {
      const base = posix.normalize(posix.join(posix.dirname(from), spec));
      for (const c of [base, base.replace(/\.js$/, ".ts"), `${base}.ts`, `${base}/index.ts`]) if (this.tree.blobs.has(c) && c.endsWith(".ts")) return c;
      return undefined;
    }
    return this.entries.get(spec);
  }
  /** The files that declare `name` as `file` exports it (the file itself when it can't be followed). */
  declaring(file: string, name: string): string[] {
    return this.find(file, name, new Set()) ?? [file];
  }
  /** declaring's search: null where `file` doesn't export `name` (a star's other modules). */
  private find(file: string, name: string, seen: Set<string>): string[] | null {
    const key = `${file}\0${name}`;
    if (seen.has(key)) return null;
    seen.add(key);
    if (name === "*") return [file];
    const m = this.info(file);
    const local = m.exportedLocal.get(name) ?? name;
    const b = m.bindings.get(local);
    const follow = (to: string | undefined, there: string) => (to ? (there === "*" ? [to] : (this.find(to, there, seen) ?? [to])) : []);
    if (b && !m.declared.has(local) && m.exportedLocal.has(name)) return follow(this.resolve(file, b.from), b.name);
    // Exported only (round 71, the round-70-unaided-variants report point 2: a `const ELEMENTS` of planning/policy.ts,
    // not exported, answered @efsim/engine's star for logs' import of `ELEMENTS`, and planning/ reached the log check).
    if (m.declared.has(local) && (m.exportedLocal.has(name) || m.exportedDecl.has(name))) return [file];
    const re = m.reexports.get(name);
    if (re) return follow(this.resolve(file, re.from), re.name);
    let found: string[] | null = null;
    for (const s of m.stars) {
      const to = this.resolve(file, s);
      const there = to ? this.find(to, name, seen) : null;
      if (there) found = [...(found ?? []), ...there];
    }
    return found;
  }
  /** The files a file needs at run time, one step (names followed to their declaring files). */
  deps(file: string, named = true): readonly string[] {
    const kept = this.kept[named ? "named" : "barrels"];
    let deps = kept.get(file);
    if (!deps) kept.set(file, (deps = this.readDeps(file, named)));
    return deps;
  }
  private readDeps(file: string, named: boolean): string[] {
    const m = this.info(file);
    const out = new Set<string>();
    for (const n of m.needs) {
      const to = this.resolve(file, n.from);
      if (!to) continue;
      if (!named) out.add(to);
      else for (const d of this.declaring(to, n.name)) out.add(d);
    }
    // A file in the closure runs its own re-exports' modules too (a barrel is in a named closure only when something
    // imports it whole or a name couldn't be followed past it).
    for (const from of [...m.stars, ...[...m.reexports.values()].map((r) => r.from)]) {
      const to = this.resolve(file, from);
      if (to) out.add(to);
    }
    return [...out];
  }
  /**
   * The shortest import path from `file` (or from an ALWAYS file, which every test loads) to `target`, both ends
   * included, or undefined when the closure doesn't reach it (round 66, the round-64-check-links-friction report point
   * 1: "closure scripts/usage.ts" said why a test reran, not through which files).
   */
  chain(file: string, target: string, named = true): string[] | undefined {
    const start = [file, ...ALWAYS.filter((f) => this.tree.blobs.has(f) && f !== file)];
    const parent = new Map<string, string | null>(start.map((s) => [s, null]));
    const queue = [...start];
    for (let at = 0; at < queue.length; at++) {
      const f = queue[at] as string;
      if (f === target) break;
      for (const d of this.deps(f, named))
        if (!parent.has(d)) {
          parent.set(d, f);
          queue.push(d);
        }
    }
    if (!parent.has(target)) return undefined;
    const path: string[] = [];
    for (let f: string | null | undefined = target; f; f = parent.get(f)) path.unshift(f);
    return path;
  }
  /** Every file a test file reaches (itself and ALWAYS included); `named` false: barrels as whole files (vitest's view). */
  closure(file: string, named = true): Set<string> {
    const seen = new Set<string>();
    const todo = [file, ...ALWAYS.filter((f) => this.tree.blobs.has(f))];
    while (todo.length) {
      const f = todo.pop() as string;
      if (seen.has(f)) continue;
      seen.add(f);
      for (const d of this.deps(f, named)) if (!seen.has(d)) todo.push(d);
    }
    return seen;
  }
  /** The folders a set of files names in path literals. */
  folders(files: Iterable<string>): string[] {
    const named = new Set<string>();
    for (const f of files) {
      let own = this.kept.folders.get(f);
      if (!own) this.kept.folders.set(f, (own = this.foldersOf(f)));
      for (const d of own) named.add(d);
    }
    return [...named].sort();
  }
  /**
   * The probes' data a file may read: its own topic's, as a probe lists its folder, and what a literal or an import names
   * from the file's own place or from scripts/ (join(dir, "..", "probes")): a file, a folder, or a name's first part
   * (`rows-${n}.json`), so by the path's start; too much is a test run again, too little an old pass kept. Not seen, in a
   * test as in a probe: a path from outside the text (a glob over the tree without "scripts" in it, `git ls-files`).
   */
  private probeData(f: string): string[] {
    const m = this.info(f);
    const named = [...m.literals, ...m.needs.map((n) => n.from), ...m.stars, ...[...m.reexports.values()].map((r) => r.from)];
    const places = named.flatMap((at) => [posix.join(posix.dirname(f), at), posix.join("scripts", at)]).filter((at) => at.startsWith("scripts/probes"));
    const topic = /^scripts\/probes\/(?:[^/]+\/)?/.exec(f)?.[0];
    if (topic) places.push(topic);
    if (places.length === 0) return [];
    return [...this.tree.blobs.keys()].filter((p) => p.startsWith("scripts/probes/") && isData(p) && places.some((at) => p.startsWith(at)));
  }
  /**
   * The examples a path names, itself or as the start of their names ("examples/ink-melt", to which code adds an ending),
   * with those of the same name in another ending (a scenario's -zero companion, its list) and the files all of these name
   * (a team's builds, the roster's scenarios), and so on from there. None: it doesn't say which.
   */
  private examplesNamed(path: string): string[] {
    const startOf = (example: string) => example.replace(/(?:-zero)?(?:\.(?:scenario|rules))?\.json$/, "");
    const all = [...this.tree.blobs.keys()].filter((p) => p.startsWith("examples/"));
    const named = new Set(/^examples\/\w/.test(path) ? all.filter((p) => p.startsWith(path)) : []);
    for (const example of named) {
      for (const p of all) if (p.startsWith(startOf(example))) named.add(p);
      for (const [, name] of this.tree.text(example).matchAll(/"([^"\s]+\.json)"/g)) {
        const there = posix.join(posix.dirname(example), name as string);
        if (this.tree.blobs.has(there)) named.add(there);
      }
    }
    return [...named];
  }
  private foldersOf(f: string): Set<string> {
    const named = new Set<string>(this.probeData(f));
    for (const written of this.info(f).literals) {
      if (/\.ts$/.test(written) && (this.resolve(f, written) ?? this.resolve(f, `@root/${written}`))) continue;
      // A doc from the module's own place ("../../docs/accuracy.md") as from the top.
      const lit = written.replace(/^(?:\.\.\/)+(?=docs\/)/, "");
      const examples = this.examplesNamed(/(?:^|\/)(examples\/.*)$/.exec(lit)?.[1] ?? "");
      if (examples.length > 0) {
        for (const p of examples) named.add(p);
        continue;
      }
      // Its cases say which scenarios and lists they play.
      if (lit.endsWith(".forms")) named.add("examples");
      for (const folder of FOLDERS) {
        const last = folder.split("/").pop() as string;
        if (lit.startsWith(`${folder}/`)) {
          // One file named whole ("docs/accuracy.md"): that file, not its folder. An example no name is known of may be any.
          const rest = lit.slice(folder.length + 1);
          named.add(!rest.includes("$") && /\.\w+$/.test(rest) && folder !== "examples" ? lit : folder);
        } else if (lit === last || lit === folder || lit.includes(`/${folder}/`) || lit.endsWith(`/${folder}`) || (folder.includes("/") && lit.includes(folder))) named.add(folder);
      }
    }
    return named;
  }
  /** What one file reads of tests/snapshots (snapshotReadsOf), kept as its imports are. */
  snapshotReads(f: string): ReadonlySet<string> | "folder" {
    let own = this.kept.snapshots.get(f);
    if (!own) this.kept.snapshots.set(f, (own = snapshotReadsOf(this, f)));
    return own;
  }
}

/** The test files of a suite (both when none named). */
export function suiteFiles(tree: Tree, suite?: SuiteName): string[] {
  const suites = suite ? [SUITES[suite]] : Object.values(SUITES);
  return [...tree.blobs.keys()].filter((p) => suites.some((s) => s.include.some((r) => r.test(p)) && !s.exclude.some((r) => r.test(p)))).sort();
}

export interface InputKey {
  readonly file: string;
  readonly key: string;
  /** The closure's files with their blobs, the folders read and the shared inputs (for --changed's reasons). */
  readonly closure: readonly string[];
  readonly folders: readonly string[];
  /** tests/snapshots read file by file (snapshotReads): those files, keyed by their blobs instead of the folder's tree. */
  readonly snapshots?: readonly string[];
  /** The trees a source-scan test reads (SOURCE_SCANS). */
  readonly scans?: readonly string[];
}

/** The snapshot folder's path. */
const SNAPSHOT_DIR = "tests/snapshots";
/** The module that declares the snapshot readers (tests/snapshot.ts): its own `snapshotPath(name)` is no reader's name. */
const SNAPSHOT_MODULE = "tests/snapshot.ts";

/**
 * The files of tests/snapshots a closure reads, or "folder" when it reads the folder whole (round 62, the
 * round-60-test-reach report point 2: every test whose key read tests/snapshots ran again after any snapshot moved, an
 * example's total rerunning the tests that read log-verdicts.json alone): the snapshot files its path literals name
 * ("examples.json", ".../log-verdicts.json", a piece a name is joined from: "holdout.json", "tests/snapshots/log-verdicts").
 * Whole when a closure file lists it (snapshotListing), builds a path under it in a template (`tests/snapshots/${f}`),
 * or passes a snapshot reader (new Snapshot, snapshotPath, writeSnapshotFile, readStored) a name that isn't a literal;
 * or when no file is named. What it can't see is a name made of pieces none of which is a literal naming a file, or a
 * listing through a variable named elsewhere: the pending logs' check's guard (tests/test-inputs.test.ts
 * LOG_CHECK_READS) reads this rule.
 */
export function snapshotReads(graph: ImportGraph, closure: Iterable<string>): readonly string[] | "folder" {
  const named = new Set<string>();
  for (const f of closure) {
    const own = graph.snapshotReads(f);
    if (own === "folder") return "folder";
    for (const s of own) named.add(s);
  }
  return named.size ? [...named].sort() : "folder";
}

/** One closure file's part of snapshotReads: the snapshot files its literals name (none: empty), or the folder whole. */
function snapshotReadsOf(graph: ImportGraph, f: string): ReadonlySet<string> | "folder" {
  const named = new Set<string>();
  const text = graph.tree.text(f);
  if (snapshotListing(text)) return "folder";
  if (graph.info(f).templates.some((t) => /(?:^|\/)snapshots\/.*\$\{\}/.test(t))) return "folder";
  if (f !== SNAPSHOT_MODULE && /\b(?:new\s+Snapshot(?:<[^()]*>)?|snapshotPath|writeSnapshotFile|readStored(?:<[^()]*>)?)\(\s*(?!["'`])/.test(text)) return "folder";
  const files = [...graph.tree.blobs.keys()].filter((p) => p.startsWith(`${SNAPSHOT_DIR}/`));
  for (const lit of graph.info(f).literals) {
    for (const file of files) {
      const s = file.slice(SNAPSHOT_DIR.length + 1);
      const piece = lit.endsWith(".json") && lit.length > ".json".length && (s.endsWith(`-${lit}`) || s.endsWith(`/${lit}`));
      const prefix = lit.includes("snapshots/") && file.startsWith(lit.replace(/^.*?(tests\/)?snapshots\//, `${SNAPSHOT_DIR}/`)) && !lit.endsWith("/");
      if (lit === s || lit.endsWith(`/${s}`) || piece || prefix) named.add(file);
    }
  }
  return named;
}

/**
 * Whether a module's text lists the snapshot folder: a line calling readdirSync, globSync or readdir that names
 * `snapshots` or a variable the module sets from a snapshots path (`const SNAPSHOTS = join(ROOT, "tests", "snapshots")`).
 */
export function snapshotListing(text: string): boolean {
  const vars = [...text.matchAll(/\b(?:const|let)\s+([\w$]+)\s*=[^;\n]*["'`/]snapshots\b/g)].map((m) => m[1] as string);
  const varUse = vars.length ? new RegExp(`(?<![\\w$])(?:${vars.map((v) => v.replace(/\$/g, "\\$")).join("|")})(?![\\w$])`) : undefined;
  return text.split("\n").some((l) => /\b(?:readdirSync|globSync|readdir)\(/.test(l) && (/\bsnapshots\b/.test(l) || (varUse?.test(l) ?? false)));
}

/**
 * Every shared input as path:id lines. A Markdown file is none: its reader names it or its folder (round 110, the
 * round-84-b-speed-tools-lock-copies report point 1: a new row in scripts/probes/README.md ran every test file again).
 * Nor is a probe's data: what may read it brings it (ImportGraph.probeData).
 */
function sharedLines(tree: Tree): string[] {
  const lines: string[] = [];
  // Another data folder is other data; without one the keys are what they were before round 127.
  const dir = process.env["EFSIM_DATA_DIR"];
  if (dir) lines.push(`data/ EFSIM_DATA_DIR:${createHash("sha1").update(dir).digest("hex")}`);
  for (const p of SHARED_TOP) if (tree.blobs.has(p)) lines.push(`${p}:${tree.blobs.get(p)}`);
  for (const [p, id] of tree.blobs) {
    if (p.startsWith("data/")) lines.push(`${p}:${id}`);
    else if (/^(packages|tests|scripts)\//.test(p) && isData(p) && !["tests/snapshots/", "scripts/probes/", `${CRATE}/`].some((out) => p.startsWith(out))) lines.push(`${p}:${id}`);
  }
  return lines.sort();
}

/** A folder's id in a key: a top one's by git, one under packages/ by its files. */
function folderId(tree: Tree, folder: string): string {
  const files = () => [...tree.blobs].filter(([p]) => p.startsWith(`${folder}/`)).map(([p, id]) => `${p}:${id}`);
  return tree.folders.get(folder) ?? (files().sort().join(" ") || "none");
}

/** The files whose inputs were the same before a run and after it: nothing they read changed while they ran. */
export function sameInputs<K extends Pick<InputKey, "file" | "key">>(before: readonly K[], after: readonly Pick<InputKey, "file" | "key">[]): K[] {
  const now = new Map(after.map((k) => [k.file, k.key]));
  return before.filter((k) => now.get(k.file) === k.key);
}

/** A closure file's id in a key: its blob id (inputKeys' default). */
export type ClosureId = (path: string) => string;

/** A .ts file's code without comments → its id, by blob id (codeIds: both trees of a comparison share the unchanged files' work). */
const CODE_IDS = new Map<string, string>();

/**
 * A closure file's id as the pending logs' check's key reads it (round 68, the round-66-friction-tools report point 2:
 * two doc-comment lines in packages/logs/src/measuredrecords.ts made the branch's snapshots:update and premerge run the
 * whole logs suite): a .ts file by its code printed without comments (BARE_PRINTER; a comment or a layout change keeps
 * the id, any token's change moves it), any other file by its blob id. About a second for the check's 200 files.
 * Only logCheckKey reads it: every other test file's key stays by blob, since a test may read a source's text (a
 * header, a doc comment).
 */
export function codeIds(tree: Tree): ClosureId {
  return (p) => {
    const blob = tree.blobs.get(p);
    if (blob === undefined || !p.endsWith(".ts")) return blob ?? "none";
    let id = CODE_IDS.get(blob);
    if (id === undefined) {
      const code = BARE_PRINTER.printFile(ts.createSourceFile(p, tree.text(p), ts.ScriptTarget.Latest, false));
      id = `code:${createHash("sha256").update(code).digest("hex").slice(0, 32)}`;
      CODE_IDS.set(blob, id);
    }
    return id;
  };
}

/** Each test file's key at a tree (`idOf`: a closure file's id, its blob's by default; logCheckKey's codeIds). */
export function inputKeys(tree: Tree, files: readonly string[], graph = new ImportGraph(tree), leftOut: readonly string[] = [], scans: ReadonlyMap<string, readonly string[]> = scansAt(tree), idOf: ClosureId = (f) => graph.tree.blobs.get(f) ?? "none"): InputKey[] {
  const shared = sharedLines(tree);
  const md = [...tree.blobs].filter(([p]) => !p.includes("/") && p.endsWith(".md")).map(([p, id]) => `${p}:${id}`).sort();
  return files.map((file) => {
    const closure = [...graph.closure(file)].sort();
    // A folder (its tree id) or one file in it (its blob id); `leftOut`: a run's own outputs (snapshots.ts).
    const folders = graph.folders(closure).filter((d) => !leftOut.some((o) => d === o || d.startsWith(`${o}/`)));
    // tests/snapshots file by file where the closure names its files (snapshotReads, round 62).
    const reads = folders.includes(SNAPSHOT_DIR) ? snapshotReads(graph, closure) : "folder";
    const snapshots = reads === "folder" ? undefined : reads;
    const h = createHash("sha256");
    h.update("test-inputs v1\n");
    for (const f of closure) h.update(`${f}:${idOf(f)}\n`);
    for (const l of shared) h.update(`shared ${l}\n`);
    for (const d of folders) {
      if (d === SNAPSHOT_DIR && snapshots) for (const s of snapshots) h.update(`snapshot ${s}:${tree.blobOf(s)}\n`);
      else if (tree.folders.has(d) || FOLDERS.includes(d)) h.update(`folder ${d}:${folderId(tree, d)}\n`);
      else h.update(`file ${d}:${tree.blobOf(d)}\n`);
      if (d === "docs") for (const l of md) h.update(`md ${l}\n`);
    }
    // A source-scan test's trees, each by its git id (a folder's tree id, a file's blob id).
    const scanned = scans.get(file) ?? [];
    for (const p of scanned) h.update(`scan ${p}:${tree.blobOf(p.replace(/\/$/, ""))}\n`);
    return { file, key: h.digest("hex").slice(0, 32), closure, folders, ...(snapshots ? { snapshots } : {}), ...(scanned.length ? { scans: scanned } : {}) };
  });
}

/** A passed test file at its key (any worktree's premerge or verify-at). */
export interface FilePass {
  readonly file: string;
  readonly key: string;
  readonly at: number;
  readonly worktree: string;
}

/** The file-passes file beside the test lock (every worktree's), or undefined outside git. */
export function testFilePassesFile(root = ROOT): string | undefined {
  const r = spawnSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: root, encoding: "utf8" });
  return r.status === 0 ? join(r.stdout.trim(), "efsim-test-file-passes.jsonl") : undefined;
}

/** The kept passes as file → keys passed. */
export function readFilePasses(file: string | undefined): Map<string, Map<string, FilePass>> {
  const out = new Map<string, Map<string, FilePass>>();
  if (!file || !existsSync(file)) return out;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    if (!line) continue;
    try {
      const p = JSON.parse(line) as FilePass;
      if (!out.has(p.file)) out.set(p.file, new Map());
      (out.get(p.file) as Map<string, FilePass>).set(p.key, p);
    } catch {
      // a line being written
    }
  }
  return out;
}

export function recordFilePasses(file: string | undefined, passes: readonly FilePass[]): void {
  if (!file || !passes.length) return;
  try {
    appendFileSync(file, passes.map((p) => JSON.stringify(p)).join("\n") + "\n");
  } catch {
    // only a shortcut for the next run
  }
}

/**
 * The key a test file's pass is kept at by lint:changed and smoke: its inputs' (inputKeys), premerge's own, so each
 * takes the others' pass; apart from premerge's for a run of some of its tests (`names`, vitest's -t) and for a file
 * that is stricter under premerge (its text reads EFSIM_SNAPSHOTS_STRICT).
 */
export function passKey(key: string, names: string, text: string): string {
  return `${key}${names === "." ? "" : ` -t ${names}`}${text.includes("EFSIM_SNAPSHOTS_STRICT") ? " not strict" : ""}`;
}

/** Whether a test file has a pass at its inputs for `names`' tests: premerge's, one of the whole file by passKey, or one of these tests. */
export function passedBefore(passes: ReadonlyMap<string, ReadonlyMap<string, unknown>>, k: Pick<InputKey, "file" | "key">, names: string, text: string): boolean {
  return [k.key, passKey(k.key, ".", text), passKey(k.key, names, text)].some((key) => passes.get(k.file)?.has(key));
}

/** The printer declarations compares by: a node's code as printed, every comment left out. */
const BARE_PRINTER = ts.createPrinter({ removeComments: true });

/**
 * A module's top-level declarations by name: their text, whether exported, and the identifiers they use (comments and
 * strings aside); an array of records' elements by their `id` string. The text is the code printed without its
 * comments (round 68, the round-66-log-views report point 4: a doc-only pass over an interface's members named 18
 * test files, since a member's comment sits inside the declaration's getText), so a comment-only change names nothing.
 */
export function declarations(path: string, text: string): Map<string, { readonly text: string; readonly exported: boolean; readonly refs: ReadonlySet<string>; readonly fn?: true }> {
  const src = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const bare = (n: ts.Node) => BARE_PRINTER.printNode(ts.EmitHint.Unspecified, n, src);
  const out = new Map<string, { text: string; exported: boolean; refs: Set<string>; fn?: true }>();
  const refsOf = (n: ts.Node, into = new Set<string>()): Set<string> => {
    if (ts.isIdentifier(n)) into.add(n.text);
    n.forEachChild((c) => void refsOf(c, into));
    return into;
  };
  const named = new Set<string>();
  const isExported = (n: ts.Node) => (ts.canHaveModifiers(n) ? ts.getModifiers(n) : undefined)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) === true;
  const unwrap = (e: ts.Expression): ts.Expression => (ts.isAsExpression(e) || ts.isSatisfiesExpression(e) || ts.isParenthesizedExpression(e) ? unwrap(e.expression) : e);
  for (const s of src.statements) {
    if (ts.isExportDeclaration(s) && !s.moduleSpecifier && s.exportClause && ts.isNamedExports(s.exportClause)) for (const e of s.exportClause.elements) named.add((e.propertyName ?? e.name).text);
    if ((ts.isFunctionDeclaration(s) || ts.isClassDeclaration(s) || ts.isInterfaceDeclaration(s) || ts.isTypeAliasDeclaration(s) || ts.isEnumDeclaration(s)) && s.name) {
      const was = out.get(s.name.text);
      out.set(s.name.text, { text: (was ? was.text + "\n" : "") + bare(s), exported: isExported(s) || was?.exported === true, refs: refsOf(s, was?.refs), ...(ts.isFunctionDeclaration(s) ? { fn: true as const } : {}) });
    }
    if (ts.isVariableStatement(s)) {
      for (const d of s.declarationList.declarations) {
        if (!ts.isIdentifier(d.name)) continue;
        const init = d.initializer ? unwrap(d.initializer) : undefined;
        out.set(d.name.text, { text: bare(d), exported: isExported(s), refs: refsOf(d), ...(init && (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) ? { fn: true as const } : {}) });
        if (!init || !ts.isArrayLiteralExpression(init)) continue;
        for (const el of init.elements) {
          if (!ts.isObjectLiteralExpression(el)) continue;
          const id = el.properties.find((p): p is ts.PropertyAssignment => ts.isPropertyAssignment(p) && ts.isIdentifier(p.name) && p.name.text === "id");
          if (id && ts.isStringLiteral(id.initializer)) out.set(id.initializer.text, { text: bare(el), exported: isExported(s), refs: refsOf(el) });
        }
      }
    }
  }
  for (const n of named) {
    const d = out.get(n);
    if (d) out.set(n, { ...d, exported: true });
  }
  return out;
}

/** Whether `name` occurs in `text` as a word (an id's hyphens inside it). */
export function namesWord(text: string, name: string): boolean {
  return new RegExp(`(?<![\\w$-])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w$-])`).test(text);
}

/**
 * The exported names a change to a module touches: the top-level declarations whose text differs between `before`
 * and `after` (or that one side lacks), an array of records' changed elements by id, and for a changed unexported
 * declaration every exported declaration of the module that mentions it (to a fixpoint), so a helper's change names
 * its exported callers.
 */
export function changedNames(path: string, before: string, after: string): string[] {
  const [a, b] = [declarations(path, before), declarations(path, after)];
  const changed = new Set([...new Set([...a.keys(), ...b.keys()])].filter((n) => a.get(n)?.text !== b.get(n)?.text));
  for (let grew = true; grew; ) {
    grew = false;
    for (const [n, d] of b) {
      if (changed.has(n) || ![...changed].some((c) => !(b.get(c)?.exported ?? a.get(c)?.exported) && d.refs.has(c))) continue;
      changed.add(n);
      grew = true;
    }
  }
  return [...changed].filter((n) => b.get(n)?.exported ?? a.get(n)?.exported).sort();
}

/** A source's identifiers, and its string and template literals' texts, comments left out (namesInCode's reading). */
function codeWords(path: string, text: string): { readonly identifiers: ReadonlySet<string>; readonly strings: readonly string[] } {
  const src = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, false);
  const identifiers = new Set<string>();
  const strings: string[] = [];
  const walk = (n: ts.Node): void => {
    if (ts.isIdentifier(n) || ts.isPrivateIdentifier(n)) identifiers.add(n.text);
    else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) strings.push(n.text);
    n.forEachChild(walk);
  };
  walk(src);
  return { identifiers, strings };
}

/**
 * Whether a source uses `name` (round 66, the round-64-lint-premerge-friction report point 2: a changed `where` named 21
 * test files by their comments and titles): as an identifier, comments left out; a name that is no plain lowercase
 * word (`castCooldowns`, an id `combo-window-cooldown`) also as a word of a string or template literal, where a test
 * names an id or a field. `words` reads the source once (codeWords).
 */
export function namesInCode(text: string, name: string, words: () => ReturnType<typeof codeWords> = () => codeWords("x.ts", text)): boolean {
  if (!namesWord(text, name)) return false;
  const w = words();
  if (w.identifiers.has(name)) return true;
  return !/^[a-z]+$/.test(name) && w.strings.some((s) => namesWord(s, name));
}

/** Of `tests`, those whose code names one of `names` (namesInCode). */
export function namingTests(tests: readonly string[], names: readonly string[], textOf: (test: string) => string): string[] {
  if (!names.length) return [];
  return tests.filter((t) => {
    const text = textOf(t);
    let w: ReturnType<typeof codeWords> | undefined;
    const words = () => (w ??= codeWords(t, text));
    return names.some((n) => namesInCode(text, n, words));
  });
}

/** More test files than this naming one changed name (that don't import it) make it too common to pick tests by (namedTestsOf). */
export const TOO_COMMON_TESTS = 8;

/** Whether test `t` imports `name` as `file` declares it (a binding resolved through barrels: ImportGraph.declaring). */
function importsName(graph: ImportGraph, t: string, name: string, file: string): boolean {
  for (const b of graph.info(t).bindings.values()) {
    if (b.name !== name) continue;
    const from = graph.resolve(t, b.from);
    if (from && graph.declaring(from, name).includes(file)) return true;
  }
  return false;
}

/** A changed name's files: each name `files` changed between `since` and `now` (changedNames), with the files changing it. */
function changedByName(files: readonly string[], since: (f: string) => string, now: (f: string) => string): Map<string, string[]> {
  const byName = new Map<string, string[]>();
  for (const f of files.filter((f) => f.endsWith(".ts"))) for (const n of changedNames(f, since(f), now(f))) byName.set(n, [...(byName.get(n) ?? []), f]);
  return new Map([...byName].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

/**
 * The test files of `tests` naming a changed name (namingTests), the too-common rule applied (round 66, the
 * round-64-lint-premerge-friction report point 2): a name more than TOO_COMMON_TESTS of them name without importing it
 * is `common`, and picks only the files importing it. namedTestsOf and namedSplit both read it (round 68, the
 * backlog-after-round-66 point 2: `--related --named` named every file using a common name).
 */
function pickNamed(tests: readonly string[], byName: ReadonlyMap<string, readonly string[]>, textOf: (test: string) => string, graph: ImportGraph): { readonly picked: ReadonlySet<string>; readonly common: readonly { readonly name: string; readonly files: number }[] } {
  const picked = new Set<string>();
  const common: { name: string; files: number }[] = [];
  for (const [n, files] of byName) {
    const naming = namingTests(tests, [n], textOf);
    const importing = naming.filter((t) => files.some((f) => importsName(graph, t, n, f)));
    const loose = naming.length - importing.length;
    if (loose > TOO_COMMON_TESTS) common.push({ name: n, files: loose });
    for (const t of loose > TOO_COMMON_TESTS ? importing : naming) picked.add(t);
  }
  return { picked, common };
}

/** More exported callers than this make a changed function a hub: its callers name no test (callersOf). */
export const HUB_CALLERS = 8;

/**
 * The exported declarations calling each changed function, one hop (round 84, the round-73-a-lint-guard report point 1:
 * tests/premerge.test.ts reached a changed test-times.ts latestTimes only through premerge.ts namedEstimateMs, and
 * failed first at premerge): in the function's own file and in every scripts/ and packages/<p>/src file importing it
 * (through barrels), a use in an unexported helper through the exported declarations mentioning it, as changedNames.
 * `names` are the callers with their files, those changed themselves left out; `by` the callers per changed function;
 * a function with more than HUB_CALLERS is a hub, its callers' count alone.
 */
export function callersOf(changed: ReadonlyMap<string, readonly string[]>, graph: ImportGraph, textOf: (file: string) => string): { readonly names: ReadonlyMap<string, readonly string[]>; readonly by: ReadonlyMap<string, readonly string[]>; readonly hubs: readonly { readonly name: string; readonly callers: number }[] } {
  const parsed = new Map<string, ReturnType<typeof declarations>>();
  const declared = (f: string) => {
    let d = parsed.get(f);
    if (!d) parsed.set(f, (d = declarations(f, textOf(f))));
    return d;
  };
  const users = (f: string, locals: readonly string[]): string[] => {
    const d = declared(f);
    const seen = new Set(locals);
    for (let grew = true; grew; ) {
      grew = false;
      for (const [n, x] of d) {
        if (seen.has(n) || ![...seen].some((s) => (locals.includes(s) || !d.get(s)?.exported) && x.refs.has(s))) continue;
        seen.add(n);
        grew = true;
      }
    }
    return [...seen].filter((n) => !locals.includes(n) && d.get(n)?.exported);
  };
  const code = [...graph.tree.blobs.keys()].filter((p) => /^(?:scripts|packages\/[^/]+\/src)\/.*\.ts$/.test(p));
  const texts = new Map<string, string>();
  const text = (f: string) => texts.get(f) ?? (texts.set(f, textOf(f)), texts.get(f) as string);
  const names = new Map<string, string[]>();
  const by = new Map<string, string[]>();
  const hubs: { name: string; callers: number }[] = [];
  for (const [name, files] of changed) {
    const found: [string, string][] = [];
    for (const f of files) {
      if (!declared(f).get(name)?.fn) continue;
      for (const n of users(f, [name])) found.push([n, f]);
      for (const c of code) {
        if (c === f || !text(c).includes(name)) continue;
        const locals = [...graph.info(c).bindings].filter(([, b]) => {
          const from = b.name === name ? graph.resolve(c, b.from) : undefined;
          return from !== undefined && graph.declaring(from, name).includes(f);
        });
        if (locals.length) for (const n of users(c, locals.map(([l]) => l))) found.push([n, c]);
      }
    }
    const fresh = found.filter(([n, f]) => !changed.get(n)?.includes(f));
    if (!fresh.length) continue;
    if (fresh.length > HUB_CALLERS) {
      hubs.push({ name, callers: fresh.length });
      continue;
    }
    by.set(name, [...new Set(fresh.map(([n]) => n))].sort());
    for (const [n, f] of fresh) names.set(n, [...new Set([...(names.get(n) ?? []), f])]);
  }
  return { names, by, hubs };
}

/** The functions a module calls when it is loaded: outside every function, class and type of its own. */
function calledOnLoad(path: string, text: string): ReadonlySet<string> {
  const called = new Set<string>();
  const walk = (n: ts.Node): void => {
    if (ts.isFunctionLike(n) || ts.isClassLike(n)) return;
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression)) called.add(n.expression.text);
    n.forEachChild(walk);
  };
  walk(ts.createSourceFile(path, text, ts.ScriptTarget.Latest, false));
  return called;
}

/**
 * The changed functions that several scripts call as they start, each with how many (round 157, the
 * round-155-passes-thrown-away report point 2: two tests that only start a script failed on a changed usage.ts printHelp at
 * premerge): a test that starts one names neither the function nor a caller of it. The probes don't count: they do all their
 * work so, and hardly a test starts one.
 */
export function startedWith(changed: ReadonlyMap<string, readonly string[]>, graph: ImportGraph, textOf: (file: string) => string): ReadonlyMap<string, number> {
  const scripts = [...graph.tree.blobs.keys()].filter((p) => /^scripts\/[^/]*\.ts$/.test(p));
  const names = [...changed].filter(([name, files]) => files.some((f) => declarations(f, textOf(f)).get(name)?.fn));
  const counted = names.map(([name, files]) => {
    const calling = scripts.filter((s) => {
      const text = textOf(s);
      if (!text.includes(name) || files.includes(s)) return false;
      const locals = [...graph.info(s).bindings].filter(([, b]) => {
        const from = b.name === name ? graph.resolve(s, b.from) : undefined;
        return from !== undefined && graph.declaring(from, name).some((f) => files.includes(f));
      });
      const called = locals.length > 0 ? calledOnLoad(s, text) : new Set();
      return locals.some(([local]) => called.has(local));
    });
    return [name, calling.length] as const;
  });
  return new Map(counted.filter(([, n]) => n > 1));
}

/** callersOf's words for lint:changed's and --related's lines: each function with its callers, then the hubs. */
export function callerWords(c: Pick<ReturnType<typeof callersOf>, "by" | "hubs">, max = 6): string {
  const each = [...c.by].map(([n, cs]) => `${n} ← ${cs.join(", ")}`);
  const more = each.length > max ? `; … ${each.length - max} more` : "";
  const hubs = c.hubs.length ? `${each.length ? "; " : ""}too many callers: ${c.hubs.map((h) => `${h.name} (${h.callers})`).join(", ")}` : "";
  return `${each.slice(0, max).join("; ")}${more}${hubs}`;
}

/**
 * --related's split (round 48): the related test files that name a changed exported declaration of `files` since
 * `since` (the files' text then, "" where new) against `now` (their text in the tree read), and the names. With `all`
 * (every test file of the suites and their import graph) a common name picks only its importers, as namedTestsOf's
 * (pickNamed; `common` names them, tooCommonLine's line); without it every related file naming one is named.
 */
export function namedSplit(related: readonly string[], files: readonly string[], since: (f: string) => string, now: (f: string) => string, textOf: (test: string) => string, all?: { readonly tests: readonly string[]; readonly graph: ImportGraph }): { readonly names: readonly string[]; readonly named: readonly string[]; readonly rest: readonly string[]; readonly common: readonly { readonly name: string; readonly files: number }[] } {
  const byName = changedByName(files, since, now);
  const names = [...byName.keys()];
  if (!all) {
    const named = namingTests(related, names, textOf);
    return { names, named, rest: related.filter((t) => !named.includes(t)), common: [] };
  }
  const { picked, common } = pickNamed(all.tests, byName, textOf, all.graph);
  const named = related.filter((t) => picked.has(t));
  return { names, named, rest: related.filter((t) => !picked.has(t)), common };
}

/**
 * --related --named's test files, the quick way (round 64, the round-62-measure-reach report point 1: lint:changed
 * names them for the changed scripts and packages): the declarations `files` changed since `since` (their text there
 * against `now`), the test files of both suites at HEAD whose code names one (namingTests), and of those the ones whose
 * closure reaches a changed file (the import graph only for those, not every test: seconds, where --related takes about
 * 15). A name more than TOO_COMMON_TESTS such files name without importing it is `common` (round 66, the
 * round-64-lint-premerge-friction report point 2): its tests are only those importing it. `viaCallers` are the test
 * files naming no changed declaration but an exported caller of a changed function (callersOf, `callers`: round 84), a
 * caller more than TOO_COMMON_TESTS test files name left out.
 */
export function namedTestsOf(files: readonly string[], since: string, now: (f: string) => string, textOf: (file: string) => string, tree: Tree = treeAt("HEAD")): NamedTests {
  const ts = files.filter((f) => f.endsWith(".ts"));
  const byName = changedByName(ts, (f) => textAt(since, f), now);
  const names = [...byName.keys()];
  if (!names.length) return { names, named: [], common: [], viaCallers: [], callers: { by: new Map(), hubs: [] }, started: new Map() };
  const graph = new ImportGraph(tree);
  const tests = suiteFiles(tree);
  const { picked, common } = pickNamed(tests, byName, textOf, graph);
  const named = picked.size ? relatedTests(graph, [...picked].sort(), ts) : [];
  const read = (f: string) => (ts.includes(f) ? now(f) : textOf(f));
  const { tests: via, callers } = callerTests(byName, graph, tests, read);
  return { names, named, common, viaCallers: relatedTests(graph, via.filter((t) => !named.includes(t)), ts), callers, started: startedWith(byName, graph, read) };
}

/** The test files naming an exported caller of a changed function (callersOf), a caller more than TOO_COMMON_TESTS name left out (advance: half the suite plays through it). */
function callerTests(byName: ReadonlyMap<string, readonly string[]>, graph: ImportGraph, tests: readonly string[], textOf: (file: string) => string): { readonly tests: readonly string[]; readonly callers: ReturnType<typeof callersOf> } {
  const callers = callersOf(byName, graph, textOf);
  const via = new Set([...callers.names.keys()].map((n) => namingTests(tests, [n], textOf)).filter((t) => t.length <= TOO_COMMON_TESTS).flat());
  return { tests: [...via].sort(), callers };
}

export interface NamedTests {
  readonly names: readonly string[];
  readonly named: readonly string[];
  readonly common: readonly { readonly name: string; readonly files: number }[];
  readonly viaCallers: readonly string[];
  readonly callers: Pick<ReturnType<typeof callersOf>, "by" | "hubs">;
  readonly started: ReturnType<typeof startedWith>;
}

/** namedTestsOf's line for its `common` names, or undefined. */
export function tooCommonLine(common: readonly { readonly name: string; readonly files: number }[]): string | undefined {
  if (!common.length) return undefined;
  return `too common: ${common.map((c) => `${c.name} (${c.files} files)`).join(", ")}: left to the test files importing it`;
}

/**
 * --related's line for each changed file that every one of `tests` reaches (round 66, the round-64-check-links-friction
 * report point 1): the whole suite reruns for it, with the chain from the first test, so a helper finds another home
 * before its commit.
 */
export function reachesAllLines(graph: ImportGraph, tests: readonly string[], files: readonly string[]): string[] {
  if (!tests.length) return [];
  const out: string[] = [];
  for (const f of files) {
    if (relatedTests(graph, tests, [f]).length < tests.length) continue;
    const chain = graph.chain(tests[0] as string, f);
    out.push(`reaches all ${tests.length}: ${f}: the whole suite reruns for it${chain ? `; chain: ${chain.join(" → ")}` : " (scanned as text)"}`);
  }
  return out;
}

/** The commands that run test files, the default suite's and the logs suite's apart. */
export function runCommands(tests: readonly string[], lead = "run"): string[] {
  const fast = tests.filter((t) => !t.startsWith("tests/slow/"));
  const slow = tests.filter((t) => t.startsWith("tests/slow/"));
  return [...(fast.length ? [`${lead}: npx vitest run ${fast.join(" ")}`] : []), ...(slow.length ? [`${fast.length ? "and " : `${lead} `}(the logs suite): npx vitest run --config vitest.logs.config.ts ${slow.join(" ")}`] : [])];
}

/** The merge base of HEAD with main in `cwd` (HEAD itself on main or without one). */
export function mainMergeBase(cwd = ROOT): string {
  const r = spawnSync("git", ["merge-base", "HEAD", "main"], { cwd, encoding: "utf8" });
  return r.status === 0 && r.stdout.trim() ? r.stdout.trim() : git(["rev-parse", "HEAD"], cwd).trim();
}

/** The paths whose change in main makes a merge of main due before premerge or snapshots:update counts: code, data, tests and the snapshots. */
export const MAIN_CODE_PATHS = ["packages", "scripts", "tests", "examples", "schemas", "data", "package.json", "package-lock.json", "tsconfig.json", "vitest.config.ts", "vitest.logs.config.ts", "vitest.shared.ts", "docs/accuracy.md"] as const;

/**
 * How far `ref` (main) is ahead of HEAD (round 64, the round-62-views-kit-checks report point 3 and the
 * round-63-gilberta-camille report point 3: a merge of main said "Already up to date" before main moved, and a
 * snapshots:update queued before main moved was run again): its commits HEAD lacks, and those of them that change
 * MAIN_CODE_PATHS (docs-only commits don't call for a merge before a run); undefined without such a ref.
 */
export function mainMoved(cwd = ROOT, ref = "main"): { readonly behind: number; readonly code: number } | undefined {
  const count = (paths: readonly string[]) => {
    const r = spawnSync("git", ["rev-list", "--count", `HEAD..${ref}`, ...(paths.length ? ["--", ...paths] : [])], { cwd, encoding: "utf8" });
    return r.status === 0 ? Number(r.stdout.trim()) : undefined;
  };
  const behind = count([]);
  if (behind === undefined) return undefined;
  return { behind, code: behind ? (count(MAIN_CODE_PATHS) ?? 0) : 0 };
}

/** mainMoved's line for a run's start, or undefined when no code or snapshot commit of main is missing. */
export function mainMovedLine(who: string, m: ReturnType<typeof mainMoved>, ref = "main"): string | undefined {
  if (!m?.code) return undefined;
  return `${who}: ${ref} has ${m.code} commit(s) changing code or snapshots that this branch lacks (${m.behind} in all): a merge of ${ref} is due before this run counts (git merge --no-stat ${ref}; --stop-if-main-moved stops a run here)`;
}

/** Where a run asks whether main moved (stopForMain): at its start (before the queue, or before its work), or while it waits for the lock. */
export type MainPhase = "start" | "waiting";

/** stopForMain's answer: the line to say (undefined: nothing), and whether the run stops there, why and its exit (PARTIAL, done word "partial"). */
export type MainStop = { readonly say?: string; readonly stop: false } | { readonly say?: string; readonly stop: true; readonly why: string; readonly exit: 75 };

/**
 * What premerge or snapshots:update does about main's code or snapshot commits the branch lacks (`moved`: mainMoved's
 * answer) at a phase (round 66, the round-64-lint-premerge-friction report point 5: each main held the decision inline,
 * tested only by reading). At the start the line is said, and the run stops with --stop-if-main-moved (`stop`); while
 * it waits for the lock only a run with it asks, and gives the wait up with `why` as the lock's reason. `when` follows
 * the said line (" (at queue time)").
 */
export function stopForMain(who: "premerge" | "snapshots", phase: MainPhase, moved: ReturnType<typeof mainMoved>, stop: boolean, ref = "main", when = ""): MainStop {
  const line = mainMovedLine(who, moved, ref);
  if (!line || (phase === "waiting" && !stop)) return { stop: false };
  if (phase === "waiting") return { stop: true, why: `${line.slice(`${who}: `.length)}: merge it, then ${who === "premerge" ? "run premerge again" : "queue the run again"}`, exit: 75 };
  const say = `${line}${when}`;
  return stop ? { say, stop: true, why: `${who}: stopped before any work (--stop-if-main-moved): merge ${ref}, then run it again`, exit: 75 } : { say, stop: false };
}

/** A file's text at a commit, "" where it has none. */
export function textAt(ref: string, file: string, cwd = ROOT): string {
  const r = spawnSync("git", ["show", `${ref}:${file}`], { cwd, encoding: "utf8", maxBuffer: 64 << 20 });
  return r.status === 0 ? r.stdout : "";
}

/** The test files whose closure reaches one of `changed` (name by name, or barrels whole). */
export function relatedTests(graph: ImportGraph, tests: readonly string[], changed: readonly string[], named = true, scans: ReadonlyMap<string, readonly string[]> = scansAt(graph.tree)): string[] {
  const set = new Set(changed);
  return tests.filter((t) => [...graph.closure(t, named)].some((f) => set.has(f)) || changed.some((f) => underScan(f, scans.get(t) ?? [])));
}

/**
 * The test files that read a changed non-TypeScript file by path (round 56, the round-55-combo-order report point 4: an
 * example repair broke tests/team-order.test.ts, which lists examples/, and tests/repair.test.ts, which names one example
 * file, and smoke named neither: no declaration links them). A changed file under one of FOLDERS (an example, a schema,
 * a doc) is read by a test whose own text names its base name, or that lists its folder (calls readdirSync and names
 * the folder in a path literal); a changed entry ending in "/" (`examples/`) stands for the folder's listers alone (a
 * timing rule moves every example a lister plays). `textOf` reads a test's text (the tree's, or the working tree's).
 */
export function pathReaders(graph: ImportGraph, tests: readonly string[], changed: readonly string[], textOf: (test: string) => string = (t) => graph.tree.text(t)): string[] {
  const files = changed.filter((f) => !f.endsWith(".ts") && FOLDERS.some((d) => f.startsWith(`${d}/`)));
  if (!files.length) return [];
  const folderOf = (f: string) => FOLDERS.find((d) => f.startsWith(`${d}/`)) as string;
  return tests.filter((t) => {
    const text = textOf(t);
    const lists = /\breaddirSync\b/.test(text) ? graph.folders([t]) : [];
    return files.some((f) => (!f.endsWith("/") && text.includes(posix.basename(f))) || lists.includes(folderOf(f)));
  });
}

/**
 * The test files whose text quotes one of `sources` (repository paths) whole in a string literal, per source (round
 * 72, the round-71-measure-queue report point 1: tests/lead-files.test.ts expected `"scripts/measure.ts"` among a
 * view's files, a split moved the call it found there into measure-queue.ts, and neither an import nor a name led to
 * the test, which failed only at premerge): `"scripts/measure.ts"`, `join(ROOT, "scripts/measure.ts")`, a path ending
 * a literal after a slash (`"/repo/scripts/measure.ts"`), not an import's relative specifier. A move of a source's
 * code is what such a test may pin.
 */
export function pathPinningTests(tests: readonly string[], sources: readonly string[], textOf: (test: string) => string): Map<string, string[]> {
  const out = new Map<string, string[]>(sources.map((s) => [s, []]));
  // After a quote, or a slash not of a relative specifier ("../scripts/x.ts" is an import, found by its imports).
  const res = sources.map((s) => [s, new RegExp(`(?:["'\`]|(?<!\\.)/)${s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'\`]`)] as const);
  for (const t of tests) {
    const text = textOf(t);
    for (const [s, re] of res) if (re.test(text)) (out.get(s) as string[]).push(t);
  }
  return out;
}

/**
 * The test files that replay given development logs (round 56, the round-55-typhoeus-team report point 3: a replay rule
 * that moved no verdict moved 9c6e's describing keys, and tests/replay-only.test.ts, which reads 9c6e through
 * `devFixture("9c6e")`, failed only in premerge two hours later): per full id (12 hex digits), the tests whose text
 * names it whole (a file name, a key) or quotes a prefix of it of four characters or more (`devFixture("9c6e")`,
 * `fixture("9c6e")`). Ids only, never a fixture read: a hold-out's id names no test.
 */
export function fixtureTests(tests: readonly string[], ids: readonly string[], textOf: (test: string) => string): Map<string, string[]> {
  const out = new Map<string, string[]>(ids.map((id) => [id, []]));
  for (const t of tests) {
    const text = textOf(t);
    const quoted = [...text.matchAll(/["'`]([0-9a-f]{4,12})["'`]/g)].map((m) => m[1] as string);
    for (const id of ids) if (text.includes(id) || quoted.some((q) => id.startsWith(q))) (out.get(id) as string[]).push(t);
  }
  return out;
}

/** The 12-hex-digit ids in log keys or file names (`pending/zmdlogs-9c6e….json` → `9c6e…`). */
export const logIdsOf = (keys: readonly string[]): string[] => [...new Set(keys.flatMap((k) => /([0-9a-f]{12})/.exec(posix.basename(k))?.[1] ?? []))];

/**
 * fixtureTests' lines for a summary (measure's moved logs, test-inputs --fixtures): the test files naming the logs, each
 * with the short ids it names, and the command to run them (`command`, else vitest's per suite); one line when none
 * names them.
 */
export function fixtureTestLines(byId: ReadonlyMap<string, readonly string[]>, lead: string, command?: string): string[] {
  const byTest = new Map<string, string[]>();
  for (const [id, ts] of byId) for (const t of ts) byTest.set(t, [...(byTest.get(t) ?? []), id.slice(0, 4)]);
  if (!byTest.size) return [`${lead}: no test file names ${[...byId.keys()].map((id) => id.slice(0, 4)).join(", ") || "them"}`];
  const tests = [...byTest.keys()].sort();
  return [`${lead}: ${tests.length} test file(s) name them (run them before premerge):`, ...tests.map((t) => `  ${t} (${(byTest.get(t) as string[]).join(", ")})`), ...(command !== undefined ? [`run: ${command}`] : runCommands(tests)).map((l) => `  ${l}`)];
}

/**
 * measure's lines for the development logs a run moved (any snapshot entry, a describing key too: round 56, the
 * round-55-typhoeus-team report point 3): the test files at `root` (the working tree's text) that replay them. Keys of
 * hold-outs must not be passed (measure passes MovedRecord.moved, development logs only). `dir`: the measure's folder,
 * whose tests of both suites one command runs (round 127, backlog theme 18: of two printed commands the second, the
 * logs suite's, wasn't run, and its file failed in premerge).
 */
export function movedLogTestLines(keys: readonly string[], dir: string, root = ROOT): string[] {
  const ids = logIdsOf(keys);
  if (!ids.length) return [];
  const tests = suiteFiles(treeAt("HEAD", root));
  const text = (f: string) => (existsSync(join(root, f)) ? readFileSync(join(root, f), "utf8") : "");
  return fixtureTestLines(fixtureTests(tests, ids, text), `Test files naming the ${ids.length} development log(s) this run moved (a describing key counts; test-inputs.ts --fixtures)`, `npm run smoke -- --only-named --moved-from ${dir}   (these, and those naming what the change changed)`);
}

/**
 * The pending logs' check's test files (tests/slow/logs-pending-*.test.ts): the log check of every pending and
 * hold-out log, the step of snapshots:update that takes most of its time.
 */
export const logCheckTests = (tree: Pick<Tree, "blobs">): string[] => [...tree.blobs.keys()].filter((p) => /^tests\/slow\/logs-pending[^/]*\.test\.ts$/.test(p)).sort();

/** What snapshots:update writes (scripts/snapshots.ts): a regeneration's outputs, never its inputs, so left out of its keys. */
export const SNAPSHOT_OUTPUTS = ["tests/snapshots", "docs/accuracy.md", "tests/slow/pending-costs.json"] as const;

/**
 * The log check's reach (round 60, the round-59-rule-driver report point 3: a change to packages/engine/src/planning/
 * alone paid the pending logs' step of snapshots:update, 26 minutes of queue and 410 s): the pending logs' test files'
 * input keys (their import closures name by name through the barrels, so `@efsim/engine`'s re-export of planning/
 * reaches no log check that imports none of its names; the shared inputs; the folders they read), snapshots' own
 * outputs left out, hashed together. The same at two trees: nothing a change touched is read by the log check, as
 * far as premerge's per-file reuse sees (a path built at run time from pieces is what it can't see: --fresh). A .ts
 * file of the closures enters by its code without comments (codeIds, round 68): a comment-only change reaches nothing.
 */
export function logCheckKey(tree: Tree, graph = new ImportGraph(tree)): { readonly key: string; readonly keys: readonly InputKey[] } {
  const keys = inputKeys(tree, logCheckTests(tree), graph, SNAPSHOT_OUTPUTS, scansAt(tree), codeIds(tree));
  const h = createHash("sha256").update("log check v2\n");
  for (const k of keys) h.update(`${k.file} ${k.key}\n`);
  return { key: h.digest("hex").slice(0, 32), keys };
}

/**
 * Why test files' keys differ between two trees (round 62, the round-60-test-reach report point 1: why premerge ran a
 * file again was nowhere but in the key's code): per file whose key moved its keyReasons, and every reason joined.
 * `ka` and `kb` are the keys at `base` and `now` (inputKeys, or logCheckKey's); a file at one tree only is `new test
 * file` or `test file gone`. --log-reach and --changed --why print it.
 */
export function keyReach(base: Tree, now: Tree, ka: readonly InputKey[], kb: readonly InputKey[], opts: KeyReasonOptions = {}): { readonly reasons: readonly string[]; readonly byFile: ReadonlyMap<string, readonly string[]> } {
  const before = new Map(ka.map((k) => [k.file, k]));
  const byFile = new Map<string, string[]>();
  for (const k of kb) {
    const was = before.get(k.file);
    if (was && was.key === k.key) continue;
    byFile.set(k.file, was ? keyReasons(was, k, base, now, opts) : [`new test file ${k.file}`]);
  }
  for (const k of ka) if (!kb.some((x) => x.file === k.file)) byFile.set(k.file, [`test file gone ${k.file}`]);
  return { reasons: [...new Set([...byFile.values()].flat())].sort(), byFile };
}

/**
 * --log-reach: whether the log check reads the same inputs at two trees (logCheckKey), and if not why (keyReach over
 * the pending logs' test files; the shared inputs by path); `key` is `now`'s logCheckKey, a kept run's (snapshots.ts
 * keptPending).
 */
export function logReach(base: Tree, now: Tree): { readonly same: boolean; readonly reasons: readonly string[]; readonly key: string } {
  const [a, b] = [keptLogCheckKey(base), keptLogCheckKey(now)];
  if (a.key === b.key) return { same: true, reasons: [], key: b.key };
  return { same: false, reasons: keyReach(base, now, a.keys, b.keys, { idOf: [codeIds(base), codeIds(now)] }).reasons, key: b.key };
}

/** logCheckKey of a Tree object, kept for the process (a Tree never changes): logReach's base, compared with several trees. */
const LOG_CHECK_KEYS = new WeakMap<Tree, ReturnType<typeof logCheckKey>>();
function keptLogCheckKey(tree: Tree): ReturnType<typeof logCheckKey> {
  let k = LOG_CHECK_KEYS.get(tree);
  if (!k) {
    k = logCheckKey(tree);
    LOG_CHECK_KEYS.set(tree, k);
  }
  return k;
}

/**
 * The files of snapshots' outputs the pending logs' check reads (tests/slow/pending.ts: its two Snapshot files;
 * scripts/accuracy.ts: VERIFIED, PENDING, HOLDOUT; tests/logverdicts.ts shard: the costs; the scoreboard, kept for
 * safety): tests/test-inputs.test.ts "names no other snapshot file" fails for a closure that names another.
 */
export const LOG_CHECK_READS = ["tests/snapshots/log-verdicts.json", "tests/snapshots/log-verdicts-pending.json", ["tests/snapshots/log-verdicts", "holdout.json"].join("-"), "tests/slow/pending-costs.json", "docs/accuracy.md"] as const;

/**
 * Each pending log test file's narrow key (round 60, the round-59-rule-driver report point 3: premerge ran the log
 * suite again after a planning/ change, since an example's total moved tests/snapshots/examples.json, a file of a
 * folder its key reads whole): its logCheckKey input key and the blobs of LOG_CHECK_READS. premerge reuses a pass at
 * either key (fileReuse) and keeps both.
 */
export function logCheckFileKeys(tree: Tree, graph = new ImportGraph(tree)): Map<string, string> {
  const reads = LOG_CHECK_READS.map((p) => `${p}:${tree.blobOf(p)}`).join("\n");
  return new Map(logCheckKey(tree, graph).keys.map((k) => [k.file, `logcheck:${createHash("sha256").update(`${k.key}\n${reads}`).digest("hex").slice(0, 32)}`]));
}

/**
 * --changed's lines: how many test files' keys differ, the reasons by kind (a closure file by its package or folder, a
 * new file, the rest as they are), and with `list` the files, with `why` each file's own reasons (keyReach).
 */
export function changedLines(byFile: ReadonlyMap<string, readonly string[]>, files: number, a: string, b: string, o: { readonly list?: boolean; readonly why?: boolean } = {}): string[] {
  const kinds = new Map<string, number>();
  const kindOf = (x: string) => (x.startsWith("closure ") ? `closure ${x.slice(8).split("/").slice(0, 2).join("/")}` : x.startsWith("new test file ") ? "new file" : x);
  for (const reasons of byFile.values()) for (const k of new Set(reasons.map(kindOf))) kinds.set(k, (kinds.get(k) ?? 0) + 1);
  const out = [`${[...byFile.keys()].filter((f) => !byFile.get(f)?.[0]?.startsWith("test file gone ")).length} of ${files} test files' inputs differ between ${a} and ${b}`];
  for (const [k, n] of [...kinds].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))) out.push(`  ${String(n).padStart(4)}  ${k}`);
  if (o.why) for (const [f, reasons] of [...byFile].sort((x, y) => x[0].localeCompare(y[0]))) out.push(`  ${f}: ${reasons.join(", ")}`);
  else if (o.list) for (const f of [...byFile.keys()].sort()) out.push(`  ${f}`);
  return out;
}

/** A kept snapshots:update run of the pending logs' inputs, as --log-reach names it (snapshots.ts keptPending's). */
export interface KeptPendingRun {
  readonly at: number;
  readonly worktree: string;
}

/**
 * --log-reach's lines. `kept`: the kept run of `r.key` (snapshots.ts keptPending), null where there is none, undefined
 * where not looked up (round 68, the round-66-friction-tools report point 1: the line promised a copy, and
 * snapshots:update ran the pending step, nine minutes of the lock, since no run of these inputs was kept).
 */
export function logReachLines(r: ReturnType<typeof logReach>, since: string, at: string, kept?: KeptPendingRun | null): string[] {
  const same = `log reach: none: the pending logs' check reads the same inputs at ${at} as at ${since} (tests/slow/logs-pending-*: their closures name by name, a .ts file by its code without comments, the shared inputs, the folders they read; snapshots' outputs left out)`;
  if (r.same && kept) return [`${same}: snapshots:update copies their files from the kept run of ${new Date(kept.at).toISOString().slice(0, 16)} in ${kept.worktree}, and premerge reuses a pass at their keys where one exists`];
  if (r.same && kept === null) return [`${same}: no kept run of these inputs (key ${r.key.slice(0, 12)}): snapshots:update runs the pending step (a snapshots:update at ${since} keeps one), and premerge reuses a pass at their keys where one exists`];
  if (r.same) return [`${same}: snapshots:update copies their files from a kept run of these inputs where one exists, and premerge reuses a pass at their keys`];
  return [`log reach: the change reaches the pending logs' check (${r.reasons.length} reason(s)): snapshots:update runs its pending step`, ...r.reasons.slice(0, 30).map((x) => `  ${x}`), ...(r.reasons.length > 30 ? [`  … ${r.reasons.length - 30} more`] : [])];
}

/** keyReach's and keyReasons' options. */
export interface KeyReasonOptions {
  /** Each tree's closure file ids, as the keys read them (logCheckKey's codeIds); by blob otherwise. */
  readonly idOf?: readonly [ClosureId, ClosureId];
}

/**
 * Why two keys of a file differ: the closure files whose id changed (`idOf`, the blob by default) or that joined/left,
 * the shared inputs by path, the folders, tests/snapshots' files where the keys
 * read it file by file (`snapshot <path>`), and the scanned trees (`scan <prefix>`).
 */
export function keyReasons(a: InputKey, b: InputKey, ta: Tree, tb: Tree, opts: KeyReasonOptions = {}): string[] {
  const out: string[] = [];
  const all = new Set([...a.closure, ...b.closure]);
  const [ia, ib] = opts.idOf ?? [(f: string) => ta.blobs.get(f) ?? "none", (f: string) => tb.blobs.get(f) ?? "none"];
  for (const f of all) if (ia(f) !== ib(f) || a.closure.includes(f) !== b.closure.includes(f)) out.push(`closure ${f}`);
  const shared = (t: Tree) => new Set(sharedLines(t));
  const [sa, sb] = [shared(ta), shared(tb)];
  for (const p of new Set([...sa].filter((l) => !sb.has(l)).concat([...sb].filter((l) => !sa.has(l))).map((l) => l.slice(0, l.lastIndexOf(":"))))) out.push(`shared ${p}`);
  const id = (t: Tree, d: string) => (FOLDERS.includes(d) ? folderId(t, d) : (t.folders.get(d) ?? t.blobOf(d)));
  for (const d of new Set([...a.folders, ...b.folders])) {
    if (d === SNAPSHOT_DIR && a.snapshots && b.snapshots && a.folders.includes(d) && b.folders.includes(d)) {
      for (const s of new Set([...a.snapshots, ...b.snapshots])) if (ta.blobOf(s) !== tb.blobOf(s) || a.snapshots.includes(s) !== b.snapshots.includes(s)) out.push(`snapshot ${s}`);
    } else if (id(ta, d) !== id(tb, d) || a.folders.includes(d) !== b.folders.includes(d) || (d === SNAPSHOT_DIR && (a.snapshots === undefined) !== (b.snapshots === undefined))) out.push(`folder ${d}`);
  }
  for (const p of new Set([...(a.scans ?? []), ...(b.scans ?? [])])) if (ta.blobOf(p.replace(/\/$/, "")) !== tb.blobOf(p.replace(/\/$/, "")) || (a.scans ?? []).includes(p) !== (b.scans ?? []).includes(p)) out.push(`scan ${p}`);
  const md = (t: Tree) => [...t.blobs].filter(([p]) => !p.includes("/") && p.endsWith(".md")).map(([p, x]) => `${p}:${x}`).sort().join("\n");
  if (b.folders.includes("docs") && md(ta) !== md(tb)) out.push("top-level *.md");
  return out;
}

/** The setup file every test file's closure starts with (its own closure reaches the data package). */
const SETUP = "tests/setup-shared-data.ts";

/**
 * What a premerge at a merge commit runs again (--merge): the test files whose key at the merge is unlike both its
 * parents' (each parent's premerge passed it there), and per file why, by kind: `setup` where both sides changed a
 * file of the setup file's closure (every test reads it), `both sides` where both changed a file of its own closure,
 * else `one side each` (each parent misses the other's change).
 */
export function mergeRerun(merge: string, suite?: SuiteName, cwd = ROOT): MergeRerun {
  const parents = git(["rev-list", "--parents", "-n", "1", merge], cwd).trim().split(" ").slice(1);
  if (parents.length < 2) throw new Error(`${merge} is not a merge commit (${parents.length} parent(s))`);
  return mergeRerunOf(treeAt(merge, cwd), treeAt(parents[0] as string, cwd), treeAt(parents[1] as string, cwd), suite);
}

export interface MergeRerun {
  readonly files: readonly string[];
  readonly total: number;
  readonly kinds: ReadonlyMap<string, number>;
  /** The setup file's closure files both sides changed. */
  readonly setupBoth: readonly string[];
}

/** mergeRerun on the three trees: the merge's and its two parents'. */
export function mergeRerunOf(tm: Tree, t1: Tree, t2: Tree, suite?: SuiteName): MergeRerun {
  const files = suiteFiles(tm, suite);
  const gm = new ImportGraph(tm);
  const km = inputKeys(tm, files, gm);
  const keysAt = (t: Tree) => new Map(inputKeys(t, files.filter((f) => t.blobs.has(f))).map((k) => [k.file, k]));
  const [k1, k2] = [keysAt(t1), keysAt(t2)];
  const setup = new Set(gm.closure(SETUP));
  const changedFrom = (t: Tree, k: InputKey) => k.closure.filter((f) => t.blobs.get(f) !== tm.blobs.get(f));
  const setupBoth = [...setup].filter((f) => t1.blobs.get(f) !== tm.blobs.get(f) && t2.blobs.get(f) !== tm.blobs.get(f)).sort();
  const kinds = new Map<string, number>();
  const out: string[] = [];
  for (const k of km) {
    const [a, b] = [k1.get(k.file), k2.get(k.file)];
    if ((a && a.key === k.key) || (b && b.key === k.key)) continue;
    out.push(k.file);
    let kind: string;
    if (!a || !b) kind = "new on a side";
    else {
      const [x, y] = [new Set(changedFrom(t1, k)), changedFrom(t2, k)];
      const both = y.filter((f) => x.has(f));
      kind = both.some((f) => setup.has(f)) ? "setup: both sides changed the setup file's closure" : both.length ? "both sides changed its closure" : x.size || y.length ? "one side's change each" : "shared inputs or folders";
    }
    kinds.set(kind, (kinds.get(kind) ?? 0) + 1);
  }
  return { files: out, total: files.length, kinds, setupBoth };
}

/** One merge's line (--merges): how many files run again and why, the setup closure's packages both sides changed. */
export function mergeLine(merge: string, r: MergeRerun): string {
  const pkgs = [...new Set(r.setupBoth.map((f) => f.split("/").slice(0, 2).join("/")))];
  return `${merge.slice(0, 9)}: ${r.files.length} of ${r.total} again (${[...r.kinds].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n} ${k}`).join("; ") || "none"})${pkgs.length ? `; the setup closure changed on both sides in ${pkgs.join(", ")}` : ""}`;
}

async function main(argv: readonly string[]): Promise<number> {
  const opt = (name: string) => {
    const i = argv.indexOf(`--${name}`);
    return i < 0 ? undefined : argv[i + 1];
  };
  const suite = opt("suite") as SuiteName | undefined;
  if (suite !== undefined && !(suite in SUITES)) throw new Error("--suite takes test or logs");
  if (argv.includes("--related")) {
    const files = argv.slice(argv.indexOf("--related") + 1).filter((a) => !a.startsWith("--") && a !== opt("at") && a !== opt("since") && a !== opt("suite"));
    if (!files.length) throw new Error("--related takes the changed files (paths from the repository's root)");
    const at = opt("at");
    const tree = treeAt(at ?? "HEAD");
    const graph = new ImportGraph(tree);
    const tests = suiteFiles(tree, suite);
    const related = relatedTests(graph, tests, files);
    // As `vitest related` reads them: barrels whole, no source scan (it follows imports only).
    const whole = relatedTests(graph, tests, files, false, new Map());
    // The tests that name a changed declaration (the tree's text: --at's commit, else the working tree as it is).
    const since = opt("since") ?? mainMergeBase();
    const disk = (f: string) => (existsSync(join(ROOT, f)) ? readFileSync(join(ROOT, f), "utf8") : "");
    const now = at !== undefined ? (f: string) => textAt(at, f) : disk;
    const split = namedSplit(related, files, (f) => textAt(since, f), now, at !== undefined ? (t) => tree.text(t) : disk, { tests, graph });
    // A changed example, schema or doc's readers by path (round 56): named, no import reaches them.
    const byPath = pathReaders(graph, tests, files, at !== undefined ? (t) => tree.text(t) : disk).filter((t) => !split.named.includes(t));
    const direct = [...split.named, ...byPath];
    const code = at !== undefined ? (t: string) => tree.text(t) : disk;
    const callers = callerTests(changedByName(files, (f) => textAt(since, f), now), graph, tests, (f) => (files.includes(f) ? now(f) : code(f)));
    const via = callers.tests.filter((t) => related.includes(t) && !direct.includes(t));
    const named = [...direct, ...via];
    const rest = split.rest.filter((t) => !named.includes(t));
    const onlyNamed = argv.includes("--named");
    if (argv.includes("--files-only")) {
      const list = onlyNamed ? named : [...named, ...rest];
      process.stdout.write(list.join("\n") + (list.length ? "\n" : ""));
      return 0;
    }
    const scanned = scansAt(tree);
    const scans = (t: string) => (scanned.has(t) && files.some((f) => underScan(f, scanned.get(t) ?? [])) ? " (scans it)" : "");
    const sinceLabel = since.slice(0, 9);
    const namesText = split.names.length ? `${split.names.slice(0, 12).join(", ")}${split.names.length > 12 ? `, … ${split.names.length - 12} more` : ""}` : "none";
    process.stdout.write(`${related.length} of ${tests.length} test files reach ${files.join(", ")} name by name or scan it as text (${whole.length} by imports with the barrels as whole files, as \`vitest related\` reads them)\n`);
    process.stdout.write(`named: ${split.named.length} of them name a declaration changed since ${sinceLabel} (${namesText}):\n${split.named.map((t) => `  ${t}${scans(t)}`).join("\n")}${split.named.length ? "\n" : ""}`);
    const commonLine = tooCommonLine(split.common);
    if (commonLine) process.stdout.write(`${commonLine}\n`);
    if (byPath.length) process.stdout.write(`by path: ${byPath.length} read a changed example, schema or doc by its name or list its folder (pathReaders):\n${byPath.map((t) => `  ${t}`).join("\n")}\n`);
    if (via.length) process.stdout.write(`by callers: ${via.length} name an exported caller of a changed function (${callerWords(callers.callers)}):\n${via.map((t) => `  ${t}`).join("\n")}\n`);
    if (!onlyNamed) process.stdout.write(`imports only: ${rest.length}:\n${rest.map((t) => `  ${t}${scans(t)}`).join("\n")}${rest.length ? "\n" : ""}`);
    for (const l of runCommands(named, "run the named first")) process.stdout.write(l + "\n");
    if (!onlyNamed) for (const l of runCommands(rest, named.length ? "then the rest" : "run")) process.stdout.write(l + "\n");
    if (argv.includes("--covered")) for (const l of await coveredLines(files, since, at)) process.stdout.write(l + "\n");
    for (const l of reachesAllLines(graph, tests, files)) process.stdout.write(l + "\n");
    return 0;
  }
  if (argv.includes("--chain")) {
    const [test, source] = argv.slice(argv.indexOf("--chain") + 1).filter((a) => !a.startsWith("--") && a !== opt("at"));
    if (!test || !source) throw new Error("--chain takes a test file and a source file (paths from the repository's root)");
    const chain = new ImportGraph(treeAt(opt("at") ?? "HEAD")).chain(test, source);
    process.stdout.write(chain ? `${chain.join("\n")}\n` : `unreached: ${test}'s closure doesn't reach ${source}\n`);
    return chain ? 0 : 1;
  }
  if (argv.includes("--fixtures")) {
    const names = argv.slice(argv.indexOf("--fixtures") + 1).filter((a) => !a.startsWith("--") && a !== opt("suite"));
    if (!names.length) throw new Error("--fixtures takes development logs' ids (four characters or more) or fixture paths");
    // resolveFixture refuses a hold-out unread; only development logs' ids reach the scan.
    const [{ resolveFixture }, { testsOverEveryLog }] = await Promise.all([import("@efsim/logs"), import("./snapshots.ts")]);
    const ids = logIdsOf(names.map((n) => resolveFixture(n, ROOT)));
    const tests = suiteFiles(treeAt("HEAD"), suite);
    const disk = (f: string) => (existsSync(join(ROOT, f)) ? readFileSync(join(ROOT, f), "utf8") : "");
    for (const l of fixtureTestLines(fixtureTests(tests, ids, disk), `the test files naming ${ids.map((id) => id.slice(0, 4)).join(", ")}`)) process.stdout.write(l + "\n");
    const every = testsOverEveryLog(tests.map((path) => ({ path, text: disk(path) })));
    if (every.length) process.stdout.write(`over every development log (a moved log can move them too): ${every.length}:\n${every.map((t) => `  ${t}`).join("\n")}\n${runCommands(every).map((l) => `  ${l}`).join("\n")}\n`);
    return 0;
  }
  if (argv.includes("--changed")) {
    const i = argv.indexOf("--changed");
    const [a, b] = [argv[i + 1], argv[i + 2]];
    if (!a || !b) throw new Error("--changed takes two refs");
    const [ta, tb] = [treeAt(a), treeAt(b)];
    const files = suiteFiles(tb, suite);
    const ka = inputKeys(ta, files.filter((f) => ta.blobs.has(f)));
    const kb = inputKeys(tb, files);
    const r = keyReach(ta, tb, ka, kb);
    for (const l of changedLines(r.byFile, files.length, a, b, { list: argv.includes("--list"), why: argv.includes("--why") })) process.stdout.write(l + "\n");
    return 0;
  }
  if (argv.includes("--merge")) {
    const m = opt("merge");
    if (!m) throw new Error("--merge takes a merge commit");
    const r = mergeRerun(m, suite);
    process.stdout.write(`${mergeLine(git(["rev-parse", m]).trim(), r)}\n`);
    if (argv.includes("--list")) for (const f of r.files) process.stdout.write(`  ${f}\n`);
    return 0;
  }
  if (argv.includes("--merges")) {
    const range = opt("merges");
    if (!range || !range.includes("..")) throw new Error("--merges takes <base>..<ref>");
    const merges = git(["rev-list", "--merges", "--reverse", range]).split("\n").filter(Boolean);
    process.stdout.write(`${merges.length} merge commit(s) in ${range}: the test files each premerge runs again after both parents' passes\n`);
    for (const m of merges) process.stdout.write(`  ${mergeLine(m, mergeRerun(m, suite))}\n`);
    return 0;
  }
  if (argv.includes("--log-reach")) {
    const since = opt("since") ?? mainMergeBase();
    const at = opt("at") ?? "HEAD";
    const r = logReach(treeAt(since), treeAt(at));
    // Whether snapshots:update finds a kept run of these inputs (round 68): the same lookup it makes.
    const kept = r.same ? ((await import("./snapshots.ts")).keptPending(r.key) ?? null) : undefined;
    for (const l of logReachLines(r, since.slice(0, 9), at, kept)) process.stdout.write(l + "\n");
    return 0;
  }
  if (argv.includes("--keys")) {
    const tree = treeAt(opt("at") ?? "HEAD");
    for (const k of inputKeys(tree, suiteFiles(tree, suite))) process.stdout.write(JSON.stringify({ file: k.file, key: k.key, files: k.closure.length, folders: k.folders }) + "\n");
    return 0;
  }
  process.stderr.write("usage: node scripts/test-inputs.ts --related <file…> | --changed <refA> <refB> | --merge <commit> | --merges <base>..<ref> | --log-reach | --keys (--help)\n");
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main(process.argv.slice(2)).then(
    (c) => (process.exitCode = c),
    (e: unknown) => {
      process.stderr.write(`test-inputs: ${e instanceof Error ? e.message : String(e)}\n`);
      process.exitCode = 1;
    },
  );
}
