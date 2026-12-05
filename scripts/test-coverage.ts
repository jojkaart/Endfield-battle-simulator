// Which test files run which source functions (round 50, the round-48-tools report point 2: `test-inputs --related
// --named` on round 47's combo-window commit named four files, and the six that failed premerge pinned a window shut
// by its cooldown, naming neither runActions nor the reading: whether a test depends on a rule is decided by what it
// runs, not its imports or its words).
//
// `record` runs the default suite (or the files named) with vitest.coverage.config.ts, whose setup file
// (tests/helpers/coverage-setup.ts) takes V8's precise function coverage per test file, and keeps the records under
// scratch/coverage/<commit>/ (the code fixed at queue time: a snapshot commit, as smoke's), with
// scratch/coverage/latest naming the newest. Under the test lock as a test suite; the measured cost (round 50, `npm
// run bench` on combo-windows and views, 3 runs each): CPU ×1.40, wall ×1.67 of a plain run of the same files
// (function granularity, call counts only), so a record of the default suite costs about one and a half suites: once
// per main commit that moves engine code, not per change. Round 47's combo-window commit (9766495) with a record of
// two files: `--named` names action-readings and lead-files, `--covered` combo-windows (one of the six files that
// failed its premerge) and views. `test-inputs --related <files>
// --covered` then lists the test files whose run executed a changed function of the files (the functions a diff since
// the merge base with main changed, lead-files.ts changedFunctions), from the newest record, and says its commit:
// a record of older code still names the tests that ran a function then.
//
// Usage: node scripts/test-coverage.ts record [<test file>…]   (background mode: `EFSIM-DONE test-coverage pass|fail`)
//        node scripts/test-coverage.ts covered <file:function>…  the test files the newest record has running them

import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { atCommit, removeAtCommit, snapshotCommit } from "./at-commit.ts";
import { runLockedAsync } from "./testlock.ts";
import { printHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const COVERAGE = "scratch/coverage";

/** One test file's record: the source functions its run executed, by file. */
export interface CoverageRecord {
  readonly test: string;
  readonly functions: Readonly<Record<string, readonly string[]>>;
}

/** The newest record's folder and commit (this checkout's, else the main checkout's), or null. */
export function latestRecord(roots: readonly string[] = [ROOT, mainCheckout()]): { readonly dir: string; readonly commit: string } | null {
  for (const r of roots) {
    const file = join(r, COVERAGE, "latest");
    if (!existsSync(file)) continue;
    const commit = readFileSync(file, "utf8").trim();
    const dir = join(r, COVERAGE, commit);
    if (existsSync(dir)) return { dir, commit };
  }
  return null;
}

function mainCheckout(): string {
  const m = /^(.*)\/\.claude\/worktrees\/[^/]+$/.exec(ROOT);
  return m ? (m[1] as string) : ROOT;
}

/** A record folder's records. */
export function readRecords(dir: string): CoverageRecord[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as CoverageRecord);
}

/**
 * The test files whose run executed one of `changed` (`file:function`; `file:(top level)` or a bare file: any function
 * of the file), sorted, and the changed functions no record ran.
 */
export function coveredTests(records: readonly CoverageRecord[], changed: readonly string[]): { readonly tests: string[]; readonly unrun: string[] } {
  const wanted = changed.map((c) => {
    const at = c.lastIndexOf(":");
    const [file, fn] = at > 0 && !c.slice(at + 1).includes("/") ? [c.slice(0, at), c.slice(at + 1)] : [c, ""];
    return { c, file, fn: fn === "(top level)" ? "" : fn };
  });
  const tests = new Set<string>();
  const ran = new Set<string>();
  for (const r of records) {
    for (const w of wanted) {
      const fns = r.functions[w.file];
      if (!fns) continue;
      if (w.fn === "" ? fns.length > 0 : fns.includes(w.fn)) {
        tests.add(r.test);
        ran.add(w.c);
      }
    }
  }
  return { tests: [...tests].sort(), unrun: wanted.map((w) => w.c).filter((c) => !ran.has(c)) };
}

async function record(files: readonly string[]): Promise<number> {
  const snap = snapshotCommit(ROOT);
  const commit = snap.commit.slice(0, 12);
  const cwd = join(ROOT, "scratch", "at", `coverage-${commit.slice(0, 9)}`);
  atCommit(snap.commit, cwd);
  const out = join(ROOT, COVERAGE, commit);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  process.stdout.write(`test-coverage: the code fixed at queue time (${snap.dirty ? `a snapshot ${commit.slice(0, 9)} of the working tree` : `HEAD ${commit.slice(0, 9)}`}); records into ${out}\n`);
  const reporters = process.stdout.isTTY ? [] : ["--reporter=default", "--reporter=./scripts/vitest-progress.ts"];
  const start = performance.now();
  const status = await runLockedAsync(["npx", "vitest", "run", "--config", "vitest.coverage.config.ts", ...reporters, ...files], { kind: "tests", who: "test-coverage", cwd, env: { ...process.env, EFSIM_COVERAGE_DIR: out, EFSIM_PROGRESS_DONE: "0" } });
  removeAtCommit(cwd);
  const n = readdirSync(out).filter((f) => f.endsWith(".json")).length;
  if (n) writeFileSync(join(ROOT, COVERAGE, "latest"), `${commit}\n`);
  process.stdout.write(`test-coverage: ${n} test file(s) recorded in ${((performance.now() - start) / 1000).toFixed(0)} s (the suite ${status === 0 ? "passed" : "failed: the records of the files that ran are kept"})\n`);
  return n ? 0 : 1;
}

async function main(argv: string[]): Promise<number> {
  const [cmd, ...rest] = argv;
  if (cmd === "record") return record(rest);
  if (cmd === "covered" && rest.length) {
    const latest = latestRecord();
    if (!latest) throw new Error("no coverage record: node scripts/test-coverage.ts record (background mode)");
    const r = coveredTests(readRecords(latest.dir), rest);
    process.stdout.write(`${r.tests.length} test file(s) ran ${rest.join(", ")} (the record at ${latest.commit.slice(0, 9)})${r.unrun.length ? `; no record ran ${r.unrun.join(", ")}` : ""}:\n${r.tests.map((t) => `  ${t}`).join("\n")}\n`);
    return 0;
  }
  process.stderr.write("usage: node scripts/test-coverage.ts record [<test file>…] | covered <file:function>… (--help)\n");
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  const recording = process.argv[2] === "record";
  void main(process.argv.slice(2)).then(
    (c) => {
      if (recording) process.stdout.write(`EFSIM-DONE test-coverage ${c === 0 ? "pass" : "fail"}\n`);
      process.exitCode = c;
    },
    (e: unknown) => {
      process.stderr.write(`test-coverage: ${e instanceof Error ? e.message : String(e)}\n`);
      if (recording) process.stdout.write("EFSIM-DONE test-coverage fail\n");
      process.exitCode = 1;
    },
  );
}
