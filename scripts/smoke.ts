// The tests an engine timing change usually breaks, in under two minutes: between a change's own tests (`npx vitest
// related`, which can't tell timing-sensitive tests: everything imports the engine) and premerge (15–20 min). Round 4,
// after a one-line Stagger change passed its tests and measure, then failed five tests far away in premerge (loop
// searches, the owner's rules check, frame-pinned kit tests), and buff-in-stop broke 20 tests in 13 files.
//
// What it runs: every kit test (tests/kit-*: buff expiries and hit frames pinned against the kit), the loop and beam
// searches (an exact repeat or a pinned total), the owner's team rules check (policy-stepping: a seed's run), the
// timeline and world-clock tests, batch 4's timing tests and the examples' snapshot (a timeline that stops playing:
// `efsim repair`). --full adds the slow loop-search CLI test (tens of seconds more).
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
// Usage: npm run smoke [-- --full] [-- --named] [-- --at <ref>] [-- --examples]  (node scripts/smoke.ts; a short job under the test lock: scripts/testlock.ts)
//   --at <ref>  that commit's code instead of a snapshot of the tree (round 50: `npm run measure -- --with-smoke` runs
//               smoke at the code it measured, inside its own ticket: one queue wait for both)
//   --examples  only: every example scenario simulated at the working tree, outside the lock, in seconds: each one that
//               stops playing with its error and the test files naming it (round 54, the round-53-combo-windows report
//               point 1: a kit trigger fix broke two examples, found an hour later in smoke's queue);
//               `npm run lint:changed` runs it when a kit file changed. Totals that move are tests/examples.test.ts's
// Last line: `EFSIM-DONE smoke pass|fail`.
//
// The code is fixed when it is queued (round 20, round 6's parked point 14, brought back by round 19's own report
// point 1): a snapshot commit of the working tree (scripts/at-commit.ts snapshotCommit) in its own worktree under
// scratch/at/, where the tests run when the lock comes, so edits meanwhile don't reach them. A clean tree runs at HEAD's.

import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { atCommit, removeAtCommit, snapshotCommit } from "./at-commit.ts";
import { ImportGraph, mainMergeBase, namedSplit, relatedTests, runCommands, suiteFiles, textAt, treeAt } from "./test-inputs.ts";
import { runLockedAsync } from "./testlock.ts";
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
] as const;
export const SMOKE_SLOW = ["tests/slow/search-loop-cli.test.ts"] as const;

/** Whether smoke runs a test file (SMOKE_FILES' entries are prefixes; --full adds SMOKE_SLOW). */
export const inSmoke = (test: string, full = false) => SMOKE_FILES.some((p) => test.startsWith(p)) || (full && (SMOKE_SLOW as readonly string[]).includes(test));

/** The source folders whose change names related tests: the engine's and the data package's code. */
const SOURCE = ["packages/engine/src", "packages/data/src"];

/**
 * What smoke says beside its own files (round 48): the changed engine and data files, the tests outside smoke that
 * name a changed declaration (with the commands), and for a timeline/ file or assumptions.ts that every test file
 * reaches them (both suites the related run). Nothing when no such file changed.
 */
export function relatedLines(o: { readonly changed: readonly string[]; readonly named: readonly string[]; readonly names: readonly string[]; readonly related: { readonly test: number; readonly logs: number }; readonly suites: { readonly test: number; readonly logs: number }; readonly ran: boolean }): string[] {
  if (!o.changed.length) return [];
  const out = [`smoke: engine and data files changed since the merge base with main: ${o.changed.join(", ")}`];
  if (o.named.length) {
    out.push(`smoke: ${o.named.length} test file(s) outside smoke's name a declaration they changed (${o.names.slice(0, 8).join(", ")}${o.names.length > 8 ? ", …" : ""})${o.ran ? ": run above (--named)" : ": run them before premerge (or smoke --named)"}:`);
    if (!o.ran) out.push(...runCommands(o.named).map((l) => `  ${l}`));
  } else out.push(`smoke: no test file outside smoke's names a declaration they changed${o.names.length ? ` (${o.names.slice(0, 8).join(", ")})` : ""}`);
  const whole = wholeSuiteLine(o);
  if (whole) out.push(whole);
  return out;
}

