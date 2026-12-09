// A lead's status before a brief (scripts/lead-status.ts) and the ranking of what is still one-sided (zmdlogs totals
// --all --side: packages/logs reports.ts oneSidedRanking): round 23, the placement-cases report point 1.
import { describe, expect, it } from "vitest";
import { loadGameData } from "@efsim/data";
import { oneSidedRanking, type OneSided } from "@efsim/logs";
import { capped, leadMentions, leadTests, leadVerdict, rankByLeads, sectionsOf } from "../scripts/lead-status.ts";

describe("scripts/lead-status.ts", () => {
  it("names the test lines citing a lead, those marked a live lead first (round 36, the round-38-stages report point 4)", () => {
    const files = [
      { path: "tests/a.test.ts", text: ["it(\"reads quillstack\", () => {", "  expect(read).toBe(\"quillstack 3\");", "});"].join("\n") },
      { path: "tests/b.test.ts", text: ["  // a live lead: quillstack (fails when it is fixed)", "  expect(x).toContain(\"quillstack\");", "  it(\"c0de's combo at 19.30 s\", () => {});"].join("\n") },
    ];
    expect(leadTests(files, "quillstack").map((t) => [t.file, t.line, t.live])).toEqual([
      ["tests/b.test.ts", 1, true],
      ["tests/b.test.ts", 2, true],
      ["tests/a.test.ts", 1, false],
      ["tests/a.test.ts", 2, false],
    ]);
    expect(leadTests(files, "c0de@19.30").map((t) => t.line)).toEqual([3]);
    expect(leadTests(files, "c0de@19.3")).toEqual([]);
  });

  const doc = [
    "# Open problems",
    "",
    "## The placement cases (2026-11-27)",
    "",
    "- Fixed: f879 95.10 s, the empowered battle skill — docs/journal/2026-11-27-05-x.md.",
    "- **Still possible:** 3aa6 125.65 s, the press made as its variant.",
    "",
    "## Log-only landings",
    "",
    "The causes: f879 95.10 s and 3aa6 125.65 s, both log-only; f879 95.94 s another.",
  ].join("\n");

  it("names each paragraph a lead's id and time appear in, fixed or open, and a stale pair as both", () => {
    const f879 = leadMentions(doc, "f879@95.10");
    expect(f879.map((m) => [m.section, m.fixed])).toEqual([
      ["The placement cases (2026-11-27)", true],
      ["Log-only landings", false],
    ]);
    expect(leadVerdict(f879)).toMatch(/^BOTH: 1 of 2/);
    expect(leadVerdict(leadMentions(doc, "3aa6:125.65"))).toMatch(/^open: 2 mention/);
    // 95.1 isn't 95.10's prefix match on 95.94.
    expect(leadMentions(doc, "f879@95.9")).toEqual([]);
    expect(leadVerdict(leadMentions(doc, "dead"))).toBe("not in docs/open-problems.md");
    expect(leadMentions(doc, "empowered battle").length).toBe(1);
  });

  it("reads \"not fixed\" and \"Still possible\" as open, and a fixed case with an open part as both (round 24)", () => {
    // The placement-paths report point 4: "**Diagnosed, not fixed: 8f32 38.50 s**" read as fixed, and a "Still
    // possible" clause inside a "Fixed:" bullet (9c6e 78.88 s) too.
    const text = [
      "## Placement",
      "",
      "**Diagnosed, not fixed: 8f32 38.50 s** (the Endministrator's shatter): Rossi's combo 2 hit_2 placed as a combo 3.",
      "",
      "- Fixed: 9c6e 78.88 s, the array's first tick pair. Still possible: the second pair stays two slots.",
      "- Fixed: 4e5e 28.73 s, no longer INSIDE.",
    ].join("\n");
    expect(leadMentions(text, "8f32@38.50").map((m) => m.state)).toEqual(["open"]);
    const both = leadMentions(text, "9c6e@78.88");
    expect(both.map((m) => [m.state, m.openPart])).toEqual([["both", "Still possible: the second pair stays two slots."]]);
    expect(leadVerdict(both)).toMatch(/^BOTH: 0 of 1 mention\(s\) say fixed, 1 say fixed with a part still open/);
    expect(leadVerdict(leadMentions(text, "4e5e@28.73"))).toMatch(/^fixed: every one of 1/);
  });

  it("ranks sections by the leads they name, all first, and caps a list (round 68, the round-67-world-hold report point 5)", () => {
    const text = [
      "# Open problems",
      "",
      "## Kay's hold",
      "A hold at 2ca3 12.00 s.",
      "",
      "## 2ca3's pause",
      "Typhoeus hovers in 2ca3; a hold of every clock.",
      "",
      "### Typhoeus alone",
      "Her arrows.",
    ].join("\n");
    const sections = sectionsOf(text);
    expect(sections.map((s) => [s.name, s.line])).toEqual([["Open problems", 1], ["Kay's hold", 3], ["2ca3's pause", 6], ["Typhoeus alone", 9]]);
    expect(rankByLeads(sections, ["2ca3", "Typhoeus", "hold"]).map((p) => [p.name, p.leads.length])).toEqual([["2ca3's pause", 3], ["Kay's hold", 2], ["Typhoeus alone", 1]]);
    expect(capped(["a", "b", "c"], 2, "  ")).toEqual(["a", "b", "  … 1 more (--all prints them)"]);
    expect(capped(["a", "b"], 2, "  ")).toEqual(["a", "b"]);
  });
});

describe("zmdlogs totals --side", () => {
  it("ranks one side's landings by share across fights, several-target fights left out", () => {
    const data = loadGameData();
    const o = (side: "log" | "replay", t: number, damage: number): OneSided => ({ side, operator: "chr_0032_lizhiyan", t, damage, key: `k${t}`, skill: "combo", nature: "kit hit", context: "no landing: x" }) as unknown as OneSided;
    const fights = [
      { fight: "aaaa", logged: 1000, oneSided: [o("log", 1000, -20), o("replay", 2000, 50), o("log", 3000, -5)] },
      { fight: "bbbb", logged: 100, oneSided: [o("log", 4000, -3)] },
      { fight: "cccc", logged: 100, severalTargets: true, oneSided: [o("log", 5000, -90)] },
    ];
    const text = oneSidedRanking(data, fights, "log", 2);
    const lines = text.split("\n");
    expect(lines[0]).toMatch(/\(2 of 3\):$/);
    expect(lines[1]).toBe("    3.00%  bbbb 4.00 s  Arcane  k4000  no landing: x");
    expect(lines[2]).toBe("    2.00%  aaaa 1.00 s  Arcane  k1000  no landing: x");
    expect(text).not.toContain("cccc");
    // Round 26 (the several-targets report point 3): --several ranks their own row.
    const several = oneSidedRanking(data, fights, "log", 2, undefined, true).split("\n");
    expect(several[0]).toMatch(/the 1 several-target fight\(s\) of 3.*\(1 of 1\):$/);
    expect(several[1]).toBe("   90.00%  cccc 5.00 s  Arcane  k5000  no landing: x");
  });
});
