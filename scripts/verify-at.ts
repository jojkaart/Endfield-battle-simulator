// Verifies a commit instead of the working tree, so the next edits can go on while it runs: makes (or reuses) the
// commit's worktree under scratch/at/ (scripts/at-commit.ts) and runs premerge's steps there (scripts/premerge.ts
// --only, under the shared test lock, with its pass/fail table). Commit, start this in the background, keep editing.
//
// Usage: node scripts/verify-at.ts [<ref>] [--steps typecheck,lint,test,logs,journal,tools]
//   default HEAD and typecheck,lint,test. It writes scratch/runs/verify-at.json (scripts/runstate.ts) and ends with
//   `EFSIM-DONE verify-at pass|fail`. The log checks' accuracy: scripts/measure.ts --at <ref>.
//
//        node scripts/verify-at.ts <base> --test <file> [-t <name>]
//   A new test against the code before the change (friction round 7: a verdict test that passed at the base commit
//   too, found only by reading measure's per-hit list): the working tree's copy of the test file is run in <base>'s
//   worktree (restored after) and should FAIL there. Exit 0 when it fails at <base> (the test tells the change
//   apart), 1 when it passes there too, 2 when it can't run there (an import the base lacks: say so, or test through
//   what the base has). Seconds; no lock (one file).
//
//        node scripts/verify-at.ts <base> --test <file> --with-helpers [-t <name>]
//   The same, with the working tree's copies of the tests/ modules the test imports (its closure under tests/, never
//   packages/ or scripts/: testHelperClosure) put in the base's worktree too, restored after (round 72, the
//   round-71-unaided-views report point 1: a new invariant test leaning on a helper the branch adds failed to import
//   at the base, so its "fails before" meant nothing). Where it still can't run, the export or module the base lacks
//   is named ("import failed: <name> missing at the base"): that test needs code only the branch has, and the proof
//   is an `at-commit.ts <base> --run <script>` probe.
//   With or without it, a test that fails at the base is typechecked there too (the test file and the helpers put
//   there, the base's tsconfig; seconds): a property or option the base's types lack, or an export, turns the verdict
//   into "can't run there" (exit 2), naming them (round 73, the round-72-lock-queue report point 2: vitest strips types,
//   so the base's unaidedRun ignored the branch's `atPress` option and the test failed on its sanity check instead).
//
//        node scripts/verify-at.ts --snapshot [--steps …] [--files <test file,…>]
//   The working tree as it is now, at a snapshot commit (scripts/at-commit.ts snapshotCommit: tracked changes and new
//   files; the branch and index untouched) in its own worktree: a plain background `npx vitest run` reads the tree as
//   its workers reach each file, so an edit meanwhile fails a test at random (round 20, round 19's own report point
//   1). With --files only those test files run there (npx vitest run, the progress reporter; no lock), else
//   premerge's steps (the default typecheck,lint,test). Keep editing while it runs; it ends with `EFSIM-DONE
//   verify-at pass|fail`.

