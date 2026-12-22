// scripts/journal.ts: entry files, the built journal and index, and adopting entries written the old way (CLAUDE.md
// "Journal and roadmap"). Whether the committed docs/journal.md is up to date is `npm run journal:check`.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  adoptPlan,
  buildIndex,
  buildJournal,
  lastRound,
  linksToDocs,
  linksToEntries,
  newFileName,
  parseEntry,
  RECENT,
  renumberPlan,
  slugOf,
  sortEntries,
  splitOldJournal,
} from "../scripts/journal.ts";
import { journalTouched } from "../scripts/merge.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const entry = (file: string, heading: string, body = "Text.") => parseEntry(file, `${heading}\n\n${body}\n`);

describe("journal entries", () => {
  it("parses an entry file and refuses malformed ones", () => {
    const e = entry("2026-11-16-02-a-title.md", "## 2026-11-16: A title");
    expect(e).toMatchObject({ date: "2026-11-16", seq: 2, heading: "## 2026-11-16: A title" });
    expect(() => entry("2026-11-16-a-title.md", "## 2026-11-16: A title")).toThrow(/name/);
    expect(() => entry("2026-11-16-01-a.md", "## 2026-11-15: A title")).toThrow(/date/);
    expect(() => entry("2026-11-16-01-a.md", "# 2026-11-16: A title")).toThrow(/first line/);
    expect(() => entry("2026-11-16-01-a.md", "## 2026-11-16: A", "x\n\n## Another")).toThrow(/second/);
    expect(entry("2026-11-13-03-a.md", "## 2026-11-13 (night): A").date).toBe("2026-11-13");
  });

  it("sorts newest first by date, then sequence", () => {
    const es = [
      entry("2026-11-15-09-z.md", "## 2026-11-15: Z"),
      entry("2026-11-16-01-a.md", "## 2026-11-16: A"),
      entry("2026-11-16-10-b.md", "## 2026-11-16: B"),
    ];
    expect(sortEntries(es).map((e) => e.file)).toEqual(["2026-11-16-10-b.md", "2026-11-16-01-a.md", "2026-11-15-09-z.md"]);
  });

  it("names a new entry after the date's last one", () => {
    const es = [entry("2026-11-16-07-a.md", "## 2026-11-16: A")];
    expect(newFileName("2026-11-16", "Ink Melt's surge at 80 s", es)).toBe("2026-11-16-08-ink-melt-s-surge-at-80-s.md");
    expect(newFileName("2026-11-17", "Équipe", es)).toBe("2026-11-17-01-equipe.md");
    expect(slugOf("a ".repeat(50)).length).toBeLessThanOrEqual(60);
    // Round 28: after the numbers other branches and worktrees took that day too.
    expect(newFileName("2026-11-16", "X", es, [9, 3])).toBe("2026-11-16-10-x.md");
  });

  // Round 66 (the round-64-log-views report point 5): a session that refuses the writing form writes the entry with the
  // Write tool at the path `new --print-path` names.
  it("prints the path and first line `new` would write with --print-path, and writes nothing", () => {
    const r = spawnSync("node", ["scripts/journal.ts", "new", "A printed title: no file", "--print-path"], { cwd: ROOT, encoding: "utf8" });
    expect(r.status, r.stderr).toBe(0);
    const [path, heading] = r.stdout.trim().split("\n") as [string, string];
    expect(path).toMatch(/^docs\/journal\/\d{4}-\d{2}-\d{2}-\d{2,}-a-printed-title-no-file\.md$/);
    expect(heading).toBe(`## ${path.slice(13, 23)}: A printed title: no file`);
    expect(existsSync(join(ROOT, path))).toBe(false);
  });

  // Round 84 (the round-75-contribution report point 1): work a brief gave no number was called round 74, taken that day.
  it("names the last round in use, from the entries' names and the commits' subjects", () => {
    const files = ["2026-12-20-04-round-74-agent-a-the-teammate-model.md", "2026-12-20-01-friction-round-73-the-paperwork.md", "2026-12-19-02-after-round-90-s-idea.md", "README.md"];
    expect(lastRound(files, ["Round 74: x", "measure: round 99's flag"])).toEqual({ n: 74, from: "docs/journal/2026-12-20-04-round-74-agent-a-the-teammate-model.md" });
    // A round still running has commits before its entry.
    expect(lastRound(files, ["Friction round 76 B: y", "Round 75: x"])).toEqual({ n: 76, from: 'the commit "Friction round 76 B: y"' });
    expect(lastRound(["2026-11-16-01-a.md"], [])).toBeUndefined();
    const r = spawnSync("node", ["scripts/journal.ts", "round"], { cwd: ROOT, encoding: "utf8" });
    expect(r.stdout).toMatch(/^journal: the last round in use: \d+ \(.+\); new work your brief gives no number is round \d+\n$/);
  });

  it("renumbers entries sharing a date and number, the merged-into side's keeping theirs (round 28)", () => {
    const es = [
      entry("2026-12-01-08-r.md", "## 2026-12-01: R"),
      entry("2026-12-01-09-stages.md", "## 2026-12-01: Stages"),
      entry("2026-12-01-09-builds.md", "## 2026-12-01: Builds"),
      entry("2026-12-01-09-typhoeus.md", "## 2026-12-01: Typhoeus"),
      entry("2026-11-30-01-a.md", "## 2026-11-30: A"),
      entry("2026-11-30-01-b.md", "## 2026-11-30: B"),
    ];
    // Main had the Stages entry; the two merged branches' entries move after the day's highest, in slug order.
    expect(renumberPlan(es, new Set(["2026-12-01-08-r.md", "2026-12-01-09-stages.md", "2026-11-30-01-a.md", "2026-11-30-01-b.md"]))).toEqual([
      { from: "2026-12-01-09-builds.md", to: "2026-12-01-10-builds.md" },
      { from: "2026-12-01-09-typhoeus.md", to: "2026-12-01-11-typhoeus.md" },
    ]);
    // A group none of which the merged-into side has keeps its first by file name; ties it already had stay.
    expect(renumberPlan(es, new Set(["2026-11-30-01-a.md", "2026-11-30-01-b.md"]))).toEqual([
      { from: "2026-12-01-09-stages.md", to: "2026-12-01-10-stages.md" },
      { from: "2026-12-01-09-typhoeus.md", to: "2026-12-01-11-typhoeus.md" },
    ]);
    expect(journalTouched("journal: renumbered a → b\njournal: rewrote docs/x.md\njournal: built …")).toEqual(["docs/x.md"]);
  });

  it("rebases relative links between docs/journal/ and docs/", () => {
    const inEntry = "[d](../design.md#x), [e](2026-11-16-01-a.md), [w](https://x.org/a), [s](#top)";
    const inDocs = "[d](design.md#x), [e](journal/2026-11-16-01-a.md), [w](https://x.org/a), [s](#top)";
    expect(linksToDocs(inEntry)).toBe(inDocs);
    expect(linksToEntries(inDocs)).toBe(inEntry);
  });

  it("builds the journal from the last RECENT entries and indexes all", () => {
    const es = Array.from({ length: RECENT + 2 }, (_, i) =>
      entry(`2026-11-${String(i + 1).padStart(2, "0")}-01-e.md`, `## 2026-11-${String(i + 1).padStart(2, "0")}: E${i}`),
    );
    const j = buildJournal(es);
    expect(j).toContain(`## 2026-11-${RECENT + 2}: E${RECENT + 1}`);
    expect(j).not.toContain("## 2026-11-02: E1");
    const idx = buildIndex(es);
    expect(idx).toContain("- [2026-11-01: E0](2026-11-01-01-e.md)");
    // The built journal reads back as the entries it shows: adopting it writes nothing.
    expect(adoptPlan(splitOldJournal(j), es)).toEqual({ write: [], differ: [] });
  });
});

