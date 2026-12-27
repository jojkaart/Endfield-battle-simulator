// scripts/at-commit.ts --run (misprediction-stats report point 3): a script of this checkout run against another
// commit's tree, copied to the same path there and put back after.

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { applyPatch, atDir, commandLine, editedSince, patchesHash, pinnedDir, runInTree, snapshotCommit, snapshotLines } from "../scripts/at-commit.ts";
import { SUBMODULES } from "../scripts/fetch-data.ts";
import { setsPatchFile } from "../scripts/set-constants.ts";

const dir = mkdtempSync(join(tmpdir(), "efsim-at-commit-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("at-commit --run", () => {
  it("runs the script at its own path in the tree (its relative imports the tree's), then puts the tree's file back", () => {
    const root = join(dir, "here");
    const tree = join(dir, "tree");
    for (const d of [join(root, "scripts/probes"), join(tree, "scripts/probes"), join(root, "scratch"), join(tree, "lib")]) mkdirSync(d, { recursive: true });
    writeFileSync(join(tree, "lib/which.ts"), 'export const which = "the tree";\n');
    const probe = ['import { writeFileSync } from "node:fs";', 'import { which } from "../../lib/which.ts";', 'writeFileSync(new URL("../../out.txt", import.meta.url), `${which} ${process.argv.slice(2).join(" ")}`);', ""].join("\n");
    writeFileSync(join(root, "scripts/probes/p.ts"), probe);
    writeFileSync(join(tree, "scripts/probes/p.ts"), "// the tree's own version\n");
    expect(runInTree(tree, join(root, "scripts/probes/p.ts"), ["a", "b"], root)).toBe(0);
    expect(readFileSync(join(tree, "out.txt"), "utf8")).toBe("the tree a b");
    expect(readFileSync(join(tree, "scripts/probes/p.ts"), "utf8")).toBe("// the tree's own version\n");
    // A script the tree hasn't (scratch/) is removed again.
    writeFileSync(join(root, "scratch/s.ts"), "process.exit(3);\n");
    expect(runInTree(tree, join(root, "scratch/s.ts"), [], root)).toBe(3);
    expect(existsSync(join(tree, "scratch/s.ts"))).toBe(false);
    expect(() => runInTree(tree, join(dir, "elsewhere.ts"), [], root)).toThrow(/not a file of this checkout/);
  });
});

// Round 152: `at-commit <ref> node scripts/team-pages.ts --check` made the copy, ran nothing, and "BEHIND" wasn't in its output.
describe("at-commit's command line", () => {
  it("refuses a command that isn't behind --run, naming the form that runs it", () => {
    for (const words of ["abc node scripts/team-pages.ts --check", "abc npx vitest", "abc --run scripts/team-pages.ts --check", "abc --run scripts/team-pages.ts docs"]) expect(() => commandLine(words.split(" ")), words).toThrow(/^nothing was run: .*--run <script> -- <its args>\nusage: /);
    expect(() => commandLine(["abc", "--patch"])).toThrow(/patch/);
    for (const words of [[], ["abc", "--remove", "x"]]) expect(() => commandLine(words)).toThrow(/^usage: /);
  });

  it("hands what stands behind the -- to the script, options of its own names too", () => {
    const { ref, values, scriptArgs } = commandLine("abc --patch a --patch b --run x.ts -- --patch c --check".split(" "));
    expect([ref, values.patch, values.run, scriptArgs]).toEqual(["abc", ["a", "b"], "x.ts", ["--patch", "c", "--check"]]);
    expect(commandLine(["--remove", "x"]).values.remove).toBe("x");
  });
});

