// Relative Markdown links resolve (scripts/check-links.ts): every link to a file or folder in the repository's docs
// names one that exists, and every #anchor into a Markdown file names one of its headings. After moving or splitting
// a doc (design.md became docs/design/, 2026-11-16), this lists what to fix.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { addedLines, addedTexts, brokenLinks, danglingDocs, danglingNames, declaredNames, fixLinks, isStandingDoc, leadProposals, proposedLine, renumberTest, renumberTestLine, scratchCitations, scratchCites, slug, staleCitations, testNumberClashes, writeProposals } from "../scripts/check-links.ts";
import { tempRepo } from "./helpers/git-repo.ts";

describe("documentation links", () => {
  it("every relative link and anchor in the repository's Markdown resolves", () => {
    expect(brokenLinks().filter(({ past }) => !past).map((b) => `${b.file}:${b.line}: ${b.target} — ${b.why}`)).toEqual([]);
  });

  // Every agent reads it whole, and again after each summary (round 147 B's report point 2). Too long: move detail to a page of docs/design/.
  it("CLAUDE.md stays short enough to read", () => {
    expect(readFileSync(join(import.meta.dirname, "../CLAUDE.md")).length).toBeLessThan(125_000);
  });

  // Rounds 100 and 101: a plan's heading and an adopted diff couldn't go, for the entries that linked them.
  it("notes an older journal entry's link to a heading or a tried diff that has gone, and fails any other", () => {
    const repo = tempRepo("efsim-past-links-");
    const entry = "[a](../plan.md#stage-2) [b](../tried/x.diff) [c](../gone.md)\n";
    repo.commit("base", { "docs/plan.md": "# Plan\n", "docs/journal/1.md": entry, "docs/other.md": "[a](plan.md#stage-2)\n" });
    repo.write("docs/journal/1.md", `${entry}[d](../plan.md#stage-3)\n`);
    repo.write("docs/journal/2.md", entry);
    const links = (file: string) => brokenLinks([file], repo.root).map((b) => [b.target, b.past]);
    expect(links("docs/journal/1.md")).toEqual([["../plan.md#stage-2", true], ["../tried/x.diff", true], ["../gone.md", false], ["../plan.md#stage-3", false]]);
    expect(links("docs/journal/2.md").filter(([, past]) => past)).toEqual([]);
    expect(links("docs/other.md")).toEqual([["plan.md#stage-2", false]]);
    repo.remove();
  });

  it("finds a missing file, a missing anchor, and skips code and web links", () => {
    const root = mkdtempSync(join(tmpdir(), "efsim-links-"));
    mkdirSync(join(root, "docs"));
    writeFileSync(join(root, "docs", "a.md"), "# A title\n\n## Skills and buffs from SkillData / BuffData\n");
    writeFileSync(
      join(root, "docs", "b.md"),
      ["[ok](a.md#a-title) [ok2](a.md#skills-and-buffs-from-skilldata--buffdata) [web](https://x.org/y)", "[gone](c.md) [bad](a.md#nope)", "`[code](z.md)`", "```", "[fenced](z.md)", "```", "[self](#b) ", "# B"].join("\n"),
    );
    expect(brokenLinks(["docs/a.md", "docs/b.md"], root).map((b) => [b.line, b.target])).toEqual([
      [2, "c.md"],
      [2, "a.md#nope"],
    ]);
    expect(slug("Diagnosis, marginal values, gear on rules (phase 2, 2026-11-16)")).toBe("diagnosis-marginal-values-gear-on-rules-phase-2-2026-11-16");
  });

  // Round 40 (the round-39-stages report point 1): a test heading's status in its slug broke the ready table's link.
  it("refuses a heading's slug where the heading carries its own id, names the nearest anchor, and --fix rewrites both", () => {
    const root = mkdtempSync(join(tmpdir(), "efsim-anchors-"));
    mkdirSync(join(root, "docs"));
    writeFileSync(join(root, "docs", "t.md"), ['### <a id="test-7"></a>7. Does X stack? (ready)', "", "### 8. Plain heading (done)", "", "## Other notes"].join("\n"));
    writeFileSync(
      join(root, "docs", "r.md"),
      ["[a](t.md#test-7) [b](t.md#7-does-x-stack-ready)", "[c](t.md#7-does-x-stack-asked) [d](t.md#8-plain-heading-ready)", "[e](t.md#other-note)"].join("\n"),
    );
    const broken = brokenLinks(["docs/r.md"], root);
    expect(broken.map((b) => [b.line, b.target])).toEqual([
      [1, "t.md#7-does-x-stack-ready"],
      [2, "t.md#7-does-x-stack-asked"],
      [2, "t.md#8-plain-heading-ready"],
      [3, "t.md#other-note"],
    ]);
    expect(broken[0]?.why).toContain("link #test-7");
    expect(broken[1]?.why).toContain("nearest: #test-7");
    expect(broken[3]?.why).toContain("nearest: #other-notes");
    expect(fixLinks(broken, root)).toEqual([
      "docs/r.md:1: #7-does-x-stack-ready → #test-7",
      "docs/r.md:2: #7-does-x-stack-asked → #test-7",
      "docs/r.md:2: #8-plain-heading-ready → #8-plain-heading-done",
    ]);
    expect(readFileSync(join(root, "docs", "r.md"), "utf8").split("\n").slice(0, 2)).toEqual([
      "[a](t.md#test-7) [b](t.md#test-7)",
      "[c](t.md#test-7) [d](t.md#8-plain-heading-done)",
    ]);
    expect(brokenLinks(["docs/r.md"], root).map((b) => b.target)).toEqual(["t.md#other-note"]);
  });
});

