// Moves tests out of a test file into a new one (round 58, the round-56-tests-lock report point 1: round 56 split six
// heavy files by a scratch script, and a hand move failed late where a relative path kept the old folder). An `it` or a
// `describe` whose title holds one of the given substrings moves with its enclosing describes and their other
// statements (a `const fx = …`, hooks, helpers); the new file takes the source's imports and its top-level statements.
// The source loses the moved tests and every describe left with no test. Every relative path of the new file (imports,
// `import("…")`, `new URL("…", import.meta.url)`, `vi.mock("…")`) is rewritten for its folder, and a remaining
// `import.meta.url` / `__dirname` use is named for a look. Then scripts/prune-unused.ts runs on both files (unused
// imports and helpers go) and each file's test count is printed before and after: the sum must stay the same.
//
// Usage: node scripts/split-tests.ts <src.test.ts> --to <dest.test.ts> <title substring>… [--header <file>] [--dry-run] [--dirty]
//   <title substring>: part of an `it`/`test` or `describe` title (each must match at least one); a describe matched
//   moves whole. --header <file>: the new file's header comment (its text as it is; default a placeholder line to
//   replace: say what the file holds). --dry-run prints the moved titles and the counts, and writes nothing.
//   --dirty: write even where the source differs from HEAD (without it the split is refused, so the move is its own
//   commit and a plain checkout undoes it). The new file must not exist; it is `git add -N`ed, so git-based tools
//   (test-inputs, lead-files) see it before the commit. A destination under tests/slow/ runs under `npm run
//   test:logs` (vitest.logs.config.ts), not `npm test`. Afterwards: `npx tsc --noEmit`, `npm run lint:changed` and
//   the two files' tests (`npx vitest run <src> <dest>`, `--config vitest.logs.config.ts` for tests/slow/).
//
// It ends by listing every line outside the two files that cites the source by its file name (docs, packages, scripts,
// tests, CLAUDE.md, README.md; the journal, the friction reports, docs/tried/, fixtures and snapshots left out), each
// with the registry test that reads that file where scripts/registry-checks.ts names one (round 66, the
// round-65-test-time-friction report point 3: docs/design/assumptions.md's kit assumptions index cited a split file and
// tests/engine-assumptions.test.ts failed 20 minutes on). And it warns when the moved tests leave smoke's set
// (scripts/smoke.ts inSmoke: SMOKE_FILES, SMOKE_SLOW; the round-65-test-time-friction report point 4: the loop
// searches' checks moved into tests/slow/ left a plain smoke with no signal).

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { HOLDOUT_PATHSPECS } from "./holdout-paths.ts";
import { pruneUnused } from "./prune-unused.ts";
import { registryChecks } from "./registry-checks.ts";
import { inSmoke, SMOKE_SLOW } from "./smoke.ts";
import { dirtyAgainstHead, dirtyRefusal, rewritePaths } from "./split-module.ts";
import { printHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const TEST_CALLS = new Set(["it", "test"]);
const ALL_CALLS = new Set(["it", "test", "describe"]);

/** The root identifier of a call's callee (`it`, `describe.skip`, `it.each([…])`), or null. */
function calleeRoot(e: ts.Expression): string | null {
  if (ts.isIdentifier(e)) return e.text;
  if (ts.isPropertyAccessExpression(e)) return calleeRoot(e.expression);
  if (ts.isCallExpression(e)) return calleeRoot(e.expression);
  return null;
}

/** A statement that is a test call (`it(…)`, `describe(…)`): its kind, title and body block (a describe's). */
interface TestCall {
  readonly kind: "it" | "describe";
  readonly title: string;
  readonly block: ts.Block | undefined;
}

function testCall(s: ts.Statement): TestCall | null {
  if (!ts.isExpressionStatement(s) || !ts.isCallExpression(s.expression)) return null;
  const call = s.expression;
  const root = calleeRoot(call.expression);
  if (!root || !ALL_CALLS.has(root)) return null;
  const first = call.arguments[0];
  const title = first && (ts.isStringLiteral(first) || ts.isNoSubstitutionTemplateLiteral(first)) ? first.text : first ? first.getText() : "";
  const fn = call.arguments.find((a) => ts.isArrowFunction(a) || ts.isFunctionExpression(a)) as ts.ArrowFunction | ts.FunctionExpression | undefined;
  const block = fn && ts.isBlock(fn.body) ? fn.body : undefined;
  return { kind: TEST_CALLS.has(root) ? "it" : "describe", title, block };
}

/** The number of `it`/`test` calls in a text (the count that must stay the same over a split). */
export function testCount(name: string, text: string): number {
  const sf = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true);
  let n = 0;
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node)) {
      const root = calleeRoot(node.expression);
      // `it.each([…])("…", fn)`: the outer call only.
      if (root && TEST_CALLS.has(root) && !(ts.isCallExpression(node.parent) && node.parent.expression === node)) n++;
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return n;
}

