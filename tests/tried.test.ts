// docs/tried/ by what its diffs touch (scripts/tried.ts; round 20, the Liino report point 2: a tail-cut diff tried the
// same day was derived again and its file overwritten by name).
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { diskCommit } from "./helpers/disk.ts";
import { adoptTried, editsAt, newDiff, newSource, parseTried, rebasedHeader, refreshFromCommits, refreshTried, setsDiff, splitTried, touches, touchingText, TRIED_DIR, triedBase, triedDiffs, withoutEntry } from "../scripts/tried.ts";

describe("scripts/tried.ts", () => {
  const diffs = triedDiffs();

  it("finds a diff by its file, its function and a word of its header", () => {
    const d = parseTried("x.diff", ["A rule (2026-11-27): tried, dropped; reading unlogged-tails.", "", "diff --git a/packages/logs/src/replayrun.ts b/packages/logs/src/replayrun.ts", "--- a/packages/logs/src/replayrun.ts", "+++ b/packages/logs/src/replayrun.ts", "@@ -416,11 +416,16 @@ export function tailCuts(run: ReplayRun, fx: LogFixture) {", "-    const x = 1;", "+    const ownLanding = (h: LogHit) => true;", ""].join("\n"));
    expect([...d.files]).toEqual([["packages/logs/src/replayrun.ts", ["tailCuts", "ownLanding"]]]);
    expect(touches(d, "replayrun.ts")).toBe("packages/logs/src/replayrun.ts");
    expect(touches(d, "replayrun.ts:tailCuts")).toBe("packages/logs/src/replayrun.ts:tailCuts");
    expect(touches(d, "tailCuts")).toBe("packages/logs/src/replayrun.ts:tailCuts");
    expect(touches(d, "replayrun.ts:placeWith")).toBeNull();
    expect(touches(d, "unlogged-tails")).toBe("its header");
    expect(touches(d, "logcasts.ts")).toBeNull();
  });

  // Round 33 (the round-35-freezes report point 3): a change already in a WIP commit, its Base the range's base.
  it("takes a committed change with --commits <base>..<ref>, its Base the base", () => {
    const ids: Record<string, string> = { HEAD: "h".repeat(40), abc: "a".repeat(40), def: "d".repeat(40) };
    const r = (ref: string) => ids[ref] ?? `?${ref}`;
    expect(newSource("abc..def", r)).toEqual({ diffArgs: ["diff", ids["abc"], ids["def"]], base: ids["abc"] });
    expect(newSource("abc..", r)).toEqual({ diffArgs: ["diff", ids["abc"], ids["HEAD"]], base: ids["abc"] });
    expect(() => newSource("abc", r)).toThrow(/<base>\.\.<ref>/);
    // Round 56 (the round-55-laevatain report point 5): no ancestry needed; a held-back change (committed in abc,
    // reverted since) is HEAD..abc, the diff that puts it back on HEAD, Base HEAD; the help says so for new and refresh.
    expect(newSource("HEAD..abc", r)).toEqual({ diffArgs: ["diff", ids["HEAD"], ids["abc"]], base: ids["HEAD"] });
    const help = readFileSync(new URL("../scripts/tried.ts", import.meta.url), "utf8");
    expect(help).toMatch(/a held-back change, committed in <x> and\n\/\/ {5}reverted since, is `--commits HEAD\.\.<x>`/);
    expect(help).toMatch(/refresh <diff> --commits HEAD\.\.<the commit that had it>/);
  });

  // Round 152 (round 147 A's hand-back): files staged or not yet known to git were left out without a word.
  it("takes the working tree's change with its new and its staged files, and refuses paths without one", () => {
    const dir = mkdtempSync(join(tmpdir(), "tried-new-"));
    const git = (...args: string[]) => execFileSync("git", args, { cwd: dir, encoding: "utf8" });
    try {
      git("init", "-q");
      git("config", "user.email", "t@example.invalid");
      git("config", "user.name", "t");
      for (const name of ["edited", "staged", "same"]) writeFileSync(join(dir, `${name}.ts`), "1\n");
      git("add", ".");
      git("commit", "-q", "-m", "base");
      for (const name of ["edited", "staged", "new", "other"]) writeFileSync(join(dir, `${name}.ts`), "2\n");
      git("add", "staged.ts");
      const { diff, base } = newDiff({}, ["edited.ts", "staged.ts", "new.ts"], dir);
      expect(diff.match(/^diff --git a\/\S+/gm)?.map((line) => line.slice("diff --git a/".length))).toEqual(["edited.ts", "new.ts", "staged.ts"]);
      expect(base).toBe(git("rev-parse", "HEAD").trim());
      expect(git("status", "--porcelain")).toBe(" M edited.ts\nM  staged.ts\n?? new.ts\n?? other.ts\n");
      expect(() => newDiff({}, ["same.ts"], dir)).toThrow(/as HEAD at same\.ts/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // Round 34 (the round-36-error-kinds report point 2): a constant's value as a diff, without editing the tree.
  it("makes a --set constant's diff on a ref's file, as measure's --set does", () => {
    const d = setsDiff(["packages/logs/src/replayrun.ts:TAIL_CUT_ROUNDS=32"], diskCommit());
    expect(d).toMatch(/^diff --git a\/packages\/logs\/src\/replayrun\.ts b\/packages\/logs\/src\/replayrun\.ts/);
    expect(d).toMatch(/^-export const TAIL_CUT_ROUNDS = \d+;$/m);
    expect(d).toMatch(/^\+export const TAIL_CUT_ROUNDS = 32;$/m);
    expect(() => setsDiff(["packages/logs/src/replayrun.ts:NO_SUCH_CONSTANT=1"], diskCommit())).toThrow(/no one-line declaration/);
  });

  // Round 35 (the round-37-stage report point 2): an edits file's diff on a ref's files, the tree untouched.
  it("makes an edits file's diff on a ref's files (--edits)", () => {
    const dir = mkdtempSync(join(tmpdir(), "tried-edits-"));
    try {
      const f = join(dir, "edits-1.txt");
      writeFileSync(f, "@@@ packages/logs/src/replayrun.ts\n<<<<<<<\nexport const TAIL_CUT_ROUNDS = \n=======\nexport const TAIL_CUT_ROUNDS = 1 + \n>>>>>>>\n");
      const d = editsAt([f], diskCommit());
      expect(d).toMatch(/^diff --git a\/packages\/logs\/src\/replayrun\.ts b\/packages\/logs\/src\/replayrun\.ts\n--- a\//);
      expect(d).toMatch(/^\+export const TAIL_CUT_ROUNDS = 1 \+ \d+;$/m);
      writeFileSync(f, "@@@ packages/logs/src/replayrun.ts\n<<<<<<<\nno such text\n=======\nx\n>>>>>>>\n");
      expect(() => editsAt([f], diskCommit())).toThrow(/doesn't match/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("names round 19's tail diff for tailCuts (the episode)", () => {
    expect(touchingText(diffs, ["replayrun.ts:tailCuts"])).toContain("docs/tried/2026-11-27-tail-own-landing.diff");
  });

  // A `git diff > docs/tried/<existing>.diff` loses the header; `node scripts/tried.ts new` refuses an existing name.
  it("every tried diff has a header before its first diff and a line in docs/tried/README.md", () => {
    const readme = readFileSync(join(TRIED_DIR, "README.md"), "utf8");
    const bad = diffs.flatMap((d) => [...(d.header.length < 40 ? [`${d.name}: no header (what it does, its measure, why dropped)`] : []), ...(d.files.size === 0 ? [`${d.name}: no diff`] : []), ...(readme.includes(`(${d.name})`) ? [] : [`${d.name}: not linked in docs/tried/README.md`])]);
    expect(bad, "write the header above the first `diff --git` line and link the file in docs/tried/README.md (node scripts/tried.ts new <slug> -- <paths> writes the skeleton)").toEqual([]);
  });
});

describe("tried.ts rebasedHeader", () => {
  it("sets a Base line, or adds one under the first line", () => {
    expect(rebasedHeader("X (d): y.\n\nBase: abcdef1\n\nMore.\n", "1234567")).toBe("X (d): y.\n\nBase: 1234567\n\nMore.\n");
    expect(rebasedHeader("X (d): y.\n\nMore.\n", "1234567")).toBe("X (d): y.\n\nBase: 1234567\n\nMore.\n");
  });
});

// Round 21 (the tail-cut report point 2): a tried diff made again on the code as it is now, under the same header.
describe("tried.ts refresh", () => {
  it("re-applies a diff whose lines moved, keeps its header, and names a file whose hunk conflicts", () => {
    const dir = mkdtempSync(join(tmpdir(), "tried-refresh-"));
    const git = (...args: string[]) => execFileSync("git", args, { cwd: dir, encoding: "utf8" });
    try {
      git("init", "-q");
      git("config", "user.email", "t@example.invalid");
      git("config", "user.name", "t");
      mkdirSync(join(dir, "scratch"));
      writeFileSync(join(dir, ".gitignore"), "scratch/\n");
      const lines = Array.from({ length: 30 }, (_x, i) => `line ${i}`);
      writeFileSync(join(dir, "a.ts"), lines.join("\n") + "\n");
      git("add", ".");
      git("commit", "-q", "-m", "base");
      writeFileSync(join(dir, "a.ts"), lines.map((l, i) => (i === 20 ? "line 20 tried" : l)).join("\n") + "\n");
      // Round 25: its Base line (the commit it applies to), which a refresh moves to the ref.
      const base = git("rev-parse", "HEAD").trim();
      writeFileSync(join(dir, "scratch/x.diff"), `A rule (2026-11-27): tried.\n\nBase: ${base}\n\n` + git("diff"));
      expect(triedBase(readFileSync(join(dir, "scratch/x.diff"), "utf8"))).toBe(base);
      git("checkout", "-q", "--", "a.ts");
      // The code moves on: two lines above the hunk.
      writeFileSync(join(dir, "a.ts"), ["new 1", "new 2", ...lines].join("\n") + "\n");
      git("commit", "-q", "-am", "moved");
      const r = refreshTried(join(dir, "scratch/x.diff"), "HEAD", dir);
      expect(r.conflicts).toEqual([]);
      expect(splitTried(r.text as string).header).toBe(`A rule (2026-11-27): tried.\n\nBase: ${git("rev-parse", "HEAD").trim()}\n\n`);
      expect(r.text).toMatch(/@@ -20,7 \+20,7 @@/);
      // The hunk's own line changed on the ref: no refresh.
      writeFileSync(join(dir, "a.ts"), ["new 1", "new 2", ...lines.map((l, i) => (i === 20 ? "line 20 other" : l))].join("\n") + "\n");
      git("commit", "-q", "-am", "conflict");
      const c = refreshTried(join(dir, "scratch/x.diff"), "HEAD", dir);
      expect(c.text).toBeNull();
      expect(c.conflicts).toEqual(["a.ts"]);
      // Round 40 (the round-39-combo-hold report point 2): re-applied by hand and committed, then written back under
      // its name from the commits, its header kept and its Base the commit before.
      const conflictAt = git("rev-parse", "HEAD").trim();
      writeFileSync(join(dir, "a.ts"), ["new 1", "new 2", ...lines.map((l, i) => (i === 20 ? "line 20 other tried" : l))].join("\n") + "\n");
      writeFileSync(join(dir, "b.ts"), "not the diff's file\n");
      git("add", "a.ts", "b.ts");
      git("commit", "-q", "-m", "by hand");
      const h = refreshFromCommits(join(dir, "scratch/x.diff"), "HEAD~1..HEAD", dir);
      expect(splitTried(h.text).header).toBe(`A rule (2026-11-27): tried.\n\nBase: ${conflictAt}\n\n`);
      expect(h.text).toMatch(/^\+line 20 other tried$/m);
      expect(h.text).not.toMatch(/b\.ts/);
      expect(() => refreshFromCommits(join(dir, "scratch/x.diff"), "HEAD..HEAD", dir)).toThrow(/is empty/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
// Round 52 (the round-49-held-back report point 2): a diff's end of life, its README entry and mentions with it.
describe("tried.ts adopt", () => {
  it("drops a diff's README entry with its indented lines, nothing else", () => {
    const readme = ["# T", "", "- [a.diff](a.diff): one", "  two", "- [b.diff](b.diff): three", "  four", "", "end"].join("\n");
    expect(withoutEntry(readme, "a.diff")).toEqual({ text: ["# T", "", "- [b.diff](b.diff): three", "  four", "", "end"].join("\n"), removed: ["- [a.diff](a.diff): one", "  two"] });
    expect(withoutEntry(readme, "b.diff").text).toBe(["# T", "", "- [a.diff](a.diff): one", "  two", "", "end"].join("\n"));
    expect(withoutEntry(readme, "c.diff")).toEqual({ text: readme, removed: [] });
  });

  it("refuses a diff whose hunks aren't in the tree, else removes it and its entry and names its other mentions", () => {
    const dir = mkdtempSync(join(tmpdir(), "tried-adopt-"));
    const git = (...args: string[]) => execFileSync("git", args, { cwd: dir, encoding: "utf8" });
    try {
      git("init", "-q");
      git("config", "user.email", "t@example.invalid");
      git("config", "user.name", "t");
      mkdirSync(join(dir, "docs/tried"), { recursive: true });
      mkdirSync(join(dir, "docs/journal"), { recursive: true });
      writeFileSync(join(dir, ".gitignore"), "scratch/\n");
      writeFileSync(join(dir, "a.ts"), "one\ntwo\nthree\n");
      git("add", ".");
      git("commit", "-q", "-m", "base");
      writeFileSync(join(dir, "a.ts"), "one\ntwo tried\nthree\n");
      const body = git("diff");
      git("checkout", "-q", "--", "a.ts");
      writeFileSync(join(dir, "docs/tried/x.diff"), `A rule (2026-12-06): held back.\n\n${body}`);
      writeFileSync(join(dir, "docs/tried/README.md"), "# Tried\n\n- [x.diff](x.diff): the rule\n  more\n");
      writeFileSync(join(dir, "docs/open.md"), "tried: docs/tried/x.diff\n");
      writeFileSync(join(dir, "docs/journal/e.md"), "kept docs/tried/x.diff\n");
      git("add", ".");
      git("commit", "-q", "-m", "kept");
      const file = join(dir, "docs/tried/x.diff");
      // Not adopted yet: refused, nothing changed.
      const no = adoptTried(file, {}, dir);
      expect(no.applied).toBe(false);
      expect(existsSync(file)).toBe(true);
      // Adopted: a dry run changes nothing, the real one removes the diff and its entry; the journal is history.
      writeFileSync(join(dir, "a.ts"), "one\ntwo tried\nthree\n");
      const dry = adoptTried(file, { dryRun: true }, dir);
      expect(dry).toMatchObject({ applied: true, removed: ["- [x.diff](x.diff): the rule", "  more"], mentions: ["docs/open.md:1:tried: docs/tried/x.diff"] });
      expect(existsSync(file)).toBe(true);
      // Just refreshed, not committed (round 101: git rm refused it).
      writeFileSync(file, `A rule (2026-12-07): held back.\n\n${body}`);
      const yes = adoptTried(file, {}, dir);
      expect(yes.mentions).toEqual(["docs/open.md:1:tried: docs/tried/x.diff"]);
      expect(existsSync(file)).toBe(false);
      expect(readFileSync(join(dir, "docs/tried/README.md"), "utf8")).toBe("# Tried\n\n");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