// Round 64 (the round-63-laevatain-wulfgard report point 2): open-problems cited "Laevatain's Scorching Heart" below,
// an item no heading or bold text of the file names.
describe("quoted item names (docs/open-problems.md)", () => {
  it("every quoted name cited below, above or in names a heading or bold item of its file", () => {
    expect(danglingDocs().map((d) => `${d.file}:${d.line}: "${d.name}"`)).toEqual([]);
  });

  it("checks a quoted name before below or above, or after in, see or under, against headings and bold items", () => {
    const text = [
      "## The enemy's clock: a combo holds every clock (2026-11-26)",
      "",
      "- **Casts made before",
      "  their cooldown (2026-11-28):** text.",
      'One ("The enemy\'s clock", below), "Casts made before their cooldown" above, see "The Enemy’s Clock".',
      'Gone: "Laevatain\'s Scorching',
      '  Heart" below; in "Nothing here at all".',
      'Not cited: "Pierced File: Ballista-B" and ("Fits need a mechanism"); `in "Code Name"`; docs/x.md "Other Heading".',
    ].join("\n");
    expect(danglingNames(text)).toEqual([
      { line: 6, name: "Laevatain's Scorching Heart" },
      { line: 7, name: "Nothing here at all" },
    ]);
  });
});

describe("citations of a source file's identifier (round 15: round 14's own report point 3)", () => {
  it("every \"<file>.ts <identifier>\" in the docs and sources names one that file declares", () => {
    // A CLAUDE.md citation a docs/for-the-lead/ file replaces is the lead's to apply (round 58): `node
    // scripts/check-links.ts --propose <slug>` writes the block for one in CLAUDE.md.
    expect(staleCitations().filter((c) => !c.proposed).map((c) => `${c.file}:${c.line}: "${c.cited}": ${c.why}`)).toEqual([]);
  });

  it("finds a moved function's citation, and skips prose words, wildcards, history and other trees' files", () => {
    const root = mkdtempSync(join(tmpdir(), "efsim-cites-"));
    mkdirSync(join(root, "packages", "logs"), { recursive: true });
    mkdirSync(join(root, "docs", "journal"), { recursive: true });
    writeFileSync(join(root, "packages", "logs", "query.ts"), "export function replayTimeStops() {}\nexport interface ReplayTimeStop {\n  readonly tickRead?: true;\n}\n");
    // Round 60 (the round-58-splitting-and-smoke report point 3): an example after "e.g." or on a cite-example: line is no citation.
    writeFileSync(join(root, "docs", "a.md"), ["query.ts replayTimeStops and query.ts `ReplayTimeStop.tickRead`", "query.ts chainStepFor; query.ts and more; query.ts `POLICY_*`", "other.ts movedAway", "a citation, e.g. `logs/query.ts STATE_KEY`, e.g. query.ts oldName", "cite-example: query.ts oneMore"].join("\n"));
    writeFileSync(join(root, "docs", "journal", "x.md"), "query.ts chainStepFor\n");
    spawnSync("git", ["init", "-q"], { cwd: root });
    expect(staleCitations(root).map((c) => [c.file, c.line, c.identifier])).toEqual([["docs/a.md", 2, "chainStepFor"]]);
    expect([...declaredNames('case "openCombo": { readonly attr: X }')]).toEqual(expect.arrayContaining(["openCombo", "attr"]));
  });

  // Round 58 (the round-56-engine-records report point 2): a move CLAUDE.md cites, proposed for the lead.
  it("reports a stale CLAUDE.md citation a docs/for-the-lead/ block replaces as proposed, and --propose writes that block", () => {
    const root = mkdtempSync(join(tmpdir(), "efsim-lead-"));
    mkdirSync(join(root, "packages", "engine", "src", "planning"), { recursive: true });
    mkdirSync(join(root, "packages", "engine", "src", "timeline"), { recursive: true });
    mkdirSync(join(root, "docs", "for-the-lead"), { recursive: true });
    writeFileSync(join(root, "packages", "engine", "src", "planning", "search.ts"), "export function search() {}\n");
    writeFileSync(join(root, "packages", "engine", "src", "timeline", "statekey.ts"), "export const STATE_KEY = [];\n");
    const line = "A new TimelineState field needs its planning/search.ts STATE_KEY rule (tests/state-key.test.ts).";
    writeFileSync(join(root, "CLAUDE.md"), `# Rules\n\n${line}\n`);
    writeFileSync(join(root, "docs", "for-the-lead", "README.md"), "```\n@@@ CLAUDE.md\n<<<<<<<\nplanning/search.ts STATE_KEY\n=======\nx\n>>>>>>>\n```\n");
    spawnSync("git", ["init", "-q"], { cwd: root });
    const before = staleCitations(root);
    expect(before.map((c) => [c.file, c.line, c.cited, c.proposed])).toEqual([["CLAUDE.md", 3, "planning/search.ts STATE_KEY", undefined]]);
    expect(before[0]?.declaredIn).toEqual(["packages/engine/src/timeline/statekey.ts"]);
    expect(before[0]?.why).toContain("(declared in packages/engine/src/timeline/statekey.ts)");
    expect(proposedLine(line, "planning/search.ts STATE_KEY", "packages/engine/src/timeline/statekey.ts")).toBe("A new TimelineState field needs its timeline/statekey.ts STATE_KEY rule (tests/state-key.test.ts).");
    expect(proposedLine("search.ts `STATE_KEY`", "search.ts `STATE_KEY", "a/b/statekey.ts")).toBe("statekey.ts `STATE_KEY`");
    expect(writeProposals(before, "round-9-x", root)).toEqual(['CLAUDE.md:3: "planning/search.ts STATE_KEY" → packages/engine/src/timeline/statekey.ts', "wrote 1 block(s) to docs/for-the-lead/round-9-x.md"]);
    const proposal = readFileSync(join(root, "docs", "for-the-lead", "round-9-x.md"), "utf8");
    expect(proposal).toContain(`<<<<<<<\n${line}\n=======\nA new TimelineState field needs its timeline/statekey.ts STATE_KEY rule`);
    expect(leadProposals(root).map((p) => p.file)).toEqual(["docs/for-the-lead/round-9-x.md"]);
    const after = staleCitations(root);
    expect(after.map((c) => c.proposed)).toEqual(["docs/for-the-lead/round-9-x.md"]);
    // Proposed once: --propose again writes nothing.
    expect(writeProposals(after, "round-9-x", root)).toEqual(["nothing to propose"]);
    // The proposal files' own old citations aren't checked; a doc's other than CLAUDE.md is never "proposed".
    writeFileSync(join(root, "docs", "a.md"), `${line}\n`);
    expect(staleCitations(root).map((c) => [c.file, c.proposed ?? null])).toEqual([
      ["CLAUDE.md", "docs/for-the-lead/round-9-x.md"],
      ["docs/a.md", null],
    ]);
  });

  // Round 64 (the round-62-guards-paperwork report point 4): a block's new text cited "state.ts windowOf", which only
  // tests/helpers/state.ts declares, and the lead fixed it by hand on applying the block.
  it("checks a docs/for-the-lead/ block's new citations as CLAUDE.md's, on their line of the proposal", () => {
    const root = mkdtempSync(join(tmpdir(), "efsim-lead-new-"));
    mkdirSync(join(root, "packages", "engine", "src", "timeline"), { recursive: true });
    mkdirSync(join(root, "tests", "helpers"), { recursive: true });
    mkdirSync(join(root, "docs", "for-the-lead"), { recursive: true });
    writeFileSync(join(root, "packages", "engine", "src", "timeline", "state.ts"), "export interface TimelineState {}\nexport function stateOf() {}\n");
    writeFileSync(join(root, "tests", "helpers", "state.ts"), "export function windowOf() {}\n");
    writeFileSync(join(root, "CLAUDE.md"), "# Rules\n\nThe tests compare windows (old words), state.ts stateOf.\n");
    const block = ["# For the lead: round-9-y", "", "```", "@@@ CLAUDE.md", "<<<<<<<", "(old words), state.ts stateOf.", "=======", "through state.ts windowOf and tests/helpers/state.ts windowOf, state.ts stateOf.", ">>>>>>>", "```", ""];
    writeFileSync(join(root, "docs", "for-the-lead", "round-9-y.md"), block.join("\n"));
    spawnSync("git", ["init", "-q"], { cwd: root });
    expect(leadProposals(root).map((p) => p.newLine)).toEqual([8]);
    const stale = staleCitations(root);
    // The full path resolves; the old text's own citation is CLAUDE.md's line's (here a good one).
    expect(stale.map((c) => [c.file, c.line, c.cited, c.proposed ?? null])).toEqual([["docs/for-the-lead/round-9-y.md", 8, "state.ts windowOf", null]]);
    expect(stale[0]?.why).toContain("a proposed CLAUDE.md line: name the file that declares it (tests/helpers/state.ts by its path)");
  });
});

