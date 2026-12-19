// Splits a TypeScript module by top-level statement into several (a move only; round 14's own report point 1: the
// buffreplay.ts split took about forty minutes of scratch tooling, the move itself one run). Each new file gets the
// original's import declarations (a statement among them stays a body statement; a file that would declare a name more
// often than the original is refused: round 66), imports of the sibling names it references (types as `import type`), and its statements in
// their original order; a name another file reads gets `export`. The original keeps the rest and imports what it reads
// from the new files. Then every importer of the original in packages/, scripts/ and tests/ imports each name from
// where it went (an `export * from` of the original in an index gains one of each new file), unused imports are pruned
// (imports only: scripts/prune-unused.ts), the files' statements are checked against the original's by AST (the same
// multiset, `export` aside), and the prose citations "<file>.ts <name>" of a moved name in the docs (history aside) and
// the sources follow it (scripts/check-links.ts staleCitations checks the rest).
//
// Usage: node scripts/split-module.ts <file.ts> --to <new.ts>=<name>,<name>… [--to …] [--copy <name>,…] [--allow-cycle] [--reexport] [--dry-run] [--dirty]
//   --to: the new file relative to the source's folder (`registry-checks.ts` for a scripts/ source, `../timeline/x.ts`
//   for another folder); a path from the repository's root that starts with the source's folder is read so, and said
//   (toTarget; round 68, the round-66-tests-reach report point 4).
//   --dirty: write even where a file the split rewrites (the source, an importer it rewrites, docs/lead-families.json)
//   differs from HEAD; without it the split is refused naming those paths, so a move stays its own commit and a failed
//   check is undone with a plain checkout (round 42, the backlog-after-round-40 point 4).
//   --copy: helpers the moved code reads that stay in the original and are copied into each new file that reads them
//   (with what they read in turn), instead of exported from the original (round 33, round 32's own report point 2:
//   moving the lane pairs out of views.ts exported three one-line helpers and made the two files import each other).
//   --allow-cycle: write a split whose files import each other; without it such a split is refused (the dry run says
//   which names make the cycle: --copy them, or move them to one side).
//   --reexport: leave every importer as it is; the original re-exports the moved names it exported (`export { … }
//   from "./<new.ts>"`), so a move beside another agent's files edits none of them (round 24, the placement-paths
//   report point 3: moving ultimateEventRead rewrote views.ts, the parallel agent's); the lead drops the re-export after
//   the merge (a plain split of the same names then rewrites the importers). The importers' prose citations stay too.
//   --via <barrel.ts>: the original, and its importers in its own folder, read the moved names through that barrel,
//   which gains `export { … } from` lines for them (round 58, the round-56-engine-records report point 1: planning
//   reads the timeline only through ../core.ts, so a move of search.ts's key rules to timeline/statekey.ts takes
//   `--via packages/engine/src/core.ts`); not with --reexport.
//   <new.ts> is a .ts path relative to <file.ts>'s folder: a file name beside it, or another folder's file
//   (`../timeline/statekey.ts`, round 58), whose import specifiers, the original's import block among them, are
//   written from its own folder; such a file falls into its folder's default family, and every new file is `git add
//   -N`ed so git-based tools (lead-files, test-inputs) see it before the commit. Each name a top-level declaration of it (a function, const, type,
//   interface, class or enum). --dry-run prints the plan (each file's names, the references across files, the exports
//   added, the importers rewritten) and writes nothing. Give each new file its header comment afterwards (a
//   placeholder line says where), then `npx tsc --noEmit`, `npm run lint:changed` and `npm run measure -- --base HEAD`
//   (CLAUDE.md "Code layout": a split is a move, checked by a measure that moves no log). It ends with the test files
//   that quote the source's path and the command that runs them (round 72, the round-71-measure-queue report point 1:
//   tests/lead-files.test.ts pinned "scripts/measure.ts" and failed only at premerge); lint:changed runs them too.
//   A source that awaits at its top level while a new file imports it back gets a warning (round 72, the
//   round-71-measure-queue report point 2: measure.ts's entry hung on a dynamic import of the file split from it).

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, posix, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { pruneUnused } from "./prune-unused.ts";
import { FAMILIES_FILE, FAMILY_DIRS, withFamilyMembers } from "./lead-files.ts";
import { pathPinningTests } from "./test-inputs.ts";
import { printHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** A top-level statement's declared names (a variable statement may declare several). */
function namesOf(s: ts.Statement): string[] {
  if (ts.isVariableStatement(s)) return s.declarationList.declarations.flatMap((d) => (ts.isIdentifier(d.name) ? [d.name.text] : []));
  const n = (s as { name?: ts.Node }).name;
  return n && ts.isIdentifier(n) ? [n.text] : [];
}

const exported = (s: ts.Statement) => ts.canHaveModifiers(s) && (ts.getModifiers(s) ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
const typeOnly = (s: ts.Statement) => ts.isInterfaceDeclaration(s) || ts.isTypeAliasDeclaration(s);

/**
 * The re-export lines `--reexport` appends to the original: per new file, the moved names the original exported
 * (`export type { … }` for types), in the targets' order. Empty where none was exported.
 */
export function reexportLines(sourceName: string, source: string, targets: Readonly<Record<string, readonly string[]>>, isType: ReadonlyMap<string, boolean>): string[] {
  const sf = ts.createSourceFile(sourceName, source, ts.ScriptTarget.Latest, true);
  const wasExported = new Set(sf.statements.filter((s) => !ts.isImportDeclaration(s) && exported(s)).flatMap(namesOf));
  return Object.entries(targets).flatMap(([f, names]) => {
    const out = names.filter((n) => wasExported.has(n));
    const [types, values] = [out.filter((n) => isType.get(n)), out.filter((n) => !isType.get(n))];
    const spec = specBetween(sourceName, f);
    return [...(values.length ? [`export { ${values.join(", ")} } from "${spec}";`] : []), ...(types.length ? [`export type { ${types.join(", ")} } from "${spec}";`] : [])];
  });
}

/** A relative specifier `spec` written in `fromDir`, as written in `toDir` (unchanged when not relative). */
export function respecified(spec: string, fromDir: string, toDir: string): string {
  if (!spec.startsWith("./") && !spec.startsWith("../")) return spec;
  const r = relative(toDir, resolve(fromDir, spec)).replace(/\\/g, "/");
  return r.startsWith(".") ? r : `./${r}`;
}

/**
 * A text's relative path literals rewritten from `fromDir` to `toDir`: import and export specifiers, `import("…")`,
 * `vi.mock("…")` / `vi.importActual("…")` and the first argument of `new URL("…", import.meta.url)`.
 */
export function rewritePaths(name: string, text: string, fromDir: string, toDir: string): string {
  if (resolve(fromDir) === resolve(toDir)) return text;
  const sf = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true);
  const edits: { start: number; end: number; text: string }[] = [];
  const lit = (n: ts.Node | undefined) => {
    if (!n || !(ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n))) return;
    const to = respecified(n.text, fromDir, toDir);
    if (to === n.text) return;
    const quote = text[n.getStart()] as string;
    edits.push({ start: n.getStart(), end: n.getEnd(), text: `${quote}${to}${quote}` });
  };
  const isMetaUrl = (n: ts.Node | undefined) => !!n && ts.isPropertyAccessExpression(n) && n.name.text === "url" && ts.isMetaProperty(n.expression);
  const visit = (n: ts.Node) => {
    if ((ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) && n.moduleSpecifier) lit(n.moduleSpecifier);
    else if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword) lit(n.arguments[0]);
    else if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && ts.isIdentifier(n.expression.expression) && n.expression.expression.text === "vi" && ["mock", "doMock", "importActual", "unmock"].includes(n.expression.name.text)) lit(n.arguments[0]);
    else if (ts.isNewExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === "URL" && isMetaUrl(n.arguments?.[1])) lit(n.arguments?.[0]);
    else if (ts.isImportTypeNode(n) && ts.isLiteralTypeNode(n.argument)) lit(n.argument.literal);
    ts.forEachChild(n, visit);
  };
  visit(sf);
  let out = text;
  for (const e of edits.sort((a, b) => b.start - a.start)) out = out.slice(0, e.start) + e.text + out.slice(e.end);
  return out;
}

