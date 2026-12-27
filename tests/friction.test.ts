// scripts/friction.ts: an improvement round's outcome skeletons and carried backlog points.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { agentMap, agentOrder, agentsOf, appliedOutcomes, backlogHead, backlogTaskDraft, carriedFrom, carry, carryLists, changeSummary, commitRowsNaming, commitsNaming, filesOf, fromFlags, isCodeCommit, isDocsOnly, isPaperwork, mergeAgent, outcomeSections, TASK_PLACEHOLDER, withTaskDraft, movedLinks, numberedParts, outcomeKind, outcomeTally, reportSlug, subjectOf, summaryDraft, type CommitRow, missingFiles, outcomeSkeleton, pairsOf, points, pointWeight, sizeReport, SPLIT_POINTS, splitReport, unparked, unparkedText, withoutNumbers, wrap, type Unparked } from "../scripts/friction.ts";

const report = ["# A report (2026-11-23)", "", "Task: x.", "", "## 1. First thing.", "", "- **What happened:** a.", "- **From:** round 4.", "", "## 2. Second", "- **What happened:** b.", "", "## What worked well", "", "Fine."].join("\n");

describe("friction.ts", () => {
  it("reads the numbered points", () => {
    expect(points(report).map((p) => [p.n, p.title])).toEqual([
      [1, "First thing."],
      [2, "Second"],
    ]);
  });

  it("writes an outcome skeleton", () => {
    expect(outcomeSkeleton(report, 6)).toBe("## Outcome (round 6)\n\n- 1 (First thing): \n- 2 (Second): ");
  });

  it("carries points renumbered, their From lines extended", () => {
    const out = carry(report, [2, 1], 5, "round 5's backlog,");
    expect(out).toContain("## 5. Second\n- **What happened:** b.\n- **From:** round 5's backlog, point 2.");
    expect(out).toContain("## 6. First thing.\n\n- **What happened:** a.\n- **From:** round 4; round 5's backlog, point 1.");
    expect(() => carry(report, [3], 1, "x")).toThrow(/no point 3/);
  });

  it("extends a wrapped From paragraph at its end", () => {
    const wrapped = ["## 1. One", "- **From:** round 4's backlog, point 2; docs/friction-done/", "  x.md point 1.", "- **Why it helps:** y."].join("\n");
    expect(carry(wrapped, [1], 1, "round 6's backlog,")).toContain("- **From:** round 4's backlog, point 2; docs/friction-done/\n  x.md point 1; round 6's backlog, point 1.\n- **Why it helps:** y.");
  });
});