describe("at-commit --patch", () => {
  it("names the hunk that failed and the files the diff touches (round 12 friction point 1)", () => {
    const repo = join(dir, "repo");
    mkdirSync(join(repo, "src"), { recursive: true });
    const git = (...args: string[]) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd: repo, encoding: "utf8" });
    git("init", "-q");
    writeFileSync(join(repo, "src/view.ts"), "one\ntwo\nthree\n");
    git("add", ".");
    git("commit", "-qm", "base");
    // A diff made against other text than the commit has at that place.
    const diff = join(dir, "view.diff");
    writeFileSync(diff, ["diff --git a/src/view.ts b/src/view.ts", "--- a/src/view.ts", "+++ b/src/view.ts", "@@ -1,3 +1,3 @@", " one", "-TWO", "+2", " three", ""].join("\n"));
    expect(() => applyPatch(diff, repo, "HEAD", "0123456789abcdef")).toThrow(/the hunk\(s\) at src\/view\.ts at line 1 failed.*The diff touches src\/view\.ts/s);
    expect(readFileSync(join(repo, "src/view.ts"), "utf8")).toBe("one\ntwo\nthree\n");
    // An edits file (scripts/edit.ts) goes on like a diff (round 127, backlog theme 22: a variant needed three formats).
    const edits = join(dir, "edits.txt");
    writeFileSync(edits, "@@@ src/view.ts\n<<<<<<<\nTWO\n=======\n2\n>>>>>>>\n");
    expect(() => applyPatch(edits, repo, "HEAD", "0123456789abcdef")).toThrow(/edits\.txt doesn't apply on HEAD \(012345678\): .*doesn't match/);
    writeFileSync(edits, "@@@ src/view.ts\n<<<<<<<\ntwo\n=======\n2\n>>>>>>>\n");
    applyPatch(edits, repo, "HEAD", "0123456789abcdef");
    expect(readFileSync(join(repo, "src/view.ts"), "utf8")).toBe("one\n2\nthree\n");
  });
});

// Round 136: a copy edited by hand was given again as "with <the diff> applied", without a word.
describe("a patched copy made before", () => {
  it("is told by the files edited or added since its patches", () => {
    const repo = join(dir, "edited");
    mkdirSync(join(repo, "src"), { recursive: true });
    const git = (...args: string[]) => spawnSync("git", args, { cwd: repo, encoding: "utf8" });
    git("init", "-q");
    git("config", "user.name", "t");
    git("config", "user.email", "t@t");
    writeFileSync(join(repo, "src/view.ts"), "one\n");
    writeFileSync(join(repo, "src/other.ts"), "one\n");
    git("add", ".");
    git("commit", "-qm", "base");
    writeFileSync(join(repo, "src/view.ts"), "patched\n");
    const made = snapshotCommit(repo, { quiet: true }).commit;
    expect(editedSince(repo, made)).toBeNull();
    writeFileSync(join(repo, "src/other.ts"), "by hand\n");
    writeFileSync(join(repo, "src/new.ts"), "by hand\n");
    expect(editedSince(repo, made)).toMatch(/edited since: src\/new\.ts, src\/other\.ts; --remove it first for a fresh one$/);
  });
});

// Round 64 (the round-62-measure-reach report point 3): a copy with a constant set took a hand-made diff; --set makes
// the patch from measure's rewrite, at the commit, as a file at-commit's patch list takes (its hash names the copy).
describe("at-commit --set", () => {
  it("writes the constants' patch at a commit, which applies there; the same sets give the same file; a --patch's file is refused", () => {
    const repo = join(dir, "sets");
    mkdirSync(join(repo, "src"), { recursive: true });
    const git = (...args: string[]) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd: repo, encoding: "utf8" });
    git("init", "-q");
    writeFileSync(join(repo, "src/rule.ts"), ["// a rule", "export const END_MS = 500;", "const STEP = 2; // frames", "export function f() {", "  return END_MS + STEP;", "}", ""].join("\n"));
    git("add", ".");
    git("commit", "-qm", "base");
    const commit = git("rev-parse", "HEAD").stdout.trim();
    const file = setsPatchFile(commit, ["src/rule.ts:END_MS=800", "src/rule.ts:STEP=3"], [], undefined, repo);
    expect(file.startsWith(join(repo, "scratch", "at-sets"))).toBe(true);
    expect(readFileSync(file, "utf8")).toContain("-export const END_MS = 500;\n+export const END_MS = 800;\n");
    expect(readFileSync(file, "utf8")).toContain("+const STEP = 3; // frames\n");
    expect(git("apply", "--check", file).status).toBe(0);
    expect(setsPatchFile(commit, ["src/rule.ts:END_MS=800", "src/rule.ts:STEP=3"], [], undefined, repo)).toBe(file);
    expect(() => setsPatchFile(commit, ["src/rule.ts:NONE=1"], [], undefined, repo)).toThrow(/no one-line declaration `const NONE = …;`/);
    expect(() => setsPatchFile(commit, ["src/rule.ts:END_MS=500"], [], undefined, repo)).toThrow(/already has that value/);
    const patch = join(dir, "rule.diff");
    writeFileSync(patch, ["diff --git a/src/rule.ts b/src/rule.ts", "--- a/src/rule.ts", "+++ b/src/rule.ts", ""].join("\n"));
    expect(() => setsPatchFile(commit, ["src/rule.ts:END_MS=800"], [patch], undefined, repo)).toThrow(/a --patch changes src\/rule\.ts too/);
  });
});

