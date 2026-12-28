// The tests that play whole fights, in two to three minutes: what a timing rule, a kit or the lean core breaks far
// from its own tests, which nothing else names. It stands between a change's own tests (`npx vitest
// related`, which can't tell timing-sensitive tests: everything imports the engine) and premerge (15–20 min). Round 4,
// after a one-line Stagger change passed its tests and measure, then failed five tests far away in premerge (loop
// searches, the owner's rules check, frame-pinned kit tests), and buff-in-stop broke 20 tests in 13 files.
//
// What it runs: every kit test (tests/kit-*: buff expiries and hit frames pinned against the kit), the loop and beam
// searches (an exact repeat or a pinned total), the owner's team rules check (policy-stepping: a seed's run), the
// timeline and world-clock tests, batch 4's timing tests, the examples' snapshot (a timeline that stops playing:
// `efsim repair`), and the searches over rule lists, slots and repairs, whose tests need a fight that shows something
// (round 132: a kit's new flight took it from two of them, seen in premerge two hours later). --full adds the slow
// loop-search CLI tests (tens of seconds more); the loop searches themselves,
// in the same tests/slow/ files since round 65, run without it too. Every part runs to its end, whatever failed before
// it. The files that pass are kept at their inputs, as lint:changed's: premerge doesn't run them again, and lint:changed
// asks for a smoke after a change that moves fights (movesFights; round 127, backlog theme 18).
//
// Beside its own files it names the tests a change's engine and data code reaches that it doesn't run (round 48, the
// round-47-combo-windows report point 6: smoke passed a combo-window rule, then premerge failed six files of both
// suites that pin a window shut by its cooldown): the files changed under packages/engine/src and packages/data/src
// since the merge base with main, the test files outside smoke's that name a changed declaration (scripts/
// test-inputs.ts namedSplit: the command to run them, the logs suite's apart), and, for a timeline/ file or
// assumptions.ts, that every test file reaches them through the barrels, so the default suite and the logs suite are
// their related run (the commands, in the background, before premerge). --named runs the named files too, after its
// own, in the same queue slot. For a timeline/ file or assumptions.ts it says so at queue time too, before the wait
// (round 52, the round-51-combo-queue report point 4: the line came after 35 minutes in the queue; a new reading whose
// default keeps the old behaviour can skip smoke for premerge, which runs both suites).
//
// Round 56: the test files that read the examples by path (round-55-combo-order report point 4: tests/team-order.test.ts
// lists examples/ and permutes each team, tests/repair.test.ts names one example; premerge failed both after smoke
// passed an example repair) run too: for a changed example file, the tests naming it or listing examples/; for a
// timeline/ change, those listing examples/ (test-inputs.ts pathReaders). A file whose only failures are timeouts
// (the round-55-rule-driver report point 6: kit-liino-log at load 9.6) is re-run once, alone, with a 300 s timeout, as
// premerge does, and the last line says so. Its vitest runs share ONE ticket of the test lock (testlock.ts holdLock),
// not one each.
//
// Round 58 (the backlog-after-round-56 point 3: a replay rule that moved no verdict broke tests/replay-only.test.ts,
// 9c6e's, in premerge after smoke passed): smoke replays no log, but a measure of the same code keeps every log's
// answer (packages/logs answercache.ts). At queue time smoke reads the kept entry answers of its code and of the merge
// base with main, development logs only, and names the logs whose verdicts, decisions or view records differ, with the
// test files that replay them (test-inputs.ts fixtureTests, as measure's moved-logs section and `test-inputs.ts
// --fixtures` do); --named runs those too. With no kept answers at its code it says so and names the measure that
// keeps them (keptMovedLines). Round 60 (the round-58-splitting-and-smoke report point 2: every edit under packages/
// moves the code key, so on a branch that line was the usual answer): it then reads the newest first-parent ancestor
// whose code has kept answers (nearestKept, NEAREST_KEPT_DEPTH commits, never older than the merge base's code), its
// moved logs flagged as that older code's, with the code files changed since.
//
// Usage: npm run smoke [-- --full] [-- --named] [-- --at <ref>] [-- --examples [--assume <id>=<reading>…]]  (node scripts/smoke.ts; a short job under the test lock: scripts/testlock.ts)
//   --moved-from <measure folder>  the logs that measure moved (its moved.json, development logs only) instead of a
//               kept measure's, their test files as --named's (round 62, the round-61-liino report point 4)
//   --only-named  the named files alone (the change's and the moved logs'), without smoke's own files and the
//               examples' readers: `npm run measure -- --with-named-tests` runs smoke --only-named --moved-from <its
//               folder> in its ticket
//   --failed-out <file>  the failing test files as a JSON list (measure's EFSIM-DONE line names them)
//   --at <ref>  that commit's code instead of a snapshot of the tree (round 50: `npm run measure -- --with-smoke` runs
//               smoke at the code it measured, inside its own ticket: one queue wait for both)
//   --examples  only: every example scenario simulated at the working tree, outside the lock, in seconds: each one that
//               stops playing with its error and the test files naming it (round 54, the round-53-combo-windows report
//               point 1: a kit trigger fix broke two examples, found an hour later in smoke's queue);
//               `npm run lint:changed` runs it when a kit file changed. Totals that move are tests/examples.test.ts's
//   --assume <id>=<reading>  with --examples, repeatable: each example played at the defaults and under the readings
//               (on top of its own, as `efsim simulate --assume`); only those that stop playing under them, play only
//               under them, or whose total moves are listed, the rest counted; exit 1 when one stops (round 60, the
//               round-59-combo-windows report point 5: a kit assumption's default flip judged without editing the kit)
// Last line: `EFSIM-DONE smoke pass|fail|killed` (scripts/done-line.ts); --examples ends `EFSIM-DONE smoke-examples
// pass|fail`, a name of its own since it runs no test (round 127, the round-91-melee-hit-stops report point 1: six
// --examples read as the smoke that never ran), and has no run record.
//
// The code is fixed when it is queued (round 20, round 6's parked point 14, brought back by round 19's own report
// point 1): a snapshot commit of the working tree (scripts/at-commit.ts snapshotCommit) in its own worktree under
// scratch/at/, where the tests run when the lock comes, so edits meanwhile don't reach them. A clean tree runs at HEAD's.

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { atCommit, removeAtCommit, snapshotCommit } from "./at-commit.ts";
import { doneJob, doneLine, type Runner } from "./done-line.ts";
import { readRun, RERUN_ARGS, RERUN_ENV } from "./vitest-progress.ts";
import { fixtureTestLines, fixtureTests, ImportGraph, inputKeys, logIdsOf, mainMergeBase, namedSplit, passKey, pathReaders, recordFilePasses, relatedTests, runCommands, sameInputs, suiteFiles, testFilePassesFile, textAt, treeAt } from "./test-inputs.ts";
import { commitCodeKey, commitsBackWords, inLogKey, KEPT_ANCESTOR_DEPTH, nearestKeptCommit } from "../packages/logs/src/answercache.ts";
import { fixtureKey, keptFromCache } from "../packages/logs/src/measuredrecords.ts";
import { logFixtureFiles } from "../packages/logs/src/logs.ts";
import { recordedMs } from "./lockqueue.ts";
import { holdLock, lockHistory } from "./testlock.ts";
import { printHelp } from "./usage.ts";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));

