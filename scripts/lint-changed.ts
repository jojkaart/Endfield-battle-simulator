// Lints only what this branch changed: the .ts / .js files that differ from the merge base with a base ref (main by
// default), committed or not, plus the untracked ones. `npm run lint` lints the whole repository (10 s idle, much
// more under load); this takes a few seconds, so run it while working, next to `npx vitest related --run <files>`,
// instead of linting a hand-picked list of files (one missed file cost a full premerge, round 1). Files the ESLint config
// ignores (scratch/, data/, reference/, …) are skipped without a warning; deleted files are left out.
//
// A file a registry test checks (REGISTRY_CHECKS: the assumption registries' sentence length, their notes) also runs
// that test, by name, in seconds (round 21, the tail-cut report point 5: a reading lengthened past 320 characters failed
// only the full suite, at premerge, since no test importing the file names it to `vitest related`). Round 22: the same
// for the tests that fake a record through tests/helpers/replay.ts fakeReplay (its users are reached by `vitest related
// buffreplay.ts` only among most of the suite, and a renamed BuffReplay member fails only the typecheck): a change to
// BuffReplay's home, the decisions view or the helper runs them and the typecheck. Round 28: the source-scan tests
// (fixture-data, assumption-readers, doc-links) the same way, for a change under the trees they scan. Round 30: a kit
// file changed prints the game buffs whose applying hits or triggers changed (scripts/kit-appliers.ts, a note). Round
// 35: a file added under a lead-files family directory runs tests/lead-files.test.ts's family check. Round 42 (the
// backlog-after-round-40 point 6: three probes read a renamed field for a round): a changed probe (scripts/probes/,
// in the typecheck and the lint since then) runs the typecheck too, and tests/script-help.test.ts's probe check.
// Round 44 (the round-42-tools report point 1 and the round-43-time-gates report point 4): a new export of
// scripts/accuracy.ts, measure.ts or identity.ts runs tests/holdout-blindness.test.ts, a line added under packages/
// that reads `.exact` runs tests/landing-value-readers.test.ts (an `adding` check: the diff's added lines), and a change
// to scripts/measure-worker.ts runs tests/answer-cache.test.ts's WORKER_BLOB check (WORKER_FILES since round 46) (each had failed only a related run
// or premerge, 20 to 36 minutes on). Round 54 (the round-52-tools report point 1): the changed project files and the
// files importing them directly are typechecked (typecheck-scratch.ts typeErrors; vitest strips types), where no check
// runs the whole `tsc`. Round 60 (the round-59-cooldowns report point 1): every test that lists a packages/ folder and
// reads it as text is a REGISTRY_CHECKS entry (stops-source, cast-event-readers, enemy-readers, stage-factor-readers,
// kit-edit, zmdlogs-move, answer-cache's importer check), and tests/test-inputs.test.ts fails for one left out. Round 60
// (the round-58-lock-and-test-tools report point 1): a pass writes
// scratch/lint-changed.json (bash-guard.ts LINT_PASS_FILE: each changed file's content hash, read before the checks),
// which the guard reads before a `git commit -- <paths>` of TypeScript files: a file changed since is refused there.
// Round 62 (the round-61-liino report point 1): a changed kit file's chooses that roll in the log check are printed
// (`efsim kit <id> --chooses`, choices.ts chooseDecisions: their outcomes' buffs are clocks of the hidden holds).
// Round 64 (the round-62-views-kit-checks report point 1): it ends with a line per failed step (`lint:changed: FAIL:
// eslint (1 error: tests/x.test.ts:155 no-regex-spaces)`) and `EFSIM-DONE lint-changed pass|fail`, so a tail says it.
// Round 64 (the round-62-guards-paperwork report point 2): each changed test file gets the source-scan registry's text
// match (test-inputs.ts unregisteredScan), a fail with the lines to change. Round 64 (the round-62-measure-reach report
// point 1): the test files naming a declaration the changed scripts and packages changed (test-inputs.ts namedTestsOf,
// what `--related <files> --named` names) run, the quickest first, within NAMED_BUDGET_S of their premerge times
// (test-times.ts); the rest are named, to run before premerge (a changed source's own test file, tests/<base>.test.ts,
// runs first and past the budget too, said so: round 68, the round-66-tests-reach report point 2; after them those
// naming an exported caller of a changed function, test-inputs.ts callersOf: round 84, the round-73-a-lint-guard
// report point 1). Round 64 (the round-62-rules-lock report point 3): a
// branch that changes code and adds no journal entry gets a note (premerge.ts missingJournal), not a failure. Round 68
// (the round-66-friction-tools report point 2: two doc-comment lines in a packages/logs module showed their cost, the
// whole logs suite in snapshots:update and premerge, only at the hand-back's `--log-reach`): right after ESLint, a
// line when the branch, its uncommitted changes included, reaches the pending logs' check (test-inputs.ts logReach
// over treeWithDisk; a .ts file by its code without comments, so a comment alone reaches nothing). Round 70 (the
// round-68-unaided report point 3): a note per test file the branch adds that another live worktree's branch adds too
// (runstate.ts sameNewTests). Round 70 (the round-69-census report points 4 and 5): an engine timing change
// (timeline/, assumptions.ts) plays the examples as a kit file does (examplesDue), and the pass record also covers a
// TypeScript file restored to the merge base's text (recordedFiles), so the guard lets a revert's commit through.
// Round 71 (the round-70-unaided-variants report point 2): a reach naming a planning/ file fails (planningReach).
// Round 72 (four round-71 reports): a vitest step whose only failures are timeouts re-runs those files alone with a
// 300 s timeout, as premerge and smoke do (vitestWithRerun), and a pass there is a pass, its `TIMEOUT (passed alone)`
// line said and its files in the pass record's `rerun`, so the commit guard takes the commit.
// Round 73 (the round-72-rules-tools report point 1: one point's failing test, waiting on a 25 min measurement, failed
// every lint:changed run, and the guard then refused an unrelated point's commit, its diff set aside by hand):
// `--paths <file|folder/>…` checks those of the changed files alone (ESLint, the registry checks, the named tests,
// the typecheck, at their working-tree text), and a pass adds their hashes to the last pass record (scopedRecord), so
// the guard takes a commit of those paths while another point's test still fails.
//
// Usage: npm run lint:changed [-- <base-ref>] [--named-budget <s>] [--paths <file|folder/>…]
//                                                  (exit code: ESLint's, else the registry tests'; 0 when nothing
//                                                  changed; the last line EFSIM-DONE lint-changed pass|fail;
//                                                  --named-budget: the named tests' seconds, 30 by default, 0 names
//                                                  them only; --paths: only those changed files, e.g. a commit's
//                                                  pathspecs, their pass added to the last record's)

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LINT_PASS_FILE, passRecord, type LintPassRecord } from "./bash-guard.ts";
import { doneLine } from "./done-line.ts";
import { FIXTURE_DATA_DIR, fixtureDataOffenders } from "./fixture-data-scan.ts";
import { kitApplierReport } from "./kit-appliers.ts";
import { missingJournal, timeoutOnlyFiles, type VitestReport } from "./premerge.ts";
import { registryChecks, type RegistryCheck } from "./registry-checks.ts";
import { sameNewTests } from "./runstate.ts";
import { callerWords, declarations, ImportGraph, logCheckTests, logReach, namedTestsOf, pathPinningTests, textAt, tooCommonLine, treeAt, treeWithDisk, unregisteredScan } from "./test-inputs.ts";
import { latestTimes, readTimes, timesFile } from "./test-times.ts";
import { RERUN_ARGS, RERUN_ENV, rerunCommand } from "./vitest-progress.ts";
import { importersOf, projectConfig, typeErrors } from "./typecheck-scratch.ts";
import { printHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function git(...args: string[]): string {
  const r = spawnSync("git", args, { cwd: ROOT, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr.trim()}`);
  return r.stdout;
}

/** The repository-relative .ts / .js files changed since the merge base with `base`, and the untracked ones. */
export function changedFiles(base: string): string[] {
  const from = git("merge-base", base, "HEAD").trim();
  const lines = [...git("diff", "--name-only", "--diff-filter=d", from).split("\n"), ...git("ls-files", "--others", "--exclude-standard").split("\n")];
  return [...new Set(lines.map((l) => l.trim()).filter((f) => /\.(ts|js|mjs|cjs)$/.test(f) && existsSync(join(ROOT, f))))].sort();
}

/** Whether a changed file is a probe (round 42, the backlog-after-round-40 point 6: its types are checked with the rest's, tsconfig.json's include). */
export const isProbe = (f: string) => f.startsWith("scripts/probes/") && f.endsWith(".ts");

/** Every file changed since the merge base with `base` (any kind), and the untracked ones. */
function changedAny(base: string): string[] {
  const from = git("merge-base", base, "HEAD").trim();
  return [...git("diff", "--name-only", "--diff-filter=d", from).split("\n"), ...git("ls-files", "--others", "--exclude-standard").split("\n")].map((l) => l.trim()).filter(Boolean);
}

/** The files added since the merge base with `base` (committed or not), and the untracked ones. */
function addedFiles(base: string): string[] {
  const from = git("merge-base", base, "HEAD").trim();
  return [...git("diff", "--name-only", "--diff-filter=A", from).split("\n"), ...git("ls-files", "--others", "--exclude-standard").split("\n")].map((l) => l.trim()).filter(Boolean);
}

/** The lines a file's diff since the merge base with `base` adds (an untracked file: every line). */
function linesAdded(base: string, file: string): string[] {
  const from = git("merge-base", base, "HEAD").trim();
  if (git("ls-files", "--others", "--exclude-standard", "--", file).trim()) return existsSync(join(ROOT, file)) ? readFileSync(join(ROOT, file), "utf8").split("\n") : [];
  return git("diff", "--unified=0", from, "--", file)
    .split("\n")
    .filter((l) => l.startsWith("+") && !l.startsWith("+++"))
    .map((l) => l.slice(1));
}

/** The changed kit files' ids (an operator's or an equipment kit's: the file's name). */
export function changedKitIds(changed: readonly string[]): string[] {
  return changed.filter((f) => /^packages\/data\/kits\/(operators|equipment)\/[^/]+\.json$/.test(f) && existsSync(join(ROOT, f))).map((f) => f.slice(f.lastIndexOf("/") + 1, -".json".length));
}

/** The changed kits' chooses that roll in the log check (`efsim kit <id> --chooses` lines with "rolls"), and how many the log decides. */
export function rollingChooses(changed: readonly string[]): string[] {
  const out: string[] = [];
  let decided = 0;
  for (const id of changedKitIds(changed)) {
    const r = spawnSync(process.execPath, [join(ROOT, "packages/cli/src/main.ts"), "kit", id, "--chooses"], { cwd: ROOT, encoding: "utf8" });
    if (r.status !== 0) {
      out.push(`lint:changed: efsim kit ${id} --chooses failed: ${(r.stderr || r.stdout).trim().split("\n")[0] ?? ""}`);
      continue;
    }
    for (const line of r.stdout.split("\n").filter((l) => l.startsWith(`${id} `))) {
      if (line.includes(": rolls in the log check")) out.push(`lint:changed: a choose that rolls: ${line}`);
      else decided++;
    }
  }
  return out.length || decided ? [...out, ...(decided ? [`lint:changed: ${decided} choose(s) of the changed kits the log decides (efsim kit <id> --chooses)`] : [])] : [];
}

/**
 * What among the changed files plays the examples (`node scripts/smoke.ts --examples`, seconds), in words, or
 * undefined: a kit file (round 54, the round-53-combo-windows report point 1), or the engine's timing rules,
 * packages/engine/src/timeline/ and assumptions.ts (round 70, the round-69-census report point 4: a teammate chain rule
 * moved two examples and a kit test, and only smoke, after a 20 min measure, said so).
 */
export function examplesDue(changed: readonly string[]): string | undefined {
  const kits = changed.some((f) => f.startsWith("packages/data/kits/") && f.endsWith(".json"));
  const engine = changed.filter((f) => (f.startsWith("packages/engine/src/timeline/") || f === "packages/engine/src/assumptions.ts") && f.endsWith(".ts"));
  const parts = [...(kits ? ["kit files"] : []), ...(engine.length ? [`the engine's timing rules (${engine.slice(0, 3).join(", ")}${engine.length > 3 ? `, … ${engine.length - 3} more` : ""})`] : [])];
  return parts.length ? parts.join(" and ") : undefined;
}

/**
 * The files lint:changed's pass record covers (bash-guard.ts LINT_PASS_FILE): those it checks (changed since the merge
 * base) and the TypeScript files that differ from HEAD but not from the merge base (`atBase`), a file restored to the
 * base's text, which needs no check (round 70, the round-69-census report point 5: a revert's commit was refused right
 * after a pass, since no pass ever recorded it).
 */
export function recordedFiles(checked: readonly string[], fromHead: readonly string[], atBase: (file: string) => boolean): string[] {
  const own = new Set(checked);
  return [...checked, ...fromHead.filter((f) => !own.has(f) && /\.(?:ts|mts|cts)$/.test(f) && atBase(f))].sort();
}

/** A step lint:changed ran that failed: its name and what it found, for the closing lines. */
export interface FailedStep {
  readonly step: string;
  readonly detail?: string;
}

/**
 * The closing lines (round 64, the round-62-views-kit-checks report point 1: an ESLint error was line 4 of the output,
 * a dozen passing steps after it, and the tail of a fail read as a pass): a line per failed step, then the verdict,
 * `EFSIM-DONE lint-changed pass|fail` (done-line.ts doneLine), so a tail or a Monitor reads it.
 */
export function closingLines(failed: readonly FailedStep[]): string[] {
  return [...failed.map((f) => `lint:changed: FAIL: ${f.step}${f.detail ? ` (${f.detail})` : ""}`), doneLine("lint-changed", failed.length ? "fail" : "pass")];
}

/**
 * One vitest run lint:changed makes (`args`: the files and options), with a JSON report written to `report`, `env`
 * added to its environment (the re-run's RERUN_ENV).
 */
export type VitestRunner = (args: readonly string[], report: string, env?: Readonly<Record<string, string>>) => { readonly status: number; readonly report?: VitestReport };

/** A vitest step's outcome under premerge's timeout rule (vitestWithRerun). */
export interface VitestOutcome {
  readonly status: number;
  /** The files whose only failures were timeouts, which passed on the re-run alone. */
  readonly rerun: readonly string[];
  /** The files that only timed out again on the re-run alone (a hang the change made, or a load past 300 s). */
  readonly again: readonly string[];
}

/**
 * A vitest step with premerge's and smoke's timeout rule (round 72, the round-71-guard-registries report point 1, the
 * round-71-unaided-views report point 2, the round-71-rules-searches report point 3 and the
 * round-71-versions-casts-leadfiles report point 2: a named file that only timed out under load failed lint:changed,
 * and the commit guard then refused the commit, four agents of one round going in with `--no-verify`): a run whose
 * only failures are timeouts (premerge.ts timeoutOnlyFiles) re-runs those files alone with a 300 s timeout (`-t`
 * kept: `filter`), and a pass there is a pass (`rerun`), which writes the pass record the guard reads. A file that
 * times out again alone is a failure (`again`): a change that hangs times out too. The re-run's options and
 * environment are vitest-progress.ts RERUN_ARGS and RERUN_ENV, which lift a test's own timeout too (round 73, the
 * round-72-lint-guard report point 1).
 */
export function vitestWithRerun(files: readonly string[], filter: readonly string[], runner: VitestRunner, report: string, root = ROOT, say: (line: string) => void = (l) => process.stdout.write(`${l}\n`)): VitestOutcome {
  const first = runner([...files, ...filter], report);
  if (first.status === 0) return { status: 0, rerun: [], again: [] };
  const rel = (f: string) => (isAbsolute(f) ? relative(root, f) : f);
  const timedOut = first.report ? timeoutOnlyFiles(first.report) : null;
  if (!timedOut) return { status: first.status, rerun: [], again: [] };
  const names = timedOut.map(rel);
  say(`lint:changed: only timeouts failed (${names.join(", ")}); re-running those files alone with a 300 s timeout (premerge's rule)`);
  const logs = names.some((f) => f.startsWith("tests/slow/")) ? ["--config", "vitest.logs.config.ts"] : [];
  const second = runner([...logs, ...RERUN_ARGS, ...names, ...filter], report, RERUN_ENV);
  if (second.status === 0) return { status: 0, rerun: names, again: [] };
  const still = second.report ? timeoutOnlyFiles(second.report) : null;
  return { status: second.status, rerun: [], again: still ? still.map(rel) : [] };
}

/** The line for files that only timed out under load and passed alone (vitestWithRerun's `rerun`), or undefined. */
export function rerunLine(rerun: readonly string[]): string | undefined {
  return rerun.length ? `lint:changed: TIMEOUT (passed alone): ${rerun.join(", ")}: only timeouts failed, and the re-run alone with a 300 s timeout passed; counted as a pass` : undefined;
}

/** The FAIL detail of a step whose files timed out again alone (vitestWithRerun's `again`), or undefined. */
export function againDetail(again: readonly string[]): string | undefined {
  return again.length ? `${again.join(", ")} timed out again alone with a 300 s timeout: a hang the change made, or a load past it (${rerunCommand(again)})` : undefined;
}

/** The runner lint:changed uses: `npx vitest run` with the default reporter and a JSON report, its output inherited. */
function npxVitest(args: readonly string[], report: string, env?: Readonly<Record<string, string>>): { readonly status: number; readonly report?: VitestReport } {
  rmSync(report, { force: true });
  const r = spawnSync("npx", ["vitest", "run", "--reporter=default", "--reporter=json", `--outputFile.json=${report}`, ...args], { cwd: ROOT, stdio: "inherit", ...(env ? { env: { ...process.env, ...env } } : {}) });
  let parsed: VitestReport | undefined;
  try {
    parsed = existsSync(report) ? (JSON.parse(readFileSync(report, "utf8")) as VitestReport) : undefined;
  } catch {
    parsed = undefined;
  }
  return { status: r.status ?? 1, ...(parsed ? { report: parsed } : {}) };
}

/**
 * ESLint's stylish report in a few words: the error count and the first errors as `file:line rule` (files relative to
 * `root`), e.g. "1 error: tests/onesided.test.ts:155 no-regex-spaces"; undefined when it lists none.
 */
export function eslintSummary(text: string, root = ROOT): string | undefined {
  const errors: string[] = [];
  let file = "";
  for (const line of text.split("\n")) {
    if (/^\S/.test(line) && !/^✖/.test(line)) file = line.trim().startsWith(`${root}/`) ? line.trim().slice(root.length + 1) : line.trim();
    const m = /^\s+(\d+):\d+\s+error\s+.*?\s{2,}(\S+)\s*$/.exec(line);
    if (m) errors.push(`${file}:${m[1]} ${m[2]}`);
  }
  if (!errors.length) return undefined;
  return `${errors.length} error${errors.length === 1 ? "" : "s"}: ${errors.slice(0, 3).join(", ")}${errors.length > 3 ? `, … ${errors.length - 3} more` : ""}`;
}

/**
 * The line for a branch that reaches the pending logs' check (logReach's reasons since `since`), or undefined: the
 * files that reach it first, and what that costs.
 */
export function logReachLine(r: { readonly same: boolean; readonly reasons: readonly string[] }, since: string): string | undefined {
  if (r.same) return undefined;
  const shown = r.reasons.slice(0, 4).join(", ");
  return `lint:changed: this branch reaches the pending logs' check (${shown}${r.reasons.length > 4 ? `, … ${r.reasons.length - 4} more` : ""}): snapshots:update runs its pending step and premerge the logs suite (node scripts/test-inputs.ts --log-reach --since ${since.slice(0, 9)}; a comment alone reaches nothing)`;
}

/**
 * A line per file outside packages/ a log reach names (`closure tests/snapshot.ts`), with the import path from the
 * pending log test whose closure holds it (`chain`: test-inputs.ts ImportGraph.chain from a pending test), or undefined
 * where none reaches it (round 72, the round-71-guard-registries report point 3: a test-only flag put in
 * tests/snapshot.ts made a tooling branch reach the pending logs' check, and the reach line named the file but not
 * that a shared test helper was why).
 */
export function helperReachLines(reasons: readonly string[], chain: (file: string) => readonly string[] | undefined): string[] {
  return reasons.flatMap((r) => {
    const file = /^closure ((?:tests|scripts)\/\S+)$/.exec(r)?.[1];
    if (!file || /\.test\.ts$/.test(file)) return [];
    const path = chain(file);
    return [`lint:changed: ${file} is in the pending logs' check through ${path ? path.join(" → ") : "a pending log test's closure"}: an edit of its code there replays the pending logs (a test-only change belongs in the test file that needs it)`];
  });
}

/**
 * The changed files a branch moved code out of (round 72, the round-71-measure-queue report point 1): each of
 * `changed` (existing sources) that declared at the merge base (`before`) a top-level name one of `added` (new files)
 * declares now (`now`) and declares it no more. A split's source, whose path a test may quote (pathPinningTests).
 */
export function moveSources(added: readonly string[], changed: readonly string[], now: (file: string) => string, before: (file: string) => string): string[] {
  if (!added.length) return [];
  const addedNames = new Set(added.flatMap((f) => [...declarations(f, now(f)).keys()]));
  return changed.filter((s) => {
    if (added.includes(s)) return false;
    const was = before(s);
    if (!was) return false;
    const is = declarations(s, now(s));
    return [...declarations(s, was).keys()].some((n) => addedNames.has(n) && !is.has(n));
  });
}

/**
 * lint:changed's fixture-data step (round 72, the round-71-versions-casts-leadfiles report point 4: a refactored
 * packages/logs function broke the rule, and only the full test run said so): for a changed file under
 * FIXTURE_DATA_DIR, the scan's offenders (`offenders`: scripts/fixture-data-scan.ts fixtureDataOffenders), each a line,
 * and a failed step when there are any.
 */
export function fixtureDataStep(changed: readonly string[], offenders: () => readonly string[]): { readonly lines: readonly string[]; readonly failed?: FailedStep } {
  if (!changed.some((f) => f.startsWith(`${FIXTURE_DATA_DIR}/`) && f.endsWith(".ts"))) return { lines: [] };
  const found = offenders();
  if (!found.length) return { lines: [] };
  return {
    lines: found.map((o) => `lint:changed: fixture data: ${FIXTURE_DATA_DIR}/${o}`),
    failed: { step: `the fixture-data rule (${found.length} function${found.length === 1 ? "" : "s"})`, detail: "a packages/logs function taking the data and a fixture starts with `data = fixtureData(data, fx)`; tests/fixture-data.test.ts would fail" },
  };
}

/**
 * The planning/ files a log reach names (round 71, the round-70-unaided-variants report point 2: a logs module's
 * import of `ELEMENTS` from @efsim/engine reached planning/policy.ts through a name it only declared, and
 * tests/test-inputs.test.ts "finds no reach for a change to planning/" failed in smoke, an hour into the lock's queue):
 * the planning/ files among `reasons` (logReach's), each a FAIL of its own, since the log check never imports planning/.
 */
export function planningReach(reasons: readonly string[]): string[] {
  return reasons.map((r) => /^closure (packages\/engine\/src\/planning\/\S+)$/.exec(r)?.[1]).filter((f): f is string => f !== undefined);
}

/**
 * The vitest runs of the registry checks due (round 71: a kit file's change calls for nine, each a vitest start of a few
 * seconds): the whole-file checks (names ".") in one run, each named one in a run of its own; `files`, the changed
 * prefixes that called for the run.
 */
export function registryRuns(checks: readonly Pick<RegistryCheck, "files" | "test" | "names">[]): { readonly tests: readonly string[]; readonly names: string; readonly files: readonly string[] }[] {
  const whole = checks.filter((c) => c.names === ".");
  const runs = checks.filter((c) => c.names !== ".").map((c) => ({ tests: [c.test], names: c.names, files: c.files }));
  if (whole.length) runs.unshift({ tests: [...new Set(whole.map((c) => c.test))], names: ".", files: [...new Set(whole.flatMap((c) => c.files))] });
  return runs;
}

/** Whether a changed file is a test file tests/test-inputs.test.ts's registry check reads (tests/**\/*.test.ts). */
export const isTestFile = (f: string) => /^tests\/.*\.test\.ts$/.test(f);

/** The seconds of the named tests' recorded times lint:changed runs (round 64; `--named-budget <s>`, 0: print them only). */
export const NAMED_BUDGET_S = 30;
/** A named test file's estimate where premerge recorded no time for it. */
export const UNTIMED_S = 10;

/** Whether a changed file's declarations call for their naming tests: a script's or a package's source, not a test. */
export const namesTests = (f: string) => /^(?:scripts|packages)\/.*\.ts$/.test(f) && !/\.test\.ts$/.test(f) && !f.includes("/test/");

/**
 * Whether test file `test` is a changed source's own (round 68, the round-66-tests-reach report point 2): named after
 * its base name, `tests/<base>.test.ts` or `tests/<base>-<more>.test.ts`.
 */
export function ownTest(test: string, sources: readonly string[]): boolean {
  return sources.some((s) => {
    const base = s.slice(s.lastIndexOf("/") + 1).replace(/\.ts$/, "");
    return test === `tests/${base}.test.ts` || (test.startsWith(`tests/${base}-`) && test.endsWith(".test.ts"));
  });
}

/**
 * The named test files lint:changed runs within `budgetS` of their recorded premerge times (`times`: file → seconds,
 * UNTIMED_S where none), the quickest first; the rest with why: the logs suite's, or past the budget. A changed
 * source's own test file (ownTest over `sources`) runs beside the budget, whatever its time (`own`; round 68,
 * the round-66-tests-reach report point 2: every commit to test-inputs.ts left tests/test-inputs.test.ts, ~17 s, out).
 * Those in `via` (reached through a changed function's callers: round 84) come after the ones naming the change.
 */
export function budgetedTests(named: readonly string[], times: ReadonlyMap<string, number>, budgetS: number, sources: readonly string[] = [], via: ReadonlySet<string> = new Set()): { readonly run: readonly string[]; readonly left: readonly { readonly file: string; readonly why: string }[]; readonly own: readonly string[] } {
  const left: { file: string; why: string }[] = [];
  const run: string[] = [];
  const own: string[] = [];
  let used = 0;
  const est = (f: string) => times.get(f) ?? UNTIMED_S;
  const isOwn = (f: string) => ownTest(f, sources);
  for (const f of [...named].sort((a, b) => Number(isOwn(b)) - Number(isOwn(a)) || Number(via.has(a)) - Number(via.has(b)) || est(a) - est(b) || a.localeCompare(b))) {
    if (f.startsWith("tests/slow/")) left.push({ file: f, why: "the logs suite" });
    else if (isOwn(f)) {
      // Beside the budget: the quick named files still fill it.
      own.push(f);
      run.push(f);
    }
    else if (used + est(f) > budgetS) left.push({ file: f, why: `~${Math.round(est(f))} s, past the ${budgetS} s budget` });
    else {
      run.push(f);
      used += est(f);
    }
  }
  return { run, left, own };
}

/**
 * What becomes of the named test files (round 84, the round-73-c-records-docs-checks report point 1: "running 0" of two
 * files, both run as the changed sources' own tests, read as two left out): each part named by what happens to it, an
 * empty one left out.
 */
export function budgetWords(b: ReturnType<typeof budgetedTests>, times: ReadonlyMap<string, number>, budgetS: number): string {
  const more = b.run.length - b.own.length;
  return [
    ...(b.own.length ? [`running ${b.own.length} as the changed sources' own tests (${b.own.map((f) => `${f}, ~${Math.round(times.get(f) ?? UNTIMED_S)} s`).join("; ")})`] : []),
    ...(more ? [`${b.own.length ? `${more} more` : `running ${more}`} within the ${budgetS} s budget of their premerge times`] : []),
    ...(b.left.length ? [`${b.left.length} left for before premerge`] : []),
  ].join(", ");
}

/**
 * lint:changed's arguments: the base ref (the first other argument, main by default), `--named-budget <s>` and
 * `--paths <file|folder/>…` (every argument after it up to the next option; repository-relative, `./` dropped).
 */
export function lintArgs(argv: readonly string[], root = ROOT): { readonly base: string; readonly budgetS: number; readonly paths?: readonly string[] } {
  let base: string | undefined;
  let budgetS = NAMED_BUDGET_S;
  let paths: string[] | undefined;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] as string;
    if (a === "--named-budget") budgetS = Number(argv[++i]);
    else if (a === "--paths") {
      paths = [];
      while (i + 1 < argv.length && !(argv[i + 1] as string).startsWith("--")) {
        const p = argv[++i] as string;
        paths.push((isAbsolute(p) ? relative(root, p) : p).replace(/^\.\//, ""));
      }
    } else if (!a.startsWith("--") && base === undefined) base = a;
  }
  if (!(budgetS >= 0)) throw new Error("--named-budget takes seconds (0: name the tests only)");
  if (paths && !paths.length) throw new Error("--paths takes the files to check (a folder ending in /: the files under it)");
  return { base: base ?? "main", budgetS, ...(paths ? { paths } : {}) };
}

/** Whether a repository-relative file is one of `--paths`' (a path ending in "/" is a folder). */
export function inPaths(paths: readonly string[], file: string): boolean {
  return paths.some((p) => (p.endsWith("/") ? file.startsWith(p) : file === p));
}

/**
 * The pass record a `--paths` run writes (round 73, the round-72-rules-tools report point 1): the last record's files
 * with this run's over them, so a scoped pass doesn't drop the files an earlier pass checked (the guard compares each
 * hash with the file as it stands: an older entry of a file changed since is no pass), and the re-run files of both.
 */
export function scopedRecord(previous: Partial<LintPassRecord> | undefined, record: LintPassRecord): LintPassRecord {
  const rerun = [...new Set([...(previous?.rerun ?? []), ...(record.rerun ?? [])])];
  return { files: { ...(previous?.files ?? {}), ...record.files }, ...(rerun.length ? { rerun } : {}) };
}

/** The pass record on disk (LINT_PASS_FILE), or undefined. */
function lastRecord(): Partial<LintPassRecord> | undefined {
  try {
    return JSON.parse(readFileSync(join(ROOT, LINT_PASS_FILE), "utf8")) as Partial<LintPassRecord>;
  } catch {
    return undefined;
  }
}

async function main(argv: string[]): Promise<number> {
  const { base, budgetS, paths } = lintArgs(argv);
  // Round 73 (the round-72-rules-tools report point 1): `--paths` checks those changed files alone.
  const scope = (f: string) => !paths || inPaths(paths, f);
  // Hashed before the checks run: a file edited meanwhile no longer matches its record (round 60, the
  // round-58-lock-and-test-tools report point 1).
  const read = (f: string) => (existsSync(join(ROOT, f)) ? readFileSync(join(ROOT, f)) : undefined);
  const mergeBase = git("merge-base", base, "HEAD").trim();
  const fromHead = git("diff", "--name-only", "HEAD").split("\n").map((l) => l.trim()).filter(Boolean);
  // A file restored to the merge base's text: its blob there is its content now (one cat-file per such file).
  const atBase = (f: string) => {
    const now = read(f);
    const r = spawnSync("git", ["show", `${mergeBase}:${f}`], { cwd: ROOT, maxBuffer: 64 << 20 });
    return now !== undefined && r.status === 0 && Buffer.compare(r.stdout, now) === 0;
  };
  const allCode = changedFiles(base);
  const changedCode = allCode.filter(scope);
  if (paths) process.stdout.write(`lint:changed: --paths: ${changedCode.length} of the ${allCode.length} .ts / .js files changed since the merge base with ${base} checked (${changedCode.join(", ") || "none"}); a pass adds their hashes to ${LINT_PASS_FILE}'s\n`);
  const record = passRecord(recordedFiles(changedCode, fromHead.filter(scope), atBase), read);
  const failed: FailedStep[] = [];
  const lint = lintMain(base, changedCode);
  if (lint.status !== 0) failed.push({ step: "eslint", ...(lint.detail ? { detail: lint.detail } : {}) });
  const changed = changedAny(base).filter(scope);
  const added = addedFiles(base).filter(scope);
  // The lean core's Rust: rustfmt and clippy; its tests are among the source scans' below.
  if (changed.some((f) => f.startsWith("packages/lean/core/"))) {
    process.stdout.write("lint:changed: the lean core changed: node scripts/lean.ts lint\n");
    const r = spawnSync(process.execPath, [join(ROOT, "scripts/lean.ts"), "lint"], { cwd: ROOT, stdio: "inherit" });
    if (r.status !== 0) failed.push({ step: "node scripts/lean.ts lint", detail: "rustfmt or clippy on packages/lean/core" });
  }
  // Round 72 (the round-71-versions-casts-leadfiles report point 4): the fixture-data rule's scan, in milliseconds,
  // before the long steps (its test runs later too, with its replay check).
  const fixtureData = fixtureDataStep(changed, () => fixtureDataOffenders());
  for (const l of fixtureData.lines) process.stdout.write(`${l}\n`);
  if (fixtureData.failed) failed.push(fixtureData.failed);
  // Round 68 (the round-66-friction-tools report point 2): the pending logs' check's reach, a note at the start.
  if (changed.length) {
    const since = git("merge-base", base, "HEAD").trim();
    try {
      const now = treeWithDisk(treeAt("HEAD"));
      const reach = logReach(treeAt(since), now);
      const line = logReachLine(reach, since);
      if (line) process.stdout.write(`${line}\n`);
      if (!reach.same) {
        const graph = new ImportGraph(now);
        const tests = logCheckTests(now);
        for (const l of helperReachLines(reach.reasons, (f) => tests.map((t) => graph.chain(t, f)).find((c) => c !== undefined))) process.stdout.write(`${l}\n`);
      }
      const planning = planningReach(reach.reasons).filter(scope);
      if (planning.length) failed.push({ step: `the pending logs' check's reach names ${planning.join(", ")}`, detail: "the log check never imports planning/: a name followed to the wrong module (node scripts/test-inputs.ts --chain tests/slow/logs-pending-1.test.ts <file>); tests/test-inputs.test.ts would fail" });
    } catch (e) {
      process.stdout.write(`lint:changed: the pending logs' check's reach not read (${e instanceof Error ? e.message.split("\n")[0] : String(e)})\n`);
    }
  }
  const checks = registryChecks(changed, added, (f) => linesAdded(base, f), (f) => (existsSync(join(ROOT, f)) ? readFileSync(join(ROOT, f), "utf8") : undefined));
  let status = lint.status;
  // Round 64 (the round-62-guards-paperwork report point 2): the source-scan registry's text match on each changed test
  // file (milliseconds), where only tests/test-inputs.test.ts ran it.
  for (const f of changed.filter((x) => isTestFile(x) && existsSync(join(ROOT, x)))) {
    const why = unregisteredScan(f, readFileSync(join(ROOT, f), "utf8"));
    if (!why) continue;
    process.stdout.write(`lint:changed: ${why}\n`);
    failed.push({ step: `the source-scan registry's match on ${f}`, detail: "tests/test-inputs.test.ts would fail" });
    if (status === 0) status = 1;
  }
  // Round 30 (the round-31 Liino report point 1): a kit file's game buffs that gained or lost an applier (a note: the
  // log check reads a game buff's appliers, so a log-only correction takes a kit buff of its own).
  if (changed.some((f) => f.startsWith("packages/data/kits/") && f.endsWith(".json"))) {
    const report = kitApplierReport(base);
    process.stdout.write(report.length ? `${report.join("\n")}\n` : "lint:changed: kit files changed; no game buff's appliers did (scripts/kit-appliers.ts)\n");
    // Round 62 (the round-61-liino report point 1): a changed kit's chooses that roll in the log check (its outcomes'
    // buffs clocks of the hidden holds: 22 logs moved by a new tick choose before a word said so), from `efsim kit
    // <id> --chooses` (choices.ts chooseDecisions).
    for (const line of rollingChooses(changed)) process.stdout.write(`${line}\n`);
  }
  // Round 54 (the round-53-combo-windows report point 1): a kit trigger's window or event feeds the examples, which
  // only smoke played, an hour into the lock's queue: they play here, in seconds. Round 70 (the round-69-census report
  // point 4): an engine timing change too (examplesDue).
  const examples = examplesDue(changed);
  if (examples) {
    process.stdout.write(`lint:changed: ${examples} changed: node scripts/smoke.ts --examples (every example played, seconds)\n`);
    const r = spawnSync(process.execPath, [join(ROOT, "scripts/smoke.ts"), "--examples"], { cwd: ROOT, stdio: "inherit" });
    if (r.status !== 0) {
      failed.push({ step: "node scripts/smoke.ts --examples", detail: "an example stopped playing: npm run -s efsim -- repair examples/<file>" });
      if (status === 0) status = r.status ?? 1;
    }
  }
  const reportDir = mkdtempSync(join(tmpdir(), "efsim-lint-changed-"));
  const report = join(reportDir, "report.json");
  const reruns: string[] = [];
  const ran = new Set<string>();
  const vitest = (files: readonly string[], filter: readonly string[]) => {
    if (!filter.length) for (const f of files) ran.add(f);
    const got = vitestWithRerun(files, filter, npxVitest, report);
    reruns.push(...got.rerun);
    const line = rerunLine(got.rerun);
    if (line) process.stdout.write(`${line}\n`);
    return got;
  };
  for (const run of registryRuns(checks)) {
    const t = run.names === "." ? [] : ["-t", run.names];
    process.stdout.write(`lint:changed: ${run.files.join(", ")} changed: ${run.tests.join(" ")}${run.names === "." ? "" : ` -t "${run.names}"`}\n`);
    const r = vitest(run.tests, t);
    if (r.status !== 0) {
      failed.push({ step: `${run.tests.join(" ")}${run.names === "." ? "" : ` -t "${run.names}"`}`, detail: againDetail(r.again) ?? (run.tests.length > 1 ? "registry checks: vitest's FAIL lines above name the file" : "a registry check") });
      if (status === 0) status = r.status;
    }
  }
  // Round 64 (the round-62-measure-reach report point 1: tests/identity.test.ts pinned a changed script's labels and
  // failed only at premerge, six commits on): the test files naming a declaration the changed scripts and packages
  // changed (test-inputs.ts namedTestsOf, --related --named's), run within NAMED_BUDGET_S of their premerge times.
  const sources = changedCode.filter(namesTests);
  if (sources.length) {
    const since = git("merge-base", base, "HEAD").trim();
    const disk = (f: string) => (existsSync(join(ROOT, f)) ? readFileSync(join(ROOT, f), "utf8") : "");
    const wholeRun = new Set(checks.filter((c) => c.names === ".").map((c) => c.test));
    const { names, named, common, viaCallers, callers } = namedTestsOf(sources, since, disk, disk);
    const commonLine = tooCommonLine(common);
    if (commonLine) process.stdout.write(`lint:changed: ${commonLine}\n`);
    // Round 84 (the round-73-a-lint-guard report point 1): the tests reaching a changed function through its callers.
    const via = viaCallers.filter((t) => !wholeRun.has(t));
    const direct = named.filter((t) => !wholeRun.has(t));
    const todo = [...direct, ...via];
    if (todo.length) {
      const times = new Map(latestTimes(readTimes(timesFile()), "test", "files").map((t) => [t.name, t.s]));
      const { run, left, own } = budgetedTests(todo, times, budgetS, sources, new Set(via));
      const what = [
        ...(direct.length ? [`${direct.length} test file(s) name a declaration the changed scripts and packages changed since ${since.slice(0, 9)} (${names.slice(0, 8).join(", ")}${names.length > 8 ? `, … ${names.length - 8} more` : ""}; node scripts/test-inputs.ts --related <files> --named)`] : []),
        ...(via.length ? [`${via.length} name a changed function's caller alone (${callerWords(callers)})`] : []),
      ];
      process.stdout.write(`lint:changed: ${what.join(", ")}: ${budgetWords({ run, left, own }, times, budgetS)}\n`);
      if (left.length) process.stdout.write(`lint:changed: not run here, run before premerge: ${left.map((l) => `${l.file} (${l.why})`).join(", ")}\n`);
      if (run.length) {
        const r = vitest(run, []);
        if (r.status !== 0) {
          const again = againDetail(r.again);
          failed.push({ step: `the tests naming a changed declaration: npx vitest run ${run.join(" ")}`, ...(again ? { detail: again } : {}) });
          if (status === 0) status = r.status;
        }
      }
    }
  }
  // Round 72 (the round-71-measure-queue report point 1): a move's source (a changed file whose top-level names an
  // added file now declares) may be pinned by a test quoting its path, which no import or name leads to.
  const moved = moveSources(added.filter((f) => /^(?:scripts|packages)\/.*\.ts$/.test(f) && existsSync(join(ROOT, f))), changedCode.filter(namesTests), (f) => (existsSync(join(ROOT, f)) ? readFileSync(join(ROOT, f), "utf8") : ""), (f) => textAt(git("merge-base", base, "HEAD").trim(), f));
  if (moved.length) {
    const tests = git("ls-files", "--cached", "--others", "--exclude-standard", "--", "tests").split("\n").filter((f) => f.endsWith(".test.ts") && existsSync(join(ROOT, f)));
    const pinning = [...new Set([...pathPinningTests(tests, moved, (t) => readFileSync(join(ROOT, t), "utf8")).values()].flat())].sort();
    const [slow, todo] = [pinning.filter((t) => t.startsWith("tests/slow/")), pinning.filter((t) => !t.startsWith("tests/slow/") && !ran.has(t))];
    process.stdout.write(`lint:changed: ${moved.join(", ")} moved code into an added file: ${pinning.length} test file(s) quote ${moved.length === 1 ? "its path" : "their paths"}${todo.length ? `, running ${todo.length} not run above` : ""}${slow.length ? `; run before premerge: npx vitest run --config vitest.logs.config.ts ${slow.join(" ")}` : ""}\n`);
    if (todo.length) {
      const r = vitest(todo, []);
      if (r.status !== 0) {
        const again = againDetail(r.again);
        failed.push({ step: `the tests quoting a moved source's path: npx vitest run ${todo.join(" ")}`, ...(again ? { detail: again } : {}) });
        if (status === 0) status = r.status;
      }
    }
  }
  rmSync(reportDir, { recursive: true, force: true });
  // The typecheck once, where a check asks for it (a faked record's fields are checked at compile time only).
  if (checks.some((c) => c.typecheck) || changed.some(isProbe)) {
    process.stdout.write(`lint:changed: ${checks.some((c) => c.typecheck) ? "a faked record's home" : "a probe"} changed: npx tsc --noEmit (about 15 s)\n`);
    const r = spawnSync("npx", ["tsc", "--noEmit"], { cwd: ROOT, stdio: "inherit" });
    if (r.status !== 0) {
      failed.push({ step: "npx tsc --noEmit" });
      if (status === 0) status = r.status ?? 1;
    }
  } else {
    // Round 54 (the round-52-tools report point 1): vitest strips types, so a test file's type error passed it and
    // this check, and only premerge's typecheck found it. The changed files and the project files importing them.
    const s = typecheckChanged(changedCode);
    if (s.status !== 0) {
      failed.push({ step: "the typecheck of the changed files", ...(s.detail ? { detail: s.detail } : {}) });
      if (status === 0) status = s.status;
    }
  }
  // A step that failed without an exit status of its own (the planning/ reach, the fixture-data scan) fails the run too:
  // no pass record behind a FAIL line.
  if (status === 0 && failed.length) status = 1;
  if (status === 0) {
    mkdirSync(join(ROOT, dirname(LINT_PASS_FILE)), { recursive: true });
    const own: LintPassRecord = reruns.length ? { ...record, rerun: reruns } : record;
    writeFileSync(join(ROOT, LINT_PASS_FILE), `${JSON.stringify(paths ? scopedRecord(lastRecord(), own) : own, null, 1)}\n`);
  }
  // Round 64 (the round-62-rules-lock report point 3): premerge's journal refusal, as a note while there is time.
  const note = journalNote(changed, missingJournal);
  if (note) process.stdout.write(`${note}\n`);
  // Round 70 (the round-68-unaided report point 3, agent D's): a new test file another live worktree adds too.
  for (const l of sameNewTests(base)) process.stdout.write(`${l}\n`);
  for (const l of closingLines(failed)) process.stdout.write(`${l}\n`);
  return status;
}

/**
 * The note (not a failure) for a branch that changes code, kits or examples and adds no journal entry, which premerge
 * refuses in its first second (`missing`: premerge.ts missingJournal over the changed paths, untracked ones included).
 */
export function journalNote(changed: readonly string[], missing: (changed: readonly string[]) => boolean): string | undefined {
  return missing(changed) ? 'lint:changed: note: no journal entry yet (the branch changes code, kits or examples): npm run journal:new -- "Title", then npm run journal, before premerge, which refuses the branch without one' : undefined;
}

/** The changed files tsconfig.json's include covers (scratch/, data/, reference/ left out), repository-relative. */
export function typecheckTargets(changed: readonly string[], project: ReadonlySet<string>): string[] {
  return changed.filter((f) => /\.ts$/.test(f) && project.has(resolve(ROOT, f)));
}

/** Typechecks the changed project files and their direct importers (typecheck-scratch.ts typeErrors); its exit status and the errors' count. */
function typecheckChanged(changed: readonly string[]): { readonly status: number; readonly detail?: string } {
  const config = projectConfig(ROOT);
  const project = new Set(config.fileNames.map((f) => resolve(f)));
  const own = typecheckTargets(changed, project);
  if (!own.length) return { status: 0 };
  const importers = importersOf(own.map((f) => resolve(ROOT, f)), [...project]);
  const files = [...own.map((f) => resolve(ROOT, f)), ...importers];
  process.stdout.write(`lint:changed: typecheck of ${own.length} changed file(s) and ${importers.length} importing them\n`);
  const got = typeErrors(files, ROOT);
  if (!got.count) return { status: 0 };
  process.stdout.write(got.text);
  process.stdout.write(`lint:changed: ${got.count} type error(s) (vitest strips types: premerge's typecheck would fail)\n`);
  return { status: 1, detail: `${got.count} type error(s)` };
}

/** ESLint on the changed files (`files`, changedFiles' or `--paths`' share of them): its exit status, and its errors in a few words (eslintSummary) for the closing lines. */
function lintMain(base: string, files: readonly string[]): { readonly status: number; readonly detail?: string } {
  if (!files.length) {
    process.stdout.write(`lint:changed: no .ts / .js file changed since the merge base with ${base}\n`);
    return { status: 0 };
  }
  process.stdout.write(`lint:changed: ${files.length} file${files.length === 1 ? "" : "s"} changed since the merge base with ${base}\n`);
  const r = spawnSync("npx", ["eslint", "--no-warn-ignored", ...files], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 });
  process.stdout.write(r.stdout ?? "");
  process.stderr.write(r.stderr ?? "");
  const detail = eslintSummary(r.stdout ?? "");
  return { status: r.status ?? 1, ...(detail ? { detail } : {}) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  void main(process.argv.slice(2)).then((c) => (process.exitCode = c));
}
