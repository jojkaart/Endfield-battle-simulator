// The checks before a commit: what this branch changed (the files that differ from the merge base with a base ref, main
// by default, committed or not, and the untracked ones), in seconds to a minute, where premerge takes the lock and
// twenty. In order:
//   - ESLint on the changed .ts / .js files (its config's ignores apply), and the lean core's rustfmt and clippy;
//   - for an entry the change adds to what the lean core is handed, whether it matters in a fight (borderPlaces);
//   - the fixture-data rule's scan of a changed packages/logs module (fixture-data-scan.ts), a changed test file that
//     scans a source tree unregistered (test-inputs.ts unregisteredScan);
//   - whether the branch reaches the pending logs' check (test-inputs.ts logReach: what snapshots:update and premerge
//     will replay for it), a planning/ file in that reach a failure (planningReach);
//   - for a changed kit file, the game buffs whose appliers changed (kit-appliers.ts) and its rolling chooses
//     (rollingChooses), and for one or an engine timing rule every example played (examplesDue);
//   - the registry checks the change calls for (registry-checks.ts: tests no import leads to);
//   - the test files naming a declaration a changed script or package changed, then those naming an exported caller of
//     a changed function (test-inputs.ts namedTestsOf), the quickest first within NAMED_BUDGET_S of their premerge
//     times, a changed source's own test file beside the budget;
//   - the test files quoting the path of a file whose code an added file took (moveSources);
//   - the typecheck (vitest strips types), incremental;
//   - notes: no journal entry yet, a new test file another live worktree adds too;
//   - what is still to run before the last measure, and its commands (restLines).
//
// A test file that passed at the same inputs isn't run again (round 110, the round-84-c-rules report point 5): the key
// is premerge's (test-inputs.ts inputKeys), at the working tree, and the passes are kept in one file
// (efsim-test-file-passes.jsonl), so premerge doesn't run again what passed here, nor this what passed there. Files that only timed
// out run again alone with a 300 s timeout, premerge's rule (vitestWithRerun).
//
// It ends with a line per failed step, naming the tests that failed, and `EFSIM-DONE lint-changed pass|fail`. A pass
// writes scratch/lint-changed.json (bash-guard.ts LINT_PASS_FILE: each checked file's content hash, read before the
// checks), without which the guard refuses a commit of TypeScript.
//
// Usage: npm run lint:changed [-- <base-ref>] [--named-budget <s>] [--expect <words>]… [--paths <file|folder/>…]
//          --named-budget: the named tests' seconds, 30 by default, 0 runs none of them
//          --expect: a test or an example whose name holds the words may fail (a later commit mends it); by its error,
//          "<file>: <words of the error's first line>"; a failure of anything else still fails the run
//          --paths: only those of the changed files, e.g. a commit's pathspecs, while another change in the tree fails;
//          a pass adds them to the last record's

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { snapshotCommit } from "./at-commit.ts";
import { LINT_PASS_FILE, passRecord, type LintPassRecord } from "./bash-guard.ts";
import { doneLine } from "./done-line.ts";
import { FIXTURE_DATA_DIR, fixtureDataOffenders } from "./fixture-data-scan.ts";
import { kitApplierReport } from "./kit-appliers.ts";
import { missingJournal } from "./premerge.ts";
import { registryChecks, type RegistryCheck } from "./registry-checks.ts";
import { sameNewTests } from "./runstate.ts";
import { BOTH_SUITES, movesFights, reachesAll } from "./smoke.ts";
import { callerWords, declarations, ImportGraph, inputKeys, logCheckTests, logReach, namedTestsOf, passedBefore, passKey, pathPinningTests, readFilePasses, recordFilePasses, sameInputs, testFilePassesFile, textAt, tooCommonLine, treeAt, unregisteredScan } from "./test-inputs.ts";
import { latestTimes, readTimes, timesFile } from "./test-times.ts";
import { failingWords, readRun, RERUN_ARGS, RERUN_ENV, rerunCommand, SLOW_FILE_S, type Failing, type RunRecord } from "./vitest-progress.ts";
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
  const engine = changed.filter((f) => reachesAll(f) && f.endsWith(".ts"));
  const parts = [...(kits ? ["kit files"] : []), ...(engine.length ? [`the engine's timing rules (${engine.slice(0, 3).join(", ")}${engine.length > 3 ? `, … ${engine.length - 3} more` : ""})`] : [])];
  return parts.length ? parts.join(" and ") : undefined;
}