export const SMOKE_FILES = [
  "tests/kit-",
  "tests/search-loop.test.ts",
  "tests/search.test.ts",
  "tests/policy-stepping.test.ts",
  "tests/timeline.test.ts",
  "tests/world-clock-hits.test.ts",
  "tests/batch4-timing.test.ts",
  "tests/examples.test.ts",
  "tests/repair.test.ts",
  "tests/rule-searches.test.ts",
  "tests/slot.test.ts",
  "tests/slot-run.test.ts",
] as const;
/** The rotation search's beam widths: what a search finds rests on every timing rule (round 127, the round-124-ultimates-in-turn report point 2: broken since a rule's first commit, found by the third premerge). */
const SMOKE_BEAMS = "tests/slow/search-beams.test.ts";
export const SMOKE_SLOW = ["tests/slow/search-loop-cli.test.ts", "tests/slow/search-loop-cli-sync.test.ts"] as const;
/**
 * The part of SMOKE_SLOW a plain smoke runs: every test but the CLI's own `efsim search --loop` (round 65 moved the loop
 * searches' checks from tests/search-loop.test.ts beside those CLI tests, which share their search).
 */
export const SMOKE_SLOW_PLAIN = ["-t", "^(?!.*efsim search)"] as const;

/** Whether smoke runs a test file whole (SMOKE_FILES' entries are prefixes; --full adds SMOKE_SLOW). */
export const inSmoke = (test: string, full = false) => SMOKE_FILES.some((p) => test.startsWith(p)) || test === SMOKE_BEAMS || (full && (SMOKE_SLOW as readonly string[]).includes(test));

/** The source folders whose change names related tests: the engine's and the data package's code. */
const SOURCE = ["packages/engine/src", "packages/data/src"];

/**
 * The test files outside smoke's that read the examples by path (round 56, the round-55-combo-order report point 4):
 * for changed example files, the tests naming one or listing examples/; for a timeline/ change, those listing
 * examples/ (a timing rule moves every example a lister plays). Empty when neither changed.
 */
export function exampleReadersOf(graph: ImportGraph, tests: readonly string[], examples: readonly string[], changed: readonly string[], full = false): string[] {
  const asked = [...examples, ...(changed.some((f) => f.startsWith("packages/engine/src/timeline/")) ? ["examples/"] : [])];
  return asked.length ? pathReaders(graph, tests, asked).filter((t) => !inSmoke(t, full)) : [];
}

/**
 * What smoke says beside its own files (round 48): the changed engine and data files, the tests outside smoke that
 * name a changed declaration (with the commands), and for a timeline/ file or assumptions.ts that every test file
 * reaches them (both suites the related run). Nothing when no such file changed.
 */
