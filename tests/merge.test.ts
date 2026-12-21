// scripts/merge.ts: merging a branch rebuilds the built journal files instead of leaving their conflict, in a
// throwaway repository with two branches that each add a journal entry.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { classify, keepBoth, mergeBranch, proposalFiles, proposalLines, readSavedTests, resolveConflicts, SAVED_TESTS, setWorkerBlobs, sharedCode, shownPaths, WORKER_FORMAT, workerBlobConflict, workerBlobLine } from "../scripts/merge.ts";
import { WORKER_FILES } from "../scripts/measure-format.ts";
import { runRecordFile } from "../scripts/runstate.ts";
import { copyScriptClosure } from "./helpers/script-copy.ts";

const tmp = mkdtempSync(join(tmpdir(), "efsim-merge-"));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

function repo(name: string): { root: string; git: (...a: string[]) => string; entry: (file: string, title: string) => void } {
  const root = join(tmp, name);
  mkdirSync(join(root, "scripts"), { recursive: true });
  mkdirSync(join(root, "docs", "journal"), { recursive: true });
  // The script the copy runs (merge.ts runs `node scripts/journal.ts` there), its imports along (round 70).
  copyScriptClosure(root, ["scripts/journal.ts"]);
  writeFileSync(join(root, "package.json"), '{ "type": "module" }\n');
  const git = (...a: string[]) => execFileSync("git", a, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const entry = (file: string, title: string) => {
    writeFileSync(join(root, "docs", "journal", file), `## ${file.slice(0, 10)}: ${title}\n\nText of ${title}.\n`);
    execFileSync("node", ["scripts/journal.ts"], { cwd: root, stdio: "ignore" });
    git("add", "-A");
    git("commit", "-q", "-m", title);
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "test@example.invalid");
  git("config", "user.name", "test");
  entry("2026-11-01-01-base.md", "Base");
  return { root, git, entry };
}

describe("merging a branch (scripts/merge.ts)", () => {
  it("rebuilds the built journal files of two branches that each added an entry", () => {
    const { root, git, entry } = repo("journal");
    git("checkout", "-q", "-b", "side");
    entry("2026-11-02-01-side.md", "Side");
    git("checkout", "-q", "main");
    entry("2026-11-02-01-main.md", "Main");
    const r = mergeBranch(root, "side", { log: () => {} });
    expect(r).toMatchObject({ committed: true, rebuiltJournal: true, left: [] });
    const journal = readFileSync(join(root, "docs", "journal.md"), "utf8");
    expect(journal).toContain("2026-11-02: Side");
    expect(journal).toContain("2026-11-02: Main");
    expect(git("status", "--porcelain")).toBe("");
    execFileSync("node", ["scripts/journal.ts", "--check"], { cwd: root, stdio: "ignore" });
  });

  it("leaves other conflicts for a person and doesn't commit", () => {
    const { root, git } = repo("other");
    const edit = (text: string) => {
      writeFileSync(join(root, "notes.txt"), text);
      git("add", "notes.txt");
      git("commit", "-q", "-m", text);
    };
    edit("base\n");
    git("checkout", "-q", "-b", "side");
    edit("side\n");
    git("checkout", "-q", "main");
    edit("main\n");
    const r = mergeBranch(root, "side", { log: () => {} });
    expect(r).toMatchObject({ committed: false, left: ["notes.txt"] });
    git("merge", "--abort");
  });

  // Round 84 (the round-81-b-compiled-kits report point 3): each parallel agent's row at the table's end, its section
  // at one place, conflicted at every merge of main.
  it("keeps both sides' rows and sections of a Markdown file where both only added, and leaves a changed line", () => {
    const { root, git } = repo("both");
    const commit = (files: Record<string, string>) => {
      for (const [f, text] of Object.entries(files)) writeFileSync(join(root, f), text);
      git("add", "-A");
      git("commit", "-q", "-m", "edit");
    };
    const table = "# Probes\n\n| Script | What |\n| --- | --- |\n| a.ts | a |\n";
    const doc = "# Doc\n\nText.\n\n## Order\n\nLast.\n";
    commit({ "README.md": table, "doc.md": doc });
    git("checkout", "-q", "-b", "side");
    commit({ "README.md": `${table}| side.ts | side |\n`, "doc.md": doc.replace("## Order", "## Side\n\nSide's.\n\n## Order") });
    git("checkout", "-q", "main");
    commit({ "README.md": `${table}| main.ts | main |\n`, "doc.md": doc.replace("## Order", "## Main\n\nMain's.\n\n## Order") });
    const log: string[] = [];
    expect(mergeBranch(root, "side", { log: (l) => log.push(l) })).toMatchObject({ committed: true, left: [] });
    expect(readFileSync(join(root, "README.md"), "utf8")).toBe(`${table}| main.ts | main |\n| side.ts | side |\n`);
    expect(readFileSync(join(root, "doc.md"), "utf8")).toBe(doc.replace("## Order", "## Main\n\nMain's.\n\n## Side\n\nSide's.\n\n## Order"));
    expect(log.join("\n")).toContain("kept both sides' added lines, ours first, in README.md, doc.md");
    // One row changed on both sides: a person's, and a plain git merge's --resolve leaves it too, the other file done.
    git("checkout", "-q", "-b", "side2");
    commit({ "README.md": table.replace("| a |", "| side's a |"), "doc.md": `${doc}\nMore from side.\n` });
    git("checkout", "-q", "main");
    commit({ "README.md": table.replace("| a |", "| main's a |"), "doc.md": `${doc}\nMore from main.\n` });
    expect(() => git("merge", "--no-stat", "side2")).toThrow();
    expect(resolveConflicts(root, "it", { log: () => {} })).toMatchObject({ committed: false, left: ["README.md"] });
    expect(readFileSync(join(root, "doc.md"), "utf8")).toBe(`${doc}\nMore from main.\n\nMore from side.\n`);
    git("merge", "--abort");
    expect(keepBoth("a\n<<<<<<< ours\nx\n||||||| base\nold\n=======\ny\n>>>>>>> theirs\n")).toBeUndefined();
    expect(keepBoth("no conflict\n")).toBeUndefined();
  });

  it("sorts conflicts into journal, snapshots and the rest", () => {
    expect(classify(["docs/journal.md", "tests/snapshots/examples.json", "docs/accuracy.md", "packages/x.ts", "docs/journal/README.md"])).toEqual({
      journal: ["docs/journal.md", "docs/journal/README.md"],
      snapshots: ["tests/snapshots/examples.json", "docs/accuracy.md"],
      workerBlobs: [],
      left: ["packages/x.ts"],
    });
  });

  // Round 71 (the round-70-guard-registries report point 2): two branches that each changed a worker script and set its
  // blob conflicted on measure-format.ts's WORKER_FILES lines, a hand resolution each time.
  it("sets the WORKER_FILES blob ids of a measure-format.ts that conflicts in those lines alone, from the merged scripts", () => {
    const { root, git } = repo("worker-blobs");
    const format = (a: string, b: string, extra = "") => `export const WORKER_FILES = {\n  "scripts/w1.ts": { blob: "${a}", kinds: ["*"] },\n  "scripts/w2.ts": { blob: "${b}", kinds: ["entry", "totals"] },\n${extra}};\n`;
    const commit = (files: Record<string, string>, title: string) => {
      for (const [f, text] of Object.entries(files)) writeFileSync(join(root, f), text);
      git("add", "-A");
      git("commit", "-q", "-m", title);
    };
    const hash = (f: string) => git("hash-object", "--", f).trim();
    commit({ "scripts/w1.ts": "one\n", "scripts/w2.ts": "two\n" }, "workers");
    commit({ [WORKER_FORMAT]: format(hash("scripts/w1.ts"), hash("scripts/w2.ts")) }, "format");
    git("checkout", "-q", "-b", "side");
    commit({ "scripts/w1.ts": "one\nside\n" }, "side's worker");
    commit({ [WORKER_FORMAT]: format(hash("scripts/w1.ts"), hash("scripts/w2.ts")) }, "side's blob");
    git("checkout", "-q", "main");
    commit({ "scripts/w1.ts": "main\none\n", "scripts/w2.ts": "two\nmain\n" }, "main's workers");
    commit({ [WORKER_FORMAT]: format(hash("scripts/w1.ts"), hash("scripts/w2.ts")) }, "main's blobs");
    const lines: string[] = [];
    const r = mergeBranch(root, "side", { log: (l) => lines.push(l) });
    expect(r).toMatchObject({ committed: true, left: [] });
    expect(readFileSync(join(root, "scripts/w1.ts"), "utf8")).toBe("main\none\nside\n");
    expect(readFileSync(join(root, WORKER_FORMAT), "utf8")).toBe(format(hash("scripts/w1.ts"), hash("scripts/w2.ts")));
    expect(lines.join("\n")).toMatch(/took our side of scripts\/measure-format\.ts's WORKER_FILES blob conflict and set the blob ids of scripts\/w1\.ts from the merged scripts.*the formats stay the change's decision/);
    // Another line in a conflict, or a script one side adds, is a person's.
    const marked = (ours: string, theirs: string) => `x\n<<<<<<< HEAD\n${ours}=======\n${theirs}>>>>>>> side\ny\n`;
    const line = (f: string, b: string) => `  "${f}": { blob: "${b}", kinds: ["*"] },\n`;
    expect(workerBlobConflict(marked(line("a.ts", "11"), line("a.ts", "22")))).toBe(true);
    expect(workerBlobConflict(marked(line("a.ts", "11"), `${line("a.ts", "22")}${line("b.ts", "33")}`))).toBe(false);
    expect(workerBlobConflict(marked(`${line("a.ts", "11")}export const ANSWER_FORMAT = 3;\n`, `${line("a.ts", "22")}export const ANSWER_FORMAT = 4;\n`))).toBe(false);
    expect(workerBlobConflict("no markers\n")).toBe(false);
    expect(classify([WORKER_FORMAT], () => marked(line("a.ts", "11"), line("a.ts", "22")))).toMatchObject({ workerBlobs: [WORKER_FORMAT], left: [] });
    expect(workerBlobLine(null)).toMatch(/once the rest is resolved, take either side and run node scripts\/answer-cache\.ts --worker-blob --write/);
  });

  it("reads every WORKER_FILES line of the real measure-format.ts", () => {
    const text = readFileSync(join(import.meta.dirname, "..", WORKER_FORMAT), "utf8");
    const got = setWorkerBlobs(text, () => "f".repeat(40));
    expect(got.moved).toEqual(Object.keys(WORKER_FILES));
  });
});

describe("the code both sides of a merge changed (scripts/merge.ts sharedCode)", () => {
  it("takes either side's source files in a package both changed, and files both changed", () => {
    // Round 5: one branch's tick hold in buffreplay.ts, the other's kit and replay change: both touch packages/logs.
    const ours = ["packages/logs/src/buffreplay.ts", "packages/engine/src/x.ts", "scripts/a.ts", "docs/x.md"];
    const theirs = ["packages/logs/src/query.ts", "packages/data/kits/k.json", "scripts/a.ts", "docs/x.md"];
    expect(sharedCode(ours, theirs)).toEqual(["packages/logs/src/buffreplay.ts", "packages/logs/src/query.ts", "scripts/a.ts"]);
    expect(sharedCode(["packages/engine/src/x.ts"], ["packages/logs/src/y.ts"])).toEqual([]);
  });
});

// Round 73 (the backlog-after-round-72 point 1): the saved list was the merge-tests job's own run record, which
// overwrote it, and `--tests` crashed reading `head` of the record.
describe("the related tests a merge saves (scripts/merge.ts SAVED_TESTS, readSavedTests)", () => {
  it("lives outside scratch/runs/, the run records' folder", () => {
    expect(SAVED_TESTS.startsWith("scratch/runs/")).toBe(false);
    expect(resolve(import.meta.dirname, "..", SAVED_TESTS)).not.toBe(runRecordFile("merge-tests"));
  });

  it("reads a saved list back, and refuses a file without its head and files, naming its fields", () => {
    expect(readSavedTests(JSON.stringify({ head: "abc", files: ["scripts/a.ts"] }))).toEqual({ head: "abc", files: ["scripts/a.ts"] });
    const record = JSON.stringify({ job: "merge-tests", started: "2026-12-19T10:00:00Z", code: "fbc28f03", pid: 1, boot: "", finished: "x", result: "pass" });
    expect(() => readSavedTests(record)).toThrow(/holds no saved list .*its fields: job, started, code, pid, boot, finished, result/);
    expect(() => readSavedTests(JSON.stringify({ head: "abc", files: [1] }))).toThrow(/holds no saved list/);
    expect(() => readSavedTests("{")).toThrow(/is no JSON/);
  });
});

describe("paths merge prints (scripts/merge.ts shownPaths)", () => {
  it("never names a hold-out fixture, only counts them (round 8)", () => {
    const shown = shownPaths(["docs/a.md", "fixtures/holdout/zmdlogs-x.json", "fixtures/holdout/zmdlogs-y.json"]);
    expect(shown).toEqual(["docs/a.md", "2 file(s) under fixtures/holdout/ (not named)"]);
    expect(shown.join(" ")).not.toMatch(/zmdlogs-[xy]/);
  });
});

// Round 58 (the round-56-engine-records report point 2): a merged branch's CLAUDE.md proposals are named for the lead.
describe("a branch's proposals for the lead (scripts/merge.ts proposalFiles)", () => {
  it("names the docs/for-the-lead/ files the branch changed that exist, README aside, with the commands", () => {
    const root = mkdtempSync(join(tmpdir(), "efsim-merge-lead-"));
    try {
      mkdirSync(join(root, "docs", "for-the-lead"), { recursive: true });
      for (const f of ["README.md", "round-9-x.md"]) writeFileSync(join(root, "docs", "for-the-lead", f), "x\n");
      const files = proposalFiles(root, ["docs/for-the-lead/README.md", "docs/for-the-lead/round-9-x.md", "docs/for-the-lead/gone.md", "docs/a.md"]);
      expect(files).toEqual(["docs/for-the-lead/round-9-x.md"]);
      expect(proposalLines("b", files)).toEqual(["merge: b proposes CLAUDE.md edits in docs/for-the-lead/round-9-x.md: check with `node scripts/edit.ts docs/for-the-lead/round-9-x.md --dry-run`, apply without --dry-run, then `git rm docs/for-the-lead/round-9-x.md` and commit both (docs/for-the-lead/README.md)"]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
