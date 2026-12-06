// Moves one zmdlogs view from packages/cli/src/commands/zmdlogs.ts into a module of its own under commands/zmdlogs/
// (round 36, the round-35-tools report point 1 and the backlog-after-round-35 point 1: each round moved a few views by
// hand, the usage block found in a 400-line template literal and each option's other readers by search).
//
// What it does, in one step:
//   - the usage: the view's lines (each `  efsim zmdlogs <view>` block with its continuation lines; several blocks
//     only when adjacent) cut from zmdlogs' usage into the module, `${usageOf("<view>")}` left in their place, so
//     `efsim zmdlogs --help` is byte for byte the same;
//   - the run: the `if (sub === "<view>")` branches of zmdlogs' run (and `sub === "<view>" && …` ones before them,
//     kept as conditions), with the helpers they read from the run (seconds, event, stackSpec) copied, `args.slice(1)`
//     → `args`, `args[n]` → `args[n − 1]`, `args.length !== n` → `n − 1`, `arg` / `op` from `args`, `ctx.data()` →
//     `data()` (the readings' curve: the same data where nothing reads the curve), `sub` → the view's name;
//   - the options: every option the branches read declared in the module as zmdlogs declares it; one that no other
//     branch of zmdlogs.ts and no other module reads leaves zmdlogs' shared options (another view then refuses it,
//     naming its owner);
//   - the imports each side needs (unused ones dropped from zmdlogs.ts), the module listed in zmdlogs/index.ts; its
//     name stays in REPLAYING / NOT_REPLAYING (the lists' order); the module joins zmdlogs.ts' families in
//     docs/lead-families.json (the views).
// A view whose branch is shared with another (`sub === "a" || sub === "b"`) is refused: --split-shared splits such a
// branch into one copy per view first (round 40, the round-36-agent-a report point 2). One with no unconditional
// branch (scales: `… && arg && op`, falling to the run's last refusal) is refused: give it one by hand first. With
// --check (the default unless --dry-run), `efsim zmdlogs --help` before and after are compared and the two files
// typechecked; a difference undoes nothing: `git checkout` the three files.
//
// A move or a split over commands/zmdlogs.ts, commands/zmdlogs/index.ts or docs/lead-families.json with changes of
// their own (differing from HEAD) is refused naming them, --dirty to write anyway (round 42, the backlog-after-round-40
// point 4: a move run before the previous one was committed left both in one tree; splitting them took 15 minutes).
//
// Usage: node scripts/zmdlogs-move.ts <view> [<file stem>] [--dry-run] [--no-check] [--dirty]
//          the stem defaults to the view's name without dashes (fit-build → fitbuild.ts)
//        node scripts/zmdlogs-move.ts --split-shared <view> [--dry-run] [--dirty]   each run statement whose condition starts
//          `sub === "<view>" || sub === "<other>"` becomes one copy per view it names, in its place, each with `sub`
//          its name and the comparisons of it folded (the arms another view's name decides dropped); --help, tsc and
//          eslint checked as a move; then cli-ab each view split and move each
//        node scripts/zmdlogs-move.ts --options <view>   each option the view's branches read, and the other branches
//          and modules that read it (move, declare the same, or leave)
//        node scripts/zmdlogs-move.ts --list   the views still branches of zmdlogs.ts, and which can move as they are

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { FAMILIES_FILE, withFamilyMembers } from "./lead-files.ts";
import { dirtyAgainstHead, dirtyRefusal } from "./split-module.ts";
import { printHelp } from "./usage.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ZMD = join(ROOT, "packages/cli/src/commands/zmdlogs.ts");
const DIR = join(ROOT, "packages/cli/src/commands/zmdlogs");
/** Options zmdlogs.ts reads for every view before a module's run: never moved out of the shared ones. */
const ALWAYS_SHARED = new Set(["assume", "operator", "all", "fixtures-from", "event", "workers", "no-cache"]);

