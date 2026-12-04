// Relative Markdown links resolve (scripts/check-links.ts): every link to a file or folder in the repository's docs
// names one that exists, and every #anchor into a Markdown file names one of its headings. After moving or splitting
// a doc (design.md became docs/design/, 2026-11-16), this lists what to fix.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { brokenLinks, declaredNames, fixLinks, slug, staleCitations } from "../scripts/check-links.ts";

describe("documentation links", () => {
  it("every relative link and anchor in the repository's Markdown resolves", () => {
    expect(brokenLinks().map((b) => `${b.file}:${b.line}: ${b.target} — ${b.why}`)).toEqual([]);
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

describe("citations of a source file's identifier (round 15: round 14's own report point 3)", () => {
  it("every \"<file>.ts <identifier>\" in the docs and sources names one that file declares", () => {
    expect(staleCitations().map((c) => `${c.file}:${c.line}: "${c.cited}": ${c.why}`)).toEqual([]);
  });

  it("finds a moved function's citation, and skips prose words, wildcards, history and other trees' files", () => {
    const root = mkdtempSync(join(tmpdir(), "efsim-cites-"));
    mkdirSync(join(root, "packages", "logs"), { recursive: true });
    mkdirSync(join(root, "docs", "journal"), { recursive: true });
    writeFileSync(join(root, "packages", "logs", "query.ts"), "export function replayTimeStops() {}\nexport interface ReplayTimeStop {\n  readonly tickRead?: true;\n}\n");
    writeFileSync(join(root, "docs", "a.md"), ["query.ts replayTimeStops and query.ts `ReplayTimeStop.tickRead`", "query.ts chainStepFor; query.ts and more; query.ts `POLICY_*`", "other.ts movedAway"].join("\n"));
    writeFileSync(join(root, "docs", "journal", "x.md"), "query.ts chainStepFor\n");
    spawnSync("git", ["init", "-q"], { cwd: root });
    expect(staleCitations(root).map((c) => [c.file, c.line, c.identifier])).toEqual([["docs/a.md", 2, "chainStepFor"]]);
    expect([...declaredNames('case "openCombo": { readonly attr: X }')]).toEqual(expect.arrayContaining(["openCombo", "attr"]));
  });
});