/**
 * The import specifier from file `from` to file `to`, both paths relative to the source's folder (a new file may be in
 * another folder: `../timeline/statekey.ts`, round 58). `base`: the source's folder, absolute (a path back into it
 * names it).
 */
export function specBetween(from: string, to: string, base = VIRTUAL_DIR): string {
  const b = base.replace(/\\/g, "/");
  const r = posix.relative(posix.dirname(posix.join(b, from)), posix.join(b, to));
  return r.startsWith(".") ? r : `./${r}`;
}

/** The source's folder where a split isn't told it: deep enough for `../` paths, named nowhere a path stays inside. */
const VIRTUAL_DIR = "/__split__/1/2/3/4/5/source";

/** The plan of a split (splitPlan): per file, its statements' texts, the names it imports from its siblings, the exports added. */
export interface SplitPlan {
  readonly files: ReadonlyMap<string, { readonly names: readonly string[]; readonly imports: ReadonlyMap<string, readonly string[]> }>;
  readonly exportsAdded: readonly string[];
  readonly texts: ReadonlyMap<string, string>;
  /** Name → file it is declared in after the split; whether it is a type only. */
  readonly home: ReadonlyMap<string, string>;
  readonly isType: ReadonlyMap<string, boolean>;
  /** Per new file, the --copy names copied into it (they stay in the original too). */
  readonly copied: ReadonlyMap<string, readonly string[]>;
  /** Each pair of files that import each other, as "a.ts and b.ts import each other (names / names)". */
  readonly cycles: readonly string[];
  /** --copy names nothing left in the original reads: moved in effect (lint would call them unused there). */
  readonly unusedInSource: readonly string[];
  /** With `via`: the moved names the source reads, per new file, which the barrel re-exports (viaLines). */
  readonly viaExports: readonly { readonly file: string; readonly names: readonly string[] }[];
}

/** Whether a declaration is one of the module's top-level names (a statement's own, a top-level variable's binding too). */
function topLevel(d: ts.Node): boolean {
  let x: ts.Node = d;
  while (ts.isBindingElement(x) || ts.isObjectBindingPattern(x) || ts.isArrayBindingPattern(x)) x = x.parent;
  if (ts.isVariableDeclaration(x)) x = x.parent.parent;
  return x.parent !== undefined && ts.isSourceFile(x.parent);
}

/**
 * Whether an identifier of the parsed file `sf` (parent nodes set) resolves to a declaration inside a statement (a
 * parameter, a local variable, an inner function) rather than to the module's top-level one of that name: a
 * TypeScript checker over the file alone (no import resolved, no lib), about a second on a 1,200-line module. An
 * identifier the checker resolves to nothing (a global, an import's name) is no shadow. Round 70 (the
 * round-68-measure-lock report point 3).
 */
