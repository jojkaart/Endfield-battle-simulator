// A test's own timeout goes through tests/helpers/timeout.ts testTimeout (round 73, the round-72-lint-guard report
// point 1: vitest's per-test argument, `it(name, fn, 30_000)`, wins over the command line's `--testTimeout`, so the
// timeout re-runs of premerge, smoke and lint:changed timed such a test out again at its own 30 s). Every explicit
// timeout of a test, a describe or a hook under tests/ is a `testTimeout(…)` call, which EFSIM_TEST_TIMEOUT lifts.
// scans: tests/
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { RERUN_ENV, RERUN_TIMEOUT_MS } from "../scripts/vitest-progress.ts";
import { testTimeout, TIMEOUT_ENV } from "./helpers/timeout.ts";

const ROOT = join(import.meta.dirname, "..");
const TESTS = join(ROOT, "tests");

/** Every .ts file under tests/ (tests/snapshots holds only JSON). */
function testFiles(dir = TESTS): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === "snapshots" ? [] : testFiles(join(dir, e.name))) : e.name.endsWith(".ts") ? [join(dir, e.name)] : []));
}

const VITEST_CALLS = new Set(["it", "test", "describe", "suite", "beforeAll", "beforeEach", "afterAll", "afterEach"]);

/** The name a call starts from: `it` of `it(…)`, `it.each(…)(…)`, `describe.sequential(…)`. */
function rootName(e: ts.Expression): string | undefined {
  if (ts.isIdentifier(e)) return e.text;
  if (ts.isPropertyAccessExpression(e) || ts.isCallExpression(e)) return rootName(e.expression);
  return undefined;
}

/**
 * The explicit timeouts of a file's vitest calls that aren't a testTimeout call (`<line>: <text>`): a last argument
 * after the function that isn't one, or an options object's `timeout` property.
 */
function bareTimeouts(path: string, text: string): string[] {
  const sf = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const out: string[] = [];
  const isFn = (a: ts.Expression) => ts.isArrowFunction(a) || ts.isFunctionExpression(a);
  const bare = (e: ts.Expression) => !(ts.isCallExpression(e) && ts.isIdentifier(e.expression) && e.expression.text === "testTimeout");
  const note = (e: ts.Node) => out.push(`${sf.getLineAndCharacterOfPosition(e.getStart(sf)).line + 1}: ${e.getText(sf)}`);
  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node) && VITEST_CALLS.has(rootName(node.expression) ?? "") && node.arguments.some(isFn)) {
      const last = node.arguments[node.arguments.length - 1] as ts.Expression;
      for (const a of node.arguments) {
        if (!ts.isObjectLiteralExpression(a)) continue;
        for (const p of a.properties) if (ts.isPropertyAssignment(p) && p.name.getText(sf) === "timeout" && bare(p.initializer)) note(p);
      }
      if (!isFn(last) && !ts.isObjectLiteralExpression(last) && bare(last)) note(last);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

describe("a test's own timeout", () => {
  it("is the given one, or the run's EFSIM_TEST_TIMEOUT when longer; the timeout re-runs set it", () => {
    expect(testTimeout(30_000, {})).toBe(30_000);
    expect(testTimeout(30_000, { [TIMEOUT_ENV]: "300000" })).toBe(300_000);
    expect(testTimeout(1_800_000, { [TIMEOUT_ENV]: "300000" })).toBe(1_800_000);
    expect(testTimeout(30_000, { [TIMEOUT_ENV]: "x" })).toBe(30_000);
    expect(RERUN_ENV).toEqual({ [TIMEOUT_ENV]: String(RERUN_TIMEOUT_MS) });
  });

  it("finds a bare timeout argument or option, and leaves a testTimeout call", () => {
    const text = ["it('a', () => {}, 30_000);", "it('b', () => {}, testTimeout(30_000));", "describe('c', { timeout: 5000 }, () => {});", "beforeAll(async () => {}, LIMIT);", "it.each([1])('d', (n) => {}, 60_000);", "setTimeout(() => {}, 50);"].join("\n");
    expect(bareTimeouts("x.test.ts", text)).toEqual(["1: 30_000", "3: timeout: 5000", "4: LIMIT", "5: 60_000"]);
  });

  it("goes through testTimeout in every file under tests/", () => {
    const found = testFiles().flatMap((f) => bareTimeouts(f, readFileSync(f, "utf8")).map((l) => `${relative(ROOT, f)}:${l}`));
    expect(found, "a test's own timeout is testTimeout(ms) from tests/helpers/timeout.ts, which the timeout re-runs lift").toEqual([]);
  });
});
