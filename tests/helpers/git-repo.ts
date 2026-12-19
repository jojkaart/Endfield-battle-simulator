// A throwaway git repository for a test (round 71, the round-70-friction-docs report point 3: twelve test files each
// built their own `git` closure, and the flags of a quiet, identity-free merge that is expected to fail took a few
// tries): a temporary folder with `git init -b main` done, an identity on every call, and the steps those tests repeat.
// Move a test to it when it is next touched, not in a sweep. Scripts a test runs there: tests/helpers/script-copy.ts
// copyScriptClosure(repo.root, …).
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export interface TempRepo {
  /** The repository's folder. */
  readonly root: string;
  /** A git command in the repository, with an identity (user t, t@t): its status and output, never a throw. */
  git(...args: string[]): SpawnSyncReturns<string>;
  /** git's stdout, trimmed; throws with git's stderr when it fails. */
  out(...args: string[]): string;
  /** Writes a file (a repository-relative path; its folders made). */
  write(path: string, text: string): void;
  /** A file's text. */
  read(path: string): string;
  /** Writes `files` (path → text, optional), adds everything and commits: the new commit's hash. */
  commit(message: string, files?: Readonly<Record<string, string>>): string;
  /** Creates branch `name` at HEAD and checks it out. */
  branch(name: string): void;
  /** Checks out an existing branch or commit. */
  checkout(ref: string): void;
  /** Merges `ref` (--no-stat --no-edit) expecting a conflict: throws when it merges cleanly; the conflicted paths. */
  mergeExpectingConflict(ref: string): string[];
  /** Removes the folder. */
  remove(): void;
}

/** A new repository in a temporary folder (`prefix` names it), `main` checked out, nothing committed. */
export function tempRepo(prefix = "efsim-repo-"): TempRepo {
  const root = mkdtempSync(join(tmpdir(), prefix));
  const git = (...args: string[]) => spawnSync("git", ["-c", "user.email=t@t", "-c", "user.name=t", "-c", "commit.gpgsign=false", ...args], { cwd: root, encoding: "utf8" });
  const out = (...args: string[]) => {
    const r = git(...args);
    if (r.status !== 0) throw new Error(`git ${args.join(" ")} failed in ${root}: ${r.stderr || r.stdout}`);
    return r.stdout.trim();
  };
  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  out("init", "-q", "-b", "main");
  return {
    root,
    git,
    out,
    write,
    read: (path) => readFileSync(join(root, path), "utf8"),
    commit(message, files = {}) {
      for (const [p, t] of Object.entries(files)) write(p, t);
      out("add", "-A");
      out("commit", "-q", "--allow-empty", "-m", message);
      return out("rev-parse", "HEAD");
    },
    branch: (name) => void out("checkout", "-q", "-b", name),
    checkout: (ref) => void out("checkout", "-q", ref),
    mergeExpectingConflict(ref) {
      const r = git("merge", "--no-stat", "--no-edit", "-q", ref);
      if (r.status === 0) throw new Error(`git merge ${ref} merged cleanly in ${root}; a conflict was expected`);
      return out("diff", "--name-only", "--diff-filter=U").split("\n").filter(Boolean);
    },
    remove: () => rmSync(root, { recursive: true, force: true }),
  };
}