/** The entries of what the lean core reads, as `<type>.<name in JSON>`: the fields of its Deserialize types, and a variant that holds something. */
export function borderEntries(rust: string): string[] {
  const types = rust.matchAll(/^#\[derive\([^)]*\bDeserialize\b[^)]*\)\]\n(?:#\[.*\]\n)*(?:pub )?(?:struct|enum) (\w+)[^\n]*\{\n([\s\S]*?)^\}/gm);
  return [...types].flatMap(([, type, body]) =>
    [...(body as string).matchAll(/^ +(?:pub )?(?:([a-z]\w*): |([A-Z]\w*)(?=\(| \{))/gm)].map(([, field, variant]) => {
      const name = field ? field.replace(/_(\w)/g, (_, c: string) => c.toUpperCase()) : `${(variant as string)[0]?.toLowerCase()}${(variant as string).slice(1)}`;
      return `${type}.${name}`;
    }),
  );
}

/**
 * The places (tests/slow/lean-mutations.test.ts, EFSIM_LEAN_PLACES) of the entries that the core's sources read `now` and
 * not `then`; undefined where there is none (round 138: three entries no test showed cost a premerge).
 */
export function borderPlaces(then: readonly string[], now: readonly string[]): string | undefined {
  const known = new Set(then.flatMap(borderEntries));
  const names = new Set(now.flatMap(borderEntries).filter((entry) => !known.has(entry)).map((entry) => entry.slice(entry.indexOf(".") + 1)));
  return names.size ? `\\.(${[...names].sort().join("|")})\\b` : undefined;
}

/** Shows of each entry the lean core is handed whether it matters. */
const BORDER_TEST = "tests/slow/lean-mutations.test.ts";

const TEST_SUITE = "node scripts/premerge.ts --only test";

/** The seconds up to which restLines gives the files themselves to run, not both suites. */
const REST_BY_NAME_S = 120;

/**
 * What is still to run, each command on a line of its own. A change that moves fights can turn a test nothing names:
 * smoke, then both suites. For any other, `rest`, the test files it reaches that a run left without a pass at this code
 * (`times`: their premerge seconds). Round 132: the names stood in lines of up to 300 files in the middle of the output,
 * nobody ran them, and premerge found the failures one a run. `started`: the changed functions that so many scripts call as
 * they start (test-inputs.ts startedWith); the tests that start one are named by nothing, so the whole suite.
 */
export function restLines(fights: boolean, rest: readonly string[], times: ReadonlyMap<string, number>, started: ReadonlyMap<string, number> = new Map()): string[] {
  const early = `  ${BOTH_SUITES}   (background mode, once the behaviour is final and committed, before the last measure: one run names every failure, and premerge takes its passes)`;
  if (fights) return ["lint:changed: the change moves fights, which can turn tests that nothing here names. Still to run, in this order:", "  npm run smoke   (2 to 3 min, before a measure, a table or a search is played with it)", early];
  const isSlow = (f: string) => f.startsWith("tests/slow/");
  if (started.size) {
    const words = [...started].map(([name, scripts]) => `${name} (${scripts})`).join(", ");
    return [`lint:changed: scripts call what changed as they start: ${words}. Nothing here names a test that only starts one. Still to run:`, rest.some(isSlow) ? early : early.replace(BOTH_SUITES, TEST_SUITE)];
  }
  if (!rest.length) return [];
  const seconds = rest.reduce((sum, f) => sum + (times.get(f) ?? (isSlow(f) ? SLOW_FILE_S : UNTIMED_S)), 0);
  const [fast, slow] = [rest.filter((f) => !isSlow(f)), rest.filter(isSlow)];
  const byName = [...(fast.length ? [`  npx vitest run ${fast.join(" ")}`] : []), ...(slow.length ? [`  npx vitest run --config vitest.logs.config.ts ${slow.join(" ")}`] : [])];
  return [`lint:changed: ${rest.length} test file(s) the change reaches have no pass at this code, ~${seconds < 90 ? `${Math.round(seconds)} s` : `${Math.round(seconds / 60)} min`} in one thread:`, ...(seconds <= REST_BY_NAME_S ? byName : [early])];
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

/** One vitest run lint:changed makes (`args`: the files and options), `env` added to its environment (the re-run's RERUN_ENV). */
export type VitestRunner = (args: readonly string[], env?: Readonly<Record<string, string>>) => { readonly status: number; readonly run: RunRecord };

/** A vitest step's outcome under premerge's timeout rule (vitestWithRerun). */
export interface VitestOutcome {
  readonly status: number;
  /** The run's record; after a re-run, the re-run's with the first run's passes. */
  readonly run: RunRecord;
  /** The files whose only failures were timeouts, which passed on the re-run alone. */
  readonly rerun: readonly string[];
  /** The files that only timed out again on the re-run alone (a hang the change made, or a load past 300 s). */
  readonly again: readonly string[];
}

/**
 * Whether a failure is one some `--expect` words name: by its name, or by its file and its error, `<file>: <words>`
 * (round 127, the round-124-ultimates-in-turn report point 5). The error alone names nothing: "isn't available at
 * frame" would excuse every stopped example.
 */
export function isExpected({ what, error }: Failing, words: string): boolean {
  if (what.includes(words)) return true;
  const file = `${what.split(" > ")[0]}: `;
  const said = words.startsWith(file) ? words.slice(file.length).trim() : "";
  return said !== "" && (error ?? "").includes(said);
}

/**
 * A failed step's items (a test, a describe's hook, a file, an example) split by the `--expect` words: a failure a
 * later commit mends, said beforehand, leaves the rest of the run's checks on (round 110, the round-91-melee-hit-stops
 * report point 2: six commits went in with `--no-verify` behind six stopped examples, one of them with a new failure
 * nobody saw). The step fails (`fails`) for any item no words name, for one that is never expected (`always`: an error
 * no test caught, a run cut short), and where nothing says what failed.
 */
export function judged(failing: readonly Failing[], expect: readonly string[], always: readonly Failing[] = []): { readonly left: readonly Failing[]; readonly expected: readonly Failing[]; readonly fails: boolean } {
  const named = (item: Failing) => expect.some((words) => isExpected(item, words));
  const left = [...always, ...failing.filter((item) => !named(item))];
  return { left, expected: failing.filter(named), fails: left.length > 0 || !failing.length };
}

/** What a failed run has beside its failing items: the errors no test caught, and that it never came to its end. */
export function runErrors(run: Pick<RunRecord, "ended" | "unhandled">): Failing[] {
  return [...run.unhandled.map((error) => ({ what: "(unhandled)", error })), ...(run.ended ? [] : [{ what: "(the run stopped before its end)" }])];
}

/** The examples `smoke --examples` says stop playing (smoke.ts examplesLines), as failing items. */
export function brokenExamples(output: string): Failing[] {
  return [...output.matchAll(/^ {2}(\S+\.scenario\.json): (.*)$/gm)].map((m) => ({ what: `examples/${m[1]}`, error: m[2] as string }));
}

/** A failed step's detail: the first items that failed, and the command that runs their files alone (`ran`: every file, where an item names none). */
export function failingDetail(failing: readonly Failing[], ran: readonly string[]): string {
  const files = failing.length && failing.every((i) => !i.what.startsWith("(")) ? [...new Set(failing.map((i) => i.what.slice(0, i.what.indexOf(" > "))))] : ran;
  const shown = failing.slice(0, 5).map(failingWords).join("; ");
  return `${shown || "vitest failed and named nothing"}${failing.length > 5 ? `; … ${failing.length - 5} more` : ""}: npx vitest run ${files.join(" ")}`;
}

/**
 * A vitest step with premerge's and smoke's timeout rule (round 72, the round-71-guard-registries report point 1, the
 * round-71-unaided-views report point 2, the round-71-rules-searches report point 3 and the
 * round-71-versions-casts-leadfiles report point 2: a named file that only timed out under load failed lint:changed,
 * and the commit guard then refused the commit, four agents of one round going in with `--no-verify`): a run whose
 * only failures are timeouts (vitest-progress.ts readRun) re-runs those files alone with a 300 s timeout (`-t`
 * kept: `filter`), and a pass there is a pass (`rerun`), which writes the pass record the guard reads. A file that
 * times out again alone is a failure (`again`): a change that hangs times out too. The re-run's options and
 * environment are vitest-progress.ts RERUN_ARGS and RERUN_ENV, which lift a test's own timeout too (round 73, the
 * round-72-lint-guard report point 1).
 */
export function vitestWithRerun(files: readonly string[], filter: readonly string[], runner: VitestRunner, say: (line: string) => void = (l) => process.stdout.write(`${l}\n`)): VitestOutcome {
  const first = runner([...files, ...filter]);
  const names = first.run.timedOut;
  if (first.status === 0 || !names.length) return { ...first, rerun: [], again: [] };
  say(`lint:changed: only timeouts failed (${names.join(", ")}); re-running those files alone with a 300 s timeout (premerge's rule)`);
  const second = runner([...RERUN_ARGS, ...names, ...filter], RERUN_ENV);
  return { status: second.status, run: { ...second.run, passed: [...first.run.passed, ...second.run.passed] }, rerun: second.status === 0 ? names : [], again: second.run.timedOut };
}

/** The tree on the disk, as a commit of it would be (at-commit.ts snapshotCommit). */
const diskTree = () => treeAt(snapshotCommit(ROOT, { quiet: true }).commit);

/** The line for files that only timed out under load and passed alone (vitestWithRerun's `rerun`), or undefined. */
export function rerunLine(rerun: readonly string[]): string | undefined {
  return rerun.length ? `lint:changed: TIMEOUT (passed alone): ${rerun.join(", ")}: only timeouts failed, and the re-run alone with a 300 s timeout passed; counted as a pass` : undefined;
}

/** The FAIL detail of a step whose files timed out again alone (vitestWithRerun's `again`), or undefined. */
export function againDetail(again: readonly string[]): string | undefined {
  return again.length ? `${again.join(", ")} timed out again alone with a 300 s timeout: a hang the change made, or a load past it (${rerunCommand(again)})` : undefined;
}

/** The runner lint:changed uses: `npx vitest run` with its output inherited, the run read from its record. */
function npxVitest(args: readonly string[], env?: Readonly<Record<string, string>>): ReturnType<VitestRunner> {
  const dir = mkdtempSync(join(tmpdir(), "efsim-lint-changed-"));
  const record = join(dir, "run.jsonl");
  try {
    const r = spawnSync("npx", ["vitest", "run", "--reporter=default", "--reporter=./scripts/vitest-progress.ts", ...args], { cwd: ROOT, stdio: "inherit", env: { ...process.env, ...env, EFSIM_RUN_RECORD: record, EFSIM_PROGRESS_DONE: "0" } });
    return { status: r.status ?? 1, run: readRun(record) };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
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
 * UNTIMED_S where none), the quickest first, and the rest (`left`). A changed
 * source's own test file (ownTest over `sources`) runs beside the budget, whatever its time (`own`; round 68,
 * the round-66-tests-reach report point 2: every commit to test-inputs.ts left tests/test-inputs.test.ts, ~17 s, out).
 * Those in `via` (reached through a changed function's callers: round 84) come after the ones naming the change.
 */
export function budgetedTests(named: readonly string[], times: ReadonlyMap<string, number>, budgetS: number, sources: readonly string[] = [], via: ReadonlySet<string> = new Set()): { readonly run: readonly string[]; readonly left: readonly string[]; readonly own: readonly string[] } {
  const left: string[] = [];
  const run: string[] = [];
  const own: string[] = [];
  let used = 0;
  const est = (f: string) => times.get(f) ?? UNTIMED_S;
  const isOwn = (f: string) => ownTest(f, sources);
  for (const f of [...named].sort((a, b) => Number(isOwn(b)) - Number(isOwn(a)) || Number(via.has(a)) - Number(via.has(b)) || est(a) - est(b) || a.localeCompare(b))) {
    if (isOwn(f)) {
      // Beside the budget: the quick named files still fill it.
      own.push(f);
      run.push(f);
    }
    else if (used + est(f) > budgetS) left.push(f);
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
 * lint:changed's arguments: the base ref (the first other argument, main by default), `--named-budget <s>`,
 * `--expect <words>` (repeatable) and `--paths <file|folder/>…` (every argument after it up to the next option;
 * repository-relative, `./` dropped).
 */
export function lintArgs(argv: readonly string[], root = ROOT): { readonly base: string; readonly budgetS: number; readonly expect: readonly string[]; readonly paths?: readonly string[] } {
  const expect: string[] = [];
  let base: string | undefined;
  let budgetS = NAMED_BUDGET_S;
  let paths: string[] | undefined;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] as string;
    if (a === "--named-budget") budgetS = Number(argv[++i]);
    else if (a === "--expect") expect.push((argv[++i] ?? "").trim());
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
  if (expect.some((words) => !words || words.startsWith("--"))) throw new Error('--expect takes words of a failing test\'s or example\'s name, or "<file>: <words of its error>", one --expect each');
  return { base: base ?? "main", budgetS, expect, ...(paths ? { paths } : {}) };
}

/** Whether a repository-relative file is one of `--paths`' (a path ending in "/" is a folder). */
export function inPaths(paths: readonly string[], file: string): boolean {
  return paths.some((p) => (p.endsWith("/") ? file.startsWith(p) : file === p));
}

/**
 * Writes the pass record the guard reads (LINT_PASS_FILE), after a run without a failed step alone. A `--paths` run
 * (`scoped`; round 73, the round-72-rules-tools report point 1) puts its files over the last record's, so it doesn't
 * drop the files an earlier pass checked (the guard compares each hash with the file as it stands: an older entry of a
 * file changed since is no pass).
 */
export function keepRecord(failed: readonly FailedStep[], record: LintPassRecord, scoped: boolean, file = join(ROOT, LINT_PASS_FILE)): void {
  if (failed.length) return;
  let last: Partial<LintPassRecord> = {};
  try {
    if (scoped) last = JSON.parse(readFileSync(file, "utf8")) as Partial<LintPassRecord>;
  } catch {
    // none yet
  }
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify({ files: { ...last.files, ...record.files } } satisfies LintPassRecord, null, 1)}\n`);
}

async function main(argv: string[]): Promise<number> {
  const { base, budgetS, expect, paths } = lintArgs(argv);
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
  const fail = (step: string, detail?: string) => void failed.push({ step, ...(detail ? { detail } : {}) });
  const expected: Failing[] = [];
  const failItems = (step: string, failing: readonly Failing[], detail: (left: readonly Failing[]) => string, always?: readonly Failing[]) => {
    const j = judged(failing, expect, always);
    expected.push(...j.expected);
    if (j.fails) fail(step, detail(j.left));
  };
  const lint = lintMain(base, changedCode);
  if (lint.status !== 0) fail("eslint", lint.detail);
  const changed = changedAny(base).filter(scope);
  const added = addedFiles(base).filter(scope);
  // The lean core's Rust: rustfmt and clippy; its tests are among the source scans' below.
  if (changed.some((f) => f.startsWith("packages/lean/core/"))) {
    process.stdout.write("lint:changed: the lean core changed: node scripts/lean.ts lint\n");
    const r = spawnSync(process.execPath, [join(ROOT, "scripts/lean.ts"), "lint"], { cwd: ROOT, stdio: "inherit" });
    if (r.status !== 0) fail("node scripts/lean.ts lint", "rustfmt or clippy on packages/lean/core");
  }
  // Round 72 (the round-71-versions-casts-leadfiles report point 4): the fixture-data rule's scan, in milliseconds,
  // before the long steps (its test runs later too, with its replay check).
  const fixtureData = fixtureDataStep(changed, () => fixtureDataOffenders());
  for (const l of fixtureData.lines) process.stdout.write(`${l}\n`);
  if (fixtureData.failed) failed.push(fixtureData.failed);
  // Round 68 (the round-66-friction-tools report point 2): the pending logs' check's reach, a note at the start.
  const graph = new ImportGraph(diskTree());
  if (changed.length) {
    const reach = logReach(treeAt(mergeBase), graph.tree);
    const line = logReachLine(reach, mergeBase);
    if (line) process.stdout.write(`${line}\n`);
    if (!reach.same) {
      const tests = logCheckTests(graph.tree);
      for (const l of helperReachLines(reach.reasons, (f) => tests.map((t) => graph.chain(t, f)).find((c) => c !== undefined))) process.stdout.write(`${l}\n`);
    }
    const planning = planningReach(reach.reasons).filter(scope);
    if (planning.length) fail(`the pending logs' check's reach names ${planning.join(", ")}`, "the log check never imports planning/: a name followed to the wrong module (node scripts/test-inputs.ts --chain tests/slow/logs-pending-1.test.ts <file>); tests/test-inputs.test.ts would fail");
  }
  const checks = registryChecks(changed, added, (f) => linesAdded(base, f), (f) => (existsSync(join(ROOT, f)) ? readFileSync(join(ROOT, f), "utf8") : undefined));
  // Round 64 (the round-62-guards-paperwork report point 2): the source-scan registry's text match on each changed test
  // file (milliseconds), where only tests/test-inputs.test.ts ran it.
  for (const f of changed.filter((x) => isTestFile(x) && existsSync(join(ROOT, x)))) {
    const why = unregisteredScan(f, readFileSync(join(ROOT, f), "utf8"));
    if (!why) continue;
    process.stdout.write(`lint:changed: ${why}\n`);
    fail(`the source-scan registry's match on ${f}`, "tests/test-inputs.test.ts would fail");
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
    const r = spawnSync(process.execPath, [join(ROOT, "scripts/smoke.ts"), "--examples"], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], maxBuffer: 64 << 20 });
    process.stdout.write(r.stdout);
    if (r.status !== 0) failItems("node scripts/smoke.ts --examples", brokenExamples(r.stdout), (left) => `${left.length || "no"} example(s) named above: npm run -s efsim -- repair examples/<file>`);
  }
  const ran = new Set<string>();
  // What isn't run here: the logs suite's files, which the default config leaves out, and the named ones past the budget.
  const rest = new Set<string>();
  const passesFile = testFilePassesFile();
  const notPassed = (files: readonly string[], names = ".", passes = readFilePasses(passesFile)) => inputKeys(graph.tree, files, graph).filter((k) => !passedBefore(passes, k, names, graph.tree.text(k.file))).map((k) => k.file);
  const passes = readFilePasses(passesFile);
  // The files whose tests (`names`' alone, "." all) haven't passed at their inputs (round 110, the round-84-c-rules
  // report point 5: every point's commit ran the files naming what the branch changed since main again, one to two
  // minutes each time).
  const unpassed = (asked: readonly string[], names = "."): string[] => {
    const files = asked.filter((f) => !f.startsWith("tests/slow/"));
    for (const f of asked) if (!files.includes(f)) rest.add(f);
    const todo = notPassed(files, names, passes);
    if (names === ".") for (const f of files) if (!todo.includes(f)) ran.add(f);
    if (todo.length < files.length) process.stdout.write(`lint:changed: ${files.length - todo.length} of ${files.length} test file(s) passed at the same inputs before, not run again${todo.length ? `; left: ${todo.join(" ")}` : ""}\n`);
    return todo;
  };
  // Runs them and keeps their passes at those inputs; premerge takes them and gives its own.
  const runTests = (what: string, todo: readonly string[], names = ".") => {
    if (!todo.length) return;
    if (names === ".") for (const f of todo) ran.add(f);
    const got = vitestWithRerun(todo, names === "." ? [] : ["-t", names], npxVitest);
    const line = rerunLine(got.rerun);
    if (line) process.stdout.write(`${line}\n`);
    const ok = inputKeys(graph.tree, got.run.passed, graph);
    recordFilePasses(passesFile, sameInputs(ok, ok.length ? inputKeys(diskTree(), got.run.passed) : []).map((k) => ({ file: k.file, key: passKey(k.key, names, graph.tree.text(k.file)), at: Date.now(), worktree: `${basename(ROOT)} (lint:changed)` })));
    if (got.status !== 0) failItems(what, got.run.failing, (left) => againDetail(got.again) ?? failingDetail(left, todo), runErrors(got.run));
  };
  const rust = changed.filter((f) => /^packages\/lean\/core\/src\/.*\.rs$/.test(f));
  const places = borderPlaces(rust.map((f) => textAt(mergeBase, f)), rust.map((f) => read(f)?.toString() ?? ""));
  if (places !== undefined) {
    const names = `EFSIM_LEAN_PLACES=${places}`;
    process.stdout.write(`lint:changed: the change adds to what the lean core is handed: ${BORDER_TEST} for ${places}\n`);
    if (notPassed([BORDER_TEST], names, passes).length) {
      const { status, run } = npxVitest(["--config", "vitest.logs.config.ts", BORDER_TEST], { EFSIM_LEAN_PLACES: places });
      if (status === 0) recordFilePasses(passesFile, inputKeys(graph.tree, [BORDER_TEST], graph).map((k) => ({ file: k.file, key: passKey(k.key, names, graph.tree.text(k.file)), at: Date.now(), worktree: `${basename(ROOT)} (lint:changed)` })));
      else failItems(`${BORDER_TEST}, ${names}`, run.failing, () => "an entry that changes no fight: a small fight in tests/lean-rules.test.ts shows it, or the core doesn't need it", runErrors(run));
    }
  }
  for (const run of registryRuns(checks)) {
    const only = run.names === "." ? "" : ` -t "${run.names}"`;
    process.stdout.write(`lint:changed: ${run.files.join(", ")} changed: ${run.tests.join(" ")}${only}\n`);
    runTests(only ? `${run.tests.join(" ")}${only}` : "the registry checks", unpassed(run.tests, run.names), run.names);
  }
  // Round 64 (the round-62-measure-reach report point 1: tests/identity.test.ts pinned a changed script's labels and
  // failed only at premerge, six commits on): the test files naming a declaration the changed scripts and packages
  // changed (test-inputs.ts namedTestsOf, --related --named's), run within NAMED_BUDGET_S of their premerge times.
  const sources = changedCode.filter(namesTests);
  let onStart: ReadonlyMap<string, number> = new Map();
  if (sources.length) {
    const wholeRun = new Set(checks.filter((c) => c.names === ".").map((c) => c.test));
    const { names, named, common, viaCallers, callers, started } = namedTestsOf(sources, mergeBase, graph.tree.text, graph.tree.text, graph.tree);
    onStart = started;
    const commonLine = tooCommonLine(common);
    if (commonLine) process.stdout.write(`lint:changed: ${commonLine}\n`);
    // Round 84 (the round-73-a-lint-guard report point 1): the tests reaching a changed function through its callers.
    const via = viaCallers.filter((t) => !wholeRun.has(t));
    const direct = named.filter((t) => !wholeRun.has(t));
    if (direct.length || via.length) {
      const times = new Map(latestTimes(readTimes(timesFile()), "test", "files").map((t) => [t.name, t.s]));
      const what = [
        ...(direct.length ? [`${direct.length} test file(s) name a declaration the changed scripts and packages changed since ${mergeBase.slice(0, 9)} (${names.slice(0, 8).join(", ")}${names.length > 8 ? `, … ${names.length - 8} more` : ""}; node scripts/test-inputs.ts --related <files> --named)`] : []),
        ...(via.length ? [`${via.length} name a changed function's caller alone (${callerWords(callers)})`] : []),
      ];
      process.stdout.write(`lint:changed: ${what.join(", ")}\n`);
      const { run, left, own } = budgetedTests(unpassed([...direct, ...via]), times, budgetS, sources, new Set(via));
      if (run.length || left.length) process.stdout.write(`lint:changed: ${budgetWords({ run, left, own }, times, budgetS)}\n`);
      for (const f of left) rest.add(f);
      if (run.length) runTests("the tests naming a changed declaration", run);
    }
  }
  // Round 72 (the round-71-measure-queue report point 1): a move's source (a changed file whose top-level names an
  // added file now declares) may be pinned by a test quoting its path, which no import or name leads to.
  const moved = moveSources(added.filter((f) => /^(?:scripts|packages)\/.*\.ts$/.test(f) && existsSync(join(ROOT, f))), changedCode.filter(namesTests), (f) => (existsSync(join(ROOT, f)) ? readFileSync(join(ROOT, f), "utf8") : ""), (f) => textAt(git("merge-base", base, "HEAD").trim(), f));
  if (moved.length) {
    const tests = git("ls-files", "--cached", "--others", "--exclude-standard", "--", "tests").split("\n").filter((f) => f.endsWith(".test.ts") && existsSync(join(ROOT, f)));
    const pinning = [...new Set([...pathPinningTests(tests, moved, (t) => readFileSync(join(ROOT, t), "utf8")).values()].flat())].sort();
    const todo = unpassed(pinning.filter((t) => !ran.has(t)));
    process.stdout.write(`lint:changed: ${moved.join(", ")} moved code into an added file: ${pinning.length} test file(s) quote ${moved.length === 1 ? "its path" : "their paths"}${todo.length ? `, running ${todo.length} not run above` : ""}\n`);
    runTests("the tests quoting a moved source's path", todo);
  }
  const unrun = notPassed([...rest].filter((f) => !ran.has(f)));

  // Vitest strips types: a type error passes every test above.
  if (changedCode.some((f) => f.endsWith(".ts"))) {
    process.stdout.write("lint:changed: the typecheck (tsc --incremental: only what the edits since the last one reach)\n");
    const others = allCode.filter((f) => !scope(f));
    const detail = typecheck((f) => others.includes(f));
    if (detail) fail("the typecheck", detail);
  }
  if (expected.length) process.stdout.write(`lint:changed: ${expected.length} failing as expected (--expect), and premerge will fail on them:\n${expected.map((item) => `  ${failingWords(item)}`).join("\n")}\n`);
  for (const words of expect) if (!expected.some((item) => isExpected(item, words))) process.stdout.write(`lint:changed: --expect "${words}": nothing that ran fails so; drop it\n`);
  keepRecord(failed, record, paths !== undefined);
  // Round 64 (the round-62-rules-lock report point 3): premerge's journal refusal, as a note while there is time.
  const note = journalNote(changed, missingJournal);
  if (note) process.stdout.write(`${note}\n`);
  // Round 70 (the round-68-unaided report point 3, agent D's): a new test file another live worktree adds too.
  for (const l of sameNewTests(base)) process.stdout.write(`${l}\n`);
  const suiteTimes = (suite: "test" | "logs") => latestTimes(readTimes(timesFile()), suite, "files").map((t) => [t.name, t.s] as const);
  for (const l of restLines(changed.some(movesFights), unrun, new Map([...suiteTimes("test"), ...suiteTimes("logs")]), onStart)) process.stdout.write(`${l}\n`);
  for (const l of closingLines(failed)) process.stdout.write(`${l}\n`);
  return failed.length ? 1 : 0;
}

/**
 * The note (not a failure) for a branch that changes code, kits or examples and adds no journal entry, which premerge
 * refuses in its first second (`missing`: premerge.ts missingJournal over the changed paths, untracked ones included).
 */
export function journalNote(changed: readonly string[], missing: (changed: readonly string[]) => boolean): string | undefined {
  return missing(changed) ? 'lint:changed: note: no journal entry yet (the branch changes code, kits or examples): npm run journal:new -- "Title", then npm run journal, before premerge, which refuses the branch without one' : undefined;
}

/** What tsc keeps between lint:changed's typechecks. */
const BUILD_INFO = "scratch/lint.tsbuildinfo";

/** tsc's errors (its plain output) in the files not left out: each error's lines whole. */
export function typeErrorsIn(output: string, leftOut: (file: string) => boolean): string[] {
  const errors = output.split(/\n(?=\S)/).map((e) => e.trimEnd()).filter(Boolean);
  return errors.filter((e) => !leftOut(/^(.+?)\(\d+,\d+\): error /.exec(e)?.[1] ?? ""));
}

/**
 * The project's typecheck (`npx tsc --noEmit`, kept incremental: some seconds after an edit no other file's types see);
 * its errors printed, in a few words, or undefined where there is none. `leftOut`: another change's files under
 * `--paths`, whose errors are printed as a note: a type of this one's may have broken them.
 */
function typecheck(leftOut: (file: string) => boolean): string | undefined {
  const r = spawnSync("npx", ["tsc", "--noEmit", "--incremental", "--tsBuildInfoFile", BUILD_INFO], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 });
  if (r.status === 0) return undefined;
  const output = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  if (!output.trim()) return `tsc ended ${r.status ?? r.signal} without a word`;
  const errors = typeErrorsIn(output, leftOut);
  const others = typeErrorsIn(output, (f) => !leftOut(f));
  if (others.length) process.stdout.write(`lint:changed: note: ${others.length} type error(s) in changed files --paths leaves out:\n${others.join("\n")}\n`);
  if (errors.length) process.stdout.write(`${errors.join("\n")}\n`);
  return errors.length ? `${errors.length} type error${errors.length === 1 ? "" : "s"}: ${errors.slice(0, 3).map((e) => e.split("\n")[0]?.slice(0, 160)).join("; ")}` : undefined;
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
