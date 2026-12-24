// Stages, and with -F commits, only the working-tree changes of one file that fall inside named functions (round 25,
// the stage-SP report point 4: "one function per edit, committed alone", the rule for a shared hot file, took four
// revert-commit-restore round trips with Edit, since `git add -p` isn't available here). The file's diff against the
// index is read hunk by hunk with no context (git diff -U0); a hunk belongs to a function when its lines in the new
// file fall inside the function's span (a declaration found by name with the TypeScript parser: a function, a
// `const` holding one, a class or interface, a method); a deletion, when its place does. The chosen hunks are applied
// to the index's text here, by the index's own line numbers (round 29, the round-30 team-buffs report point 1: `git
// apply --unidiff-zero` placed an insertion at its working-tree line, which a left-out hunk above it had shifted, and
// a0ede44 didn't compile), and the result is written as the file's staged blob; the working tree is left as it is, so
// the rest stays to commit next. Hunks that straddle a function's edge are taken whole and named. Before staging, all
// the hunks applied to the index's text must give the working file (else the diff was misread: refused), and the
// staged file is typechecked against the repository's tsconfig (the other files as they are in the working tree): an
// error the working file doesn't have refuses the commit.
//
// Usage: node scripts/commit-hunks.ts <file.ts> --function <name>[,<name>…] [--with-imports] [-F <message file>] [--dry-run] [--no-typecheck]
//   --function       the declarations whose hunks to take (repeatable, or comma-separated)
//   --with-imports   also the import lines' hunks the chosen ones need: an import hunk that adds a name the chosen
//                    hunks' added lines use, or drops one their removed lines used (round 31, the round-32-control-end
//                    report point 5: a function calling something new couldn't be committed alone, its import left out)
//   -F               commit what is staged then, with this message (refused when anything else is staged)
//   --dry-run        print the hunks it would take, stage nothing
//   --no-typecheck   skip the staged file's typecheck (a file outside the tsconfig's include, or a test repository)
// One plain command, as CLAUDE.md's commit rule asks: `node scripts/commit-hunks.ts packages/logs/src/buffreplay.ts
// --function replayKitBuffs -F scratch/msg.txt`.
//
// One point's edits files alone, across files (round 68, the round-66-engine report point 1: three points' edits
// shared five files and one import line, and a function's hunks held two points' changes):
//   node scripts/commit-hunks.ts --edits <edits file>… [-F <message file>] [--dry-run] [--no-typecheck]
// stages, in every file the edits files (scripts/edit.ts format) name, the index's text with those files' blocks
// applied (editsStaging), so another point's changes in the same files stay in the working tree. Refused when a block
// doesn't apply to the index's text (it builds on another point's uncommitted edit: commit that one first, or write
// the blocks against the index), when the working tree still holds a block's old text (`edit.ts --status`: pending,
// the edits never applied; a block a later point's edit superseded, `neither`, is fine: its text is staged), or
// when a staged .ts file has typecheck errors the working file doesn't. A `@@@ new` file is staged whole. To take a
// point's edits out of the tree instead: `node scripts/edit.ts <edits file> --reverse`.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import ts from "typescript";
import { applyEdits, editStatus, parseEdits, type FileEdits } from "./edit.ts";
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

/** A hunk's old-side lines: the first one it replaces (an insertion: the line it goes after, 0 at the top) and how many. */
function oldSide(h: Hunk): { readonly at: number; readonly count: number } {
  const m = /^@@ -(\d+)(?:,(\d+))? \+/.exec(h.header);
  if (!m) throw new Error(`commit-hunks: an unreadable hunk header: ${h.header}`);
  return { at: Number(m[1]), count: m[2] === undefined ? 1 : Number(m[2]) };
}

/**
 * Some zero-context hunks of one diff applied to the old text, each by its old-side line numbers alone, so a hunk left
 * out shifts nothing. Throws when a hunk's removed lines aren't the old text's lines there.
 */
export function applyHunks(old: string, hunks: readonly Hunk[]): string {
  const lines = old.split("\n");
  const out: string[] = [];
  let next = 0; // the next old line (0-based) not yet copied
  for (const h of [...hunks].sort((a, b) => oldSide(a).at - oldSide(b).at)) {
    const { at, count } = oldSide(h);
    const start = count === 0 ? at : at - 1; // 0-based index of the first replaced line, or where an insertion goes
    if (start < next) throw new Error(`commit-hunks: overlapping hunks at ${h.header}`);
    out.push(...lines.slice(next, start));
    const body = h.text.split("\n").slice(1).filter((l) => !l.startsWith("\\"));
    const removed = body.filter((l) => l.startsWith("-")).map((l) => l.slice(1));
    const added = body.filter((l) => l.startsWith("+")).map((l) => l.slice(1));
    const here = lines.slice(start, start + count);
    if (removed.length !== count || removed.some((l, i) => l !== here[i])) throw new Error(`commit-hunks: ${h.header} doesn't match the index's lines ${start + 1}–${start + count}`);
    out.push(...added);
    next = start + count;
  }
  out.push(...lines.slice(next));
  return out.join("\n");
}