export function relatedLines(o: { readonly changed: readonly string[]; readonly named: readonly string[]; readonly names: readonly string[]; readonly related: { readonly test: number; readonly logs: number }; readonly suites: { readonly test: number; readonly logs: number }; readonly ran: boolean; readonly examples?: readonly string[] }): string[] {
  const readers = o.examples?.length ? [`smoke: ${o.examples.length} test file(s) outside smoke's read the examples by path (a changed example, or examples/ listed under a timeline/ change): run above`] : [];
  if (!o.changed.length) return readers;
  const out = [`smoke: engine and data files changed since the merge base with main: ${o.changed.join(", ")}`, ...readers];
  if (o.named.length) {
    out.push(`smoke: ${o.named.length} test file(s) outside smoke's name a declaration they changed (${o.names.slice(0, 8).join(", ")}${o.names.length > 8 ? ", …" : ""})${o.ran ? ": run above (--named)" : ": run them before premerge (or smoke --named)"}:`);
    if (!o.ran) out.push(...runCommands(o.named).map((l) => `  ${l}`));
  } else out.push(`smoke: no test file outside smoke's names a declaration they changed${o.names.length ? ` (${o.names.slice(0, 8).join(", ")})` : ""}`);
  const whole = wholeSuiteLine(o);
  if (whole) out.push(whole);
  return out;
}

/** Whether a changed file reaches every test file through the barrels: a timeline/ file or assumptions.ts, the engine's timing rules. */
export const reachesAll = (f: string) => f.startsWith("packages/engine/src/timeline/") || f === "packages/engine/src/assumptions.ts";

/** Whether a changed file moves whole fights, which smoke's files play: a timing rule, a kit, or the lean core and its compiler. */
export const movesFights = (f: string) => reachesAll(f) || (f.startsWith("packages/data/kits/") && f.endsWith(".json")) || f.startsWith("packages/lean/src/compiler/") || f.startsWith("packages/lean/core/src/");

/** Both suites before the last measure: under the lock, to the end whatever fails, and premerge takes the passes. */
export const BOTH_SUITES = "node scripts/premerge.ts --only test,logs";

/** The "reaches the whole suite" line, or undefined when no timeline/ file or assumptions.ts changed. */
function wholeSuiteLine(o: Pick<Parameters<typeof relatedLines>[0], "changed" | "related" | "suites">): string | undefined {
  if (!o.changed.some(reachesAll)) return undefined;
  return `smoke: a timeline/ file or assumptions.ts changed: ${o.related.test} of ${o.suites.test} default-suite and ${o.related.logs} of ${o.suites.logs} logs-suite test files reach it through the barrels, and a timing rule or a default reading can move any of them without naming it (round 47: six files pinned a combo window shut by its cooldown); once the behaviour is final and committed, before the last measure, in background mode: ${BOTH_SUITES}`;
}

/**
 * What smoke says before it queues (round 52, the round-51-combo-queue report point 4: the whole-suite line came after
 * 35 minutes in the queue): for a timeline/ or assumptions.ts change, that it can't narrow the related tests, so an
 * agent whose change keeps the old behaviour at the default reading can stop it and run both suites. Nothing for any
 * other change.
 */
export function queueLines(o: Pick<Parameters<typeof relatedLines>[0], "changed" | "related" | "suites">): string[] {
  const whole = wholeSuiteLine(o);
  if (!whole) return [];
  return [whole.replace(/^smoke: /, "smoke (at queue time): "), "smoke (at queue time): smoke can't narrow this change; a new reading whose default keeps the old behaviour can skip smoke: stop this run and start that one"];
}

/** relatedLines' facts at the snapshot `commit`: the source files changed since main's merge base, and the tests they reach. */
export function relatedFacts(commit: string, full: boolean, base = mainMergeBase()): Omit<Parameters<typeof relatedLines>[0], "ran"> {
  const diff = spawnSync("git", ["diff", "--name-only", base, commit, "--", ...SOURCE, "examples"], { cwd: ROOT, encoding: "utf8" });
  const all = (diff.stdout ?? "").split("\n").filter(Boolean);
  const changed = all.filter((f) => f.endsWith(".ts") && SOURCE.some((s) => f.startsWith(`${s}/`)));
  const examples = all.filter((f) => f.startsWith("examples/"));
  if (!changed.length && !examples.length) return { changed, named: [], names: [], related: { test: 0, logs: 0 }, suites: { test: 0, logs: 0 }, examples: [] };
  const tree = treeAt(commit);
  const tests = suiteFiles(tree);
  const readers = exampleReadersOf(new ImportGraph(tree), tests, examples, changed, full);
  if (!changed.length) return { changed, named: [], names: [], related: { test: 0, logs: 0 }, suites: { test: 0, logs: 0 }, examples: readers };
  const related = relatedTests(new ImportGraph(tree), tests, changed);
  const split = namedSplit(related, changed, (f) => textAt(base, f), (f) => textAt(commit, f), (t) => tree.text(t));
  const slow = (t: string) => t.startsWith("tests/slow/");
  return {
    changed,
    named: split.named.filter((t) => !inSmoke(t, full)),
    names: split.names,
    related: { test: related.filter((t) => !slow(t)).length, logs: related.filter(slow).length },
    suites: { test: tests.filter((t) => !slow(t)).length, logs: tests.filter(slow).length },
    examples: readers,
  };
}

