// scans: packages/, scripts/, tests/, docs/open-problems.md
// A known model error's pin cites its record (round 72, the round-71-unaided-views report point 3): a test that pins an
// error a round may not fix (tests/teammate-invariants.test.ts KNOWN_DOUBLED) names its entry in docs/open-problems.md's
// "Known model errors" section by its bold words, and scripts/check-links.ts knownErrorCitations checks the name.
import { describe, expect, it } from "vitest";
import { knownErrorCitations, knownErrorCites, knownErrorNames } from "../scripts/check-links.ts";

describe("known model errors", () => {
  it("every citation in packages/, scripts/ and tests/ opens an entry of docs/open-problems.md's section", () => {
    const { dangling } = knownErrorCitations();
    expect(dangling.map((d) => `${d.file}:${d.line}: "${d.name}"`)).toEqual([]);
  });

  it("reads the section's bold items, not a Fix: label nor another section's, and a citation on one line", () => {
    const doc = [
      "## Other (2026-12-01)",
      "1. **Not an error here** text.",
      "## Known model errors (since round 71)",
      "1. **Laevatain's teammate chain doubled** after her ultimate. **Fix:** drop it.",
      "2. **The Estella list fails",
      "   at 300 s** (agent D).",
      "## Mimino",
      "- **Mimino's own** text.",
    ].join("\n");
    expect(knownErrorNames(doc)).toEqual(["laevatain's teammate chain doubled", "the estella list fails at 300 s"]);
    const src = [
      "// Its record: known model error \"Laevatain's teammate chain\" (docs/open-problems.md).",
      '// cite-example: known model error "<name>"',
      // In double quotes, escaped: this file's own text cites nothing.
      "// Known Model Error \"The Estella list fails at 300 s\".",
    ].join("\n");
    expect(knownErrorCites(src)).toEqual([
      { line: 1, name: "Laevatain's teammate chain" },
      { line: 3, name: "The Estella list fails at 300 s" },
    ]);
  });
});