/** The usage literal's lines of a view: its text and where it sits in the literal (offsets in the literal's raw text). */
export function usageCut(raw: string, view: string): { readonly text: string; readonly from: number; readonly to: number } | { readonly problem: string } {
  const lines = raw.split("\n");
  const placeholder = /^(?:\$\{usageOf\("[^"]+"\)\})*/;
  const head = new RegExp(`^  efsim zmdlogs ${view.replace(/[-]/g, "\\-")}(?: |$)`);
  const mine: number[] = [];
  let inBlock = false;
  lines.forEach((line, i) => {
    const prefix = (placeholder.exec(line) as RegExpExecArray)[0];
    const rest = line.slice(prefix.length);
    if (head.test(rest)) {
      inBlock = true;
      mine.push(i);
    } else if (inBlock && !prefix && /^ {3,}\S/.test(rest) && !rest.startsWith("  efsim zmdlogs ")) mine.push(i);
    else inBlock = false;
  });
  if (!mine.length) return { problem: `no usage line \`  efsim zmdlogs ${view}\` in zmdlogs.ts' usage` };
  if (mine.some((n, k) => k > 0 && n !== (mine[k - 1] as number) + 1)) return { problem: `${view}'s usage blocks aren't adjacent: move them together by hand first` };
  const first = mine[0] as number;
  const last = mine[mine.length - 1] as number;
  const before = lines.slice(0, first).reduce((s, l) => s + l.length + 1, 0);
  const prefixLen = (placeholder.exec(lines[first] as string) as RegExpExecArray)[0].length;
  const from = before + prefixLen;
  const to = lines.slice(0, last + 1).reduce((s, l) => s + l.length + 1, 0);
  const text = raw.slice(from, to);
  if (text.includes("${")) return { problem: `${view}'s usage lines hold a \${…} expression: move by hand` };
  return { text, from, to };
}

interface Parsed {
  readonly src: string;
  readonly sf: ts.SourceFile;
  readonly usage: ts.TemplateLiteral;
  readonly options: ts.ObjectLiteralExpression;
  readonly body: ts.Block;
}

function parse(src: string): Parsed {
  const sf = ts.createSourceFile("zmdlogs.ts", src, ts.ScriptTarget.Latest, true);
  let found: Partial<Parsed> = {};
  const visit = (n: ts.Node): void => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === "command" && n.arguments[0] && ts.isObjectLiteralExpression(n.arguments[0])) {
      for (const p of n.arguments[0].properties) {
        if (!ts.isPropertyAssignment(p) || !ts.isIdentifier(p.name)) continue;
        if (p.name.text === "usage" && (ts.isTemplateExpression(p.initializer) || ts.isNoSubstitutionTemplateLiteral(p.initializer))) found = { ...found, usage: p.initializer };
        if (p.name.text === "options" && ts.isCallExpression(p.initializer) && p.initializer.arguments[0] && ts.isObjectLiteralExpression(p.initializer.arguments[0])) found = { ...found, options: p.initializer.arguments[0] };
        if (p.name.text === "run" && ts.isArrowFunction(p.initializer) && ts.isBlock(p.initializer.body)) found = { ...found, body: p.initializer.body };
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  if (!found.usage || !found.options || !found.body) throw new Error("zmdlogs.ts: no command({ usage, options: sharedOptions({…}), run }) found");
  return { src, sf, usage: found.usage, options: found.options, body: found.body } as Parsed;
}

/** Whether an expression is `sub === "<view>"`. */
const isSub = (e: ts.Expression, view: string): boolean => ts.isBinaryExpression(e) && e.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken && ts.isIdentifier(e.left) && e.left.text === "sub" && ts.isStringLiteral(e.right) && e.right.text === view;

/** The run's statements of a view: the conditional ones (`sub === v && c`: c) and the unconditional last, or a problem. */
export function branchesOf(p: Parsed, view: string): { readonly conditional: { readonly stmt: ts.IfStatement; readonly cond: ts.Expression }[]; readonly last: ts.IfStatement; readonly all: readonly ts.Statement[] } | { readonly problem: string } {
  const conditional: { stmt: ts.IfStatement; cond: ts.Expression }[] = [];
  let last: ts.IfStatement | undefined;
  const all: ts.Statement[] = [];
  const mentions = (n: ts.Node): boolean => (ts.isStringLiteral(n) && n.text === view && ts.isBinaryExpression(n.parent) && ts.isIdentifier(n.parent.left) && n.parent.left.text === "sub") || (ts.forEachChild(n, (c) => (mentions(c) ? true : undefined)) ?? false);
  for (const s of p.body.statements) {
    if (!mentions(s)) continue;
    if (last) return { problem: `a statement naming "${view}" after its unconditional branch: move by hand` };
    if (!ts.isIfStatement(s) || s.elseStatement) return { problem: `"${view}" is named outside a plain if (sub === …): move by hand` };
    const c = s.expression;
    if (isSub(c, view)) last = s;
    else if (ts.isBinaryExpression(c) && c.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken && isSub(c.left, view)) conditional.push({ stmt: s, cond: ts.isParenthesizedExpression(c.right) ? c.right.expression : c.right });
    else return { problem: `"${view}" shares a branch with another view (${c.getText().slice(0, 80)}): split it by hand first` };
    all.push(s);
  }
  if (!last) return { problem: `"${view}" has no unconditional branch (if (sub === "${view}")): move by hand` };
  return { conditional, last, all };
}

/**
 * Whether an expression is constant once `sub` is `view`: `sub === "x"` / `sub !== "x"`, and the `&&`, `||`, `!` and
 * parentheses over them; undefined where it isn't.
 */
function constOf(e: ts.Expression, view: string): boolean | undefined {
  if (ts.isParenthesizedExpression(e)) return constOf(e.expression, view);
  if (e.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (e.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (ts.isPrefixUnaryExpression(e) && e.operator === ts.SyntaxKind.ExclamationToken) {
    const c = constOf(e.operand, view);
    return c === undefined ? undefined : !c;
  }
  if (!ts.isBinaryExpression(e)) return undefined;
  const op = e.operatorToken.kind;
  if ((op === ts.SyntaxKind.EqualsEqualsEqualsToken || op === ts.SyntaxKind.ExclamationEqualsEqualsToken) && ts.isIdentifier(e.left) && e.left.text === "sub" && ts.isStringLiteral(e.right)) return (e.right.text === view) === (op === ts.SyntaxKind.EqualsEqualsEqualsToken);
  const [l, r] = [constOf(e.left, view), constOf(e.right, view)];
  if (op === ts.SyntaxKind.AmpersandAmpersandToken) return l === false || r === false ? false : l === true && r === true ? true : undefined;
  if (op === ts.SyntaxKind.BarBarToken) return l === true || r === true ? true : l === false && r === false ? false : undefined;
  return undefined;
}

/** A node's text as one view's copy: `sub` the view's name, every comparison of it folded (constOf) and what it decides dropped. */
function specialized(n: ts.Node, view: string): string {
  const text = n.getSourceFile().text;
  const generic = (node: ts.Node): string => {
    let out = "";
    let pos = node.getStart();
    ts.forEachChild(node, (c) => {
      out += text.slice(pos, c.getStart()) + specialized(c, view);
      pos = c.end;
    });
    return out + text.slice(pos, node.end);
  };
  if (ts.isParenthesizedExpression(n) || ts.isBinaryExpression(n) || ts.isPrefixUnaryExpression(n)) {
    const c = constOf(n, view);
    if (c !== undefined) return String(c);
  }
  if (ts.isParenthesizedExpression(n)) {
    // Parentheses left around one operand of a folded chain go.
    const inner = specialized(n.expression, view);
    const top = (ts.createSourceFile("x.ts", inner, ts.ScriptTarget.Latest, true).statements[0] as ts.ExpressionStatement | undefined)?.expression;
    if (inner !== n.expression.getText() && top && !ts.isBinaryExpression(top) && !ts.isConditionalExpression(top) && !ts.isArrowFunction(top)) return inner;
  }
  if (ts.isBinaryExpression(n) && (n.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken || n.operatorToken.kind === ts.SyntaxKind.BarBarToken)) {
    const neutral = n.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken;
    if (constOf(n.left, view) === neutral) return specialized(n.right, view);
    if (constOf(n.right, view) === neutral) return specialized(n.left, view);
  }
  if (ts.isConditionalExpression(n)) {
    const c = constOf(n.condition, view);
    if (c !== undefined) return specialized(c ? n.whenTrue : n.whenFalse, view);
  }
  if (ts.isIfStatement(n)) {
    const c = constOf(n.expression, view);
    if (c === true) return specialized(n.thenStatement, view);
    if (c === false) return n.elseStatement ? specialized(n.elseStatement, view) : "";
  }
  if (ts.isIdentifier(n) && n.text === "sub" && !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n)) return JSON.stringify(view);
  if (ts.isTemplateExpression(n)) {
    // A span that became a string literal joins the template's text (`${sub}` → the view's name).
    const raw = (t: string, from: number, to: number) => t.slice(from, t.length - to);
    let out = "`" + raw(n.head.getText(), 1, 2);
    for (const s of n.templateSpans) {
      const e = specialized(s.expression, view);
      const lit = /^"(?:[^"\\]|\\.)*"$/.test(e) ? (JSON.parse(e) as string).replace(/[\\`]|\$\{/g, (m) => `\\${m}`) : undefined;
      out += (lit ?? "${" + e + "}") + raw(s.literal.getText(), 1, ts.isTemplateTail(s.literal) ? 1 : 2);
    }
    return out + "`";
  }
  if (ts.isBlock(n)) {
    // A statement the view's copy drops goes with the comment lines above it.
    let out = "{";
    let pos = n.getStart() + 1;
    for (const s of n.statements) {
      const r = specialized(s, view);
      if (r) out += text.slice(pos, s.getStart()) + r;
      pos = s.end;
    }
    return out + text.slice(pos, n.end);
  }
  return generic(n);
}

/** A copy's text without the consts of its block it no longer reads (the arm that read them dropped), their comment lines with them. */
function withoutUnread(text: string): string {
  for (;;) {
    const sf = ts.createSourceFile("x.ts", text, ts.ScriptTarget.Latest, true);
    const stmt = sf.statements[0];
    if (!stmt || !ts.isIfStatement(stmt) || !ts.isBlock(stmt.thenStatement)) return text;
    const block = stmt.thenStatement;
    const unread = block.statements.find((s) => {
      if (!ts.isVariableStatement(s)) return false;
      const names = s.declarationList.declarations.flatMap((d) => (ts.isIdentifier(d.name) ? [d.name.text] : []));
      const elsewhere = new Set<string>();
      for (const o of block.statements) if (o !== s) identifiers(o, elsewhere);
      return names.length > 0 && names.every((n) => !elsewhere.has(n));
    });
    if (!unread) return text;
    // From the end of the statement before it (its comment lines and newline) to its own end.
    const k = block.statements.indexOf(unread);
    const from = k > 0 ? (block.statements[k - 1] as ts.Statement).end : block.getStart() + 1;
    text = text.slice(0, from) + text.slice(unread.end);
  }
}

/** The views a statement's condition names in a leading `sub === "a" || sub === "b"` (alone or the first of an `&&` chain), or none. */
function sharedViews(cond: ts.Expression): string[] {
  let lead: ts.Expression = cond;
  while (ts.isBinaryExpression(lead) && lead.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) lead = lead.left;
  while (ts.isParenthesizedExpression(lead)) lead = lead.expression;
  const out: string[] = [];
  const walk = (e: ts.Expression): boolean => {
    if (ts.isParenthesizedExpression(e)) return walk(e.expression);
    if (ts.isBinaryExpression(e) && e.operatorToken.kind === ts.SyntaxKind.BarBarToken) return walk(e.left) && walk(e.right);
    if (ts.isBinaryExpression(e) && e.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken && ts.isIdentifier(e.left) && e.left.text === "sub" && ts.isStringLiteral(e.right)) return out.push(e.right.text) > 0;
    return false;
  };
  return walk(lead) && out.length > 1 ? out : [];
}

/**
 * zmdlogs.ts with each run statement shared by `view` and other views (`if (sub === "a" || sub === "b") …`, or that
 * disjunction first in an `&&` chain) split into one copy per view it names, in its place: `if (sub === "a" && <the
 * rest>) …`, each copy's body specialized (`sub` its name, `sub === "b"` folded and the arms it decides dropped:
 * specialized). The round-36-agent-a report point 2: casts / replay and scales / find-scales were split by hand.
 */
export function splitShared(src: string, view: string): { readonly zmdlogs: string; readonly split: number } | { readonly problem: string } {
  const p = parse(src);
  const edits: { from: number; to: number; by: string }[] = [];
  for (const s of p.body.statements) {
    if (!ts.isIfStatement(s) || s.elseStatement) continue;
    const views = sharedViews(s.expression);
    if (!views.includes(view)) continue;
    const indent = /^( *)/.exec(src.slice(src.lastIndexOf("\n", s.getStart()) + 1))?.[1] ?? "";
    const copies = views.map((v) => {
      const rest = constOf(s.expression, v) === true ? "" : specialized(s.expression, v);
      const top = rest ? (ts.createSourceFile("x.ts", rest, ts.ScriptTarget.Latest, true).statements[0] as ts.ExpressionStatement | undefined)?.expression : undefined;
      // A chain in parentheses, so the move reads one condition after `sub === v &&` (branchesOf).
      const wrap = top && ((ts.isBinaryExpression(top) && [ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.AmpersandAmpersandToken].includes(top.operatorToken.kind)) || ts.isConditionalExpression(top));
      return withoutUnread(`if (sub === ${JSON.stringify(v)}${rest ? ` && ${wrap ? `(${rest})` : rest}` : ""}) ${specialized(s.thenStatement, v)}`);
    });
    edits.push({ from: s.getStart(), to: s.end, by: copies.join(`\n${indent}`) });
  }
  if (!edits.length) return { problem: `no run statement shares "${view}" with another view as \`sub === "${view}" || sub === …\`` };
  let out = src;
  for (const e of edits.sort((a, b) => b.from - a.from)) out = out.slice(0, e.from) + e.by + out.slice(e.to);
  return { zmdlogs: out, split: edits.length };
}

/** Identifiers (not property names) used in a node. */
function identifiers(n: ts.Node, out = new Set<string>(), skip?: ts.Node): Set<string> {
  if (n === skip) return out;
  if (ts.isIdentifier(n)) {
    const parent = n.parent;
    const isProp = parent && ((ts.isPropertyAccessExpression(parent) && parent.name === n) || (ts.isPropertyAssignment(parent) && parent.name === n) || (ts.isShorthandPropertyAssignment(parent) && false));
    if (!isProp) out.add(n.text);
  }
  ts.forEachChild(n, (c) => void identifiers(c, out, skip));
  return out;
}

/** The options a node reads (`values.x`, `values["x-y"]`). */
function optionsRead(n: ts.Node, out = new Set<string>()): Set<string> {
  if (ts.isPropertyAccessExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === "values") out.add(n.name.text);
  if (ts.isElementAccessExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === "values" && ts.isStringLiteral(n.argumentExpression)) out.add(n.argumentExpression.text);
  ts.forEachChild(n, (c) => void optionsRead(c, out));
  return out;
}

/** A statement's text with the run's names rewritten for a module (edits by position, from the end). */
function rewritten(node: ts.Node, view: string, text = node.getText()): { text: string; warnings: string[] } {
  const start = node.getStart();
  const edits: { from: number; to: number; by: string }[] = [];
  const warnings: string[] = [];
  const num = (e: ts.Expression) => (ts.isNumericLiteral(e) ? Number(e.text) : undefined);
  const visit = (n: ts.Node): void => {
    // args.slice(1) → args
    if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && ts.isIdentifier(n.expression.expression) && n.expression.expression.text === "args" && n.expression.name.text === "slice" && n.arguments.length === 1 && num(n.arguments[0] as ts.Expression) === 1) {
      edits.push({ from: n.getStart(), to: n.end, by: "args" });
      return;
    }
    // args.length <op> n → n − 1; args.length - 1 → args.length
    if (ts.isBinaryExpression(n) && ts.isPropertyAccessExpression(n.left) && ts.isIdentifier(n.left.expression) && n.left.expression.text === "args" && n.left.name.text === "length") {
      const k = num(n.right);
      if (k !== undefined && n.operatorToken.kind === ts.SyntaxKind.MinusToken && k === 1) {
        edits.push({ from: n.getStart(), to: n.end, by: "args.length" });
        return;
      }
      if (k !== undefined) {
        edits.push({ from: n.right.getStart(), to: n.right.end, by: String(k - 1) });
        return;
      }
    }
    // args[n] → args[n − 1]
    if (ts.isElementAccessExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === "args") {
      const k = num(n.argumentExpression);
      if (k !== undefined) {
        edits.push({ from: n.argumentExpression.getStart(), to: n.argumentExpression.end, by: String(k - 1) });
        return;
      }
    }
    // ctx.data() → data(); ctx.usage → usage
    if (ts.isPropertyAccessExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === "ctx") {
      edits.push({ from: n.getStart(), to: n.end, by: n.name.text });
      if (n.name.text === "data") warnings.push("ctx.data() became data(): the data with the readings' curve (withCurveReading)");
      return;
    }
    if (ts.isIdentifier(n) && n.text === "sub" && !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n)) edits.push({ from: n.getStart(), to: n.end, by: JSON.stringify(view) });
    if (ts.isIdentifier(n) && n.text === "args" && !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n)) {
      const p = n.parent;
      const handled = (ts.isPropertyAccessExpression(p) && (p.name.text === "length" || p.name.text === "slice")) || ts.isElementAccessExpression(p);
      if (!handled) warnings.push(`\`${p.getText().slice(0, 60)}\`: args is the view's own positionals in a module (zmdlogs' args less the view's name): check it`);
    }
    ts.forEachChild(n, visit);
  };
  visit(node);
  let out = text;
  for (const e of edits.sort((a, b) => b.from - a.from)) out = out.slice(0, e.from - start) + e.by + out.slice(e.to - start);
  // The comment lines just above a statement go with it (its leading trivia, blank lines dropped).
  const lead = node.getSourceFile().text.slice(node.getFullStart(), start).split("\n").map((l) => l.trim()).filter(Boolean);
  if (lead.length && ts.isStatement(node)) {
    const indent = /^( *)/.exec(node.getSourceFile().text.slice(node.getSourceFile().text.lastIndexOf("\n", start) + 1))?.[1] ?? "";
    out = lead.map((l, i) => (i === 0 ? l : indent + l)).join("\n") + "\n" + indent + out;
  }
  return { text: out, warnings };
}