/** The parts of a kept entry answer a replay change moves (scripts/measure-jobs/entry.ts EntryAnswer): never its seconds. */
const MOVING_PARTS = ["entry", "decisions", "decisionDetails", "records"] as const;

/**
 * The development logs whose kept entry answers differ between two codes (round 58, the backlog-after-round-56 point 3):
 * `at(key)` and `base(key)` give a log's entry answer at smoke's code and at the base's, undefined where none is kept.
 * `moved`: the keys whose verdicts, decision counts or view records differ (`verdicts`: those whose `entry` does);
 * `compared`: the keys kept on both sides.
 */
export function keptMoves(keys: readonly string[], at: (key: string) => unknown, base: (key: string) => unknown): { readonly moved: readonly string[]; readonly verdicts: readonly string[]; readonly compared: number; readonly keptAt: number } {
  const part = (a: unknown, p: (typeof MOVING_PARTS)[number]) => JSON.stringify((a as Record<string, unknown> | undefined)?.[p] ?? null);
  const moved: string[] = [];
  const verdicts: string[] = [];
  let compared = 0;
  let keptAt = 0;
  for (const k of keys) {
    const a = at(k);
    if (a === undefined) continue;
    keptAt++;
    const b = base(k);
    if (b === undefined) continue;
    compared++;
    if (MOVING_PARTS.some((p) => part(a, p) !== part(b, p))) moved.push(k);
    if (part(a, "entry") !== part(b, "entry")) verdicts.push(k);
  }
  return { moved, verdicts, compared, keptAt };
}

/**
 * How many commits back smoke looks for an older code's kept answers (smoke's commit itself included; round 60, the
 * round-58-splitting-and-smoke report point 2: every edit under packages/ moves smoke's code key, so on a branch the
 * kept section mostly said "no kept answers"): the walk is answercache.ts nearestKeptCommit, the views' too (round 62).
 */
export const NEAREST_KEPT_DEPTH = KEPT_ANCESTOR_DEPTH;

/** The line that flags smoke's moved logs as an older code's (nearestKeptCommit): which commit, how far back, the code files changed since. */
export function olderCodeLine(commit: string, back: number, files: number): string {
  return `smoke: no measure of this code is kept; the moved logs below are an older code's, kept at ${commit.slice(0, 9)} (${commitsBackWords(back)}, ${files} code file(s) changed since): what changed after it isn't in them (\`npm run measure -- --base <merge base>\` at this code names its own)`;
}

/**
 * keptMoves' lines for smoke, and the test files to run: the logs a measure of `commit`'s code moved against `base`'s,
 * read from the answer cache (development logs only: logFixtureFiles never lists the hold-outs), with the tests naming
 * them; with none kept at `commit`, those of the newest ancestor (first parents, NEAREST_KEPT_DEPTH) whose code has
 * them, flagged as an older code's (round 60), else the measure that keeps them. Nothing when the two codes are one to a
 * log: packages/cli and packages/lean move none (answercache.ts KeyFor).
 */
export function keptMovedLines(commit: string, base: string, root = ROOT, depth = NEAREST_KEPT_DEPTH): { readonly lines: readonly string[]; readonly tests: readonly string[] } {
  const baseCode = commitCodeKey(base, root);
  if (commitCodeKey(commit, root) === baseCode) return { lines: [], tests: [] };
  const keys = logFixtureFiles(root).map((f) => fixtureKey(f, root));
  const [here, there] = [keptFromCache(commit, {}, root), keptFromCache(base, {}, root)];
  if (!here || !there) return { lines: ["smoke: the answer cache is off (EFSIM_NO_ANSWER_CACHE): no measure's moved logs to name"], tests: [] };
  let r = keptMoves(keys, (key) => here.get({ key, what: "entry" }), (key) => there.get({ key, what: "entry" }));
  const short = base.slice(0, 9);
  const older: string[] = [];
  let at = "this code";
  if (!r.keptAt) {
    const near = nearestKeptCommit(
      commit,
      (c) => {
        const cache = keptFromCache(c, {}, root);
        return cache && keys.some((key) => cache.has({ key, what: "entry" })) ? cache : undefined;
      },
      { root, depth, stopAtCode: baseCode },
    );
    if (near) {
      r = keptMoves(keys, (key) => near.found.get({ key, what: "entry" }), (key) => there.get({ key, what: "entry" }));
      const diff = spawnSync("git", ["diff", "--name-only", near.commit, commit, "--", "packages", "schemas"], { cwd: root, encoding: "utf8" });
      older.push(olderCodeLine(near.commit, near.back, (diff.stdout ?? "").split("\n").filter(inLogKey).length));
      at = `${near.commit.slice(0, 9)}'s code`;
    }
  }
  if (!r.keptAt) return { lines: [`smoke: no measure of this code (nor of its last ${depth} first-parent commits' code since the merge base's) is kept, so the logs a timing change moved (and the tests replaying them) aren't named: \`npm run measure -- --base ${short}\` names them (measure's moved-logs section), or \`node scripts/test-inputs.ts --fixtures <id…>\` for logs you know`], tests: [] };
  if (!r.compared) return { lines: [...older, `smoke: a measure of ${at} is kept (${r.keptAt} logs) but none of the merge base ${short}: \`npm run measure -- --at ${short}\` keeps it (seconds where its answers are cached), then smoke names the moved logs`], tests: [] };
  const of = `${r.compared} of ${keys.length} development logs kept at ${at} and at the merge base ${short} (a measure's answers)`;
  if (!r.moved.length) return { lines: [...older, `smoke: no development log moved: ${of}`], tests: [] };
  const tree = treeAt(commit, root);
  const byId = fixtureTests(suiteFiles(tree), logIdsOf(r.moved), (t) => tree.text(t));
  const tests = [...new Set([...byId.values()].flat())].sort();
  return { lines: [...older, ...fixtureTestLines(byId, `smoke: ${r.moved.length} development log(s) moved (${r.verdicts.length} with verdicts, the rest decisions or view records; ${of})`)], tests };
}