/**
 * The typecheck errors of one file of the repository with its text replaced (the rest as on disk), as printed lines.
 * Read with the repository's tsconfig.json; none when there is no tsconfig or the file is outside its include.
 */
export function fileErrors(root: string, rel: string, text: string): string[] {
  const configPath = join(root, "tsconfig.json");
  if (!existsSync(configPath)) return [];
  const config = ts.readConfigFile(configPath, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
  const abs = resolve(root, rel);
  if (!parsed.fileNames.some((f) => resolve(f) === abs)) return [];
  const host = ts.createCompilerHost(parsed.options);
  const read = host.readFile.bind(host);
  host.readFile = (f) => (resolve(f) === abs ? text : read(f));
  const getSource = host.getSourceFile.bind(host);
  host.getSourceFile = (f, v, onError, create) => (resolve(f) === abs ? ts.createSourceFile(f, text, v, true) : getSource(f, v, onError, create));
  const program = ts.createProgram([abs], parsed.options, host);
  const sf = program.getSourceFile(abs);
  if (!sf) return [];
  return [...program.getSyntacticDiagnostics(sf), ...program.getSemanticDiagnostics(sf)].map((d) => {
    const at = d.start === undefined ? "" : `:${sf.getLineAndCharacterOfPosition(d.start).line + 1}`;
    return `${rel}${at}: ${ts.flattenDiagnosticMessageText(d.messageText, "\n")}`;
  });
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

/** The 1-based line spans of a source's import declarations. */
export function importSpans(source: string, fileName = "x.ts"): { readonly from: number; readonly to: number }[] {
  const sf = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true);
  const line = (pos: number) => sf.getLineAndCharacterOfPosition(pos).line + 1;
  return sf.statements.filter(ts.isImportDeclaration).map((s) => ({ from: line(s.getStart(sf, true)), to: line(s.getEnd()) }));
}

/** The identifiers on a hunk's added (`+`) or removed (`-`) lines. */
function words(h: Hunk, sign: "+" | "-"): Set<string> {
  const lines = h.text.split("\n").slice(1).filter((l) => l.startsWith(sign)).map((l) => l.slice(1));
  return new Set(lines.flatMap((l) => l.match(/[A-Za-z_$][\w$]*/g) ?? []));
}

/**
 * The import hunks (inside an import declaration of the new source, not already chosen) the chosen hunks need: one
 * that adds a name (on its `+` lines, not its `-` lines) the chosen hunks' added lines use, or drops one their removed
 * lines used. The staged file's typecheck still decides.
 */
export function importHunksFor(source: string, hunks: readonly Hunk[], chosen: readonly Hunk[], fileName = "x.ts"): Hunk[] {
  const used = new Set(chosen.flatMap((h) => [...words(h, "+")]));
  const unused = new Set(chosen.flatMap((h) => [...words(h, "-")]));
  return hunksIn(hunks, importSpans(source, fileName))
    .map((x) => x.hunk)
    .filter((h) => !chosen.includes(h))
    .filter((h) => {
      const [plus, minus] = [words(h, "+"), words(h, "-")];
      return [...plus].some((w) => !minus.has(w) && used.has(w)) || [...minus].some((w) => !plus.has(w) && unused.has(w));
    });
}

const git = (args: readonly string[], input?: string) => spawnSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 256 << 20, ...(input !== undefined ? { input } : {}) });

/** One file's staged text under --edits: `create` for a `@@@ new` file (not in the index). */
export interface EditsStage {
  readonly path: string;
  readonly text: string;
  readonly create: boolean;
}

/**
 * commit-hunks --edits (round 68): the staged text of each file the edits files name, the index's text (`readIndex`,
 * undefined: not in the index) with their blocks applied in order, or the reasons it can't be: a block that doesn't
 * apply to the index's text, or one still pending in the working tree (`readWork`; editStatus `pending`: never
 * applied; `neither` is a block a later point's edit superseded, as the import line two points extend). Paths are
 * relative to the repository root.
 */
