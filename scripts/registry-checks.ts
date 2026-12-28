// The registry checks: which test a change under some files must run by name (REGISTRY_CHECKS), and which of them read
// a tree as text (the source-scan tests, test-inputs.ts SOURCE_SCANS). Data that lint-changed.ts (registryChecks: the
// tests it runs) and test-inputs.ts (SOURCE_SCANS: the tests' keys and --related) both read, so a leaf module: it lived
// in lint-changed.ts, which test-inputs.ts imported while lint-changed.ts needed test-inputs.ts, and three of
// lint-changed's imports were dynamic to break the cycle (round 66, the round-64-lint-premerge-friction report point 4).
//
// A source-scan test may instead register itself, with no edit of this shared list (round 68, the
// backlog-after-round-66 point 4: a new scanner needed an edit here, often another agent's file): a line
//   // scans: scripts/, packages/logs/src/
// among the comment lines its file starts with (headerScans) makes it a whole-file entry of those trees, read by
// registryChecks (headerChecks, the working tree's tests) and test-inputs.ts scansAt (a tree's tests' texts).
//
// Usage: imported only (no command line).

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FAMILY_DIRS } from "./lead-files.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Registry checks a change to one of these files must pass, run by lint:changed: the files (repository-relative
 * prefixes), the test file and the tests' names (vitest -t, a regular expression). `added`: only for a file added;
 * `adding`: only when a line the diff adds to one of the files matches it (an untracked file's every line).
 */
export interface RegistryCheck {
  readonly files: readonly string[];
  readonly test: string;
  readonly names: string;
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
  // Every relative link of the Markdown and every "<file>.ts <identifier>" in docs and sources (a second); a link names an example too, which a change may take away.
  {
    files: ["docs/", "examples/", "packages/", "scripts/", "README.md", "CLAUDE.md", "data/README.md", "reference/README.md"],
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
  // Round 44 (the round-42-tools report point 1): every export of these is classified as a printer the test runs
  // or with why it prints no log; a new export failed only the related run.
  {
    files: ["scripts/accuracy.ts", "scripts/measure.ts", "scripts/measure-queue.ts", "scripts/identity.ts"],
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
  // Round 68 (the round-67-world-hold report point 1): a fixture's pauses read only by replaysteps.ts logClockHolds;
  // tests/log-clock-holds.test.ts registers it with its own `// scans:` header since round 70.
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
  // Round 71 (the batch-6-mimino report point 1: Mimino's two delayed combo triggers failed
  // tests/kit-delayed-conditions.test.ts's DECIDED list only at premerge, an hour of queue and a second merge of main):
  // the tests that walk every kit (`data.kits.operators` / `kits.equipment` whole) and hold it to a list or a rule, run
  // on a kit file's change. tests/kit-delayed-conditions.test.ts registers itself (its `// scans:` header line).
  ...["tests/kits.test.ts", "tests/kits-priority.test.ts", "tests/trigger-index.test.ts", "tests/skill-specification.test.ts", "tests/finisher-gate.test.ts"].map((test) => ({ files: ["packages/data/kits/"], test, names: "." })),
  { files: ["packages/data/kits/"], test: "tests/data-versions.test.ts", names: "leaves out the kits of operators and weapons its tables lack" },
  { files: ["packages/data/kits/"], test: "tests/batch4-dive.test.ts", names: "the data pairs each operator's dive" },
  { files: ["packages/data/kits/"], test: "tests/batch4-data.test.ts", names: "Grand Vision's skin" },
  { files: ["packages/data/kits/"], test: "tests/timeline.test.ts", names: "every operator's ultimate is an ultimate's specification" },
  // Round 70 (the round-68-unaided report point 1: a new scan registered here failed engine-assumptions' list of a log
  // source's checks only at premerge): this list's own tests, the ones that read registryChecks' answers.
  {
    files: ["scripts/registry-checks.ts"],
    test: "tests/engine-assumptions.test.ts",
    names: "are checked by lint:changed when a registry changes",
  },
  {
    files: ["scripts/registry-checks.ts"],
    test: "tests/test-inputs.test.ts",
    names: "source-scan tests' registry",
  },
  // Round 84 (the round-73-a-lint-guard report point 2): a test file's new `// scans:` header line (headerScans) is an
  // entry of this list too; one of tests/test-timeout.test.ts failed the same two only at premerge.
  ...[
    { test: "tests/engine-assumptions.test.ts", names: "are checked by lint:changed when a registry changes" },
    { test: "tests/test-inputs.test.ts", names: "source-scan tests' registry" },
  ].map((t) => ({ files: ["tests/"], ...t, adding: /^\/\/\s*scans:/ })),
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
 * A test file's own registration as a source scan (round 68): the trees of a `// scans: <prefix>, <prefix>` line among
 * the comment lines the file starts with (blank lines allowed), each a repository path ("scripts/", a folder with its
 * slash; a file without), or undefined where it has none. `// scans: none` (round 70, the round-68-tests-reach report
 * point 4): a file that lists folders but reads no tree as text, an empty list; such a file, like one naming its
 * trees, is judged by its header alone (test-inputs.ts unregisteredScan).
 */
export function headerScans(text: string): readonly string[] | undefined {
  for (const line of text.split("\n", 60)) {
    if (!line.trim()) continue;
    if (!line.startsWith("//")) return undefined;
    const m = /^\/\/\s*scans:\s*(.+)$/.exec(line);
    if (!m) continue;
    if (/^none\b/.test((m[1] as string).trim())) return [];
    const prefixes = (m[1] as string).split(",").map((p) => p.trim()).filter((p) => /^[\w.-]+(?:\/[\w.-]+)*\/?$/.test(p));
    return prefixes.length ? prefixes : undefined;
  }
  return undefined;
}

/** The test files under `root`'s tests/ that register themselves (headerScans), as whole-file scan entries. */
export function headerChecks(root = ROOT): RegistryCheck[] {
  const out: RegistryCheck[] = [];
  let files: string[];
  try {
    files = readdirSync(join(root, "tests"), { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".test.ts"));
  } catch {
    return out;
  }
  for (const f of files.sort()) {
    const scans = headerScans(readFileSync(join(root, "tests", f), "utf8"));
    if (scans?.length) out.push({ files: scans, test: `tests/${f.split("\\").join("/")}`, names: ".", scan: true });
  }
  return out;
}

let registered: readonly RegistryCheck[] | undefined;
/** REGISTRY_CHECKS and the working tree's self-registered tests (headerChecks), read once. */
export function allRegistryChecks(): readonly RegistryCheck[] {
  return (registered ??= [...REGISTRY_CHECKS, ...headerChecks()]);
}

/**
 * The registry checks the changed files call for (`checks`: REGISTRY_CHECKS and the self-registered tests), each once;
 * a check marked `added` only for a file added (`added`: the files new since the merge base, untracked ones included),
 * one with `adding` only for a changed file of its own whose added lines (`addedLines(file)`: the diff's `+` lines)
 * match it, one with `citedIn` only for a changed file of its own whose base name that file's text (`read(file)`,
 * undefined: none) holds.
 */
export function registryChecks(changed: readonly string[], added: readonly string[] = [], addedLines: (file: string) => readonly string[] = () => [], read: (file: string) => string | undefined = () => undefined, checks: readonly RegistryCheck[] = allRegistryChecks()): RegistryCheck[] {
  const under = (c: RegistryCheck, f: string) => c.files.some((p) => f === p || f.startsWith(p));
  const cites = (doc: string, f: string) => read(doc)?.includes(f.slice(f.lastIndexOf("/") + 1)) ?? false;
  const seen = new Set<string>();
  return checks.filter((c) => {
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
