// Whether a measure variant's change reaches only the totals' rules (round 62, the backlog-after-round-60 point 2 and
// the round-60-measure-records report point 1): which of the replay's landings the totals count (onesided.ts,
// enginecheck.ts's totals, snapshotentry.ts, bias.ts), never the replay, the engine's readings or the check's verdicts.
// Such a variant needs no replay of its own: measure gives its entries from the plain tree's check through the totals
// job (scripts/measure-jobs/totals.ts), one replay per log for every such variant. A variant this refuses is measured
// as before, a full replay of its own tree; measure says why.
//
// The test is static and errs on the side of a full replay:
//   - every code file (packages/, schemas/: the answer cache's code) that differs between the plain tree and the
//     variant tree is TypeScript under packages/{logs,engine,data}/src (a kit, a table or a schema refuses);
//   - in each, the top-level declarations whose text differs (a function, a class, a constant; types and imports don't
//     run) and no top-level statement of another kind;
//   - none of them is reached, by name, from what the totals job takes from the plain tree: composeCheck (the replay,
//     engineHits, checkLog) and every function the worker calls on its own tree's modules (the decisions, gates,
//     holds, view records: scripts/measure-jobs/entry.ts, measured-records.ts, order-meets.ts), but the totals' own
//     (TOTALS_SIDE). A name reaches every top-level declaration of that name anywhere in the packages (a local or a
//     property of the same name counts too: more reach, never less), through import aliases and namespace imports.
//
// Usage: a module (scripts/measure.ts); `node scripts/measure-totals.ts <plain tree> <variant tree>` prints the
// verdict for two checkouts.

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { printHelp } from "./usage.ts";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));

/** The packages' source folders the reach is read over (a variant's change may only be TypeScript in these). */
export const TOTALS_SOURCES = ["packages/logs/src", "packages/engine/src", "packages/data/src"] as const;

/**
 * What the totals job computes with the variant tree's modules (entry.ts answerOfCheck's TotalsSide): a change to
 * these is what a totals variant is, so they are no root of the plain tree's reach.
 */
export const TOTALS_SIDE: ReadonlySet<string> = new Set(["entryOfCheck", "engineReport", "whiffShares", "totalsLeaveOuts", "operatorBias", "snapshotEntry"]);

/** The scripts whose calls on a tree's modules (`logs.<name>`, `engine.<name>`) the totals job makes on the plain tree. */
export const WORKER_CALLERS = ["scripts/measure-jobs/entry.ts", "scripts/measured-records.ts", "scripts/order-meets.ts"] as const;

/** The plain tree's roots: composeCheck and every name the worker callers call on a tree's modules, but TOTALS_SIDE. */
export function workerRoots(texts: readonly string[]): string[] {
  const names = new Set(["composeCheck"]);
  for (const t of texts) for (const m of t.matchAll(/\b(?:logs|engine|dataPkg)\.([A-Za-z_$][\w$]*)/g)) names.add(m[1] as string);
  return [...names].filter((n) => !TOTALS_SIDE.has(n)).sort();
}

/** One top-level declaration of a file: its name, whether it runs (not a type), its text and the names it refers to. */
export interface TopDecl {
  readonly name: string;
  readonly runs: boolean;
  readonly text: string;
  readonly refs: ReadonlySet<string>;
}

/** A file's top level: its declarations, its other statements' texts (imports and exports of names left out), its import aliases (local → imported). */
export interface TopLevel {
  readonly decls: readonly TopDecl[];
  readonly other: readonly string[];
  readonly aliases: ReadonlyMap<string, string>;
}

/** The names a node refers to: identifiers outside type positions, a property's name only on a namespace import. */
function refsOf(node: ts.Node, namespaces: ReadonlySet<string>): Set<string> {
  const out = new Set<string>();
  const visit = (n: ts.Node): void => {
    if (ts.isTypeNode(n) && !ts.isExpressionWithTypeArguments(n)) return;
    if (ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)) return;
    if (ts.isPropertyAccessExpression(n)) {
      visit(n.expression);
      if (ts.isIdentifier(n.expression) && namespaces.has(n.expression.text)) out.add(n.name.text);
      return;
    }
    if (ts.isPropertyAssignment(n)) {
      if (ts.isComputedPropertyName(n.name)) visit(n.name);
      visit(n.initializer);
      return;
    }
    if (ts.isIdentifier(n)) out.add(n.text);
    ts.forEachChild(n, visit);
  };
  visit(node);
  return out;
}