export function editsStaging(editsTexts: readonly string[], readIndex: (path: string) => string | undefined, readWork: (path: string) => string | undefined): { readonly stages: EditsStage[]; readonly errors: string[] } {
  const files: FileEdits[] = editsTexts.flatMap((t) => parseEdits(t)).map((f) => ({ ...f, path: isAbsolute(f.path) ? relative(ROOT, f.path) : f.path }));
  if (!files.length) return { stages: [], errors: ['the edits files name no file ("@@@ <path>" lines)'] };
  const { texts, errors } = applyEdits(files, readIndex);
  const out = errors.map((e) => `${e} (against the index's text: a block built on another point's uncommitted edit? commit that point first)`);
  for (const s of editStatus(files, readWork)) if (s.status === "pending") out.push(`${s.path}: the block at line ${s.line} is pending in the working tree: not applied there (edit.ts --status)`);
  if (out.length) return { stages: [], errors: out };
  const created = new Set(files.filter((f) => f.create).map((f) => f.path));
  return { stages: [...texts].map(([path, text]) => ({ path, text, create: created.has(path) })), errors: [] };
}

interface Options {
  readonly message: string | undefined;
  readonly dry: boolean;
  readonly typecheck: boolean;
}

/** commit-hunks --edits: stage (and with -F commit) the edits files' blocks alone. */
function editsMain(editsFiles: readonly string[], { message, dry, typecheck }: Options): number {
  const readIndex = (p: string) => {
    const r = git(["show", `:${p}`]);
    return r.status === 0 ? r.stdout : undefined;
  };
  const readWork = (p: string) => (existsSync(join(ROOT, p)) ? readFileSync(join(ROOT, p), "utf8") : undefined);
  const { stages, errors } = editsStaging(
    editsFiles.map((f) => readFileSync(resolve(f), "utf8")),
    readIndex,
    readWork,
  );
  if (errors.length) {
    for (const e of errors) process.stderr.write(`commit-hunks --edits: ${e}\n`);
    process.stderr.write("commit-hunks --edits: nothing staged\n");
    return 1;
  }
  for (const s of stages) process.stdout.write(`commit-hunks --edits: ${s.path}: ${s.create ? "a new file, staged whole" : readIndex(s.path) === s.text ? "no change against the index" : "the blocks' changes"}\n`);
  if (dry) return 0;
  const paths = new Set(stages.map((s) => s.path));
  const others = git(["diff", "--cached", "--name-only"]).stdout.split("\n").filter((f) => f && !paths.has(f));
  if (message && others.length) {
    process.stderr.write(`commit-hunks --edits: other files are staged (${others.length}): -F would commit them too; unstage them first\n`);
    return 1;
  }
  if (typecheck) {
    for (const s of stages.filter((x) => /\.tsx?$/.test(x.path))) {
      const work = readWork(s.path) ?? "";
      const before = new Set(fileErrors(ROOT, s.path, work).map((l) => l.replace(/:\d+:/, ":")));
      const fresh = fileErrors(ROOT, s.path, s.text).filter((l) => !before.has(l.replace(/:\d+:/, ":")));
      if (fresh.length) {
        process.stderr.write(`commit-hunks --edits: the staged ${s.path} has typecheck errors the working file doesn't (an edit of another point it needs?): nothing staged\n${fresh.map((l) => `  ${l}`).join("\n")}\n`);
        return 1;
      }
    }
  }
  for (const s of stages) {
    const entry = /^(\d+) [0-9a-f]+ 0\t/.exec(git(["ls-files", "-s", "--", s.path]).stdout);
    const blob = git(["hash-object", "-w", "--stdin"], s.text);
    const put = blob.status === 0 ? git(["update-index", "--add", "--cacheinfo", `${entry?.[1] ?? "100644"},${blob.stdout.trim()},${s.path}`]) : blob;
    if (put.status !== 0) {
      process.stderr.write(`commit-hunks --edits: staging ${s.path}: ${put.stderr}`);
      return 1;
    }
  }
  process.stdout.write(`commit-hunks --edits: staged ${stages.length} file(s); the other changes stay in the working tree\n`);
  if (!message) return 0;
  const c = git(["commit", "-q", "-F", message]);
  if (c.status !== 0) {
    process.stderr.write(`commit-hunks: git commit: ${c.stderr}`);
    return 1;
  }
  process.stdout.write(`commit-hunks: committed ${git(["rev-parse", "--short", "HEAD"]).stdout.trim()}\n`);
  return 0;
}

const USAGE = `usage: node scripts/commit-hunks.ts <file.ts> --function <name>[,<name>…] [--with-imports] [-F <message file>] [--dry-run] [--no-typecheck]
       node scripts/commit-hunks.ts --edits <edits file>… [-F <message file>] [--dry-run] [--no-typecheck]
`;

