// scripts/verify-at.ts --test: a new test run at the base commit should fail there; what vitest's output says of it.
import { describe, expect, it } from "vitest";
import { baseOutcome, missingAtBase, missingByTypes, testHelperClosure } from "../scripts/verify-at.ts";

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

  // Round 73 (the round-72-lock-queue report point 2): the base's unaidedRun ignored the branch's `atPress` option, and
  // the test failed on its sanity check; the test's type check at the base names it.
  it("names the options, members and exports the base's types lack", () => {
    const tsc = [
      "tests/teammate-invariants.test.ts(73,43): error TS2353: Object literal may only specify known properties, and 'atPress' does not exist in type '{ readonly assume?: Readonly<Record<string, string>>; }'.",
      "tests/teammate-invariants.test.ts(73,53): error TS7006: Parameter 'st' implicitly has an 'any' type.",
      "tests/a.test.ts(4,5): error TS2339: Property 'windowEnd' does not exist on type 'ChainStep'.",
      `tests/a.test.ts(1,10): error TS2305: Module '"../scripts/x.ts"' has no exported member 'newThing'.`,
      `tests/a.test.ts(1,20): error TS2724: '"../scripts/x.ts"' has no exported member named 'olderThing'. Did you mean 'oldThing'?`,
    ].join("\n");
    expect(missingByTypes(tsc)).toEqual(["atPress", "windowEnd", "newThing", "olderThing"]);
    expect(missingByTypes("tests/a.test.ts(2,1): error TS7006: Parameter 'st' implicitly has an 'any' type.")).toEqual([]);
    expect(missingByTypes("")).toEqual([]);
  });
});