/** Whether a changed file reaches every test file through the barrels: a timeline/ file or assumptions.ts. */
const reachesAll = (f: string) => f.startsWith("packages/engine/src/timeline/") || f === "packages/engine/src/assumptions.ts";

/** The "reaches the whole suite" line, or undefined when no timeline/ file or assumptions.ts changed. */
function wholeSuiteLine(o: Pick<Parameters<typeof relatedLines>[0], "changed" | "related" | "suites">): string | undefined {
  if (!o.changed.some(reachesAll)) return undefined;
  return `smoke: a timeline/ file or assumptions.ts changed: ${o.related.test} of ${o.suites.test} default-suite and ${o.related.logs} of ${o.suites.logs} logs-suite test files reach it through the barrels, and a timing rule or a default reading can move any of them without naming it (round 47: six files pinned a combo window shut by its cooldown); before premerge, in the background: npx vitest run --reporter=default --reporter=./scripts/vitest-progress.ts, then npx vitest run --config vitest.logs.config.ts`;
}

/**
 * What smoke says before it queues (round 52, the round-51-combo-queue report point 4: the whole-suite line came after
 * 35 minutes in the queue): for a timeline/ or assumptions.ts change, that it can't narrow the related tests, so an
 * agent whose change keeps the old behaviour at the default reading can stop it and go to premerge, which runs both
 * suites anyway. Nothing for any other change.
 */
export function queueLines(o: Pick<Parameters<typeof relatedLines>[0], "changed" | "related" | "suites">): string[] {
  const whole = wholeSuiteLine(o);
  if (!whole) return [];
  return [whole.replace(/^smoke: /, "smoke (at queue time): "), "smoke (at queue time): smoke can't narrow this change; a new reading whose default keeps the old behaviour can skip it: stop this run and start premerge (node scripts/premerge.ts, background mode), which runs both suites"];
}

/** relatedLines' facts at the snapshot `commit`: the source files changed since main's merge base, and the tests they reach. */
export function relatedFacts(commit: string, full: boolean, base = mainMergeBase()): Omit<Parameters<typeof relatedLines>[0], "ran"> {
  const diff = spawnSync("git", ["diff", "--name-only", base, commit, "--", ...SOURCE], { cwd: ROOT, encoding: "utf8" });
  const changed = (diff.stdout ?? "").split("\n").filter((f) => f.endsWith(".ts"));
  if (!changed.length) return { changed, named: [], names: [], related: { test: 0, logs: 0 }, suites: { test: 0, logs: 0 } };
  const tree = treeAt(commit);
  const tests = suiteFiles(tree);
  const related = relatedTests(new ImportGraph(tree), tests, changed);
  const split = namedSplit(related, changed, (f) => textAt(base, f), (f) => textAt(commit, f), (t) => tree.text(t));
  const slow = (t: string) => t.startsWith("tests/slow/");
  return {
    changed,
    named: split.named.filter((t) => !inSmoke(t, full)),
    names: split.names,
    related: { test: related.filter((t) => !slow(t)).length, logs: related.filter(slow).length },
    suites: { test: tests.filter((t) => !slow(t)).length, logs: tests.filter(slow).length },
  };
}

/** One example scenario's play: null when it plays, else its error's first line. */
export interface ExamplePlay {
  readonly file: string;
  readonly error: string | null;
}

/**
 * The examples check's lines (round 54, the round-53-combo-windows report point 1: a kit trigger fix broke two examples,
 * found only by smoke an hour into the queue): each example that stops playing, with its error and the test files that
 * name it (`readers(file)`), else one line. `files`: how many examples were played.
 */
