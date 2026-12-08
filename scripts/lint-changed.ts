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
// (test-times.ts); the rest are named, to run before premerge. Round 64 (the round-62-rules-lock report point 3): a
// branch that changes code and adds no journal entry gets a note (premerge.ts missingJournal), not a failure.
//
// Usage: npm run lint:changed [-- <base-ref>] [--named-budget <s>]   (exit code: ESLint's, else the registry tests'; 0
//                                                  when nothing changed; the last line EFSIM-DONE lint-changed
//                                                  pass|fail; --named-budget: the named tests' seconds, 30 by
//                                                  default, 0 names them only)

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LINT_PASS_FILE, passRecord } from "./bash-guard.ts";
import { doneLine } from "./done-line.ts";
import { kitApplierReport } from "./kit-appliers.ts";
import { importersOf, projectConfig, typeErrors } from "./typecheck-scratch.ts";
import { FAMILY_DIRS } from "./lead-files.ts";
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

/**
 * Registry checks a change to one of these files must pass, run by lint:changed: the files (repository-relative
 * prefixes), the test file and the tests' names (vitest -t, a regular expression). `added`: only for a file added;
 * `adding`: only when a line the diff adds to one of the files matches it (an untracked file's every line).
 */
export const REGISTRY_CHECKS: readonly { readonly files: readonly string[]; readonly test: string; readonly names: string; readonly typecheck?: true; readonly added?: true; readonly adding?: RegExp; readonly scan?: true }[] = [
  {
    files: ["packages/engine/src/assumptions.ts", "packages/engine/src/replay-assumptions.ts", "docs/design/assumptions.md"],
    test: "tests/engine-assumptions.test.ts",
    names: "have IDs no kit assumption uses|have their evidence in docs/design/assumptions.md",
  },
  // Round 25 (the stage-SP report point 6): the doc's form is read by `efsim assumptions` too, whose test failed at
  // premerge beside the registry's after a note in the wrong place.
  {
    files: ["docs/design/assumptions.md", "packages/cli/src/commands/assumptions.ts"],
    test: "tests/kit-view.test.ts",
    names: "assumptions",
  },
  // Round 54 (the round-53-combo-windows report point 4): a kit assumption's line in the doc's index.
  {
    files: ["packages/data/kits/", "docs/design/assumptions.md"],
    test: "tests/engine-assumptions.test.ts",
    names: "index every kit assumption",
  },
  {
    files: ["packages/logs/src/buffreplay.ts", "packages/logs/src/decisionsview.ts", "tests/helpers/replay.ts"],
    test: "tests/decisions.test.ts",
    names: "both paths land|BATCH decision",
    typecheck: true,
  },
  // Round 28 (round 27's own report point 3): the source-scan tests import no changed module, so `vitest related`
  // never finds them; a one-line move before `data = fixtureData(data, fx)` failed only premerge, 20 minutes on.
  {
    files: ["packages/logs/src/"],
    test: "tests/fixture-data.test.ts",
    names: ".",
  },
  {
    files: ["packages/engine/src/", "packages/logs/src/", "packages/cli/src/", "packages/data/src/"],
    test: "tests/assumption-readers.test.ts",
    names: ".",
  },
  // Every relative link of the Markdown and every "<file>.ts <identifier>" in docs and sources (a second).
  {
    files: ["docs/", "packages/", "scripts/", "README.md", "CLAUDE.md", "data/README.md", "reference/README.md"],
    test: "tests/doc-links.test.ts",
    names: ".",
  },
  // Round 35 (the round-34-friction report point 4): a new file under a lead-files family directory (FAMILY_DIRS)
  // must join a family; the test scans the directories, so `vitest related` never finds it (a 25-minute premerge).
  {
    files: FAMILY_DIRS.map((d) => `${d}/`),
    test: "tests/lead-files.test.ts",
    names: "puts every file of the family directories",
    added: true,
  },
  // Round 42 (the round-41-several-targets report point 3): every script and probe answers --help before its work; the
  // test reads scripts/ as text (test-inputs.ts SOURCE_SCANS takes it from here).
  {
    files: ["scripts/"],
    test: "tests/script-help.test.ts",
    names: ".",
  },
  // Round 44 (the round-42-tools report point 1): every export of these three is classified as a printer the test runs
  // or with why it prints no log; a new export failed only the related run.
  {
    files: ["scripts/accuracy.ts", "scripts/measure.ts", "scripts/identity.ts"],
    test: "tests/holdout-blindness.test.ts",
    names: ".",
  },
  // The test reads packages/logs/src and packages/cli/src as text: a new `.exact` reader must be listed there.
  {
    files: ["packages/logs/src/", "packages/cli/src/"],
    test: "tests/landing-value-readers.test.ts",
    names: ".",
    adding: /\.exact\b/,
  },
  // Round 44 (the round-43-time-gates report point 4): WORKER_BLOB names the worker's text (`node
  // scripts/answer-cache.ts --worker-blob --write` sets it); the bump decision is the change's. Round 46 (the
  // round-44-structure report point 1): every script of measure-format.ts WORKER_FILES, the job modules among them.
  {
    files: ["scripts/measure-worker.ts", "scripts/measure-format.ts", "scripts/measure-jobs/", "scripts/measured-records.ts", "scripts/order-meets.ts"],
    test: "tests/answer-cache.test.ts",
    names: "knows the measure worker's text",
  },
  // Round 60 (the round-59-cooldowns report point 1: a new `.slowdowns` read in replayrun.ts failed
  // tests/stops-source.test.ts only in premerge, 12 minutes into its suite): every test that lists a packages/ folder
  // and reads its files as text, with the trees it reads. tests/test-inputs.test.ts "registers every test that scans a
  // packages/ folder" fails for a new one left out.
  {
    files: ["packages/logs/src/"],
    test: "tests/stops-source.test.ts",
    names: ".",
  },
  {
    files: ["packages/logs/src/"],
    test: "tests/cast-event-readers.test.ts",
    names: ".",
  },
  {
    files: ["packages/engine/src/", "packages/logs/src/", "packages/data/src/", "packages/cli/src/"],
    test: "tests/enemy-readers.test.ts",
    names: ".",
  },
  {
    files: ["packages/engine/src/", "packages/logs/src/", "packages/cli/src/", "packages/data/src/", "scripts/", "tests/"],
    test: "tests/stage-factor-readers.test.ts",
    names: ".",
  },
  // Round 66 (the round-65-speed-friction report point 3): TimelineState.hits' direct uses (a HitLog's own methods).
  {
    files: ["packages/engine/src/", "packages/logs/src/", "packages/cli/src/", "packages/data/src/", "scripts/", "tests/"],
    test: "tests/hit-log-readers.test.ts",
    names: ".",
    adding: /\.hits\.(count|landingAt|toArray|append|withAt)\b|\bHitLog\.(of|empty)\b/,
  },
  {
    files: ["packages/data/kits/"],
    test: "tests/kit-edit.test.ts",
    names: ".",
  },
  {
    files: ["packages/cli/src/commands/zmdlogs/"],
    test: "tests/zmdlogs-move.test.ts",
    names: "lists every module of commands/zmdlogs/",
    scan: true,
  },
  {
    files: ["packages/logs/src/", "packages/engine/src/", "packages/data/src/"],
    test: "tests/answer-cache.test.ts",
    names: "leaves the answer cache's own modules out",
    scan: true,
  },
];