export function localShadows(sf: ts.SourceFile): (n: ts.Identifier) => boolean {
  const options: ts.CompilerOptions = { noResolve: true, noLib: true, types: [], target: ts.ScriptTarget.Latest, module: ts.ModuleKind.ESNext, noEmit: true };
  const host = ts.createCompilerHost(options);
  host.getSourceFile = (f) => (f === sf.fileName ? sf : undefined);
  host.fileExists = (f) => f === sf.fileName;
  host.readFile = (f) => (f === sf.fileName ? sf.text : undefined);
  const checker = ts.createProgram([sf.fileName], options, host).getTypeChecker();
  return (n) => {
    const p = n.parent;
    const sym = ts.isShorthandPropertyAssignment(p) && p.name === n ? checker.getShorthandAssignmentValueSymbol(p) : ts.isExportSpecifier(p) ? checker.getExportSpecifierLocalTargetSymbol(p) : checker.getSymbolAtLocation(n);
    return !!sym?.declarations?.length && !sym.declarations.some(topLevel);
  };
}

/**
 * The split of `source` (its text, its file name) into `targets` (new file name → names): every new file's text and
 * the original's, as the file comment says. Throws on a name the source doesn't declare at its top level. `copies`:
 * names that stay in the original and are copied into each new file that reads them (transitively), not exported.
 */