export function examplesLines(plays: readonly ExamplePlay[], readers: (file: string) => readonly string[]): string[] {
  const broken = plays.filter((p) => p.error !== null);
  if (!broken.length) return [`smoke --examples: all ${plays.length} examples play (their totals are tests/examples.test.ts's, in smoke and snapshots:update)`];
  return [
    `smoke --examples: ${broken.length} of ${plays.length} examples stop playing (repair: npm run -s efsim -- repair examples/<file> --write; after a window or cooldown rule, first look for an earlier step that now starts sooner):`,
    ...broken.flatMap((p) => {
      const tests = readers(p.file);
      return [`  ${p.file}: ${p.error}`, ...(tests.length ? [`    read by ${tests.join(", ")}`] : [])];
    }),
  ];
}

/** Every example scenario (examples/*.scenario.json) simulated with the tree's code, outside the test lock: seconds. */
export async function playExamples(root = ROOT): Promise<ExamplePlay[]> {
  const [{ readdirSync }, { loadGameData }, { simulate }, { readScenario }] = await Promise.all([import("node:fs"), import("@efsim/data"), import("@efsim/engine"), import("@efsim/cli")]);
  const data = loadGameData();
  const dir = join(root, "examples");
  return readdirSync(dir).filter((f) => f.endsWith(".scenario.json")).sort().map((file) => {
    try {
      simulate(data, readScenario(join(dir, file)));
      return { file, error: null };
    } catch (e) {
      return { file, error: (e instanceof Error ? e.message : String(e)).split("\n")[0] ?? "" };
    }
  });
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

async function main(argv: string[]): Promise<number> {
  const full = argv.includes("--full");
  const withNamed = argv.includes("--named");
  const reporters = process.stdout.isTTY ? [] : ["--reporter=default", "--reporter=./scripts/vitest-progress.ts"];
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
  let status = await runLockedAsync(["npx", "vitest", "run", ...reporters, ...SMOKE_FILES], { kind: "short", who: "smoke", done: "smoke", cwd });
  if (full && status === 0) status = await runLockedAsync(["npx", "vitest", "run", "--config", "vitest.logs.config.ts", ...reporters, ...SMOKE_SLOW], { kind: "short", who: "smoke", done: "smoke", cwd });
  // The tests outside smoke's that name what the change's engine and data code changed (round 48).
  let related: string[];
  if (facts) {
    if (withNamed && status === 0 && facts.named.length) {
      const fast = facts.named.filter((t) => !t.startsWith("tests/slow/"));
      const slow = facts.named.filter((t) => t.startsWith("tests/slow/"));
      if (fast.length) status = await runLockedAsync(["npx", "vitest", "run", ...reporters, ...fast], { kind: "short", who: "smoke", done: "smoke", cwd });
      if (slow.length && status === 0) status = await runLockedAsync(["npx", "vitest", "run", "--config", "vitest.logs.config.ts", ...reporters, ...slow], { kind: "short", who: "smoke", done: "smoke", cwd });
    }
    related = relatedLines({ ...facts, ran: withNamed });
  } else related = [`smoke: the related tests couldn't be read (${factsError ?? "unknown"}): node scripts/test-inputs.ts --related <changed files>`];
  // A snapshot's own worktree goes after the run (as measure's); HEAD's stays for the next one.
  if (snap.dirty) removeAtCommit(cwd);
  for (const l of related) process.stdout.write(l + "\n");
  process.stdout.write(`smoke: ${status === 0 ? "passed" : "FAILED"} in ${((performance.now() - start) / 1000).toFixed(0)} s${status === 0 ? "; premerge (node scripts/premerge.ts) before merging" : ": a timing change? see each failure (kit tests pin expiries; examples: efsim repair)"}\n`);
  process.stdout.write(`EFSIM-DONE smoke ${status === 0 ? "pass" : "fail"}\n`);
  return status;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  // --examples: the examples alone, at the working tree, outside the lock (round 54).
  if (process.argv.includes("--examples")) {
    void playExamples().then((plays) => {
      for (const l of examplesLines(plays, (f) => exampleReaders(f))) process.stdout.write(l + "\n");
      process.exitCode = plays.some((p) => p.error !== null) ? 1 : 0;
    });
  } else void main(process.argv.slice(2)).then((c) => (process.exitCode = c));
}
