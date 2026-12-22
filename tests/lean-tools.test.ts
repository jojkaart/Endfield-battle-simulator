// The lean core's own tools (node scripts/lean.ts): what they work out before they run anything long.
// scans: none
import { describe, expect, it } from "vitest";
import { brokenAt, failedTests } from "../scripts/lean-break.ts";

describe("break", () => {
  const text = "let a = 1;\nlet b = 1;\nstop(b);\n";

  it("takes a line by its number, or a text that is there once", () => {
    expect(brokenAt(text, "2", "let b = 2;")).toEqual({ text: "let a = 1;\nlet b = 2;\nstop(b);\n", line: 2, was: "let b = 1;" });
    expect(brokenAt(text, "stop(b)", "")).toEqual({ text: "let a = 1;\nlet b = 1;\n;\n", line: 3, was: "stop(b)" });
  });

  it("refuses a text that is there twice, and a line that isn't there", () => {
    expect(() => brokenAt(text, "= 1;", "")).toThrow("2 times");
    expect(() => brokenAt(text, "9", "")).toThrow("not there");
  });

  it("names each failed test with its file, and a file that didn't load", () => {
    const testResults = [
      { name: "/x/tests/lean-rules.test.ts", message: "", assertionResults: [{ status: "passed", fullName: "a" }, { status: "failed", fullName: "a stop holds" }] },
      { name: "/x/tests/lean-border.test.ts", message: "Cannot find it\n  at", assertionResults: [] },
    ];
    expect(failedTests({ testResults })).toEqual(["lean-rules.test.ts: a stop holds", "lean-border.test.ts: Cannot find it"]);
  });
});