/** Shifts each line after the first of a statement's text by `delta` spaces (the first is placed by the caller). */
const reindent = (text: string, delta: number) =>
  text
    .split("\n")
    .map((l, i) => (i === 0 ? l : delta < 0 ? l.replace(new RegExp(`^ {0,${-delta}}`), "") : " ".repeat(delta) + l))
    .join("\n");

/** A module identifier from a view's name (fit-build → fitBuild). */
const identOf = (view: string) => view.replace(/-(\w)/g, (_, c: string) => c.toUpperCase());
/** Names a module's const can't take. */
const RESERVED = new Set(["import", "export", "default", "delete", "new", "in", "do", "for", "if", "switch", "case", "class", "const", "return", "function", "var", "with", "while", "try", "catch", "throw", "typeof", "void", "yield", "enum", "super", "this", "null", "true", "false", "break", "continue", "debugger", "else", "extends", "finally", "instanceof", "let", "static", "await"]);

/** The module file's text for a view, and what zmdlogs.ts becomes. */
export function movePlan(src: string, view: string, stem: string, others: readonly { readonly name: string; readonly text: string }[], replaying: boolean): { readonly module: string; readonly zmdlogs: string; readonly lines: string[]; readonly ident: string } | { readonly problem: string } {
  const p = parse(src);
  const usageStart = p.usage.getStart() + 1;
  const rawUsage = src.slice(usageStart, p.usage.end - 1);
  const cut = usageCut(rawUsage, view);
  if ("problem" in cut) return cut;
  const br = branchesOf(p, view);
  if ("problem" in br) return br;
  const warnings: string[] = [];
  // The helpers of the run its branches read (const x = …), in the run's order.
  // Only a const before the view's first branch (one after it isn't readable there), and not a name the branches
  // declare themselves (round 36: screen's `for (const arg of ids)`, `out` and `exported` took import's consts along).
  const used = new Set<string>();
  for (const s of br.all) identifiers(s, used);
  const declared = new Set<string>();
  const declare = (n: ts.Node): void => {
    if ((ts.isVariableDeclaration(n) || ts.isParameter(n) || ts.isBindingElement(n)) && ts.isIdentifier(n.name)) declared.add(n.name.text);
    ts.forEachChild(n, declare);
  };
  for (const s of br.all) declare(s);
  for (const d of declared) used.delete(d);
  const firstBranch = Math.min(...br.all.map((s) => s.getStart()));
  const helpers: ts.VariableStatement[] = [];
  for (const s of p.body.statements) {
    if (!ts.isVariableStatement(s) || br.all.includes(s) || s.getStart() > firstBranch) continue;
    const names = s.declarationList.declarations.flatMap((d) => (ts.isIdentifier(d.name) ? [d.name.text] : []));
    const fromCtx = s.declarationList.declarations.some((d) => d.initializer && ts.isIdentifier(d.initializer) && d.initializer.text === "ctx");
    if (fromCtx || !names.some((n) => used.has(n)) || names.some((n) => ["assume", "data", "operators", "selection", "progress", "lockKind", "own"].includes(n))) continue;
    helpers.push(s);
    identifiers(s, used);
  }
  // The statements as the module's: conditions without `sub === v &&`, the last branch's body unwrapped.
  const body: string[] = [];
  for (const h of helpers) {
    const r = rewritten(h, view);
    warnings.push(...r.warnings);
    body.push(`    ${r.text}`);
  }
  // A branch's own comment lines (above its `if`) go above what it becomes.
  const comments = (s: ts.Statement) => src.slice(s.getFullStart(), s.getStart()).split("\n").map((l) => l.trim()).filter(Boolean).map((l) => `    ${l}`);
  for (const c of br.conditional) {
    const cond = rewritten(c.cond, view);
    const then = rewritten(c.stmt.thenStatement, view);
    warnings.push(...cond.warnings, ...then.warnings);
    body.push(...comments(c.stmt), `    if (${cond.text}) ${reindent(then.text, 0)}`);
  }
  body.push(...comments(br.last));
  const lastThen = br.last.thenStatement;
  if (ts.isBlock(lastThen)) {
    for (const s of lastThen.statements) {
      const r = rewritten(s, view);
      warnings.push(...r.warnings);
      body.push(`    ${reindent(r.text, -2)}`);
    }
  } else {
    const r = rewritten(lastThen, view);
    warnings.push(...r.warnings);
    body.push(`    ${r.text}`);
  }
  let runText = body.join("\n");
  const argUse = identifiers(ts.createSourceFile("x.ts", runText, ts.ScriptTarget.Latest, true));
  for (const d of declared) argUse.delete(d);
  const positional = argUse.has("op") ? "    const [arg, op] = args;\n" : argUse.has("arg") ? "    const [arg] = args;\n" : "";
  runText = positional + runText;
  const runIds = identifiers(ts.createSourceFile("x.ts", runText, ts.ScriptTarget.Latest, true));
  const ctxFields = ["values", "args", "data", "assume", "operators", "selection", "workers", "cache", "progress", "usage"].filter((f) => runIds.has(f));
  const isAsync = /\bawait\b/.test(runText);

  // The options read, as zmdlogs declares them.
  const read = new Set<string>();
  for (const s of [...br.all, ...helpers]) optionsRead(s, read);
  const decl = new Map<string, ts.PropertyAssignment>();
  for (const prop of p.options.properties) if (ts.isPropertyAssignment(prop)) decl.set(ts.isStringLiteral(prop.name) ? prop.name.text : prop.name.getText(), prop);
  const unknown = [...read].filter((o) => !decl.has(o));
  if (unknown.length) return { problem: `the branches read options zmdlogs doesn't declare: ${unknown.join(", ")}` };

  // zmdlogs.ts without the branches and the usage lines.
  const removals = [...br.all.map((s) => ({ from: s.getFullStart(), to: s.end, by: "" })), { from: usageStart + cut.from, to: usageStart + cut.to, by: `\${usageOf(${JSON.stringify(view)})}` }];
  let next = src;
  for (const r of removals.sort((a, b) => b.from - a.from)) next = next.slice(0, r.from) + r.by + next.slice(r.to);
  // An option leaves the shared ones when nothing else reads it.
  const rest = parse(next);
  const restRead = optionsRead(rest.body);
  const otherReads = (o: string) => others.some((m) => new RegExp(`values(\\.${o.replace(/-/g, "_")}\\b|\\["${o}"\\])`).test(m.text) && !new RegExp(`(["{,\\s])("${o}"|${o}):\\s*\\{\\s*type:`).test(m.text));
  const moved = [...read].filter((o) => !ALWAYS_SHARED.has(o) && !restRead.has(o) && !otherReads(o)).sort();
  const removeProps = moved.map((o) => decl.get(o) as ts.PropertyAssignment).map((prop) => {
    const p2 = rest.options.properties.find((x) => ts.isPropertyAssignment(x) && (ts.isStringLiteral(x.name) ? x.name.text : x.name.getText()) === (ts.isStringLiteral(prop.name) ? prop.name.text : prop.name.getText())) as ts.PropertyAssignment;
    // the property's line, its comma and newline included
    const lineStart = next.lastIndexOf("\n", p2.getStart()) + 1;
    const lineEnd = next.indexOf("\n", p2.end);
    const line = next.slice(lineStart, lineEnd);
    return line.trim() === `${p2.getText()},` ? { from: lineStart, to: lineEnd + 1 } : { from: p2.getStart(), to: next.indexOf(",", p2.end) + 1 + (next[next.indexOf(",", p2.end) + 1] === " " ? 1 : 0) };
  });
  for (const r of removeProps.sort((a, b) => b.from - a.from)) next = next.slice(0, r.from) + next.slice(r.to);

  // A copied helper zmdlogs.ts' run no longer reads goes (round 36: differences was the last reader of `event`).
  for (const h of helpers) {
    const text = h.getText();
    const at = next.indexOf(text);
    if (at < 0 || next.indexOf(text, at + 1) >= 0) continue;
    const lineStart = next.lastIndexOf("\n", at) + 1;
    const lineEnd = next.indexOf("\n", at + text.length);
    if (next.slice(lineStart, at).trim() || next.slice(at + text.length, lineEnd).trim()) continue;
    // Its comment lines go with it (round 40: replay's stackSpec left its comment behind).
    let from = lineStart;
    while (from > 0 && /^\s*\/\//.test(next.slice(next.lastIndexOf("\n", from - 2) + 1, from - 1))) from = next.lastIndexOf("\n", from - 2) + 1;
    const without = next.slice(0, from) + next.slice(lineEnd + 1);
    const left = new Set<string>();
    for (const s of ts.createSourceFile("zmdlogs.ts", without, ts.ScriptTarget.Latest, true).statements) if (!ts.isImportDeclaration(s)) identifiers(s, left);
    const names = h.declarationList.declarations.flatMap((d) => (ts.isIdentifier(d.name) ? [d.name.text] : []));
    if (names.every((n) => !left.has(n))) {
      next = without;
      warnings.push(`${names.join(", ")}: zmdlogs.ts' run read it only in ${view}'s branch(es): moved, not copied`);
    }
  }

  // The run's positionals (`const [sub, arg, op] = args`) lose their trailing names nothing reads any more (round 40:
  // find-scales was the last reader of `op`).
  {
    const { sf, body: run } = parse(next);
    const decl = run.statements.find((s): s is ts.VariableStatement => ts.isVariableStatement(s) && s.declarationList.declarations.some((d) => ts.isArrayBindingPattern(d.name) && d.initializer !== undefined && ts.isIdentifier(d.initializer) && d.initializer.text === "args"));
    const pattern = decl?.declarationList.declarations[0]?.name;
    if (decl && pattern && ts.isArrayBindingPattern(pattern)) {
      const read = new Set<string>();
      for (const s of sf.statements) if (!ts.isImportDeclaration(s)) identifiers(s, read, decl);
      const names = pattern.elements.map((e) => (ts.isBindingElement(e) && ts.isIdentifier(e.name) ? e.name.text : ""));
      let keep = names.length;
      while (keep > 1 && !read.has(names[keep - 1] as string)) keep--;
      if (keep < names.length) next = next.slice(0, pattern.getStart()) + `[${names.slice(0, keep).join(", ")}]` + next.slice(pattern.end);
    }
  }

  // Imports: what the module uses of zmdlogs.ts' imports; what zmdlogs.ts no longer uses dropped.
  const moduleIds = runIds;
  const imports = new Map<string, string[]>();
  const nextSf = ts.createSourceFile("zmdlogs.ts", next, ts.ScriptTarget.Latest, true);
  const stillUsed = new Set<string>();
  for (const s of nextSf.statements) if (!ts.isImportDeclaration(s)) identifiers(s, stillUsed);
  const dropped: { from: number; to: number; by: string }[] = [];
  for (const s of nextSf.statements) {
    if (!ts.isImportDeclaration(s) || !ts.isStringLiteral(s.moduleSpecifier) || !s.importClause) continue;
    const spec = s.moduleSpecifier.text;
    const there = spec.startsWith("../") ? `../${spec}` : spec.startsWith("./zmdlogs/") ? `./${spec.slice("./zmdlogs/".length)}` : spec;
    const nb = s.importClause.namedBindings;
    const names: { name: string; text: string }[] = [];
    if (s.importClause.name) names.push({ name: s.importClause.name.text, text: s.importClause.name.text });
    if (nb && ts.isNamedImports(nb)) for (const e of nb.elements) names.push({ name: e.name.text, text: e.getText() });
    for (const n of names) if (moduleIds.has(n.name)) imports.set(there, [...(imports.get(there) ?? []), n.text]);
    if (nb && ts.isNamedImports(nb) && !s.importClause.name) {
      const keep = nb.elements.filter((e) => stillUsed.has(e.name.text));
      if (keep.length !== nb.elements.length) {
        const multi = nb.getText().includes("\n");
        const by = !keep.length ? "" : multi ? `{\n${keep.map((e) => `  ${e.getText()},`).join("\n")}\n}` : `{ ${keep.map((e) => e.getText()).join(", ")} }`;
        if (!keep.length) dropped.push({ from: s.getFullStart(), to: s.end, by: "" });
        else dropped.push({ from: nb.getStart(), to: nb.end, by });
      }
    }
  }
  for (const r of dropped.sort((a, b) => b.from - a.from)) next = next.slice(0, r.from) + r.by + next.slice(r.to);

  const importLines = [...imports].map(([spec, names]) => `import { ${[...new Set(names)].join(", ")} } from "${spec}";`).sort((a, b) => (a.includes('"@efsim/') ? -1 : 0) - (b.includes('"@efsim/') ? -1 : 0));
  const optionText = [...read].sort().map((o) => {
    const prop = decl.get(o) as ts.PropertyAssignment;
    return `${prop.name.getText()}: ${prop.initializer.getText()}`;
  });
  // The module's const, unless an import takes the name (census: @efsim/logs' census) or it is a reserved word
  // (round 40: import): then `<name>View`.
  const ident = moduleIds.has(identOf(view)) || RESERVED.has(identOf(view)) ? `${identOf(view)}View` : identOf(view);
  const module = [
    `// \`efsim zmdlogs ${view}\`: moved from commands/zmdlogs.ts by scripts/zmdlogs-move.ts (the backlog-after-round-36 point 1), its usage and output the same.`,
    "",
    ...importLines,
    `import { subcommand } from "./subcommand.ts";`,
    "",
    `const ${ident} = subcommand({`,
    `  name: ${JSON.stringify(view)},`,
    `  replaying: ${replaying},`,
    `  usage: \`${cut.text}\`,`,
    ...(moved.length < read.size ? [`  // ${[...read].filter((o) => !moved.includes(o)).sort().map((o) => `--${o}`).join(", ")} as zmdlogs' shared ones (other views read them too).`] : []),
    `  options: { ${optionText.join(", ")} },`,
    `  run: ${isAsync ? "async " : ""}({ ${ctxFields.join(", ")} }) => {`,
    runText,
    "  },",
    "});",
    "",
    `export default ${ident};`,
    "",
  ].join("\n");
  const lines = [
    `zmdlogs-move: ${view} → packages/cli/src/commands/zmdlogs/${stem}.ts: ${cut.text.split("\n").length - 1} usage line(s), ${br.all.length} branch(es), ${helpers.length} helper(s) copied (${helpers.map((h) => h.declarationList.declarations.map((d) => d.name.getText()).join(",")).join(", ") || "none"})`,
    `zmdlogs-move: options read: ${[...read].sort().map((o) => (moved.includes(o) ? `--${o} (moved)` : `--${o}`)).join(", ") || "none"}; the others stay zmdlogs' shared ones (another branch or module reads them)`,
    ...[...new Set(warnings)].map((w) => `zmdlogs-move: check: ${w}`),
  ];
  return { module, zmdlogs: next, lines, ident };
}

/**
 * zmdlogs/index.ts with a module added: its import and its SUBCOMMANDS line each in file-name order (round 52, the
 * round-50-tools report point 2: one line each, so two agents' views merge; tests/zmdlogs-move.test.ts pins the order).
 */
export function withModule(index: string, ident: string, stem: string): string {
  const lines = index.split("\n");
  const imports = lines.flatMap((l, i) => {
    const m = /^import (\w+) from "\.\/([\w-]+)\.ts";$/.exec(l);
    return m ? [{ i, ident: m[1] as string, stem: m[2] as string }] : [];
  });
  const next = imports.find((x) => x.stem > stem);
  const last = imports[imports.length - 1];
  const listStart = lines.findIndex((l) => l.startsWith("export const SUBCOMMANDS"));
  const listEnd = lines.findIndex((l, i) => i > listStart && l === "];");
  if (!last || listStart < 0 || listEnd < 0) throw new Error("zmdlogs-move: zmdlogs/index.ts has no module imports or no one-entry-a-line SUBCOMMANDS list");
  const entryAt = next ? lines.findIndex((l, i) => i > listStart && l === `  ${next.ident},`) : listEnd;
  if (entryAt < 0) throw new Error(`zmdlogs-move: zmdlogs/index.ts imports ${next?.ident} but doesn't list it`);
  lines.splice(entryAt, 0, `  ${ident},`);
  lines.splice(next ? next.i : last.i + 1, 0, `import ${ident} from "./${stem}.ts";`);
  return lines.join("\n");
}

const efsim = (args: readonly string[]) => spawnSync("npm", ["run", "-s", "efsim", "--", ...args], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 });