// Round 56 (the round-55-rule-driver report point 3): a patched copy took the commit's own directory, and smoke's run at
// that commit threw on its local changes after a queue wait.
describe("at-commit's directories", () => {
  it("names a patched copy by its patches' hash, apart from the commit's plain copy, and the same patches the same way", () => {
    const [a, b] = [join(dir, "a.diff"), join(dir, "b.diff")];
    writeFileSync(a, "diff a\n");
    writeFileSync(b, "diff b\n");
    const root = "/r";
    expect(atDir("0123abcde", [], root)).toBe("/r/scratch/at/0123abcde");
    expect(atDir("0123abcde", [a], root)).toMatch(/^\/r\/scratch\/at\/0123abcde-p[0-9a-f]{8}$/);
    expect(atDir("0123abcde", [a], root)).toBe(atDir("0123abcde", [a], root));
    expect(atDir("0123abcde", [a], root)).not.toBe(atDir("0123abcde", [b], root));
    expect(patchesHash([a, b])).not.toBe(patchesHash([b, a]));
  });

  // Round 58 (the round-57-test-time report point 1): with-lock --at's and bench --at's copies are their own, so removing
  // one after its job never pulls smoke's or another ticket's copy of the same commit.
  it("gives a pinned copy a directory of its own per job, apart from the commit's plain copy", () => {
    const [a] = [join(dir, "a.diff")];
    writeFileSync(a, "diff a\n");
    expect(pinnedDir("lock", "0123abcde", [], 42, 0, "/r")).toBe("/r/scratch/at/lock-0123abcde-42");
    expect(pinnedDir("bench", "0123abcde", [a], 42, 1, "/r")).toMatch(/^\/r\/scratch\/at\/bench-0123abcde-p[0-9a-f]{8}-42-1$/);
    expect(pinnedDir("lock", "0123abcde", [], 42, 0, "/r")).not.toBe(atDir("0123abcde", [], "/r"));
  });
});

// Round 29 (round 28's own report point 2): a snapshot says when it was taken and what it took, counts only.
describe("snapshotCommit's lines", () => {
  it("names the time and the paths taken, and warns of a snapshots run in flight when tests/snapshots/ is dirty", () => {
    const at = "2026-12-02T00:00:00.000Z";
    expect(snapshotLines("0123456789abcdef", at, 3, 0, "started x, pid 1")).toEqual([`at-commit: snapshot 012345678 of the working tree taken ${at}: 3 path(s) differ from HEAD`]);
    const lines = snapshotLines("0123456789abcdef", at, 5, 2, "started x, pid 1");
    expect(lines[0]).toBe(`at-commit: snapshot 012345678 of the working tree taken ${at}: 5 path(s) differ from HEAD, 2 under tests/snapshots/`);
    expect(lines[1]).toMatch(/warning: tests\/snapshots\/ is dirty while a snapshots run is in flight \(started x, pid 1\)/);
    expect(snapshotLines("0123456789abcdef", at, 5, 2, null)).toHaveLength(1);
  });
});

describe("snapshotCommit", () => {
  it("keeps the data's pins in a copy of a commit, where links stand in for the submodules", () => {
    const repo = join(dir, "copy");
    mkdirSync(join(repo, "data"), { recursive: true });
    const git = (...args: string[]) => {
      const { status, stdout, stderr } = spawnSync("git", args, { cwd: repo, encoding: "utf8" });
      if (status !== 0) throw new Error(stderr);
      return stdout;
    };
    git("init", "-q");
    git("config", "user.name", "t");
    git("config", "user.email", "t@t");
    const pin = "a".repeat(40);
    for (const { path } of SUBMODULES) git("update-index", "--add", "--cacheinfo", `160000,${pin},${path}`);
    git("commit", "-q", "-m", "pins");
    for (const { path } of SUBMODULES) symlinkSync(dir, join(repo, path));
    writeFileSync(join(repo, "changed.txt"), "changed\n");
    const { commit, paths } = snapshotCommit(repo, { quiet: true });
    expect(paths).toBe(1);
    expect(git("ls-tree", "-r", commit).match(new RegExp(`160000 commit ${pin}`, "g"))).toHaveLength(SUBMODULES.length);
  });
});