export function splitPlan(sourceName: string, source: string, targets: Readonly<Record<string, readonly string[]>>, copies: readonly string[] = [], opts: { readonly via?: string; readonly dir?: string } = {}): SplitPlan {
  const base = (opts.dir ?? VIRTUAL_DIR).replace(/\\/g, "/");
  const sf = ts.createSourceFile(sourceName, source, ts.ScriptTarget.Latest, true);
  const imports = sf.statements.filter(ts.isImportDeclaration);
  const stmts = sf.statements.filter((s) => !ts.isImportDeclaration(s));
  // The import declarations alone: a statement between two of them (measure.ts's `type DecisionCounts` among its
  // imports) is a statement of the body, never copied with the block into every new file (round 66, the
  // round-64-measure-identity report point 6: the split declared it twice in the original and once in the new file).
  const importText = imports.map((d, i) => source.slice(i === 0 ? d.getStart() : d.getFullStart(), d.getEnd())).join("");
  const head = imports.length ? source.slice(0, (imports[0] as ts.Statement).getStart()).trimEnd() : "";
  const wanted = new Map<string, string>();
  for (const [f, ns] of Object.entries(targets)) for (const n of ns) wanted.set(n, f);
  const home = new Map<string, string>();
  const isType = new Map<string, boolean>();
  for (const s of stmts) for (const n of namesOf(s)) {
    home.set(n, wanted.get(n) ?? sourceName);
    isType.set(n, typeOnly(s));
  }
  for (const n of wanted.keys()) if (!home.has(n)) throw new Error(`split-module: ${sourceName} declares no top-level ${n}`);
  const copy = new Set(copies);
  for (const n of copy) {
    if (!home.has(n)) throw new Error(`split-module: ${sourceName} declares no top-level ${n} (--copy)`);
    if (wanted.has(n)) throw new Error(`split-module: ${n} is both moved (--to) and copied (--copy)`);
  }
  // A variable statement's names must go together.
  for (const s of stmts) {
    const files = new Set(namesOf(s).map((n) => home.get(n)));
    if (files.size > 1) throw new Error(`split-module: ${namesOf(s).join(", ")} are one statement: name them all for one file`);
  }
  const fileOfStmt = (s: ts.Statement) => home.get(namesOf(s)[0] ?? "") ?? sourceName;
  const shadowed = localShadows(sf);
  const refs = new Map<ts.Statement, Set<string>>();
  for (const s of stmts) {
    const own = new Set(namesOf(s));
    const r = new Set<string>();
    const visit = (n: ts.Node) => {
      if (ts.isIdentifier(n) && home.has(n.text) && !own.has(n.text)) {
        // Not a property name (x.name, { name: … }): those aren't references to the declaration.
        const p = n.parent;
        const isProp = (ts.isPropertyAccessExpression(p) && p.name === n) || (ts.isPropertyAssignment(p) && p.name === n) || (ts.isPropertySignature(p) && p.name === n) || (ts.isPropertyDeclaration(p) && p.name === n) || (ts.isMethodDeclaration(p) && p.name === n);
        // Nor a local of the same name (a parameter, a variable, an inner function: round 70, the round-68-measure-lock
        // report point 3, jobLabel's own `const main` read as testlock.ts's top-level main, a cycle refused).
        if (!isProp && !shadowed(n)) r.add(n.text);
      }
      ts.forEachChild(n, visit);
    };
    ts.forEachChild(s, visit);
    refs.set(s, r);
  }
  // The copies each new file takes: the copied names its statements read, and those the copies read in turn.
  const stmtOf = new Map(stmts.flatMap((s) => namesOf(s).map((n) => [n, s] as const)));
  const copyInto = new Map<string, Set<string>>();
  for (const f of Object.keys(targets)) {
    const take = new Set<string>();
    const todo = stmts.filter((s) => fileOfStmt(s) === f).flatMap((s) => [...(refs.get(s) ?? [])]);
    for (let x = todo.pop(); x !== undefined; x = todo.pop()) {
      if (!copy.has(x) || take.has(x)) continue;
      take.add(x);
      todo.push(...(refs.get(stmtOf.get(x) as ts.Statement) ?? []));
    }
    copyInto.set(f, take);
  }
  const copiedIn = (f: string, x: string) => copyInto.get(f)?.has(x) === true;
  // What each file's statements read from another file (a copy's references count for the file it's copied into).
  const reads = new Map<string, Map<string, Set<string>>>();
  const read = (f: string, x: string) => {
    const g = home.get(x) as string;
    if (g === f || copiedIn(f, x)) return;
    const m = reads.get(f) ?? new Map<string, Set<string>>();
    m.set(g, (m.get(g) ?? new Set()).add(x));
    reads.set(f, m);
  };
  for (const s of stmts) for (const x of refs.get(s) ?? []) read(fileOfStmt(s), x);
  for (const [f, take] of copyInto) for (const c of take) for (const x of refs.get(stmtOf.get(c) as ts.Statement) ?? []) read(f, x);
  const needExport = new Set([...reads.values()].flatMap((m) => [...m.values()].flatMap((set) => [...set])));
  const files = [...Object.keys(targets), sourceName];
  const body = new Map(files.map((f) => [f, [] as string[]]));
  const sibling = new Map(files.map((f) => [f, new Map<string, Set<string>>()]));
  const exportsAdded: string[] = [];
  for (const s of stmts) {
    const f = fileOfStmt(s);
    let piece = source.slice(s.getFullStart(), s.getEnd());
    if (!exported(s) && namesOf(s).some((n) => needExport.has(n))) {
      const at = s.getStart() - s.getFullStart();
      piece = `${piece.slice(0, at)}export ${piece.slice(at)}`;
      exportsAdded.push(...namesOf(s));
    }
    body.get(f)?.push(piece);
    // A copied statement, unexported (the original keeps what it exported), into each new file that takes it, in the
    // original's order.
    const copyText = () => {
      const at = s.getStart() - s.getFullStart();
      const text = source.slice(s.getFullStart(), s.getEnd());
      return text.slice(at).startsWith("export ") ? `${text.slice(0, at)}${text.slice(at + 7)}` : text;
    };
    for (const [g, take] of copyInto) if (namesOf(s).some((n) => take.has(n))) body.get(g)?.push(copyText());
  }
  for (const [f, m] of reads) for (const [g, set] of m) {
    const into = sibling.get(f) as Map<string, Set<string>>;
    into.set(g, new Set([...(into.get(g) ?? []), ...set]));
  }
  // `via` (round 58): the source reads the names it moved through a barrel (planning reads the timeline only through
  // ../core.ts), which re-exports them (viaExports).
  const importFrom = (f: string, g: string) => (opts.via && f === sourceName && g !== sourceName ? opts.via : g);
  const importLines = (f: string) => {
    const bySpec = new Map<string, Set<string>>();
    for (const [g, set] of sibling.get(f) as Map<string, Set<string>>) {
      const to = importFrom(f, g);
      bySpec.set(to, new Set([...(bySpec.get(to) ?? []), ...set]));
    }
    return [...bySpec].sort((a, b) => a[0].localeCompare(b[0])).map(([g, set]) => {
      const ns = [...set].sort();
      const spec = specBetween(f, g, base);
      return ns.every((n) => isType.get(n)) ? `import type { ${ns.join(", ")} } from "${spec}";` : `import { ${ns.map((n) => (isType.get(n) ? `type ${n}` : n)).join(", ")} } from "${spec}";`;
    });
  };
  const texts = new Map<string, string>();
  for (const f of files) {
    const own = importLines(f);
    const top = f === sourceName ? head : `// ${basename(f)}: split from ${specBetween(f, sourceName, base).replace(/^\.\//, "")} (split-module.ts). Say here what the module holds.`;
    // The original's imports, their relative paths rewritten for a new file in another folder.
    const imported = f === sourceName ? importText : rewritePaths(f, importText, base, posix.dirname(posix.join(base, f)));
    const block = [imported, ...own].filter(Boolean).join("\n");
    texts.set(f, `${top ? `${top}\n\n` : ""}${block ? `${block}\n\n` : ""}${(body.get(f) as string[]).join("").replace(/^\n+/, "")}\n`);
  }
  // No file may declare a name more often than the original did (overloads and a value beside its type are counted
  // in both): the move would no longer typecheck (round 66, the round-64-measure-identity report point 6).
  const declCount = (name: string, text: string) => {
    const counts = new Map<string, number>();
    for (const s of ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true).statements) if (!ts.isImportDeclaration(s)) for (const n of namesOf(s)) counts.set(n, (counts.get(n) ?? 0) + 1);
    return counts;
  };
  const inSource = declCount(sourceName, source);
  for (const [f, t] of texts) for (const [n, k] of declCount(f, t)) if (k > (inSource.get(n) ?? 0)) throw new Error(`split-module: ${f} would declare ${n} ${k} times (the original ${inSource.get(n) ?? 0}): a statement among the imports? Move it below them first, or name it in --copy`);
  const planFiles = new Map(files.map((f) => [f, { names: [...home].filter(([, g]) => g === f).map(([n]) => n), imports: new Map([...(sibling.get(f) as Map<string, Set<string>>)].map(([g, s]) => [g, [...s].sort()])) }]));
  const cycles: string[] = [];
  for (const [f, p] of planFiles) for (const g of p.imports.keys()) if (f < g && planFiles.get(g)?.imports.has(f)) cycles.push(`${f} and ${g} import each other (${p.imports.get(g)?.join(", ")} / ${planFiles.get(g)?.imports.get(f)?.join(", ")})`);
  const copied = new Map([...copyInto].filter(([, s]) => s.size).map(([f, s]) => [f, [...s].sort()]));
  const readInSource = new Set(stmts.filter((s) => fileOfStmt(s) === sourceName && !namesOf(s).some((n) => copy.has(n))).flatMap((s) => [...(refs.get(s) ?? [])]));
  const unusedInSource = [...copy].filter((n) => !readInSource.has(n) && !stmts.some((s) => namesOf(s).includes(n) && exported(s)));
  // The barrel re-exports what the source reads from a new file and what the original exported (its importers in the
  // source's folder read those through the barrel too: rewriteImporter's `via`).
  const wasExported = new Set(stmts.filter(exported).flatMap(namesOf));
  const viaExports = opts.via
    ? Object.keys(targets).flatMap((g) => {
        const names = [...new Set([...((sibling.get(sourceName) as Map<string, Set<string>>).get(g) ?? []), ...(planFiles.get(g)?.names ?? []).filter((n) => wasExported.has(n))])].sort();
        return names.length ? [{ file: g, names }] : [];
      })
    : [];
  return { files: planFiles, exportsAdded, texts, home, isType, copied, cycles, unusedInSource, viaExports };
}