describe("friction.ts outcomes --backlog (round 10's own report point 2)", () => {
  it("fills in the points a new backlog's From lines carry", () => {
    const backlog = [
      "# Backlog",
      "## 1. A",
      "- **From:** docs/friction-done/2026-11-23-x.md point 4; docs/friction-done/",
      "  2026-11-24-the-report.md points 1 (the parts export, round 2) and 3.",
      "## 2. B",
      "- **From:** docs/friction-done/2026-11-24-the-report.md point 2.",
      "## 3. C",
      "- **From:** docs/friction-done/2026-11-24-other.md point 1.",
    ].join("\n");
    const carried = carriedFrom(backlog, "docs/friction/2026-11-24-the-report.md");
    expect([...carried].sort((a, b) => a[0] - b[0])).toEqual([[1, [{ k: 1, part: "the parts export, round 2" }]], [2, [{ k: 2 }]], [3, [{ k: 1 }]]]);
    const r = ["## 1. One", "## 2. Two", "## 3. Three", "## 4. Four"].join("\n");
    // A parenthesis after the number: only that part carried (round 16's own report point 2).
    expect(outcomeSkeleton(r, 11, { name: "backlog.md", carried })).toBe("## Outcome (round 11)\n\n- 1 (One): done but the parts export, round 2 (carried: backlog.md point 1)\n- 2 (Two): carried (backlog.md point 2)\n- 3 (Three): carried (backlog.md point 1)\n- 4 (Four): ");
    // carry --label "<name>," writes "<file>, point n" (round 15).
    expect([...carriedFrom("## 1. A\n- **From:** docs/friction-done/2026-11-26-backlog-after-round-14.md, point 1.", "docs/friction/2026-11-26-backlog-after-round-14.md")]).toEqual([[1, [{ k: 1 }]]]);
    // A backlog by the label carry writes for it, "backlog after round N" (round 19, round 18's own report point 2).
    expect([...carriedFrom("## 2. B\n- **From:** docs/friction-done/2026-11-27-away-statuses.md point 2; backlog after round 17, point 1.", "docs/friction/2026-11-27-backlog-after-round-17.md")]).toEqual([[1, [{ k: 2 }]]]);
  });

  // Round 68 (the round-66-paperwork report point 1): "(the part carried: (a), …)" was cut at its first inner ")".
  it("reads a From parenthesis to its balancing parenthesis", () => {
    expect(numberedParts("point 1 (the part carried: (a), the friction README's line), 3 and (round 4) 5")).toEqual([{ n: 1, part: "the part carried: (a), the friction README's line" }, { n: 3 }, { n: 5 }]);
    const backlog = "## 3. C\n- **From:** 2026-12-08-x-friction.md point 3 (the part carried: option (c), a test registering itself).";
    expect([...carriedFrom(backlog, "docs/friction/2026-12-08-x-friction.md")]).toEqual([[3, [{ k: 3, part: "the part carried: option (c), a test registering itself" }]]]);
    expect(fromFlags("## 1. A\n- **From:** x.md point 2 (round 58's findings (above)).", [1])).toEqual([`point 1: "(round 58's findings (above))" after point 2 reads as history, yet outcomes takes a parenthesis as the part carried ("done but round 58's findings (above) …"): drop it, or write the part ("(its count)") or "(carried whole: …)"`]);
  });

  // Round 30 (round 29's own report point 3): the commits whose messages name a report's points fill its outcomes.
  it("fills `done (<hashes>)` from the commits that name a report's point by its slug or file", () => {
    const log = [
      { hash: "aaa1111", message: "measure: x\n\nThe round-31-arcane report point 2: …; round 29's own report point 1." },
      { hash: "bbb2222", message: "views\n\nthe round-31-arcane report points 1 and 3, and the\nround-31-liino report point 2" },
      { hash: "ccc3333", message: "docs: 2026-12-02-round-31-arcane.md point 3" },
    ];
    expect([...commitsNaming("docs/friction/2026-12-02-round-31-arcane.md", log)].sort((a, b) => a[0] - b[0])).toEqual([[1, ["bbb2222"]], [2, ["aaa1111"]], [3, ["bbb2222", "ccc3333"]]]);
    expect([...commitsNaming("docs/friction/2026-12-02-round-29-friction.md", log)]).toEqual([[1, ["aaa1111"]]]);
    expect([...commitsNaming("docs/friction/2026-12-02-round-31-liino.md", log)]).toEqual([[2, ["bbb2222"]]]);
    expect(outcomeSkeleton("## 1. One\n## 2. Two", 30, undefined, new Map([[2, ["aaa1111"]]]))).toBe("## Outcome (round 30)\n\n- 1 (One): \n- 2 (Two): done (aaa1111): ");
    // Round 34 (round 33's own report point 2): done by a commit with a part carried, one sentence.
    const carried = new Map([[2, [{ k: 3, part: "its HitTarget.how" }]]]);
    expect(outcomeSkeleton("## 1. One\n## 2. Two", 34, { name: "b.md", carried }, new Map([[2, ["4291463"]]]))).toBe("## Outcome (round 34)\n\n- 1 (One): \n- 2 (Two): done (4291463) but its HitTarget.how (carried: b.md point 3): ");
  });

  // Round 60 (the round-58-splitting-and-smoke report point 1): the commits' subjects and agents draft the outcomes.
  it("drafts a done point's text from its commits' subjects, each after its agent", () => {
    expect(subjectOf("gates: a window's opener (the round-59-combo-windows report point 4).\n\nbody")).toBe("gates: a window's opener");
    expect(subjectOf("Probe x: --kind combo (round 59 agent A)")).toBe("Probe x: --kind combo");
    expect(subjectOf("views: per cast (a record)")).toBe("views: per cast (a record)");
    const log: CommitRow[] = [
      { hash: "aaa1111", message: "measure: x (the round-31-arcane report point 2)", agent: "agent A" },
      { hash: "bbb2222", message: "views: y\n\nthe round-31-arcane report point 2", agent: "agent B" },
      { hash: "ccc3333", message: "docs: z (2026-12-02-round-31-arcane.md point 2)", agent: "agent A" },
    ];
    const rows = commitRowsNaming("docs/friction/2026-12-02-round-31-arcane.md", log);
    expect(outcomeSkeleton("## 1. One\n## 2. Two", 60, undefined, rows)).toBe("## Outcome (round 60)\n\n- 1 (One): \n- 2 (Two): done (aaa1111, bbb2222, ccc3333): agent A: measure: x; docs: z; agent B: views: y");
    expect(changeSummary([{ name: "docs/friction/2026-12-02-round-31-arcane.md", text: "## 1. One\n## 2. Two" }], log)).toBe(
      ["- **agent A**:", "  - aaa1111: measure: x (round-31-arcane point 2)", "  - ccc3333: docs: z (round-31-arcane point 2)", "- **agent B**:", "  - bbb2222: views: y (round-31-arcane point 2)"].join("\n"),
    );
  });

  // Round 64 (the round-62-guards-paperwork report point 3): a paperwork commit (a for-the-lead file, a journal entry)
  // named every point; the summary listed a commit once per point and its agents by first commit.
  it("leaves a paperwork commit out of a point another commit names, and lists a commit once, the agents by letter", () => {
    expect(isPaperwork({ files: ["docs/for-the-lead/round-62-d.md", "docs/journal/2026-12-08-01-x.md", "docs/journal.md"] })).toBe(true);
    expect(isPaperwork({ files: ["docs/friction/README.md", "docs/friction-done/x.md", "docs/roadmap.md"] })).toBe(true);
    expect(isPaperwork({ files: ["docs/for-the-lead/round-62-d.md", "scripts/friction.ts"] })).toBe(false);
    expect(isPaperwork({ files: [] })).toBe(false);
    expect(isPaperwork({})).toBe(false);
    const report = "docs/friction/2026-12-08-round-62-guards.md";
    const log: CommitRow[] = [
      { hash: "bbb0001", message: "lint: x (the round-62-guards report point 2)", agent: "agent B", files: ["scripts/lint-changed.ts"] },
      { hash: "aaa0001", message: "measure: y (the round-62-guards report points 1 and 3)", agent: "agent A", files: ["scripts/measure.ts"] },
      { hash: "aaa0002", message: "for-the-lead: A's lines (the round-62-guards report points 1, 3 and 4)", agent: "agent A", files: ["docs/for-the-lead/round-62-a.md"] },
    ];
    const rows = commitRowsNaming(report, log);
    expect(outcomeSkeleton("## 1. One\n## 2. Two\n## 3. Three\n## 4. Four", 64, undefined, rows)).toBe(
      ["## Outcome (round 64)", "", "- 1 (One): done (aaa0001): agent A: measure: y", "- 2 (Two): done (bbb0001): agent B: lint: x", "- 3 (Three): done (aaa0001): agent A: measure: y", "- 4 (Four): done (aaa0002): agent A: for-the-lead: A's lines"].join("\n"),
    );
    expect(changeSummary([{ name: report, text: "## 1. One\n## 2. Two\n## 3. Three\n## 4. Four" }], log)).toBe(
      ["- **agent A**:", "  - aaa0001: measure: y (round-62-guards point 1, round-62-guards point 3)", "  - aaa0002: for-the-lead: A's lines (round-62-guards point 4)", "- **agent B**:", "  - bbb0001: lint: x (round-62-guards point 2)"].join("\n"),
    );
    expect([undefined, "worktree-x", "agent B", "agent A"].sort(agentOrder)).toEqual(["agent A", "agent B", "worktree-x", undefined]);
  });

  // Round 68 (the round-66-paperwork report point 2): a merge of main quoting the merged branches' messages, and a
  // closing commit of the journal, the proposals and a design-doc section, were drafted as a point's work.
  it("leaves out a merge, and a paperwork-and-design-docs commit beside a code commit", () => {
    const report = "docs/friction/2026-12-08-round-65-speed.md";
    const log: CommitRow[] = [
      { hash: "ddd0001", message: "rules: x (the round-65-speed report point 3)", agent: "agent D", files: ["packages/engine/src/planning/rules.ts"] },
      { hash: "ddd0002", message: "Round 66 D: the journal; CLAUDE.md proposals (the round-65-speed report points 3 and 4)", agent: "agent D", files: ["docs/journal/2026-12-08-01-x.md", "docs/journal.md", "docs/design/rules.md", "docs/for-the-lead/round-66-d.md"] },
      { hash: "ddd0003", message: "Merge main into round 66 D\n\nIt brought: rules: y (the round-65-speed report point 5)", agent: "agent D", merge: true },
    ];
    const rows = commitRowsNaming(report, log);
    expect([...rows].map(([n, cs]) => [n, cs.map((c) => c.hash)])).toEqual([
      [3, ["ddd0001"]],
      [4, ["ddd0002"]],
    ]);
    expect(isCodeCommit({ files: ["docs/design/rules.md", "README.md"] })).toBe(false);
    expect(isCodeCommit({ files: ["docs/design/rules.md", "scripts/bench.ts"] })).toBe(true);
  });

  // Round 70 (the round-68-paperwork report point 1): 9078f79, a closing commit of the journal, the proposals and
  // docs/open-problems.md, was drafted under four points a code commit named; it stays where it is a point's only work.
  it("leaves out a docs-only commit (the journal and open-problems) beside a code commit naming the same point", () => {
    const report = "docs/friction/2026-12-08-round-67-world-hold.md";
    const log: CommitRow[] = [
      { hash: "aaa0001", message: "unaided: x (the round-67-world-hold report point 1)", agent: "agent A", files: ["packages/logs/src/unaided.ts"] },
      { hash: "9078f79", message: "Round 68 A: the journal entry, open-problems' unaided numbers, CLAUDE.md proposals (the round-67-world-hold report points 1 and 2)", agent: "agent A", files: ["docs/journal/2026-12-09-01-x.md", "docs/journal.md", "docs/for-the-lead/round-68-a.md", "docs/open-problems.md"] },
    ];
    expect([...commitRowsNaming(report, log)].map(([n, cs]) => [n, cs.map((c) => c.hash)])).toEqual([
      [1, ["aaa0001"]],
      [2, ["9078f79"]],
    ]);
    expect(isDocsOnly({ files: ["docs/open-problems.md", "CLAUDE.md"] })).toBe(true);
    expect(isDocsOnly({ files: ["docs/open-problems.md", "scripts/x.ts"] })).toBe(false);
    expect(isDocsOnly({ files: [] })).toBe(false);
    // The backlog's Task draft leaves a journal commit out even where it is a point's only work.
    expect(backlogTaskDraft([{ name: report, text: "## 1. One\n## 2. Two" }], log)).toBe("- agent A: unaided: x");
  });

  it("names the agent whose merge brought each commit, the innermost merge first", () => {
    expect(mergeAgent("Merge round 59 A: cooldowns")).toBe("agent A");
    expect(mergeAgent("Merge branch 'worktree-agent-x' into claude/y", agentMap("worktree-agent-x=C"))).toBe("agent C");
    expect(mergeAgent("Merge branch 'worktree-agent-z' into claude/y")).toBe("worktree-agent-z");
    expect(mergeAgent("Merge branch 'main' into worktree-agent-x")).toBeNull();
    // HEAD's own line d1, d2; main's merge m1 brought the lead's l1 and agent A's merge a0 (a1, a2).
    const merges = [
      { parents: ["a0p1", "a2"], subject: "Merge branch 'wa' into lead" },
      { parents: ["d1", "a0"], subject: "Merge branch 'main' into wd" },
    ];
    const brought = (a: string, b: string) => (b === "a2" ? ["a1", "a2"] : a === "d1" ? ["l1", "a1", "a2", "a0"] : []);
    expect([...agentsOf(["d1", "a1", "a2", "l1", "d2"], merges, brought, agentMap("wa=A,wd=D"), "wd")]).toEqual([
      ["d1", "agent D"],
      ["a1", "agent A"],
      ["a2", "agent A"],
      ["d2", "agent D"],
    ]);
    expect(() => agentMap("wa")).toThrow(/--agents/);
  });

  // Round 31 (round 30's own report point 3): a quoted mention is an example of the convention, not a claim.
  it("skips mentions inside quotation marks or backticks", () => {
    const log = [
      { hash: "ddd4444", message: 'friction.ts: commits name a point by its slug ("the round-31-arcane report point 2",\n`round 29\'s own report point 1`); round 30\'s own report point 3.' },
    ];
    expect([...commitsNaming("docs/friction/2026-12-02-round-31-arcane.md", log)]).toEqual([]);
    expect([...commitsNaming("docs/friction/2026-12-02-round-29-friction.md", log)]).toEqual([]);
    expect([...commitsNaming("docs/friction/2026-12-02-round-30-friction.md", log)]).toEqual([[3, ["ddd4444"]]]);
  });
});