/** The files a move or a split rewrites, relative to the root: refused when one differs from HEAD (dirtyAgainstHead). */
export const MOVE_FILES = ["packages/cli/src/commands/zmdlogs.ts", "packages/cli/src/commands/zmdlogs/index.ts", FAMILIES_FILE] as const;

/** A refusal when a file a move rewrites has changes of its own and --dirty isn't given, written to stderr: true then. */
function refusedDirty(argv: readonly string[]): boolean {
  const refusal = argv.includes("--dirty") ? null : dirtyRefusal("zmdlogs-move", dirtyAgainstHead(ROOT, MOVE_FILES));
  if (refusal) process.stderr.write(`${refusal}\n`);
  return refusal !== null;
}

function main(argv: readonly string[]): number {
  const src = readFileSync(ZMD, "utf8");
  const moduleFiles = readdirSync(DIR).filter((f) => f.endsWith(".ts")).map((f) => ({ name: f, text: readFileSync(join(DIR, f), "utf8") }));
  const replayingOf = (view: string) => new RegExp(`REPLAYING = new Set\\(\\[[^\\]]*"${view}"`).test(src.split("NOT_REPLAYING")[0] as string);
  if (argv[0] === "--list") {
    const views = [...src.matchAll(/sub === "([\w-]+)"/g)].map((m) => m[1] as string);
    if (!views.length) process.stdout.write("  none left: every view is a module of commands/zmdlogs/ (round 40)\n");
    for (const v of [...new Set(views)]) {
      const plan = movePlan(src, v, v.replace(/-/g, ""), moduleFiles, replayingOf(v));
      const split = "problem" in plan ? splitShared(src, v) : undefined;
      const then = split && !("problem" in split) ? movePlan(split.zmdlogs, v, v.replace(/-/g, ""), moduleFiles, replayingOf(v)) : undefined;
      const how = !("problem" in plan) ? "moves as it is" : then && !("problem" in then) ? "--split-shared first, then moves" : then && "problem" in then ? `--split-shared first, then by hand: ${then.problem}` : `by hand: ${plan.problem}`;
      process.stdout.write(`  ${v.padEnd(14)} ${how}\n`);
    }
    return 0;
  }
  if (argv[0] === "--split-shared") {
    const view = argv[1];
    if (!view) throw new Error("--split-shared takes a view");
    const r = splitShared(src, view);
    if ("problem" in r) throw new Error(r.problem);
    if (argv.includes("--dry-run")) {
      process.stdout.write(r.zmdlogs);
      return 0;
    }
    if (refusedDirty(argv)) return 1;
    const before = efsim(["zmdlogs", "--help"]).stdout;
    writeFileSync(ZMD, r.zmdlogs);
    const after = efsim(["zmdlogs", "--help"]);
    if (after.stdout !== before || after.status !== 0) {
      process.stderr.write(`zmdlogs-move: \`efsim zmdlogs --help\` differs after the split (or failed: ${after.stderr.split("\n")[0]}): look, then \`git checkout\` zmdlogs.ts to undo\n`);
      return 1;
    }
    const tsc = spawnSync("npx", ["tsc", "--noEmit", "-p", "."], { cwd: ROOT, encoding: "utf8" });
    const lint = spawnSync("npx", ["eslint", ZMD], { cwd: ROOT, encoding: "utf8" });
    if (tsc.status !== 0 || lint.status !== 0) {
      process.stderr.write(`zmdlogs-move: the split's ${tsc.status !== 0 ? "typecheck" : "lint"} fails:\n${(tsc.status !== 0 ? tsc.stdout : lint.stdout).split("\n").slice(0, 20).join("\n")}\n`);
      return 1;
    }
    process.stdout.write(`zmdlogs-move: ${r.split} shared statement(s) split per view; \`efsim zmdlogs --help\` the same, typecheck and lint pass; next: \`node scripts/cli-ab.ts HEAD -- zmdlogs ${view} …\` on each view split, then move each\n`);
    return 0;
  }
  if (argv[0] === "--options") {
    const view = argv[1];
    if (!view) throw new Error("--options takes a view");
    const p = parse(src);
    const br = branchesOf(p, view);
    if ("problem" in br) throw new Error(br.problem);
    const read = new Set<string>();
    for (const s of br.all) optionsRead(s, read);
    for (const o of [...read].sort()) {
      const readers = p.body.statements.filter((s) => !br.all.includes(s) && optionsRead(s).has(o)).map((s) => (/sub === "([\w-]+)"/.exec(s.getText())?.[1] ?? "(every view)"));
      const mods = moduleFiles.filter((m) => new RegExp(`values(\\.${o}\\b|\\["${o}"\\])`).test(m.text)).map((m) => m.name);
      process.stdout.write(`  --${o}: ${ALWAYS_SHARED.has(o) ? "read for every view; " : ""}other branches ${[...new Set(readers)].join(", ") || "none"}; modules ${mods.join(", ") || "none"}\n`);
    }
    return 0;
  }
  const view = argv[0];
  if (!view || view.startsWith("--")) throw new Error("takes a view's name (--list: the views left)");
  const stem = argv[1] && !argv[1].startsWith("--") ? argv[1] : view.replace(/-/g, "");
  const file = join(DIR, `${stem}.ts`);
  if (existsSync(file)) throw new Error(`${file} exists`);
  const plan = movePlan(src, view, stem, moduleFiles, replayingOf(view));
  if ("problem" in plan) throw new Error(plan.problem);
  for (const l of plan.lines) process.stdout.write(l + "\n");
  if (argv.includes("--dry-run")) {
    process.stdout.write(plan.module);
    return 0;
  }
  if (refusedDirty(argv)) return 1;
  const check = !argv.includes("--no-check");
  const before = check ? efsim(["zmdlogs", "--help"]).stdout : "";
  writeFileSync(file, plan.module);
  writeFileSync(ZMD, plan.zmdlogs);
  const indexFile = join(DIR, "index.ts");
  writeFileSync(indexFile, withModule(readFileSync(indexFile, "utf8"), plan.ident, stem));
  // The module joins zmdlogs.ts' families (the views) in docs/lead-families.json, as split-module.ts does.
  const familiesFile = join(ROOT, FAMILIES_FILE);
  const families = withFamilyMembers(readFileSync(familiesFile, "utf8"), "packages/cli/src/commands/zmdlogs.ts", [`packages/cli/src/commands/zmdlogs/${stem}.ts`]);
  if (families !== null) writeFileSync(familiesFile, families);
  if (!check) return 0;
  const after = efsim(["zmdlogs", "--help"]);
  if (after.stdout !== before || after.status !== 0) {
    process.stderr.write(`zmdlogs-move: \`efsim zmdlogs --help\` differs after the move (or failed: ${after.stderr.split("\n")[0]}): look, then \`git checkout\` zmdlogs.ts, zmdlogs/index.ts and remove ${stem}.ts to undo\n`);
    return 1;
  }
  const tsc = spawnSync("npx", ["tsc", "--noEmit", "-p", "."], { cwd: ROOT, encoding: "utf8" });
  if (tsc.status !== 0) {
    process.stderr.write(`zmdlogs-move: the help is the same, but the typecheck fails:\n${tsc.stdout.split("\n").slice(0, 20).join("\n")}\n`);
    return 1;
  }
  const lint = spawnSync("npx", ["eslint", ZMD, file, indexFile], { cwd: ROOT, encoding: "utf8" });
  if (lint.status !== 0) {
    process.stderr.write(`zmdlogs-move: the help is the same and it typechecks, but lint fails:\n${lint.stdout.split("\n").slice(0, 20).join("\n")}\n`);
    return 1;
  }
  process.stdout.write(`zmdlogs-move: \`efsim zmdlogs --help\` byte for byte the same, typecheck and lint pass; next: \`node scripts/cli-ab.ts HEAD -- zmdlogs ${view} <its usual arguments>\`, then commit the three files and ${FAMILIES_FILE}\n`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`zmdlogs-move: ${e instanceof Error ? e.message : String(e)}\n`);
    process.exitCode = 1;
  }
}
