// scripts/lint-changed.ts's typecheck of the changed files (round 54, the round-52-tools report point 1: a test file's
// type error passed vitest and lint:changed) and its helper in scripts/typecheck-scratch.ts.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { changedKitIds, closingLines, eslintSummary, typecheckTargets } from "../scripts/lint-changed.ts";
import { importersOf, typeErrors } from "../scripts/typecheck-scratch.ts";

const ROOT = resolve(import.meta.dirname, "..");

// Round 62 (the round-61-liino report point 1): a changed kit file's chooses that roll in the log check, by its id.
describe("lint:changed's kit chooses", () => {
  it("reads the ids of the changed operator and equipment kit files", () => {
    expect(changedKitIds(["packages/data/kits/operators/chr_0035_liino.json", "packages/data/kits/equipment/suit_agi01.json", "packages/data/kits/README.md", "packages/data/kits/operators/chr_9999_gone.json", "scripts/x.ts"])).toEqual(["chr_0035_liino", "suit_agi01"]);
  });
});

// Round 64 (the round-62-views-kit-checks report point 1): a failed ESLint step sat at line 4, a dozen passing steps
// after it, and the output's tail read the same on a pass and a fail.
describe("lint:changed's closing lines", () => {
  it("ends with a line per failed step and the verdict", () => {
    expect(closingLines([])).toEqual(["EFSIM-DONE lint-changed pass"]);
    expect(closingLines([{ step: "eslint", detail: "1 error: tests/a.test.ts:155 no-regex-spaces" }, { step: "npx tsc --noEmit" }])).toEqual(["lint:changed: FAIL: eslint (1 error: tests/a.test.ts:155 no-regex-spaces)", "lint:changed: FAIL: npx tsc --noEmit", "EFSIM-DONE lint-changed fail"]);
  });

  it("reads ESLint's stylish report as its errors' files, lines and rules", () => {
    const text = ["", "/r/tests/a.test.ts", "  155:10  error    Spaces are hard to count. Use {2}  no-regex-spaces", "  160:1   warning  Unused directive                   ", "", "/r/scripts/b.ts", "  3:7  error  'x' is assigned a value but never used  @typescript-eslint/no-unused-vars", "", "✖ 3 problems (2 errors, 1 warning)", ""].join("\n");
    expect(eslintSummary(text, "/r")).toBe("2 errors: tests/a.test.ts:155 no-regex-spaces, scripts/b.ts:3 @typescript-eslint/no-unused-vars");
    expect(eslintSummary("", "/r")).toBeUndefined();
  });
});

describe("lint:changed's typecheck", () => {
  it("checks the changed project files, not scratch/ or a doc", () => {
    const project = new Set([join(ROOT, "scripts/team-ab.ts"), join(ROOT, "tests/team-ab.test.ts")]);
    expect(typecheckTargets(["scripts/team-ab.ts", "tests/team-ab.test.ts", "scratch/x.ts", "docs/a.md", "scripts/x.js"], project)).toEqual(["scripts/team-ab.ts", "tests/team-ab.test.ts"]);
  });

  it("finds the files importing a changed one by a relative specifier", () => {
    const files: Record<string, string> = {
      "/r/a.ts": 'export const a = 1;\n',
      "/r/b.ts": 'import { a } from "./a.ts";\n',
      "/r/sub/c.ts": 'import { a } from "../a";\n',
      "/r/d.ts": 'import x from "@efsim/a";\nexport const d = await import("./b.ts");\n',
      "/r/e.ts": "export {};\n",
    };
    expect(importersOf(["/r/a.ts"], Object.keys(files), (f) => files[f] as string)).toEqual(["/r/b.ts", "/r/sub/c.ts"]);
    expect(importersOf(["/r/b.ts"], Object.keys(files), (f) => files[f] as string)).toEqual(["/r/d.ts"]);
  });

  it("reports a type error vitest would strip", () => {
    const dir = mkdtempSync(join(ROOT, "scratch-lint-changed-"));
    try {
      const f = join(dir, "x.ts");
      writeFileSync(f, "export const n: number = \"a string\";\n");
      const got = typeErrors([f]);
      expect(got.count).toBe(1);
      expect(got.text).toMatch(/TS2322/);
      writeFileSync(f, "export const n: number = 1;\n");
      expect(typeErrors([f]).count).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 30_000);
});
