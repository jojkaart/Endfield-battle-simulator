// Round 25 (the stage-SP report point 4): scripts/commit-hunks.ts stages and commits one function's hunks of a file.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { applyHunks, declarationSpans, editsStaging, fileErrors, hunksIn, importHunksFor, importSpans, zeroContextHunks } from "../scripts/commit-hunks.ts";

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

  // Round 29 (the round-30 team-buffs report point 1): an insertion left out above the chosen one (a new import) made
  // git apply place the chosen insertion at its working-tree line numbers, outside its loop (a0ede44 didn't compile).
  it("places a chosen insertion by the index's lines when an earlier hunk stays behind", () => {
    const dir = mkdtempSync(join(tmpdir(), "commit-hunks-"));
    const git = (...a: string[]) => execFileSync("git", a, { cwd: dir, encoding: "utf8" });
    const base = ["import { x } from \"./x.ts\";", "", "export function c(xs: number[]): number {", "  let s = 0;", "  for (const r of xs) {", "    s += r;", "  }", "  return s + x;", "}", ""].join("\n");
    const work = base.replace("import { x }", "import { y } from \"./y.ts\";\nimport { x }").replace("    s += r;", "    s += r;\n    s += r * 2;\n    s -= r;");
    try {
      git("init", "-q");
      git("config", "user.email", "t@example.invalid");
      git("config", "user.name", "t");
      writeFileSync(join(dir, "x.ts"), base);
      git("add", ".");
      git("commit", "-q", "-m", "base");
      writeFileSync(join(dir, "x.ts"), work);
      writeFileSync(join(dir, "msg.txt"), "c alone\n");
      const r = spawnSync("node", [resolve(import.meta.dirname, "../scripts/commit-hunks.ts"), "x.ts", "--function", "c", "-F", "msg.txt", "--no-typecheck"], { cwd: dir, encoding: "utf8" });
      expect(r.status, r.stderr).toBe(0);
      expect(git("show", "HEAD:x.ts")).toBe(base.replace("    s += r;", "    s += r;\n    s += r * 2;\n    s -= r;"));
      expect(readFileSync(join(dir, "x.ts"), "utf8")).toBe(work);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("typechecks a file's staged text with the rest of the repository as it is", () => {
    const root = resolve(import.meta.dirname, "..");
    const text = readFileSync(join(root, "scripts/commit-hunks.ts"), "utf8");
    expect(fileErrors(root, "scripts/commit-hunks.ts", text)).toEqual([]);
    expect(fileErrors(root, "scripts/commit-hunks.ts", `${text}\nexport const broken: number = notDeclaredAnywhere;\n`).join("\n")).toContain("notDeclaredAnywhere");
  });

  it("applies zero-context hunks by the old file's lines alone", () => {
    const old = ["a", "b", "c", "d"].join("\n");
    const diff = ["@@ -0,0 +1 @@", "+top", "@@ -2 +3,2 @@", "-b", "+B", "+B2", "@@ -4 +5,0 @@", "-d"].join("\n");
    const { hunks } = zeroContextHunks(diff);
    expect(applyHunks(old, hunks)).toBe(["top", "a", "B", "B2", "c"].join("\n"));
    expect(applyHunks(old, hunks.slice(1, 2))).toBe(["a", "B", "B2", "c", "d"].join("\n"));
    expect(applyHunks(old, hunks.slice(2))).toBe(["a", "b", "c"].join("\n"));
  });
});

// Round 31 (the round-32-control-end report point 5): a function that calls something new needs its import line's hunk.
describe("commit-hunks --with-imports", () => {
  const SRC = ['import { one } from "./one.ts";', 'import { two } from "./two.ts";', "", "export function a(): number {", "  return one();", "}", "", "export function b(): number {", "  return two();", "}", ""].join("\n");
  it("takes the import hunk that adds a name the chosen hunks use, not one another function's change needs", () => {
    const now = SRC.replace('import { one } from "./one.ts";', 'import { one, three } from "./one.ts";').replace('import { two } from "./two.ts";', 'import { two, four } from "./two.ts";').replace("  return one();", "  return one() + three();").replace("  return two();", "  return two() + four();");
    const diff = ["diff --git a/x.ts b/x.ts", "--- a/x.ts", "+++ b/x.ts", "@@ -1,2 +1,2 @@", '-import { one } from "./one.ts";', '-import { two } from "./two.ts";', '+import { one, three } from "./one.ts";', '+import { two, four } from "./two.ts";', "@@ -5 +5 @@", "-  return one();", "+  return one() + three();", "@@ -9 +9 @@", "-  return two();", "+  return two() + four();"].join("\n");
    const { hunks } = zeroContextHunks(diff);
    expect(importSpans(now)).toEqual([{ from: 1, to: 1 }, { from: 2, to: 2 }]);
    const inA = hunksIn(hunks, [declarationSpans(now, ["a"]).get("a") as { from: number; to: number }]).map((x) => x.hunk);
    expect(inA.map((h) => h.from)).toEqual([5]);
    // The two import lines are one hunk here: it adds `three` (a's) and `four` (b's), so it is taken; the typecheck decides.
    expect(importHunksFor(now, hunks, inA).map((h) => h.from)).toEqual([1]);
    // Split into two hunks (as git -U0 gives them when a line between is unchanged), only a's import is taken.
    const apart = zeroContextHunks(["@@ -1 +1 @@", '-import { one } from "./one.ts";', '+import { one, three } from "./one.ts";', "@@ -3 +3 @@", '-import { two } from "./two.ts";', '+import { two, four } from "./two.ts";', "@@ -6 +6 @@", "-  return one();", "+  return one() + three();"].join("\n")).hunks;
    const spaced = ['import { one, three } from "./one.ts";', "", 'import { two, four } from "./two.ts";', "", "export function a(): number {", "  return one() + three();", "}", ""].join("\n");
    expect(importHunksFor(spaced, apart, [apart[2] as (typeof apart)[number]]).map((h) => h.from)).toEqual([1]);
  });
});

// Round 68 (the round-66-engine report point 1): three points' edits shared files and one import line.
describe("commit-hunks --edits", () => {
  const P1 = ["@@@ x.ts", "<<<<<<<", 'import { one } from "./one.ts";', "=======", 'import { one, two } from "./one.ts";', ">>>>>>>", "<<<<<<<", "  return 1;", "=======", "  return two();", ">>>>>>>", "@@@ new y.ts", "<<<<<<<", "=======", "export const y = 1;", ">>>>>>>"].join("\n");
  const P2 = ["@@@ x.ts", "<<<<<<<", "  return 3;", "=======", "  return 30;", ">>>>>>>"].join("\n");
  const P3 = ["@@@ x.ts", "<<<<<<<", 'import { one, two } from "./one.ts";', "=======", 'import { one, two, three } from "./one.ts";', ">>>>>>>"].join("\n");
  const INDEX = ['import { one } from "./one.ts";', "export function a() {", "  return 1;", "}", "function c() {", "  return 3;", "}", ""].join("\n");
  const WORK = INDEX.replace("{ one }", "{ one, two, three }").replace("return 1;", "return two();").replace("return 3;", "return 30;");

  it("stages the index's text with one point's blocks, the others' changes left out", () => {
    const work: Record<string, string> = { "x.ts": WORK, "y.ts": "export const y = 1;\n" };
    const r = editsStaging([P1], (p) => (p === "x.ts" ? INDEX : undefined), (p) => work[p]);
    expect(r.errors).toEqual([]);
    expect(r.stages).toEqual([
      { path: "x.ts", text: INDEX.replace("{ one }", "{ one, two }").replace("return 1;", "return two();"), create: false },
      { path: "y.ts", text: "export const y = 1;\n", create: true },
    ]);
    // A block built on another point's uncommitted edit, or one the tree doesn't hold, is refused.
    expect(editsStaging([P3], () => INDEX, (p) => work[p]).errors[0]).toMatch(/^x\.ts: the block at line 2 doesn't match.*another point's uncommitted edit/);
    expect(editsStaging([P2], () => INDEX, () => INDEX).errors).toEqual(["x.ts: the block at line 2 is pending in the working tree: not applied there (edit.ts --status)"]);
  });

  it("commits one point's edits across files, the rest left in the working tree", () => {
    const dir = mkdtempSync(join(tmpdir(), "commit-hunks-edits-"));
    const git = (...a: string[]) => execFileSync("git", a, { cwd: dir, encoding: "utf8" });
    try {
      git("init", "-q");
      git("config", "user.email", "t@example.invalid");
      git("config", "user.name", "t");
      writeFileSync(join(dir, "x.ts"), INDEX);
      git("add", ".");
      git("commit", "-q", "-m", "base");
      writeFileSync(join(dir, "x.ts"), WORK);
      writeFileSync(join(dir, "y.ts"), "export const y = 1;\n");
      writeFileSync(join(dir, "p1.txt"), P1);
      writeFileSync(join(dir, "msg.txt"), "point 1\n");
      const run = (...args: string[]) => spawnSync("node", [resolve(import.meta.dirname, "../scripts/commit-hunks.ts"), ...args, "--no-typecheck"], { cwd: dir, encoding: "utf8" });
      // Round 89: the second --edits was dropped without a word; so was an option it doesn't know.
      writeFileSync(join(dir, "p2.txt"), P2);
      writeFileSync(join(dir, "p0.txt"), ["@@@ new z.ts", "<<<<<<<", "=======", "export const z = 1;", ">>>>>>>"].join("\n"));
      writeFileSync(join(dir, "z.ts"), "export const z = 1;\n");
      expect(run("--edits", "p2.txt", "--edits", "p0.txt", "--dry-run").stdout.match(/\S+\.ts(?=:)/g)).toEqual(["x.ts", "z.ts"]);
      expect(run("--edits", "p2.txt", "p0.txt", "--dry-run").stdout.match(/\S+\.ts(?=:)/g)).toEqual(["x.ts", "z.ts"]);
      // In the order given, however often --edits is said: the appends would swap otherwise.
      for (const n of ["a", "b", "c"]) writeFileSync(join(dir, `${n}.txt`), `@@@ order.ts\n<<<<<<< end\n// ${n}\n>>>>>>>\n`);
      writeFileSync(join(dir, "made.txt"), "@@@ new order.ts\n<<<<<<<\n=======\n// 0\n>>>>>>>\n");
      writeFileSync(join(dir, "order.ts"), "// 0\n// a\n// b\n// c\n");
      expect(run("--edits", "made.txt", "a.txt", "--edits", "b.txt", "--edits", "c.txt").status).toBe(0);
      expect(git("show", ":order.ts")).toBe("// 0\n// a\n// b\n// c\n");
      git("reset", "-q");
      rmSync(join(dir, "order.ts"));
      for (const args of [["--edits"], ["--edits", "p1.txt", "-F", ""], ["--edits", "p1.txt", "--function", "a"], ["x.ts"]]) expect(run(...args).status, args.join(" ")).toBe(2);
      const unknown = run("--edits", "p1.txt", "--dryrun");
      expect([unknown.status, unknown.stderr.split("\n")[0]]).toEqual([2, expect.stringMatching(/Unknown option '--dryrun'/)]);
      const r = run("--edits", "p1.txt", "-F", "msg.txt");
      expect(r.status, r.stderr).toBe(0);
      expect(git("show", "HEAD:x.ts")).toBe(INDEX.replace("{ one }", "{ one, two }").replace("return 1;", "return two();"));
      expect(git("show", "HEAD:y.ts")).toBe("export const y = 1;\n");
      expect(readFileSync(join(dir, "x.ts"), "utf8")).toBe(WORK);
      expect(git("diff", "--name-only")).toBe("x.ts\n");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