/** Whether a changed file is a probe (round 42, the backlog-after-round-40 point 6: its types are checked with the rest's, tsconfig.json's include). */
export const isProbe = (f: string) => f.startsWith("scripts/probes/") && f.endsWith(".ts");

/**
 * The registry checks the changed files call for (REGISTRY_CHECKS), each once; a check marked `added` only for a file
 * added (`added`: the files new since the merge base, untracked ones included), one with `adding` only for a changed
 * file of its own whose added lines (`addedLines(file)`: the diff's `+` lines) match it.
 */
export function registryChecks(changed: readonly string[], added: readonly string[] = [], addedLines: (file: string) => readonly string[] = () => []): (typeof REGISTRY_CHECKS)[number][] {
  const under = (c: (typeof REGISTRY_CHECKS)[number], f: string) => c.files.some((p) => f === p || f.startsWith(p));
  return REGISTRY_CHECKS.filter((c) => {
    const files = (c.added ? added : changed).filter((f) => under(c, f));
    const adding = c.adding;
    return adding ? files.some((f) => addedLines(f).some((l) => adding.test(l))) : files.length > 0;
  });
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

/** Whether a changed file is a test file tests/test-inputs.test.ts's registry check reads (tests/**\/*.test.ts). */
export const isTestFile = (f: string) => /^tests\/.*\.test\.ts$/.test(f);

/** The seconds of the named tests' recorded times lint:changed runs (round 64; `--named-budget <s>`, 0: print them only). */
export const NAMED_BUDGET_S = 30;
/** A named test file's estimate where premerge recorded no time for it. */
export const UNTIMED_S = 10;

/** Whether a changed file's declarations call for their naming tests: a script's or a package's source, not a test. */
export const namesTests = (f: string) => /^(?:scripts|packages)\/.*\.ts$/.test(f) && !/\.test\.ts$/.test(f) && !f.includes("/test/");

/**
 * The named test files lint:changed runs within `budgetS` of their recorded premerge times (`times`: file → seconds,
 * UNTIMED_S where none), the quickest first; the rest with why: the logs suite's, or past the budget.
 */
export function budgetedTests(named: readonly string[], times: ReadonlyMap<string, number>, budgetS: number): { readonly run: readonly string[]; readonly left: readonly { readonly file: string; readonly why: string }[] } {
  const left: { file: string; why: string }[] = [];
  const run: string[] = [];
  let used = 0;
  const est = (f: string) => times.get(f) ?? UNTIMED_S;
  for (const f of [...named].sort((a, b) => est(a) - est(b) || a.localeCompare(b))) {
    if (f.startsWith("tests/slow/")) left.push({ file: f, why: "the logs suite" });
    else if (used + est(f) > budgetS) left.push({ file: f, why: `~${Math.round(est(f))} s, past the ${budgetS} s budget` });
    else {
      run.push(f);
      used += est(f);
    }
  }
  return { run, left };
}

async function main(argv: string[]): Promise<number> {
  const nb = argv.indexOf("--named-budget");
  const budgetS = nb >= 0 ? Number(argv[nb + 1]) : NAMED_BUDGET_S;
  if (!(budgetS >= 0)) throw new Error("--named-budget takes seconds (0: name the tests only)");
  const base = argv.find((a, i) => !a.startsWith("--") && (nb < 0 || i !== nb + 1)) ?? "main";
  // Hashed before the checks run: a file edited meanwhile no longer matches its record (round 60, the
  // round-58-lock-and-test-tools report point 1).
  const record = passRecord(changedFiles(base), (f) => (existsSync(join(ROOT, f)) ? readFileSync(join(ROOT, f)) : undefined));
  const failed: FailedStep[] = [];
  const lint = lintMain(base);
  if (lint.status !== 0) failed.push({ step: "eslint", ...(lint.detail ? { detail: lint.detail } : {}) });
  const changed = changedAny(base);
  const checks = registryChecks(changed, addedFiles(base), (f) => linesAdded(base, f));
  let status = lint.status;
  // Round 64 (the round-62-guards-paperwork report point 2): the source-scan registry's text match on each changed test
  // file (milliseconds), where only tests/test-inputs.test.ts ran it. test-inputs.ts imports this file: loaded here.
  const { namedTestsOf, unregisteredScan } = await import("./test-inputs.ts");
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
    // Round 54 (the round-53-combo-windows report point 1): a kit trigger's window or event feeds the examples, which
    // only smoke played, an hour into the lock's queue: they play here, in seconds.
    process.stdout.write("lint:changed: kit files changed: node scripts/smoke.ts --examples (every example played, seconds)\n");
    const r = spawnSync(process.execPath, [join(ROOT, "scripts/smoke.ts"), "--examples"], { cwd: ROOT, stdio: "inherit" });
    if (r.status !== 0) {
      failed.push({ step: "node scripts/smoke.ts --examples", detail: "an example stopped playing: npm run -s efsim -- repair examples/<file>" });
      if (status === 0) status = r.status ?? 1;
    }
  }
  for (const c of checks) {
    process.stdout.write(`lint:changed: ${c.files.join(", ")} changed: ${c.test} -t "${c.names}"\n`);
    const r = spawnSync("npx", ["vitest", "run", c.test, "-t", c.names], { cwd: ROOT, stdio: "inherit" });
    if (r.status !== 0) {
      failed.push({ step: `${c.test} -t "${c.names}"`, detail: "a registry check" });
      if (status === 0) status = r.status ?? 1;
    }
  }
  // Round 64 (the round-62-measure-reach report point 1: tests/identity.test.ts pinned a changed script's labels and
  // failed only at premerge, six commits on): the test files naming a declaration the changed scripts and packages
  // changed (test-inputs.ts namedTestsOf, --related --named's), run within NAMED_BUDGET_S of their premerge times.
  const sources = changedFiles(base).filter(namesTests);
  if (sources.length) {
    const since = git("merge-base", base, "HEAD").trim();
    const disk = (f: string) => (existsSync(join(ROOT, f)) ? readFileSync(join(ROOT, f), "utf8") : "");
    const wholeRun = new Set(checks.filter((c) => c.names === ".").map((c) => c.test));
    const { names, named } = namedTestsOf(sources, since, disk, disk);
    const todo = named.filter((t) => !wholeRun.has(t));
    if (todo.length) {
      const { latestTimes, readTimes, timesFile } = await import("./test-times.ts");
      const times = new Map(latestTimes(readTimes(timesFile()), "test", "files").map((t) => [t.name, t.s]));
      const { run, left } = budgetedTests(todo, times, budgetS);
      process.stdout.write(`lint:changed: ${todo.length} test file(s) name a declaration the changed scripts and packages changed since ${since.slice(0, 9)} (${names.slice(0, 8).join(", ")}${names.length > 8 ? `, … ${names.length - 8} more` : ""}; node scripts/test-inputs.ts --related <files> --named)${run.length ? `: running ${run.length} within the ${budgetS} s budget of their premerge times` : ""}\n`);
      if (left.length) process.stdout.write(`lint:changed: not run here, run before premerge: ${left.map((l) => `${l.file} (${l.why})`).join(", ")}\n`);
      if (run.length) {
        const r = spawnSync("npx", ["vitest", "run", ...run], { cwd: ROOT, stdio: "inherit" });
        if (r.status !== 0) {
          failed.push({ step: `the tests naming a changed declaration: npx vitest run ${run.join(" ")}` });
          if (status === 0) status = r.status ?? 1;
        }
      }
    }
  }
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
    const s = typecheckChanged(changedFiles(base));
    if (s.status !== 0) {
      failed.push({ step: "the typecheck of the changed files", ...(s.detail ? { detail: s.detail } : {}) });
      if (status === 0) status = s.status;
    }
  }
  if (status === 0) {
    mkdirSync(join(ROOT, dirname(LINT_PASS_FILE)), { recursive: true });
    writeFileSync(join(ROOT, LINT_PASS_FILE), `${JSON.stringify(record, null, 1)}\n`);
  }
  // Round 64 (the round-62-rules-lock report point 3): premerge's journal refusal, as a note while there is time.
  const { missingJournal } = await import("./premerge.ts");
  const note = journalNote(changed, missingJournal);
  if (note) process.stdout.write(`${note}\n`);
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

/** ESLint on the changed files: its exit status, and its errors in a few words (eslintSummary) for the closing lines. */
function lintMain(base: string): { readonly status: number; readonly detail?: string } {
  const files = changedFiles(base);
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