/** A TypeScript file's top level (TopLevel). */
export function topLevel(file: string, text: string): TopLevel {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const aliases = new Map<string, string>();
  const namespaces = new Set<string>();
  for (const s of sf.statements) {
    if (!ts.isImportDeclaration(s) || !s.importClause) continue;
    const b = s.importClause.namedBindings;
    if (b && ts.isNamespaceImport(b)) namespaces.add(b.name.text);
    if (b && ts.isNamedImports(b)) for (const e of b.elements) if (e.propertyName) aliases.set(e.name.text, e.propertyName.text);
  }
  const decls: TopDecl[] = [];
  const other: string[] = [];
  const take = (name: string, runs: boolean, node: ts.Node) => decls.push({ name, runs, text: node.getText(sf), refs: runs ? refsOf(node, namespaces) : new Set() });
  for (const s of sf.statements) {
    if (ts.isImportDeclaration(s)) continue;
    if (ts.isExportDeclaration(s)) {
      // `export { a as b }`: b names a.
      if (s.exportClause && ts.isNamedExports(s.exportClause) && !s.moduleSpecifier) for (const e of s.exportClause.elements) if (e.propertyName) aliases.set(e.name.text, e.propertyName.text);
      continue;
    }
    if (ts.isInterfaceDeclaration(s) || ts.isTypeAliasDeclaration(s)) take(s.name.text, false, s);
    else if ((ts.isFunctionDeclaration(s) || ts.isClassDeclaration(s) || ts.isEnumDeclaration(s)) && s.name) take(s.name.text, !(ts.isFunctionDeclaration(s) && !s.body), s);
    else if (ts.isVariableStatement(s)) {
      const names = s.declarationList.declarations.flatMap((d) => (ts.isIdentifier(d.name) ? [d.name.text] : bindingNames(d.name)));
      for (const n of names) take(n, true, s);
    } else if (ts.isModuleDeclaration(s)) take(s.name.getText(sf), true, s);
    else other.push(s.getText(sf));
  }
  return { decls, other, aliases };
}

/** The names a destructuring binds. */
function bindingNames(p: ts.BindingName): string[] {
  if (ts.isIdentifier(p)) return [p.text];
  return p.elements.flatMap((e) => (ts.isOmittedExpression(e) ? [] : bindingNames(e.name)));
}

/** Every .ts file under a folder (relative paths, sorted), node_modules and dot entries left out. */
function tsFiles(dir: string, rel = ""): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    if (e.name === "node_modules" || e.name.startsWith(".")) continue;
    const p = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...tsFiles(join(dir, e.name), p));
    else if (e.isFile() && e.name.endsWith(".ts")) out.push(p);
  }
  return out;
}

/** Every file under a folder (relative paths), node_modules and dot entries left out. */
function allFiles(dir: string, rel = ""): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name.startsWith(".")) continue;
    const p = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...allFiles(join(dir, e.name), p));
    else if (e.isFile()) out.push(p);
  }
  return out;
}

const hashOf = (file: string) => createHash("sha1").update(readFileSync(file)).digest("hex");

/** The code files (packages/, schemas/, as the answer cache keys them) whose content differs between two checkouts, sorted. */
export function codeDifferences(a: string, b: string): string[] {
  const files = new Set<string>();
  for (const dir of ["packages", "schemas"]) for (const t of [a, b]) for (const f of allFiles(join(t, dir))) files.add(`${dir}/${f}`);
  return [...files].filter((f) => !(existsSync(join(a, f)) && existsSync(join(b, f)) && hashOf(join(a, f)) === hashOf(join(b, f)))).sort();
}

/** The names of the top-level declarations that run and differ between two versions of a file, or a problem. */
export function changedDecls(file: string, before: string, after: string): { readonly names: readonly string[] } | { readonly problem: string } {
  const [x, y] = [topLevel(file, before), topLevel(file, after)];
  if (JSON.stringify(x.other) !== JSON.stringify(y.other)) return { problem: `${file}: a top-level statement other than a declaration or an import changed` };
  const texts = (t: TopLevel) => {
    const m = new Map<string, string>();
    for (const d of t.decls) if (d.runs) m.set(d.name, `${m.get(d.name) ?? ""}\0${d.text}`);
    return m;
  };
  const [tx, ty] = [texts(x), texts(y)];
  return { names: [...new Set([...tx.keys(), ...ty.keys()])].filter((n) => tx.get(n) !== ty.get(n)).sort() };
}

