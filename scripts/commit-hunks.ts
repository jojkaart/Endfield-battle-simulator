// Stages, and with -F commits, only the working-tree changes of one file that fall inside named functions (round 25,
// the stage-SP report point 4: "one function per edit, committed alone", the rule for a shared hot file, took four
// revert-commit-restore round trips with Edit, since `git add -p` isn't available here). The file's diff against the
// index is read hunk by hunk with no context (git diff -U0); a hunk belongs to a function when its lines in the new
// file fall inside the function's span (a declaration found by name with the TypeScript parser: a function, a
// `const` holding one, a class or interface, a method); a deletion, when its place does. The chosen hunks are applied
// to the index (git apply --cached --unidiff-zero); the working tree is left as it is, so the rest stays to commit
// next. Hunks that straddle a function's edge are taken whole and named.
//
// Usage: node scripts/commit-hunks.ts <file.ts> --function <name>[,<name>…] [-F <message file>] [--dry-run]
//   --function   the declarations whose hunks to take (repeatable, or comma-separated)
//   -F           commit what is staged then, with this message (refused when anything else is staged)
//   --dry-run    print the hunks it would take, stage nothing
// One plain command, as CLAUDE.md's commit rule asks: `node scripts/commit-hunks.ts packages/logs/src/buffreplay.ts
// --function replayKitBuffs -F scratch/msg.txt`.

import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { printHelp } from "./usage.ts";

/** The repository the command runs in (its working directory's), so a test can run it on a repository of its own. */
const ROOT = spawnSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).stdout.trim() || resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** One zero-context hunk: its header line, its text, and the new file's lines it covers (a deletion: none, at `at`). */
export interface Hunk {
  readonly header: string;
  readonly text: string;
  readonly from: number;
  readonly count: number;
}

/** The hunks of a `git diff -U0` of one file, and the file header lines before the first. */
export function zeroContextHunks(diff: string): { readonly head: string; readonly hunks: Hunk[] } {
  const lines = diff.split("\n");
  const first = lines.findIndex((l) => l.startsWith("@@"));
  if (first < 0) return { head: diff, hunks: [] };
  const hunks: Hunk[] = [];
  let cur: string[] | undefined;
  const close = () => {
    if (!cur) return;
    const h = cur[0] as string;
    const m = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(h);
    if (!m) throw new Error(`commit-hunks: an unreadable hunk header: ${h}`);
    hunks.push({ header: h, text: cur.join("\n"), from: Number(m[1]), count: m[2] === undefined ? 1 : Number(m[2]) });
  };
  for (const l of lines.slice(first)) {
    if (l.startsWith("@@")) {
      close();
      cur = [l];
    } else if (cur && (l.startsWith("+") || l.startsWith("-") || l.startsWith("\\"))) cur.push(l);
  }
  close();
  return { head: lines.slice(0, first).join("\n"), hunks };
}

/** The 1-based line spans of the named declarations in a TypeScript source (top level, and methods inside classes). */
export function declarationSpans(source: string, names: readonly string[], fileName = "x.ts"): Map<string, { readonly from: number; readonly to: number }> {
  const sf = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true);
  const out = new Map<string, { from: number; to: number }>();
  const line = (pos: number) => sf.getLineAndCharacterOfPosition(pos).line + 1;
  const take = (name: string, node: ts.Node) => {
    if (names.includes(name) && !out.has(name)) out.set(name, { from: line(node.getStart(sf, true)), to: line(node.getEnd()) });
  };
  const visit = (node: ts.Node) => {
    if ((ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node) || ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node) || ts.isMethodDeclaration(node)) && node.name && ts.isIdentifier(node.name)) take(node.name.text, node);
    if (ts.isVariableStatement(node)) for (const d of node.declarationList.declarations) if (ts.isIdentifier(d.name)) take(d.name.text, node);
    if (ts.isClassDeclaration(node) || ts.isSourceFile(node)) ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

