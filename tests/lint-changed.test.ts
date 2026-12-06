// scripts/lint-changed.ts's typecheck of the changed files (round 54, the round-52-tools report point 1: a test file's
// type error passed vitest and lint:changed) and its helper in scripts/typecheck-scratch.ts.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { typecheckTargets } from "../scripts/lint-changed.ts";
import { exampleReaders, examplesLines } from "../scripts/smoke.ts";
import { importersOf, typeErrors } from "../scripts/typecheck-scratch.ts";

const ROOT = resolve(import.meta.dirname, "..");

// Round 54 (the round-53-combo-windows report point 1): the examples played outside the lock when a kit file changed.
describe("smoke --examples", () => {
  it("names each example that stops playing, its error and the tests reading it", () => {
    expect(examplesLines([{ file: "a.scenario.json", error: null }], () => [])).toEqual(["smoke --examples: all 1 examples play (their totals are tests/examples.test.ts's, in smoke and snapshots:update)"]);
    const lines = examplesLines([{ file: "a.scenario.json", error: null }, { file: "b.scenario.json", error: "step 4: Liino's combo window is shut" }], (f) => (f === "b.scenario.json" ? ["tests/kit-x.test.ts"] : []));
    expect(lines[0]).toMatch(/^smoke --examples: 1 of 2 examples stop playing/);
    expect(lines.slice(1)).toEqual(["  b.scenario.json: step 4: Liino's combo window is shut", "    read by tests/kit-x.test.ts"]);
  });
  it("finds the test files naming an example", () => {
    expect(exampleReaders("liino-laevatain.scenario.json")).toEqual(expect.arrayContaining(["tests/kit-antal.test.ts", "tests/kit-camille.test.ts"]));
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
