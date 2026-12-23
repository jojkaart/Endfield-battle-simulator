// scripts/split-tests.ts (round 58, the round-56-tests-lock report point 1): tests moved out of a test file with their
// describes' statements, the relative paths rewritten for the new folder, both files pruned and the count kept.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { respecified, rewritePaths } from "../scripts/split-module.ts";
import { citationsOf, smokeWarning, splitTests, testCount } from "../scripts/split-tests.ts";
import { ROOT } from "./logverdicts.ts";

const SOURCE = [
  "// The source's header.",
  'import { readFileSync } from "node:fs";',
  'import { describe, expect, it } from "vitest";',
  'import { helper } from "./helpers/thing.ts";',
  "",
  "const shared = 1;",
  "const onlyKept = () => 2;",
  "",
  'describe("outer", () => {',
  "  const fx = shared + 1;",
  "",
  '  it("stays here", () => {',
  "    expect(onlyKept()).toBe(2);",
  "  });",
  "",
  "  // The slow one's comment.",
  '  it("a slow replay", async () => {',
  '    const m = await import("../packages/logs/src/index.ts");',
  '    const url = new URL("../fixtures/pending/x.json", import.meta.url);',
  "    expect([fx, m, url, helper, readFileSync]).toBeDefined();",
  "  });",
  "});",
  "",
  'describe("all slow", () => {',
  '  it.each([1, 2])("case %i", (n) => {',
  "    expect(n + shared).toBeGreaterThan(1);",
  "  });",
  "});",
  "",
  'describe("nested", () => {',
  '  describe("inner", () => {',
  '    it("first", () => {',
  "      expect(shared).toBe(1);",
  "    });",
  "",
  '    it("second slow", () => {',
  "      expect(shared).toBe(1);",
  "    });",
  "  });",
  "});",
  "",
].join("\n");