/** What a split does to a statement of one side: keep it whole, keep part of it (a describe), or drop it. */
type Keep = "whole" | "part" | "drop";

/** The plan of a split (splitTests): both texts, the titles moved, and the substrings that matched nothing. */
export interface TestSplit {
  readonly source: string;
  readonly dest: string;
  readonly moved: readonly string[];
  readonly unmatched: readonly string[];
  /** Lines of the destination still reading its own location (`import.meta.url`, `__dirname`) other than as rewritten. */
  readonly locationReads: readonly string[];
}

/**
 * The split of `source` (its text, file `srcPath`) moving the tests whose titles hold one of `titles` into a file at
 * `destPath`: both texts (before pruning), as the file comment says.
 */
export function splitTests(srcPath: string, source: string, destPath: string, titles: readonly string[], header?: string): TestSplit {
  const sf = ts.createSourceFile(srcPath, source, ts.ScriptTarget.Latest, true);
  const matched = new Set<string>();
  const moved: string[] = [];
  const selected = new Set<ts.Statement>();
  const hasSelected = new Map<ts.Statement, boolean>();
  const hasTestLeft = new Map<ts.Statement, boolean>();
  // Marks the selected statements; returns whether a list holds one (and, per describe, whether a test stays).
  const mark = (stmts: readonly ts.Statement[], path: readonly string[]): { sel: boolean; left: boolean } => {
    let sel = false;
    let left = false;
    for (const s of stmts) {
      const c = testCall(s);
      if (!c) continue;
      const hit = titles.filter((t) => c.title.includes(t));
      if (hit.length) {
        for (const t of hit) matched.add(t);
        selected.add(s);
        moved.push([...path, c.title].join(" > "));
        sel = true;
        continue;
      }
      if (c.kind === "describe" && c.block) {
        const inner = mark(c.block.statements, [...path, c.title]);
        hasSelected.set(s, inner.sel);
        hasTestLeft.set(s, inner.left);
        sel ||= inner.sel;
        left ||= inner.left;
      } else left = true;
    }
    return { sel, left };
  };
  mark(sf.statements, []);
  // The statements of one side, the blank lines between them kept (at most one), none before a block's first.
  const piece = (s: ts.Statement, first: boolean, text: string): string => {
    const trivia = source.slice(s.getFullStart(), s.getStart());
    const lead = trivia.replace(/^(?:[ \t]*\r?\n)+/, "");
    const blank = (trivia.slice(0, trivia.length - lead.length).match(/\n/g)?.length ?? 0) >= 2;
    return `${first ? "" : blank ? "\n\n" : "\n"}${lead}${text}`;
  };
  const emit = (stmts: readonly ts.Statement[], keep: (s: ts.Statement) => Keep): string => {
    let out = "";
    for (const s of stmts) {
      const k = keep(s);
      if (k === "drop") continue;
      const c = testCall(s);
      let text = s.getText();
      if (k === "part" && c?.block) {
        const block = c.block;
        const inner = emit(block.statements, keep);
        const last = block.statements.at(-1);
        const tail = last ? source.slice(last.getEnd(), block.getEnd()) : "}";
        text = `${source.slice(s.getStart(), block.getStart() + 1)}\n${inner}${tail}${source.slice(block.getEnd(), s.getEnd())}`;
      }
      out += piece(s, out === "", text);
    }
    return out;
  };
  const imports = sf.statements.filter(ts.isImportDeclaration);
  const rest = sf.statements.filter((s) => !ts.isImportDeclaration(s));
  // The destination: the imports, every top-level statement that is no test, and the selected tests in their describes.
  const destKeep = (s: ts.Statement): Keep => {
    const c = testCall(s);
    if (!c) return "whole";
    if (selected.has(s)) return "whole";
    return hasSelected.get(s) ? "part" : "drop";
  };
  const importText = imports.length ? source.slice((imports[0] as ts.Statement).getStart(), (imports.at(-1) as ts.Statement).getEnd()) : "";
  const top = (header ?? `// Split from ${relative(dirname(destPath), srcPath).replace(/\\/g, "/")} (scripts/split-tests.ts): say here what the file holds.`).trimEnd();
  const destBody = emit(rest, destKeep);
  let dest = `${top}\n${importText ? `${importText}\n\n` : "\n"}${destBody.replace(/^\n+/, "")}\n`;
  dest = rewritePaths(destPath, dest, dirname(srcPath), dirname(destPath));
  // The source: the selected tests gone, and every describe left with no test.
  const srcKeep = (s: ts.Statement): Keep => {
    const c = testCall(s);
    if (!c) return "whole";
    if (selected.has(s)) return "drop";
    if (c.kind === "describe" && hasSelected.get(s)) return hasTestLeft.get(s) ? "part" : "drop";
    return "whole";
  };
  const head = imports.length ? source.slice(0, (imports.at(-1) as ts.Statement).getEnd()) : "";
  const srcRest = imports.length ? emit(rest, srcKeep) : emit(sf.statements, srcKeep);
  const src = `${head}${head && srcRest ? "\n\n" : ""}${srcRest.replace(/^\n+/, "")}\n`;
  const locationReads = dest.split("\n").filter((l) => /import\.meta\.(url|dirname|filename)|__dirname|__filename/.test(l) && !/new URL\(\s*["'`]\.{1,2}\//.test(l)).map((l) => l.trim());
  return { source: src, dest, moved, unmatched: titles.filter((t) => !matched.has(t)), locationReads };
}

/** A line citing a file (citationsOf), with the registry tests that read the citing file. */
export interface Citation {
  readonly file: string;
  readonly line: number;
  readonly text: string;
  readonly checkedBy: readonly string[];
}

/** Where a citation of a moved test file is history or data, not a registry: never searched. */
export const CITATION_SKIPS = [":!docs/journal", ":!docs/journal.md", ":!docs/friction", ":!docs/friction-done", ":!docs/tried", ":!fixtures", ":!tests/snapshots", ":!*holdout*", ...HOLDOUT_PATHSPECS] as const;

/**
 * The lines citing `src` (a repository path) by its file name outside it and `others`, from `grepLines` (`git grep -n`'s
 * `<file>:<line>:<text>` lines), each with the registry tests naming the citing file itself (registryChecks; `read`
 * gives a file's text for a `citedIn` check).
 */
export function citationsOf(src: string, others: readonly string[], grepLines: readonly string[], read: (file: string) => string | undefined): Citation[] {
  const name = src.slice(src.lastIndexOf("/") + 1);
  const out: Citation[] = [];
  for (const l of grepLines) {
    const m = /^([^:]+):(\d+):(.*)$/.exec(l);
    if (!m || m[1] === src || others.includes(m[1] as string) || !(m[3] as string).includes(name)) continue;
    const file = m[1] as string;
    // The registries that name the file itself (a folder's scans read it for other reasons).
    const checkedBy = registryChecks([file], [], () => [], read).filter((c) => c.files.includes(file)).map((c) => (c.names === "." ? c.test : `${c.test} -t ${JSON.stringify(c.names)}`));
    out.push({ file, line: Number(m[2]), text: (m[3] as string).trim(), checkedBy });
  }
  return out;
}

/** The warning when the moved tests leave smoke's set (smoke.ts inSmoke and SMOKE_SLOW), else null. */
export function smokeWarning(src: string, dest: string): string | null {
  if (!inSmoke(src) || inSmoke(dest)) return null;
  if ((SMOKE_SLOW as readonly string[]).includes(dest)) return `smoke: ${dest} is in SMOKE_SLOW, which a plain smoke runs under SMOKE_SLOW_PLAIN's -t filter: check that the moved titles pass it (scripts/smoke.ts)`;
  return `smoke: the moved tests leave a plain smoke (${src} is in its set, ${dest} isn't): add ${dest} to scripts/smoke.ts SMOKE_FILES, or SMOKE_SLOW with SMOKE_SLOW_PLAIN, if smoke should keep them`;
}

function main(argv: readonly string[]): number {
  const src = argv[0];
  const at = argv.indexOf("--to");
  const dst = at >= 0 ? argv[at + 1] : undefined;
  if (!src || src.startsWith("--") || !dst) throw new Error("usage: node scripts/split-tests.ts <src.test.ts> --to <dest.test.ts> <title substring>… [--header <file>] [--dry-run] [--dirty]");
  const hAt = argv.indexOf("--header");
  const headerFile = hAt >= 0 ? argv[hAt + 1] : undefined;
  const skip = new Set([0, at, at + 1, ...(hAt >= 0 ? [hAt, hAt + 1] : [])]);
  const titles = argv.filter((a, i) => !skip.has(i) && !["--dry-run", "--dirty"].includes(a));
  if (!titles.length) throw new Error("split-tests: name at least one title substring");
  const unknown = titles.filter((t) => t.startsWith("--"));
  if (unknown.length) throw new Error(`split-tests: unknown option ${unknown.join(", ")}`);
  const srcPath = resolve(ROOT, src);
  const destPath = resolve(ROOT, dst);
  if (existsSync(destPath)) throw new Error(`split-tests: ${relative(ROOT, destPath)} exists: name a new file`);
  if (!existsSync(dirname(destPath))) throw new Error(`split-tests: no folder ${relative(ROOT, dirname(destPath))}`);
  const original = readFileSync(srcPath, "utf8");
  const plan = splitTests(srcPath, original, destPath, titles, headerFile ? readFileSync(resolve(ROOT, headerFile), "utf8") : undefined);
  const say = (l: string) => process.stdout.write(`${l}\n`);
  for (const m of plan.moved) say(`moves: ${m}`);
  if (plan.unmatched.length) {
    process.stderr.write(`split-tests: no it or describe title holds ${plan.unmatched.map((t) => JSON.stringify(t)).join(", ")}\n`);
    return 1;
  }
  const before = testCount(srcPath, original);
  const counts = (s: string, d: string) => [testCount(srcPath, s), testCount(destPath, d)] as const;
  const [s0, d0] = counts(plan.source, plan.dest);
  say(`tests: ${relative(ROOT, srcPath)} ${before} before; after ${s0} + ${relative(ROOT, destPath)} ${d0} = ${s0 + d0}`);
  if (s0 + d0 !== before) {
    process.stderr.write(`split-tests: the counts differ (${before} before, ${s0 + d0} after): nothing written\n`);
    return 1;
  }
  for (const l of plan.locationReads) say(`look: the new file reads its own location: ${l}`);
  if (relative(ROOT, destPath).startsWith("tests/slow/")) say("note: tests/slow/ runs under npm run test:logs (vitest.logs.config.ts), not npm test");
  const smoke = smokeWarning(relative(ROOT, srcPath), relative(ROOT, destPath));
  if (smoke) say(`warning: ${smoke}`);
  const srcRel = relative(ROOT, srcPath);
  const grep = spawnSync("git", ["grep", "-n", "-F", "-e", srcRel.slice(srcRel.lastIndexOf("/") + 1), "--", ".", ...CITATION_SKIPS], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 });
  const read = (f: string) => (existsSync(resolve(ROOT, f)) ? readFileSync(resolve(ROOT, f), "utf8") : undefined);
  const cites = citationsOf(srcRel, [relative(ROOT, destPath)], grep.stdout.split("\n"), read);
  for (const c of cites) say(`cites: ${c.file}:${c.line}: ${c.text.slice(0, 140)}${c.checkedBy.length ? `   (checked by ${c.checkedBy.join(", ")})` : ""}`);
  if (cites.length) say(`split-tests: ${cites.length} line(s) cite ${srcRel} by name: point each at the file that now holds what it cites, and run the tests named`);
  if (argv.includes("--dry-run")) return 0;
  const refusal = argv.includes("--dirty") ? null : dirtyRefusal("split-tests", dirtyAgainstHead(ROOT, [relative(ROOT, srcPath)]));
  if (refusal) {
    process.stderr.write(`${refusal}\n`);
    return 1;
  }
  writeFileSync(srcPath, plan.source);
  writeFileSync(destPath, plan.dest);
  pruneUnused([srcPath, destPath]);
  const [s1, d1] = counts(readFileSync(srcPath, "utf8"), readFileSync(destPath, "utf8"));
  if (s1 + d1 !== before) {
    process.stderr.write(`split-tests: after pruning the counts differ (${before} before, ${s1} + ${d1} after): check the diff\n`);
    return 1;
  }
  spawnSync("git", ["add", "-N", "--", relative(ROOT, destPath)], { cwd: ROOT });
  say(`split-tests: written (${s1} + ${d1} = ${before} tests); give the new file its header, then npx tsc --noEmit, npm run lint:changed and npx vitest run on both`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2, 3), import.meta.url)) process.exit(0);
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`${e instanceof Error ? e.message : String(e)}\n`);
    process.exitCode = 1;
  }
}
