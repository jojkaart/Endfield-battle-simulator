// The safe path for text edits and its guards (improvement round 9: a multi-line `python3 -c` or a heredoc slipped
// through in three agent rounds of four, once writing a shell's empty command substitutions into a doc):
// scripts/edit.ts (exact replacements from an edits file), scripts/damaged-text.ts damagedText (the damage's shapes in
// a doc) and scripts/bash-guard.ts (the hook that refuses the forms).
import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { amendRefusal, chained, cleanMessage, commitParts, contentHash, droppedExportRefusal, exportedNames, freshMessageFile, guardCopy, importedNamesFrom, KEPT_RECORDS_ENV, LINT_PASS_FILE, lockedViewRefusal, namedFixtures, passRecord, pendingCostsRefusal, recentCommits, refusal, refusalText, staleMessage, typedSource, uncheckedCommitRefusal, unknownPathRefusal, viewLogsLeft, viewRoot, zmdlogsView, type RecentCommit } from "../scripts/bash-guard.ts";
import { cachedWork, cachedWorkLine, viewLockKind } from "../packages/cli/src/viewlock.ts";
import { REPLAYING } from "../packages/cli/src/commands/zmdlogs.ts";
import { damagedDocs } from "../scripts/check-links.ts";
import { damagedText } from "../scripts/damaged-text.ts";
import { applyEdits, editStatus, editsDiff, isEditsText, parseEdits, reverseEdits } from "../scripts/edit.ts";
import { tempRepo } from "./helpers/git-repo.ts";
import { testTimeout } from "./helpers/timeout.ts";
import { editsArgs } from "../scripts/measure.ts";

const B = "`";

