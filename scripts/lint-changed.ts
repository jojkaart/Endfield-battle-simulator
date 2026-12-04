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
//
// Usage: npm run lint:changed [-- <base-ref>]      (exit code: ESLint's, else the registry tests'; 0 when nothing changed)

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { kitApplierReport } from "./kit-appliers.ts";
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
 * prefixes), the test file and the tests' names (vitest -t, a regular expression).
 */
export const REGISTRY_CHECKS: readonly { readonly files: readonly string[]; readonly test: string; readonly names: string; readonly typecheck?: true; readonly added?: true }[] = [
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
];

/** Whether a changed file is a probe (round 42, the backlog-after-round-40 point 6: its types are checked with the rest's, tsconfig.json's include). */
export const isProbe = (f: string) => f.startsWith("scripts/probes/") && f.endsWith(".ts");

/**
 * The registry checks the changed files call for (REGISTRY_CHECKS), each once; a check marked `added` only for a file
 * added (`added`: the files new since the merge base, untracked ones included).
 */
export function registryChecks(changed: readonly string[], added: readonly string[] = []): (typeof REGISTRY_CHECKS)[number][] {
  return REGISTRY_CHECKS.filter((c) => (c.added ? added : changed).some((f) => c.files.some((p) => f === p || f.startsWith(p))));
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

function main(argv: string[]): number {
  const lint = lintMain(argv);
  const changed = changedAny(argv[0] ?? "main");
  const checks = registryChecks(changed, addedFiles(argv[0] ?? "main"));
  let status = lint;
  // Round 30 (the round-31 Liino report point 1): a kit file's game buffs that gained or lost an applier (a note: the
  // log check reads a game buff's appliers, so a log-only correction takes a kit buff of its own).
  if (changed.some((f) => f.startsWith("packages/data/kits/") && f.endsWith(".json"))) {
    const report = kitApplierReport(argv[0] ?? "main");
    process.stdout.write(report.length ? `${report.join("\n")}\n` : "lint:changed: kit files changed; no game buff's appliers did (scripts/kit-appliers.ts)\n");
  }
  for (const c of checks) {
    process.stdout.write(`lint:changed: ${c.files.join(", ")} changed: ${c.test} -t "${c.names}"\n`);
    const r = spawnSync("npx", ["vitest", "run", c.test, "-t", c.names], { cwd: ROOT, stdio: "inherit" });
    if (r.status !== 0 && status === 0) status = r.status ?? 1;
  }
  // The typecheck once, where a check asks for it (a faked record's fields are checked at compile time only).
  if (checks.some((c) => c.typecheck) || changed.some(isProbe)) {
    process.stdout.write(`lint:changed: ${checks.some((c) => c.typecheck) ? "a faked record's home" : "a probe"} changed: npx tsc --noEmit (about 15 s)\n`);
    const r = spawnSync("npx", ["tsc", "--noEmit"], { cwd: ROOT, stdio: "inherit" });
    if (r.status !== 0 && status === 0) status = r.status ?? 1;
  }
  return status;
}

function lintMain(argv: string[]): number {
  const base = argv[0] ?? "main";
  const files = changedFiles(base);
  if (!files.length) {
    process.stdout.write(`lint:changed: no .ts / .js file changed since the merge base with ${base}\n`);
    return 0;
  }
  process.stdout.write(`lint:changed: ${files.length} file${files.length === 1 ? "" : "s"} changed since the merge base with ${base}\n`);
  const r = spawnSync("npx", ["eslint", "--no-warn-ignored", ...files], { cwd: ROOT, stdio: "inherit" });
  return r.status ?? 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