describe("split-tests", () => {
  const src = join(ROOT, "tests", "x.test.ts");
  const dest = join(ROOT, "tests", "slow", "x-slow.test.ts");
  const plan = splitTests(src, SOURCE, dest, ["a slow replay", "all slow", "second slow"]);

  it("moves the matched tests with their describes' statements, and names them", () => {
    expect(plan.unmatched).toEqual([]);
    expect(plan.moved).toEqual(["outer > a slow replay", "all slow", "nested > inner > second slow"]);
    expect(plan.dest).toContain('describe("outer", () => {\n  const fx = shared + 1;\n\n  // The slow one\'s comment.\n  it("a slow replay"');
    expect(plan.dest).not.toContain("stays here");
    expect(plan.dest).not.toContain('it("first"');
    expect(plan.dest).toContain('describe("all slow"');
    expect(plan.dest).toContain('describe("nested", () => {\n  describe("inner", () => {\n    it("second slow"');
    expect(plan.dest.startsWith("// Split from ../x.test.ts (scripts/split-tests.ts)")).toBe(true);
  });

  it("leaves the source without the moved tests and the describes they emptied", () => {
    expect(plan.source.startsWith("// The source's header.\nimport")).toBe(true);
    expect(plan.source).toContain('  it("stays here"');
    expect(plan.source).not.toContain("a slow replay");
    expect(plan.source).not.toContain("The slow one's comment");
    expect(plan.source).not.toContain("all slow");
    expect(plan.source).toContain('  describe("inner", () => {\n    it("first", () => {');
    expect(plan.source).not.toContain("second slow");
    // No blank line after a block's opening, none doubled.
    expect(plan.source).not.toMatch(/\{\n\s*\n/);
    expect(plan.source).not.toMatch(/\n\n\n/);
    expect(plan.dest).not.toMatch(/\{\n\s*\n/);
  });

  it("keeps the test count, it.each counted once", () => {
    expect(testCount("a.ts", SOURCE)).toBe(5);
    expect(testCount("a.ts", plan.source) + testCount("b.ts", plan.dest)).toBe(5);
    expect(testCount("b.ts", plan.dest)).toBe(3);
  });

  it("rewrites the new file's relative paths for its folder: imports, import(), new URL(…, import.meta.url)", () => {
    expect(plan.dest).toContain('from "../helpers/thing.ts"');
    expect(plan.dest).toContain('await import("../../packages/logs/src/index.ts")');
    expect(plan.dest).toContain('new URL("../../fixtures/pending/x.json", import.meta.url)');
    expect(plan.dest).toContain('from "vitest"');
    expect(plan.locationReads).toEqual([]);
    expect(respecified("./a.ts", "/r/tests", "/r/tests/slow")).toBe("../a.ts");
    expect(respecified("../../scripts/a.ts", "/r/tests/slow", "/r/tests")).toBe("../scripts/a.ts");
    expect(respecified("../x.ts", "/r/tests/slow", "/r/tests")).toBe("./x.ts");
    expect(respecified("@efsim/logs", "/r/tests", "/r/tests/slow")).toBe("@efsim/logs");
    expect(rewritePaths("a.ts", 'vi.mock("./m.ts");\nconst p = fileURLToPath(import.meta.url);', "/r/tests", "/r/tests/slow")).toBe('vi.mock("../m.ts");\nconst p = fileURLToPath(import.meta.url);');
    const other = splitTests(src, 'import { it } from "vitest";\nconst here = new URL(".", import.meta.url);\nit("x", () => here);\n', dest, ["x"]);
    expect(other.locationReads).toEqual(['const here = new URL(".", import.meta.url);']);
  });

  it("names a title substring that matches nothing", () => {
    expect(splitTests(src, SOURCE, dest, ["no such test"]).unmatched).toEqual(["no such test"]);
  });
});

describe("split-tests, the command", () => {
  // Inside the repository, so prune-unused's tsconfig paths resolve as for a real test file.
  const dir = mkdtempSync(join(ROOT, "scratch", "split-tests-"));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it("writes both files pruned, the counts the same", () => {
    mkdirSync(join(dir, "slow"));
    mkdirSync(join(dir, "helpers"));
    writeFileSync(join(dir, "helpers", "thing.ts"), "export const helper = 3;\n");
    const src = join(dir, "x.test.ts");
    writeFileSync(src, SOURCE);
    const r = spawnSync(process.execPath, [join(ROOT, "scripts", "split-tests.ts"), src, "--to", join(dir, "slow", "x-slow.test.ts"), "a slow replay", "--dirty"], { cwd: ROOT, encoding: "utf8" });
    expect(r.stderr).toBe("");
    expect(r.stdout).toContain("tests: ");
    expect(r.stdout).toMatch(/split-tests: written \(4 \+ 1 = 5 tests\)/);
    const left = readFileSync(src, "utf8");
    const moved = readFileSync(join(dir, "slow", "x-slow.test.ts"), "utf8");
    // The source no longer reads the helper module nor readFileSync; the new file no longer reads onlyKept.
    expect(left).not.toContain("./helpers/thing.ts");
    expect(left).not.toContain("readFileSync");
    expect(moved).not.toContain("onlyKept");
    expect(moved).toContain('import { helper } from "../helpers/thing.ts";');
    const again = spawnSync(process.execPath, [join(ROOT, "scripts", "split-tests.ts"), src, "--to", join(dir, "slow", "x-slow.test.ts"), "stays here"], { cwd: ROOT, encoding: "utf8" });
    expect(again.status).toBe(1);
    expect(again.stderr).toMatch(/exists: name a new file/);
  });
});

// Round 66 (the round-65-test-time-friction report points 3 and 4): the registries citing the source by path, and smoke.
describe("what a split leaves behind", () => {
  it("lists the lines citing the source by name, each with the registry tests naming the citing file", () => {
    const grep = [
      "docs/design/assumptions.md:12:- `typhoeus-sign-cooldown`: chr_0034_typhoea.json; tests/buffreplay-typhoeus.test.ts.",
      "docs/design/assumptions.md:13:- `x`: tests/buffreplay-typhoeus-signs.test.ts.",
      "tests/buffreplay-typhoeus.test.ts:4:// itself",
      "tests/buffreplay-typhoeus-volleys.test.ts:2:// split from buffreplay-typhoeus.test.ts",
      "scripts/x.ts:9:// tests/buffreplay-typhoeus.test.ts",
    ];
    const read = (f: string) => (f === "docs/design/assumptions.md" ? grep.join("\n") : undefined);
    const cites = citationsOf("tests/buffreplay-typhoeus.test.ts", ["tests/buffreplay-typhoeus-volleys.test.ts"], grep, read);
    expect(cites.map((c) => `${c.file}:${c.line}`)).toEqual(["docs/design/assumptions.md:12", "scripts/x.ts:9"]);
    expect(cites[0]?.checkedBy).toContain('tests/engine-assumptions.test.ts -t "index every kit assumption"');
    expect(cites[1]?.checkedBy).toEqual([]);
  });

  it("warns when the moved tests leave smoke's set", () => {
    expect(smokeWarning("tests/kit-liino.test.ts", "tests/slow/kit-liino-logs.test.ts")).toMatch(/leave a plain smoke .*SMOKE_FILES/);
    expect(smokeWarning("tests/search-loop.test.ts", "tests/slow/search-loop-cli.test.ts")).toMatch(/SMOKE_SLOW_PLAIN's -t filter/);
    expect(smokeWarning("tests/kit-liino.test.ts", "tests/kit-liino-combo.test.ts")).toBeNull();
    expect(smokeWarning("tests/views.test.ts", "tests/slow/views-logs.test.ts")).toBeNull();
  });
});