describe("scripts/edit.ts", () => {
  it("replaces a part of one line: a name inside a long import (round 23, the team-SP report point 4)", () => {
    const line = `import { a, b, c, ${Array.from({ length: 40 }, (_, i) => `name${i}`).join(", ")} } from "./x.ts";`;
    const files = parseEdits(["@@@ x.ts", "<<<<<<<", "name7, name8,", "=======", "name7, engineReading, name8,", ">>>>>>>"].join("\n"));
    const { texts, errors } = applyEdits(files, () => `${line}\nconst y = 1;\n`);
    expect(errors).toEqual([]);
    expect(texts.get("x.ts")).toContain("name7, engineReading, name8,");
    expect(texts.get("x.ts")?.split("\n")).toHaveLength(3);
    // A part that repeats is refused, as a whole line is.
    expect(applyEdits(parseEdits(["@@@ x.ts", "<<<<<<<", "name", "=======", "x", ">>>>>>>"].join("\n")), () => line).errors[0]).toMatch(/matches 4\d times/);
  });

  const edits = [
    "comments outside blocks are ignored",
    "@@@ docs/a.md",
    "<<<<<<<",
    `the ${B}enemy-away${B} assumption ($x)`,
    "=======",
    `the ${B}enemy-away${B} reading ("away")`,
    ">>>>>>>",
    "<<<<<<< end",
    "=======",
    "an appended line",
    ">>>>>>>",
    "@@@ new docs/b.md",
    "<<<<<<<",
    "=======",
    "# B",
    ">>>>>>>",
  ].join("\n");

  it("applies exact replacements, appends and creates, taking backticks, $ and quotes as they are", () => {
    const files = parseEdits(edits);
    expect(files.map((f) => [f.path, f.create, f.blocks.map((b) => b.mode)])).toEqual([
      ["docs/a.md", false, ["once", "end"]],
      ["docs/b.md", true, ["once"]],
    ]);
    const read = (p: string) => (p === "docs/a.md" ? `x\nthe ${B}enemy-away${B} assumption ($x)\ny\n` : undefined);
    const { texts, errors } = applyEdits(files, read);
    expect(errors).toEqual([]);
    expect(texts.get("docs/a.md")).toBe(`x\nthe ${B}enemy-away${B} reading ("away")\ny\nan appended line\n`);
    expect(texts.get("docs/b.md")).toBe("# B\n");
  });

  it("writes nothing when a block misses or matches twice, and says where the nearest line is", () => {
    const files = parseEdits(["@@@ a.md", "<<<<<<<", "the old line", "=======", "new", ">>>>>>>", "<<<<<<<", "twice", "=======", "once", ">>>>>>>"].join("\n"));
    const { errors } = applyEdits(files, () => "the old  line\ntwice\ntwice\n");
    expect(errors).toEqual([`a.md: the block at line 2 doesn't match (nearest: line 1: the old  line)`, `a.md: the block at line 7 matches 2 times (give more context, or "<<<<<<< all")`]);
    expect(applyEdits(parseEdits(["@@@ a.md", "<<<<<<< all", "twice", "=======", "once", ">>>>>>>"].join("\n")), () => "twice twice\n").texts.get("a.md")).toBe("once once\n");
  });

  // Round 92: four options taken out of a script this way left four blank lines, one in its --help.
  it("deletes whole lines with their line break, and a part of a line alone", () => {
    const without = (text: string, ...old: string[]) => applyEdits(parseEdits(["@@@ a.ts", "<<<<<<< all", ...old, "=======", ">>>>>>>"].join("\n")), () => text).texts.get("a.ts");
    expect(without("a\nb\nc\n", "b")).toBe("a\nc\n");
    expect(without("a\nb\nc\n", "a", "b")).toBe("c\n");
    expect(without("a\nb", "b")).toBe("a\n");
    expect(without("a b\nc\n", " b")).toBe("a\nc\n");
    expect(without("x = b;\nb\nb;\n", "b")).toBe("x = ;\n;\n");
    expect(without("b\nb\nc\n", "b")).toBe("c\n");
  });

  // Round 40 (the round-36-friction-b report point 3): after a restart, which blocks the tree already has.
  it("says per block whether the tree has it applied, pending or neither, writing nothing", () => {
    const edits = parseEdits(["@@@ a.ts", "<<<<<<<", "const x = 1;", "=======", "const x = 2;", ">>>>>>>", "<<<<<<<", "f(a)", "=======", "f(a, b)", ">>>>>>>", "<<<<<<<", "gone", "=======", "here", ">>>>>>>", "<<<<<<< end", "// tail", "@@@ new b.ts", "<<<<<<<", "=======", "new file", ">>>>>>>"].join("\n"));
    const files: Record<string, string> = { "a.ts": "const x = 2;\nf(a)\n// tail\n" };
    expect(editStatus(edits, (p) => files[p]).map((s) => s.status)).toEqual(["applied", "pending", "neither", "applied", "pending"]);
    files["a.ts"] = "const x = 1;\nf(a, b)\n";
    files["b.ts"] = "new file\n";
    expect(editStatus(edits, (p) => files[p]).map((s) => s.status)).toEqual(["pending", "applied", "neither", "pending", "applied"]);
  });

  it("refuses a malformed block", () => {
    expect(() => parseEdits("<<<<<<<\nx\n=======\ny\n>>>>>>>")).toThrow(/before any "@@@ <path>"/);
    expect(() => parseEdits("@@@ a.md\n<<<<<<<\nx\n>>>>>>>")).toThrow(/no "=======" line/);
    expect(() => parseEdits("@@@ a.md\n<<<<<<<\nx\n=======\ny")).toThrow(/isn't closed/);
    expect(() => parseEdits("@@@ a.md\n<<<<<<<\n=======\ny\n>>>>>>>")).toThrow(/no old text/);
    // The markers' typo (round 10 friction point 4): the mode on its own line.
    expect(() => parseEdits("@@@ a.md\n<<<<<<<\nend\n=======\ny\n>>>>>>>")).toThrow(/did you mean "<<<<<<< end"/);
  });

  it("takes an end block without its \"=======\" (round 12 friction point 6: nothing to replace, so no separator)", () => {
    const [f] = parseEdits("@@@ a.md\n<<<<<<< end\ny\nz\n>>>>>>>");
    expect(f?.blocks).toEqual([{ mode: "end", old: "", new: "y\nz", line: 2 }]);
    expect(parseEdits("@@@ a.md\n<<<<<<< end\n=======\ny\nz\n>>>>>>>")[0]?.blocks).toEqual(f?.blocks);
  });

  it("closes an end block at the next \"@@@\" line or the file's end (round 21, round 20's own report point 2)", () => {
    const files = parseEdits("@@@ a.md\n<<<<<<< end\ny\n\n@@@ b.md\n<<<<<<< end\nz\n\n");
    expect(files.map((f) => [f.path, f.blocks.map((b) => b.new)])).toEqual([["a.md", ["y"]], ["b.md", ["z"]]]);
    // A replacing block still needs its closer.
    expect(() => parseEdits("@@@ a.md\n<<<<<<<\nx\n=======\ny\n@@@ b.md")).toThrow(/inside the block/);
  });

  // Round 66, the round-64-lint-premerge-friction report point 1: an append of for-the-lead prose, whose fenced blocks
  // name CLAUDE.md, was closed at its first fenced "@@@ CLAUDE.md" line and the rest applied to CLAUDE.md.
  it("takes a fence's lines as text in an end block, so an appended for-the-lead block touches only the named file", () => {
    const prose = ["## Proposal", "", "```", "@@@ CLAUDE.md", "<<<<<<<", "old line", "=======", "new line", ">>>>>>>", "```", "", "after"];
    const files = parseEdits(["@@@ docs/for-the-lead/x.md", "<<<<<<< end", ...prose, "", "@@@ b.md", "<<<<<<< end", "z"].join("\n"));
    expect(files.map((f) => f.path)).toEqual(["docs/for-the-lead/x.md", "b.md"]);
    expect(files[0]?.blocks.map((b) => b.new)).toEqual([prose.join("\n")]);
    const { texts } = applyEdits(files, (p) => (p === "CLAUDE.md" ? "old line\n" : "x\n"));
    expect([...texts.keys()]).toEqual(["docs/for-the-lead/x.md", "b.md"]);
    // A created file's blocks too; a fence left open is named.
    expect(parseEdits(["@@@ new n.md", "<<<<<<<", "=======", "```", ">>>>>>>", "```", ">>>>>>>"].join("\n"))[0]?.blocks[0]?.new).toBe("```\n>>>>>>>\n```");
    expect(() => parseEdits("@@@ a.md\n<<<<<<< end\n```\n@@@ CLAUDE.md\n")).toThrow(/fence opened at line 3 is still open/);
  });

  // Round 66, the round-64-measure-identity-friction report point 2: a merge's conflict region read as the delimiters.
  it("refuses a git conflict marker under the default markers, and takes any text between the @@ markers", () => {
    const region = ["<<<<<<< HEAD", 'import { a } from "./a.ts";', "=======", 'import { b } from "./b.ts";', ">>>>>>> main"];
    expect(() => parseEdits(["@@@ x.ts", "<<<<<<<", ...region, "=======", "both", ">>>>>>>"].join("\n"))).toThrow(/line 3: "<<<<<<< HEAD" .* git conflict marker's shape: .*"@@<"/);
    expect(() => parseEdits(["@@@ x.ts", "<<<<<<<", "a", "=======", "b", "=======", "c", ">>>>>>>"].join("\n"))).toThrow(/line 6: "=======" .*conflict marker/);
    expect(() => parseEdits(["@@@ x.ts", "<<<<<<<", "a", "||||||| base", "=======", "c", ">>>>>>>"].join("\n"))).toThrow(/line 4/);
    const files = parseEdits(["@@@ x.ts", "@@<", ...region, "@@=", "both", "@@@ y.ts", "@@>", "@@< end", "tail", "@@>"].join("\n"));
    expect(files).toEqual([{ path: "x.ts", create: false, blocks: [{ mode: "once", old: region.join("\n"), new: "both\n@@@ y.ts", line: 2 }, { mode: "end", old: "", new: "tail", line: 12 }] }]);
    const text = `${region.join("\n")}\nrest\n`;
    expect(applyEdits(files.slice(0, 1).map((f) => ({ ...f, blocks: f.blocks.slice(0, 1) })), () => text).texts.get("x.ts")).toBe("both\n@@@ y.ts\nrest\n");
    expect(() => parseEdits("@@@ x.ts\n@@<\na\n@@=\nb\n")).toThrow(/isn't closed \("@@>"\)/);
  });

  // Round 35 (the round-37-stage report point 2): an edits file as a diff, nothing written; measure's options take it.
  it("makes a diff git apply takes from an edits file, a new file included, the files read untouched", () => {
    const dir = mkdtempSync(join(tmpdir(), "edits-diff-"));
    const files: Record<string, string> = { "src/a.ts": "const A = 1;\nconst B = `x`;\n", "src/c.ts": "keep\n" };
    const read = (p: string) => files[p];
    const edits = ["@@@ src/a.ts", "<<<<<<<", "const B = `x`;", "=======", "const B = `y`;", "const C = 3;", ">>>>>>>", "@@@ new src/n.ts", "<<<<<<< end", "new file", ""].join("\n");
    const r = editsDiff(edits, read, dir);
    expect(r.errors).toEqual([]);
    expect(r.diff).toMatch(/^diff --git a\/src\/a\.ts b\/src\/a\.ts\n--- a\/src\/a\.ts\n\+\+\+ b\/src\/a\.ts\n@@ /);
    expect(r.diff).toContain("diff --git a/src/n.ts b/src/n.ts\nnew file mode 100644\n--- /dev/null\n+++ b/src/n.ts\n");
    for (const [p, t] of Object.entries(files)) {
      mkdirSync(join(dir, "src"), { recursive: true });
      writeFileSync(join(dir, p), t);
    }
    writeFileSync(join(dir, "x.diff"), r.diff);
    expect(spawnSync("git", ["apply", "x.diff"], { cwd: dir, encoding: "utf8" }).stderr).toBe("");
    expect([readFileSync(join(dir, "src/a.ts"), "utf8"), readFileSync(join(dir, "src/n.ts"), "utf8")]).toEqual(["const A = 1;\nconst B = `y`;\nconst C = 3;\n", "new file\n"]);
    expect(editsDiff("@@@ src/a.ts\n<<<<<<<\nnot there\n=======\ny\n>>>>>>>\n", read, dir).errors[0]).toMatch(/doesn't match/);
    // A docs/for-the-lead file has words above its blocks; a diff of an edits file is a diff.
    expect([edits, `Why.\n\n${edits}`, r.diff, `diff --git a/e.txt b/e.txt\n--- a/e.txt\n+++ b/e.txt\n@@ -1 +1 @@\n @@@ src/a.ts\n-x\n+@@@ src/b.ts\n`].map(isEditsText)).toEqual([true, true, false, false]);
    // measure's --variant-patch and --patch: an edits file becomes its diff's path, a diff stays.
    const [ef, bad, diff] = ["edits-1.txt", "bad.txt", "x.diff"].map((n) => join(dir, n)) as [string, string, string];
    writeFileSync(ef, edits);
    const out = editsArgs(["--logs", "c28e", "--variant-patch", ef, `--patch=${ef}`, "--variant-patch", diff], read, join(dir, "patches"));
    expect(out.slice(0, 3)).toEqual(["--logs", "c28e", "--variant-patch"]);
    expect(out[4]).toBe("--patch");
    expect([out[3], out[5]].map((f) => readFileSync(f as string, "utf8"))).toEqual([r.diff, r.diff]);
    expect(out.slice(6)).toEqual(["--variant-patch", diff]);
    writeFileSync(bad, "@@@ src/a.ts\n<<<<<<<\nnot there\n=======\ny\n>>>>>>>\n");
    expect(() => editsArgs(["--patch", bad], read, dir)).toThrow(/--patch .*bad\.txt: .*doesn't match/);
  });
});

describe("a shell substitution's damage in a doc", () => {
  it("finds the shapes the shell leaves of code spans: double spaces, (), a space before punctuation, an empty span", () => {
    // "the `enemy-away` assumption (`away`), read `x`." with each span run as a command that printed nothing:
    const damaged = ["the  assumption (), read .", "an empty `` span", "fine `code  spaced` and (a) call() and [x]()"];
    expect(damagedText(damaged.join("\n")).map((d) => [d.line, d.why])).toEqual([
      [1, "two spaces between words"],
      [2, "an empty code span"],
    ]);
    expect(damagedText("a `` ` `` double span\n```\nfenced  block\n```\n| a  table |\n| row  |")).toEqual([]);
    expect(damagedText("a span `over\ntwo  lines` is code")).toEqual([]);
    // A merge's conflict markers (round 15: docs/roadmap.md had one).
    expect(damagedText("text\n>>>>>>> 9e1904d\nmore").map((d) => d.why)).toEqual(["a merge's conflict marker"]);
    expect(damagedText("<<<<<<< HEAD").map((d) => d.why)).toEqual(["a merge's conflict marker"]);
  });

  it("no doc in the repository has any (scripts/check-links.ts prints them)", () => {
    expect(damagedDocs().map((d) => `${d.file}:${d.line}: ${d.why}: ${d.text}`)).toEqual([]);
  });
});

describe("scripts/bash-guard.ts", () => {
  it("refuses a heredoc and an inline script over lines or with a backtick", () => {
    expect(refusal("cat > scratch/x.py <<'EOF'\nprint(1)\nEOF")).toMatch(/a heredoc/);
    for (const c of ["cat <<EOF\nx\nEOF", "cat <<-EOF > a\n\tx\n\tEOF", 'python3 - <<"X" && ls\nprint(1)\nX', "grep -n '1 << x' a.rs\ncat << EOF > b\ny\nEOF", "bash -c $'cat <<EOF\\nx\\nEOF'", "eval \"$(printf 'cat <<EOF\\012hi\\x0aEOF')\""]) expect(refusal(c), c).toMatch(/a heredoc/);
    // Round 110 (the round-87-lean-core report point 7): a shift in one line of bit-mask code.
    for (const c of ["sed -i 's/(1 << opOf.get(x))/(1 << op)/' a.rs", "grep -n '<<' 'a.rs'", "rg 'mask << bit' packages/lean/core/src"]) expect(refusal(c), c).toBeUndefined();
    expect(refusal("python3 -I -c \"import sys\nprint(1)\"")).toMatch(/several lines/);
    expect(refusal(`python3 -c "s = s.replace('${B}x${B}', 'y')"`)).toMatch(/backtick/);
    expect(refusal("node -e \"a\nb\"")).toMatch(/several lines/);
    expect(refusal("bash -c 'a\nb'")).toMatch(/several lines/);
    expect(refusal("git commit -q -m \"title\n\nbody\" -- a.ts")).toMatch(/multi-line commit message/);
    expect(refusal(`git commit -m "the ${B}x${B} view" -- a.ts`)).toMatch(/backtick the shell would run/);
    expect(refusal(`echo "${B}date${B}" > a.md`)).toMatch(/backtick the shell would run/);
    // A sed insertion the harness's worktree check refuses (round 15): the refusal names the Edit tool first.
    expect(refusal("sed -i '288a\\ a new line' packages/logs/src/x.ts")).toMatch(/a sed insertion .*the Edit tool/);
    expect(refusal("sed -i 's/a/b/' packages/logs/src/x.ts")).toBeUndefined();
    // Round 35 (the round-34-friction report point 3): beside another expression with a `|`, at $ or a /regex/.
    expect(refusal("sed -i -e '8s|a|b|' -e '108a\\  expect(1);' tests/kit-kay.test.ts")).toMatch(/a sed insertion/);
    expect(refusal("sed -i '$a\\ last' a.ts")).toMatch(/a sed insertion/);
    expect(refusal("sed -i '/^import/i\\ first' a.ts")).toMatch(/a sed insertion/);
    expect(refusal("sed -i 's/x/a\\/b/; s|c|d|' a.ts")).toBeUndefined();
    expect(refusal("sed -n '8,12p' a.ts")).toBeUndefined();
  });

  it("lets a backtick in single quotes or escaped through", () => {
    expect(refusal(`grep -n '${B}x${B}' docs/a.md`)).toBeUndefined();
    expect(refusal(`echo "a \\${B}b\\${B}"`)).toBeUndefined();
  });

  it("lets plain commands through", () => {
    for (const c of ["python3 -I scratch/patch.py", "python3 -I -c \"print(1)\"", "node scratch/x.ts --flag", "node scripts/edit.ts scratch/e.txt", "git commit -F scratch/msg.txt -- docs", "npx vitest run tests/x.test.ts -t \"a << b\"".replace("<< b", "<<1"), "echo $((1 << 2))", "bash scratch/x.sh"]) expect(refusal(c), c).toBeUndefined();
  });

  it("refuses a job started with &, and no other use of the sign", () => {
    for (const c of ["node scratch/a.ts 5 &", "node a.ts & node b.ts & wait", "node a.ts > a.log 2>&1 &", "(sleep 5; ls)&", "nohup node a.ts&", "node a.ts & # later", "ls\nnode a.ts &\nls"]) expect(refusal(c), c).toMatch(/^a job started with &/);
    for (const c of ["ls && ls", "ls 2>&1 | tail", "ls &> a.log", "ls &>> a.log", "ls >& a.log", "ls |& tail", "cat <&3", "rg 'a & b' docs", 'rg "a & b" docs', "echo a \\& b", "ls # a & b", "curl 'http://x/?a=1&b=2'", "echo a#b && ls", "echo $((5 & 3))", "echo $(( (a & b) | (c & (d | 1)) ))", "if (( x & 1 )); then ls; fi", "case $x in a) ls ;& b) ls ;;& c) ls ;; esac", 'echo "$(rg "a & b" docs)"', 'echo "$(rg "(a & b)" docs) $(ls)"']) expect(refusal(c), c).toBeUndefined();
  });

  // Round 32 (the round-33-stages report point 1): `ls … | head` on the raw-detail cache printed hold-out battle ids.
  it("refuses a command naming the raw-detail cache or a hold-out path, but not an excluding pathspec", () => {
    const cache = "node_modules/.cache/efsim/zmdlogs";
    const ho = ["fixtures", "holdout"].join("/");
    const verdicts = "tests/snapshots/log-verdicts-holdout.json";
    for (const c of [`ls ${cache} | head`, `jq '.x' ${cache}/btl_upload_1.json`, "find / -name 'btl_upload_*'", "ls -R node_modules/.cache", "find node_modules/.cache/efsim -name x", `ls ${ho}`, `git diff --stat -- ${ho}`, `cat ${verdicts}`, `git show HEAD:${verdicts}`, `git commit -F m.txt -- ${ho}`, `git add ${ho} && git commit -F m.txt`])
      expect(refusal(c), c).toMatch(/raw-detail cache|hold-out path/);
    for (const c of [`git status -- . ':!${ho}'`, `git diff --stat main -- . ':(exclude)${ho}'`, `git add ${ho}`, `git commit -q -F m.txt -- ${ho}`, `git checkout main -- ${verdicts}`, "ls node_modules/.cache/efsim/", "du -sh node_modules/.cache", "ls node_modules/.cache/efsim/pins/1.6", "grep -r --exclude-dir=holdout --exclude='*holdout*' x tests", "node scripts/accuracy.ts --compare main"])
      expect(refusal(c), c).toBeUndefined();
  });

  // Round 60 (the round-59-rule-driver report point 4): the verdict file named only to leave it out.
  it("lets the verdict file through inside an excluding pathspec, never as a positive path beside one", () => {
    const ho = ["fixtures", "holdout"].join("/");
    const verdicts = "tests/snapshots/log-verdicts-holdout.json";
    for (const c of [`git status --short -- . ':!${ho}' ':!${verdicts}'`, `git diff --stat main -- . ':(exclude)${verdicts}'`, `git diff --name-only -- tests/snapshots ":^${verdicts}"`, `git status -- . ':(exclude,glob)${verdicts}'`, `grep -r --exclude='${verdicts}' x tests`])
      expect(refusal(c), c).toBeUndefined();
    for (const c of [`git diff -- ':!${ho}' ${verdicts}`, `git status -- ':!x' ${ho}`, `cat ':!a' ${verdicts}`, `git diff -- ':(glob)${verdicts}'`])
      expect(refusal(c), c).toMatch(/hold-out path/);
    expect(refusal(`cat ${verdicts}`)).toMatch(/':!tests\/snapshots\/log-verdicts-holdout\.json'/);
    // Round 64 (the round-63-gilberta-camille report point 4): a lone commit naming it is told the form that passes.
    const commit = `git commit -F scratch/msg.txt -- ${verdicts} docs/accuracy.md`;
    const quiet = `git commit -q -F scratch/msg.txt -- ${verdicts} docs/accuracy.md`;
    expect(refusal(commit)).toBe(`a git commit naming a hold-out path (log-verdicts-holdout.json) that prints its file list (CLAUDE.md, the hold-out paragraph). The same commit passes quiet, in a call of its own: ${quiet}`);
    expect(refusal(quiet)).toBeUndefined();
    expect(refusal(`git add x && ${commit}`)).toMatch(/^a command naming a hold-out path/);
  });

  // Round 54 (the round-52-tools report point 4): a search of source files for the folder's name reads no hold-out.
  it("lets a grep or rg of source files search for the hold-out folder's name, never read the folder", () => {
    const ho = ["fixtures", "holdout"].join("/");
    const verdicts = "tests/snapshots/log-verdicts-holdout.json";
    for (const c of [`grep -n '${ho}' scripts/measure.ts`, `rg -n "${ho}" scripts/accuracy.ts scripts/identity.ts`, `grep -n -e '${ho}/' -C 2 scripts/measure.ts`, `rg 'log-verdicts-holdout.json' scripts/snapshots.ts CLAUDE.md`])
      expect(refusal(c), c).toBeUndefined();
    for (const c of [`grep -rn '${ho}' scripts`, `grep x ${ho}/a.json`, `rg '${ho}' ${verdicts}`, `grep -n '${ho}' scripts/measure.ts | head`, `rg '${ho}' scripts/a.ts && ls ${ho}`, `rg '${ho}' -g '*.json' scripts/a.ts`, `grep '${ho}' ${ho}.json`, `cat scripts/a.ts ${ho}/x.json`, `grep x tests/slow/pending-costs.json ${ho}`])
      expect(refusal(c), c).toMatch(/hold-out path/);
  });

  // Round 52 (the round-50-tools report point 1): pending-costs.json's versions before its rekeying name hold-outs.
  it("refuses a diff, show or log -p that would print pending-costs.json from before its rekeying, never a stat or an excluding pathspec", () => {
    // A history: old (before), rekey (the rekeying commit), new (after; touched the file), late (after; didn't).
    const before = new Set(["old", "rekey"]);
    const touched = new Set(["old", "rekey", "new"]);
    const git = {
      commit: (r: string) => (["old", "rekey", "new", "late"].includes(r) ? r : r === "HEAD" ? "late" : r === "main" ? "new" : undefined),
      beforeRekey: (c: string) => before.has(c),
      touching: (revs: readonly string[], limits: readonly string[]) => (limits.includes("-n") ? ["new"] : revs.length && revs.every((r) => r.startsWith("rekey.."))) ? ["new"] : ["new", "rekey", "old"],
      touches: (c: string) => touched.has(c),
      mergeBase: () => "rekey",
    };
    expect(pendingCostsRefusal("git show rekey", git)).toMatch(/12a7f86.*':!tests\/slow\/pending-costs.json'/);
    expect(pendingCostsRefusal("git show rekey --stat", git)).toBeUndefined();
    expect(pendingCostsRefusal("git show rekey -- scripts", git)).toBeUndefined();
    expect(pendingCostsRefusal("git show new", git)).toBeUndefined();
    expect(pendingCostsRefusal("git show late", git)).toBeUndefined();
    expect(pendingCostsRefusal("git show old:tests/slow/pending-costs.json", git)).toMatch(/rekeying/);
    expect(pendingCostsRefusal("git show HEAD:tests/slow/pending-costs.json", git)).toBeUndefined();
    expect(pendingCostsRefusal("git diff old HEAD -- tests", git)).toMatch(/rekeying/);
    expect(pendingCostsRefusal("git diff old..late", git)).toMatch(/rekeying/);
    expect(pendingCostsRefusal("git diff old HEAD -- . ':!tests/slow/pending-costs.json'", git)).toBeUndefined();
    expect(pendingCostsRefusal("git diff old HEAD -- scripts/x.ts", git)).toBeUndefined();
    expect(pendingCostsRefusal("git diff old HEAD --name-only", git)).toBeUndefined();
    expect(pendingCostsRefusal("git diff new HEAD", git)).toBeUndefined();
    expect(pendingCostsRefusal("git diff", git)).toBeUndefined();
    expect(pendingCostsRefusal("git diff main...HEAD", git)).toMatch(/rekeying/);
    expect(pendingCostsRefusal("git log -p", git)).toMatch(/rekeying/);
    expect(pendingCostsRefusal("git log -p -n 1", git)).toBeUndefined();
    expect(pendingCostsRefusal("git log -p rekey..HEAD", git)).toBeUndefined();
    expect(pendingCostsRefusal("git log -p -- 'tests/*.json'", git)).toMatch(/rekeying/);
    expect(pendingCostsRefusal("git log --oneline", git)).toBeUndefined();
    expect(pendingCostsRefusal("git status", git)).toBeUndefined();
  });

  it("says a refused chained call ran nothing (round 16, round 15's own report point 1)", () => {
    const heredoc = "cat > a <<'EOF'\nx\nEOF";
    expect(chained(`node scripts/edit.ts e.txt && ${heredoc}`)).toBe(true);
    expect(chained("node scripts/edit.ts e.txt | head")).toBe(true);
    expect(chained("grep -n 'a && b; c | d' docs/x.md")).toBe(false);
    expect(chained("node scripts/edit.ts e.txt")).toBe(false);
    expect(refusalText(`node scripts/edit.ts e.txt && ${heredoc}`, "a heredoc.")).toMatch(/Nothing in this call ran, its other commands included/);
    expect(refusalText("echo \"`date`\"", "a backtick.")).not.toMatch(/Nothing in this call ran/);
  });

  it("refuses a commit whose message file still holds the last commit's message (round 18, round 17's own report point 1)", () => {
    const messageFile = (command: string) => commitParts(command)[0]?.messageFile;
    expect(messageFile("git commit -F scratch/msg.txt -- docs")).toBe("scratch/msg.txt");
    expect(messageFile("git commit -q --file=scratch/m.txt -- a")).toBe("scratch/m.txt");
    expect(messageFile("git commit -qF 'scratch/m 2.txt'")).toBe("scratch/m 2.txt");
    expect(messageFile("git log -F x")).toBeUndefined();
    expect(messageFile("git commit -m title -- a")).toBeUndefined();
    const head = "Totals: share per line\n\nbody\n\nCo-Authored-By: x\n";
    const recent = (message: string, more: readonly Partial<RecentCommit>[] = []): RecentCommit[] => [{ hash: "aaa1111", message, merge: false }, ...more.map((c, i) => ({ hash: `bbb${i}`, message: "Older\n", merge: false, ...c }))];
    expect(staleMessage("scratch/msg.txt", head.trim() + "\n", recent(head))).toMatch(/still holds the last commit's message \(git log -1, aaa1111\)/);
    // Round 64 (the round-63-estella-akekuri report point 6): the Write tool needs a Read first; or a new file.
    // Round 71 (the round-70-measure-records report point 7): a new file first, which the Write tool takes unread.
    expect(staleMessage("scratch/msg.txt", head, recent(head))).toMatch(/write this commit's message into a new file, scratch\/msg-2\.txt \(the Write tool takes a new file without a Read\), and commit with -F that; or Read scratch\/msg\.txt, then Write into it/);
    expect(staleMessage("scratch/msg.txt", head, recent(head), { fresh: "scratch/msg-4.txt" })).toMatch(/into a new file, scratch\/msg-4\.txt/);
    const taken = new Set(["scratch/msg-2.txt", "scratch/msg-3.txt"]);
    expect([freshMessageFile("scratch/msg.txt", (f) => taken.has(f)), freshMessageFile("scratch/msg-3.txt", (f) => taken.has(f)), freshMessageFile("m", () => false)]).toEqual(["scratch/msg-4.txt", "scratch/msg-4.txt", "m-2"]);
    expect(staleMessage("scratch/msg.txt", "Another change\n", recent(head))).toBeUndefined();
    expect(staleMessage("scratch/msg.txt", "  \n", recent(head))).toBeUndefined();
    // Round 70 (the round-68-tests-reach report point 3, the round-68-unaided report point 4): the same message after
    // git's cleanup (trailing blanks, doubled blank lines, # lines), an earlier commit's subject.
    expect(cleanMessage("Subject  \r\n\n\n\nbody \n# a comment\n")).toBe("Subject\n\nbody");
    expect(staleMessage("scratch/msg.txt", "Totals: share per line   \n\n\n\nbody\n\nCo-Authored-By: x\n", recent(head))).toMatch(/still holds the last commit's message/);
    expect(staleMessage("scratch/msg.txt", "For the lead: lines\n\nother body\n", recent(head, [{}, { message: "For the lead: lines\n\nbody\n" }]))).toMatch(/still holds bbb1's subject \("For the lead: lines"\), one of the branch's last 10 commits/);
    expect(staleMessage("scratch/msg.txt", "Merge main into x\n", recent(head, [{ message: "Merge main into x\n", merge: true }]))).toBeUndefined();
    expect(staleMessage("scratch/msg.txt", head, recent(head), { amend: true })).toBeUndefined();
  });

  it("reads the branch's last commits for the stale-message check from one git log", () => {
    const dir = mkdtempSync(join(tmpdir(), "guard-recent-"));
    const git = (...args: string[]) => spawnSync("git", args, { cwd: dir, encoding: "utf8", env: { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" } });
    git("init", "-q");
    writeFileSync(join(dir, "a.txt"), "1");
    git("add", "a.txt");
    git("commit", "-q", "-m", "First\n\nbody one");
    writeFileSync(join(dir, "a.txt"), "2");
    git("commit", "-q", "-a", "-m", "Second");
    const got = recentCommits(dir);
    expect(got.map((c) => [cleanMessage(c.message), c.merge])).toEqual([["Second", false], ["First\n\nbody one", false]]);
    expect(staleMessage("msg.txt", "First\n", got)).toMatch(/still holds .*'s subject \("First"\)/);
    // Round 110 (the round-84-a-lint-guard-records report point 3): the guard refused a new message written before the
    // previous commit; one that still holds an earlier commit's is refused at whatever time.
    const guard = join(import.meta.dirname, "..", "scripts", "bash-guard.ts");
    const check = (text: string) => {
      writeFileSync(join(dir, "msg.txt"), text);
      utimesSync(join(dir, "msg.txt"), 1000, 1000);
      return spawnSync(process.execPath, [guard, "--check", "git commit -F msg.txt -- a.txt"], { cwd: dir, encoding: "utf8" }).stdout;
    };
    expect(check("Third\n")).toBe("ok\n");
    expect(check("First\n\nbody one\n")).toMatch(/^refused: .*'s subject \("First"\)/);
    expect(check("Second\n")).toMatch(/^refused: .*still holds the last commit's message/);
    // The second commit of a call too.
    expect(spawnSync(process.execPath, [guard, "--check", "git commit -m Third -- a.txt; git -C . commit -F msg.txt -- a.txt"], { cwd: dir, encoding: "utf8" }).stdout).toMatch(/still holds the last commit's message/);
  });

  // Round 60 (the round-58-lock-and-test-tools report points 1 and 2).
  it("refuses a commit by pathspec of a path git doesn't know, and of TypeScript no passing lint:changed checked as it stands", () => {
    const part = { paths: [], noVerify: false, amend: false, only: false, all: false, include: false, added: [], unstaged: [] };
    const file = { ...part, messageFile: "m" };
    expect(commitParts("git commit -F m -- scripts/a.ts 'docs/b c.md' 2>&1")).toEqual([{ ...file, paths: ["scripts/a.ts", "docs/b c.md"] }]);
    expect(commitParts("git commit --no-verify -F m a.ts > x.txt")).toEqual([{ ...file, paths: ["a.ts"], noVerify: true }]);
    expect(commitParts("git commit -qF m")).toEqual([file]);
    expect(commitParts("git commit -nam 'a > b; git commit -- c' && ls")).toEqual([{ ...part, noVerify: true, all: true }]);
    expect(commitParts("git commit -mnote --amend --only")).toEqual([{ ...part, amend: true, only: true }]);
    expect(commitParts("cd /r && git add -A lib a.ts; X=1 git commit -F m -- a.ts\ngit log -1")).toEqual([{ ...file, paths: ["a.ts"], added: ["lib", "a.ts", "."], cd: "/r" }]);
    expect(commitParts("npm run -s lint:changed | tail -5; git commit -F m -- a.ts")).toEqual([{ ...file, paths: ["a.ts"], after: "npm run -s lint:changed" }]);
    // A review of round 110: the near forms, a commit in each.
    const one = { ...file, paths: ["a.ts"] };
    for (const c of ["git commit -F m \\\n  -- a.ts", "git -c user.name='x y' --no-pager commit -F m -- a.ts", "env A=1 git commit -F m -- a.ts", "time git commit -F m -- a.ts", "{ git commit -F m -- a.ts; }", "! git commit -F m -- a.ts", "# don't; it's checked\ngit commit -F m -- a.ts # &&"]) expect(commitParts(c), c).toEqual([one]);
    expect(commitParts("ls & git commit -F m -- a.ts")).toEqual([{ ...one, after: "ls" }]);
    expect(commitParts("cd /r; git -C lib commit -F m -- a.ts && git commit -iF m a.ts")).toEqual([{ ...one, cd: "/r/lib" }, { ...one, cd: "/r", include: true }]);
    expect(commitParts("git mv a.ts b.ts && git reset -q c.ts && git commit -m '# x' a.ts")).toEqual([{ ...part, paths: ["a.ts"], added: ["a.ts", "b.ts"], unstaged: ["c.ts"] }]);
    expect(commitParts("git reset --soft HEAD~1; git reset -q; git commit -F m")).toEqual([{ ...file, unstaged: ["."] }]);
    expect(commitParts("git log -- a.ts; rg 'git commit' docs")).toEqual([]);
    expect(unknownPathRefusal(["tests/new.test.ts"], "scratch/msg.txt")).toMatch(/git add tests\/new\.test\.ts.*scratch\/msg\.txt is as you left it/);
    expect(unknownPathRefusal([], "scratch/msg.txt")).toBeUndefined();
    const files = [{ path: "scripts/a.ts", hash: contentHash("a") }, { path: "tests/b.test.ts", hash: contentHash("b") }];
    expect(uncheckedCommitRefusal(files, undefined)).toMatch(/scripts\/a\.ts, tests\/b\.test\.ts.*npm run -s lint:changed.*--no-verify/);
    expect(uncheckedCommitRefusal(files, { "scripts/a.ts": contentHash("a"), "tests/b.test.ts": contentHash("old b") })).toMatch(/a file no passing lint:changed checked as it stands \(tests\/b\.test\.ts\)/);
    // Round 73 (the round-72-rules-tools report point 1): the scoped run for a commit beside another change's failure.
    expect(uncheckedCommitRefusal(files, undefined)).toContain("npm run -s lint:changed -- --paths scripts/a.ts tests/b.test.ts checks the commit's files alone");
    expect(uncheckedCommitRefusal(files, { "scripts/a.ts": contentHash("a"), "tests/b.test.ts": contentHash("b"), "x.ts": "0" })).toBeUndefined();
    expect(typedSource("scripts/a.ts") && !typedSource("scratch/x.ts") && !typedSource("docs/a.md")).toBe(true);
    // lint:changed records what it read, before its checks run.
    expect(passRecord(["a.ts", "gone.ts"], (f) => (f === "a.ts" ? Buffer.from("a") : undefined))).toEqual({ files: { "a.ts": contentHash("a") } });
    expect(LINT_PASS_FILE.startsWith("scratch/")).toBe(true);
  });

  // Round 71 (the round-70-tests-reach report point 1): 31d1a93 dropped testlock.ts's re-exports while measure.ts, left
  // for the next commit, still imported them at HEAD.
  it("reads a module's exports and the names a file imports from it by a relative specifier", () => {
    const mod = ["export const A = 1;", "export async function b() {}", "export interface C {}", "export type D = 1;", "const local = 2;", "export { local as E, F } from \"./f.ts\";", "export {", "  type G,", "  H,", "};", "export * from \"./star.ts\";", ""].join("\n");
    expect([...exportedNames(mod)].sort()).toEqual(["A", "C", "D", "E", "F", "G", "H", "b"]);
    const importer = ["import { A, b as bee } from \"../lib/mod.ts\";", "import type { C } from \"../lib/mod.js\";", "import {", "  D,", "} from \"../lib/mod.ts\";", "import { Z } from \"@efsim/logs\";", "export { E } from \"../lib/mod.ts\";", "import { Y } from \"../lib/other.ts\";", ""].join("\n");
    expect(importedNamesFrom("scripts/x.ts", importer, "lib/mod.ts")).toEqual(["A", "b", "C", "D", "E"]);
    expect(importedNamesFrom("scripts/x.ts", importer, "lib/other.ts")).toEqual(["Y"]);
    expect(droppedExportRefusal([])).toBeUndefined();
    expect(droppedExportRefusal([{ importer: "scripts/measure.ts", file: "scripts/testlock.ts", names: ["commandMs", "Ticket"] }])).toMatch(/scripts\/measure\.ts imports commandMs, Ticket from scripts\/testlock\.ts.*Commit the importer's change first.*commit-hunks\.ts.*--no-verify/);
  });

  it("refuses a commit by pathspec that drops an export a changed file it leaves out still imports at HEAD", () => {
    const repo = tempRepo("guard-drop-");
    const dir = repo.root;
    repo.commit("base", { "scripts/lock.ts": "export const kept = 1;\nexport function moved() {}\n", "scripts/queue.ts": "export function moved() {}\n", "scripts/user.ts": "import { kept, moved } from \"./lock.ts\";\nvoid kept; void moved;\n" });
    // The move: lock.ts drops `moved`, user.ts repoints its import to queue.ts; lint:changed passed over both.
    repo.write("scripts/lock.ts", "export const kept = 1;\n");
    repo.write("scripts/user.ts", "import { kept } from \"./lock.ts\";\nimport { moved } from \"./queue.ts\";\nvoid kept; void moved;\n");
    const record = passRecord(["scripts/lock.ts", "scripts/user.ts"], (f) => readFileSync(join(dir, f)));
    repo.write(LINT_PASS_FILE, JSON.stringify(record));
    const guard = join(import.meta.dirname, "..", "scripts", "bash-guard.ts");
    const check = (cmd: string) => spawnSync(process.execPath, [guard, "--check", cmd], { cwd: dir, encoding: "utf8", env: { ...process.env, [KEPT_RECORDS_ENV]: "off" } }).stdout;
    expect(check("git commit -F scratch/m.txt -- scripts/lock.ts")).toMatch(/^refused: git commit by pathspec that drops exports .*scripts\/user\.ts imports moved from scripts\/lock\.ts/);
    // The importer first, then the removal: each commit typechecks alone.
    expect(check("git commit -F scratch/m.txt -- scripts/user.ts")).toBe("ok\n");
    expect(check("git commit -F scratch/m.txt -- scripts/lock.ts scripts/user.ts")).toBe("ok\n");
    expect(check("git commit --no-verify -F scratch/m.txt -- scripts/lock.ts")).toBe("ok\n");
  });

  // Round 110 (the round-84-b-speed-tools-lock-copies report point 2, the round-87-lean-core report point 6 and the
  // round-84-c-rules report point 4): the commit checks ran for a lone `git commit … -- <paths>` alone.
  it("judges every commit of a call, by its paths, --all or the index, and an amend that takes others' staged files", () => {
    const repo = tempRepo("guard-commit-");
    repo.commit("base", { "a.ts": "export const a = 1;\n", "b.ts": "export const b = 1;\n", "d.md": "d\n", ".gitignore": "scratch/\n" });
    const guard = join(import.meta.dirname, "..", "scripts", "bash-guard.ts");
    const check = (cmd: string) => spawnSync(process.execPath, [guard, "--check", cmd], { cwd: repo.root, encoding: "utf8", env: { ...process.env, [KEPT_RECORDS_ENV]: "off" } }).stdout;
    const pass = (...files: string[]) => repo.write(LINT_PASS_FILE, JSON.stringify(passRecord(files, (f) => readFileSync(join(repo.root, f)))));
    repo.write("a.ts", "export const a = 2;\n");
    repo.write("new.ts", "export const n = 1;\n");
    const unchecked = /^refused: git commit of TypeScript/;
    for (const cmd of ["git commit -F m -- a.ts", "git commit -F m -- a.ts; git log --oneline -1", "git log -1 && git commit -F m a.ts", "git add a.ts && git commit -F m", "git add a.ts\ngit commit -F m -- a.ts", "git add new.ts && git commit -F m -- new.ts", "git add . && git commit -F m", "git commit -qam x"]) expect(check(cmd), cmd).toMatch(unchecked);
    expect(check("git commit -F m -- new.ts")).toMatch(/^refused: .*naming a path git doesn't know \(new\.ts\)/);
    expect(check("git commit -F m")).toBe("ok\n");
    pass("a.ts", "new.ts");
    for (const cmd of ["git commit -F m -- a.ts; git log --oneline -1", "git add new.ts && git commit -F m -- new.ts a.ts", "git commit -qam x"]) expect(check(cmd), cmd).toBe("ok\n");
    // Read before the call: a check that fails, or an edit, comes after the guard.
    expect(check("npm run -s lint:changed | tail -5; git commit -F m -- a.ts")).toMatch(/^refused: a git commit of TypeScript chained after another command \(npm run -s lint:changed\)/);
    expect(check("npm run -s journal && git commit -F m -- d.md")).toBe("ok\n");
    expect(check("git mv b.ts c.ts && git commit -F m -- b.ts c.ts")).toBe("ok\n");
    // The index's text, not the disk's.
    repo.out("add", "a.ts");
    expect(check("git commit -F m")).toBe("ok\n");
    repo.write("a.ts", "export const a = 3;\n");
    expect(check("git commit -F m")).toBe("ok\n");
    expect(check("git commit -F m -- a.ts")).toMatch(unchecked);
    repo.write("a.ts", "export const a = 2;\n");
    pass("b.ts");
    for (const cmd of ["git commit -F m", "git commit -F m -- d.md; git commit -F m -- a.ts", "git commit -i -F m -- d.md"]) expect(check(cmd), cmd).toMatch(unchecked);
    expect(check("git reset -q a.ts && git commit -F m")).toBe("ok\n");
    expect(check("git commit --no-verify -F m")).toBe("ok\n");
    // An amend: the last commit touched a.ts; d.md is staged for another.
    repo.out("commit", "-q", "-m", "a");
    expect(check("git commit --amend -F m")).toBe("ok\n");
    repo.write("d.md", "dd\n");
    repo.out("add", "d.md");
    for (const cmd of ["git commit -q --amend -F m", "git commit --amend --no-edit --no-verify", "ls; git commit --amend --no-edit"]) expect(check(cmd), cmd).toMatch(/^refused: git commit --amend without a path.*\(d\.md\).*--amend --only -F/);
    expect(check("git reset -q d.md && git commit --amend --no-edit")).toBe("ok\n");
    expect(check("git commit --amend --only -F m")).toBe("ok\n");
    expect(check("git commit --amend -F m -- d.md")).toBe("ok\n");
    expect(amendRefusal(["fixtures/holdout/x.json", "a.md"])).toMatch(/\(a\.md, 1 more\)/);
    // A merge's own commit takes the other side's files.
    repo.out("commit", "-q", "-m", "d");
    repo.branch("side");
    repo.commit("side", { "b.ts": "export const b = 3;\n", "d.md": "side\n" });
    repo.checkout("main");
    repo.commit("main", { "d.md": "main\n" });
    expect(repo.mergeExpectingConflict("side")).toEqual(["d.md"]);
    repo.write("d.md", "both\n");
    repo.out("add", "d.md");
    expect(check("git commit -q --no-edit")).toBe("ok\n");
    repo.remove();
  }, testTimeout(60_000));

  // Round 48 (the round-46-structure report point 4): a foreground `zmdlogs decisions --all` waited in the lock's queue
  // until the Bash call timed out.
  it("refuses a foreground zmdlogs view that takes the test lock, never one in background mode or one that doesn't", () => {
    const kind: Parameters<typeof lockedViewRefusal>[2] = (o) => viewLockKind({ ...o, replaying: REPLAYING.has(o.sub), env: { ...o.env, EFSIM_NO_TEST_LOCK: o.env["EFSIM_NO_TEST_LOCK"] ?? "", EFSIM_TEST_LOCK_HELD: "" } });
    const ids = Array.from({ length: 11 }, (_, i) => `${i}abc`.padEnd(4, "0"));
    expect(zmdlogsView("npm run -s efsim -- zmdlogs decisions --all --kind COOLDOWN > scratch/x.log")).toEqual({ sub: "decisions", args: ["--all", "--kind", "COOLDOWN"], env: {} });
    expect(zmdlogsView("EFSIM_NO_TEST_LOCK=1 efsim zmdlogs replay 6339")).toEqual({ sub: "replay", args: ["6339"], env: { EFSIM_NO_TEST_LOCK: "1" } });
    expect(zmdlogsView("node scripts/bash-guard.ts --check 'efsim zmdlogs replay --all'")).toBeUndefined();
    // Round 84 (the round-74-a-teammates report point 3): a redirection is no argument, wherever it stands.
    const args = ["--all", "--kept-from", "63499072", "--json"];
    for (const c of [
      "zmdlogs unaided --all --kept-from 63499072 --json 2>/dev/null > scratch/u.jsonl",
      "zmdlogs unaided --all --kept-from 63499072 --json > scratch/u.jsonl 2>&1",
      "zmdlogs unaided 2>/dev/null --all --kept-from 63499072 --json",
      "zmdlogs unaided --all --kept-from 63499072 --json &>> scratch/u.log",
      "zmdlogs unaided --all --kept-from 63499072 --json 2>/dev/null | jq .log",
      "zmdlogs unaided --all --kept-from 63499072 --json>scratch/u.jsonl; ls",
    ]) expect(zmdlogsView(`npm run -s efsim -- ${c}`), c).toEqual({ sub: "unaided", args, env: {} });
    expect(namedFixtures(["6339", "--operator", "Kay", "fixtures/pending/zmdlogs-7b54.json", "--at", "12.5"])).toBe(2);
    expect(lockedViewRefusal("npm run -s efsim -- zmdlogs decisions --all --kind COOLDOWN", false, kind)).toMatch(/^a foreground zmdlogs decisions that takes the test lock.*run_in_background/);
    expect(lockedViewRefusal(`efsim zmdlogs replay ${ids.join(" ")} --sp`, false, kind)).toMatch(/foreground zmdlogs replay/);
    // Background mode, ten fixtures, a view that doesn't replay, a cached view, --help, the lock skipped: no refusal.
    expect(lockedViewRefusal("npm run -s efsim -- zmdlogs decisions --all", true, kind)).toBeUndefined();
    expect(lockedViewRefusal(`efsim zmdlogs replay ${ids.slice(1).join(" ")}`, false, kind)).toBeUndefined();
    expect(lockedViewRefusal("efsim zmdlogs list --all", false, kind)).toBeUndefined();
    expect(lockedViewRefusal("efsim zmdlogs totals --all --side log", false, kind)).toBeUndefined();
    expect(lockedViewRefusal("efsim zmdlogs totals --all --no-cache", false, kind)).toMatch(/foreground zmdlogs totals/);
    expect(lockedViewRefusal("efsim zmdlogs decisions --all --help", false, kind)).toBeUndefined();
    expect(lockedViewRefusal("EFSIM_NO_TEST_LOCK=1 efsim zmdlogs decisions --all", false, kind)).toBeUndefined();
    // As the hook: the tool call's run_in_background decides. The kept-records question is off (EFSIM_GUARD_KEPT_RECORDS,
    // round 64): the view's `replays` replays nothing where measure kept this code's records (round 63: the lead's base
    // measure made the test fail at the base), so a spawn pins it, as it pins the lock's variables.
    const hook = (background: boolean) => spawnSync(process.execPath, [join(import.meta.dirname, "..", "scripts", "bash-guard.ts")], { input: JSON.stringify({ tool_name: "Bash", tool_input: { command: "npm run -s efsim -- zmdlogs decisions --all", run_in_background: background } }), encoding: "utf8", env: { ...process.env, EFSIM_TEST_LOCK_HELD: "", EFSIM_NO_TEST_LOCK: "", [KEPT_RECORDS_ENV]: "off" } });
    expect(hook(false).status).toBe(2);
    expect(hook(false).stderr).toMatch(/^bash-guard: refused a foreground zmdlogs decisions/);
    expect(hook(true).status).toBe(0);
  });

  // Round 62 (the round-61-teams report point 5): a plain `git merge main` names no hold-out path but its diffstat may.
  it("refuses a git merge that prints its diffstat, naming --no-stat", () => {
    expect(refusal("git merge main")).toMatch(/^a git merge that prints its diffstat.*git merge --no-stat/);
    expect(refusal("git merge --ff-only 75a0885")).toMatch(/git merge that prints its diffstat/);
    expect(refusal("git status && git merge --stat main")).toMatch(/git merge that prints its diffstat/);
    expect(refusalText("git status && git merge main", refusal("git status && git merge main") ?? "")).toMatch(/Nothing in this call ran/);
    for (const c of ["git -C . merge main", "git -c user.name='x y' --no-pager merge -q main", "git -C --no-stat merge main"]) expect(refusal(c), c).toMatch(/git merge that prints its diffstat/);
    for (const c of ["git -C . merge --no-stat main", "git --no-pager log merge", "git -C . merge-base a b"]) expect(refusal(c), c).toBeUndefined();
    expect(refusal("git merge --no-stat main")).toBeUndefined();
    expect(refusal("git merge -n --ff-only 75a0885")).toBeUndefined();
    expect(refusal("git merge -qn main")).toBeUndefined();
    expect(refusal("git merge --abort")).toBeUndefined();
    expect(refusal("git merge --continue")).toBeUndefined();
    expect(refusal("git merge-base --is-ancestor a b")).toBeUndefined();
    // Quoted text is no merge: a commit message or a search pattern.
    expect(refusal("git commit -m 'refuse a git merge with its stat' -- a.ts")).toBeUndefined();
    expect(refusal("rg 'git merge main' docs")).toBeUndefined();
  });

  // Round 62 (the round-61-arcane report point 3): a view reading measure's kept records goes by the logs its module's
  // `replays` says it still replays, as zmdlogs.ts does: `--all --kept-from <ref>` replays nothing.
  it("judges a kept-records view by the logs its replays leaves, as the CLI does", async () => {
    const o = { sub: "resources", replaying: true, all: true, named: 0, cache: true, workers: undefined, env: { EFSIM_NO_TEST_LOCK: "", EFSIM_TEST_LOCK_HELD: "" } };
    expect(viewLockKind(o)).toBe("single");
    expect(viewLockKind({ ...o, left: 0 })).toBeNull();
    expect(viewLockKind({ ...o, left: 10 })).toBeNull();
    expect(viewLockKind({ ...o, left: 11 })).toBe("single");
    expect(await viewLogsLeft("resources", ["--all", "--kept-from", "HEAD"])).toBe(0);
    expect(await viewLogsLeft("gates", ["--all", "--kept-from", "HEAD", "--operator", "Arcane"])).toBe(0);
    // A view without `replays`, or arguments the CLI's parse refuses: judged by --all.
    expect(await viewLogsLeft("replay", ["--all"])).toBeUndefined();
    expect(await viewLogsLeft("resources", ["--all", "--no-such-option"])).toBeUndefined();
    const hook = (command: string) => spawnSync(process.execPath, [join(import.meta.dirname, "..", "scripts", "bash-guard.ts")], { input: JSON.stringify({ tool_name: "Bash", tool_input: { command } }), encoding: "utf8", env: { ...process.env, EFSIM_TEST_LOCK_HELD: "", EFSIM_NO_TEST_LOCK: "" } });
    // --kept-from reads no kept record (measured.ts replaysLeft answers 0 for it), so these spawns read no cache.
    expect(hook("npm run -s efsim -- zmdlogs resources --all --operator Arcane --kept-from HEAD").status).toBe(0);
    expect(hook("npm run -s efsim -- zmdlogs decisions --all --kept-from HEAD > scratch/x.log").status).toBe(0);
  });

  // Round 71 (the round-70-unaided-views report point 3): the hook, main's guard, judged a worktree's new view option
  // with main's CLI.
  it("judges a view with the CLI of the checkout the command runs in, else its own", () => {
    const own = join(import.meta.dirname, "..");
    const dir = mkdtempSync(join(tmpdir(), "guard-view-root-"));
    spawnSync("git", ["init", "-q"], { cwd: dir });
    mkdirSync(join(dir, "packages/cli/src/commands"), { recursive: true });
    mkdirSync(join(dir, "sub"));
    expect(viewRoot(join(dir, "sub"))).toBe(own);
    writeFileSync(join(dir, "packages/cli/src/viewlock.ts"), "");
    writeFileSync(join(dir, "packages/cli/src/commands/zmdlogs.ts"), "");
    expect(realpathSync(viewRoot(join(dir, "sub")))).toBe(realpathSync(dir));
    expect(viewRoot(tmpdir())).toBe(own);
    expect(viewRoot(own)).toBe(own);
    // The fake checkout's empty CLI doesn't load: the hook falls back to its own and still judges.
    const hook = spawnSync(process.execPath, [join(own, "scripts", "bash-guard.ts")], { input: JSON.stringify({ tool_name: "Bash", cwd: dir, tool_input: { command: "npm run -s efsim -- zmdlogs replay --all" } }), encoding: "utf8", env: { ...process.env, EFSIM_TEST_LOCK_HELD: "", EFSIM_NO_TEST_LOCK: "", [KEPT_RECORDS_ENV]: "off" } });
    expect(hook.status).toBe(2);
    expect(hook.stderr).toMatch(/a foreground zmdlogs replay that takes the test lock/);
  });

  // Round 64 (the round-63-laevatain-wulfgard report point 1): both answers of the kept-records question, from a stubbed
  // `replays` rather than the machine's kept records, and the switch that leaves the question out.
  it("judges a kept-records view by a stubbed replays answer, and by --all alone with the switch off", async () => {
    const kind: Parameters<typeof lockedViewRefusal>[2] = (o) => viewLockKind({ ...o, replaying: REPLAYING.has(o.sub), env: { ...o.env, EFSIM_NO_TEST_LOCK: "", EFSIM_TEST_LOCK_HELD: "" } });
    const command = "npm run -s efsim -- zmdlogs decisions --all";
    const judged = async (left: number) => {
      const got = await viewLogsLeft("decisions", ["--all"], [{ name: "decisions", replays: async () => left }]);
      expect(got).toBe(left);
      return lockedViewRefusal(command, false, (o) => viewLockKind({ ...o, replaying: REPLAYING.has(o.sub), left: got, env: { ...o.env, EFSIM_NO_TEST_LOCK: "", EFSIM_TEST_LOCK_HELD: "" } }));
    };
    expect(await judged(0)).toBeUndefined();
    expect(await judged(40)).toMatch(/^a foreground zmdlogs decisions that takes the test lock/);
    expect(lockedViewRefusal(command, false, kind)).toMatch(/^a foreground zmdlogs decisions that takes the test lock/);
    const was = process.env[KEPT_RECORDS_ENV];
    process.env[KEPT_RECORDS_ENV] = "off";
    try {
      expect(await viewLogsLeft("decisions", ["--all"], [{ name: "decisions", replays: async () => 0 }])).toBeUndefined();
    } finally {
      if (was === undefined) Reflect.deleteProperty(process.env, KEPT_RECORDS_ENV);
      else process.env[KEPT_RECORDS_ENV] = was;
    }
  });

  // Round 50 (the round-49-mismatched-kits report point 4): a cached view's replays past 2 min, refused in the foreground.
  it("refuses a foreground cached view whose uncached logs take more than two minutes, and says its work", () => {
    const kind: Parameters<typeof lockedViewRefusal>[2] = () => null;
    const work = (total: number, cached: number) => () => ({ total, cached, minutes: Math.ceil(((total - cached) * 8) / 60) });
    expect(lockedViewRefusal("efsim zmdlogs hits --all --json", false, kind, work(100, 0))).toMatch(/^a foreground zmdlogs hits whose replays would take about 14 min \(100 of 100 logs not in the hit-record cache/);
    expect(lockedViewRefusal("efsim zmdlogs hits --all --json", false, kind, work(100, 90))).toBeUndefined();
    expect(lockedViewRefusal("efsim zmdlogs hits --all --json", true, kind, work(100, 0))).toBeUndefined();
    // The work itself: the development logs, the cache's share, the minutes of the rest.
    const all = cachedWork({ sub: "hits", all: true, named: [], cache: true, workers: undefined }, () => false);
    expect(all?.total).toBeGreaterThan(10);
    expect(all?.minutes).toBe(Math.ceil(((all?.total ?? 0) * 8) / 60));
    expect(cachedWork({ sub: "hits", all: false, named: ["9c6e", "dbae"], cache: true, workers: "2" }, (f) => f.includes("9c6e"))).toEqual({ total: 2, cached: 1, minutes: 1 });
    expect(cachedWork({ sub: "decisions", all: true, named: [], cache: true, workers: undefined })).toBeNull();
    expect(cachedWork({ sub: "hits", all: true, named: [], cache: false, workers: undefined })).toBeNull();
    expect(cachedWorkLine("hits", { total: 100, cached: 60, minutes: 6 }, undefined)).toBe("zmdlogs hits: 100 log(s), 60 in the hit-record cache, 40 to replay: about 6 min on 1 worker(s) (~8 s a log); over 2 min: run it in the background with its output to a file (--workers n to share it out)");
  });

  it("checks a command written to a file (--check-file), so a forbidden form is tried without the harness seeing it", () => {
    const file = join(mkdtempSync(join(tmpdir(), "guard-")), "cmd.txt");
    writeFileSync(file, "sed -i '288a\\ a new line' packages/logs/src/x.ts\n");
    const r = spawnSync(process.execPath, [join(import.meta.dirname, "..", "scripts", "bash-guard.ts"), "--check-file", file], { encoding: "utf8" });
    expect(r.status).toBe(1);
    expect(r.stdout).toMatch(/^refused: a sed insertion/);
    // Round 62 (the round-60-test-reach report point 4): it names the copy that judged it (the hook runs main's).
    expect(r.stderr).toMatch(/^bash-guard: judged by (?:this worktree's|the main checkout's) copy/);
    expect(guardCopy("/repo/scripts/bash-guard.ts", "/repo")).toMatch(/the main checkout's copy .*the one the hook runs/);
    expect(guardCopy("/repo/.claude/worktrees/a/scripts/bash-guard.ts", "/repo")).toMatch(/this worktree's copy .*the hook runs the main checkout's \(\/repo\/scripts\/bash-guard\.ts\).*from its merge into main/);
  });
});

// Round 68 (the round-66-engine report point 1): one point's edits taken out of the tree, and put back.
describe("edit.ts --reverse", () => {
  it("applies each block new → old in reverse order, takes an append off the end and deletes a created file", () => {
    const edits = parseEdits(
      ["@@@ a.ts", "<<<<<<<", "one", "=======", "one, two", ">>>>>>>", "<<<<<<<", "one, two", "=======", "one, two, three", ">>>>>>>", "<<<<<<< end", "tail", ">>>>>>>", "@@@ new b.ts", "<<<<<<<", "=======", "made", ">>>>>>>"].join("\n"),
    );
    const before: Record<string, string> = { "a.ts": "import { one };\n" };
    const forward = applyEdits(edits, (p) => before[p]);
    expect(forward.errors).toEqual([]);
    const after = Object.fromEntries(forward.texts);
    expect(after).toEqual({ "a.ts": "import { one, two, three };\ntail\n", "b.ts": "made\n" });
    const back = applyEdits(reverseEdits(edits), (p) => after[p]);
    expect(back.errors).toEqual([]);
    expect(Object.fromEntries(back.texts)).toEqual(before);
    expect(back.removed).toEqual(["b.ts"]);
    // A created file edited since isn't deleted; a deletion can't be reversed.
    expect(applyEdits(reverseEdits(edits), (p) => (p === "b.ts" ? "made\nmore\n" : after[p])).errors).toEqual(["b.ts: its text is no longer the created file's own (edited since): not deleted"]);
    expect(() => reverseEdits(parseEdits(["@@@ a.ts", "<<<<<<<", "one", "=======", ">>>>>>>"].join("\n")))).toThrow(/a deletion can't be reversed/);
  });
});
