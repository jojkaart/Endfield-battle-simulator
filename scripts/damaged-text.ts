// What a shell's substitution leaves in a Markdown text. It reads no file and names no folder: scripts/edit.ts, and
// through it every test of the lean core, imports it without scripts/check-links.ts, whose tests read all of docs/.

export interface DamagedLine {
  readonly line: number;
  readonly why: string;
  readonly text: string;
}

/**
 * Lines of a Markdown text that look like a shell's substitution damage: what a doc edit passed through `python3 -c
 * "…"` or a heredoc leaves when the shell runs the text's `code spans` (or `$x`) as commands and puts their (empty)
 * output in their place (fight-totals report point 3: "the  assumption ()" in docs/open-problems.md). In prose, outside
 * fenced blocks, code spans and tables: an empty code span, two spaces between words, "()" not after a name, a space
 * before a comma, full stop or closing parenthesis. The docs have none of these on purpose; scripts/edit.ts checks the
 * files it edits, tests/doc-links.test.ts every doc.
 */
export function damagedText(text: string): DamagedLine[] {
  const fill = (m: string) => m.replace(/[^\n]/g, "x");
  const lines = text.split("\n");
  // Fenced blocks blanked (kept as lines); then code spans, which may run over lines of one paragraph, filled with x.
  const unfenced = text.replace(/^(\s*)(```|~~~)[^\n]*\n[\s\S]*?^\s*\2[^\n]*$/gm, (m) => m.replace(/[^\n]/g, ""));
  // Double-backtick spans (`` ` ``) first, so what is left of "``" is an empty span.
  const doubled = unfenced.replace(/`` (?:[^`\n]|`(?!`)|\n(?!\s*\n))+? ``/g, fill);
  const raw = doubled.split("\n");
  const prose = doubled.replace(/(?<!`)`(?!`)(?:[^`\n]|\n(?!\s*\n))+`/g, fill).split("\n");
  const out: DamagedLine[] = [];
  const checks: [RegExp, string, "raw" | "prose"][] = [
    [/(^|[^`])``([^`]|$)/, "an empty code span", "raw"],
    [/\S {2,}\S/, "two spaces between words", "prose"],
    [/(^|[^\w\]])\(\s*\)/, '"()" with nothing in it', "prose"],
    [/\w [,.)](\s|$)/, "a space before a comma, full stop or parenthesis", "prose"],
    // A merge's conflict markers left in (round 15: docs/roadmap.md carried a `>>>>>>> 9e1904d` and two halves of one
    // item from a merge until this round found it).
    [/^(<<<<<<<|>>>>>>>)( \S+)?$/, "a merge's conflict marker", "raw"],
  ];
  prose.forEach((p, i) => {
    if (/^\s*\|/.test(p) || /^\s*<!--/.test(p)) return;
    for (const [re, why, which] of checks) {
      if (re.test(which === "raw" ? (raw[i] as string) : p)) {
        out.push({ line: i + 1, why, text: (lines[i] as string).trim().slice(0, 120) });
        break;
      }
    }
  });
  return out;
}