// Round 68 (the round-67-teammates report point 4): two agents of one round took test 131.
// Round 73 (the round-72-enemy-clock report point 2): docs/design/assumptions.md quoted counts from round 71's scratch
// scripts, gone with their worktree.
describe("scratch citations in the standing docs", () => {
  it("no standing doc cites a scratch script it didn't cite at the merge base with main", () => {
    expect(scratchCitations().filter((s) => s.added).map((s) => `${s.file}:${s.line}: "${s.cited}": move it to scripts/probes/ or name the command`)).toEqual([]);
  });

  it("finds a scratch path or the words, the placeholder aside, and counts a branch's new one by its key", () => {
    expect(scratchCites("a `scratch/twl/fit.ts` grid; scripts/probes/x.ts; node scratch/x.ts\nScratch probes, not kept; a scratch-free scratch script").map((c) => [c.line, c.cited])).toEqual([
      [1, "scratch/twl/fit.ts"],
      [2, "Scratch probes"],
      [2, "scratch script"],
    ]);
    // Round 84 (the round-73-c-records-docs-checks report point 2): a question table's first cell asks, it cites nothing.
    expect(scratchCites("| Which cache a scratch script should read | `efsim zmdlogs hits --cache-dir` |\n| Counts of scratch/a.ts | 12 (a scratch probe) |").map((c) => [c.line, c.cited])).toEqual([
      [2, "scratch/a.ts"],
      [2, "scratch probe"],
    ]);
    expect(["docs/design/rules.md", "docs/open-problems.md", "docs/journal/2026-12-19-01-x.md", "docs/friction/x.md", "docs/tried/README.md", "docs/for-the-lead/x.md", "CLAUDE.md"].filter(isStandingDoc)).toEqual(["docs/design/rules.md", "docs/open-problems.md"]);
    const repo = tempRepo("efsim-scratch-cites-");
    const base = repo.commit("base", { "docs/a.md": "counts (scratch scripts, not kept)\nscratch/old.ts\n", "docs/journal/x.md": "scratch/j.ts\n" });
    // A reflowed paragraph keeps its old citations; a new path, a second "scratch script" and a new doc's are added.
    repo.write("docs/a.md", "counts\n(a scratch script,\nnot kept) scratch/old.ts and scratch/new.ts; a scratch probe\n");
    repo.write("docs/b.md", "scratch/b.ts\n");
    repo.write("docs/journal/x.md", "scratch/j.ts scratch/k.ts\n");
    expect(scratchCitations(repo.root, base).map((s) => [s.file, s.line, s.cited, s.added])).toEqual([
      ["docs/a.md", 2, "scratch script", false],
      ["docs/a.md", 3, "scratch/old.ts", false],
      ["docs/a.md", 3, "scratch/new.ts", true],
      ["docs/a.md", 3, "scratch probe", true],
      ["docs/b.md", 1, "scratch/b.ts", true],
    ]);
  });
});