/**
 * The top-level declaration names reached from `roots` over a tree's sources (TOTALS_SOURCES), by name: a name reaches
 * every declaration of that name and the names it refers to, through import and export aliases.
 */
export function reachedNames(files: readonly { readonly file: string; readonly text: string }[], roots: readonly string[]): Set<string> {
  const refs = new Map<string, Set<string>>();
  const aliases = new Map<string, Set<string>>();
  for (const { file, text } of files) {
    const t = topLevel(file, text);
    for (const d of t.decls) {
      if (!d.runs) continue;
      const s = refs.get(d.name) ?? new Set<string>();
      for (const r of d.refs) s.add(r);
      refs.set(d.name, s);
    }
    for (const [local, imported] of t.aliases) aliases.set(local, (aliases.get(local) ?? new Set()).add(imported));
  }
  const seen = new Set<string>();
  const queue = [...roots];
  while (queue.length) {
    const n = queue.pop() as string;
    if (seen.has(n)) continue;
    seen.add(n);
    for (const r of refs.get(n) ?? []) if (!seen.has(r)) queue.push(r);
    for (const a of aliases.get(n) ?? []) if (!seen.has(a)) queue.push(a);
  }
  return seen;
}

/** A tree's sources over TOTALS_SOURCES, as reachedNames reads them. */
export function treeSources(tree: string): { file: string; text: string }[] {
  return TOTALS_SOURCES.flatMap((dir) => tsFiles(join(tree, dir)).map((f) => ({ file: `${dir}/${f}`, text: readFileSync(join(tree, dir, f), "utf8") })));
}

/** The verdict on a variant: totals-only (its changed names), or why it isn't. */
export type TotalsVerdict = { readonly ok: true; readonly changed: readonly string[] } | { readonly ok: false; readonly why: string };

/**
 * Whether the variant tree differs from the plain tree in the totals' rules alone (the header's test). `callers`: the
 * worker callers' texts (WORKER_CALLERS, the measuring checkout's).
 */
export function totalsOnly(plain: string, variant: string, callers: readonly string[] = WORKER_CALLERS.map((f) => readFileSync(join(ROOT, f), "utf8"))): TotalsVerdict {
  const files = codeDifferences(plain, variant);
  if (!files.length) return { ok: false, why: "it changes no code file (packages/, schemas/)" };
  const outside = files.filter((f) => !(f.endsWith(".ts") && TOTALS_SOURCES.some((d) => f.startsWith(`${d}/`))));
  if (outside.length) return { ok: false, why: `it changes ${outside.slice(0, 3).join(", ")}${outside.length > 3 ? ` and ${outside.length - 3} more` : ""}, not the packages' TypeScript` };
  const changed: string[] = [];
  for (const f of files) {
    const read = (t: string) => (existsSync(join(t, f)) ? readFileSync(join(t, f), "utf8") : "");
    const c = changedDecls(f, read(plain), read(variant));
    if ("problem" in c) return { ok: false, why: c.problem };
    changed.push(...c.names.map((n) => `${f.split("/").pop()}:${n}`));
  }
  if (!changed.length) return { ok: false, why: "it changes no declaration that runs (types, imports or comments outside one only)" };
  const reached = reachedNames(treeSources(plain), workerRoots(callers));
  const replayed = changed.filter((c) => reached.has(c.slice(c.indexOf(":") + 1)));
  if (replayed.length) return { ok: false, why: `the replay or the check reaches ${replayed.slice(0, 4).join(", ")}${replayed.length > 4 ? ` and ${replayed.length - 4} more` : ""} (by name, from composeCheck or the worker's own calls)` };
  return { ok: true, changed };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  if (printHelp(argv, import.meta.url)) process.exit(0);
  const [plain, variant] = argv;
  if (!plain || !variant) throw new Error("usage: node scripts/measure-totals.ts <plain tree> <variant tree>");
  const v = totalsOnly(resolve(plain), resolve(variant));
  process.stdout.write(v.ok ? `totals-only: ${v.changed.join(", ")}\n` : `not totals-only: ${v.why}\n`);
}