import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, posix, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { printHelp } from "./usage.ts";
import { atCommit, snapshotCommit, treeDataLine } from "./at-commit.ts";
import { endRun, startRun } from "./runstate.ts";
import { typeErrors } from "./typecheck-scratch.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** What a vitest run's output says of a test run at the base: it failed on an assertion, passed, or couldn't load. */
export function baseOutcome(status: number | null, output: string): "fails" | "passes" | "unrunnable" {
  if (/Failed to load|does not provide an export named|Cannot find module|SyntaxError|is not a function|No test files found|No test found/.test(output) && !/AssertionError|expected .* to /.test(output)) return "unrunnable";
  if (status === 0) return /\b0 passed\b|Tests\s+\d+ skipped\s*\(/.test(output) ? "unrunnable" : "passes";
  return "fails";
}

/** The relative modules a TypeScript file imports statically or by a literal `import("./x.ts")`, as written. */
function relativeImports(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/^\s*(?:import|export)\s(?:[^;'"]*?\sfrom\s)?\s*["'](\.{1,2}\/[^"']+)["']/gm)) out.push(m[1] as string);
  for (const m of text.matchAll(/\bimport\(\s*["'](\.{1,2}\/[^"']+)["']\s*\)/g)) out.push(m[1] as string);
  return out;
}

/**
 * The tests/ modules a test file imports, transitively through tests/ alone (repository-relative paths, sorted): its
 * helpers, not other test files, packages/ or scripts/ (the base's code is what the test is run against). `read`
 * gives a path's text, or undefined where there is no such file.
 */
export function testHelperClosure(file: string, read: (path: string) => string | undefined): string[] {
  const seen = new Set<string>();
  const todo = [file];
  while (todo.length) {
    const from = todo.pop() as string;
    const text = read(from);
    if (text === undefined) continue;
    for (const spec of relativeImports(text)) {
      const path = posix.normalize(posix.join(posix.dirname(from), spec));
      if (!path.startsWith("tests/") || path.endsWith(".test.ts") || seen.has(path) || read(path) === undefined) continue;
      seen.add(path);
      if (path.endsWith(".ts")) todo.push(path);
    }
  }
  return [...seen].sort();
}

/**
 * What the base lacks by the test's type check there (tsc's text, typecheck-scratch.ts typeErrors): the properties an
 * object literal or a member access names that don't exist on the base's types, and the exports its modules lack.
 * Vitest strips types, so an option the base's function doesn't declare is no error at run time (round 73, the
 * round-72-lock-queue report point 2: the base's unaidedRun ignored the branch's `atPress` hook, and the test "failed
 * as it should" on its sanity check, not on the assertion it is about).
 */
export function missingByTypes(text: string): string[] {
  const names = [...text.matchAll(/'([^']+)' does not exist (?:in|on) type/g), ...text.matchAll(/has no exported member(?: named)? '([^']+)'/g)].map((m) => m[1] as string);
  return [...new Set(names)];
}

/** What the base lacks, from a run that couldn't load: the exports and modules vitest named, or none. */
export function missingAtBase(output: string): string[] {
  const names = [...output.matchAll(/does not provide an export named '([^']+)'/g), ...output.matchAll(/Cannot find module '([^']+)'/g), ...output.matchAll(/Failed to load url (\S+)/g)].map((m) => m[1] as string);
  return [...new Set(names)];
}

function testAtBase(ref: string, tree: string, file: string, name: string | undefined, withHelpers: boolean): number {
  const rel = relative(ROOT, resolve(file));
  if (!existsSync(join(ROOT, rel))) throw new Error(`verify-at: no test file ${rel}`);
  const read = (p: string) => (existsSync(join(ROOT, p)) ? readFileSync(join(ROOT, p), "utf8") : undefined);
  const helpers = withHelpers ? testHelperClosure(rel, read).filter((p) => !existsSync(join(tree, p)) || readFileSync(join(tree, p), "utf8") !== read(p)) : [];
  const copied = [rel, ...helpers];
  const tracked = new Map(copied.map((p) => [p, spawnSync("git", ["cat-file", "-e", `HEAD:${p}`], { cwd: tree }).status === 0]));
  for (const p of copied) {
    mkdirSync(dirname(join(tree, p)), { recursive: true });
    copyFileSync(join(ROOT, p), join(tree, p));
  }
  if (helpers.length) process.stdout.write(`verify-at: the working tree's ${helpers.join(", ")} put in ${ref}'s copy beside the test (restored after)\n`);
  let r;
  let types = { count: 0, text: "" };
  try {
    r = spawnSync("npx", ["vitest", "run", rel, ...(name !== undefined ? ["-t", name] : [])], { cwd: tree, encoding: "utf8", maxBuffer: 64 << 20 });
    // A failure there is checked against the test's type check at the base: an option or member the base lacks fails
    // the test on whatever it breaks first (missingByTypes). Seconds.
    if (baseOutcome(r.status, `${r.stdout}\n${r.stderr}`) === "fails") types = typeErrors(copied, tree);
  } finally {
    for (const p of copied) {
      if (tracked.get(p)) spawnSync("git", ["checkout", "--", p], { cwd: tree });
      else rmSync(join(tree, p), { force: true });
    }
  }
  const output = `${r.stdout}\n${r.stderr}`;
  const lacking = missingByTypes(types.text);
  const outcome = lacking.length ? "unrunnable" : baseOutcome(r.status, output);
  const tail = output.trim().split("\n").filter((l) => l.trim()).slice(-12).join("\n");
  const what = `${rel}${name !== undefined ? ` -t "${name}"` : ""} at ${ref}${helpers.length ? " with the branch's helpers" : ""}`;
  if (lacking.length) {
    const errors = types.text.trim().split("\n").filter((l) => /error TS\d+/.test(l)).slice(0, 8).join("\n");
    process.stdout.write(`verify-at: ${what} fails, but can't run there as the branch means it (type check: ${lacking.join(", ")} missing at the base): vitest strips types, so the test failed on whatever that breaks first, not on what it asserts; test through what the base has, or prove it with a probe at the base (node scripts/at-commit.ts ${ref} --run <script>):\n${errors}\n${tail}\n`);
  } else if (outcome === "fails") process.stdout.write(`verify-at: ${what} fails, as it should: the test tells the change apart\n${withHelpers ? `${tail}\n` : ""}`);
  else if (outcome === "passes") process.stdout.write(`verify-at: ${what} PASSES: the test doesn't tell the change apart (assert what the change moves, e.g. the hits after the one it decides)\n${tail}\n`);
  else {
    const missing = missingAtBase(output);
    const words = missing.length ? `import failed: ${missing.join(", ")} missing at the base` : "an import or a test name the base lacks";
    const next = withHelpers ? `: the test needs code only the branch has; prove it with a probe at the base (node scripts/at-commit.ts ${ref} --run <script>)` : missing.length ? " (--with-helpers puts the branch's tests/ helpers there too)" : "";
    process.stdout.write(`verify-at: ${what} can't run there (${words})${next}:\n${tail}\n`);
  }
  return outcome === "fails" ? 0 : outcome === "passes" ? 1 : 2;
}

function main(argv: string[]): number {
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: { steps: { type: "string", default: "typecheck,lint,test" }, test: { type: "string" }, name: { type: "string", short: "t" }, snapshot: { type: "boolean", default: false }, files: { type: "string" }, "with-helpers": { type: "boolean", default: false } } });
  if (values["with-helpers"] && values.test === undefined) throw new Error("verify-at: --with-helpers goes with --test");
  if (values.snapshot && positionals.length) throw new Error("verify-at: --snapshot takes no ref (it is the working tree as it is now)");
  if (values.files !== undefined && !values.snapshot) throw new Error("verify-at: --files goes with --snapshot");
  const snap = values.snapshot ? snapshotCommit(ROOT) : null;
  if (snap) process.stdout.write(`verify-at: the working tree as it is now: ${snap.dirty ? `snapshot ${snap.commit.slice(0, 9)} on HEAD` : "HEAD (the tree is clean)"}\n`);
  const ref = snap ? snap.commit : (positionals[0] ?? "HEAD");
  const short = spawnSync("git", ["rev-parse", "--short=9", "--verify", `${ref}^{commit}`], { cwd: ROOT, encoding: "utf8" });
  if (short.status !== 0) throw new Error(`verify-at: no commit ${ref}`);
  const tree = join(ROOT, "scratch", "at", short.stdout.trim());
  atCommit(ref, tree);
  process.stdout.write(`verify-at: ${treeDataLine(`at ${ref}`, tree)}\n`);
  if (values.test !== undefined) return testAtBase(ref, tree, values.test, values.name, values["with-helpers"]);
  if (values.files !== undefined) {
    const files = values.files.split(",").filter(Boolean);
    startRun("verify-at", `the working tree's snapshot (${short.stdout.trim()}): ${files.join(", ")}`);
    // The progress reporter's `EFSIM-DONE vitest …` line stays out (EFSIM_PROGRESS_DONE=0): the last EFSIM-DONE line is verify-at's.
    const r = spawnSync("npx", ["vitest", "run", ...files, "--reporter=default", "--reporter=./scripts/vitest-progress.ts"], { cwd: tree, stdio: "inherit", env: { ...process.env, EFSIM_PROGRESS_DONE: "0" } });
    const ok = r.status === 0;
    endRun("verify-at", ok ? "pass" : "fail");
    process.stdout.write(`EFSIM-DONE verify-at ${ok ? "pass" : "fail"}\n`);
    return ok ? 0 : 1;
  }
  if (!existsSync(join(tree, "scripts/premerge.ts"))) throw new Error(`verify-at: ${ref} has no scripts/premerge.ts`);
  startRun("verify-at", `${ref} (${short.stdout.trim()}): ${values.steps}`);
  process.stdout.write(`verify-at: ${ref} (${short.stdout.trim()}) in ${tree}: ${values.steps}\n`);
  const r = spawnSync(process.execPath, [join(tree, "scripts/premerge.ts"), "--only", values.steps], { cwd: tree, stdio: "inherit" });
  const ok = r.status === 0;
  endRun("verify-at", ok ? "pass" : "fail");
  process.stdout.write(`EFSIM-DONE verify-at ${ok ? "pass" : "fail"}\n`);
  return ok ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = printHelp(process.argv.slice(2), import.meta.url) ? 0 : main(process.argv.slice(2));
