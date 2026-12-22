// Makes a checkout run its OWN packages: links node_modules/@efsim/<name> to packages/<name> for every workspace
// package (packages/*/package.json named @efsim/…), scripts/worktree-links.ts setupWorktree (where the why is).
//
// In a worktree it also prints the commit it is at and main's, and how far behind main it is (round 34, the
// round-36-refresh report point 5: twice a sub-agent's worktree came up at an older main than its brief's base, and
// the refresh's fixtures weren't there until a `git merge --ff-only <base>`). Round 71 (the round-70-guard-registries
// report point 1: a clone made shallow failed a test reading an older commit, 15 minutes to find): a line when the
// repository is shallow, with the fetch that fixes it (shallowNote). Another where Rust is missing (rustNote).
//
// Usage, from anywhere in the checkout:  node scripts/setup-worktree.ts   (or npm run setup-worktree)
// The vitest configs run its linking too (vitest.shared.ts imports worktree-links.ts, not this script: no test
// reaches scripts/usage.ts through it), so `npm test` in a fresh worktree works without it. Idempotent.

import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { mainCheckoutOf } from "../packages/data/src/checkout.ts";
import { printHelp } from "./usage.ts";
import { setupWorktree } from "./worktree-links.ts";

/** The line naming a worktree's commit against main's (`behind`/`ahead`: commits of main not in HEAD, and of HEAD not in main). */
export function baseNote(head: string, main: string | null, behind: number, ahead: number): string {
  if (main === null) return `setup-worktree: at ${head} (no main branch to compare with)`;
  if (behind === 0) return `setup-worktree: at ${head}${ahead ? `, ${ahead} commit(s) beyond main ${main}` : ` (main's commit)`}`;
  return `setup-worktree: at ${head}, ${behind} commit(s) behind main ${main}${ahead ? ` and ${ahead} beyond it` : ""}: if the brief's base is newer than ${head}, \`git merge --no-stat --ff-only <base>\` before anything else`;
}

/**
 * The line for a shallow clone (`git rev-parse --is-shallow-repository`), or null: `commits`, how many HEAD has. Tests
 * that read an older commit (tests/lint-changed.test.ts's d91f283) fail there for no fault of the code.
 */
export function shallowNote(shallow: boolean, commits: number | null): string | null {
  if (!shallow) return null;
  return `setup-worktree: this clone is shallow${commits === null ? "" : ` (${commits} commits)`}: tests naming older commits fail; git fetch --unshallow origin`;
}

/** shallowNote for the checkout at `root`, from git. */
function shallowAt(root: string): string | null {
  const git = (...args: string[]) => {
    const r = spawnSync("git", args, { cwd: root, encoding: "utf8" });
    return r.status === 0 ? r.stdout.trim() : null;
  };
  if (git("rev-parse", "--is-shallow-repository") !== "true") return null;
  const n = git("rev-list", "--count", "HEAD");
  return shallowNote(true, n === null ? null : Number(n));
}

/** baseNote for the checkout at `root`, from git (null where git can't say). */
function worktreeBase(root: string): string | null {
  const git = (...args: string[]) => {
    const r = spawnSync("git", args, { cwd: root, encoding: "utf8" });
    return r.status === 0 ? r.stdout.trim() : null;
  };
  const head = git("log", "-1", "--format=%h %s");
  if (head === null) return null;
  const main = git("log", "-1", "--format=%h", "main");
  const counts = main === null ? null : git("rev-list", "--left-right", "--count", "main...HEAD");
  const [behind, ahead] = (counts ?? "0 0").split(/\s+/).map(Number);
  return baseNote(head.length > 70 ? `${head.slice(0, 70)}…` : head, main, behind ?? 0, ahead ?? 0);
}

/** The line for a machine without Rust, which the lean core (packages/lean/core) is written in, or null. */
export function rustNote(hasCargo: boolean): string | null {
  if (hasCargo) return null;
  return "setup-worktree: no cargo here: the tests of packages/lean and `npm run lint` need Rust; install rustup (https://rustup.rs), the rest comes by itself (packages/lean/core/rust-toolchain.toml)";
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  process.stderr.write(setupWorktree(root) + "; the CLI here: npm run -s efsim -- <args> (efsim is not on the PATH)\n");
  const note = mainCheckoutOf(root) === null ? null : worktreeBase(root);
  if (note) process.stderr.write(`${note}\n`);
  const shallow = shallowAt(root);
  if (shallow) process.stderr.write(`${shallow}\n`);
  const rust = rustNote(!spawnSync("cargo", ["--version"], { cwd: root }).error);
  if (rust) process.stderr.write(`${rust}\n`);
}
