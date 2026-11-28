// Round 25 (the stage-SP report point 4): scripts/commit-hunks.ts stages and commits one function's hunks of a file.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { declarationSpans, hunksIn, zeroContextHunks } from "../scripts/commit-hunks.ts";

const BASE = ["export function a(): number {", "  return 1;", "}", "", "export const b = (): number => {", "  return 2;", "};", "", "function c(): number {", "  return 3;", "}", ""].join("\n");

describe("one function's hunks (scripts/commit-hunks.ts)", () => {
  it("finds declarations' spans by name: a function, a const holding one", () => {
    const s = declarationSpans(BASE, ["a", "b", "c"]);
    expect(Object.fromEntries(s)).toEqual({ a: { from: 1, to: 3 }, b: { from: 5, to: 7 }, c: { from: 9, to: 11 } });
  });

  it("takes the hunks inside a span, a deletion by its place", () => {
    const diff = ["diff --git a/x.ts b/x.ts", "--- a/x.ts", "+++ b/x.ts", "@@ -2 +2 @@", "-  return 1;", "+  return 10;", "@@ -6 +6 @@", "-  return 2;", "+  return 20;", "@@ -10 +9,0 @@", "-  return 3;"].join("\n");
    const { hunks } = zeroContextHunks(diff);
    expect(hunks.map((h) => [h.from, h.count])).toEqual([[2, 1], [6, 1], [9, 0]]);
    expect(hunksIn(hunks, [{ from: 5, to: 7 }]).map((x) => x.hunk.from)).toEqual([6]);
    expect(hunksIn(hunks, [{ from: 8, to: 11 }]).map((x) => x.hunk.from)).toEqual([9]);
  });

  it("commits only that function's change, the rest left in the working tree", () => {
    const dir = mkdtempSync(join(tmpdir(), "commit-hunks-"));
    const git = (...a: string[]) => execFileSync("git", a, { cwd: dir, encoding: "utf8" });
    try {
      git("init", "-q");
      git("config", "user.email", "t@example.invalid");
      git("config", "user.name", "t");
      writeFileSync(join(dir, "x.ts"), BASE);
      git("add", ".");
      git("commit", "-q", "-m", "base");
      writeFileSync(join(dir, "x.ts"), BASE.replace("return 1;", "return 10;").replace("return 2;", "return 20;"));
      writeFileSync(join(dir, "msg.txt"), "b alone\n");
      const r = spawnSync("node", [resolve(import.meta.dirname, "../scripts/commit-hunks.ts"), "x.ts", "--function", "b", "-F", "msg.txt"], { cwd: dir, encoding: "utf8" });
      expect(r.status, r.stderr).toBe(0);
      expect(git("show", "HEAD:x.ts")).toBe(BASE.replace("return 2;", "return 20;"));
      expect(readFileSync(join(dir, "x.ts"), "utf8")).toContain("return 10;");
      expect(git("diff", "--name-only")).toBe("x.ts\n");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