/** The hunks inside (or crossing into) the spans; a deletion by its place. Each with whether it straddles an edge. */
export function hunksIn(hunks: readonly Hunk[], spans: readonly { readonly from: number; readonly to: number }[]): { readonly hunk: Hunk; readonly straddles: boolean }[] {
  return hunks.flatMap((h) => {
    // A deletion's `+N,0`: the lines went after new line N, so between N and N + 1.
    const [lo, hi] = h.count === 0 ? [h.from, h.from + 1] : [h.from, h.from + h.count - 1];
    const s = h.count === 0 ? spans.find((x) => lo >= x.from && hi <= x.to) : spans.find((x) => hi >= x.from && lo <= x.to);
    if (!s) return [];
    return [{ hunk: h, straddles: h.count > 0 && (lo < s.from || hi > s.to) }];
  });
}

const git = (args: readonly string[], input?: string) => spawnSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 256 << 20, ...(input !== undefined ? { input } : {}) });

function main(argv: string[]): number {
  const file = argv.find((a, i) => !a.startsWith("-") && !["--function", "-F"].includes(argv[i - 1] ?? ""));
  const names = argv.flatMap((a, i) => (argv[i - 1] === "--function" ? a.split(",") : [])).filter(Boolean);
  const msgAt = argv.indexOf("-F");
  const message = msgAt >= 0 ? argv[msgAt + 1] : undefined;
  const dry = argv.includes("--dry-run");
  if (!file || !names.length || (msgAt >= 0 && !message)) {
    process.stderr.write("usage: node scripts/commit-hunks.ts <file.ts> --function <name>[,<name>…] [-F <message file>] [--dry-run]\n");
    return 2;
  }
  const rel = relative(ROOT, resolve(file));
  const source = readFileSync(join(ROOT, rel), "utf8");
  const spans = declarationSpans(source, names, rel);
  const missing = names.filter((n) => !spans.has(n));
  if (missing.length) {
    process.stderr.write(`commit-hunks: no declaration named ${missing.join(", ")} in ${rel}\n`);
    return 1;
  }
  const diff = git(["diff", "-U0", "--no-color", "--", rel]);
  if (diff.status !== 0) {
    process.stderr.write(`commit-hunks: git diff: ${diff.stderr}`);
    return 1;
  }
  const { head, hunks } = zeroContextHunks(diff.stdout);
  const chosen = hunksIn(hunks, [...spans.values()]);
  process.stdout.write(`commit-hunks: ${rel}: ${chosen.length} of ${hunks.length} hunk(s) inside ${names.map((n) => `${n} (lines ${spans.get(n)?.from}–${spans.get(n)?.to})`).join(", ")}\n`);
  for (const c of chosen) process.stdout.write(`  ${c.hunk.header}${c.straddles ? "  (straddles the edge: taken whole)" : ""}\n`);
  if (!chosen.length) return 1;
  if (dry) return 0;
  const staged = git(["diff", "--cached", "--name-only"]).stdout.split("\n").filter(Boolean);
  if (message && staged.some((f) => f !== rel)) {
    process.stderr.write(`commit-hunks: other files are staged (${staged.filter((f) => f !== rel).length}): -F would commit them too; unstage them first\n`);
    return 1;
  }
  const dir = mkdtempSync(join(tmpdir(), "commit-hunks-"));
  try {
    const patch = join(dir, "part.diff");
    writeFileSync(patch, `${head}\n${chosen.map((c) => c.hunk.text).join("\n")}\n`);
    const applied = git(["apply", "--cached", "--unidiff-zero", patch]);
    if (applied.status !== 0) {
      process.stderr.write(`commit-hunks: git apply --cached: ${applied.stderr}`);
      return 1;
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  process.stdout.write(`commit-hunks: staged; the rest of ${rel} stays in the working tree\n`);
  if (!message) return 0;
  const c = git(["commit", "-q", "-F", message]);
  if (c.status !== 0) {
    process.stderr.write(`commit-hunks: git commit: ${c.stderr}`);
    return 1;
  }
  process.stdout.write(`commit-hunks: committed ${git(["rev-parse", "--short", "HEAD"]).stdout.trim()}\n`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = main(process.argv.slice(2));
}
