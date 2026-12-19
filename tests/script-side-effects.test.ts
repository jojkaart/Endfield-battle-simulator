// A script's module body sets no process state outside its entry guard (round 72, the round-71-guard-registries report
// point 4: `process.env["EFSIM_SNAPSHOTS_STRICT"] = "1"` at the top of scripts/premerge.ts turned the kits test strict
// in the worker of tests/snapshot-file.test.ts, which imports premerge.ts for its helpers). Scripts are libraries of
// the tests too: an environment variable set, deleted or assigned, or a `process.chdir`, belongs in `main()` or under
// the `if (process.argv[1] && …)` guard, where only the command runs it.
// scans: scripts/
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..");

/** Every .ts file under scripts/ (the probes and measure-jobs/ too: a test may import any of them). */
function scriptFiles(dir = join(ROOT, "scripts")): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? scriptFiles(join(dir, e.name)) : e.name.endsWith(".ts") ? [join(dir, e.name)] : []));
}

/** Whether an `if`'s condition is a script's entry guard (it reads process.argv or compares import.meta's URL). */
const entryGuard = (s: ts.IfStatement) => /process\.argv\b|import\.meta\.(?:url|main|filename)/.test(s.expression.getText());

/** Whether an expression reads `process.env` (`process.env.X`, `process.env["X"]`, `process.env` itself). */
const isProcessEnv = (e: ts.Expression): boolean => {
  const inner = ts.isPropertyAccessExpression(e) || ts.isElementAccessExpression(e) ? e.expression : e;
  return /^process\.env$/.test(inner.getText()) || /^process\.env$/.test(e.getText());
};

/**
 * The lines (`<line>: <text>`) of a module's statements that set process state when the module is imported: an
 * assignment to or `delete` of `process.env…`, `Object.assign(process.env, …)` and `process.chdir(…)`, outside a
 * function, a class and the entry guard.
 */
export function topLevelSideEffects(path: string, text: string): string[] {
  const sf = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const out: string[] = [];
  const say = (n: ts.Node) => out.push(`${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1}: ${n.getText(sf).split("\n")[0]?.slice(0, 100)}`);
  const visit = (n: ts.Node): void => {
    if (ts.isFunctionLike(n) || ts.isClassLike(n)) return;
    if (ts.isIfStatement(n) && entryGuard(n)) return;
    if (ts.isBinaryExpression(n) && n.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && n.operatorToken.kind <= ts.SyntaxKind.LastAssignment && isProcessEnv(n.left)) say(n);
    else if (ts.isDeleteExpression(n) && isProcessEnv(n.expression)) say(n);
    else if (ts.isCallExpression(n) && (n.expression.getText(sf) === "process.chdir" || (n.expression.getText(sf) === "Object.assign" && n.arguments[0] !== undefined && /^process\.env$/.test(n.arguments[0].getText(sf))))) say(n);
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

describe("scripts' module bodies", () => {
  it("find an environment write or a chdir outside a function and the entry guard", () => {
    const text = [
      'process.env["A"] = "1";',
      "delete process.env.B;",
      "Object.assign(process.env, { C: 1 });",
      'process.chdir("/");',
      "const x = process.env.D ?? \"\";",
      "function main() { process.env.E = '1'; process.chdir('/'); }",
      "const f = () => { process.env.F = '1'; };",
      "if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { process.env.G = '1'; }",
      "if (x) { process.env.H = '1'; }",
    ].join("\n");
    expect(topLevelSideEffects("x.ts", text)).toEqual(['1: process.env["A"] = "1"', "2: delete process.env.B", "3: Object.assign(process.env, { C: 1 })", '4: process.chdir("/")', "9: process.env.H = '1'"]);
  });

  it("set no process state when a test imports them", () => {
    const found = scriptFiles().flatMap((f) => topLevelSideEffects(f, readFileSync(f, "utf8")).map((l) => `${relative(ROOT, f)}:${l}`));
    expect(found, "move it into main() or under the entry guard: a test importing the script for its helpers runs its module body in a shared worker").toEqual([]);
  });
});