/**
 * The lines a barrel gains so the source reads moved names through it (`--via`, round 58): per new file, `export { … }
 * from` (types apart) with the specifier from the barrel's folder. `barrel` and the files: paths relative to the
 * source's folder. A named re-export beside an `export *` that reaches the same name is no conflict (the named wins).
 */
export function viaLines(barrel: string, exports: SplitPlan["viaExports"], isType: ReadonlyMap<string, boolean>, barrelText: string): string[] {
  return exports.flatMap(({ file, names }) => {
    const spec = specBetween(barrel, file);
    const missing = names.filter((n) => !new RegExp(`export (type )?\\{[^}]*\\b${n}\\b[^}]*\\} from "${spec.replace(/[.]/g, "\\.")}"`).test(barrelText));
    const [types, values] = [missing.filter((n) => isType.get(n)), missing.filter((n) => !isType.get(n))];
    return [...(values.length ? [`export { ${values.join(", ")} } from "${spec}";`] : []), ...(types.length ? [`export type { ${types.join(", ")} } from "${spec}";`] : [])];
  });
}

/** The top-level statements of some texts, `export` stripped, as a sorted list (the AST check of a move). */
export function statementTexts(texts: Iterable<readonly [string, string]>): string[] {
  const out: string[] = [];
  for (const [name, text] of texts) {
    const sf = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true);
    for (const s of sf.statements) if (!ts.isImportDeclaration(s)) out.push(s.getText().replace(/^export /, ""));
  }
  return out.sort();
}

/**
 * An importer's text with its imports of `from` (a relative specifier naming that file) split by where each name
 * went (`home`), and an `export * from` of it followed by one of each new file; unchanged when it imports none.
 */
export function rewriteImporter(importerPath: string, text: string, sourcePath: string, home: ReadonlyMap<string, string>, newFiles: readonly string[], via?: string): string {
  const sf = ts.createSourceFile(importerPath, text, ts.ScriptTarget.Latest, true);
  const dir = dirname(sourcePath);
  // `via` (an absolute barrel path, round 58): an importer in the source's folder reads the moved names through it.
  const viaKey = via && resolve(dirname(importerPath)) === resolve(dir) ? relative(dir, via).replace(/\\/g, "/") : undefined;
  const spec = (f: string) => {
    const r = relative(dirname(importerPath), join(dir, f)).replace(/\\/g, "/");
    return r.startsWith(".") ? r : `./${r}`;
  };
  const edits: { start: number; end: number; text: string }[] = [];
  for (const d of sf.statements) {
    const isImport = ts.isImportDeclaration(d);
    const isExportFrom = ts.isExportDeclaration(d) && d.moduleSpecifier !== undefined;
    if (!isImport && !isExportFrom) continue;
    const m = (d as ts.ImportDeclaration | ts.ExportDeclaration).moduleSpecifier as ts.StringLiteral;
    if (!m.text.startsWith(".") || resolve(dirname(importerPath), m.text) !== resolve(sourcePath)) continue;
    if (isExportFrom && !(d as ts.ExportDeclaration).exportClause) {
      // export * from the original: one of each new file after it.
      edits.push({ start: d.getEnd(), end: d.getEnd(), text: newFiles.map((f) => `\nexport * from "${spec(f)}";`).join("") });
      continue;
    }
    const elements = isImport ? ((d as ts.ImportDeclaration).importClause?.namedBindings as ts.NamedImports | undefined)?.elements : ((d as ts.ExportDeclaration).exportClause as ts.NamedExports).elements;
    if (!elements) continue;
    const whole = isImport ? (d as ts.ImportDeclaration).importClause?.isTypeOnly === true : (d as ts.ExportDeclaration).isTypeOnly;
    const byFile = new Map<string, string[]>();
    for (const e of elements) {
      const name = (e.propertyName ?? e.name).text;
      const own = home.get(name) ?? basename(sourcePath);
      const g = viaKey && own !== basename(sourcePath) ? viaKey : own;
      byFile.set(g, [...(byFile.get(g) ?? []), `${whole || e.isTypeOnly ? "type " : ""}${e.getText().replace(/^type\s+/, "")}`]);
    }
    if (byFile.size === 1 && byFile.has(basename(sourcePath))) continue;
    const kw = isImport ? "import" : "export";
    const lines = [...byFile].sort((a, b) => a[0].localeCompare(b[0])).map(([g, ns]) => {
      const allTypes = ns.every((n) => n.startsWith("type "));
      return allTypes ? `${kw} type { ${ns.map((n) => n.slice(5)).join(", ")} } from "${spec(g)}";` : `${kw} { ${ns.join(", ")} } from "${spec(g)}";`;
    });
    edits.push({ start: d.getStart(), end: d.getEnd(), text: lines.join("\n") });
  }
  let out = text;
  for (const e of edits.sort((a, b) => b.start - a.start)) out = out.slice(0, e.start) + e.text + out.slice(e.end);
  return out;
}

/** Prose citations "<source>.ts <name>" (the name in backticks too) of a moved name, rewritten to its new file. */
export function rewriteCitations(text: string, sourceFile: string, home: ReadonlyMap<string, string>, repoPaths?: ReadonlyMap<string, string>): string {
  const esc = sourceFile.replace(/[.]/g, "\\.");
  // A citation with folders before the file (`planning/search.ts` and the key rule it cited) names as many of the new file's
  // (`timeline/statekey.ts`), from `repoPaths` (new file → repository path), round 58.
  return text.replace(new RegExp(`((?:[\\w.-]+/)*)\\b${esc} (\`?)([A-Za-z_$][\\w$]*)`, "g"), (whole, dirs: string, tick: string, name: string) => {
    const g = home.get(name);
    if (!g || g === sourceFile) return whole;
    const depth = dirs.split("/").filter(Boolean).length;
    const repo = repoPaths?.get(g);
    const named = depth && repo ? repo.split("/").slice(-1 - depth).join("/") : `${dirs}${basename(g)}`;
    return `${named} ${tick}${name}`;
  });
}