describe("adopting entries written the old way", () => {
  const existing = [entry("2026-11-16-08-architecture-review.md", "## 2026-11-16: Architecture review", "See [r](../roadmap.md).")];
  const old = [
    "# Journal",
    "",
    "Intro with a [link](journal-archive.md).",
    "",
    "<<<<<<< HEAD",
    "=======",
    "## 2026-11-16: New work",
    "",
    "Did [things](design.md).",
    ">>>>>>> branch",
    "## 2026-11-16: Architecture review",
    "",
    "See [r](roadmap.md).",
    "",
    "## 2026-11-15: Edited old entry",
    "",
    "Changed.",
  ].join("\n");

  it("writes entries whose heading has no file, keeps the rest, and drops conflict markers", () => {
    const withOld = [...existing, entry("2026-11-15-03-edited-old-entry.md", "## 2026-11-15: Edited old entry", "Original.")];
    const plan = adoptPlan(splitOldJournal(old), withOld);
    expect(plan.write).toEqual([
      { file: "2026-11-16-09-new-work.md", text: "## 2026-11-16: New work\n\nDid [things](../design.md).\n" },
    ]);
    expect(plan.differ).toEqual(["2026-11-15-03-edited-old-entry.md"]);
  });

  it("ends an entry where its side of a conflict ends", () => {
    const conflicted = [
      "<<<<<<< HEAD",
      "## 2026-11-16: Architecture review",
      "",
      "See [r](roadmap.md).",
      "=======",
      "Older entries: the old header, edited on the branch.",
      "",
      "## 2026-11-17: Branch work",
      "",
      "B.",
      ">>>>>>> branch",
    ].join("\n");
    expect(adoptPlan(splitOldJournal(conflicted), existing)).toEqual({
      write: [{ file: "2026-11-17-01-branch-work.md", text: "## 2026-11-17: Branch work\n\nB.\n" }],
      differ: [],
    });
  });

  it("numbers several new entries of one date in their order (the lower one older)", () => {
    const two = "## 2026-11-17: Second\n\nB.\n\n## 2026-11-17: First\n\nA.\n";
    expect(adoptPlan(splitOldJournal(two), existing).write.map((w) => w.file)).toEqual([
      "2026-11-17-01-first.md",
      "2026-11-17-02-second.md",
    ]);
  });
});