/**
 * One vitest run of smoke's inside its hold, with premerge's timeout re-run (round 56, the round-55-rule-driver report
 * point 6): its exit status, the files that passed, those that timed out and passed alone on the re-run (with a 300 s
 * timeout), and those that failed.
 */
async function vitestRun(run: Runner, cwd: string, args: readonly string[]): Promise<{ readonly status: number; readonly passed: readonly string[]; readonly rerun: readonly string[]; readonly failed: readonly string[] }> {
  const dir = mkdtempSync(join(tmpdir(), "efsim-smoke-"));
  try {
    const record = join(dir, "run.jsonl");
    const env = { ...process.env, EFSIM_RUN_RECORD: record };
    // This checkout's reporter: another commit's (--at) may write no record.
    const reporters = ["--reporter=default", `--reporter=${fileURLToPath(new URL("./vitest-progress.ts", import.meta.url))}`];
    const logs = args.includes("vitest.logs.config.ts") ? ["--config", "vitest.logs.config.ts"] : [];
    const status = await run(["npx", "vitest", "run", ...reporters, ...args], { cwd, env });
    const { passed, failed, timedOut: names } = readRun(record);
    if (status === 0 || !names.length) return { status, passed, rerun: [], failed };
    process.stdout.write(`smoke: only timeouts failed (${names.join(", ")}); re-running those files alone with a 300 s timeout (premerge's rule)\n`);
    // RERUN_ENV lifts a test's own timeout too (round 73, the round-72-lint-guard report point 1).
    const again = await run(["npx", "vitest", "run", ...logs, ...reporters, ...RERUN_ARGS, ...names], { cwd, env: { ...env, ...RERUN_ENV } });
    return { status: again, passed: readRun(record).passed, rerun: again === 0 ? names : [], failed: again === 0 ? [] : names };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}



/**
 * The test files naming the development logs a measure moved (its folder's moved.json, measure.ts MovedRecord: never a
 * hold-out's key), at smoke's code, with smoke's lines for them (round 62, the round-61-liino report point 4: measure
 * --with-named-tests runs them in its ticket, so a change that moved logs finds the cases it breaks there, not after a
 * premerge).
 */
export function movedFromLines(dir: string, commit: string, root = ROOT): { readonly lines: readonly string[]; readonly tests: readonly string[] } {
  const file = join(resolve(dir), "moved.json");
  if (!existsSync(file)) return { lines: [`smoke: --moved-from ${dir}: no moved.json there (a measure's folder writes one when it compared against a reference)`], tests: [] };
  const moved = (JSON.parse(readFileSync(file, "utf8")) as { moved?: readonly string[] }).moved ?? [];
  if (!moved.length) return { lines: [`smoke: the measure in ${dir} moved no development log`], tests: [] };
  const tree = treeAt(commit, root);
  const byId = fixtureTests(suiteFiles(tree), logIdsOf(moved), (t) => tree.text(t));
  const tests = [...new Set([...byId.values()].flat())].sort();
  return { lines: fixtureTestLines(byId, `smoke: ${moved.length} development log(s) the measure in ${dir} moved`), tests };
}

/** One example scenario's play: null when it plays, else its error's first line; its total damage when it played. */
export interface ExamplePlay {
  readonly file: string;
  readonly error: string | null;
  readonly total?: number;
}

/**
 * The examples check's lines (round 54, the round-53-combo-windows report point 1: a kit trigger fix broke two examples,
 * found only by smoke an hour into the queue): each example that stops playing, with its error and the test files that
 * name it (`readers(file)`), else one line. `files`: how many examples were played.
 */
export function examplesLines(plays: readonly ExamplePlay[], readers: (file: string) => readonly string[]): string[] {
  const broken = plays.filter((p) => p.error !== null);
  if (!broken.length) return [`smoke --examples: all ${plays.length} examples play (their totals are tests/examples.test.ts's; the engine's timing tests are plain smoke's, not run here)`];
  return [
    `smoke --examples: ${broken.length} of ${plays.length} examples stop playing (repair: npm run -s efsim -- repair examples/<file> --write; after a window or cooldown rule, first look for an earlier step that now starts sooner):`,
    ...broken.flatMap((p) => {
      const tests = readers(p.file);
      return [`  ${p.file}: ${p.error}`, ...(tests.length ? [`    read by ${tests.join(", ")}`] : [])];
    }),
  ];
}

/**
 * Every example scenario (examples/*.scenario.json) simulated with the tree's code, outside the test lock: seconds.
 * `assume`: readings each example plays under, on top of its own (`efsim simulate --assume`'s rule, underAssume).
 */
export async function playExamples(root = ROOT, assume: Readonly<Record<string, string>> = {}): Promise<ExamplePlay[]> {
  const [{ readdirSync }, { loadGameData }, { simulate }, { readScenario }, { underAssume }] = await Promise.all([import("node:fs"), import("@efsim/data"), import("@efsim/engine"), import("@efsim/cli"), import("../packages/cli/src/assume.ts")]);
  const data = loadGameData();
  const dir = join(root, "examples");
  return readdirSync(dir).filter((f) => f.endsWith(".scenario.json")).sort().map((file) => {
    try {
      return { file, error: null, total: simulate(data, underAssume(readScenario(join(dir, file)), assume)).total };
    } catch (e) {
      return { file, error: (e instanceof Error ? e.message : String(e)).split("\n")[0] ?? "" };
    }
  });
}

/** `--assume <id>=<reading>` values as readings, checked against the kits' and the engine's assumptions (assume.ts parseAssume). */
export async function examplesAssume(values: readonly string[]): Promise<Readonly<Record<string, string>>> {
  if (!values.length) return {};
  const [{ loadGameData }, { parseAssume }] = await Promise.all([import("@efsim/data"), import("../packages/cli/src/assume.ts")]);
  return parseAssume(loadGameData(), values);
}

/** The values of every `--assume <id>=<reading>` (or `--assume=<id>=<reading>`) in the arguments. */
export function assumeValues(argv: readonly string[]): string[] {
  const out: string[] = [];
  argv.forEach((a, i) => {
    if (a === "--assume") out.push(argv[i + 1] ?? "");
    else if (a.startsWith("--assume=")) out.push(a.slice("--assume=".length));
  });
  return out;
}

/**
 * The examples check under readings (round 60, the round-59-combo-windows report point 5: a default flip's example
 * breakage was found by editing the kit): each example played at the defaults (`plain`) and under the readings
 * (`under`, the same files in the same order); like team-ab's variant table, only the examples that stop playing under
 * them, play only under them, or whose total moves are listed, the rest counted.
 */
export function assumeLines(plain: readonly ExamplePlay[], under: readonly ExamplePlay[], assume: Readonly<Record<string, string>>, readers: (file: string) => readonly string[]): string[] {
  const readings = Object.entries(assume).map(([id, r]) => `${id}=${r}`).join(", ");
  const stops: string[] = [];
  const moved: string[] = [];
  const both: string[] = [];
  const only: string[] = [];
  let same = 0;
  plain.forEach((p, i) => {
    const u = under[i];
    if (!u || u.file !== p.file) throw new Error(`assumeLines: the plays differ at ${p.file}`);
    if (p.error === null && u.error !== null) {
      const tests = readers(p.file);
      stops.push(`  ${p.file}: ${u.error}`, ...(tests.length ? [`    read by ${tests.join(", ")}`] : []));
    } else if (p.error !== null && u.error === null) only.push(`  ${p.file}: plays only under them (at the defaults: ${p.error})`);
    else if (p.error !== null) both.push(`  ${p.file}: stops playing at the defaults too (${p.error})`);
    else if (p.total !== undefined && u.total !== undefined && Math.abs(u.total - p.total) > 1e-6 * Math.max(1, Math.abs(p.total))) {
      const pct = p.total ? ((u.total - p.total) / p.total) * 100 : 0;
      moved.push(`  ${p.file}: total ${Math.round(p.total)} → ${Math.round(u.total)} (${pct >= 0 ? "+" : ""}${pct.toFixed(2)}%)`);
    } else same++;
  });
  const out = [`smoke --examples --assume ${readings}: ${plain.length} examples played at the defaults and under the readings; ${same} play with the same total`];
  if (stops.length) out.push(`smoke --examples: ${stops.filter((l) => !l.startsWith("    ")).length} stop playing under the readings (repair under them: npm run -s efsim -- repair examples/<file> --assume ${Object.entries(assume).map(([id, r]) => `${id}=${r}`).join(" --assume ")}):`, ...stops);
  if (moved.length) out.push(`smoke --examples: ${moved.length} whose total moves under the readings:`, ...moved);
  if (only.length) out.push(...only);
  if (both.length) out.push(...both);
  return out;
}

/** The test files (tests/, tests/slow/) whose text names an example file. */
export function exampleReaders(file: string, root = ROOT): string[] {
  const r = spawnSync("git", ["grep", "-l", "-F", file, "--", "tests/*.ts", "tests/**/*.ts"], { cwd: root, encoding: "utf8" });
  return [...new Set((r.stdout ?? "").split("\n").filter(Boolean))].sort();
}

/** A named commit as smoke's code (--at): its worktree removed after the run (`dirty`) unless it is HEAD's, which stays. */
function atSnapshot(ref: string): { readonly commit: string; readonly dirty: boolean } {
  const rev = (r: string) => spawnSync("git", ["rev-parse", "--verify", "--quiet", `${r}^{commit}`], { cwd: ROOT, encoding: "utf8" });
  const r = rev(ref);
  if (r.status !== 0) throw new Error(`--at ${ref}: not a commit`);
  const commit = r.stdout.trim();
  return { commit, dirty: commit !== rev("HEAD").stdout.trim() };
}

async function main(argv: string[], run: Runner, onKill: (cleanup: () => void) => void): Promise<number> {
  const full = argv.includes("--full");
  // --only-named (measure --with-named-tests): the named files alone, smoke's own and the examples' readers left out.
  const onlyNamed = argv.includes("--only-named");
  const withNamed = onlyNamed || argv.includes("--named");

  // The progress reporter's `EFSIM-DONE vitest …` line stays out of smoke's output: its last EFSIM-DONE line is its own.
  process.env["EFSIM_PROGRESS_DONE"] = "0";
  const start = performance.now();
  // --at <ref>: that commit's code (measure --with-smoke passes the code it measured), else a snapshot of the tree.
  const atIndex = argv.indexOf("--at");
  const atRef = atIndex >= 0 ? argv[atIndex + 1] : undefined;
  if (atIndex >= 0 && atRef === undefined) throw new Error("--at takes a commit");
  const snap = atRef !== undefined ? atSnapshot(atRef) : snapshotCommit(ROOT);
  const cwd = join(ROOT, "scratch", "at", snap.commit.slice(0, 9));
  atCommit(snap.commit, cwd);
  process.stdout.write(`smoke: the code is fixed at queue time (${atRef !== undefined ? `--at ${atRef}: ${snap.commit.slice(0, 9)}` : snap.dirty ? `a snapshot ${snap.commit.slice(0, 9)} of the working tree` : `HEAD ${snap.commit.slice(0, 9)}, the tree clean`}, in ${cwd}): keep editing while it waits\n`);
  // The related facts before the queue (round 52): a change smoke can't narrow says so now, not after the wait.
  let facts: ReturnType<typeof relatedFacts> | undefined;
  let factsError: string | undefined;
  try {
    facts = relatedFacts(snap.commit, full);
  } catch (e) {
    factsError = e instanceof Error ? (e.message.split("\n")[0] ?? "") : String(e);
  }
  if (facts) for (const l of queueLines(facts)) process.stdout.write(l + "\n");
  // The logs a kept measure of this code moved, and their tests (round 58): from the answer cache, nothing replayed.
  // --moved-from <measure folder> (measure --with-named-tests): that measure's moved logs instead (movedFromLines).
  const movedIndex = argv.indexOf("--moved-from");
  const movedFrom = movedIndex >= 0 ? argv[movedIndex + 1] : undefined;
  if (movedIndex >= 0 && movedFrom === undefined) throw new Error("--moved-from takes a measure's folder");
  let kept: ReturnType<typeof keptMovedLines>;
  try {
    kept = movedFrom !== undefined ? movedFromLines(movedFrom, snap.commit) : keptMovedLines(snap.commit, mainMergeBase());
  } catch (e) {
    kept = { lines: [`smoke: the kept measure answers couldn't be read (${e instanceof Error ? (e.message.split("\n")[0] ?? "") : String(e)})`], tests: [] };
  }
  for (const l of kept.lines) process.stdout.write(l + "\n");
  // Every vitest run below inside one ticket (round 56: one queue wait, not one per run).
  const history = lockHistory();
  const hold = await holdLock(["smoke", ...(full ? ["--full"] : []), ...(withNamed ? ["--named"] : [])], { kind: "short", who: "smoke", label: "smoke", expected: recordedMs(history, "short:vitest files") ?? 3 * 60_000, register: onKill });
  if (hold && "gaveUp" in hold) return 1;
  const rerun: string[] = [];
  const failed: string[] = [];
  let status = 0;
  // The copy's code is this run's, but a listed data file may be fetched while a step runs: its passes are then none.
  const before = treeAt(snap.commit);
  // Every step runs, whatever failed before it: one smoke names all that fails (round 132).
  const step = async (args: readonly string[]) => {
    const r = await vitestRun(run, cwd, args);
    if (r.status !== 0) status = r.status;
    rerun.push(...r.rerun);
    failed.push(...r.failed);
    // Whole files alone: a run of some tests (-t) says nothing of the rest.
    if (r.passed.length && !args.includes("-t")) {
      const same = sameInputs(inputKeys(before, r.passed), inputKeys(treeAt(snap.commit), r.passed));
      recordFilePasses(testFilePassesFile(), same.map((k) => ({ file: k.file, key: passKey(k.key, ".", before.text(k.file)), at: Date.now(), worktree: `${basename(ROOT)} (smoke)` })));
    }
  };
  try {
    const readers = onlyNamed ? [] : (facts?.examples ?? []);
    if (!onlyNamed) {
      await step(SMOKE_FILES);
      await step(["--config", "vitest.logs.config.ts", SMOKE_BEAMS]);
      await step(["--config", "vitest.logs.config.ts", ...SMOKE_SLOW, ...(full ? [] : SMOKE_SLOW_PLAIN)]);
      // The tests reading the examples by path (round 56): no declaration names them.
      if (readers.filter((t) => !t.startsWith("tests/slow/")).length) await step(readers.filter((t) => !t.startsWith("tests/slow/")));
      if (readers.some((t) => t.startsWith("tests/slow/"))) await step(["--config", "vitest.logs.config.ts", ...readers.filter((t) => t.startsWith("tests/slow/"))]);
    }
    // The tests outside smoke's that name what the change's engine and data code changed (round 48).
    if (withNamed && ((facts && facts.named.length) || kept.tests.length)) {
      const named = [...new Set([...(facts?.named ?? []), ...kept.tests.filter((t) => onlyNamed || !inSmoke(t, full))])].filter((t) => !readers.includes(t));
      const fast = named.filter((t) => !t.startsWith("tests/slow/"));
      const slow = named.filter((t) => t.startsWith("tests/slow/"));
      if (fast.length) await step(fast);
      if (slow.length) await step(["--config", "vitest.logs.config.ts", ...slow]);
    }
  } finally {
    if (hold) await hold.release();
  }
  const related = [...(facts ? relatedLines({ ...facts, ran: withNamed }) : [`smoke: the related tests couldn't be read (${factsError ?? "unknown"}): node scripts/test-inputs.ts --related <changed files>`]), ...(kept.tests.length ? [`smoke: the ${kept.tests.length} test file(s) replaying the logs a kept measure moved (above)${withNamed ? ": run above (--named)" : ": run them before premerge (or smoke --named)"}`] : [])];
  // A snapshot's own worktree goes after the run (as measure's); HEAD's stays for the next one.
  if (snap.dirty) removeAtCommit(cwd);
  for (const l of related) process.stdout.write(l + "\n");
  const reran = rerun.length ? ` (timeouts under load, passed on re-run alone: ${rerun.join(", ")})` : "";
  const failing = [...new Set(failed)].sort();
  // --failed-out <file>: the failing files as JSON, for measure --with-named-tests' last line.
  const outIndex = argv.indexOf("--failed-out");
  const failedOut = outIndex >= 0 ? argv[outIndex + 1] : undefined;
  if (failedOut !== undefined) writeFileSync(resolve(failedOut), JSON.stringify(failing) + "\n");
  process.stdout.write(`smoke: ${status === 0 ? "passed" : "FAILED"} in ${((performance.now() - start) / 1000).toFixed(0)} s${reran}${status === 0 ? "; premerge (node scripts/premerge.ts) before merging" : `${failing.length ? ` (failing: ${failing.join(", ")})` : ""}: a timing change? see each failure (kit tests pin expiries; examples: efsim repair)`}\n`);
  return status === 0 ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  // --examples: the examples alone, at the working tree, outside the lock (round 54); --assume: under readings, against
  // the defaults (round 60).
  const values = assumeValues(process.argv.slice(2));
  if (values.length && !process.argv.includes("--examples")) {
    process.stderr.write("smoke: --assume goes with --examples (the examples played under the readings, against the defaults); the tests run at their own readings\n");
    process.exitCode = 2;
  } else if (process.argv.includes("--examples")) {
    void (async () => {
      const assume = await examplesAssume(values);
      const plays = await playExamples();
      if (!values.length) {
        for (const l of examplesLines(plays, (f) => exampleReaders(f))) process.stdout.write(l + "\n");
        return plays.some((p) => p.error !== null) ? 1 : 0;
      }
      const under = await playExamples(ROOT, assume);
      for (const l of assumeLines(plays, under, assume, (f) => exampleReaders(f))) process.stdout.write(l + "\n");
      return plays.some((p, i) => p.error === null && under[i]?.error !== null) ? 1 : 0;
    })()
      .catch((e: unknown) => {
        process.stderr.write(`smoke --examples: ${e instanceof Error ? e.message : String(e)}\n`);
        return 2;
      })
      .then((code) => {
        process.stdout.write(`${doneLine("smoke-examples", code === 0 ? "pass" : "fail")}\n`);
        process.exitCode = code;
      });
  } else {
    // The progress reporter's `EFSIM-DONE vitest …` line stays out (EFSIM_PROGRESS_DONE=0): the last line is smoke's.
    const argv = process.argv.slice(2);
    void doneJob("smoke", argv.join(" ") || undefined, (run, onKill) => main(argv, run, onKill)).then((c) => (process.exitCode = c));
  }
}
