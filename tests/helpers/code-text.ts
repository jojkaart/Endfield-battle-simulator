// A source's code without its comments, for the tests that read a tree's sources as text (round 84, the
// round-73-b-runs-records report point 3): each had a line or block regex of its own, which a trailing comment, a
// block comment's plain line or a literal like "https://…" fooled one way or the other.
import ts from "typescript";

/**
 * `text` with every comment blanked (spaces, its line breaks kept, so a line keeps its number and a column its place),
 * string and template literals and regular expressions as they are. TypeScript or JavaScript.
 */
export function codeText(text: string): string {
  const src = ts.createSourceFile("x.ts", text, ts.ScriptTarget.Latest, true);
  let out = "";
  let last = 0;
  // What lies between two tokens is white space and comments alone.
  const blankTo = (at: number) => (out += text.slice(last, at).replace(/\S/g, " "));
  const walk = (n: ts.Node): void => {
    if (n.kind >= ts.SyntaxKind.FirstJSDocNode && n.kind <= ts.SyntaxKind.LastJSDocNode) return;
    const kids = n.getChildren(src);
    if (kids.length) return kids.forEach(walk);
    const start = n.getStart(src);
    if (start >= n.end || start < last) return;
    blankTo(start);
    out += text.slice(start, n.end);
    last = n.end;
  };
  walk(src);
  blankTo(text.length);
  return out;
}

/** The lines of a source whose code (codeText) matches: their index (0-based) and code. A source matching nowhere, its comments included, isn't parsed. */
export function codeLines(text: string, match: RegExp): { readonly i: number; readonly line: string }[] {
  if (match.global || match.sticky) throw new Error("codeLines: a pattern with no g or y flag (test() keeps their place)");
  if (!match.test(text)) return [];
  return codeText(text).split("\n").map((line, i) => ({ i, line })).filter(({ line }) => match.test(line));
}