/** The command line's words; throws on an option it doesn't know. */
function parsed(argv: string[]) {
  const options = {
    edits: { type: "boolean", default: false },
    function: { type: "string", multiple: true },
    "with-imports": { type: "boolean", default: false },
    message: { type: "string", short: "F" },
    "dry-run": { type: "boolean", default: false },
    "no-typecheck": { type: "boolean", default: false },
  } as const;
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options });
  return { edits: values.edits, names: (values.function ?? []).flatMap((n) => n.split(",")).filter(Boolean), withImports: values["with-imports"], files: positionals, message: values.message, dry: values["dry-run"], typecheck: !values["no-typecheck"] };
}

function main(argv: string[]): number {
  let given: ReturnType<typeof parsed>;
  try {
    given = parsed(argv);
  } catch (e) {
    process.stderr.write(`commit-hunks: ${(e as Error).message}\n${USAGE}`);
    return 2;
  }
  const { edits, names, withImports, files, message, dry, typecheck } = given;
  const [file, ...more] = files;
  if (edits && file && !names.length && !withImports && message !== "") return editsMain(files, given);
  if (edits || !file || more.length || !names.length || message === "") {
    process.stderr.write(USAGE);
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
  const { hunks } = zeroContextHunks(diff.stdout);
  const inside = hunksIn(hunks, [...spans.values()]);
  const imports = withImports ? importHunksFor(source, hunks, inside.map((c) => c.hunk), rel) : [];
  const chosen = [...inside, ...imports.map((hunk) => ({ hunk, straddles: false, import: true }))];
  process.stdout.write(`commit-hunks: ${rel}: ${inside.length} of ${hunks.length} hunk(s) inside ${names.map((n) => `${n} (lines ${spans.get(n)?.from}–${spans.get(n)?.to})`).join(", ")}${imports.length ? `, and ${imports.length} import hunk(s) they need` : ""}\n`);
  for (const c of chosen) process.stdout.write(`  ${c.hunk.header}${c.straddles ? "  (straddles the edge: taken whole)" : ""}${"import" in c ? "  (an import they need: --with-imports)" : ""}\n`);
  if (!chosen.length) return 1;
  if (dry) return 0;
  const others = git(["diff", "--cached", "--name-only"]).stdout.split("\n").filter(Boolean);
  if (message && others.some((f) => f !== rel)) {
    process.stderr.write(`commit-hunks: other files are staged (${others.filter((f) => f !== rel).length}): -F would commit them too; unstage them first\n`);
    return 1;
  }
  const entry = /^(\d+) [0-9a-f]+ 0\t/.exec(git(["ls-files", "-s", "--", rel]).stdout);
  const index = git(["show", `:${rel}`]);
  if (!entry || index.status !== 0) {
    process.stderr.write(`commit-hunks: ${rel} isn't in the index (a new file: git add it whole)\n`);
    return 1;
  }
  let staged: string;
  try {
    if (applyHunks(index.stdout, hunks) !== source) {
      process.stderr.write(`commit-hunks: the diff's hunks applied to the index's ${rel} don't give the working file: nothing staged\n`);
      return 1;
    }
    staged = applyHunks(index.stdout, chosen.map((c) => c.hunk));
  } catch (e) {
    process.stderr.write(`${(e as Error).message}: nothing staged\n`);
    return 1;
  }
  if (typecheck) {
    const before = new Set(fileErrors(ROOT, rel, source).map((l) => l.replace(/:\d+:/, ":")));
    const fresh = fileErrors(ROOT, rel, staged).filter((l) => !before.has(l.replace(/:\d+:/, ":")));
    if (fresh.length) {
      process.stderr.write(`commit-hunks: the staged ${rel} has typecheck errors the working file doesn't (a hunk it needs left out?${withImports ? "" : " an import: --with-imports"}): nothing staged\n${fresh.map((l) => `  ${l}`).join("\n")}\n`);
      return 1;
    }
  }
  const blob = git(["hash-object", "-w", "--stdin"], staged);
  const put = blob.status === 0 ? git(["update-index", "--cacheinfo", `${entry[1]},${blob.stdout.trim()},${rel}`]) : blob;
  if (put.status !== 0) {
    process.stderr.write(`commit-hunks: staging: ${put.stderr}`);
    return 1;
  }
  process.stdout.write(`commit-hunks: staged${typecheck ? " (typechecks)" : ""}; the rest of ${rel} stays in the working tree\n`);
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
