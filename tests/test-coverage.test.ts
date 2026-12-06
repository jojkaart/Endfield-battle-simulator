// scripts/test-coverage.ts and its setup file (round 50, the round-48-tools report point 2): the test files that ran a
// changed function, from a per-file record of V8's precise function coverage.
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { coveredTests, latestRecord, readRecords } from "../scripts/test-coverage.ts";
import { ranFunctions, sourceOf } from "./helpers/coverage-setup.ts";

describe("test-coverage", () => {
  it("reads the source functions a coverage ran, by file", () => {
    expect(sourceOf("file:///r/packages/engine/src/timeline/actions.ts?v=1", "/r")).toBe("packages/engine/src/timeline/actions.ts");
    expect(sourceOf("/r/tests/x.test.ts", "/r")).toBeNull();
    expect(sourceOf("node:fs", "/r")).toBeNull();
    const covered = { result: [{ url: "/r/packages/engine/src/a.ts", functions: [{ functionName: "", ranges: [{ count: 1 }] }, { functionName: "run", ranges: [{ count: 3 }] }, { functionName: "idle", ranges: [{ count: 0 }] }] }, { url: "/r/tests/t.test.ts", functions: [{ functionName: "x", ranges: [{ count: 1 }] }] }] };
    expect(ranFunctions(covered, "/r")).toEqual({ "packages/engine/src/a.ts": ["run"] });
  });
  it("lists the test files that ran a changed function, and the changed functions none ran", () => {
    const records = [
      { test: "tests/a.test.ts", functions: { "packages/engine/src/x.ts": ["runActions", "openCombo"] } },
      { test: "tests/b.test.ts", functions: { "packages/engine/src/x.ts": ["openCombo"], "packages/logs/src/y.ts": ["view"] } },
    ];
    expect(coveredTests(records, ["packages/engine/src/x.ts:runActions"])).toEqual({ tests: ["tests/a.test.ts"], unrun: [] });
    expect(coveredTests(records, ["packages/engine/src/x.ts:openCombo", "packages/logs/src/y.ts:gone"])).toEqual({ tests: ["tests/a.test.ts", "tests/b.test.ts"], unrun: ["packages/logs/src/y.ts:gone"] });
    // A file's top level: any test that ran a function of it.
    expect(coveredTests(records, ["packages/logs/src/y.ts:(top level)"]).tests).toEqual(["tests/b.test.ts"]);
  });
  it("finds the newest record", () => {
    const root = mkdtempSync(join(tmpdir(), "efsim-cov-"));
    try {
      expect(latestRecord([root])).toBeNull();
      mkdirSync(join(root, "scratch/coverage/abc123"), { recursive: true });
      writeFileSync(join(root, "scratch/coverage/latest"), "abc123\n");
      writeFileSync(join(root, "scratch/coverage/abc123/tests__a.test.ts.json"), JSON.stringify({ test: "tests/a.test.ts", functions: {} }));
      const latest = latestRecord([root]);
      expect(latest?.commit).toBe("abc123");
      expect(readRecords(latest?.dir as string)).toEqual([{ test: "tests/a.test.ts", functions: {} }]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
