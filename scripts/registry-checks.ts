// The registry checks: which test a change under some files must run by name (REGISTRY_CHECKS), and which of them read
// a tree as text (the source-scan tests, test-inputs.ts SOURCE_SCANS). Data that lint-changed.ts (registryChecks: the
// tests it runs) and test-inputs.ts (SOURCE_SCANS: the tests' keys and --related) both read, so a leaf module: it lived
// in lint-changed.ts, which test-inputs.ts imported while lint-changed.ts needed test-inputs.ts, and three of
// lint-changed's imports were dynamic to break the cycle (round 66, the round-64-lint-premerge-friction report point 4).
//
// Usage: imported only (no command line).

import { FAMILY_DIRS } from "./lead-files.ts";

/**
 * Registry checks a change to one of these files must pass, run by lint:changed: the files (repository-relative
 * prefixes), the test file and the tests' names (vitest -t, a regular expression). `added`: only for a file added;
 * `adding`: only when a line the diff adds to one of the files matches it (an untracked file's every line).
 */
export interface RegistryCheck {
  readonly files: readonly string[];
  readonly test: string;
  readonly names: string;
  readonly typecheck?: true;
  readonly added?: true;
  readonly adding?: RegExp;
  readonly scan?: true;
  /** Only for a changed file this file cites (its base name in this file's text): a registry that cites tests by path. */
  readonly citedIn?: string;
}

export const REGISTRY_CHECKS: readonly RegistryCheck[] = [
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
  // Round 66 (the round-65-test-time-friction report point 3): the index cites each kit assumption's test file, which
  // must name it; a split moved two assumptions' tests out of a cited file, found 20 minutes on by a whole suite.
  {
    files: ["tests/"],
    citedIn: "docs/design/assumptions.md",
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
  // Round 68 (the round-67-world-hold report point 1): a fixture's pauses read only by replaysteps.ts logClockHolds.
  {
    files: ["packages/engine/src/", "packages/logs/src/", "packages/data/src/", "packages/cli/src/"],
    test: "tests/log-clock-holds.test.ts",
    names: "pauses have one reader",
    scan: true,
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
  // Round 66 (the round-64-measure-identity-friction report point 3): measure.ts's importers' "Also imported by"
  // comments, read from every script's text; test-inputs.ts unregisteredScan names a test listing scripts/ since.
  {
    files: ["scripts/"],
    test: "tests/measure-importers.test.ts",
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

/**
 * The registry checks the changed files call for (REGISTRY_CHECKS), each once; a check marked `added` only for a file
 * added (`added`: the files new since the merge base, untracked ones included), one with `adding` only for a changed
 * file of its own whose added lines (`addedLines(file)`: the diff's `+` lines) match it, one with `citedIn` only for a
 * changed file of its own whose base name that file's text (`read(file)`, undefined: none) holds.
 */
export function registryChecks(changed: readonly string[], added: readonly string[] = [], addedLines: (file: string) => readonly string[] = () => [], read: (file: string) => string | undefined = () => undefined): (typeof REGISTRY_CHECKS)[number][] {
  const under = (c: (typeof REGISTRY_CHECKS)[number], f: string) => c.files.some((p) => f === p || f.startsWith(p));
  const cites = (doc: string, f: string) => read(doc)?.includes(f.slice(f.lastIndexOf("/") + 1)) ?? false;
  const seen = new Set<string>();
  return REGISTRY_CHECKS.filter((c) => {
    const doc = c.citedIn;
    const files = (c.added ? added : changed).filter((f) => under(c, f) && (doc === undefined || cites(doc, f)));
    const adding = c.adding;
    const due = adding ? files.some((f) => addedLines(f).some((l) => adding.test(l))) : files.length > 0;
    // The same test and names by two entries run once.
    const key = `${c.test}\0${c.names}`;
    if (!due || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