// Round 66 (the round-64-paperwork report points 1, 2 and 5): the summary's mechanical half drafted, and the links the
// reports' move breaks named before the git mv.
describe("friction.ts summary's whole draft and move-links (round 66)", () => {
  const report = "docs/friction/2026-12-08-round-64-paperwork-friction.md";
  const log: CommitRow[] = [{ hash: "eee0001", message: "friction.ts: x (the round-64-paperwork report point 5)", agent: "agent E", files: ["scripts/friction.ts"] }];
  const backlog = ["# Backlog", "", "## 1. Old one", "", "- **From:** backlog after round 62, point 2.", "", "## 2. New one", "", "- **From:** 2026-12-08-round-64-paperwork-friction.md point 6 (the waiting rule); round-65-x.md point 1."].join("\n");

  it("drafts the reports read, every point to group, a check line per agent and what's left", () => {
    const out = summaryDraft([{ name: report, text: "## 1. One\n## 5. Five." }], log, { agents: agentMap("wt-e=E"), backlog: { name: "docs/friction/2026-12-09-backlog-after-round-66.md", text: backlog } });
    expect(out).toContain("## Reports read\n\n- 2026-12-08-round-64-paperwork-friction.md (2 points)");
    expect(out).toContain("- the round-64-paperwork point 1: One\n- the round-64-paperwork point 5: Five\n");
    expect(out).toContain("  - eee0001: friction.ts: x (round-64-paperwork point 5)");
    expect(out).toMatch(/## How behaviour was checked\n\n- agent E \(wt-e\): snapshots:update: .*premerge: .*identity: /);
    expect(out).toContain("## What's left (2026-12-09-backlog-after-round-66.md)\n\n- point 1: Old one (carried from an earlier backlog)\n- point 2: New one (from 2026-12-08-round-64-paperwork-friction.md point 6 (the waiting rule))");
    // Without --agents, the agents the range's merges name.
    expect(summaryDraft([{ name: report, text: "## 5. Five" }], log)).toMatch(/- agent E: snapshots:update/);
    // Round 68 (the round-66-paperwork report point 4): the new backlog's Task paragraph, an agent a line.
    expect(out).toContain('## The new backlog\'s "Task:" paragraph (a draft: each agent\'s work in a line, to shorten into 2026-12-09-backlog-after-round-66.md\'s opening)\n\n- agent E: friction.ts: x\n');
    // Round 68 (the round-66-paperwork report point 3): the merge tests' line from the brief, else none.
    expect(out).not.toContain("merge tests");
    expect(summaryDraft([{ name: report, text: "## 5. Five" }], log, { mergeTests: "41 of 41 files" })).toContain("- The lead's merge tests (npm run merge -- --tests): 41 of 41 files\n");
  });

  // Rounds 73 and 84: the line was a placeholder, and the brief it was to be filled from had none.
  it("fills an agent's final checks from the runs recorded at its commits", () => {
    const at = (commit: string) => commit.padEnd(40, "0");
    const steps = [
      { step: "test", files: "all" as const, ms: 480_000, at: 1, commit: at("eee0001"), ok: false },
      { step: "test", files: "all" as const, ms: 480_000, at: 2, commit: at("eee0002"), ok: false, timeouts: 1 },
      { step: "test", files: 1, ms: 60_000, at: 3, commit: at("eee0002"), ok: true, rerun: true as const },
      { step: "logs", files: 17, ms: 420_000, at: 4, commit: at("eee0002"), ok: true },
      { step: "test", files: "all" as const, ms: 1, at: 4, commit: at("ddd0001"), ok: false, failed: ["tests/a.test.ts", "tests/b.test.ts"] },
      { step: "logs", files: "all" as const, ms: 1, at: 5, commit: at("fff0001"), ok: false },
      { step: "logs", files: "all" as const, ms: 1, at: 6 },
    ];
    const runs = { steps, snapshots: [{ commit: at("eee0001") }, { commit: at("eee0002") }, { commit: at("fff0001") }, {}] };
    const rows: CommitRow[] = [...log, { hash: "eee0002", message: "the journal", agent: "agent E" }, { hash: "abc0001", message: "x", agent: "agent F" }, { hash: "ddd0001", message: "y", agent: "agent G" }];
    const out = summaryDraft([{ name: report, text: "## 5. Five" }], rows, { agents: agentMap("wt-e=E,wt-f=F,wt-g=G"), runs });
    expect(out).toContain("- agent E (wt-e): snapshots:update: a full run at eee00020 (its verdict line: from the hand-back); premerge: test timed out in 1 file(s) (all files, 8 min), test again passed (1 files, 1 min), logs passed (17 files, 7 min) at eee00020; identity:");
    expect(out).toContain("- agent F (wt-f): snapshots:update: no full run recorded; premerge: no suite recorded; identity:");
    expect(out).toContain("- agent G (wt-g): snapshots:update: no full run recorded; premerge: test FAILED in tests/a.test.ts, tests/b.test.ts (all files, 0 min) at ddd00010; identity:");
  });

  // Round 68 (the round-66-paperwork report point 4): the outcomes' tally by kind.
  it("tallies the outcome drafts by kind", () => {
    expect(["done (a1): x", "done (a1) but its count (carried: b.md point 2): x", "done but its count (carried: b.md point 1)", "done (a1): x; carried (b.md point 3)", "carried (b.md point 4)", "carried (b.md point 5; carried whole: y)", "", "already so"].map(outcomeKind)).toEqual(["done", "done in part", "done in part", "done in part", "carried", "carried", "to fill", "to fill"]);
    const text = "## 1. One\n## 2. Two.\n## 3. Three";
    const skeleton = "## Outcome (round 9)\n\n- 1 (One): done (a1): x\n- 2 (Two): carried (b.md point 1)\n- 3 (Three): ";
    expect(outcomeTally([{ text, skeleton }])).toBe("3 point(s): 1 done, 0 done before, 0 done in part, 1 carried, 1 to fill (to fill: already so, dropped, or done by docs no commit names)");
  });

  // Round 152: 22 of 28 points had their "Closed by" line, and came out "to fill".
  it("drafts a point closed before the round from its Closed by line, not one closed in part or done now", () => {
    const text = "## 1. One\n\n- **Closed by** round 147 A, f49f2479: the words\n  go on.\n\n## 2. Two\n\nClosed by round 148, but for its test.\n\n## 3. Three\n\nClosed by round 148.\n\n## 4. Four\n";
    const skeleton = outcomeSkeleton(text, 152, undefined, new Map([[3, ["aaa1111"]]]));
    expect(skeleton.split("\n").slice(2)).toEqual(["- 1 (One): done before (Closed by round 147 A, f49f2479: the words go on)", "- 2 (Two): ", "- 3 (Three): done (aaa1111): ", "- 4 (Four): "]);
    expect(outcomeTally([{ text, skeleton }])).toMatch(/^4 point\(s\): 1 done, 1 done before, 0 done in part, 0 carried, 2 to fill /);
  });

  it("names a `…-friction.md` report by its short slug too, a round's own report keeping its name", () => {
    expect(reportSlug(report)).toBe("round-64-paperwork");
    expect(reportSlug("docs/friction/2026-12-02-round-29-friction.md")).toBe("round-29-friction");
    const msgs = [{ hash: "f1", message: "x (the round-64-paperwork report point 2)" }, { hash: "f2", message: "y (the round-64-paperwork-friction report points 3 and 4)" }];
    expect([...commitsNaming(report, msgs)]).toEqual([[2, ["f1"]], [3, ["f2"]], [4, ["f2"]]]);
  });

  // Round 70 (the round-68-paperwork report point 2): the edited sections were appended by a scratch script.
  it("outcomes --apply appends each edited section to its report, all or nothing", () => {
    const reports = new Map([
      ["docs/friction/a.md", "# A\n\n## 1. One\n## 2. Two\n"],
      ["docs/friction/b.md", "# B\n\n## 1. Uno\n\n## Outcome (round 69)\n\n- 1 (Uno): done (x): y\n"],
    ]);
    const read = (p: string) => {
      const t = reports.get(p);
      if (t === undefined) throw new Error("no such file");
      return t;
    };
    const rel = (p: string) => p;
    const blob = "docs/friction/a.md:\n\n## Outcome (round 70)\n\n- 1 (One): done (a1): x\n- 2 (Two): carried (b.md point 1)\n\ndocs/friction/b.md:\n\n## Outcome (round 70)\n\n- 1 (Uno): already so: z\n\n";
    expect(outcomeSections(blob).map((s) => s.path)).toEqual(["docs/friction/a.md", "docs/friction/b.md"]);
    const r = appliedOutcomes(blob, read, rel);
    expect(r.writes.map((w) => w.path)).toEqual(["docs/friction/a.md", "docs/friction/b.md"]);
    expect(r.writes[0]?.text).toBe("# A\n\n## 1. One\n## 2. Two\n\n## Outcome (round 70)\n\n- 1 (One): done (a1): x\n- 2 (Two): carried (b.md point 1)\n");
    expect(r.tally).toMatch(/^3 point\(s\): 1 done, 0 done before, 0 done in part, 1 carried, 1 to fill/);
    // An unfilled draft, a second append of the same round, a path outside docs/friction/: nothing written.
    const bad = "docs/friction/a.md:\n\n## Outcome (round 70)\n\n- 1 (One): \n- 2 (Two): done (a2):\n\ndocs/friction/b.md:\n\n## Outcome (round 69)\n\n- 1 (Uno): x\n\ndocs/friction-done/c.md:\n\n## Outcome (round 70)\n";
    expect(() => appliedOutcomes(bad, read, rel)).toThrow(/wrote nothing:\n {2}docs\/friction\/a\.md: a draft still to fill: - 1 \(One\):\n {2}docs\/friction\/a\.md: a draft still to fill: - 2 \(Two\): done \(a2\):\n {2}docs\/friction\/b\.md: already has "## Outcome \(round 69\)"\n {2}docs\/friction-done\/c\.md: not a report under docs\/friction\//);
    expect(() => appliedOutcomes("docs/friction/a.md:\n\n## Outcome (round 0)\n\n- 1 (One): x\n- 2 (Two): y", read, rel)).toThrow(/round 0/);
    expect(() => appliedOutcomes("nothing here", read, rel)).toThrow(/before the first/);
  });

  // Round 70 (the round-68-paperwork report point 3): the backlog had to exist before summary drafted its Task line.
  it("carry --title's head carries a Task placeholder that summary's draft replaces", () => {
    const head = backlogHead("Backlog after improvement round 70 (2026-12-18)");
    expect(head).toBe(`# Backlog after improvement round 70 (2026-12-18)\n\n${TASK_PLACEHOLDER}\n\n`);
    const filled = withTaskDraft(`${head}## Parked\n`, "- agent A: x\n- agent B: y");
    expect(filled).toBe("# Backlog after improvement round 70 (2026-12-18)\n\nTask: (a draft from the round's commits, an agent a line: shorten it into the paragraph)\n- agent A: x\n- agent B: y\n\n## Parked\n");
    expect(withTaskDraft(filled as string, "- agent A: x")).toBeNull();
  });

  it("names the links a move breaks: into a moved file, and a moved file's own link to one left behind", () => {
    const moves = new Map([["docs/friction/a.md", "docs/friction-done/a.md"]]);
    const files = [
      { path: "docs/roadmap.md", text: "See [the backlog](friction/a.md#2-x) and [the README](friction/README.md).\n```\n[code](friction/a.md)\n```\nAnd `[inline](friction/a.md)`." },
      { path: "docs/friction/a.md", text: "Per [the README](README.md); [done](../friction-done/README.md); [web](https://x.y/a.md)." },
      { path: "docs/journal/e.md", text: "[a](../friction/a.md)" },
    ];
    expect(movedLinks(files, moves)).toEqual([
      { file: "docs/roadmap.md", line: 1, target: "friction/a.md#2-x", after: "friction-done/a.md#2-x" },
      { file: "docs/friction/a.md", line: 1, target: "README.md", after: "../friction/README.md" },
      { file: "docs/journal/e.md", line: 1, target: "../friction/a.md", after: "../friction-done/a.md" },
    ]);
  });
});

describe("friction.ts: a point carried whole, a source added, an entry closed in part (round 27, round 26's own report points 1, 2)", () => {
  it("fills a From parenthesis that says the point is carried whole as carried, not as done but", () => {
    const backlog = ["## 7. A", "- **From:** docs/friction-done/2026-12-01-r.md point 1 (carried whole: the KEPTPAST line).", "## 8. B", "- **From:** docs/friction-done/2026-12-01-r.md point 2 (the rest: accuracy list).", "## 9. C", "- **From:** docs/friction-done/2026-12-01-r.md point 3 (its count)."].join("\n");
    const carried = carriedFrom(backlog, "docs/friction/2026-12-01-r.md");
    const r = ["## 1. One", "## 2. Two", "## 3. Three"].join("\n");
    expect(outcomeSkeleton(r, 27, { name: "b.md", carried })).toBe("## Outcome (round 27)\n\n- 1 (One): carried (b.md point 7; carried whole: the KEPTPAST line)\n- 2 (Two): carried (b.md point 8; the rest: accuracy list)\n- 3 (Three): done but its count (carried: b.md point 9)");
  });

  it("--from-add adds a source to a carried point's From line before the label", () => {
    const out = carry(report, [1], 3, "backlog after round 26,", new Map([[1, ["docs/friction-done/x.md point 2."]]]));
    expect(out).toContain("- **From:** round 4; docs/friction-done/x.md point 2; backlog after round 26, point 1.");
    expect(() => carry(report, [2], 1, "x", new Map([[1, ["y"]]]))).toThrow(/--from-add 1: point 1 isn't carried/);
    expect(pairsOf(["1=docs/a.md point 3 (b=c)"], "--from-add")).toEqual([["1", "docs/a.md point 3 (b=c)"]]);
    expect(() => pairsOf(["nothing"], "--close-part")).toThrow(/takes <key>=<text>/);
  });

  // Round 62 (the round-60-records-paperwork report point 3): "(round 58's findings above)" read as a carried part.
  it("flags a carried From entry naming docs/friction/ or a parenthesis that reads as history", () => {
    const backlog = ["## 1. A", "- **From:** docs/friction/2026-12-07-round-58-records-views.md point 2 (round 58's findings", "  above); backlog after round 58, point 3.", "## 2. B", "- **From:** 2026-12-05-round-46-measure.md points 1 (its count) and 3 (see the journal); x.md point 4 (carried whole: the view).", "## 3. C", "- **From:** docs/friction/y.md point 1."].join("\n");
    const flags = fromFlags(backlog, [1, 2]);
    expect(flags).toHaveLength(3);
    expect(flags[0]).toMatch(/^point 1: "docs\/friction\/2026-12-07-round-58-records-views\.md point 2 \(round 58's findings above\)" names a report under docs\/friction\//);
    expect(flags[1]).toMatch(/^point 1: "\(round 58's findings above\)" after point 2 reads as history/);
    expect(flags[2]).toMatch(/^point 2: "\(see the journal\)" after point 3 reads as history/);
    expect(fromFlags(backlog, [])).toEqual([]);
  });

  it("--close-part appends a wrapped sentence to one accuracy entry, which stays", () => {
    const backlog = ["## Needs an accuracy or search task (not friction work)", "", "- **Holds per stretch** (round 12): one problem", "  over the fight.", "- **Arcane's bursts** (kit-buff leads): the table.", ""].join("\n");
    const sentence = `Closed in part by round 27, abc123: ${"word ".repeat(40).trim()}.`;
    const out = carryLists(backlog, "b.md", [], [], [], [["Holds per stretch", sentence]]);
    const lines = out.split("\n");
    const at = lines.indexOf("  over the fight.");
    expect(lines[at + 1]).toMatch(/^ {2}Closed in part by round 27, abc123: word/);
    expect(lines.slice(at + 1).every((l) => l.length <= 118)).toBe(true);
    expect(out).toContain("- **Arcane's bursts**");
    expect(() => carryLists(backlog, "b.md", [], [], [], [["no entry", "x"]])).toThrow(/--close-part "no entry": 0 accuracy-list entries/);
    expect(wrap("a b c", 4, "  ")).toEqual(["  a", "  b", "  c"]);
  });
});

describe("friction.ts carry --lists (round 16's own report point 1)", () => {
  const backlog = [
    "# Backlog",
    "## 1. Stagger starts",
    "- **Needs:** x.",
    "## 2. The stage flag",
    "- **Needs:** y.",
    "## Parked",
    "",
    "A new report that hits one brings it back with its full text from there.",
    "",
    "Round 9's points:",
    "",
    "- 2. A kit value.",
    "",
    "## Needs an accuracy or search task (not friction work)",
    "",
    "- **Holds per stretch** (round 12): one problem",
    "  over the fight.",
    "- **A batch's Lift** (round 16): the replay lands it.",
    "  Closed by x, abc: it was the bars.",
    "- **Arcane's bursts** (kit-buff leads): the table.",
    "",
    "## What worked well",
    "",
    "Fine.",
  ].join("\n");

  it("prints the Parked section with the parked points on top, and the accuracy list without the closed or dropped entries", () => {
    const out = carryLists(backlog, "docs/friction-done/b.md", [1], ["Arcane's bursts"]);
    expect(out).toContain("## Parked\n\nA new report that hits one brings it back with its full text from there.\n\nPoint 1 of docs/friction-done/b.md (full text there under the same number), carried twice without a new report:\n\n- 1. Stagger starts.\n\nRound 9's points:\n\n- 2. A kit value.\n");
    expect(out).toContain("## Needs an accuracy or search task (not friction work)\n\n- **Holds per stretch** (round 12): one problem\n  over the fight.\n");
    expect(out).not.toMatch(/A batch's Lift|Arcane's bursts|What worked well/);
    expect(() => carryLists(backlog, "b.md", [], ["no such entry"])).toThrow(/no accuracy-list entry/);
    expect(() => carryLists(backlog, "b.md", [7])).toThrow(/no point 7/);
  });

  // Round 20 (the lead): a suggestion declined for good stays on every next backlog, so no later round rebuilds it.
  it("carries the Declined section as it is", () => {
    const withDeclined = backlog.replace("## Needs an accuracy", "## Declined\n\n- **A split by cast kind** (declined (blindness), round 20): why.\n\n## Needs an accuracy");
    expect(carryLists(withDeclined, "docs/friction-done/b.md")).toContain("## Declined\n\n- **A split by cast kind** (declined (blindness), round 20): why.\n");
    expect(carryLists(backlog, "docs/friction-done/b.md")).not.toContain("## Declined");
  });

  // Round 20 (round 19's own report point 2): a parked point a new report brings back leaves the list by an option, its
  // full text from the backlog its paragraph names.
  it("--unpark drops a parked entry (its paragraph too when it was the last) and finds its full text", () => {
    const two = backlog.replace("Round 9's points:", "Round 9's points (full text in docs/friction-done/2026-11-23-backlog-after-round-9.md under the same number):").replace("- 2. A kit value.", "- 2. A kit value.\n- 3. No twin test.");
    const out = carryLists(two, "docs/friction-done/b.md", [], [], ["A kit value"]);
    expect(out).toContain("Round 9's points (full text in");
    expect(out).not.toContain("A kit value");
    expect(out).toContain("- 3. No twin test.");
    const gone = carryLists(backlog, "docs/friction-done/b.md", [], [], ["A kit value"]);
    expect(gone).not.toMatch(/Round 9's points|A kit value/);
    const [u] = unparked(two, ["A kit value"]);
    expect(u).toEqual({ line: "- 2. A kit value.", file: "docs/friction-done/2026-11-23-backlog-after-round-9.md", n: 2 });
    expect(unparkedText(u as Unparked, () => "## 2. A kit value written\n- **Needs:** kits.\n")).toContain("## 2. A kit value written\n- **Needs:** kits.");
    expect(() => unparked(two, ["no such"])).toThrow(/0 parked entries/);
  });

  // Round 21 (round 20's own report point 1): the intro's own number list loses an unparked point's number.
  it("--unpark drops the number from its paragraph's list of points", () => {
    expect(withoutNumbers("Round 6's points 1–10, 12 and 14 (full text in x.md under the same number):", [14])).toBe("Round 6's points 1–10 and 12 (full text in x.md under the same number):");
    expect(withoutNumbers("Round 6's points 1–10 and 12 (full text", [5])).toBe("Round 6's points 1–4, 6–10 and 12 (full text");
    expect(withoutNumbers("Round 11's points 1, 2 and 4 (full", [1, 4])).toBe("Round 11's point 2 (full");
    expect(withoutNumbers("Round 9's points (full text", [2])).toBeNull();
    expect(withoutNumbers("Round 9's points 1 and 3 (full", [2])).toBeNull();
    const three = backlog.replace("Round 9's points:", "Round 9's points 2 and 3 (full text in x.md):").replace("- 2. A kit value.", "- 2. A kit value.\n- 3. No twin test.");
    expect(carryLists(three, "docs/friction-done/b.md", [], [], ["A kit value"])).toContain("Round 9's point 3 (full text in x.md):");
  });
});

// Round 35 (the round-34-friction report point 1): the split rule counts numbered points, not reports.
describe("friction.ts size", () => {
  it("counts each report's points, totals them and says one round or two", () => {
    const wrapped = ["## 1. A", "- **Files:** scripts/a.ts,", "  scripts/b.ts.", "- **Why it helps:** x.", "## 2. B", "- **Needs:** packages/logs."].join("\n");
    expect(filesOf(points(wrapped)[0] as ReturnType<typeof points>[number])).toBe("scripts/a.ts, scripts/b.ts.");
    expect(filesOf(points(report)[0] as ReturnType<typeof points>[number])).toBe("");
    const out = sizeReport([{ name: "r.md", text: report }, { name: "b.md", text: wrapped }], true);
    expect(out).toContain("  2 points  r.md");
    expect(out).toContain("      1. A\n         Files: scripts/a.ts, scripts/b.ts.");
    expect(out).toContain("Files: (none)");
    expect(out).toContain("  4 points in all: at most 15, one round");
    const many = Array.from({ length: SPLIT_POINTS + 1 }, (_, i) => `## ${i + 1}. P\n- **Files:** x.`).join("\n");
    expect(sizeReport([{ name: "m.md", text: many }])).toContain("16 points in all: more than 15, two rounds");
    // Round 50 (the round-48-views-and-records report point 5): an engine state or record point counts twice.
    const engine = ["## 1. A record", "- **Files:** packages/engine/src/timeline/actions.ts, packages/logs/src/x.ts.", "## 2. B", "- **Files:** scripts/b.ts."].join("\n");
    expect(points(engine).map(pointWeight)).toEqual([2, 1]);
    const heavy = Array.from({ length: 8 }, (_, i) => `## ${i + 1}. P\n- **Files:** packages/engine/src/model.ts.`).join("\n");
    const out2 = sizeReport([{ name: "h.md", text: heavy }], true);
    expect(out2).toContain("  8 points  h.md (8 touching the engine's state or records: ×2)");
    expect(out2).toContain("  8 points in all (16 weighted: an engine state or record point counts twice, a **Weight:** line its own): more than 15, two rounds");
    expect(out2).toContain("1. P  (×2)");
    // Round 58 (the round-56-cli-paperwork report point 2): a point's own Weight line wins.
    const stated = ["## 1. A search", "- **Files:** packages/cli/src/gear.ts.", "- **Weight:** 3", "## 2. An engine point said light", "- **Files:** packages/engine/src/model.ts.", "- **Weight:** 1", "## 3. C", "- **Files:** scripts/c.ts."].join("\n");
    expect(points(stated).map(pointWeight)).toEqual([3, 1, 1]);
    const out3 = sizeReport([{ name: "w.md", text: stated }], true);
    expect(out3).toContain("  3 points  w.md (2 with a Weight line)");
    expect(out3).toContain("1. A search  (×3)");
    expect(out3).toContain("  3 points in all (5 weighted: an engine state or record point counts twice, a **Weight:** line its own)");
    const split = splitReport([{ name: "2026-12-06-round-9-w.md", text: stated }], [["A", ["w.1"]]]);
    expect(split.text).toContain("A: 3 weighted point(s) (at most 12): round-9-w 1 (×3)");
    // Round 62 (the round-60-lock-team-ab-rules report point 2): --files prints each Files line's flags under it.
    const flagged = sizeReport([{ name: "r.md", text: wrapped }], true, (l) => (l.startsWith("packages/logs.") ? ["packages/logs: a package named alone"] : []));
    expect(flagged).toContain("      2. B\n         Files: packages/logs.\n         ! packages/logs: a package named alone");
    expect(flagged).not.toContain("1. A\n         Files: scripts/a.ts, scripts/b.ts.\n         !");
  });

  // Round 54 (the round-52-views-records report point 4): a split's weighted total per agent, refused over the ceiling.
  it("leaves a closed point out of the count and refuses it in a split, one closed but for a part stays open", () => {
    const text = ["# R", "", "## 1. done", "", "- **Files:** a.ts", "- **Weight:** 4", "", "Closed by round 9 A, abc1234: as", "suggested.", "", "## 2. open", "", '- **What happened:** its report said so in a "Closed by" line.', "- **Files:** b.ts", "", "## 3. mostly done", "", "- **Files:** c.ts", "", "Closed by round 9 but for (b): def5678.", "", "## 4. done by its own branch", "", "- **Files:** d.ts", "- Closed by the round's own branch: the probe. The line for the", "  review is still open.", ""].join("\n");
    const out = sizeReport([{ name: "r.md", text }], true);
    expect(out).toContain("3 points  r.md (closed, not counted: 1)");
    expect(out).toContain("3 points in all: at most 15, one round");
    expect(out).not.toContain("1. done");
    expect(splitReport([{ name: "r.md", text }], [["A", ["r.2", "r.3"]]])).toEqual({ ok: true, text: ["A: 2 weighted point(s) (at most 12): r 2, r 3", "no agent takes 1 point(s) (carried: the backlog): r 4"].join("\n") });
    const refused = splitReport([{ name: "r.md", text }], [["A", ["r.1"]]]);
    expect(refused.ok).toBe(false);
    expect(refused.text).toContain('A: r.md point 1 is closed: "Closed by round 9 A, abc1234: as suggested."');
  });

  it("counts a point closed whose line begins in bold, and one closed in part whose rest is declined", () => {
    const closing = ["- **Closed by** round 9, abc1234: done.", "- **Closed by round 9 A**: built, and taken out.", "- **Closed by** x, abc1234, in part: a. The rest is", "- **Closed by** x, abc1234, in part: a."];
    const text = closing.map((line, i) => `## ${i + 1}. P\n\n- **Files:** a.ts\n${line}${i === 2 ? "\n  declined." : ""}\n`).join("\n");
    expect(sizeReport([{ name: "r.md", text }])).toContain("1 point   r.md (closed, not counted: 1, 2, 3)");
    expect(splitReport([{ name: "r.md", text }], [["A", ["r.2"]]]).text).toContain('is closed: "Closed by round 9 A: built, and taken out."');
  });

  it("weighs a split per agent and refuses one over its ceiling", () => {
    const tools = { name: "2026-12-06-round-9-tools.md", text: Array.from({ length: 6 }, (_, i) => `## ${i + 1}. P\n- **Files:** scripts/x.ts.`).join("\n") };
    const views = { name: "2026-12-06-round-9-views.md", text: ["## 1. A record", "- **Files:** packages/engine/src/timeline/state.ts.", "## 2. B", "- **Files:** packages/logs/src/y.ts."].join("\n") };
    const ok = splitReport([tools, views], [["A", ["tools.1", "tools.2+views.2", "tools.3"]], ["B", ["views.1", "tools.4"]]]);
    expect(ok.ok).toBe(true);
    // Round 64 (the round-62-guards-paperwork report point 1): the paperwork is a fresh agent's, no split's.
    expect(ok.text).toContain("A: 3 weighted point(s) (at most 12): round-9-tools 1, round-9-tools 2 + round-9-views 2, round-9-tools 3");
    expect(ok.text).not.toContain("paperwork");
    expect(ok.text).toContain("B: 3 weighted point(s) (at most 12): round-9-views 1 (×2), round-9-tools 4");
    expect(ok.text).toContain("no agent takes 2 point(s) (carried: the backlog): 2026-12-06-round-9-tools 5, 2026-12-06-round-9-tools 6");
    const heavy = { name: "h.md", text: Array.from({ length: 7 }, (_, i) => `## ${i + 1}. P\n- **Files:** packages/engine/src/model.ts.`).join("\n") };
    const over = splitReport([heavy], [["B", ["h.1", "h.2", "h.3", "h.4", "h.5", "h.6", "h.7"]]]);
    expect(over.ok).toBe(false);
    expect(over.text).toContain("B takes 14 weighted points, more than 12");
    const bad = splitReport([tools, views], [["A", ["round-9.1", "tools.9", "tools.1"]], ["B", ["tools.1"]]]);
    expect(bad.ok).toBe(false);
    expect(bad.text).toContain("A: round-9.1 names no one point (<report words>.<n>: 2 reports match round-9)");
    expect(bad.text).toContain("A: tools.9 names no one point");
    expect(bad.text).toContain("2026-12-06-round-9-tools.md point 1 goes to A and B");
  });
});

describe("the open friction reports name their files (round 14)", () => {
  it("missingFiles: a point without a **Files:** (or a backlog's **Needs:**) line", () => {
    expect(missingFiles(report)).toEqual([1, 2]);
    expect(missingFiles(["## 1. A", "- **Files:** scripts/x.ts.", "## 2. B", "- **Needs:** packages/logs.", "## 3. C", "- **Files:**"].join("\n"))).toEqual([3]);
  });

  it("every point of every report in docs/friction/ has one: the lead splits a round by them (round 13's report point 1)", () => {
    const dir = join(import.meta.dirname, "../docs/friction");
    const bad = readdirSync(dir)
      .filter((f) => f.endsWith(".md") && f !== "README.md")
      .flatMap((f) => {
        const missing = missingFiles(readFileSync(join(dir, f), "utf8"));
        return missing.length ? [`${f}: point(s) ${missing.join(", ")}`] : [];
      });
    expect(bad, "add a **Files:** line to each point (the files its suggestion touches; docs/friction/README.md); node scripts/friction.ts check <file> lists them").toEqual([]);
  });

  // Round 68 (the round-66-friction-tools report point 3): reportMention took only the full slug, and every round-66
  // brief named round 64's `…-friction.md` reports by their short one; only a test of summaryDraft caught it.
  it("credits a commit naming an open report the way briefs do to that report alone, and no two open reports share a slug", () => {
    const dir = join(import.meta.dirname, "../docs/friction");
    const open = readdirSync(dir)
      .filter((f) => f.endsWith(".md") && f !== "README.md")
      .map((f) => `docs/friction/${f}`);
    const slugs = open.map((f) => reportSlug(f));
    expect(slugs.filter((s, i) => slugs.indexOf(s) !== i), "two open reports share a short slug: a brief's \"the <slug> report point n\" is ambiguous; rename one").toEqual([]);
    const wrong: string[] = [];
    for (const [i, f] of open.entries()) {
      const forms = [`x (the ${slugs[i]} report point 1)`, `x (the ${slugs[i]} point 1)`];
      for (const message of forms) {
        const credited = open.filter((g) => commitRowsNaming(g, [{ hash: "abc1234", message }]).get(1)?.length);
        if (credited.length !== 1 || credited[0] !== f) wrong.push(`${message}: credited to ${credited.length ? credited.join(", ") : "no report"}, not ${f}`);
      }
    }
    expect(wrong, "friction.ts reportMention: the brief form of a report's name must credit that report alone").toEqual([]);
  });
});