describe("check-links --renumber-test", () => {
  it("renumbers a test's heading, links, queue row, reply and mentions, nothing longer", () => {
    expect(renumberTestLine('### <a id="test-131"></a>131. Liino as a teammate (ready)', 131, 132)).toBe('### <a id="test-132"></a>132. Liino as a teammate (ready)');
    expect(renumberTestLine("| 20 | [131](#test-131) Liino | `131: never` |", 131, 132)).toBe("| 20 | [132](#test-132) Liino | `132: never` |");
    expect(renumberTestLine("her AI ([test 131](in-game-tests.md#test-131)); In-game test 131.", 131, 132)).toBe("her AI ([test 132](in-game-tests.md#test-132)); In-game test 132.");
    expect(renumberTestLine("test 1310, test 131.5 s, #test-1311, 131 presses, at 131.6 s", 131, 132)).toBe("test 1310, test 131.5 s, #test-1311, 131 presses, at 131.6 s");
  });

  it("reads the lines a diff adds", () => {
    const diff = ["diff --git a/x.md b/x.md", "--- a/x.md", "+++ b/x.md", "@@ -3 +3,2 @@", "-a", "+b", "+c", "@@ -9,0 +11 @@", "+d", "diff --git a/y.md b/y.md", "+++ /dev/null", "@@ -1 +0,0 @@"].join("\n");
    expect([...addedLines(diff)].map(([f, s]) => [f, [...s]])).toEqual([["x.md", [3, 4, 11]]]);
  });

  it("rewrites only the lines the branch added, refuses a number taken, and names the other test's lines", () => {
    // The throwaway repository: tests/helpers/git-repo.ts tempRepo (round 71, its first user).
    const repo = tempRepo("efsim-renumber-");
    const root = repo.root;
    const other = '### <a id="test-131"></a>131. Typhoeus (ready)';
    const base = repo.commit("base", { "docs/in-game-tests.md": `# Tests\n\n${other}\n`, "docs/open-problems.md": "Typhoeus: in-game test 131.\n" });
    writeFileSync(join(root, "docs", "in-game-tests.md"), `# Tests\n\n${other}\n\n### <a id="test-131"></a>131. Liino (ready)\n\n**Reply, e.g.:** \`131: never\`.\n`);
    writeFileSync(join(root, "docs", "open-problems.md"), "Typhoeus: in-game test 131.\nLiino: [test 131](in-game-tests.md#test-131).\n");
    writeFileSync(join(root, "docs", "new.md"), "See test 131.\n");
    const out = renumberTest(131, 132, base, root);
    expect(out[0]).toMatch(/^renumbered test 131 → 132 in 4 line\(s\)/);
    expect(readFileSync(join(root, "docs", "in-game-tests.md"), "utf8")).toBe(`# Tests\n\n${other}\n\n### <a id="test-132"></a>132. Liino (ready)\n\n**Reply, e.g.:** \`132: never\`.\n`);
    expect(readFileSync(join(root, "docs", "open-problems.md"), "utf8")).toBe("Typhoeus: in-game test 131.\nLiino: [test 132](in-game-tests.md#test-132).\n");
    expect(readFileSync(join(root, "docs", "new.md"), "utf8")).toBe("See test 132.\n");
    expect(out.filter((l) => l.startsWith("  docs/")).slice(-2)).toEqual([`  docs/in-game-tests.md:3: ${other}`, "  docs/open-problems.md:1: Typhoeus: in-game test 131."]);
    expect(() => renumberTest(132, 131, base, root)).toThrow(/docs\/in-game-tests.md:3 already has test 131/);
  });

  it("reads the line texts a diff adds", () => {
    const diff = ["diff --git a/x.md b/x.md", "--- a/x.md", "+++ b/x.md", "@@ -3 +3,2 @@", "-a", "+b", "+c", "diff --git a/y.md b/y.md", "+++ /dev/null", "@@ -1 +0,0 @@", "-z"].join("\n");
    expect([...addedTexts(diff)].map(([f, s]) => [f, [...s]])).toEqual([["x.md", ["b", "c"]]]);
  });

  // Round 70 (the round-68-friction-tools report point 2): the clash shows at the merge, as conflict regions.
  it("names a clash before the merge, and renumbers one side's test inside the conflicted merge", () => {
    const repo = tempRepo("efsim-renumber-merge-");
    const root = repo.root;
    const head = "# Tests\n\n| test | reply |\n|---|---|\n";
    repo.commit("base", { "docs/in-game-tests.md": `${head}\n## Tests\n` });
    repo.branch("agent");
    repo.commit("agent's test 131", { "docs/in-game-tests.md": `${head}| [131](#test-131) Liino | \`131: never\` |\n\n## Tests\n\n### <a id="test-131"></a>131. Liino (ready)\n`, "docs/open-problems.md": "Liino: [test 131](in-game-tests.md#test-131).\n" });
    repo.checkout("main");
    repo.commit("main's test 131", { "docs/in-game-tests.md": `${head}| [131](#test-131) Typhoeus | \`131: first\` |\n\n## Tests\n\n### <a id="test-131"></a>131. Typhoeus (ready)\n` });
    repo.checkout("agent");
    expect(testNumberClashes("HEAD", "main", root)).toEqual([131]);
    expect(() => renumberTest(131, 132, undefined, root, "theirs")).toThrow(/--side goes with a merge in progress/);
    expect(repo.mergeExpectingConflict("main")).toEqual(["docs/in-game-tests.md"]);
    expect(() => renumberTest(131, 132, undefined, root)).toThrow(/a merge is in progress \(MERGE_HEAD\): add --side ours\|theirs/);
    const out = renumberTest(131, 132, undefined, root, "ours");
    expect(out[0]).toMatch(/^renumbered test 131 → 132 in 3 line\(s\) added by HEAD's side/);
    const merged = readFileSync(join(root, "docs", "in-game-tests.md"), "utf8");
    expect(merged).toContain("| [132](#test-132) Liino | `132: never` |");
    expect(merged).toContain('### <a id="test-132"></a>132. Liino (ready)');
    expect(merged).toContain("| [131](#test-131) Typhoeus | `131: first` |");
    expect(merged).toContain('### <a id="test-131"></a>131. Typhoeus (ready)');
    // open-problems.md merged cleanly: its line is the agent's, by text.
    expect(readFileSync(join(root, "docs", "open-problems.md"), "utf8")).toBe("Liino: [test 132](in-game-tests.md#test-132).\n");
  });
});
