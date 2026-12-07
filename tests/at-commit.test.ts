// scripts/at-commit.ts --run (misprediction-stats report point 3): a script of this checkout run against another
// commit's tree, copied to the same path there and put back after.

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { applyPatch, atDir, patchesHash, pinnedDir, runInTree, snapshotLines } from "../scripts/at-commit.ts";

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