/**
 * The paths among `paths` (relative to `root`) that differ from HEAD: staged, unstaged or untracked (round 42, the
 * backlog-after-round-40 point 4: a move written over another uncommitted move can't be undone by a checkout).
 */
export function dirtyAgainstHead(root: string, paths: readonly string[]): string[] {
  if (!paths.length) return [];
  const r = spawnSync("git", ["status", "--porcelain", "--untracked-files=all", "--", ...paths], { cwd: root, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git status failed: ${r.stderr.trim()}`);
  return r.stdout.split("\n").filter(Boolean).map((l) => l.slice(3).replace(/^.* -> /, "").replace(/^"(.*)"$/, "$1"));
}

/** The refusal text for `dirtyAgainstHead`'s paths, or null when there are none. */
export function dirtyRefusal(tool: string, dirty: readonly string[]): string | null {
  return dirty.length ? `${tool}: refused: ${dirty.join(", ")} differ${dirty.length === 1 ? "s" : ""} from HEAD: commit or check out first, so the move is its own commit and a plain checkout undoes it (--dirty writes anyway)` : null;
}

function trackedFiles(pattern: string): string[] {
  return spawnSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", pattern], { cwd: ROOT, encoding: "utf8" }).stdout.split("\n").filter((f) => f && !/^(data|reference|node_modules|scratch|\.claude|fixtures)\//.test(f) && existsSync(join(ROOT, f)));
}

/**
 * A `--to` path's file relative to the source's folder (round 68, the round-66-tests-reach report point 4: `--to
 * scripts/registry-checks.ts` for a scripts/ source answered only "no folder scripts/scripts"): `to` as it is where its
 * folder exists below the source's; else, where it starts with the source's own folder and names an existing folder
 * from the repository's root, that path made relative to the source's folder, with a note; else an error naming the
 * rule. `exists` takes a repository-relative folder ("" the root).
 */
export function toTarget(source: string, to: string, exists: (dir: string) => boolean): { readonly to: string; readonly note?: string } | { readonly error: string } {
  const srcDir = posix.dirname(source.replace(/\\/g, "/"));
  const below = posix.normalize(posix.join(srcDir, to));
  if (exists(posix.dirname(below) === "." ? "" : posix.dirname(below))) return { to };
  const fromRoot = posix.normalize(to);
  if (srcDir !== "." && fromRoot.startsWith(`${srcDir}/`) && exists(posix.dirname(fromRoot))) {
    const rel = posix.relative(srcDir, fromRoot);
    return { to: rel, note: `split-module: --to ${to} read from the repository root (it names the new file relative to ${srcDir}/: --to ${rel})` };
  }
  return { error: `split-module: no folder ${posix.dirname(below)}: --to names the new file relative to the source's folder (${srcDir}/), in a folder that exists (another folder's file: --to ../<folder>/<file>.ts)` };
}

/** The line of a module's first top-level `await` (outside a function and a class, `for await` too), or undefined. */
export function topLevelAwait(name: string, text: string): number | undefined {
  const sf = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true);
  let at: number | undefined;
  const visit = (n: ts.Node): void => {
    if (at !== undefined || ts.isFunctionLike(n) || ts.isClassLike(n)) return;
    if (ts.isAwaitExpression(n) || (ts.isForOfStatement(n) && n.awaitModifier)) {
      at = sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
      return;
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return at;
}

/**
 * The warning for a split whose new files import the source back while the source awaits at its top level (round 72,
 * the round-71-measure-queue report point 2: measure.ts's entry awaited a dynamic import of the new
 * measure-queue.ts, which imports measure.ts's helpers, and the queued measure stopped with "Detected unsettled
 * top-level await": a cycle through a dynamic import, which the static cycle check can't see, and no test runs an
 * entry). `importers`: the new files that import from the source; `sourceText`: the source as the split leaves it.
 */
export function entryAwaitWarning(sourceName: string, sourceText: string, importers: readonly string[]): string | undefined {
  if (!importers.length) return undefined;
  const line = topLevelAwait(sourceName, sourceText);
  if (line === undefined) return undefined;
  return `warning: ${sourceName} awaits at its top level (line ${line}) and ${importers.join(", ")} import${importers.length === 1 ? "s" : ""} it back: a dynamic import of ${importers.length === 1 ? "it" : "them"} there would wait for ${sourceName} to finish evaluating, and the entry hangs ("Detected unsettled top-level await"); wrap the entry's work in an async main (\`void main(…).then(…)\`, scripts/scratch-template.ts's shape)`;
}

/**
 * The lines naming the test files that quote a split's source path (test-inputs.ts pathPinningTests), with the command
 * that runs them (the logs suite's config for tests/slow/ files); none where no test quotes it.
 */
export function pathPinningLines(source: string, tests: readonly string[]): string[] {
  if (!tests.length) return [];
  const [slow, plain] = [tests.filter((t) => t.startsWith("tests/slow/")), tests.filter((t) => !t.startsWith("tests/slow/"))];
  const cmds = [...(plain.length ? [`npx vitest run ${plain.join(" ")}`] : []), ...(slow.length ? [`npx vitest run --config vitest.logs.config.ts ${slow.join(" ")}`] : [])];
  return [`split-module: ${tests.length} test file(s) quote ${source} as a path (a scan of where a call or a name lives may pin it there, and no import leads to them): ${cmds.join("; ")}`];
}

function main(argv: readonly string[]): number {
  const source = argv[0];
  if (!source || source.startsWith("--")) throw new Error("usage: node scripts/split-module.ts <file.ts> --to <new.ts>=<name>,<name>… [--to …] [--copy <name>,…] [--via <barrel.ts>] [--allow-cycle] [--reexport] [--dry-run]");
  const dry = argv.includes("--dry-run");
  const reexport = argv.includes("--reexport");
  const allowCycle = argv.includes("--allow-cycle");
  const copies = argv.flatMap((a, i) => (a === "--copy" ? (argv[i + 1] ?? "").split(",").filter(Boolean) : []));
  const asGiven: Record<string, string[]> = {};
  for (let i = 1; i < argv.length; i++) {
    if (argv[i] !== "--to") continue;
    const [f, list] = (argv[i + 1] ?? "").split("=");
    if (!f || !list || !f.endsWith(".ts") || f.startsWith("/")) throw new Error(`split-module: --to takes <new.ts>=<name>,… with a .ts path relative to ${source}'s folder (got ${argv[i + 1]})`);
    asGiven[f] = list.split(",").filter(Boolean);
  }
  if (!Object.keys(asGiven).length) throw new Error("split-module: no --to <new.ts>=<names>");
  const sourcePath = resolve(ROOT, source);
  const dir = dirname(sourcePath);
  const sourceFile = basename(sourcePath);
  const targets: Record<string, string[]> = {};
  // A --to path written from the repository's root (round 68): read so, and said; else the error names the rule.
  for (const [f, names] of Object.entries(asGiven)) {
    const t = toTarget(source, f, (d) => existsSync(resolve(ROOT, d)));
    if ("error" in t) throw new Error(t.error);
    targets[t.to] = names;
    if (t.note) process.stdout.write(`${t.note}\n`);
  }
  for (const f of Object.keys(targets)) {
    if (existsSync(join(dir, f))) throw new Error(`split-module: ${join(dir, f)} exists`);
  }
  const viaArg = argv[argv.indexOf("--via") + 1];
  const viaPath = argv.includes("--via") ? resolve(ROOT, viaArg ?? "") : undefined;
  if (viaPath && (!viaArg || !existsSync(viaPath))) throw new Error(`split-module: --via takes an existing barrel file (got ${viaArg})`);
  if (viaPath && reexport) throw new Error("split-module: --via and --reexport don't go together (--reexport changes no importer)");
  const viaRel = viaPath ? relative(dir, viaPath).replace(/\\/g, "/") : undefined;
  const original = readFileSync(sourcePath, "utf8");
  const planned = splitPlan(sourceFile, original, targets, copies, viaRel ? { via: viaRel, dir } : { dir });
  const viaText = viaPath ? readFileSync(viaPath, "utf8") : "";
  const viaAdded = viaRel ? viaLines(viaRel, planned.viaExports, planned.isType, viaText) : [];
  const again = reexport ? reexportLines(sourceFile, original, targets, planned.isType) : [];
  // --reexport: the original's text ends with the re-exports of what it exported (its importers stay as they are).
  const plan: SplitPlan = again.length ? { ...planned, texts: new Map([...planned.texts].map(([f, t]) => [f, f === sourceFile ? `${t.trimEnd()}\n\n// Moved by scripts/split-module.ts --reexport: importers still import these from here (drop after the merge).\n${again.join("\n")}\n` : t])) } : planned;
  const say = (l: string) => process.stdout.write(`${l}\n`);
  if (again.length) say(`re-exported from ${sourceFile}: ${again.join(" ")}`);
  for (const [f, p] of plan.files) say(`${f}: ${p.names.length} name(s)${p.imports.size ? `; imports ${[...p.imports].map(([g, ns]) => `${ns.join(", ")} from ${g}`).join("; ")}` : ""}`);
  say(`exports added: ${plan.exportsAdded.join(", ") || "none"}`);
  if (viaPath) say(`through ${relative(ROOT, viaPath)}: ${viaAdded.join(" ") || "every name re-exported already"}`);
  for (const [f, names] of plan.copied) say(`copied into ${f}: ${names.join(", ")}`);
  if (plan.unusedInSource.length) say(`warning: nothing left in ${sourceFile} reads ${plan.unusedInSource.join(", ")}: name them in --to instead of --copy`);
  const awaitWarning = entryAwaitWarning(sourceFile, plan.texts.get(sourceFile) ?? original, [...plan.files].filter(([f, p]) => f !== sourceFile && p.imports.has(sourceFile)).map(([f]) => f));
  if (awaitWarning) say(awaitWarning);
  // Two files reading each other: a cycle the loader takes (functions), but a top-level read of the other's const
  // wouldn't, and a move meant as one shouldn't leave it: refused unless --allow-cycle.
  for (const c of plan.cycles) say(`${allowCycle || dry ? "warning" : "refused"}: ${c}: --copy the helpers, or move the shared names to one side${allowCycle ? "" : " (--allow-cycle writes it anyway)"}`);
  if (plan.cycles.length && !allowCycle && !dry) return 1;
  // The importers.
  const importers = reexport ? [] : trackedFiles("*.ts").filter((f) => /^(packages|scripts|tests)\//.test(f) && resolve(ROOT, f) !== sourcePath);
  const rewritten = new Map<string, string>();
  for (const f of importers) {
    const p = resolve(ROOT, f);
    const text = readFileSync(p, "utf8");
    const out = rewriteImporter(p, text, sourcePath, plan.home, Object.keys(targets), viaPath);
    if (out !== text) rewritten.set(p, out);
  }
  say(`importers rewritten: ${[...rewritten.keys()].map((p) => relative(ROOT, p)).join(", ") || (reexport ? "none (--reexport)" : "none")}`);
  if (dry) return 0;
  const refusal = argv.includes("--dirty") ? null : dirtyRefusal("split-module", dirtyAgainstHead(ROOT, [relative(ROOT, sourcePath), ...[...rewritten.keys()].map((p) => relative(ROOT, p)), FAMILIES_FILE, ...(viaPath ? [relative(ROOT, viaPath)] : [])]));
  if (refusal) {
    process.stderr.write(`${refusal}\n`);
    return 1;
  }
  const written = [...plan.texts].map(([f, t]) => [join(dir, f), t] as const);
  for (const [p, t] of [...written, ...rewritten]) writeFileSync(p, t);
  // The barrel's re-exports, after its own text (an importer rewrite may have changed it).
  if (viaPath && viaAdded.length) writeFileSync(viaPath, `${readFileSync(viaPath, "utf8").trimEnd()}\n${viaAdded.join("\n")}\n`);
  pruneUnused([...written.map(([p]) => p), ...rewritten.keys()], { importsOnly: true });
  // The new files as intent-to-add, so git-based tools (lead-files, test-inputs) see them before the commit (round 58).
  spawnSync("git", ["add", "-N", "--", ...written.map(([p]) => relative(ROOT, p)).filter((p) => p !== relative(ROOT, sourcePath))], { cwd: ROOT });
  // The AST check: the files hold the original's statements, no more, no fewer.
  // A copy is the original's statement once more per file it's copied into.
  const before = statementTexts([[sourceFile, original]]);
  const declared = (s: string) => namesOf(ts.createSourceFile("x.ts", s, ts.ScriptTarget.Latest, true).statements[0] as ts.Statement);
  const copyTexts = [...plan.copied.values()].flatMap((names) => before.filter((s) => declared(s).some((n) => names.includes(n))));
  const was = [...before, ...copyTexts].sort();
  // The re-exports aren't the original's statements: left out of the check.
  const now = statementTexts(written.map(([p]) => [basename(p), readFileSync(p, "utf8")] as const)).filter((s) => !again.some((x) => x.replace(/^export /, "") === s));
  const missing = was.filter((s, i) => now[i] !== s);
  if (was.length !== now.length || missing.length) {
    say(`split-module: the statements differ from the original's (${was.length} before, ${now.length} after): check the diff`);
    return 1;
  }
  say(`split-module: the ${was.length} top-level statements are the original's (export aside)`);
  // The citations.
  let cited = 0;
  const repoPaths = new Map(Object.keys(targets).map((f) => [f, relative(ROOT, join(dir, f)).replace(/\\/g, "/")]));
  for (const f of [...trackedFiles("*.md").filter((x) => !/^docs\/(journal\/|journal\.md$|friction\/|friction-done\/|for-the-lead\/|tried\/|analysis\/|kit-batches\/)/.test(x)), ...importers, ...written.map(([p]) => relative(ROOT, p))]) {
    const p = resolve(ROOT, f);
    const text = readFileSync(p, "utf8");
    const out = rewriteCitations(text, sourceFile, plan.home, repoPaths);
    if (out === text) continue;
    // CLAUDE.md is the lead's (round 58): its citations become a proposal (check-links --propose).
    if (f === "CLAUDE.md") {
      say("split-module: CLAUDE.md cites a moved name: it is the lead's; `node scripts/check-links.ts --propose <slug>` writes the proposal (docs/for-the-lead/README.md)");
      continue;
    }
    writeFileSync(p, out);
    cited++;
  }
  say(`split-module: citations of moved names rewritten in ${cited} file(s); now npx tsc --noEmit, npm run lint:changed, node scripts/check-links.ts, and a measure --base HEAD that moves no log`);
  // Round 72 (the round-71-measure-queue report point 1): the tests that quote the source's path, which no import leads to.
  const sourceRel = relative(ROOT, sourcePath).replace(/\\/g, "/");
  const pinning = pathPinningTests(trackedFiles("*.test.ts").filter((f) => f.startsWith("tests/")), [sourceRel], (t) => readFileSync(join(ROOT, t), "utf8")).get(sourceRel) ?? [];
  for (const l of pathPinningLines(sourceRel, pinning)) say(l);
  // The families (round 32, the round-33-typhoeus report point 3): the new files join their source's, in
  // docs/lead-families.json since round 36 (the round-35-friction-b report point 2: a split edits no script).
  const leadFilesPath = join(ROOT, FAMILIES_FILE);
  // A new file in another folder falls into that folder's default family (docs/lead-families.json `defaults`).
  const elsewhere = written.map(([p]) => relative(ROOT, p)).filter((p) => dirname(resolve(ROOT, p)) !== dir);
  if (elsewhere.length) say(`split-module: ${elsewhere.join(", ")} in another folder: its folder's default family in ${FAMILIES_FILE}`);
  const news = written.map(([p]) => relative(ROOT, p)).filter((p) => p !== relative(ROOT, sourcePath) && !elsewhere.includes(p));
  if (!news.length) return 0;
  const families = withFamilyMembers(readFileSync(leadFilesPath, "utf8"), relative(ROOT, sourcePath), news);
  if (families !== null) {
    writeFileSync(leadFilesPath, families);
    say(`split-module: ${news.join(", ")} added to the families of ${relative(ROOT, sourcePath)} in ${FAMILIES_FILE}`);
  } else if (FAMILY_DIRS.some((d) => relative(ROOT, dir) === d)) say(`split-module: ${relative(ROOT, sourcePath)} is in no family of ${FAMILIES_FILE}: put ${news.join(", ")} in one (or noFamily with why; tests/lead-files.test.ts checks)`);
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
