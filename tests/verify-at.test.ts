// scripts/verify-at.ts --test: a new test run at the base commit should fail there; what vitest's output says of it.
import { describe, expect, it } from "vitest";
import { baseOutcome, missingAtBase, testHelperClosure } from "../scripts/verify-at.ts";

describe("verify-at --test", () => {
  it("reads a base run as failing, passing, or not runnable there", () => {
    expect(baseOutcome(1, "AssertionError: expected 1 to be 2\n Tests  1 failed | 3 skipped (4)")).toBe("fails");
    expect(baseOutcome(0, " Tests  1 passed | 11 skipped (12)")).toBe("passes");
    expect(baseOutcome(0, " Tests  12 skipped (12)")).toBe("unrunnable");
    expect(baseOutcome(1, "SyntaxError: The requested module '@efsim/logs' does not provide an export named 'notAClock'")).toBe("unrunnable");
  });
});

// Round 72 (the round-71-unaided-views report point 1): --with-helpers takes the test's tests/ helpers along.
describe("verify-at --test --with-helpers", () => {
  it("follows the test's imports through tests/ alone, never into another test file, packages/ or scripts/", () => {
    const files: Record<string, string> = {
      "tests/a.test.ts": `import { x } from "./helpers/state.ts";\nimport { y } from "../scripts/y.ts";\nimport { z } from "./b.test.ts";\nconst lazy = await import("./helpers/lazy.ts");`,
      "tests/helpers/state.ts": `export { w } from "./deeper.ts";\nimport "@efsim/engine";`,
      "tests/helpers/deeper.ts": "export const w = 1;",
      "tests/helpers/lazy.ts": "",
      "tests/b.test.ts": `import "./helpers/other.ts";`,
      "tests/helpers/other.ts": "",
      "scripts/y.ts": "",
    };
    expect(testHelperClosure("tests/a.test.ts", (p) => files[p])).toEqual(["tests/helpers/deeper.ts", "tests/helpers/lazy.ts", "tests/helpers/state.ts"]);
  });

  it("names what the base lacks when the test still can't load there", () => {
    expect(missingAtBase("SyntaxError: The requested module '../packages/logs/src/unaided.ts' does not provide an export named 'atPress'")).toEqual(["atPress"]);
    expect(missingAtBase("Error: Cannot find module './helpers/new.ts'")).toEqual(["./helpers/new.ts"]);
    expect(missingAtBase("Tests 1 failed")).toEqual([]);
  });
});
